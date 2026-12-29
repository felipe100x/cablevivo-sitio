// chat-sol.test.cjs — Widget de chat «Sol» en TODAS las páginas, 7 dic 2026.
// Se corre con: node --test tests/chat-sol.test.cjs
// Requiere haber corrido antes `npm run build` (lee dist/).
// Cubre: el widget existe en las 12 páginas con Layout menos la 404, el
// panel NO trae texto de límites ni de gratuidad (corrección del usuario,
// 7 dic 2026: los topes siguen en el proxy y solo se muestran al chocar
// con ellos, con su mensaje corto), el saludo se adapta a la página, el
// fetch va a /api/sol con la página actual, y el panel se abre sin JS
// (<details>/<summary>).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..');
const DIST = path.join(RAIZ, 'dist');
const leer = (rel) => fs.readFileSync(path.join(DIST, rel), 'utf8');

const SOLAR = 'guias/energia-solar/cuantos-paneles-solares-necesito-para-una-casa/index.html';
const CAIDA = 'guias/fallas/caida-de-tension-cable-largo/index.html';
const HOME = 'index.html';
const CALC_CAIDA = 'calculadoras/caida-de-tension/index.html';
const CALC_SOLAR = 'calculadoras/cuantos-paneles-solares/index.html';

// Las 12 páginas con Layout que llevan el widget (el build son 13
// páginas: estas 12 + la 404, que NO lo lleva).
const CON_WIDGET = [
  'index.html',
  'guias/index.html',
  'guias/fallas/index.html',
  'guias/energia-solar/index.html',
  SOLAR,
  CAIDA,
  'calculadoras/index.html',
  CALC_CAIDA,
  CALC_SOLAR,
  'feed/index.html',
  'mapa-del-sitio/index.html',
  'sobre/index.html',
];

test('W1: el widget existe en el artículo solar', () => {
  const html = leer(SOLAR);
  assert.ok(html.includes('id="sol-chat"'), 'falta el details del chat');
  assert.ok(html.includes('Pregúntale a Sol'), 'falta el botón');
  assert.ok(html.includes('id="sol-form"'), 'falta el formulario');
  assert.ok(html.includes('id="sol-input"'), 'falta el input');
});

test('W2: el widget SÍ está en home, caída y calculadoras (ya no es solo solar)', () => {
  for (const rel of [HOME, CAIDA, CALC_CAIDA, CALC_SOLAR]) {
    assert.ok(leer(rel).includes('id="sol-chat"'), `falta el widget en ${rel}`);
  }
});

test('W3: el panel NO trae texto de límites ni de gratuidad (corrección 7 dic)', () => {
  for (const rel of [SOLAR, HOME, CALC_CAIDA]) {
    const html = leer(rel).replace(/\s+/g, ' ');
    assert.ok(!html.includes('15 preguntas por minuto'), `sigue el 15/min en ${rel}`);
    assert.ok(!html.includes('450 al día'), `sigue el 450/día en ${rel}`);
    assert.ok(!html.includes('500 al día'), `sigue el 500/día en ${rel}`);
    assert.ok(!html.includes('Nunca se paga nada'), `sigue el nunca-paga en ${rel}`);
    assert.ok(!html.includes('Es gratis'), `sigue el gratis en ${rel}`);
    assert.ok(!html.includes('sol-limites'), `sigue el bloque de límites en ${rel}`);
  }
  // El widget sí muestra el mensaje corto del proxy cuando choca con un
  // límite: el 429 trae `error` y se pinta tal cual, sin taparlo con el
  // mensaje genérico de caída.
  const comp = fs.readFileSync(path.join(RAIZ, 'src/components/ChatSol.astro'), 'utf8');
  assert.ok(comp.includes('data.error'), 'el widget no pinta el error del proxy (429)');
  assert.ok(/data\.respuesta[\s\S]*data\.error[\s\S]*CAIDA/.test(comp), 'el orden respuesta → error → caída no está en el widget');
});

