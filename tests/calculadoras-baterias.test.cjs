// calculadoras-baterias.test.cjs — Tests de la ronda dibujos v2 + sondeo
// (5 dic 2026, consenso cerrado 2–0 + 10 cambios del sondeo).
// Se corre con:
// node --test tests/calculadoras-baterias.test.cjs
// Requiere haber corrido antes `npm run build` (lee dist/ y src/).
// Cubre (nivel estático/fuente; lo conductual —clics, foco, popover— se
// verifica con Playwright en verificacion-orden-3d/):
// B1 catálogo de baterías (19 modelos verificados + «Otra batería»)
// B2–B6 dimensionarBaterias (litio/gel, 51,2 V, manual, serie no entera)
// B7 estimarInversor (escalón comercial, respaldo, >10 kW)
// B8 selector de baterías en HTML (opt-in, modelos, manual, advertencia)
// B9 resultado solar llano en HTML (lista completa + método con ids)
// B10 resultado solar con enlaces (UI) + batería en solar:actualizado
// B11 entrada por artefactos (sondeo §3 cambio 9)
// B12 distancia máxima (pregunta inversa, sondeo §3 cambio 8)
// B13 flujo de corriente animado (sondeo §3 cambio 5)
// B14 HTML Popover API con fallback (sondeo §4.1)
// B15 separación W/kWh (sondeo §2 corrección 1)
// B16 valores cliqueables en caída (aclaración 5 dic 19:12)
// B17 longitud hasta 500 m + aviso >500 m (dibujos v2)
// B19 (5 dic 2026, condición del segundo agente): V × Ah ≈ energiaWh en
// los 19 modelos; NIMAC_24_100 es 25,6 V 100 Ah 2,56 kWh (NM25.6-100ES01).
// El §2 v7 NO se toca (B1 en botones-calculadora.test.cjs); el motor de
// caída v9 y las fórmulas solares S1–S10 están congelados.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const solar = require('../public/js/calculadora-solar.js');
const medidasSolar = require('../public/js/datos/medidas-solar.js');
const caida = require('../public/js/calculadora-caida-tension.js');

const RAIZ = path.join(__dirname, '..');
const DIST = path.join(RAIZ, 'dist');
const leer = (rel) => fs.readFileSync(path.join(DIST, rel), 'utf8');
const leerSrc = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');
const SOLAR = 'calculadoras/cuantos-paneles-solares/index.html';
const CALC = 'calculadoras/caida-de-tension/index.html';
const cerca = (x, y, tol) => Math.abs(x - y) <= tol;

test('B1 — Catálogo de baterías: 19 modelos verificados + «Otra batería»; por defecto Pylontech US5000; DoD 80 % litio / 50 % gel-AGM', () => {
  const lista = medidasSolar.bateriasEstandar();
  assert.equal(lista.length, 20, '19 modelos + Otra batería');
  assert.equal(lista.filter((b) => b.id !== 'OTRA').length, 19);
  const porDefecto = lista.find((b) => b.porDefecto);
  assert.equal(porDefecto.id, 'PYLON_US5000');
  assert.equal(porDefecto.voltaje, 48);
  assert.equal(porDefecto.ah, 100);
  assert.equal(porDefecto.energiaWh, 4800);
  // Cada modelo trae fuente y fecha de verificación (nada inventado).
  for (const b of lista) {
    if (b.id === 'OTRA') continue;
    assert.ok(b.fuente && b.fuente.length > 0, b.id + ': fuente');
    assert.ok(b.fechaVerificacion && b.fechaVerificacion.length > 0, b.id + ': fecha de verificación');
    assert.ok(b.voltaje > 0 && b.ah > 0, b.id + ': V y Ah positivos');
  }
  assert.equal(medidasSolar.dodPorQuimica('litio'), 80);
  assert.equal(medidasSolar.dodPorQuimica('gel'), 50);
  assert.equal(medidasSolar.dodPorQuimica('agm'), 50);
  // Clases: 51,2 V → clase 48 V; 25,6 V → clase 24 V.
  assert.equal(lista.find((b) => b.id === 'PYLON_FIDUS').clase, 48);
  assert.equal(lista.find((b) => b.id === 'PYLON_UP2500').clase, 24);
  // Growatt Hope 5.0L-B1 queda PENDIENTE (solo 5,0 kWh verificado, sin V/Ah).
  assert.doesNotMatch(JSON.stringify(lista), /GROWATT|HOPE/i);
});

