// calculadoras-orden-3d.test.cjs — Tests del plan mejorado orden+3D
// (5 dic 2026, consenso cerrado 2–0). Se corre con:
// node --test tests/calculadoras-orden-3d.test.cjs
// Requiere haber corrido antes `npm run build` (lee dist/ y src/).
// Cubre (nivel estático/fuente; lo conductual —clics, foco, zoom— se
// verifica con Playwright en verificacion-orden-3d/):
// T84 secciones plegables con títulos+descripciones exactas (decisión 10/11)
// T85 «Ver resultado» abre la sección con el error (regla 12)
// T86 temperatura vacía = error visible (condición 1, ya cubierta a nivel
//      motor en botones-calculadora.test.cjs; aquí la validación de la UI)
// T87/T88 diagrama de caída: estado por el límite elegido; sin datos
//      válidos, «Resultado pendiente» (decisión 4)
// T89/T90/T91 zoom por parte, cambio de modo, teclado (decisiones 3 y 8)
// T92 presupuesto estable (decisión 15)
// T93/T103 selectores solares en HTML (decisión 17; datos en
//      calculadoras-datos-solar.test.cjs)
// T94 580 W recalcula (motor; la ficha Jinko vive en medidas-solar.js)
// T96 tensión por país: no se sobrescribe hasta aceptar (decisión 20)
// T97 modo corriente/potencia conserva el texto incompleto (decisión 21)
// T98/T99 casa solar: selección sin mutación; zoom por parte (decisiones 6–7)
// T100 sin JavaScript: ejemplo + SVG estático + secciones (decisión 13)
// T101/T102/T104 «Otro valor» en tensión/sección/protecciones: el valor
//      manual se usa en el cálculo y queda marcado (aclaración 5 dic 2026)
// El §2 v7 NO se toca (B1, en botones-calculadora.test.cjs).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const solar = require('../public/js/calculadora-solar.js');
const medidasSolar = require('../public/js/datos/medidas-solar.js');
const medidasCaida = require('../public/js/datos/medidas-caida.js');

const RAIZ = path.join(__dirname, '..');
const DIST = path.join(RAIZ, 'dist');
const leer = (rel) => fs.readFileSync(path.join(DIST, rel), 'utf8');
const leerSrc = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');
const ARTICULO = 'guias/fallas/caida-de-tension-cable-largo/index.html';
const CALC = 'calculadoras/caida-de-tension/index.html';
const SOLAR = 'calculadoras/cuantos-paneles-solares/index.html';
const INDICE = 'calculadoras/index.html';

test('T84 — Secciones plegables de caída con títulos y descripciones exactos (decisión 10)', () => {
  for (const rel of [ARTICULO, CALC]) {
    const html = leer(rel);
    assert.match(html, /<section id="datos-calculo" aria-labelledby="titulo-datos-calculo">/, rel);
    assert.match(html, /Ingresa la alimentación, el tramo y los datos de la carga/, rel);
    assert.match(html, /<section id="resultado" aria-labelledby="calc-resultado-titulo">/, rel);
    assert.match(html, /Consulta la caída, la tensión que llega y el veredicto/, rel);
    assert.match(html, /Límites y ajustes avanzados/, rel);
    assert.match(html, /Revisa los límites, el conductor y la opción de otro tramo/, rel);
    assert.match(html, /Método, fórmula y supuestos/, rel);
    assert.match(html, /Revisa la fórmula, los valores usados y los supuestos del cálculo/, rel);
    assert.match(html, /Comparar secciones/, rel);
    assert.match(html, /Compara el resultado con las secciones disponibles/, rel);
    assert.match(html, /Explorar el dibujo/, rel);
    assert.match(html, /Haz clic o toca una parte para editar su dato/, rel); // v4-opt D12
    assert.match(html, /Simulación guiada/, rel);
    assert.match(html, /Practica los pasos disponibles con los datos del cálculo/, rel);
    assert.match(html, /Presupuesto estimado \(educativo\)/, rel);
    assert.match(html, /Revisa las partidas y completa precios para estimar un total/, rel);
    // Abierto por defecto (6 dic 2026, ronda v3): el dibujo plegado al
    // final era la causa raíz de que el usuario no viera los cambios.
    // El resto sigue plegado por defecto.
    assert.match(html, /<details class="diagrama-detalle" id="explorar-dibujo" open>/, rel);
    for (const id of ['calc-ajustes', 'calc-formula', 'calc-comparador-detalle', 'calc-simulacion-detalle', 'calc-presupuesto-detalle']) {
      assert.doesNotMatch(html, new RegExp('<details[^>]*id="' + id + '"[^>]*open'), rel + ' ' + id);
    }
  }
});

test('T84b — Secciones de la calculadora solar con títulos y descripciones exactos (decisión 11)', () => {
  const html = leer(SOLAR);
  assert.match(html, /<section id="datos-calculo" aria-labelledby="titulo-datos-calculo">/);
  assert.match(html, /Ingresa el consumo, el panel y las condiciones disponibles/);
  assert.match(html, /<section id="resultado" aria-labelledby="solar-resultado-titulo">/);
  // Descripción actualizada en dibujos v2 (resultado llano: qué necesitas —
  // paneles, techo, inversor y, si quieres, baterías); la anterior era
  // «Consulta los paneles necesarios, la potencia y el área estimadas».
  assert.match(html, /Consulta qué necesitas: paneles, techo, inversor y, si quieres, baterías/);
  assert.match(html, /Método, fórmula y supuestos/);
  assert.match(html, /Revisa cómo se obtiene la estimación y qué condiciones utiliza/);
  assert.match(html, /Explorar la casa/);
  assert.match(html, /Haz clic o toca un panel para ver su ficha\./); // v4-opt D12
  assert.match(html, /Ficha del panel seleccionado: panel 1 de 5/);
  // Descripción actualizada 6 dic 2026 (bug del usuario: la ficha ahora se
  // abre al seleccionar y permite editar los datos del panel); la anterior
  // era «Consulta el aporte estimado y los datos globales del panel».
  assert.match(html, /Consulta el aporte estimado y edita los datos del panel/);
  assert.match(html, /Presupuesto estimado \(educativo\)/);
  assert.match(html, /Revisa las partidas disponibles y completa sus precios/);
  // Abierta por defecto (6 dic 2026, ronda v3): la casa plegada al final
  // era la causa raíz de que el usuario no viera ningún dibujo al entrar.
  // La ficha del panel sigue plegada: se abre solo al seleccionar un panel.
  assert.match(html, /<details class="diagrama-detalle" id="explorar-casa" open>/);
  for (const id of ['solar-metodo', 'solar-ficha', 'solar-presupuesto']) {
    assert.doesNotMatch(html, new RegExp('<details[^>]*id="' + id + '"[^>]*open'), id);
  }
});