test('W4: el widget habla con /api/sol y limita el mensaje a 500 caracteres', () => {
  const html = leer(SOLAR);
  assert.ok(html.includes('/api/sol'), 'el fetch no va a /api/sol');
  assert.ok(/fetch\(["']\/api\/sol["']/.test(html), 'el fetch no va a /api/sol');
  assert.ok(html.includes('maxlength="500"'), 'falta maxlength 500');
  assert.ok(html.includes('/api/sol'), 'falta la ruta del proxy');
});

test('W5: apertura sin JS (details/summary) y aviso genérico de no dimensionar', () => {
  const html = leer(SOLAR);
  assert.ok(html.includes('<details class="sol-chat"'), 'no es details/summary');
  assert.ok(html.includes('id="sol-cerrar"'), 'falta el botón Cerrar dentro del panel');
  assert.ok(html.includes('Sol no dimensiona tu instalación'), 'falta el aviso genérico de instalador');
  assert.ok(!html.includes('Sol no dimensiona tu casa'), 'sigue el aviso viejo «tu casa»');
  // 7 dic 2026, corrección 23:22: la licencia SEC clase A está OTORGADA
  // desde el 25/04/2025 (certificado e-RNII vigente hasta el 07/03/2027),
  // así que el botón SÍ afirma la certificación con el texto exacto
  // «Hablar con un instalador autorizado clase A». Se verifica sobre el
  // markup del widget en el HTML construido, no sobre toda la página (los
  // artículos sí hablan de la SEC/RIC). La certificación solo se menciona
  // en ese botón: ninguna aparición de «certificado» en el widget, sin
  // la sigla SEC y sin «certificada».
  const inicio = html.indexOf('<details class="sol-chat"');
  const fin = html.indexOf('</details>', inicio);
  const widget = html.slice(inicio, fin);
  assert.ok(widget.length > 0, 'no se pudo aislar el widget en el HTML');
  assert.ok(widget.includes('Hablar con un instalador autorizado clase A'), 'el botón no dice el texto certificado exacto');
  assert.strictEqual((widget.match(/certificado/g) || []).length, 0, '«certificado» volvió al widget (29 dic 2026: autorizado)');
  assert.ok(!widget.includes('SEC'), 'el widget menciona la sigla SEC');
  assert.ok(!widget.includes('certificada'), 'el widget menciona certificación en femenino');
});

test('W7: en móvil el panel es a pantalla completa con su propio botón Cerrar (rediseño 10 dic 2026)', () => {
  const comp = fs.readFileSync(path.join(RAIZ, 'src/components/ChatSol.astro'), 'utf8');
  assert.ok(comp.includes('id="sol-cerrar"'), 'falta el botón Cerrar dentro del panel');
  assert.ok(comp.includes('@media (max-width: 720px)'), 'falta la regla de móvil');
  assert.ok(comp.includes('height: 100dvh'), 'el panel móvil no es a pantalla completa (100dvh)');
  assert.ok(comp.includes('border-radius: 0'), 'el panel móvil no es a pantalla completa (sigue con radio)');
  // La lámina inferior de 75vh quedó derogada por el rediseño.
  assert.ok(!comp.includes('max-height: 75vh'), 'sigue la lámina inferior de 75vh');
});

test('W6: Layout monta el widget en todas las páginas; el slug ya no lo monta', () => {
  const comp = fs.readFileSync(path.join(RAIZ, 'src/components/ChatSol.astro'), 'utf8');
  assert.ok(comp.includes('details class="sol-chat"'), 'componente sin details');
  const layout = fs.readFileSync(path.join(RAIZ, 'src/layouts/Layout.astro'), 'utf8');
  assert.ok(layout.includes('import ChatSol'), 'Layout no importa ChatSol');
  assert.ok(layout.includes('<ChatSol pagina={ruta}'), 'Layout no monta ChatSol con la ruta');
  assert.ok(layout.includes('sinSol'), 'Layout no tiene la exclusión para la 404');
  const slug = fs.readFileSync(path.join(RAIZ, 'src/pages/guias/[...slug].astro'), 'utf8');
  assert.ok(!slug.includes('ChatSol'), 'el slug sigue montando el widget');
  const notFound = fs.readFileSync(path.join(RAIZ, 'src/pages/404.astro'), 'utf8');
  assert.ok(notFound.includes('sinSol'), 'la 404 no excluye el widget');
});

test('W8: el widget está en las 12 páginas con Layout y NO en la 404', () => {
  for (const rel of CON_WIDGET) {
    assert.ok(leer(rel).includes('id="sol-chat"'), `falta el widget en ${rel}`);
    assert.ok(leer(rel).includes('data-pagina='), `falta data-pagina en ${rel}`);
  }
  assert.ok(!leer('404.html').includes('id="sol-chat"'), 'el widget se coló en la 404');
});

test('W9: el saludo se adapta a la página', () => {
  assert.ok(leer(SOLAR).includes('Pregúntame sobre paneles solares, Net Billing'), 'saludo solar');
  assert.ok(leer(CAIDA).includes('Pregúntame sobre caída de tensión, la regla del 3%'), 'saludo caída');
  assert.ok(leer(CALC_CAIDA).includes('Pregúntame sobre esta calculadora: largo, corriente'), 'saludo calculadora de caída');
  assert.ok(leer(CALC_SOLAR).includes('Pregúntame sobre esta calculadora: consumo, horas sol pico'), 'saludo calculadora solar');
  assert.ok(leer(HOME).includes('Pregúntame sobre el contenido de CABLE VIVO'), 'saludo genérico en home');
  assert.ok(leer('sobre/index.html').includes('Pregúntame sobre el contenido de CABLE VIVO'), 'saludo genérico en sobre');
});

test('W10: el fetch envía la página actual en el campo pagina', () => {
  const comp = fs.readFileSync(path.join(RAIZ, 'src/components/ChatSol.astro'), 'utf8');
  assert.ok(comp.includes('dataset.pagina'), 'el widget no lee la página del atributo');
  assert.ok(/JSON\.stringify\(\{\s*mensaje: texto, sesion, pagina\s*\}\)/.test(comp), 'el POST no incluye pagina');
  assert.ok(leer(HOME).includes('data-pagina="/"'), 'home sin data-pagina="/"');
  assert.ok(leer(CALC_SOLAR).includes('data-pagina="/calculadoras/cuantos-paneles-solares/"'), 'calc solar sin su data-pagina');
});

test('W12: botón de contacto al pie del panel (7 dic 2026)', () => {
  const comp = fs.readFileSync(path.join(RAIZ, 'src/components/ChatSol.astro'), 'utf8');
  const WA = 'https://wa.me/56944069154?text=Hola%2C%20vengo%20del%20sitio%20CABLE%20VIVO';
  const MAIL = 'mailto:contacto@cablevivo.cl';
  // El componente trae los dos enlaces exactos y el texto del botón.
  assert.ok(comp.includes(WA), 'falta el enlace de WhatsApp con mensaje prellenado');
  assert.ok(comp.includes(MAIL), 'falta el mailto de contacto');
  assert.ok(comp.includes('Hablar con un instalador autorizado clase A'), 'falta el texto del botón');
  assert.ok(comp.includes('target="_blank"'), 'WhatsApp no abre en pestaña nueva');
  assert.ok(comp.includes('rel="noopener"'), 'falta rel=noopener en el enlace externo');
  // El bloque de contacto va en el pie fijo del panel (.sol-pie: aviso
  // + contacto, fuera del área de scroll), después del aviso y antes
  // del formulario, que queda fijo al pie (corrección del coordinador
  // 10 dic 2026: antes iba dentro del cuerpo con scroll y la primera
  // apertura dejaba 425 px de vacío en móvil entre el contacto y la
  // entrada). Sin position fixed/absolute que pueda tapar el campo o
  // el botón Enviar. Antes del rediseño el contacto iba después del
  // formulario.
  const regla = comp.match(/\.sol-contacto \{[^}]*\}/);
  assert.ok(regla, 'falta la regla CSS .sol-contacto');
  assert.ok(!/position\s*:/.test(regla[0]), 'el bloque de contacto usa position y podría tapar el campo');
  assert.ok(comp.includes('class="sol-pie"'), 'falta el pie fijo del panel');
  assert.ok(comp.includes('.sol-pie {'), 'falta la regla CSS .sol-pie');
  assert.ok(comp.indexOf('sol-pie') < comp.indexOf('sol-aviso'), 'el aviso no va dentro del pie fijo');
  assert.ok(comp.indexOf('sol-aviso') < comp.indexOf('sol-contacto'), 'el contacto no va después del aviso');
  assert.ok(comp.indexOf('sol-contacto') < comp.indexOf('sol-form'), 'el formulario no queda fijo al pie, después del cuerpo');
  // En el HTML construido: el botón y los dos enlaces están en las 12
  // páginas con widget, y el botón NO dice «Felipe» (el texto certificado
  // exacto es el único que menciona certificación).
  // ACTUALIZACIÓN auditoría monetización, 10 dic 2026: el WhatsApp ya
  // no es el mismo texto genérico en todas las páginas; cada página con
  // entrada en POR_PAGINA lleva su mensaje prellenado (de dónde viene
  // el visitante y qué quiere: cotización en solar, consulta en fallas).
  // La home y las páginas sin entrada siguen con el genérico exacto.
  // El mapa de abajo fija el texto esperado por página; si una página
  // cambia su mensaje, este test lo dice en vez de dejarlo pasar.
  const WA_POR_PAGINA = {
    [SOLAR]: 'wa.me/56944069154?text=Hola%2C%20vengo%20de%20la%20gu%C3%ADa%20solar%20de%20CABLE%20VIVO',
    'guias/energia-solar/index.html': 'wa.me/56944069154?text=Hola%2C%20vengo%20de%20la%20gu%C3%ADa%20de%20energ%C3%ADa%20solar%20de%20CABLE%20VIVO',
    [CAIDA]: 'wa.me/56944069154?text=Hola%2C%20vengo%20de%20la%20gu%C3%ADa%20de%20ca%C3%ADda%20de%20tensi%C3%B3n%20de%20CABLE%20VIVO',
    'guias/fallas/index.html': 'wa.me/56944069154?text=Hola%2C%20vengo%20de%20las%20gu%C3%ADas%20de%20fallas%20de%20CABLE%20VIVO',
    [CALC_SOLAR]: 'wa.me/56944069154?text=Hola%2C%20vengo%20de%20la%20calculadora%20solar%20de%20CABLE%20VIVO',
    [CALC_CAIDA]: 'wa.me/56944069154?text=Hola%2C%20vengo%20de%20la%20calculadora%20de%20ca%C3%ADda%20de%20tensi%C3%B3n%20de%20CABLE%20VIVO',
    'calculadoras/index.html': 'wa.me/56944069154?text=Hola%2C%20vengo%20de%20las%20calculadoras%20de%20CABLE%20VIVO',
  };
  for (const rel of CON_WIDGET) {
    const html = leer(rel);
    assert.ok(html.includes('Hablar con un instalador autorizado clase A'), `falta el botón de contacto en ${rel}`);
    assert.ok(html.includes(WA_POR_PAGINA[rel] ?? WA), `falta el enlace de WhatsApp con su mensaje prellenado en ${rel}`);
    assert.ok(html.includes(MAIL), `falta el mailto en ${rel}`);
    const inicio = html.indexOf('<details class="sol-chat"');
    const widget = html.slice(inicio, html.indexOf('</details>', inicio));
    assert.ok(!widget.includes('Hablar con Felipe'), `el botón dice Felipe en ${rel}`);
    assert.ok(widget.includes('Hablar con un instalador autorizado clase A'), `el botón no dice el texto certificado en ${rel}`);
  }
  // La 404 no lleva widget y por tanto tampoco contacto.
  assert.ok(!leer('404.html').includes('Hablar con un instalador autorizado clase A'), 'el contacto se coló en la 404');
});

test('W11: el botón es píldora con «Pregúntale a Sol» visible en escritorio y círculo de 56 px en móvil, con pulso único que respeta reduced-motion (corrección coordinador 10 dic 2026)', () => {
  const comp = fs.readFileSync(path.join(RAIZ, 'src/components/ChatSol.astro'), 'utf8');
  assert.ok(comp.includes('@keyframes sol-pulso'), 'falta el pulso de atención');
  assert.ok(comp.includes('animation: sol-pulso 2.6s ease-out 1'), 'el pulso no es único al cargar');
  assert.ok(comp.includes('prefers-reduced-motion: reduce'), 'el pulso no respeta reduced-motion');
  // CORRECCIÓN DEL COORDINADOR (10 dic 2026): el encargo fija el botón
  // visible «☀ Pregúntale a Sol»; el círculo solo-sol del rediseño
  // queda solo en móvil. En escritorio, panel cerrado, el botón es
  // píldora de 60 px de alto con el texto visible (la clase .sol-sr se
  // neutraliza solo ahí); la puerta de esquina libre sigue evitando
  // que tape contenido.
  assert.ok(comp.includes('width: 60px'), 'el botón flotante no mide 60 px');
  assert.ok(comp.includes('height: 60px'), 'el botón flotante no mide 60 px de alto');
  assert.ok(comp.includes('width: 56px'), 'el botón flotante no mide 56 px en móvil');
  assert.ok(comp.includes('border-radius: 50%'), 'el botón flotante no es circular en móvil');
  assert.ok(comp.includes('.sol-chat:not([open]) .sol-boton {'), 'falta la píldora de escritorio con el panel cerrado');
  assert.ok(comp.includes('.sol-chat:not([open]) .sol-boton-texto {'), 'falta el texto visible del botón en escritorio');
  assert.ok(leer(HOME).includes('Pregúntale a Sol'), 'falta la etiqueta del botón en home');
});

test('W14: panel de 380×600 px en escritorio (rediseño 10 dic 2026)', () => {
  const comp = fs.readFileSync(path.join(RAIZ, 'src/components/ChatSol.astro'), 'utf8');
  assert.ok(comp.includes('width: min(380px, calc(100vw - 32px))'), 'el panel no mide 380 px de ancho');
  assert.ok(comp.includes('height: min(600px, calc(100dvh - 112px))'), 'el panel no mide 600 px de alto');
  assert.ok(comp.includes('border-radius: 16px'), 'el panel no tiene radio 16 px');
  assert.ok(comp.includes('display: flex'), 'el panel no es flex (cabecera y pie fijos)');
  assert.ok(comp.includes('class="sol-cuerpo"'), 'falta el cuerpo con scroll del panel');
  assert.ok(comp.includes('.sol-cuerpo {'), 'falta la regla CSS del cuerpo');
  assert.ok(comp.includes('overscroll-behavior: contain'), 'el área de mensajes no contiene el scroll');
});

test('W15: texto de mensajes 15 px / 1,5, burbuja 75 % con radio 16/4 px y separación 8/12 px', () => {
  const comp = fs.readFileSync(path.join(RAIZ, 'src/components/ChatSol.astro'), 'utf8');
  assert.ok(comp.includes('font-size: 15px'), 'el texto no es 15 px');
  assert.ok(comp.includes('line-height: 1.5'), 'el interlineado no es 1,5');
  assert.ok(comp.includes('max-width: 75%'), 'la burbuja no tiene máximo 75 %');
  assert.ok(comp.includes('padding: 10px 14px'), 'la burbuja no tiene padding 10×14 px');
  assert.ok(comp.includes('border-radius: 4px 16px 16px 16px'), 'la burbuja del bot no tiene radio 4/16');
  assert.ok(comp.includes('border-radius: 16px 4px 16px 16px'), 'la burbuja del usuario no tiene radio 16/4');
  assert.ok(comp.includes('gap: 8px'), 'la separación base no es 8 px');
  assert.ok(comp.includes('margin-top: 4px'), 'el cambio de emisor no suma 4 px (8 + 4 = 12)');
});

test('W16: cabecera de 64 px con avatar de 40 px y «En línea» (rediseño 10 dic 2026)', () => {
  const comp = fs.readFileSync(path.join(RAIZ, 'src/components/ChatSol.astro'), 'utf8');
  assert.ok(comp.includes('height: 64px'), 'la cabecera no mide 64 px');
  assert.ok(comp.includes('class="sol-avatar"'), 'falta el avatar en la cabecera');
  assert.ok(comp.includes('width: 40px'), 'el avatar no mide 40 px');
  assert.ok(comp.includes('font-size: 16px'), 'el nombre no es 16 px');
  assert.ok(comp.includes('font-size: 13px'), 'el subtítulo no es 13 px');
  assert.ok(comp.includes('width: 10px'), 'el punto de estado no mide 10 px');
  assert.ok(comp.includes('En línea'), 'falta el texto «En línea»');
  assert.ok(leer(HOME).includes('En línea'), 'el «En línea» no llega al HTML construido');
  assert.ok(comp.includes('min-height: 44px'), 'el botón Cerrar no tiene zona táctil de 44 px');
});

test('W17: entrada de 48 px con radio 24 px y botón enviar circular de 40 px con zona de 44 px', () => {
  const comp = fs.readFileSync(path.join(RAIZ, 'src/components/ChatSol.astro'), 'utf8');
  assert.ok(comp.includes('height: 48px'), 'la entrada no mide 48 px');
  assert.ok(comp.includes('border-radius: 24px'), 'la entrada no tiene radio 24 px');
  assert.ok(comp.includes('width: 40px'), 'el círculo de enviar no mide 40 px');
  assert.ok(comp.includes('height: 40px'), 'el círculo de enviar no mide 40 px de alto');
  assert.ok(comp.includes('width: 44px'), 'el botón enviar no tiene zona táctil de 44 px');
  assert.ok(comp.includes('aria-label="Enviar mensaje"'), 'falta el nombre accesible de Enviar');
});

test('W18: indicador «escribiendo» de 3 puntos animados, sin texto visible, con anuncio para lectores de pantalla', () => {
  const comp = fs.readFileSync(path.join(RAIZ, 'src/components/ChatSol.astro'), 'utf8');
  assert.ok(!comp.includes("agregar('Sol está escribiendo…"), 'sigue el texto visible «Sol está escribiendo…»');
  assert.strictEqual((comp.match(/<span class="sol-punto(?: |")/g) || []).length, 3, 'el indicador no tiene 3 puntos');
  assert.ok(comp.includes('@keyframes sol-puntos'), 'faltan los fotogramas de los puntos');
  assert.ok(comp.includes('animation: sol-puntos 1.2s ease-in-out infinite'), 'el ciclo no es 1,2 s');
  assert.ok(comp.includes('animation-delay: 0.15s'), 'falta el retraso de 0,15 s');
  assert.ok(comp.includes('animation-delay: 0.3s'), 'falta el retraso de 0,3 s');
  assert.ok(comp.includes('role="status">Sol está escribiendo'), 'falta el anuncio del estado para lectores de pantalla');
  // Con movimiento reducido los puntos quedan fijos, sin animar.
  const rm = comp.indexOf('@media (prefers-reduced-motion: reduce)');
  assert.ok(rm > 0, 'falta la regla de movimiento reducido');
  assert.ok(comp.indexOf('.sol-punto', rm) > rm, 'los puntos no se apagan con movimiento reducido');
});

test('W19: foco visible de 2 px con offset de 2 px en todos los controles del widget', () => {
  const comp = fs.readFileSync(path.join(RAIZ, 'src/components/ChatSol.astro'), 'utf8');
  for (const sel of ['.sol-boton:focus-visible', '.sol-cerrar-panel:focus-visible', '.sol-sugerida-chip:focus-visible', '.sol-form input:focus-visible', '.sol-enviar:focus-visible', '.sol-contacto-boton:focus-visible']) {
    assert.ok(comp.includes(sel), `falta :focus-visible en ${sel}`);
  }
  assert.ok(comp.includes('outline: 2px solid'), 'el foco no es de 2 px');
  assert.ok(comp.includes('outline-offset: 2px'), 'el foco no tiene offset de 2 px');
  assert.ok(!comp.includes('outline: none'), 'hay un outline: none sin reemplazo');
});

test('W20: los mensajes creados por JS llevan el atributo de ámbito de Astro (si no, nacen sin burbuja)', () => {
  const comp = fs.readFileSync(path.join(RAIZ, 'src/components/ChatSol.astro'), 'utf8');
  // Bug preexistente (capturas «antes» 10 dic 2026): Astro marca su CSS
  // con data-astro-cid-* y solo los nodos del servidor lo traen; los
  // mensajes que crea agregar() se veían como texto plano, sin burbuja.
  assert.ok(comp.includes("startsWith('data-astro-cid')"), 'agregar() no copia el atributo de ámbito');
  assert.ok(comp.includes('querySelectorAll(\'span\')'), 'los puntos del «escribiendo» no copian el atributo de ámbito');
});

test('W21: la puerta de esquina libre solo se cierra si el botón tapa un control accionable (corrección auditoría 10 dic 2026)', () => {
  const comp = fs.readFileSync(path.join(RAIZ, 'src/components/ChatSol.astro'), 'utf8');
  // Antes la lista era todo el contenido (P, H1–H6, LI, TD, SPAN, STRONG,
  // EM, IMG, CODE...): en móvil el botón solo aparecía en 3 de 16
  // posiciones de la home y en la calculadora de caída recién con
  // scrollY ≈ 9.938 de 10.782 px. Ahora solo accionables: un flotante
  // de 56 px sobre texto no impide leer ni pulsar nada.
  assert.ok(!comp.includes('ETIQUETAS_CONTENIDO_SOL'), 'sigue la lista vieja de todo el contenido');
  const m = comp.match(/const ETIQUETAS_ACCIONABLES_SOL = new Set\(\[([^\]]*)\]\);/);
  assert.ok(m, 'falta el conjunto de etiquetas accionables');
  const lista = m[1];
  for (const t of ['A', 'BUTTON', 'INPUT', 'SELECT', 'TEXTAREA', 'SUMMARY', 'LABEL']) {
    assert.ok(lista.includes(`'${t}'`), `falta el accionable ${t} en la puerta`);
  }
  for (const t of ['P', 'H1', 'SPAN', 'STRONG', 'EM', 'IMG', 'CODE', 'LI', 'TD']) {
    assert.ok(!lista.includes(`'${t}'`), `el contenido ${t} sigue cerrando la puerta`);
  }
  // Lote auditoría 17 dic 2026 (B9): el botón Sol se ve al aterrizar en
  // móvil; ya no se oculta arriba del todo. Se conserva oculto mientras
  // se desplaza y nunca oculto con el panel abierto.
  assert.ok(!comp.includes('scrollY < 100'), 'volvió el ocultado al aterrizar en móvil (B9)');
  assert.ok(comp.includes('desplazandoSol'), 'se perdió el ocultado al desplazar');
  assert.ok(comp.includes("if (chat.open) { chat.classList.remove('sol-oculto'); return; }"), 'el botón se oculta con el panel abierto');
});

