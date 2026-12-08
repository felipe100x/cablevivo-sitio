// correccion-ronda2-2026-12-07.test.cjs — Tests de la ronda 2 de
// correcciones del sitio CABLE VIVO (8 dic 2026, sobre la 2.ª auditoría).
// Se corre con: node --test tests/correccion-ronda2-2026-12-07.test.cjs
// Requiere haber corrido antes `npm run build` (lee dist/ y src/).
// Cubre los cambios de comportamiento de la ronda: sección mínima solo
// en marcha con el arranque junto a ella, separador de boletas, precio
// $0 con aviso, instrucciones del dibujo plegadas, alcance Chile sin
// «conductores», aviso MIC3000 con el inversor que usa el presupuesto,
// orientación junto a la generación, pie de batería vacío, botones de
// correo/WhatsApp y límite total «sin evaluar».
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..');
const DIST = path.join(RAIZ, 'dist');
const leer = (rel) => fs.readFileSync(path.join(DIST, rel), 'utf8');
const leerSrc = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');
const ARTICULO = 'guias/fallas/caida-de-tension-cable-largo/index.html';
const CALC = 'calculadoras/caida-de-tension/index.html';
const SOLAR = 'calculadoras/cuantos-paneles-solares/index.html';

const caida = require('../public/js/calculadora-caida-tension.js');
const solar = require('../public/js/calculadora-solar.js');

// Los cálculos se hacen sin redondear; el redondeo es solo al mostrar:
// la comparación es con tolerancia de medio décimo (0,05).
function aprox(actual, esperado, eps) {
  assert.ok(
    Math.abs(actual - esperado) <= (eps === undefined ? 0.05 : eps),
    'esperado ' + esperado + ' (±' + (eps === undefined ? 0.05 : eps) + '), obtenido ' + actual,
  );
}

const CASO = { U: 220, sistema: 'monofasico', I: 10, L: 80, material: 'cobre', tempC: 20, cosPhi: 1, rho: null };

// ---------- Ítem 1: sección mínima solo en marcha ----------

test('R2-1: la sección mínima es 6 mm² y al arrancar con 6 mm² llegan 197,1 V (motor)', () => {
  const sMin = caida.seccionMinima(CASO, 3);
  assert.equal(sMin, 6);
  const c = caida.compararMarchaArranque(Object.assign({}, CASO, { S: sMin, Iarranque: '50' }));
  aprox(c.arranque.dU, 22.9);
  aprox(c.arranque.pct, 10.4);
  aprox(c.arranque.uFinal, 197.1);
  assert.equal(caida.formatearNumero(c.arranque.uFinal), '197,1');
});

test('R2-1: la UI dice «solo en marcha» y muestra los 197,1 V al arrancar junto a la mínima', () => {
  const ui = leerSrc('public/js/calculadora-ui.js');
  assert.match(ui, /Sección mínima que cumple \(solo en marcha\)/);
  assert.match(ui, /Sección mínima orientativa \(por confirmar, solo en marcha\)/);
  assert.match(ui, /arranqueMin/);
  assert.match(ui, /Al arrancar, con ' \+ d\.sMin \+ ' mm² llegan /);
  assert.match(ui, /revisa el arranque con un profesional/);
  const html = leer(CALC);
  assert.match(html, /Sección mínima que cumple \(solo en marcha\): <strong>6 mm²<\/strong>/);
  assert.match(html, /Al arrancar, con 6 mm² llegan <strong>197,1 V<\/strong>/);
  // La línea de arranque con 25% lleva el indicador visual.
  assert.match(html, /<p class="aviso">\s*⚠ Al arrancar, con 50 A/);
});

// ---------- Ítem 2: inversor 2,5 kW (el motor manda) ----------