test('T84c — La página solar existe y está enlazada desde el índice de calculadoras', () => {
  const html = leer(SOLAR);
  assert.match(html, /Calculadora solar: ¿cuántos paneles necesito\?/);
  assert.match(html, /Con estos datos, necesitas 5 paneles de 550 W/);
  const indice = leer(INDICE);
  assert.match(indice, /href="\/calculadoras\/cuantos-paneles-solares\/"/);
  assert.match(indice, /Calculadora solar: ¿cuántos paneles necesito\?/);
  assert.doesNotMatch(indice, /no construida todavía/);
});

test('T85 — «Ver resultado» abre la sección con el error y enfoca el campo (regla 12)', () => {
  const ui = leerSrc('public/js/calculadora-ui.js');
  // Errores en ajustes: abre el <details> de ajustes antes de enfocar.
  assert.match(ui, /if \(primero\.enAjustes\) \{\s*const det = \$\('calc-ajustes'\);\s*if \(det\) det\.open = true;/);
  // «Ir al campo» (simulación): abre el <details> que contiene el campo.
  assert.match(ui, /const detSim = \$\('calc-simulacion-detalle'\);/);
  assert.match(ui, /if \(detSim\) detSim\.open = true;/);
  const uiSolar = leerSrc('public/js/calculadora-solar-ui.js');
  assert.match(uiSolar, /campo\.focus\(\);/);
});

test('T86 — Temperatura vacía: la UI la valida como error (condición 1)', () => {
  const ui = leerSrc('public/js/calculadora-ui.js');
  assert.match(ui, /La temperatura debe estar entre 0 y 100 °C\./);
  assert.match(ui, /tempC.*trim\(\) === ''/);
});

test('T87 — Diagrama de caída: estado por el límite del tramo ELEGIDO, en la carga; sin umbrales fijos ni rotación (decisión 4)', () => {
  const js = leerSrc('public/js/caida-diagrama.js');
  assert.match(js, /supera el límite configurado de/);
  assert.match(js, /dentro del límite configurado de/);
  assert.match(js, /veredictoTramo\(r\.pct, tramo, limiteTramo\)/);
  assert.match(js, /diagrama-error/);
  assert.doesNotMatch(js, /NO CONFORME/);
  assert.doesNotMatch(js, /rotación|rotate\(/);
  // El tablero nunca se marca como defectuoso: la clase de error solo se
  // aplica al grupo de la bomba.
  assert.match(js, /grupoBomba\.classList\.toggle\('diagrama-error'/);
  assert.doesNotMatch(js, /tablero.*diagrama-error|diagrama-error.*tablero/);
});

test('T88 — Diagrama de caída: sin datos válidos, «Resultado pendiente», sin estado eléctrico (decisión 4)', () => {
  const js = leerSrc('public/js/caida-diagrama.js');
  assert.match(js, /Resultado pendiente: revisa los datos indicados/);
  assert.match(js, /est\.valido = false/);
  const html = leer(CALC);
  assert.match(html, /Caída 5,0 %: supera el límite configurado de 3 %/);
});

// T89 REESCRITO (dibujos v2, A2, consenso 2–0): ya NO hay zoom automático
// de 1,4× al activar una parte; activar abre el popover anclado (HTML
// Popover API, sondeo §4.1) con su campo en contexto y foco, sin
// desplazar la página. El zoom es solo manual (campo + botones −/+);
// «Cerrar acercamiento» aparece solo con zoom distinto de 1× y devuelve
// el foco. El test anterior asumía zoom por parte y campo en la ficha de
// abajo; ese comportamiento quedó derogado por A2.
test('T89 — Diagrama caída: activar una parte abre el popover anclado con su campo en contexto y foco, SIN zoom automático; el zoom es manual (A2, consenso 2–0, dibujos v2)', () => {
  const js = leerSrc('public/js/caida-diagrama.js');
  assert.doesNotMatch(js, /zoomParte/);
  assert.doesNotMatch(js, /aplicarZoom\(1\.4/);
  assert.doesNotMatch(js, /ORIGEN_PARTE/);
  assert.match(js, /function abrirPopover\(parte, enfocarCampo\)/);
  assert.match(js, /primer\.focus\(\{ preventScroll: true \}\)/);
  assert.match(js, /Distancia de ida \(m\)/);
  assert.match(js, /Tensión de alimentación \(V\)/);
  assert.match(js, /Corriente de la carga \(A\)/);
  assert.match(js, /ev\.key === 'Escape' && popoverAbierto/);
  assert.match(js, /cerrarPopover\(true\)/);
  assert.match(js, /btnCerrarZoom\.hidden = z === 1/);
  const comp = leerSrc('src/components/DiagramaCaida.astro');
  assert.match(comp, /id="diagrama-cerrar-zoom" hidden/);
  // Popover API con fallback a <div> (sondeo §4.1).
  assert.match(js, /showPopover/);
  assert.match(js, /hidePopover/);
  assert.match(js, /position-area/);
  assert.match(comp, /popover="auto"/);
});

// T89e (5 dic 2026, bug del usuario): el popover no tenía cómo confirmar —
// el Enter no hacía nada y el único botón («Cerrar») quedaba abajo y a
// veces fuera de vista. Ahora hay «Aceptar», Enter confirma y cierra, y
// el popover entero queda dentro del viewport (con su botón visible).
test('T89e — Popover: botón «Aceptar» visible + Enter confirma y cierra + popover entero en el viewport', () => {
  const comp = leerSrc('src/components/DiagramaCaida.astro');
  assert.match(comp, /id="diagrama-popover-aceptar">Aceptar<\/button>/);
  assert.match(comp, /class="diagrama-popover-acciones"/);
  const js = leerSrc('public/js/caida-diagrama.js');
  assert.match(js, /btnAceptarPopover\.addEventListener\('click'/);
  assert.match(js, /ev\.key === 'Enter' && ev\.target && ev\.target\.tagName === 'INPUT'/);
  // Clamp vertical en ambas vías (API y fallback): el borde inferior no
  // pasa del viewport/visor menos 8 px; si no cabe, altura con scroll.
  assert.match(js, /window\.innerHeight - ph - 8/);
  assert.match(js, /vrect\.height - ph - 8/);
  assert.match(js, /popover\.style\.maxHeight = ph \+ 'px'/);
  // Al desplazar la página el popover sigue a la parte (fixed).
  assert.match(js, /window\.addEventListener\('scroll', reponerPopoverAPI, true\)/);
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.diagrama-popover-acciones \{ display: flex;/);
});

// T89f (5 dic 2026, bug del usuario): los cuadros de texto de las
// calculadoras estaban disparejos — dos columnas con etiquetas de distinta
// altura y números de 7 rem junto al slider. Ahora todos los campos van
// en una misma columna, a lo ancho y con la misma altura (48 px, regla
// global de input/select). El cuadro amarillo del foco en los paneles de
// la casa también se quita (igual que en T91): el foco sigue visible por
// el borde amarillo del panel.
test('T89f — Campos de las calculadoras en una columna, mismo ancho y altura; sin outline rectangular en los paneles', () => {
  const css = leerSrc('src/styles/global.css');
  assert.doesNotMatch(css, /\.campo-grupo\.dos \{ grid-template-columns: 1fr 1fr/);
  assert.match(css, /\.campo-fila \{ display: flex; flex-direction: column;/);
  assert.match(css, /\.campo-fila input\[type="number"\] \{ flex: none; width: 100%; \}/);
  assert.match(css, /\.campo-fila input\[type="range"\] \{ flex: none; width: 100%; \}/);
  assert.match(css, /\.casa-panel:focus \{ outline: none; \}/);
  // 2.ª parte (5 dic 2026): el fieldset, el <details> de ajustes, el
  // bloque de norma y el <details> de simulación tenían padding
  // horizontal y sus campos quedaban más adentro y más angostos.
  assert.match(css, /#calc-form fieldset, #calc-form details\.avanzado, #calc-form \.bloque-norma,\n\s*#calc-form \.simulacion-detalle \{ padding-left: 0; padding-right: 0; \}/);
  assert.match(css, /#calc-form fieldset \{ margin-left: 0; margin-right: 0; \}/);
});

test('T90 — Cambio de modo cierra el zoom; en Vista números el SVG se oculta y queda fuera del teclado (decisión 8)', () => {
  for (const rel of ['public/js/caida-diagrama.js', 'public/js/solar-diagrama.js']) {
    const js = leerSrc(rel);
    assert.match(js, /cerrarZoom\(false\);/);
    assert.match(js, /svg\.hidden = numeros;/);
    assert.match(js, /aria-hidden/);
  }
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.modo-numeros \.diagrama-visor \{ display: none; \}/);
});

test('T91 — Teclado del diagrama: Tab + Enter/Espacio en cada parte; foco visible (decisión 2)', () => {
  const comp = leerSrc('src/components/DiagramaCaida.astro');
  assert.match(comp, /tabindex="0" role="button" aria-label="Tablero/);
  assert.match(comp, /tabindex="0" role="button" aria-label="Cable/);
  assert.match(comp, /tabindex="0" role="button" aria-label="Bomba/);
  const js = leerSrc('public/js/caida-diagrama.js');
  assert.match(js, /ev\.key === 'Enter' \|\| ev\.key === ' '\)/);
  const css = leerSrc('src/styles/global.css');
  // Bug 5 dic 2026 (usuario): el outline rectangular amarillo sobre el <g>
  // SVG dibujaba un cuadro que englobaba la parte y se salía de sus formas
  // (cortaba el cable, la línea de suelo y los rótulos). El foco sigue
  // siendo visible — halo azul — sin rectángulo: el outline queda en none.
  // Ronda v4 (B1): la regla era solo :focus-visible y con clic de mouse
  // :focus-visible NO se cumple, así que Chromium dibujaba su outline por
  // defecto (auto 5px); la regla es :focus (cubre ratón y teclado).
  // En v3 ya no hay cara-frente que bordear (el tablero y la bomba son
  // frontales/laterales, no isométricos) ni badge «Clic para editar»:
  // el halo es el único realce, y la ayuda vive bajo el dibujo.
  assert.match(css, /\.diagrama-parte:focus \{ outline: none; \}/);
  assert.match(css, /\.diagrama-parte:hover, \.diagrama-parte:focus, \.diagrama-parte:focus-visible, \.diagrama-parte\.seleccionada \{ filter: drop-shadow\(0 0 6px rgba\(29, 78, 216, 0\.55\)\); \}/);
  assert.doesNotMatch(css, /diagrama-cara-frente/);
  assert.doesNotMatch(comp, /diagrama-cara-frente/);
  assert.doesNotMatch(comp, /etiqueta-accion/);
});

test('T92 — Presupuesto estable: mismas 7 filas, total con espacio reservado, sin «cero reflow» prometido (decisión 15)', () => {
  const html = leer(CALC);
  assert.match(html, /Total incompleto: faltan 7 precios/);
  assert.match(html, /<div class="pres-totales">/);
  const css = leerSrc('src/styles/global.css');
  // 8rem (no 4.5rem): T92b midió que el subtotal «Subtotal de partidas con
  // precio: $110.000.000» ocupa 2 líneas a 390 px y la zona crecía 24 px al
  // completar un precio; la reserva debe cubrir el estado más alto.
  assert.match(css, /\.pres-totales \{ min-height: 8rem; \}/);
  assert.match(css, /font-variant-numeric: tabular-nums/);
  assert.doesNotMatch(leerSrc('src/components/CalculadoraCaidaTension.astro'), /cero reflow/i);
  assert.match(leerSrc('src/components/CalculadoraCaidaTension.astro'), /[Ss]in saltos al editar precios dentro del presupuesto abierto/);
});

test('T93 — Selector solar en HTML: 450–660 W + «Otro valor», por defecto 550 W; 400/500/560 NO son opciones (decisión 17)', () => {
  const html = leer(SOLAR);
  for (const w of ['450', '475', '550', '555', '580', '600', '605', '610', '645', '650', '660']) {
    assert.match(html, new RegExp('<option value="' + w + '"[^>]*>' + w + ' W</option>'), w);
  }
  assert.match(html, /<option value="550" selected>550 W<\/option>/);
  assert.match(html, /<option value="otro">Otro valor…<\/option>/);
  assert.doesNotMatch(html, /<option value="400">/, '400 W no es opción');
  assert.doesNotMatch(html, /<option value="500">/, '500 W no es opción');
  assert.doesNotMatch(html, /<option value="560">/, '560 W no es opción');
  assert.match(html, /Elige una potencia comercial o ingresa otra; corresponde al panel, no a la instalación completa/);
});

test('T94 — Cambiar 550 → 580 W recalcula con el motor v7 (5 paneles, 2,90 kWp)', () => {
  const d = solar.estimarSolar({ consumo: 300, potenciaW: 580, hsp: 5.73, pr: 0.80, margen: true, orientacion: 'norte', comuna: 'Santiago' });
  assert.equal(d.paneles, 5);
  assert.equal(d.potenciaKWp, 2.9);
  assert.equal(d.techoNecesario, 13);
  assert.ok(Math.abs(d.kwhPorPanelConMargen - 73.380672) < 1e-9);
  // La ficha muestra la referencia Jinko 580 W identificada por modelo.
  const ref = medidasSolar.referenciaVoltajes(580);
  assert.equal(ref.modelo, 'Jinko Tiger Neo JKM580N-72HL4-BDV');
  assert.equal(ref.vmp.valor, 43.88);
  assert.equal(ref.voc.valor, 52.50);
  // Elegir potencia NO cambia el área en silencio: la UI no escribe el área.
  const ui = leerSrc('public/js/calculadora-solar-ui.js');
  assert.doesNotMatch(ui, /\$\('solar-area'\)\.value =/);
});

test('T95 — Ficha de 605/610/645/660 W: «Sin rango adoptado» en la UI; 660 W solo Vmpp/Impp, sin Voc (decisión 22)', () => {
  const ui = leerSrc('public/js/calculadora-solar-ui.js');
  assert.match(ui, /sin Voc\./);
  assert.match(ui, /Solo Vmpp /);
  for (const w of [605, 610, 645]) {
    const ref = medidasSolar.referenciaVoltajes(w);
    assert.equal(ref.sinRango, true);
    assert.equal(ref.texto, 'Sin rango adoptado; consulta la ficha de tu modelo');
  }
  const ref660 = medidasSolar.referenciaVoltajes(660);
  assert.equal(ref660.sinRango, true);
  assert.equal(ref660.vmpp.valor, 38.12);
  assert.equal(ref660.impp.valor, 17.32);
  assert.equal(ref660.voc, undefined);
});

test('T96 — Tensión por país: el selector ofrece solo las tensiones del país y sistema; cambiar de país NO cambia la tensión hasta aceptar «Usar tensión sugerida» (decisión 20)', () => {
  // Oferta por país y sistema (datos verificados; Argentina distingue
  // histórico de nominal actual con etiqueta).
  assert.deepEqual(medidasCaida.tensionesPorPais('chile', 'monofasico').map((t) => t.valor), [220]);
  assert.deepEqual(medidasCaida.tensionesPorPais('chile', 'trifasico').map((t) => t.valor), [380]);
  assert.deepEqual(medidasCaida.tensionesPorPais('espana', 'monofasico').map((t) => t.valor), [230]);
  assert.deepEqual(medidasCaida.tensionesPorPais('espana', 'trifasico').map((t) => t.valor), [400]);
  assert.deepEqual(medidasCaida.tensionesPorPais('eeuu', 'monofasico').map((t) => t.valor), [120, 240]);
  assert.deepEqual(medidasCaida.tensionesPorPais('eeuu', 'trifasico').map((t) => t.valor), [208, 480]);
  assert.deepEqual(medidasCaida.tensionesPorPais('mexico', 'monofasico').map((t) => t.valor), [127]);
  assert.deepEqual(medidasCaida.tensionesPorPais('mexico', 'trifasico').map((t) => t.valor), [220]);
  assert.deepEqual(medidasCaida.tensionesPorPais('argentina', 'monofasico').map((t) => t.etiqueta),
    ['220 V (monofásico, valor histórico)', '230 V (monofásico, nominal actual)']);
  assert.deepEqual(medidasCaida.tensionesPorPais('peru', 'trifasico').map((t) => t.valor), [380]);
  // La UI reconstruye las opciones al cambiar país/sistema (4 llamadas:
  // perfil, sistema, preset e inicio) desde tensionesPorPais.
  const ui = leerSrc('public/js/calculadora-ui.js');
  assert.match(ui, /function reconstruirOpcionesU\(\)/);
  assert.match(ui, /M\.tensionesPorPais\(estado\.perfil, estado\.sistema\)/);
  assert.equal((ui.match(/reconstruirOpcionesU\(\);/g) || []).length, 4);
  // Si la tensión vigente no está en la nueva oferta, pasa a manual con el
  // MISMO valor (no se sobrescribe); si el manual vigente sí está en la
  // oferta, vuelve a estándar.
  assert.match(ui, /estado\.U = 'otro';/);
  assert.match(ui, /estado\.Umanual = String\(uEf\);/);
  assert.match(ui, /estado\.U = String\(manual\);/);
  // El diagrama usa las opciones reales del DOM, no una lista fija.
  const diag = leerSrc('public/js/caida-diagrama.js');
  assert.match(diag, /Array\.prototype\.map\.call\(sel\.options/);
  assert.doesNotMatch(diag, /var opciones = \['120', '127', '208', '220', '230', '380', '400', '480'\];/);
  // La sugerencia viene de medidas-caida.js y el botón aplica su valor.
  assert.match(ui, /M\.tensionSugerida\(estado\.perfil, estado\.sistema\)/);
  assert.match(ui, /estado\.U = String\(sugerenciaAplicar\)/);
});

// T97 ACTUALIZADO (dibujos v2): la leyenda ahora es «¿Qué datos tienes de
// la carga?» y hay un tercer radio «Corriente y potencia» + selector de
// prioridad; el test anterior pedía la leyenda vieja («¿Qué dato tienes:
// corriente o potencia?»). Se agregan las aserciones del aviso de
// discrepancia (posición GPT del sondeo §2: avisar y preguntar cuál manda,
// sin recálculo instantáneo silencioso) y de la confirmación cuando
// cuadran (muestra el derivado).
test('T97 — Modo corriente/potencia: tercer radio «Corriente y potencia» + selector de prioridad; alternar conserva el texto incompleto; el motor aplica la regla vigente (decisión 21 + dibujos v2)', () => {
  const ui = leerSrc('public/js/calculadora-ui.js');
  // syncModo solo habilita/deshabilita; nunca borra valores.
  const syncModo = ui.match(/function syncModo\(\) \{[\s\S]*?\n    \}/);
  assert.ok(syncModo, 'existe syncModo');
  assert.match(syncModo[0], /disabled/);
  assert.doesNotMatch(syncModo[0], /\.value = ''/);
  const comp = leerSrc('src/components/CalculadoraCaidaTension.astro');
  assert.match(comp, /¿Qué datos tienes de la carga\?/);
  assert.match(comp, /Corriente y potencia/);
  assert.match(comp, /id="calc-prioridad-wrap"/);
  assert.match(comp, /Corriente de la carga \(A\)/);
  assert.match(comp, /Potencia de la carga \(W\)/);
  // Aviso de discrepancia: valores + dato usado, sin sustituir nada.
  assert.match(ui, /La corriente y la potencia no cuadran/);
  assert.match(ui, /Revisa cuál dato está mal: no se puede saber cuál de los dos es/);
  // Si cuadran, se muestra el derivado como confirmación.
  assert.match(ui, /La corriente y la potencia cuadran/);
});

test('T98 — Casa: seleccionar un panel abre el POPOVER anclado, sin abrir la ficha ni desplazar la página (ronda v4, B2, 6 dic 2026)', () => {
  const html = leer(SOLAR);
  assert.match(html, /Ficha del panel seleccionado: panel 1 de 5/);
  // La ficha sigue plegada en el HTML estático y ya NO se abre por JS al
  // seleccionar: el editor al clicar un panel vive en el popover anclado
  // (#casa-popover, dentro del visor). La ficha solo se abre a mano.
  assert.doesNotMatch(html, /<details class="ficha-detalle" id="solar-ficha"[^>]*open/);
  assert.match(html, /<section id="casa-popover" class="diagrama-popover"[^>]*popover="auto"/);
  const js = leerSrc('public/js/calculadora-solar-ui.js');
  // Al llegar 'solar:panel-seleccionado' la ficha NO se abre ni se hace
  // scroll: solo se actualizan su resumen/contenido y el editor.
  const sel = js.match(/document\.addEventListener\('solar:panel-seleccionado'[\s\S]*?\}\);/);
  assert.ok(sel, 'existe el manejo de selección de panel');
  assert.doesNotMatch(sel[0], /fichaDet\.open = true/);
  assert.doesNotMatch(sel[0], /scrollIntoView/);
  assert.match(sel[0], /renderFicha\(ultimoResultado\)/);
  assert.match(sel[0], /syncEditor\(\)/);
  const diagramaOrigen = leerSrc('public/js/solar-diagrama.js');
  assert.match(diagramaOrigen, /despacharSeleccion\('usuario'\)/);
  assert.match(diagramaOrigen, /origen: origen \|\| 'sistema'/);
  // El popover se abre con clic o Enter/Espacio (abrir: true); las flechas
  // mueven la selección sin abrirlo. El foco entra al primer campo del
  // popover (con preventScroll: sin desplazar la página) y al cerrar
  // vuelve al panel.
  assert.match(diagramaOrigen, /seleccionar\(Number\(p\.getAttribute\('data-panel'\)\), \{ abrir: true \}\)/);
  assert.match(diagramaOrigen, /seleccionar\(n, \{ abrir: true \}\)/);
  assert.match(diagramaOrigen, /function abrirPopover\(n\)/);
  assert.match(diagramaOrigen, /primer\.focus\(\{ preventScroll: true \}\)/);
  assert.match(diagramaOrigen, /cerrarPopover\(true\)/);
  // El clic selecciona sin enfocar el panel (el foco va al popover; solo
  // se mueve con flechas, por el roving tabindex).
  const diagrama = leerSrc('public/js/solar-diagrama.js');
  const clic = diagrama.match(/grupo\.addEventListener\('click'[\s\S]*?\}\);/);
  assert.ok(clic, 'existe el manejo de clic en la matriz');
  assert.doesNotMatch(clic[0], /focus\(\)/);
  // Roving tabindex: una parada de Tab + flechas.
  assert.match(diagrama, /tabIndex = activa \? 0 : -1/);
  assert.match(diagrama, /ArrowRight/);
  assert.match(diagrama, /ArrowDown/);
});

// T99 REESCRITO (dibujos v2, A2, consenso 2–0): seleccionar un panel ya NO
// acerca (sin zoom de 1,4× ni origenPanel/zoomParte); el zoom es solo
// manual (campo + botones −/+). Escape resetea el zoom manual y «Cerrar
// acercamiento» vuelve a la vista completa. El test anterior asumía zoom
// por parte al seleccionar; ese comportamiento quedó derogado por A2.
test('T99 — Casa: seleccionar un panel NO acerca (A2); el zoom es manual; Escape o «Cerrar acercamiento» vuelve a la vista completa (decisión 3 + dibujos v2)', () => {
  const js = leerSrc('public/js/solar-diagrama.js');
  assert.doesNotMatch(js, /zoomParte/);
  assert.doesNotMatch(js, /origenPanel/);
  assert.doesNotMatch(js, /aplicarZoom\(1\.4/);
  // El clic selecciona sin enfocar ni acercar.
  const clic = js.match(/grupo\.addEventListener\('click'[\s\S]*?\}\);/);
  assert.ok(clic, 'existe el manejo de clic en la matriz');
  assert.doesNotMatch(clic[0], /focus\(\)/);
  assert.doesNotMatch(clic[0], /aplicarZoom/);
  // Zoom manual: campo + botones; Escape lo resetea; «Cerrar acercamiento»
  // solo visible con zoom distinto de 1×.
  assert.match(js, /ev\.key === 'Escape' && zoomActual\(\) !== 1/);
  assert.match(js, /btnCerrarZoom\.hidden = z === 1/);
  const comp = leerSrc('src/components/CasaSolar.astro');
  assert.match(comp, /id="casa-cerrar-zoom" hidden/);
  assert.match(comp, /Distribución ilustrativa; no representa el techo ni la instalación real/);
  assert.match(comp, /Paneles necesarios: 5/);
});

test('T100 — Sin JavaScript: ejemplo trabajado + SVG estático + secciones + presupuesto visibles en texto (decisión 13)', () => {
  const html = leer(SOLAR);
  assert.match(html, /Caso Santiago, casa de 300 kWh al mes/);
  assert.match(html, /5,73 horas sol pico de promedio anual, en plano inclinado 28° al norte/);
  assert.match(html, /69,6 kWh por panel/);
  assert.match(html, /5 paneles de 550 W/);
  assert.match(html, /2,75 kWp, 13 m²/);
  // SVG estático del caso precargado: 5 paneles dibujados (el primero
  // lleva además la clase «seleccionado»: por eso el conteo acepta el
  // sufijo).
  const paneles = html.match(/class="casa-panel[^"]*"/g) || [];
  assert.equal(paneles.length, 5);
  // Contenido de las secciones en texto (sin JS, los <details> existen).
  assert.match(html, /kWh\/panel\/mes = P\(kW\) × HSP × 30 × PR/);
  assert.match(html, /30 días por mes; paneles sin sombras/);
  // Presupuesto: partidas por definir, sin inventar.
  assert.match(html, /Las partidas del presupuesto solar están por definir/);
  assert.doesNotMatch(html, /Total incompleto: faltan \d+ precios/, 'la solar no promete un total sin partidas');
});

// B4 REESCRITO (dibujos v3, 6 dic 2026): la casa es de DOS vertientes con
// cumbrera común — pendiente frontal norte apoyada en el muro (alero
// y=310 = borde superior del muro) y vertiente opuesta (sur) donde vive la
// chimenea, que EMERGE de la pendiente (su base está dentro, la tapa
// sobresale, como una chimenea real). Los 5 paneles estáticos van en una
// fila horizontal paralela al alero, todos dentro de la pendiente frontal
// y con los mismos vértices que genera solar-diagrama.js (retícula v3
// du/dv desacoplados). La etiqueta «Batería» va sobre la línea de suelo
// (y=428; suelo 430–438), bajo el cuerpo de la batería (termina en
// y=410); la batería lleva bornes +/−, símbolo e inversor con línea.
test('B4 — Casa v3: dos vertientes, paneles en fila sobre la pendiente frontal, chimenea que emerge de la vertiente opuesta, batería con +/− e inversor', () => {
  const comp = leerSrc('src/components/CasaSolar.astro');
  const techo = comp.match(/<polygon points="([^"]+)" class="techo" \/>/)[1]
    .trim().split(/\s+/).map((s) => s.split(',').map(Number));
  assert.deepEqual(techo, [[130, 310], [190, 200], [480, 200], [400, 310]]);
  // El alero (y=310) coincide con el borde superior del muro.
  assert.match(comp, /<rect x="150" y="310" width="250" height="120" class="muro" \/>/);
  const dentro = (px, py, poly) => {
    let c = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if (((yi > py) !== (yj > py)) && (px < (xj - xi) * (py - yi) / (yj - yi) + xi)) c = !c;
    }
    return c;
  };
  const paneles = [...comp.matchAll(/<polygon class="casa-panel[^"]*"[^>]*points="([^"]+)"/g)]
    .map((m) => m[1].trim().split(/\s+/).map((s) => s.split(',').map(Number)));
  assert.equal(paneles.length, 5);
  const yCentros = [];
  for (const pts of paneles) {
    assert.ok(pts.every(([x, y]) => dentro(x, y, techo)), 'vértice de panel fuera del techo: ' + JSON.stringify(pts));
    const ys = pts.map(([, y]) => y);
    yCentros.push((Math.min(...ys) + Math.max(...ys)) / 2);
  }
  assert.ok(Math.max(...yCentros) - Math.min(...yCentros) <= 2,
    'los paneles no están en una fila horizontal: centros Y ' + JSON.stringify(yCentros));
  // Los paneles estáticos son los mismos que genera el JS (misma
  // geometría v3): se recalculan con la fórmula de solar-diagrama.js y se
  // comparan vértice a vértice.
  const js = leerSrc('public/js/solar-diagrama.js');
  assert.match(js, /return \[130 \+ 60 \* u \+ 270 \* v, 310 - 110 \* u\];/);
  const punto = (u, v) => [130 + 60 * u + 270 * v, 310 - 110 * u];
  const esquinas = (indice, mostrar) => {
    const cols = Math.min(5, mostrar), rows = Math.ceil(mostrar / cols);
    const dv = 0.90 / cols, du = 0.80 / rows;
    const v0 = 0.05 + (0.90 - cols * dv) / 2;
    const u0 = 0.10 + (0.80 - rows * du) / 2;
    const c = indice % cols, r = Math.floor(indice / cols);
    const cv = v0 + c * dv, cu = u0 + r * du, iu = 0.08 * du, iv = 0.08 * dv;
    return [[cu + iu, cv + iv], [cu + du - iu, cv + iv],
      [cu + du - iu, cv + dv - iv], [cu + iu, cv + dv - iv]]
      .map(([u, v]) => punto(u, v).map((n) => Number(n.toFixed(1))));
  };
  paneles.forEach((pts, i) => assert.deepEqual(pts, esquinas(i, 5),
    'el panel estático ' + (i + 1) + ' no coincide con lo que genera el JS'));
  // Chimenea en la vertiente opuesta (techo-lado): la BASE está dentro de
  // la pendiente y la tapa sobresale por arriba (emerge, no flota).
  const lado = comp.match(/<polygon points="([^"]+)" class="techo-lado" \/>/)[1]
    .trim().split(/\s+/).map((s) => s.split(',').map(Number));
  assert.deepEqual(lado, [[400, 310], [480, 200], [540, 240], [460, 340]]);
  const chim = comp.match(/<rect x="(\d+)" y="(\d+)" width="(\d+)" height="(\d+)" class="chimenea" \/>/);
  const [cx, cy, cw, ch] = chim.slice(1).map(Number);
  assert.deepEqual([cx, cy, cw, ch], [494, 206, 22, 46]);
  assert.ok(dentro(cx, cy + ch, lado) && dentro(cx + cw, cy + ch, lado),
    'la base de la chimenea no nace dentro de la vertiente opuesta');
  const solapa = paneles.some((pts) => {
    const xs = pts.map(([x]) => x), ys = pts.map(([, y]) => y);
    return !(cx + cw <= Math.min(...xs) || cx >= Math.max(...xs) || cy + ch <= Math.min(...ys) || cy >= Math.max(...ys));
  });
  assert.ok(!solapa, 'la chimenea se solapa con un panel');
  // Batería: cuerpo + bornes +/− + símbolo + etiqueta + inversor con línea.
  assert.match(comp, /<text x="364" y="336"[^>]*class="borne-simbolo">\+<\/text>/);
  assert.match(comp, /<text x="378" y="336"[^>]*class="borne-simbolo">−<\/text>/);
  assert.match(comp, /<line x1="366" y1="368" x2="366" y2="392" class="bateria-simbolo-largo" \/>/);
  assert.match(comp, /<line x1="376" y1="374" x2="376" y2="386" class="bateria-simbolo-corto" \/>/);
  assert.match(comp, /<rect x="314" y="352" width="30" height="40"[^>]*class="inversor" \/>/);
  assert.match(comp, /<line x1="344" y1="372" x2="352" y2="372" class="cable-bateria" \/>/);
  assert.match(comp, />Inversor<\/text>/);
  // C2 (6 dic 2026) + ronda v4 B3 + v4-opt D5: los dos rótulos van a 16 px
  // (.etiqueta-dibujo-chica), como LLAMADAS EXTERNAS con línea guía, fuera
  // de encima de los iconos. «Inversor» sobre el inversor (x=329, y=344,
  // muro libre entre alero y bornes); «Batería» en el muro lateral
  // (x=404, y=384, con guía desde el banco). Antes iban bajo los iconos
  // (355,406 / 371,428) con 2,7 px de hueco entre bboxes e ilegibles a
  // 390 px. La «Batería» sigue con el texto corto (el largo del banco
  // vive en el pie HTML #casa-bateria-pie).
  assert.match(comp, /<text x="329" y="344" text-anchor="middle" class="etiqueta-dibujo etiqueta-dibujo-chica">Inversor<\/text>/);
  assert.match(comp, /<line x1="329" y1="347" x2="329" y2="352" class="etiqueta-guia" \/>/);
  const bat = comp.match(/<text x="(\d+)" y="(\d+)" class="etiqueta-dibujo etiqueta-dibujo-chica" id="casa-bateria-texto">Batería<\/text>/);
  assert.ok(bat, 'etiqueta Batería: corta, 16 px, en el muro lateral');
  const batX = Number(bat[1]);
  const batY = Number(bat[2]);
  assert.equal(batX, 404, 'etiqueta Batería en x=' + batX + ', debe ir en 404 (muro lateral)');
  assert.ok(batY > 370 && batY < 400, 'etiqueta Batería en y=' + batY + ', debe ir a media altura del banco');
});

test('T101 — «Otro» en tensión: abre el campo manual, se usa en el cálculo y queda marcado (aclaración 5 dic 2026)', () => {
  const comp = leerSrc('src/components/CalculadoraCaidaTension.astro');
  assert.match(comp, /<option value="otro">Otro valor…<\/option>/);
  assert.match(comp, /id="calc-U-manual"/);
  assert.match(comp, /Valor manual, sin verificar contra estándar/);
  const ui = leerSrc('public/js/calculadora-ui.js');
  assert.match(ui, /tensionEfectiva\(\)/);
  assert.match(ui, /String\(estado\.U\)\.trim\(\) === 'otro' \? num\(estado\.Umanual\) : num\(estado\.U\)/);
  assert.match(ui, /La tensión manual debe ser mayor que 0 V\./);
  // El valor manual llega a la ficha de impresión marcado como manual.
  assert.match(ui, /\(valor manual, sin verificar contra estándar\)/);
});

test('T102 — «Otro» en sección: abre el campo manual, se usa en el cálculo y queda marcado (aclaración 5 dic 2026)', () => {
  const comp = leerSrc('src/components/CalculadoraCaidaTension.astro');
  assert.match(comp, /id="calc-S-custom"/);
  // Ayuda acortada en dibujos v2 (ayudas cortas: qué es, qué poner, en qué
  // unidad); el texto anterior era «Es el valor manual de «Otro valor» del
  // selector de sección. Valor manual, sin verificar contra estándar».
  assert.match(comp, /Para secciones fuera del selector\. Valor manual, sin verificar contra estándar/);
  const ui = leerSrc('public/js/calculadora-ui.js');
  assert.match(ui, /seccionEfectiva\(\)/);
  assert.match(ui, /String\(estado\.S\)\.trim\(\) === 'otro' \? num\(estado\.Scustom\) : num\(estado\.S\)/);
  assert.match(ui, /La sección personalizada debe ser mayor que 0 mm²\./);
});

test('T103 — Selector solar en HTML incluye «Otro valor» con su campo manual (decisión 17 + aclaración)', () => {
  const html = leer(SOLAR);
  assert.match(html, /<option value="otro">Otro valor…<\/option>/);
  assert.match(html, /id="solar-potencia-manual"/);
  assert.match(html, /Valor manual, sin verificar contra estándar/);
  const ui = leerSrc('public/js/calculadora-solar-ui.js');
  assert.match(ui, /potenciaEfectiva\(\)/);
  assert.match(ui, /La potencia manual debe ser mayor que 0 W\./);
});

test('T104 — Protecciones estándar por tipo + etiquetaManual; el valor manual queda marcado en la ficha (decisión 24 + aclaración)', () => {
  const termo = medidasCaida.proteccionesEstandar('termomagnetico');
  assert.deepEqual(termo.valores, [6, 10, 16, 20, 25, 32, 40]);
  const dif = medidasCaida.proteccionesEstandar('diferencial');
  assert.deepEqual(dif.valores, [25, 40, 63]);
  assert.equal(dif.sensibilidad, '30 mA');
  assert.equal(medidasCaida.etiquetaManual(500, 'W'), '500 W (valor manual, sin verificar contra estándar)');
  const ui = leerSrc('public/js/calculadora-ui.js');
  assert.match(ui, /d\.seccionManual \? ' \(valor manual, sin verificar contra estándar\)' : ''/);
});

test('T105 — Ficha solar: la parte por panel es el TOTAL entre los paneles, no kwhPorPanel entre los paneles (corrección FALLO 7, 5 dic 2026)', () => {
  // El motor v7: kwhPorPanel YA es por panel (69,58512 con margen); el total
  // es generacionMensual (347,9256). Dividir kwhPorPanel entre 5 daba 13,92,
  // falso: la parte correcta es 347,9256 / 5 = 69,58512 -> 69,6 kWh/mes.
  const d = solar.estimarSolar({ consumo: 300, potenciaW: 550, hsp: 5.73, pr: 0.80, margen: true, areaPanel: null, techoDisponible: null, orientacion: 'norte' });
  assert.equal(d.paneles, 5);
  assert.ok(Math.abs(d.kwhPorPanel - 69.58512) < 1e-9);
  assert.ok(Math.abs(d.generacionMensual - 347.9256) < 1e-9);
  assert.ok(Math.abs(d.generacionMensual / d.paneles - d.kwhPorPanel) < 1e-9);
  // La UI calcula la parte desde el total, no desde kwhPorPanel.
  const ui = leerSrc('public/js/calculadora-solar-ui.js');
  assert.match(ui, /d\.generacionMensual \/ d\.paneles/);
  assert.doesNotMatch(ui, /d\.kwhPorPanel \/ d\.paneles/);
  // El HTML estático (sin JS) muestra los valores correctos y no el 13,92.
  const html = leer(SOLAR);
  assert.match(html, /347,9 kWh\/mes/);
  assert.match(html, /Parte estimada del total por panel: 69,6 kWh\/mes/);
  assert.match(html, /347,9 ÷ 5/);
  assert.doesNotMatch(html, /13,92/);
  assert.doesNotMatch(html, /348,0 kWh\/mes/);
  // El ancho de precios del presupuesto es en ch (decisión 15).
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.presupuesto table input\[type="number"\] \{ width: 13ch;/);
  assert.doesNotMatch(css, /\.presupuesto table input\[type="number"\] \{ width: 6\.5rem;/);
  // T92b: la zona del total reserva su estado más alto y la etiqueta
  // «Editado por el usuario» no ensancha la columna (sin nowrap).
  assert.match(css, /\.pres-totales \{ min-height: 8rem; \}/);
  assert.match(css, /\.pres-editado \{ display: block;/);
  assert.doesNotMatch(css, /\.pres-editado \{[^}]*white-space: nowrap/);
});

// B7 (6 dic 2026, bug del usuario: el dibujo de caída seguía mostrando los
// valores estándar al cambiar L, S o I). refrescarNumeros actualiza TAMBIÉN
// las .etiqueta-dibujo visibles (antes solo las .etiqueta-numero, ocultas en
// vista dibujo) y el <desc> del SVG, desde el mismo estado calculado.
test('B7 — Dibujo de caída: refrescarNumeros actualiza las etiquetas visibles (.etiqueta-dibujo) y el <desc>', () => {
  const js = leerSrc('public/js/caida-diagrama.js');
  assert.match(js, /porGrupoDibujo/);
  assert.match(js, /querySelectorAll\('\.etiqueta-dibujo'\)/);
  assert.match(js, /Cable · ' \+ fmt\(est\.L, 0\) \+ ' m'/);
  assert.match(js, /ΔU ' \+ fmt\(est\.dU, 1\) \+ ' V \(' \+ fmt\(est\.dU_pct, 1\) \+ ' %\)'/);
  assert.match(js, /svg\.querySelector\(':scope > text\.etiqueta-dibujo'\)/);
  assert.match(js, /svg\.querySelector\('desc'\)/);
  assert.match(js, /a la bomba llegan ' \+\n?\s*fmt\(est\.Ufinal, 1\) \+ ' V\. Esquema no a escala\.'/);
  // El badge de estado del SVG también sale del mismo estado (límite elegido).
  assert.match(js, /Supera el límite de ' \+ fmtLimite\(est\.limiteTramo\) \+ ' %'/);
  // El HTML estático sigue trayendo los valores del ejemplo precargado.
  const html = leer(CALC);
  assert.match(html, /Cable · 80 m<\/text>/);
  assert.match(html, /ΔU 11,0 V \(5,0 %\)/);
});

// B8 (6 dic 2026, bug del usuario: al apretar el panel no se desplegaba nada
// ni se podía poner medidas ni wattaje). La ficha tiene un editor con 4 campos
// que escriben en los campos canónicos; vive fuera de #solar-ficha-contenido
// para que renderFicha no lo borre.
test('B8 — Ficha del panel: editor con wattaje, tamaño, orientación y tensión del sistema; escribe en los canónicos', () => {
  const html = leer(SOLAR);
  assert.match(html, /id="solar-ficha-editor"/);
  assert.match(html, /<label for="ficha-potencia">Potencia nominal del panel \(W\)<\/label>/);
  assert.match(html, /id="ficha-potencia-manual-wrap" hidden/);
  assert.match(html, /<label for="ficha-area">Área del panel \(m²\)<\/label>/);
  assert.match(html, /<label for="ficha-orientacion">Orientación del techo<\/label>/);
  assert.match(html, /<label for="ficha-voltaje-sistema">Tensión del sistema para baterías<\/label>/);
  // La tensión es del banco, no del panel (consenso GPT+Gemini 6 dic 2026;
  // texto acortado en la ronda v3 para que el editor quepa en móvil).
  assert.match(html, /Tensión del banco de baterías, no del panel\./);
  assert.match(html, /Solo se usa con «Quiero agregar baterías»\./);
  // El editor está DENTRO del details de la ficha pero FUERA del contenido
  // que renderFicha reescribe.
  const ficha = html.match(/<details class="ficha-detalle" id="solar-ficha">[\s\S]*?<\/details>/);
  assert.ok(ficha, 'existe el details de la ficha');
  assert.ok(ficha[0].indexOf('id="solar-ficha-editor"') > ficha[0].indexOf('id="solar-ficha-contenido"'), 'el editor va después del contenido');
  const ui = leerSrc('public/js/calculadora-solar-ui.js');
  assert.match(ui, /escribirCanonico\('solar-potencia', edPotencia\.value, 'change'\)/);
  assert.match(ui, /escribirCanonico\('solar-potencia-manual', edPotenciaManual\.value, 'input'\)/);
  assert.match(ui, /escribirCanonico\('solar-area', edArea\.value, 'input'\)/);
  assert.match(ui, /escribirCanonico\('solar-orientacion', edOrientacion\.value, 'change'\)/);
  assert.match(ui, /escribirCanonico\('solar-voltaje-sistema', edVoltaje\.value, 'change'\)/);
  // El editor se sincroniza desde los canónicos sin pisar el campo enfocado.
  assert.match(ui, /if \(!el \|\| activo === el\) return;/);
  // Al seleccionar un panel ya NO se abre la ficha ni se desplaza la
  // página (ronda v4, B2): el editor vive en el popover anclado al panel
  // (solar-diagrama.js, abrirPopover); la ficha solo se abre a mano. El
  // manejo de 'solar:panel-seleccionado' no contiene scrollIntoView ni
  // abre la ficha.
  const selHandler = ui.match(/document\.addEventListener\('solar:panel-seleccionado'[\s\S]*?\}\);/);
  assert.ok(selHandler, 'existe el manejo de selección de panel');
  assert.doesNotMatch(selHandler[0], /scrollIntoView/);
  assert.doesNotMatch(selHandler[0], /fichaDet\.open = true/);
  // Los eventos que nacen en el editor no disparan la sincronización
  // (pisarían el valor que se está eligiendo: el 'input' del select llega
  // antes que su 'change').
  assert.match(ui, /fueraDelEditor\(ev\)/);
});