test('B2 — dimensionarBaterias: US5000 (300 kWh/mes, 1 día, DoD 80 %, 48 V) → 1S × 3P, 3 uds, 14,4 kWh, 1,04 días', () => {
  const r = solar.dimensionarBaterias({ consumoMensualKwh: 300, diasAutonomia: 1, dod: 0.8, eficiencia: solar.EFICIENCIA_INVERSOR, voltajeSistema: 48, voltajeUnidad: 48, voltajeClase: 48, ahUnidad: 100, energiaNominalUnidadWh: 4800 });
  assert.ok(cerca(r.bancoNominalWh, 13888.9, 0.1), 'banco nominal ' + r.bancoNominalWh);
  assert.ok(cerca(r.ahRequeridos, 289.4, 0.1), 'Ah requeridos ' + r.ahRequeridos);
  assert.equal(r.enSerie, 1);
  assert.equal(r.ramas, 3);
  assert.equal(r.total, 3);
  assert.equal(r.configuracion, '1S × 3P');
  assert.equal(r.energiaNominalInstaladaWh, 14400);
  assert.ok(cerca(r.energiaUtilWh, 10368, 1), 'energía útil ' + r.energiaUtilWh);
  assert.ok(cerca(r.autonomiaRealDias, 1.04, 0.01), 'autonomía ' + r.autonomiaRealDias);
});

test('B3 — dimensionarBaterias: gel 12 V 200 Ah (300 kWh/mes, 1 día, DoD 50 %, 48 V) → 4S × 3P, 12 uds, 12,96 kWh útiles, 1,30 días', () => {
  const r = solar.dimensionarBaterias({ consumoMensualKwh: 300, diasAutonomia: 1, dod: 0.5, eficiencia: solar.EFICIENCIA_INVERSOR, voltajeSistema: 48, voltajeUnidad: 12, voltajeClase: 12, ahUnidad: 200, energiaNominalUnidadWh: 2400 });
  assert.ok(cerca(r.bancoNominalWh, 22222.2, 0.1), 'banco nominal ' + r.bancoNominalWh);
  assert.ok(cerca(r.ahRequeridos, 463.0, 0.1), 'Ah requeridos ' + r.ahRequeridos);
  assert.equal(r.enSerie, 4);
  assert.equal(r.ramas, 3);
  assert.equal(r.total, 12, 'el ejemplo del prompt con 8 era erróneo; ambos modelos lo corrigieron a 12');
  assert.ok(cerca(r.energiaUtilWh, 12960, 1), 'energía útil ' + r.energiaUtilWh);
  assert.ok(cerca(r.autonomiaRealDias, 1.30, 0.01), 'autonomía ' + r.autonomiaRealDias);
});

test('B4 — dimensionarBaterias: unidades de 51,2 V usan su tensión NOMINAL (3 × 51,2 × 100 = 15.360 Wh, no 14.400 Wh)', () => {
  const r = solar.dimensionarBaterias({ consumoMensualKwh: 300, diasAutonomia: 1, dod: 0.8, eficiencia: solar.EFICIENCIA_INVERSOR, voltajeSistema: 48, voltajeUnidad: 51.2, voltajeClase: 48, ahUnidad: 100, energiaNominalUnidadWh: 5120 });
  assert.equal(r.energiaNominalInstaladaWh, 15360);
  assert.equal(r.enSerie, 1, 'la serie se valida con la clase (48 V), no con la nominal (51,2 V)');
  assert.equal(r.total, 3);
});

test('B5 — dimensionarBaterias: batería manual válida (12 V 200 Ah gel, sistema 48 V) usa sus Ah y voltajes', () => {
  const r = solar.dimensionarBaterias({ consumoMensualKwh: 300, diasAutonomia: 1, dod: 0.5, eficiencia: solar.EFICIENCIA_INVERSOR, voltajeSistema: 48, voltajeUnidad: 12, voltajeClase: 12, ahUnidad: 200, energiaNominalUnidadWh: 2400 });
  assert.equal(r.total, 12);
  assert.equal(r.configuracion, '4S × 3P');
});