test('R2-2: el presupuesto solar usa el MIN 2500TL-X2 (2,5 kW) y el aviso lo dice; total $1.264.130', () => {
  const est = solar.calcularPresupuestoSolar({
    version: solar.VERSION_PRESUPUESTO_SOLAR, paneles: 5, potenciaKWp: 2.75, potenciaW: 550, precios: {}, cantidades: {},
  });
  assert.equal(est.estimate.totalTexto, 'Total estimado de materiales: $1.264.130');
  const inv = est.estimate.partidas.find((p) => p.id === 'inversor');
  assert.ok(inv, 'existe la partida inversor');
  assert.match(inv.material, /2,5 kW/);
  assert.equal(inv.precioUnitario, 559800);
  assert.match(est.estimate.avisos[1], /El presupuesto usa el Growatt MIN 2500TL-X2 \(2,5 kW\)\. El inversor Growatt MIC3000TL-X/);
  const html = leer(SOLAR);
  assert.match(html, /El presupuesto usa el Growatt MIN 2500TL-X2 \(2,5 kW\)\. El inversor Growatt MIC3000TL-X/);
});

// ---------- Ítem 3: instrucciones del dibujo plegadas ----------

test('R2-3: «Cómo usar el dibujo» va en un <details> cerrado en el artículo y en la calculadora', () => {
  for (const rel of [ARTICULO, CALC]) {
    const html = leer(rel);
    assert.match(html, /<details class="diagrama-ayuda-detalle">\s*<summary>Cómo usar el dibujo<\/summary>/);
    const iDet = html.indexOf('<details class="diagrama-ayuda-detalle">');
    const iAyuda = html.indexOf('id="diagrama-ayuda"');
    assert.ok(iDet > -1 && iAyuda > iDet, 'la ayuda vive dentro del desplegable (' + rel + ')');
    assert.match(html, /Esquema no a escala\. Toca o haz clic en una parte para resaltarla/);
  }
  // El JS sigue escribiendo en el mismo id (setModo no cambia).
  const diag = leerSrc('public/js/caida-diagrama.js');
  assert.match(diag, /getElementById\('diagrama-ayuda'\)/);
});

// ---------- Ítem 4: artículo solar (fórmula plegada, margen anual) ----------

test('R2-4: la fórmula del Paso 2 vive en «Ver la cuenta completa»; fuera queda la frase en llano', () => {
  const src = leerSrc('src/content/articulos/energia-solar/cuantos-paneles-solares-necesito-para-una-casa.mdx');
  const iDet = src.indexOf('<summary>Ver la cuenta completa</summary>');
  const iFormula = src.indexOf('kWh al mes de un panel (mes de 30 días) = potencia (kW)');
  const iCadena = src.indexOf('0,55 × 5,73 × 30 × 0,80 = 75,6 kWh al mes por panel');
  assert.ok(iDet > -1 && iFormula > iDet && iCadena > iDet, 'fórmula y cadena de ejemplo dentro del <details>');
  // La fórmula aparece una sola vez (no duplicada fuera y dentro).
  assert.equal(src.split('kWh al mes de un panel (mes de 30 días) = potencia (kW)').length - 1, 1);
  assert.match(src, /Cada panel genera unos 69,6 kWh al mes \(panel de 550 W en Santiago, con margen de seguridad; supuestos: 5,73 horas sol pico de promedio anual y rendimiento global 0,80\)/);
  assert.match(src, /Sin margen, el mismo panel da 75,6 kWh al mes\. Sin el factor 0,80 daría 94,5 kWh/);
  assert.doesNotMatch(src, /5 dejan margen para el invierno y los años con menos sol/);
  assert.match(src, /5 dejan margen en la cuenta anual, pero no cubren el invierno: en junio, 5 paneles generan 227,7 kWh frente a 300 kWh de consumo/);
  const html = leer('guias/energia-solar/cuantos-paneles-solares-necesito-para-una-casa/index.html');
  assert.match(html, /Cada panel genera unos 69,6 kWh al mes/);
  assert.match(html, /en junio, 5 paneles generan 227,7 kWh frente a 300 kWh de consumo/);
});

// ---------- Ítem 10: alcance sin «conductores», bloque ordenado ----------