test('W22: el panel colapsado no se dispone (corrección auditoría 10 dic 2026)', () => {
  const comp = fs.readFileSync(path.join(RAIZ, 'src/components/ChatSol.astro'), 'utf8');
  // El `display: flex` de .sol-panel anulaba el `display: none` del UA
  // para los hijos de un <details> cerrado: el panel colapsado se
  // disponía con el ancho del botón (56 px) y sus hijos desbordaban el
  // viewport hasta x=506 en 390 px (título 345–414, ✕ Cerrar 422–506,
  // Enviar 345–424). Con el panel cerrado no se dispone nada.
  assert.ok(comp.includes('.sol-chat:not([open]) .sol-panel {'), 'falta la regla del panel colapsado');
  const regla = comp.match(/\.sol-chat:not\(\[open\]\) \.sol-panel \{[^}]*\}/);
  assert.ok(regla, 'no se pudo aislar la regla del panel colapsado');
  assert.ok(/display:\s*none/.test(regla[0]), 'el panel colapsado no tiene display: none');
  // El panel abierto sigue siendo flex (rediseño 10 dic 2026): alguna
  // de las reglas .sol-panel (base o móvil) trae display: flex, y la
  // del colapsado es la única con display: none.
  const reglas = [...comp.matchAll(/\.sol-panel \{[^}]*\}/g)].map((m) => m[0]);
  assert.ok(reglas.length > 0, 'falta la regla base .sol-panel');
  assert.ok(reglas.some((r) => /display:\s*flex/.test(r)), 'el panel abierto dejó de ser flex');
  assert.strictEqual(reglas.filter((r) => /display:\s*none/.test(r)).length, 1, 'más de una regla .sol-panel esconde el panel');
});

test('W13: al llegar la respuesta de Sol el chat baja al final (B5, cacería de bugs 8 dic 2026)', () => {
  const comp = fs.readFileSync(path.join(RAIZ, 'src/components/ChatSol.astro'), 'utf8');
  // Rediseño 10 dic 2026: el que desplaza es el cuerpo del panel
  // (.sol-cuerpo), no la lista; la lista ya no tiene scroll propio.
  // El scroll sigue estando al agregar el mensaje y en el finally.
  assert.strictEqual((comp.match(/cuerpo\.scrollTop = cuerpo\.scrollHeight;/g) || []).length, 3, 'el scroll debe estar en agregar(), en el finally y en la degradación offline (22 dic)');
  const fin = comp.indexOf('} finally {');
  assert.ok(fin > 0, 'falta el finally');
  assert.ok(comp.indexOf('cuerpo.scrollTop = cuerpo.scrollHeight;', fin) > fin, 'el finally no baja al final');
  assert.ok(comp.includes("getElementById('sol-cuerpo')"), 'falta el cuerpo del panel');
});