test('B6 — dimensionarBaterias: serie no entera y Ah=0 lanzan error con mensaje claro', () => {
  assert.throws(() => solar.dimensionarBaterias({ consumoMensualKwh: 300, diasAutonomia: 1, dod: 0.8, eficiencia: 0.9, voltajeSistema: 12, voltajeUnidad: 48, voltajeClase: 48, ahUnidad: 100, energiaNominalUnidadWh: 4800 }), /serie|12 V|48 V/);
  assert.throws(() => solar.dimensionarBaterias({ consumoMensualKwh: 300, diasAutonomia: 1, dod: 0.8, eficiencia: 0.9, voltajeSistema: 48, voltajeUnidad: 48, voltajeClase: 48, ahUnidad: 0, energiaNominalUnidadWh: 0 }), /Ah|capacidad/i);
});

test('B7 — estimarInversor: 2,75 kWp → escalón 2,5 kW on-grid; con pico 5 kW → 8 kW híbrido; 316 kWp → sin escalón + nota', () => {
  const a = solar.estimarInversor(2.75, { cargaPicoKw: null, conBaterias: false });
  assert.ok(cerca(a.porArregloKw, 2.29, 0.01));
  assert.equal(a.escalonKw, 2.5);
  assert.equal(a.tipo, 'on-grid');
  const b = solar.estimarInversor(2.75, { cargaPicoKw: 5, conBaterias: true });
  assert.ok(cerca(b.porRespaldoKw, 6.25, 0.01));
  assert.equal(b.escalonKw, 8);
  assert.equal(b.tipo, 'hibrido');
  const c = solar.estimarInversor(316, { cargaPicoKw: null, conBaterias: false });
  assert.equal(c.escalonKw, null);
  assert.match(c.notaEscalon, /varios inversores/);
});

test('B8 — Selector de baterías en HTML: opt-in desmarcado, 19 modelos + «Otra», autonomía, DoD, V sistema, manual y advertencia (consenso 2–0)', () => {
  const html = leer(SOLAR);
  assert.match(html, /id="solar-incluir-baterias"/);
  assert.match(html, /Quiero agregar baterías/);
  assert.match(html, /id="solar-baterias"/);
  for (const id of ['PYLON_US5000', 'PYLON_UP5000', 'PYLON_FIDUS', 'PYLON_US2000C', 'PYLON_UP2500', 'DYNESS_DL50C', 'AOKLY_ALFP48100', 'NIMAC_48_100', 'NIMAC_24_100', 'ULTRA_UCG200', 'ULTRA_UC200', 'AOKLY_6GFM200', 'KAISE_KBG200', 'KAISE_KBL100', 'KAISE_KBL150', 'KAISE_KBL200', 'KAISE_KBG100', 'ULTRA_AGM100', 'ULTRA_AGM150']) {
    assert.match(html, new RegExp('<option value="' + id + '"'), id);
  }
  assert.match(html, /<option value="OTRA">Otra batería \(ingreso manual\)<\/option>/);
  assert.match(html, /id="solar-bateria-manual-wrap" hidden/);
  assert.match(html, /id="solar-autonomia"/);
  assert.match(html, /id="solar-dod"/);
  assert.match(html, /id="solar-voltaje-sistema"/);
  assert.match(html, /id="solar-carga-pico"/);
  assert.match(html, /Esta es una estimación educativa\. No comprueba corrientes máximas de carga o descarga, BMS, compatibilidad con el inversor, cableado, protecciones ni temperatura\. La instalación debe realizarla un instalador autorizado SEC, con declaración TE4\./);
  assert.match(html, /Estimación educativa de paneles, inversor y baterías\.\s+No reemplaza el\s+diseño de la instalación, la estructura ni las protecciones\./);
  // Sin marcar la casilla, el <details> de baterías queda oculto.
  assert.match(html, /<details class="baterias-detalle" id="solar-baterias" hidden>/);
});

