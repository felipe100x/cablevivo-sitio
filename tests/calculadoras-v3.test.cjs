// calculadoras-v3.test.cjs — Tests de la ronda v3 (6 dic 2026): dibujos
// v3 integrados + lista de Gemini web + diseño compacto (dibujo/imagen
// visibles sin clicar) + stepper solar + medidas del techo + aire visual.
// Se corre con: node --test tests/calculadoras-v3.test.cjs
// Requiere haber corrido antes `npm run build` (lee dist/ y src/).
// Lo conductual (clics, stepper, cabida 6×4→4, ficha en pantalla, feed)
// se verifica con Playwright en verificacion-orden-3d/.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..');
const DIST = path.join(RAIZ, 'dist');
const leer = (rel) => fs.readFileSync(path.join(DIST, rel), 'utf8');
const leerSrc = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');
const CALC = 'calculadoras/caida-de-tension/index.html';
const SOLAR = 'calculadoras/cuantos-paneles-solares/index.html';
const HOME = 'index.html';

test('V3-10: dibujo abierto por defecto en ambas calculadoras (causa raíz: el plegado escondía los cambios)', () => {
  const caida = leer(CALC);
  assert.match(caida, /<details class="diagrama-detalle" id="explorar-dibujo" open>/);
  // ACTUALIZACIÓN JUSTIFICADA (8 dic 2026, corrección CLS): el FORMULARIO
  // va ANTES del dibujo en el DOM. Antes el dibujo iba primero y en carga
  // fría el primer pintado lo mostraba arriba y saltaba ~6.000 px cuando
  // se parseaba el formulario (CLS 0,79); ningún CSS puede reordenar lo
  // que aún no existe en el DOM. El orden VISUAL no cambia: en móvil el
  // formulario ya iba primero; en escritorio dedicado el grid pone el
  // dibujo a la izquierda; en el artículo el dibujo vuelve arriba con CSS.
  assert.ok(caida.indexOf('id="calc-form"') < caida.indexOf('id="explorar-dibujo"'), 'el formulario va antes del dibujo en el DOM');
  const solar = leer(SOLAR);
  assert.match(solar, /<details class="diagrama-detalle" id="explorar-casa" open>/);
  assert.ok(solar.indexOf('id="solar-form"') < solar.indexOf('id="explorar-casa"'), 'el formulario va antes de la casa en el DOM');
  // ACTUALIZACIÓN JUSTIFICADA (6 dic 2026, auditoría continua, punto 13):
  // la ficha del panel ya NO es un <details> aparte: vive DENTRO del
  // popover de la casa (#casa-popover-ficha, construida por
  // solar-diagrama.js). No existe ninguna #solar-ficha en el HTML.
  assert.doesNotMatch(solar, /id="solar-ficha"/);
  const diagSolar = leerSrc('public/js/solar-diagrama.js');
  assert.match(diagSolar, /casa-popover-ficha/);
  assert.match(diagSolar, /renderFichaPopover/);
});

test('V3-11: home — una sola acción principal + imagen real del diagrama v3; calculadoras antes que artículos', () => {
  const home = leer(HOME);
  assert.match(home, /<a class="btn-primario" href="\/calculadoras\/caida-de-tension\/">Calcula la caída de tensión de tu cable<\/a>/);
  assert.doesNotMatch(home, /btn-secundario/);
  assert.match(home, /<img[^>]*src="\/img\/diagrama-caida\.svg\?v=[0-9a-f]+"/);
  assert.match(home, /<img[^>]*src="\/img\/casa-solar\.svg\?v=[0-9a-f]+"/);
  assert.ok(home.indexOf('<h2>Calculadoras</h2>') < home.indexOf('<h2>Guías de fallas eléctricas</h2>'  /* auditoría 22 dic 2026: artículos por categoría */));
  // Las miniaturas también están en el índice de calculadoras.
  const indice = leer('calculadoras/index.html');
  assert.match(indice, /<img[^>]*src="\/img\/diagrama-caida\.svg\?v=[0-9a-f]+"/);
  assert.match(indice, /<img[^>]*src="\/img\/casa-solar\.svg\?v=[0-9a-f]+"/);
});

