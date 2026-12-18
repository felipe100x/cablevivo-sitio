// calculadoras-v4.test.cjs — Tests de la ronda v4 (6 dic 2026): los 3
// fallos en vivo de la calculadora solar (repro-v4.py).
// - B1: al clicar un panel, el outline por defecto de Chromium dibujaba un
//   rectángulo fuera del paralelogramo.
// - B2: al clicar un panel, la página hacía scroll hasta la ficha de abajo
//   y se perdía la casa; el editor debe ser un popover anclado al panel.
// - B3: «Banco: 3 × Pylontech US5000 (48 V)» dentro del SVG desbordaba
//   234 px del viewBox; el rótulo vuelve a ser «Batería» y el texto largo
//   pasa a un pie HTML.
// Se corre con: node --test tests/calculadoras-v4.test.cjs
// Requiere haber corrido antes `npm run build` (lee dist/ y src/).
// Lo conductual (clic real, scrollY, popover en viewport, getBBox contra
// el viewBox) se verifica con Playwright en
// verificacion-orden-3d/verificar-v4-fix.py.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..');
const DIST = path.join(RAIZ, 'dist');
const leer = (rel) => fs.readFileSync(path.join(DIST, rel), 'utf8');
const leerSrc = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');
const SOLAR = 'calculadoras/cuantos-paneles-solares/index.html';

test('V4-1 (B1): el panel clicado no muestra outline rectangular — la regla es :focus, no solo :focus-visible', () => {
  const css = leerSrc('src/styles/global.css');
  // Con clic de mouse :focus-visible NO se cumple y Chromium dibujaba su
  // outline por defecto (medido: rgb(16,16,16) auto 5px). La regla :focus
  // cubre ratón y teclado; el indicador de foco por teclado sigue
  // existiendo por el stroke amarillo de la regla :focus.
  assert.match(css, /\.casa-panel:focus \{ outline: none; \}/);
  assert.match(css, /\.casa-panel:hover, \.casa-panel:focus, \.casa-panel:focus-visible \{ stroke: var\(--marca-amarillo\); stroke-width: 3; \}/);
  assert.doesNotMatch(css, /\.casa-panel:focus-visible \{ outline: none; \}/);
  // Lo mismo en las partes del diagrama de caída (mismo defecto latente).
  assert.match(css, /\.diagrama-parte:focus \{ outline: none; \}/);
  assert.match(css, /\.diagrama-parte:hover, \.diagrama-parte:focus, \.diagrama-parte:focus-visible, \.diagrama-parte\.seleccionada \{ filter: drop-shadow\(0 0 6px rgba\(200, 117, 45, 0\.55\)\); \}/);
});