test('B9 — Resultado solar llano en HTML: lista completa (paneles, techo, inversor) + método con baterías e inversor (ids para enlaces)', () => {
  const html = leer(SOLAR);
  assert.match(html, /Con estos datos, necesitas 5 paneles de 550 W\./);
  assert.match(html, /Para un consumo de <strong>300 kWh al mes<\/strong> en Santiago, la estimación es:/);
  // ACTUALIZACIÓN JUSTIFICADA (6 dic 2026, auditoría continua, punto 10):
  // «kWp» y «on-grid» se explican en su primera aparición (la lista del
  // resultado, estática y dinámica). La línea del método no cambia.
  assert.match(html, /<li><strong>Paneles:<\/strong> 5 paneles de 550 W, con 2,75 kWp \(kilovatios pico: la potencia máxima del conjunto\) de potencia instalada\.<\/li>/);
  assert.match(html, /<li><strong>Techo:<\/strong> 13 m² aproximadamente\.<\/li>/);
  assert.match(html, /<li><strong>Inversor:<\/strong> unos 2,5 kW \(on-grid: conectado a la red, sin baterías\) como referencia inicial\.<\/li>/);
  assert.match(html, /id="solar-formula-titulo"/);
  assert.match(html, /id="solar-formula-baterias"/);
  assert.match(html, /id="solar-formula-inversor"/);
  assert.match(html, /2,75 kWp ÷ 1,2 = 2,29 kW, aproximadamente 2,3 kW; se toma el siguiente escalón comercial: 2,5 kW \(on-grid\)/);
  assert.match(html, /id="solar-pres-baterias" hidden>Baterías: sin incluir en el presupuesto \(cantidad 0\)\. Referencia: Dyness DL5\.0C 5,12 kWh, \$959\.990 \(Natura Energy, dic 2026\)\.<\/p>/);
  // Las frases de S1–S10 se conservan.
  assert.match(html, /69,6 kWh\/mes/);
  assert.match(html, /2,75 kWp, 13 m²/);
  assert.match(html, /347,9 kWh\/mes/);
});

test('B10 — UI solar: resultado con enlaces cliqueables + batería e inversor en el resultado y en solar:actualizado', () => {
  const ui = leerSrc('public/js/calculadora-solar-ui.js');
  assert.match(ui, /function enlaceValor\(href, texto, destino\)/);
  assert.match(ui, /class="resultado-enlace"/);
  // Ronda v3 (6 dic 2026): batería e inversor se calculan sobre la VISTA
  // (dVista, cantidad elegida); el inversor usa el kWp elegido.
  assert.match(ui, /dVista\.bateria = calcularBateria\(dVista\)/);
  assert.match(ui, /dVista\.inversor = calcularInversor\(dVista\)/);
  assert.match(ui, /resultado-enlace/);
  // Delegación: abrir el <details> del destino y enfocar con foco visible.
  assert.match(ui, /destino\.closest \? destino\.closest\('details'\) : null/);
  assert.match(ui, /destino\.focus\(\{ preventScroll: false \}\)/);
  // El texto plano para copiar no lleva enlaces.
  assert.match(ui, /Texto plano para «Copiar resultado» \(sin enlaces ni marcas\)/);
  // El diagrama recibe la batería por el evento.
  const diag = leerSrc('public/js/solar-diagrama.js');
  assert.match(diag, /actualizarBateria\(d\.bateria \|\| null\)/);
  assert.match(diag, /Banco: /);
});