test('V3-12: batería con +/−, símbolo e inversor con línea (ítem 2 Gemini)', () => {
  const comp = leerSrc('src/components/CasaSolar.astro');
  assert.match(comp, /class="borne-simbolo">\+<\/text>/);
  assert.match(comp, /class="borne-simbolo">−<\/text>/);
  assert.match(comp, /class="bateria-simbolo-largo"/);
  assert.match(comp, /class="bateria-simbolo-corto"/);
  assert.match(comp, /class="inversor"/);
  assert.match(comp, /class="cable-bateria"/);
  assert.match(comp, />Inversor<\/text>/);
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.borne-simbolo/);
  assert.match(css, /\.inversor \{/);
  assert.match(css, /\.cable-bateria \{/);
});

test('V3-13: frase llana bajo el resultado (ítem 6) y resumen de presupuesto (ítem 9)', () => {
  const caida = leer(CALC);
  assert.match(caida, /class="frase-llana"/);
  // ACTUALIZACIÓN JUSTIFICADA (7 dic 2026, auditoría, ítem 4): el
  // veredicto se matiza: «hay que agrandar el cable» → «supera el
  // criterio de diseño elegido; revisa la solución con un profesional».
  assert.match(caida, /Pierdes 11,0 V de 220 V en el camino, un 5,0 %\. Sobre el 3 %: supera el criterio de diseño elegido; revisa la solución con un profesional\./);
  assert.match(caida, /id="calc-presupuesto-resumen" class="presupuesto-resumen"/);
  // Ronda 2, ítem 12: el resumen ya no lleva el total ni «Ver el
  // detalle de las partidas»: es «¿Cuánto costaría? Ver presupuesto» y
  // vive fuera del bloque de resultado.
  assert.match(caida, /¿Cuánto costaría\? <a href="#calc-presupuesto-detalle">Ver presupuesto<\/a>/);
  assert.doesNotMatch(caida, /Ver el detalle de las partidas/);
  assert.doesNotMatch(caida, /Presupuesto estimado: <strong>Total estimado: \$179\.588<\/strong>/);
  const ui = leerSrc('public/js/calculadora-ui.js');
  assert.match(ui, /class="frase-llana">Pierdes /);
  assert.match(ui, /Dentro del límite de /);
  assert.match(ui, /supera el criterio de diseño elegido; revisa la solución con un profesional/);
  assert.match(ui, /calc-presupuesto-resumen/);
  const solar = leer(SOLAR);
  assert.match(solar, /id="solar-presupuesto-resumen" class="presupuesto-resumen"/);
  assert.match(solar, /Total estimado de materiales: \$1\.264\.130/);
});

// B1 (cacería de bugs, 8 dic 2026): la guía de caída enlazaba
// #aviso-orientativo desde la calculadora incrustada, pero la página
// no tenía ese id (el aviso solo existía en las páginas de
// calculadora). Ahora la guía lleva el mismo aviso tras el componente.
test('B1: ancla #aviso-orientativo existe en la guía de caída (no solo en las calculadoras)', () => {
  const guia = leer('guias/fallas/caida-de-tension-cable-largo/index.html');
  assert.match(guia, /<a href="#aviso-orientativo">Resultado orientativo<\/a>/);
  assert.match(guia, /<div class="aviso" role="note" id="aviso-orientativo">/);
  assert.match(guia, /Cálculo orientativo para aprender y estimar\./);
  // Sin duplicados: un solo id por página.
  assert.equal(guia.split('id="aviso-orientativo"').length - 1, 1);
  for (const rel of [CALC, SOLAR]) {
    assert.equal(leer(rel).split('id="aviso-orientativo"').length - 1, 1, rel);
  }
});

// B2 (cacería de bugs, 8 dic 2026): con valores extremos la caída supera
// la tensión y uFinal sale negativo («llegan -880,8 V»): se muestra 0 V
// con la explicación, en el resultado, el anuncio, el texto para copiar
// y el diagrama. El motor sigue devolviendo el número crudo.
test('B2: tensión que llega nunca negativa — «0 V (la caída supera…)», no «-880,8 V»', () => {
  const caida = require('../public/js/calculadora-caida-tension.js');
  assert.equal(caida.textoTensionQueLlega(-880.8), '0 V (la caída supera la tensión de alimentación: con estos datos el equipo no arranca)');
  assert.equal(caida.textoTensionQueLlega(0), '0 V (la caída supera la tensión de alimentación: con estos datos el equipo no arranca)');
  assert.equal(caida.textoTensionQueLlega(219.9), '219,9 V');
  assert.equal(caida.textoTensionQueLlega(151.06), '151,1 V');
  // El motor sigue devolviendo el número crudo (la presentación es aparte).
  const r = caida.caidaTension({ U: 220, sistema: 'monofasico', I: 1000, L: 80, S: 2.5, material: 'cobre', tempC: 20 });
  assert.ok(r.uFinal < 0, 'el motor da el crudo negativo');
  // La UI usa el helper en todos los sitios que muestran uFinal.
  const ui = leerSrc('public/js/calculadora-ui.js');
  assert.doesNotMatch(ui, /fmtNum\(d\.r\.uFinal\)/);
  assert.doesNotMatch(ui, /fmtNum\(d\.arranque\.uFinal\)/);
  assert.ok(ui.includes('api.textoTensionQueLlega(d.r.uFinal)'), 'falta el helper en marcha');
  assert.ok(ui.includes('api.textoTensionQueLlega(d.arranque.uFinal)'), 'falta el helper en arranque');
  // El diagrama: textos con la explicación, rótulos con 0 V (nunca -880,8).
  const diag = leerSrc('public/js/caida-diagrama.js');
  assert.doesNotMatch(diag, /fmt\(est\.Ufinal, 1\) \+ ' V'/);
  assert.ok(diag.includes('textoUfinal(est.Ufinal)'), 'falta el helper en la ficha del diagrama');
  assert.ok(diag.includes('fmt(Math.max(0, est.Ufinal), 1)'), 'falta el 0 V en los rótulos del diagrama');
});

// B3 (cacería de bugs, 8 dic 2026): HSP sin tope aceptaba 100 (un error
// de tipeo: 57,3 en vez de 5,73) y devolvía 1 panel en silencio. Tope: 12.
test('B3: HSP mayor que 12 es error, no 1 panel en silencio', () => {
  const solar = require('../public/js/calculadora-solar.js');
  assert.throws(() => solar.estimarSolar({ consumo: 300, potenciaW: 550, hsp: 100, pr: 0.8 }), /no pueden pasar de 12/);
  assert.throws(() => solar.estimarSolar({ consumo: 300, potenciaW: 550, hsp: 12.01, pr: 0.8 }), /no pueden pasar de 12/);
  assert.equal(solar.estimarSolar({ consumo: 300, potenciaW: 550, hsp: 12, pr: 0.8 }).paneles, 3);
  // La UI valida lo mismo en el campo (espejo del motor).
  const uiSolar = leerSrc('public/js/calculadora-solar-ui.js');
  assert.match(uiSolar, /num\(e\.hsp\) > 12/);
  // El input trae el tope como pista nativa.
  const html = leer(SOLAR);
  assert.match(html, /id="solar-hsp"[^>]*max="12"/);
});

// B3c (cacería de bugs, 8 dic 2026): el error no duplica el punto final
// cuando el mensaje ya termina en punto («…0,90..»).
test('B3c: «No se pudo calcular» termina en un solo punto', () => {
  const uiSolar = leerSrc('public/js/calculadora-solar-ui.js');
  const BS = String.fromCharCode(92);
  assert.ok(uiSolar.includes("primero.mensaje.replace(/" + BS + ".$/, '') + '.</p>'"), 'el error no quita el punto duplicado');
});

// B3b (cacería de bugs, 8 dic 2026): «1 paneles» → «1 panel» en la frase
// del motor, el resultado, el supuesto y el diagrama.
test('B3b: singular «1 panel», no «1 paneles»', () => {
  const solar = require('../public/js/calculadora-solar.js');
  assert.equal(solar.textoPaneles(1), '1 panel');
  assert.equal(solar.textoPaneles(0), '0 paneles');
  assert.equal(solar.textoPaneles(5), '5 paneles');
  const r = solar.estimarSolar({ consumo: 10, potenciaW: 550, hsp: 5.73, pr: 0.8, margen: false });
  assert.equal(r.paneles, 1);
  assert.equal(r.frase, 'Con estos datos, necesitas 1 panel de 550 W.');
  const uiSolar = leerSrc('public/js/calculadora-solar-ui.js');
  assert.ok(uiSolar.includes('api.textoPaneles(d.paneles)'), 'falta el singular en la lista del resultado');
  assert.ok(uiSolar.includes('api.textoPaneles(dVista.paneles)'), 'falta el singular en cobertura');
  assert.doesNotMatch(uiSolar, /d\.paneles \+ ' paneles'/);
  assert.doesNotMatch(uiSolar, /dVista\.paneles \+ ' paneles'/);
  assert.doesNotMatch(uiSolar, /conMargen \+ ' paneles'/);
  assert.doesNotMatch(uiSolar, /elegidosManual \+ ' paneles'/);
  const diag = leerSrc('public/js/solar-diagrama.js');
  assert.ok(diag.includes("if (mostrar === 1) return total === 1 ? 'Se muestra 1 panel'"), 'falta el singular en «Se muestran…»');
});

// ACTUALIZACIÓN JUSTIFICADA (6 dic 2026, auditoría continua, punto 12):
// «Calcular y ver resultado» prometía lo que ya pasó; ahora es
// «Ver resultado ↓» en ambas calculadoras.
// CAMBIO 8 dic 2026 (frente 2 de diseño, P1-3): el botón nombra el
// resultado («Calcular mi caída de tensión ↓» / «Calcular mis paneles
// solares ↓»); sigue siendo navegación, y la ayuda lo dice.
// CAMBIO 9 dic 2026 (decisión de diseño del equipo: botón omitido, sin
// prueba con personas): no hay botón con el resultado en ninguna
// calculadora; la etiqueta «Acercar / alejar» del zoom sigue.
test('V3-14: botón con el resultado omitido + etiqueta «Acercar / alejar» (ítem 8)', () => {
  for (const rel of [CALC, SOLAR]) {
    const html = leer(rel);
    assert.doesNotMatch(html, /btn-ver-resultado/, rel);
    assert.doesNotMatch(html, /Calcular (mi caída de tensión|mis paneles solares) ↓<\/button>/, rel);
    assert.doesNotMatch(html, /Calcular y ver resultado<\/button>/, rel);
    assert.match(html, /class="diagrama-zoom-etiqueta"[^>]*>Acercar \/ alejar<\/span>/, rel);
  }
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.diagrama-zoom-etiqueta \{/);
});

// ACTUALIZACIÓN JUSTIFICADA (6 dic 2026, auditoría continua, punto 7):
// la línea de estado duplicada #diagrama-estado (con sus clases
// dentro-limite/supera-limite y el estadoEl del JS) se ELIMINÓ: el
// veredicto vive en UNA sola banda, #diagrama-veredicto-barra, con las
// clases barra-veredicto cumple/no-cumple. CORRECCIÓN DE CONDICIONES
// DEL SEGUNDO AGENTE (6 dic 2026): el badge del SVG
// (.diagrama-estado-svg) también se ELIMINÓ — segunda frase de
// veredicto en la misma vista.
test('V3-15: acento cálido para estados (ítem 10) — tokens y clases, barra de veredicto sigue verde', () => {
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /--acento-calido: #b45309;/);
  assert.match(css, /--acento-calido-claro: #fbbf24;/);
  assert.match(css, /\.resultado \.veredicto\.cumple \{ color: var\(--acento-calido-claro\); \}/);
  assert.doesNotMatch(css, /\.diagrama-estado\.dentro-limite/);
  assert.doesNotMatch(css, /\.diagrama-estado\.supera-limite/);
  assert.match(css, /\.barra-veredicto\.cumple \{ background: var\(--success\); \}/);
  // Sin regla del badge eliminado (el nombre solo queda en el comentario
  // que documenta la eliminación).
  assert.doesNotMatch(css, /\.diagrama-estado-svg\s*\{/);
  const js = leerSrc('public/js/caida-diagrama.js');
  assert.doesNotMatch(js, /estadoEl/);
  assert.doesNotMatch(js, /querySelector\('\.diagrama-estado-svg'\)/);
  assert.match(js, /barraVisor\.className = 'barra-veredicto cumple'/);
  assert.match(js, /barraVisor\.className = 'barra-veredicto no-cumple'/);
});

test('V3-16: stepper solar — control en el resultado, sin data-estado, con reset y cobertura', () => {
  const solar = leer(SOLAR);
  assert.match(solar, /id="solar-elegidos" class="elegidos-control"/);
  assert.match(solar, /Según tu consumo, necesitas <strong>5 paneles<\/strong>/);
  assert.match(solar, /id="solar-elegidos-menos" aria-label="Quitar un panel">−<\/button>/);
  assert.match(solar, /id="solar-elegidos-campo" type="number" min="1" max="200" step="1" value="5"/);
  assert.match(solar, /id="solar-elegidos-mas" aria-label="Agregar un panel">\+<\/button>/);
  assert.match(solar, /id="solar-elegidos-reset"[^>]*>Volver a lo calculado<\/button>/);
  assert.match(solar, /id="solar-elegidos-cobertura" class="cobertura"/);
  // El campo del stepper NO lleva data-estado (no alimenta el motor).
  assert.doesNotMatch(solar, /id="solar-elegidos-campo"[^>]*data-estado/);
  const ui = leerSrc('public/js/calculadora-solar-ui.js');
  assert.match(ui, /MAX_ELEGIDOS = 200/);
  assert.match(ui, /elegidosManual/);
  assert.match(ui, /derivarElegidos\(d, elegidosManual\)/);
  assert.match(ui, /Son .* kWh menos que tu consumo mensual/);
  // La vista (dVista) es la que se renderiza y se despacha al dibujo.
  assert.match(ui, /renderResultado\(dVista\)/);
  assert.match(ui, /despachar\(dVista\)/);
  assert.match(ui, /panelesCalculados: d\.paneles/);
});

test('V3-17: medidas del techo — dos modos, ejemplo 6×4, esquema con cotas y línea de cabida', () => {
  const solar = leer(SOLAR);
  assert.match(solar, /id="solar-techo-medidas"/);
  assert.match(solar, /Mide la superficie inclinada donde irían los paneles, no el ancho y largo de la casa/);
  assert.match(solar, /id="solar-techo-modo-dimensiones" value="dimensiones" checked/);
  assert.match(solar, /id="solar-techo-modo-area" value="area"/);
  assert.match(solar, /id="solar-techo-ancho"/);
  assert.match(solar, /id="solar-techo-largo"/);
  assert.match(solar, /una vertiente de 6 × 4 m tiene espacio estimado para 4 paneles/);
  assert.match(solar, /class="techo-esquema"/);
  assert.match(solar, /id="solar-techo-cabida" class="cabida"/);
  assert.match(solar, /La cabida es una estimación: no verifica estructura, orientación ni sombras/);
  // El campo de área sigue existiendo UNA sola vez (modo área).
  assert.equal((solar.match(/id="solar-techo"/g) || []).length, 1);
  const ui = leerSrc('public/js/calculadora-solar-ui.js');
  assert.match(ui, /panelesQueCabenGeometria\(ancho, largo\)/);
  assert.match(ui, /Quedarían .* paneles sin espacio estimado/);
  const diag = leerSrc('public/js/solar-diagrama.js');
  assert.match(diag, /d\.cabenGeometria/);
  assert.match(diag, /Paneles necesarios: ' \+ necesarios/);
});

// ACTUALIZACIÓN JUSTIFICADA (7 dic 2026, auditoría, ítem 6): el bloque
// de norma salió de los datos principales: las advertencias de límites
// ya no van en el camino entre el primer dato y el resultado. Ahora el
// bloque-norma vive DESPUÉS del resultado (y antes del método), siempre
// visible, sin bloquear. El aviso de distancia larga va con él.
test('V3-18: densidad — norma tras el resultado (caída); parámetros adicionales plegados (solar)', () => {
  const caida = leer(CALC);
  assert.ok(caida.indexOf('<section id="resultado"') < caida.indexOf('class="bloque-norma"'), 'el bloque de norma va DESPUÉS del resultado');
  assert.ok(caida.indexOf('class="bloque-norma"') < caida.indexOf('<details class="formula-detalle" id="calc-formula">'), 'el bloque de norma va ANTES del método');
  assert.ok(caida.indexOf('id="calc-tramo"') < caida.indexOf('class="bloque-norma"'), 'el bloque de norma ya no está entre la tensión y el tramo');
  assert.ok(caida.indexOf('<section id="resultado"') < caida.indexOf('id="aviso-calc-L-larga"'), 'el aviso de distancia larga va DESPUÉS del resultado');
  const solar = leer(SOLAR);
  assert.match(solar, /<details class="parametros-detalle" id="solar-parametros-adicionales">/);
  assert.ok(solar.indexOf('id="solar-parametros-adicionales"') < solar.indexOf('id="solar-area"'));
  assert.ok(solar.indexOf('id="solar-area"') < solar.indexOf('id="solar-orientacion"'));
});

test('V3-19: aire visual §9 — títulos, ayuda 16 px, gaps en múltiplos de 8', () => {
  const css = leerSrc('src/styles/global.css');
  // CAMBIO 8 dic 2026 (frente 1 de diseño, P2-6): el H3 usa el paso
  // --step-1 de la escala fluida Utopia (19–22 px) en vez del tamaño
  // fijo 1,375 rem; el resto del aire (§9) no cambia.
  assert.match(css, /h3 \{ font-size: var\(--step-1\); margin-top: 2rem; \}/);
  assert.match(css, /\.campo-ayuda \{[^}]*font-size: 1rem;/);
  assert.match(css, /\.seccion-desc \{[^}]*font-size: 1rem;/);
  assert.match(css, /label \{[^}]*margin-top: 1rem;/);
  assert.match(css, /input, select \{[^}]*margin-top: 0\.5rem;/);
  assert.match(css, /\.campo-grupo \{[^}]*gap: 1rem;/);
  assert.match(css, /\.frase-llana \{ font-size: 1\.25rem;/);
  assert.match(css, /@media \(min-width: 720px\) \{ \.frase-llana \{ font-size: 1\.375rem; \} \}/);
  // Controles de 48 px: stepper y zoom.
  assert.match(css, /\.stepper button \{[^}]*min-height: 48px; min-width: 48px;/);
  assert.match(css, /\.diagrama-zoom button \{[^}]*min-height: 48px; min-width: 48px;/);
});

test('V3-20: diseño compacto — H2 de la calculadora solo para lectores de pantalla (consenso GPT+Gemini 6 dic 2026: el H1 ya dice lo mismo)', () => {
  const caida = leer(CALC);
  assert.match(caida, /<h2 id="titulo-calculadora" class="sr-only">Calculadora de caída de tensión<\/h2>/);
  const solar = leer(SOLAR);
  assert.match(solar, /<h2 id="titulo-calculadora-solar" class="sr-only">Calculadora solar<\/h2>/);
  // El aria-labelledby sigue apuntando al H2 (nombre accesible intacto).
  assert.match(caida, /aria-labelledby="titulo-calculadora"/);
  assert.match(solar, /aria-labelledby="titulo-calculadora-solar"/);
});

test('V3-21: diseño compacto — etiqueta del cable corta y centrada en el tramo libre (consenso GPT+Gemini: el texto largo se superponía al tablero)', () => {
  const html = leer(CALC);
  assert.match(html, /<text x="250" y="222" text-anchor="middle" class="etiqueta-dibujo">Cable · 80 m<\/text>/);
  assert.match(html, /<text x="250" y="222" text-anchor="middle" class="etiqueta-numero">L = 80 m · S = 2,5 mm²<\/text>/);
  // La sección y el «solo ida» siguen en vista números, formulario y popover.
  assert.match(html, /Longitud del cable \(solo ida, sin contar el regreso\)/); // v4-opt D12
  const js = leerSrc('public/js/caida-diagrama.js');
  assert.match(js, /Cable · ' \+ fmt\(est\.L, 0\) \+ ' m'/);
  assert.doesNotMatch(js, /mm² \(solo ida\)'/);
});

test('V3-22: diseño compacto — zoom en una fila: «− [valor] +» juntos, «Restablecer vista» secundario (consenso GPT+Gemini)', () => {
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.diagrama-zoom \{[^}]*gap: 0\.25rem;/);
  assert.match(css, /\.diagrama-zoom input\[type="number"\] \{[^}]*width: 3\.5rem;/);
  assert.match(css, /\.diagrama-zoom button\.diagrama-zoom-restablecer \{[^}]*border: 0;[^}]*text-decoration: underline;/);
  for (const rel of [CALC, SOLAR]) {
    const html = leer(rel);
    assert.match(html, /class="diagrama-zoom-restablecer">Restablecer vista<\/button>/);
    assert.match(html, /Acercar \/ alejar/);
  }
});

test('V3-23: diseño compacto — contadores solares bajo el dibujo (GPT: aclarar/compactar; antes robaban ~50 px antes del SVG)', () => {
  const solar = leer(SOLAR);
  const visor = solar.indexOf('id="casa-visor"');
  const contador = solar.indexOf('id="casa-contador"');
  const necesarios = solar.indexOf('id="casa-necesarios"');
  assert.ok(visor > 0 && contador > visor, 'el contador va después del visor');
  assert.ok(necesarios > contador, 'necesarios sigue al contador');
  assert.match(solar, /Paneles para explorar: 5/);
  assert.match(solar, /Paneles necesarios: 5/);
});

test('V3-24: diseño compacto — aviso corto «Resultado orientativo» junto al resultado, con enlace al aviso completo (GPT)', () => {
  for (const rel of [CALC, SOLAR]) {
    const html = leer(rel);
    assert.match(html, /<p class="resultado-orientativo"><a href="#aviso-orientativo">Resultado orientativo<\/a>: estima y aprende, no es dimensionamiento\.<\/p>/);
    assert.match(html, /<div class="aviso" role="note" id="aviso-orientativo">/);
  }
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.resultado-orientativo \{[^}]*font-size: 1rem;/);
});

test('V3-25: condiciones C1–C3 del equipo (6 dic 2026) — Norte centrado, Inversor fuera de la puerta, plural singular', () => {
  const casa = leerSrc('src/components/CasaSolar.astro');
  // C1: «Norte» con anclaje medio en x=505 (antes anclaje inicial: la «e»
  // quedaba 5 px fuera del SVG a 1280). Con ~60 px de ancho termina ~535 < 560.
  assert.match(casa, /<text x="505" y="100" text-anchor="middle" class="etiqueta-dibujo">Norte<\/text>/);
  // C2: «Inversor» y «Batería» como llamadas externas (ronda v4-opt, D5):
  // fuera de encima de los iconos, con línea guía.
  // ACTUALIZACIÓN JUSTIFICADA (6 dic 2026, auditoría continua, punto 5):
  // inversor y batería se mudaron al MURO LATERAL (x 400–460), apilados
  // en vertical con aire: «Inversor» a la derecha del inversor (454,354);
  // «Batería» a la derecha del banco (458,416). Antes iban en el muro
  // frontal, pegados a la puerta (329,344 / 404,384), con el rótulo
  // «Inversor» montado sobre los bornes + −.
  // Corrección 6 dic 2026 (verificación con captura): el grupo con
  // escala 1,2 cortaba el «Inversor» (terminaba en 565,8 del viewBox de
  // 560); todo el grupo se movió 8 px a la izquierda (444/450).
  assert.match(casa, /<text x="394" y="356" text-anchor="end" class="etiqueta-dibujo etiqueta-dibujo-chica"[^>]*>Inversor<\/text>/);
  assert.match(casa, /<text x="394" y="418" text-anchor="end" class="etiqueta-dibujo etiqueta-dibujo-chica" id="casa-bateria-texto"[^>]*>Batería<\/text>/);
  // C3: plural condicional en el déficit (techo 6×4, 5 elegidos → déficit 1).
  const ui = leerSrc('public/js/calculadora-solar-ui.js');
  assert.match(ui, /Quedaría 1 panel sin espacio estimado/);
  assert.match(ui, /Quedarían ' \+ deficit \+ ' paneles sin espacio estimado/);
  const diag = leerSrc('public/js/solar-diagrama.js');
  assert.match(diag, /Falta 1 panel por ubicar/);
  assert.match(diag, /'Faltan ' \+ faltan \+ ' paneles por ubicar'/);
});