test('V4-2 (B2): el editor del panel es un popover anclado dentro del visor, no la ficha de abajo', () => {
  const casa = leerSrc('src/components/CasaSolar.astro');
  // El popover vive dentro de #casa-visor (junto al SVG), con la API de
  // popover y sus botones Aceptar/Cerrar, como DiagramaCaida.
  assert.match(casa, /<div class="diagrama-visor" id="casa-visor">/);
  const visor = casa.match(/<div class="diagrama-visor" id="casa-visor">[\s\S]*?<\/div>\n\n  <!-- Contadores/);
  assert.ok(visor, 'existe el visor con el SVG y el popover dentro');
  assert.match(visor[0], /<section id="casa-popover" class="diagrama-popover" aria-labelledby="casa-popover-titulo" popover="auto" hidden>/);
  assert.match(visor[0], /<h4 id="casa-popover-titulo">Editar paneles<\/h4>/); // v4-opt D6
  assert.match(visor[0], /<div id="casa-popover-cuerpo"><\/div>/);
  assert.match(visor[0], /id="casa-popover-aceptar">Aceptar<\/button>/);
  assert.match(visor[0], /id="casa-popover-cerrar">Cerrar<\/button>/);
  const diag = leerSrc('public/js/solar-diagrama.js');
  // Abrir/cerrar con el modelo de caida-diagrama.js: anclaje por JS con
  // clamp (posicionarPopoverAPI), Enter confirma, Esc/Cerrar devuelven el
  // foco al panel, clic fuera y Tab lo cierran sin robar el foco.
  assert.match(diag, /function abrirPopover\(n\)/);
  assert.match(diag, /function cerrarPopover\(devolverFoco\)/);
  assert.match(diag, /function posicionarPopoverAPI\(panelEl\)/);
  assert.match(diag, /function posicionarPopover\(panelEl\)/);
  assert.match(diag, /popover\.showPopover\(\)/);
  assert.match(diag, /popover\.hidePopover\(\)/);
  // El cierre se detecta con 'toggle' (newState 'closed'): la API de
  // popover NO dispara 'close' (ese evento es de <dialog>); con 'close'
  // el estado nunca se limpiaba ni el foco volvía al panel.
  assert.match(diag, /popover\.addEventListener\('toggle'/);
  assert.match(diag, /ev\.newState === 'closed'/);
  assert.doesNotMatch(diag, /popover\.addEventListener\('close'/);
  assert.match(diag, /if \(ev\.key === 'Enter' && ev\.target && \(ev\.target\.tagName === 'INPUT' \|\| ev\.target\.tagName === 'SELECT'\)\)/);
  // Los 4 campos del editor de la ficha viven también en el popover y
  // escriben en los mismos canónicos.
  assert.match(diag, /casa-popover-potencia/);
  assert.match(diag, /casa-popover-area/);
  assert.match(diag, /casa-popover-orientacion/);
  assert.match(diag, /casa-popover-voltaje/);
  assert.match(diag, /escribirCanonico\('solar-potencia', selPot\.value, 'change'\)/);
  assert.match(diag, /escribirCanonico\('solar-potencia-manual', inpMan\.value, 'input'\)/);
  assert.match(diag, /escribirCanonico\('solar-area', inpArea\.value, 'input'\)/);
  assert.match(diag, /escribirCanonico\('solar-orientacion', selOri\.value, 'change'\)/);
  assert.match(diag, /escribirCanonico\('solar-voltaje-sistema', selVol\.value, 'change'\)/);
  // El popover sobrevive al recálculo: se re-ancla al mismo panel y se
  // sincroniza sin pisar el campo enfocado.
  assert.match(diag, /function sincronizarPopover\(\)/);
  assert.match(diag, /sincronizarPopover\(\);/);
  // La selección ya NO abre una ficha aparte ni desplaza la página
  // (ver T98/B8): la ficha vive DENTRO del popover anclado.
  const ui = leerSrc('public/js/calculadora-solar-ui.js');
  assert.doesNotMatch(ui, /addEventListener\('solar:panel-seleccionado'/);
  assert.doesNotMatch(ui, /function renderFicha\(/);
  // ACTUALIZACIÓN JUSTIFICADA (6 dic 2026, auditoría continua, punto 13):
  // el <details id="solar-ficha"> aparte se eliminó; la ficha es la
  // sección #casa-popover-ficha dentro del popover (solar-diagrama.js).
  const solarHtml = leer(SOLAR);
  assert.doesNotMatch(solarHtml, /id="solar-ficha"/);
  assert.doesNotMatch(solarHtml, /id="solar-ficha-editor"/);
  assert.match(diag, /casa-popover-ficha/);
  assert.match(diag, /function renderFichaPopover\(\)/);
});

test('V4-3 (B3): el rótulo del SVG es siempre el corto «Batería»; el texto largo del banco vive en un pie HTML', () => {
  const casa = leerSrc('src/components/CasaSolar.astro');
  // Dentro del SVG, solo el rótulo corto, centrado en la batería.
  // v4-opt D5: «Batería» ya no va bajo el icono (x=371, y=428) ni en el
  // muro frontal (x=404, y=384): con la mudanza al muro lateral (punto 5,
  // auditoría continua 6 dic 2026) va a la derecha del banco (x=450,
  // y=416), con línea guía al banco (442→448, y=412). (El grupo se movió
  // 8 px a la izquierda porque la escala 1,2 cortaba el «Inversor».)
  assert.match(casa, /<text x="394" y="418" text-anchor="end" class="etiqueta-dibujo etiqueta-dibujo-chica" id="casa-bateria-texto"[^>]*>Batería<\/text>/);
  assert.match(casa, /<line x1="402" y1="412" x2="396" y2="412" class="etiqueta-guia" \/>/);
  // Ronda 2, ítem 11d: el pie HTML bajo el visor ya NO trae texto
  // concreto antes de que el visitante indique que quiere baterías: el
  // JS (actualizarBateria) lo llena solo cuando la UI dimensiona un
  // banco; sin JS queda vacío y oculto.
  const pie = casa.match(/<p class="campo-ayuda" id="casa-bateria-pie" hidden><\/p>/);
  assert.ok(pie, 'el pie del banco existe, vacío y oculto, bajo el visor');
  assert.doesNotMatch(casa, /id="casa-bateria-pie" hidden>Banco: /);
  assert.ok(casa.indexOf('id="casa-bateria-pie"') > casa.indexOf('id="casa-faltan"'), 'el pie va junto a los contadores, bajo el visor');
  assert.ok(casa.indexOf('id="casa-bateria-pie"') < casa.indexOf('id="casa-numeros"'), 'el pie va antes de la vista números');
  const diag = leerSrc('public/js/solar-diagrama.js');
  // actualizarBateria ya no escribe el texto largo en el SVG.
  const act = diag.match(/function actualizarBateria\(bat\)[\s\S]*?\n    \}/);
  assert.ok(act, 'existe actualizarBateria');
  assert.doesNotMatch(act[0], /bateriaTexto\.textContent = 'Banco:/);
  assert.match(act[0], /bateriaTexto\.textContent = 'Batería'/);
  assert.match(act[0], /bateriaPie\.textContent = 'Banco: ' \+ bat\.total \+ ' × ' \+ bat\.modelo \+ ' \(' \+ bat\.voltajeSistema \+ ' V\)'/);
  assert.match(act[0], /bateriaPie\.hidden = !valido/);
});

test('V4-4 (B3): «Inversor» y «Batería» caben en el viewBox sin solaparse — geometría fijada (ver B4)', () => {
  const casa = leerSrc('src/components/CasaSolar.astro');
  // v4-opt D5: llamadas externas con línea guía, fuera de encima de los
  // iconos. ACTUALIZACIÓN JUSTIFICADA (6 dic 2026, auditoría continua,
  // punto 5): inversor y batería se mudaron al MURO LATERAL (x 400–460),
  // apilados en vertical con aire: «Inversor» a la derecha del inversor
  // (444,354, guía 436→442); «Batería» a la derecha del banco (450,416).
  // (El grupo se movió 8 px a la izquierda porque la escala 1,2 cortaba
  // el «Inversor» en el borde del viewBox.)
  // La verificación de que los bboxes medidos con getBBox() no se solapan
  // entre sí ni con la puerta y quedan dentro del viewBox es Playwright,
  // en verificacion-orden-3d/verificar-optimizacion-v4.py.
  assert.match(casa, /<text x="394" y="356" text-anchor="end" class="etiqueta-dibujo etiqueta-dibujo-chica"[^>]*>Inversor<\/text>/);
  assert.match(casa, /<line x1="402" y1="350" x2="396" y2="350" class="etiqueta-guia" \/>/);
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.etiqueta-dibujo-chica \{ font-size: 16px; \}/);
});

test('V4-5 (D14): el popover de caída escucha toggle/newState closed, no close (la API de popover no dispara close)', () => {
  const js = leerSrc('public/js/caida-diagrama.js');
  assert.match(js, /popover\.addEventListener\('toggle', function \(ev\) \{[\s\S]*?if \(ev\.newState === 'closed'\) sincronizarEstadoCerrado\(\);/);
  assert.doesNotMatch(js, /popover\.addEventListener\('close'/);
});

test('V4-6 (D6): el popover solar se titula «Editar paneles» y avisa en prominente que aplica a todos los paneles iguales', () => {
  const js = leerSrc('public/js/solar-diagrama.js');
  assert.match(js, /popoverTitulo\.textContent = 'Editar paneles'/);
  assert.doesNotMatch(js, /Editar panel ' \+ n \+ ' de '/);
  assert.match(js, /avisoFuerte\.textContent = 'Se aplica a todos los paneles iguales\.'/);
  // ACTUALIZACIÓN JUSTIFICADA (7 dic 2026, r2 #3, revisión GPT): la
  // etiqueta del área se acortó a «Área del panel (m²)»; el valor por
  // defecto (2,58 m²) sigue en la ayuda del campo.
  assert.match(js, /Área del panel \(m²\)'/);
  assert.match(js, /Vacía = 2,58 m² \(panel de referencia\)\./);
});

test('V4-7 (D7/CLS): main y .footer-grid usan ancho en rem, no en ch (el ch depende de la fuente y el feed marcaba CLS 0,2244 al cargar Inter)', () => {
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /main \{ max-width: 41\.5rem;/);
  assert.match(css, /\.footer-grid \{ max-width: 41\.5rem;/);
  assert.doesNotMatch(css, /main \{ max-width: 68ch;/);
  assert.doesNotMatch(css, /\.footer-grid \{ max-width: 68ch;/);
});