test('R2-10: alcance Chile sin «y conductores»; bloque normativo ordenado (alcance, excepción, fuente)', () => {
  // El alcance vive en el motor (calculadora-caida-tension.js).
  const motor = leerSrc('public/js/calculadora-caida-tension.js');
  assert.match(motor, /3% por tramo en alimentadores y subalimentadores; 5% de caída total en el punto más desfavorable\./);
  const html = leer(CALC);
  assert.match(html, /Alcance: 3% por tramo en alimentadores y subalimentadores; 5% de caída total en el punto más desfavorable\./);
  assert.doesNotMatch(html, /Alcance: 3% por tramo en alimentadores, subalimentadores y conductores/);
  // La excepción tiene su propia línea y va entre alcance y fuente.
  assert.match(html, /<p class="meta" id="calc-norma-excepcion">Excepción: el RIC N° 03 no se aplica a un ramal \(punto 4\.1\); el circuito se rige por el RIC N° 10\.<\/p>/);
  const iAlc = html.indexOf('id="calc-norma-alcance"');
  const iExc = html.indexOf('id="calc-norma-excepcion"');
  const iFue = html.indexOf('id="calc-norma-fuente"');
  const iVer = html.indexOf('id="calc-norma-verificado"');
  assert.ok(iAlc < iExc && iExc < iFue && iFue < iVer, 'orden: alcance, excepción, fuente, verificado');
  // La línea de criterio visible ya no mezcla la excepción (vive en su
  // línea; el motor la conserva en el criterio, tests T1/T5).
  assert.doesNotMatch(html, /id="calc-norma-criterio">Criterio aplicado: [^<]*El RIC N° 03 no se aplica a un ramal/);
  // Límite «sin evaluar» cuando falta la caída del otro tramo.
  assert.match(html, /Límite aplicado: 3% en el tramo; 5% total \(sin evaluar: falta la caída del otro tramo\)\./);
  const ui = leerSrc('public/js/calculadora-ui.js');
  assert.match(ui, /\(sin evaluar: falta la caída del otro tramo\)/);
});

// ---------- Ítem 11a: separador de boletas ----------

test('R2-11a: la coma es solo decimal; «300, 280» ya no son dos boletas', () => {
  const p = solar.promedioBoletas('312,5; 280,4; 305');
  assert.deepEqual(p.valores, [312.5, 280.4, 305]);
  assert.equal(p.meses, 3);
  assert.equal(p.promedio, 299.3);
  assert.throws(() => solar.promedioBoletas('300, 280'), /300, 280/);
  assert.throws(() => solar.promedioBoletas('300, 280'), /punto y coma/);
  const html = leer(SOLAR);
  assert.match(html, /placeholder="Ej\.: 312; 280; 305"/);
  // CAMBIO 8 dic 2026 (frente 2, residual coma decimal): la ayuda decía
  // «Usa punto para los decimales», pero el parser acepta coma y punto
  // (la coma es el decimal chileno). Ahora: coma primero, punto también vale.
  assert.match(html, /separados por punto y coma\. La coma es el decimal \(por ejemplo, 312,5\); el punto también vale\./);
});

// ---------- Ítem 11b: orientación junto a la generación ----------