test('B11 — Entrada por artefactos (sondeo §3 cambio 9): 5 filas con su kWh y total 188,4; nada se sustituye sin pulsar «Usar este consumo»', () => {
  const html = leer(SOLAR);
  // ACTUALIZACIÓN JUSTIFICADA (7 dic 2026, auditoría, ítem 15): el
  // <details> del estimador ahora tiene id="estimador-artefactos" (la
  // home enlazará ahí). Los ids internos (cuerpo, total, botón) no
  // cambian.
  assert.match(html, /id="estimador-artefactos"/);
  assert.doesNotMatch(html, /id="solar-artefactos"/);
  assert.match(html, /No tengo la boleta: estimar por artefactos/);
  // La tabla lleva scroll interno (no rompe la página a 390 px con texto
  // al 200 %; lo verifica Playwright en verificacion-orden-3d/).
  assert.match(html, /<div class="tabla-scroll">/);
  for (const kwh of ['108,0', '15,0', '6,0', '14,4', '45,0']) {
    assert.match(html, new RegExp('<td class="art-kwh">' + kwh.replace(',', '\\,') + '</td>'), kwh);
  }
  assert.match(html, /id="solar-artefactos-total">188,4 kWh\/mes<\/strong>/);
  assert.match(html, /id="solar-artefactos-usar">Usar este consumo<\/button>/);
  const ui = leerSrc('public/js/calculadora-solar-ui.js');
  assert.match(ui, /function recalcularArtefactos\(\)/);
  assert.match(ui, /w \* h \* dias \/ 1000/);
  // El total solo se usa al pulsar el botón.
  assert.match(ui, /btnArtUsar\.addEventListener\('click'/);
});

test('B12 — Distancia máxima (sondeo §3 cambio 8): despeje del motor v9; 48,0 m mono y 270,1 m tri, verificados contra caidaTension', () => {
  const html = leer(CALC);
  assert.match(html, /id="calc-distancia-maxima-detalle"/);
  assert.match(html, /¿Qué distancia máxima puedo usar con este cable\?/);
  assert.match(html, /id="calc-distancia-maxima">Con 2,5 mm², 220 V y 10 A, la distancia máxima con el límite de 3 % \(6,6 V\) es 48,0 m\.<\/p>/);
  const ui = leerSrc('public/js/calculadora-ui.js');
  assert.match(ui, /function distanciaMaxima\(d\)/);
  assert.match(ui, /Math\.sqrt\(3\) \* d\.I \* d\.rhoEfectiva \* d\.cosPhi/);
  assert.match(ui, /function renderDistanciaMaxima\(d\)/);
  // Verificación contra el motor: a Lmax, la caída es el límite.
  const rho = caida.rhoTemperatura('cobre', 20);
  const lmaxMono = (220 * 0.03 * 2.5) / (2 * 10 * rho);
  assert.ok(cerca(lmaxMono, 48.0, 0.1), 'Lmax mono ' + lmaxMono);
  const rMono = caida.caidaTension({ U: 220, sistema: 'monofasico', I: 10, L: lmaxMono, S: 2.5, material: 'cobre', tempC: 20, cosPhi: 0.85 });
  assert.ok(cerca(rMono.pct, 3.0, 0.01), 'pct a Lmax mono ' + rMono.pct);
  const lmaxTri = (380 * 0.03 * 6) / (Math.sqrt(3) * 10 * rho * 0.85);
  assert.ok(cerca(lmaxTri, 270.1, 0.2), 'Lmax tri ' + lmaxTri);
  const rTri = caida.caidaTension({ U: 380, sistema: 'trifasico', I: 10, L: lmaxTri, S: 6, material: 'cobre', tempC: 20, cosPhi: 0.85 });
  assert.ok(cerca(rTri.pct, 3.0, 0.01), 'pct a Lmax tri ' + rTri.pct);
});

test('B13 — Flujo de corriente animado (sondeo §3 cambio 5, skill iart-svg-animation): 1 path con pathLength="1" (cubierta única v3.1, flujo en un solo sentido), velocidad por corriente, rojo si es excesivo, respeta prefers-reduced-motion', () => {
  const comp = leerSrc('src/components/DiagramaCaida.astro');
  const flujos = comp.match(/class="diagrama-flujo"/g) || [];
  assert.equal(flujos.length, 1, 'un solo flujo: la cubierta v3.1 es única y el flujo va en un solo sentido (re-veredicto cable 2–0, 5 dic 2026; la v2 tenía ida + vuelta)');
  assert.match(comp, /<path d="M136,248 C200,268 270,268 340,272" pathLength="1" class="diagrama-flujo" \/>/);
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.diagrama-flujo \{[^}]*stroke: var\(--marca-amarillo\);/);
  assert.match(css, /@keyframes flujo-corriente \{ to \{ stroke-dashoffset: -0\.12; \} \}/);
  assert.match(css, /\.flujo-activo \.diagrama-flujo \{[^}]*animation: flujo-corriente var\(--flujo-duracion, 1s\) linear infinite;/);
  assert.match(css, /\.flujo-excesivo \.diagrama-flujo \{ stroke: var\(--danger\); \}/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\.flujo-activo \.diagrama-flujo \{ animation: none; \}/);
  const js = leerSrc('public/js/caida-diagrama.js');
  assert.match(js, /svg\.classList\.toggle\('flujo-activo', !!est\.valido\)/);
  assert.match(js, /svg\.classList\.toggle\('flujo-excesivo', conError\)/);
  assert.match(js, /svg\.style\.setProperty\('--flujo-duracion'/);
});

test('B14 — HTML Popover API con fallback (sondeo §4.1): popover="auto" + posicionamiento por JS en viewport; sin soporte, <div> absoluto', () => {
  const comp = leerSrc('src/components/DiagramaCaida.astro');
  assert.match(comp, /popover="auto"/);
  const js = leerSrc('public/js/caida-diagrama.js');
  assert.match(js, /typeof popover\.showPopover === 'function'/);
  assert.match(js, /popover\.showPopover\(\)/);
  assert.match(js, /popover\.hidePopover\(\)/);
  // Ronda v4-opt, D14: la API de popover NO dispara 'close' (ese evento
  // es de <dialog>); el cierre se detecta con 'toggle' + newState
  // 'closed'. Con 'close' el estado nunca se limpiaba ni el foco volvía
  // a la parte (mismo bug ya corregido en solar-diagrama.js, ronda v4).
  assert.match(js, /popover\.addEventListener\('toggle', function \(ev\) \{[\s\S]*?if \(ev\.newState === 'closed'\) sincronizarEstadoCerrado\(\);/);
  assert.doesNotMatch(js, /popover\.addEventListener\('close'/);
  // El anclaje CSS (position-anchor sobre el <g> SVG) NO funciona: el <g>
  // no tiene caja CSS y el popover caía en la esquina superior izquierda
  // (captura 5 dic 22:55). El posicionamiento es por JS en viewport.
  assert.match(js, /function posicionarPopoverAPI\(parteEl\)/);
  assert.match(js, /getBoundingClientRect\(\)/);
  assert.doesNotMatch(js, /anchorName\s*=/);
  assert.doesNotMatch(js, /position-anchor:/);
  assert.match(js, /function posicionarPopover\(parteEl\)/);
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.diagrama-popover\.popover-api \{ position: fixed; inset: auto; margin: 0; width: min\(19rem, calc\(100vw - 16px\)\); \}/);
  assert.doesNotMatch(css, /position-anchor:/);
});

test('B15 — Separación W/kWh (sondeo §2 corrección 1): el consumo se pide en kWh/mes; los W no se convierten a kWh en silencio', () => {
  const html = leer(SOLAR);
  assert.match(html, /Energía de tu boleta, en kWh al mes\. Los W son potencia instantánea: no van aquí\./);
  assert.match(html, /<strong>W y kWh:<\/strong> los vatios \(W\) son potencia instantánea; la energía del mes \(kWh\) es potencia × tiempo\. Para dimensionar paneles se necesita la energía del mes en kWh, no la potencia en W\./);
  const ui = leerSrc('public/js/calculadora-solar-ui.js');
  // La carga máxima simultánea (W) solo alimenta el inversor de respaldo,
  // nunca el consumo mensual (kWh): no hay conversión W → kWh.
  assert.match(ui, /calcularInversor\(d\)/);
  assert.doesNotMatch(ui, /cargaPico[^;]*\/ 30/);
  assert.doesNotMatch(ui, /cargaPico[^;]*\* 24/);
});

test('B16 — Valores cliqueables en caída (aclaración 5 dic 19:12): cada dato del resultado enlaza a su campo de origen, con foco visible', () => {
  const ui = leerSrc('public/js/calculadora-ui.js');
  assert.match(ui, /function enlaceValor\(href, texto, destino\)/);
  assert.match(ui, /class="resultado-enlace"/);
  assert.match(ui, /destino\.focus\(\{ preventScroll: false \}\)/);
  assert.match(ui, /Texto plano para «Copiar resultado» \(sin enlaces ni marcas\)/);
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.resultado-enlace \{[^}]*font-weight: 700;[^}]*text-decoration: underline;/);
  // Todos los destinos existen en el HTML compilado.
  const html = leer(CALC);
  for (const id of ['calc-L', 'calc-U', 'calc-I', 'calc-P', 'calc-formula-titulo', 'calc-S', 'calc-limite-tramo', 'calc-limite-total']) {
    assert.match(html, new RegExp('id="' + id + '"'), id);
  }
});

test('B18 — Resultado sin scroll horizontal a 390 px con texto 200 %: la tarjeta parte palabras largas (overflow-wrap)', () => {
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.resultado \{[^}]*overflow-wrap: break-word;/);
  // La lista del resultado no roba ancho con el padding por defecto del <ul>.
  assert.match(css, /\.resultado-lista \{ padding-left: 1\.25rem; \}/);
  // La ayuda dentro de la tarjeta oscura usa gris claro (contraste AA).
  assert.match(css, /\.resultado \.campo-ayuda \{ color: #cbd5e1; \}/);
});

test('B17 — Longitud hasta 500 m (dibujos v2): deslizador 1–500 m paso 1; aviso no bloqueante si L>500 m', () => {
  const html = leer(CALC);
  assert.match(html, /<input id="calc-L-slider" type="range" min="1" max="500" step="1" value="80"/);
  assert.match(html, /id="aviso-calc-L-larga" hidden>Distancia mayor a 500 m: este cálculo solo considera la resistencia del cable; en tendidos tan largos, revisa la instalación con un profesional\.<\/p>/);
  const ui = leerSrc('public/js/calculadora-ui.js');
  assert.match(ui, /avisoLarga\.hidden = !\(num\(estado\.L\) > 500\)/);
  // El motor verifica el caso 500 m: 6 mm² → 28,7 V (13,0 %), llegan 191,3 V.
  const r = caida.caidaTension({ U: 220, sistema: 'monofasico', I: 10, L: 500, S: 6, material: 'cobre', tempC: 20, cosPhi: 0.85 });
  assert.ok(cerca(r.dU, 28.7, 0.1), 'dU 500 m/6 mm² ' + r.dU);
  assert.ok(cerca(r.uFinal, 191.3, 0.1), 'llegan ' + r.uFinal);
});

test('B19 — Coherencia V × Ah ≈ energiaWh en los 19 modelos (condición del segundo agente, 5 dic 2026): NIMAC_24_100 es 25,6 V 100 Ah 2,56 kWh', () => {
  const lista = medidasSolar.bateriasEstandar().filter((b) => b.id !== 'OTRA');
  assert.equal(lista.length, 19);
  for (const b of lista) {
    const producto = b.voltaje * b.ah;
    const difRel = Math.abs(producto - b.energiaWh) / b.energiaWh;
    // Tolerancia 1 %: cubre el redondeo de ficha (PYLON_UP2500: 25,6 × 111
    // = 2.841,6 Wh frente a 2.840 Wh nominales, 0,06 %).
    assert.ok(difRel <= 0.01, b.id + ': ' + b.voltaje + ' V × ' + b.ah + ' Ah = ' + producto + ' Wh, energiaWh ' + b.energiaWh);
  }
  // El modelo que motivó el test: el producto real es NIMAC 25,6 V 100 Ah
  // 2,56 kWh (easy.cl, NM25.6-100ES01); el voltaje 24 V era erróneo
  // (24 × 100 = 2.400 Wh, no 2.560 Wh). La clase sigue siendo 24 V.
  const nimac = lista.find((b) => b.id === 'NIMAC_24_100');
  assert.equal(nimac.voltaje, 25.6);
  assert.equal(nimac.clase, 24);
  assert.equal(nimac.ah, 100);
  assert.equal(nimac.energiaWh, 2560);
  assert.match(nimac.modelo, /25,6 V/);
  // La etiqueta del selector y la opción del HTML muestran 25,6 V.
  assert.match(nimac.etiqueta, /25,6 V, 100 Ah, 2,56 kWh/);
  assert.match(leer(SOLAR), /<option value="NIMAC_24_100">NIMAC 25,6 V 100 Ah — 25,6 V, 100 Ah, 2,56 kWh<\/option>/);
});