test('R2-11b: la advertencia de orientación acompaña al número 347,9 kWh/mes (UI); el motor no corrige', () => {
  const ui = leerSrc('public/js/calculadora-solar-ui.js');
  assert.match(ui, /No indicaste la orientación del techo: si no mira al norte, la generación real será menor que este número; el valor no se corrige solo\./);
  assert.match(ui, /Tu techo mira al ' \+ d\.orientacion \+ ': la generación real será menor que este número; el valor no se corrige solo\./);
  // Se filtra de la lista de advertencias para no decirlo dos veces.
  assert.match(ui, /a !== api\.TEXTO_ORIENTACION/);
  const base = { consumo: 300, potenciaW: 550, hsp: 5.73, pr: 0.8, margen: true, comuna: 'Santiago' };
  const sinSaber = solar.estimarSolar(Object.assign({}, base, { orientacion: 'no lo sé' }));
  assert.equal(sinSaber.orientacion, 'no lo sé');
  assert.equal(solar.formatearNumero(sinSaber.generacionMensual), '347,9');
  assert.ok(!sinSaber.advertencias.includes(solar.TEXTO_ORIENTACION), '«no lo sé» no trae la advertencia del motor: la pone la UI junto al número');
  // Con margen, 300/69,6 = 4,31 → 5 paneles, igual que al norte: sin
  // corrección automática, la orientación no cambia el dimensionado.
  const norte = solar.estimarSolar(Object.assign({}, base, { orientacion: 'norte' }));
  assert.equal(sinSaber.paneles, 5);
  assert.equal(norte.paneles, 5);
  const sur = solar.estimarSolar(Object.assign({}, base, { orientacion: 'sur' }));
  assert.ok(sur.advertencias.includes(solar.TEXTO_ORIENTACION));
  assert.equal(sur.paneles, 5);
});

// ---------- Ítems 11c/11d/11f: generación vs. presupuesto, pie de batería, fuera del total ----------

test('R2-11cdf: generación y presupuesto se distinguen; el pie del banco llega vacío; fuera del total junto al total', () => {
  const html = leer(SOLAR);
  assert.match(html, /Son dos cosas distintas: la generación estimada es la energía que produciría el sistema en un mes; el presupuesto es lo que cuestan los materiales, no lo que vas a ahorrar en pesos\./);
  assert.match(html, /<p class="campo-ayuda" id="casa-bateria-pie" hidden><\/p>/);
  assert.doesNotMatch(html, /id="casa-bateria-pie" hidden>Banco: /);
  assert.match(html, /<p id="solar-pres-fuera" class="pres-fuera">Queda fuera del total: baterías, mano de obra, despacho y tramitación TE4\/SEC\.<\/p>/);
  assert.match(html, /<p id="solar-pres-aviso-cero" class="aviso" hidden><\/p>/);
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.pres-fuera \{ font-weight: 700; margin-top: 0\.25rem; \}/);
});

// ---------- Ítems 11e/12: correo y WhatsApp; resumen fuera del resultado; precio $0 ----------

test('R2-11e/12: botones de correo y WhatsApp (solar y caída) con wa.me/56940338277', () => {
  const htmlCaida = leer(CALC);
  assert.match(htmlCaida, /id="calc-whatsapp">Enviar por WhatsApp<\/button>/);
  const htmlSolar = leer(SOLAR);
  assert.match(htmlSolar, /id="solar-correo">Enviar por correo a contacto@cablevivo\.cl<\/button>/);
  assert.match(htmlSolar, /id="solar-whatsapp">Enviar por WhatsApp<\/button>/);
  const uiCaida = leerSrc('public/js/calculadora-ui.js');
  assert.match(uiCaida, /https:\/\/wa\.me\/56940338277\?text=/);
  assert.match(uiCaida, /mailto:contacto@cablevivo\.cl/);
  const uiSolar = leerSrc('public/js/calculadora-solar-ui.js');
  assert.match(uiSolar, /https:\/\/wa\.me\/56940338277\?text=/);
  assert.match(uiSolar, /mailto:contacto@cablevivo\.cl/);
});

test('R2-12: el resumen del presupuesto vive fuera del resultado y sin total; precio $0 con aviso en ambas calculadoras', () => {
  const html = leer(CALC);
  // Después del bloque de resultado (tras la tarjeta de norma) y antes
  // de «Normativa y ubicación».
  const iResumen = html.indexOf('id="calc-presupuesto-resumen"');
  const iNorma = html.indexOf('id="calc-norma-detalle"');
  const iBloque = html.indexOf('<h3>Normativa y ubicación</h3>');
  assert.ok(iResumen > iNorma && iResumen < iBloque, 'el resumen va después del resultado, antes de Normativa y ubicación');
  assert.match(html, /¿Cuánto costaría\? <a href="#calc-presupuesto-detalle">Ver presupuesto<\/a>/);
  assert.doesNotMatch(html, /Ver el detalle de las partidas/);
  assert.match(html, /<p id="pres-aviso-cero" class="aviso" hidden><\/p>/);
  // Motor: precio $0 editado → preciosEnCero, total sin cambio (el $0
  // no baja el total en silencio: el total refleja el $0 y la UI avisa).
  const estCaida = caida.calcularPresupuesto({
    version: caida.VERSION_PRESUPUESTO, sistema: 'monofasico', L: 80, S: 2.5, material: 'cobre',
    precios: { fase: 0 }, cantidades: {},
  });
  assert.deepEqual(estCaida.estimate.preciosEnCero, [{ id: 'fase', material: 'Cable cobre 2,5 mm²' }]);
  assert.equal(estCaida.estimate.totalTexto, 'Total estimado: $141.572');
  const todosCero = caida.calcularPresupuesto({
    version: caida.VERSION_PRESUPUESTO, sistema: 'monofasico', L: 80, S: 2.5, material: 'cobre',
    precios: { fase: 0, neutro: 0, tierra: 0, conduit: 0, accesorios: 0, termomagnetico: 0, diferencial: 0 }, cantidades: {},
  });
  assert.equal(todosCero.estimate.preciosEnCero.length, 7);
  assert.equal(todosCero.estimate.totalTexto, 'Total estimado: $0');
  const estSolar = solar.calcularPresupuestoSolar({
    version: solar.VERSION_PRESUPUESTO_SOLAR, paneles: 5, potenciaKWp: 2.75, potenciaW: 550, precios: { inversor: 0 }, cantidades: {},
  });
  assert.deepEqual(estSolar.estimate.preciosEnCero, [{ id: 'inversor', material: 'Inversor on-grid 2,5 kW' }]);
  assert.equal(estSolar.estimate.totalTexto, 'Total estimado de materiales: $704.330');
  // Sin precios en cero, la lista llega vacía (caso base).
  const base = caida.calcularPresupuesto({
    version: caida.VERSION_PRESUPUESTO, sistema: 'monofasico', L: 80, S: 2.5, material: 'cobre',
    precios: {}, cantidades: {},
  });
  assert.deepEqual(base.estimate.preciosEnCero, []);
  assert.equal(base.estimate.totalTexto, 'Total estimado: $179.588');
  const uiCaida = leerSrc('public/js/calculadora-ui.js');
  assert.match(uiCaida, /\$0 en ' \+ ceros\.map/);
  assert.match(uiCaida, /si ya tienes el material, déjalo; si no, pon su precio\./);
  const uiSolar = leerSrc('public/js/calculadora-solar-ui.js');
  assert.match(uiSolar, /\$0 en ' \+ ceros\.map/);
  // Indicadores visuales (CSS): cabida insuficiente y techo insuficiente.
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.cabida-insuficiente \{ border-color: #fca5a5; background: #fef2f2; color: #991b1b; font-weight: 700; \}/);
  assert.match(css, /#solar-advertencias li\.advertencia-alerta \{ color: #991b1b; font-weight: 700; \}/);
  assert.match(uiSolar, /cabida-insuficiente/);
  assert.match(uiSolar, /advertencia-alerta/);
});

// ---------- Ítem 13: cos φ junto al ejemplo ----------

test('R2-13: el artículo aclara por qué el ejemplo usa cos φ = 1 y la calculadora 0,85 por defecto', () => {
  const src = leerSrc('src/content/articulos/fallas/caida-de-tension-cable-largo.mdx');
  assert.match(src, /Si ves cos φ 0,85 en la calculadora: es el valor por defecto para calcular la corriente desde la potencia; este ejemplo usa la corriente de la placa \(10 A\) directamente, así que el cos φ no cambia el resultado\./);
  assert.doesNotMatch(src, /PLAN §5/);
  assert.match(src, /el valor 0,0207 a 70 °C que circuló en un borrador es un error de redondeo; el derivado es 0,0206/);
});
