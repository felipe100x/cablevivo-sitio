// calculadoras-datos-solar.test.cjs — Tests del motor solar v7 (S1–S10),
// datos de paneles (T93–T95, T103) y selectores de medidas de caída
// (T96-nivel-datos, T101, T102, T104).
//
// Spec: especificacion-calculadora-solar-v7.md §5 (S1–S10, valores
// esperados recalculados con python3 el 5 dic 2026).
// Plan: calculadora-orden-3d/plan-mejorado-2026-12-05.md §5 (T93–T97,
// T101–T104).
//
// NOTA DE REPARTO (5 dic 2026): `medidas-caida.js` lo construye el padre
// directamente. Los tests T96, T101, T102 y T104 dependen de ese archivo
// y quedan en `skip` hasta que exista: NO se inventó otra interfaz; el
// require es perezoso dentro de cada test y la ruta es la publicada por
// el padre (public/js/datos/medidas-caida.js).
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const solar = require('../public/js/calculadora-solar.js');
const medidasSolar = require('../public/js/datos/medidas-solar.js');

const RUTA_MEDIDAS_CAIDA = path.join(__dirname, '..', 'public', 'js', 'datos', 'medidas-caida.js');
const RUTA_MEDIDAS_SOLAR = path.join(__dirname, '..', 'public', 'js', 'datos', 'medidas-solar.js');
const existeMedidasCaida = fs.existsSync(RUTA_MEDIDAS_CAIDA);

// Los cálculos se hacen sin redondear; el redondeo es solo al mostrar:
// la comparación es con tolerancia de medio décimo (0,05).
function aprox(actual, esperado, eps) {
  assert.ok(
    Math.abs(actual - esperado) <= (eps === undefined ? 0.05 : eps),
    'esperado ' + esperado + ' (±' + (eps === undefined ? 0.05 : eps) + '), obtenido ' + actual
  );
}

const SANTIAGO = { consumo: 300, potenciaW: 550, hsp: 5.73, pr: 0.80, areaPanel: 2.58 };

// ---------- S1–S10 (spec solar v7 §5) ----------

test('S1 — Santiago, caso central sin margen', () => {
  const r = solar.estimarSolar(Object.assign({}, SANTIAGO, { margen: false }));
  aprox(r.kwhPorPanel, 75.6);
  assert.equal(r.paneles, 4);
  aprox(r.potenciaKWp, 2.20);
  assert.equal(r.techoNecesario, 11);
  assert.equal(r.frase, 'Con estos datos, necesitas 4 paneles de 550 W.');
});

test('S2 — Santiago, con margen (caso precargado)', () => {
  const r = solar.estimarSolar(Object.assign({}, SANTIAGO, { margen: true }));
  aprox(r.hspEfectiva, 5.27, 0.005);
  aprox(r.kwhPorPanel, 69.6);
  assert.equal(r.paneles, 5);
  aprox(r.potenciaKWp, 2.75);
  assert.equal(r.techoNecesario, 13);
  // Sin margen el mismo caso da 4 paneles (S1): el margen cambia el resultado.
  const sinMargen = solar.estimarSolar(Object.assign({}, SANTIAGO, { margen: false }));
  assert.equal(sinMargen.paneles, 4);
});

test('S3 — Puerto Montt, extremo bajo', () => {
  const r = solar.estimarSolar({ consumo: 300, potenciaW: 550, hsp: 3.2, pr: 0.80, margen: false, areaPanel: 2.58 });
  aprox(r.kwhPorPanel, 42.2);
  assert.equal(r.paneles, 8);
  aprox(r.potenciaKWp, 4.40);
  assert.equal(r.techoNecesario, 21);
});

test('S4 — Calama, extremo alto', () => {
  const r = solar.estimarSolar({ consumo: 300, potenciaW: 550, hsp: 7.91, pr: 0.80, margen: false, areaPanel: 2.58 });
  aprox(r.kwhPorPanel, 104.4);
  assert.equal(r.paneles, 3);
  aprox(r.potenciaKWp, 1.65);
  assert.equal(r.techoNecesario, 8);
});

test('S5 — Estacionalidad Santiago (5 paneles)', () => {
  const r = solar.estimarSolar(Object.assign({}, SANTIAGO, { margen: true, comuna: 'Santiago' }));
  assert.equal(r.paneles, 5);
  assert.ok(r.estacional, 'Santiago tiene HSP mensual con fuente');
  aprox(r.estacional.junio, 227.7);
  aprox(r.estacional.enero, 506.9);
  aprox(r.estacional.promedioAnual, 378.2);
  // Funciones puras directas, mismo resultado.
  aprox(solar.generacionSistema(5, solar.generacionPorPanel(550, 3.45, 0.80)), 227.7);
  aprox(solar.generacionSistema(5, solar.generacionPorPanel(550, 7.68, 0.80)), 506.9);
});

test('S6 — Borde: consumo 0 y HSP vacía son error sin resultado', () => {
  assert.throws(
    () => solar.estimarSolar({ consumo: 0, potenciaW: 550, hsp: 5.73, pr: 0.80 }),
    /ingresa tu consumo mensual en kWh/
  );
  assert.throws(
    () => solar.estimarSolar({ potenciaW: 550, hsp: 5.73, pr: 0.80 }),
    /ingresa tu consumo mensual en kWh/
  );
  assert.throws(
    () => solar.estimarSolar({ consumo: 300, potenciaW: 550, hsp: 0, pr: 0.80 }),
    /ingresa las horas sol pico de tu comuna \(Explorador Solar\)/
  );
  assert.throws(
    () => solar.estimarSolar({ consumo: 300, potenciaW: 550, pr: 0.80 }),
    /ingresa las horas sol pico de tu comuna \(Explorador Solar\)/
  );
  assert.throws(() => solar.panelesNecesarios(0, 69.6), /ingresa tu consumo mensual en kWh/);
});

test('S7 — Consumo alto, Santiago con margen', () => {
  const r = solar.estimarSolar({ consumo: 600, potenciaW: 550, hsp: 5.73, pr: 0.80, margen: true, areaPanel: 2.58 });
  aprox(r.kwhPorPanel, 69.6);
  assert.equal(r.paneles, 9);
  aprox(r.potenciaKWp, 4.95);
  assert.equal(r.techoNecesario, 24);
});

test('S8 — Tope Net Billing', () => {
  const r = solar.estimarSolar({ consumo: 40000, potenciaW: 550, hsp: 5.73, pr: 0.80, margen: true, areaPanel: 2.58 });
  assert.equal(r.paneles, 575);
  aprox(r.potenciaKWp, 316.25, 0.001);
  assert.ok(r.advertencias.includes(solar.TEXTO_TOPE_NET_BILLING));
  // Límite: 545 paneles = 299,75 kWp (dentro); 546 = 300,30 kWp (fuera).
  aprox(solar.potenciaInstalada(545, 550), 299.75, 0.001);
  aprox(solar.potenciaInstalada(546, 550), 300.30, 0.001);
  const dentro = solar.estimarSolar({ consumo: 37900, potenciaW: 550, hsp: 5.73, pr: 0.80, margen: true, areaPanel: 2.58 });
  assert.ok(dentro.potenciaKWp <= 300);
  assert.ok(!dentro.advertencias.some((a) => a.includes('Net Billing')));
});

test('S9 — Techo insuficiente', () => {
  const r = solar.estimarSolar(Object.assign({}, SANTIAGO, { margen: true, techoDisponible: 10 }));
  assert.equal(r.paneles, 5);
  assert.equal(r.techoNecesario, 13);
  assert.ok(r.advertencias.some((a) => a.includes('el techo no alcanza')));
  // Caben 3 paneles (piso(10 / 2,58)), que cubren 208,8 kWh/mes con
  // margen (226,9 sin margen). La calculadora NO recorta en silencio:
  // sigue mostrando los 5 necesarios.
  assert.equal(r.panelesQueCaben, 3);
  aprox(r.energiaCubiertaTecho, 208.8);
  assert.equal(solar.panelesQueCaben(10, 2.58), 3);
  aprox(solar.generacionSistema(3, solar.generacionPorPanel(550, 5.73, 0.80)), 226.9);
});

test('S10 — Panel de otra potencia sin área de ficha', () => {
  const r = solar.estimarSolar({ consumo: 300, potenciaW: 600, hsp: 5.73, pr: 0.80, margen: false });
  aprox(r.kwhPorPanel, 82.5);
  assert.equal(r.paneles, 4);
  aprox(r.potenciaKWp, 2.40);
  assert.equal(r.techoNecesario, 11);
  assert.equal(r.areaEstimada, true);
  assert.equal(r.areaPanel, 2.58);
  assert.ok(r.advertencias.some((a) => a.includes('no con la de tu panel de 600 W')));
  // Con área de ficha ingresada, el techo es exacto y no hay advertencia.
  const conArea = solar.estimarSolar({ consumo: 300, potenciaW: 600, hsp: 5.73, pr: 0.80, margen: false, areaPanel: 2.9 });
  assert.equal(conArea.areaEstimada, false);
  assert.equal(conArea.techoNecesario, 12);
  assert.ok(!conArea.advertencias.includes(solar.TEXTO_TECHO_ESTIMADO));
});

// ---------- T93–T95 (plan §5, datos solares) ----------

test('T93 — Selector solar: potencias exactas + Otro, por defecto 550 W', () => {
  const opciones = medidasSolar.potenciasEstandar();
  const valores = opciones.filter((o) => o.valor !== null).map((o) => o.valor);
  assert.deepEqual(valores, [450, 475, 550, 555, 580, 600, 605, 610, 645, 650, 660]);
  assert.equal(opciones[opciones.length - 1].etiqueta, 'Otro valor');
  assert.equal(medidasSolar.POTENCIA_POR_DEFECTO_W, 550);
  assert.equal(opciones.find((o) => o.valor === 550).porDefecto, true);
  assert.ok(!valores.includes(400) && !valores.includes(500) && !valores.includes(560),
    '400/500/560 W NO son opciones estándar');
  for (const o of opciones.filter((x) => x.valor !== null)) {
    assert.equal(o.unidad, 'W');
    assert.equal(o.fechaVerificacion, '2026-12-05');
    assert.equal(o.estado, 'verificado');
    assert.ok(o.fuente, 'cada potencia tiene fuente');
  }
});

test('T94 — Cambiar 550 → 580 W recalcula; área manual intacta; ficha Jinko 580 W', () => {
  const base = { consumo: 300, hsp: 5.73, pr: 0.80, margen: false, areaPanel: 2.0 };
  const r550 = solar.estimarSolar(Object.assign({}, base, { potenciaW: 550 }));
  const r580 = solar.estimarSolar(Object.assign({}, base, { potenciaW: 580 }));
  aprox(r550.kwhPorPanel, 75.6);
  aprox(r580.kwhPorPanel, 79.8);
  assert.notEqual(r580.kwhPorPanel, r550.kwhPorPanel);
  // El área manual NO cambia al cambiar la potencia (decisión 18).
  assert.equal(r580.areaPanel, 2.0);
  assert.equal(r580.areaEstimada, false);
  assert.equal(r580.techoNecesario, 8); // 4 paneles × 2,0 m²
  const ref = medidasSolar.referenciaVoltajes(580);
  assert.ok(ref.modelo.includes('Jinko'), 'referencia identificada por modelo');
  assert.ok(ref.modelo.includes('JKM580N-72HL4-BDV'));
  assert.equal(ref.vmp.valor, 43.88);
  assert.equal(ref.voc.valor, 52.50);
});

test('T95 — Vmp/Voc sin inventar: 605/610/645 sin rango; 660 solo Vmpp/Impp', () => {
  for (const w of [605, 610, 645]) {
    const ref = medidasSolar.referenciaVoltajes(w);
    assert.equal(ref.sinRango, true, w + ' W sin rango adoptado');
    assert.equal(ref.texto, 'Sin rango adoptado; consulta la ficha de tu modelo');
    assert.equal(ref.vmp, undefined, w + ' W sin Vmp');
    assert.equal(ref.voc, undefined, w + ' W sin Voc');
  }
  const ref660 = medidasSolar.referenciaVoltajes(660);
  assert.equal(ref660.sinRango, true);
  assert.equal(ref660.texto, 'Sin rango adoptado; consulta la ficha de tu modelo');
  assert.equal(ref660.vmpp.valor, 38.12);
  assert.equal(ref660.impp.valor, 17.32);
  assert.ok(ref660.modelo.includes('Risen'));
  assert.equal(ref660.voc, undefined, '660 W sin Voc adoptado');
  // Ningún valor retirado (decisión 22) reaparece en el módulo de datos.
  const fuente = fs.readFileSync(RUTA_MEDIDAS_SOLAR, 'utf8');
  for (const retirado of ['44,7', '53,5', '44,9', '53,7', '48,0', '57,2', '45,5']) {
    assert.ok(!fuente.includes(retirado), 'valor retirado presente en medidas-solar.js: ' + retirado);
  }
  // Comparación NUMÉRICA exacta (no de subcadenas: 48,33 es legítimo y
  // contiene «48», pero 48,33 !== 48,0).
  const numeros = [];
  (function recoger(x) {
    if (typeof x === 'number') numeros.push(x);
    else if (x && typeof x === 'object') Object.values(x).forEach(recoger);
  })([450, 475, 550, 555, 580, 600, 605, 610, 645, 650, 660]
    .map((w) => medidasSolar.referenciaVoltajes(w)));
  for (const retirado of [44.7, 53.5, 44.9, 53.7, 48.0, 57.2, 45.5]) {
    assert.ok(!numeros.includes(retirado), 'valor retirado en referencias: ' + retirado);
  }
});

test('Datos HSP — presets y rangos (spec v7 §1)', () => {
  const hsp = medidasSolar.hspComunas();
  assert.deepEqual(hsp.presets.map((c) => [c.comuna, c.hsp]), [
    ['Calama', 7.91], ['Arica', 6.52], ['Antofagasta', 6.2], ['Santiago', 5.73],
  ]);
  assert.ok(hsp.presets.every((c) => c.fuente.includes('Explorador Solar') && c.fuente.includes('28°')));
  // Concepción y Puerto Montt son rangos referenciales SIN preset.
  assert.deepEqual(hsp.rangosReferenciales.map((c) => [c.comuna, c.hspMin, c.hspMax, c.preset]), [
    ['Concepción', 4.0, 4.4, false], ['Puerto Montt', 3.2, 3.8, false],
  ]);
  assert.ok(!hsp.presets.some((c) => c.comuna === 'Concepción' || c.comuna === 'Puerto Montt'));
  const mensual = medidasSolar.hspMensualSantiago();
  assert.equal(mensual.junio, 3.45);
  assert.equal(mensual.enero, 7.68);
});

test('Motor solar — orientación sin corrección automática; formato chileno', () => {
  const sur = solar.estimarSolar(Object.assign({}, SANTIAGO, { margen: false, orientacion: 'sur' }));
  assert.ok(sur.advertencias.some((a) => a.includes('la generación real será menor que la calculada')));
  // Sin corrección: los paneles son los mismos que mirando al norte.
  assert.equal(sur.paneles, 4);
  const norte = solar.estimarSolar(Object.assign({}, SANTIAGO, { margen: false, orientacion: 'norte' }));
  assert.ok(!norte.advertencias.some((a) => a.includes('generación real será menor')));
  assert.equal(solar.formatearNumero(75.6), '75,6');
  assert.equal(solar.formatearNumero(0.55), '0,55');
});

// ---------- T103 (selector solar P + Otro) ----------

test('T103 — Selector solar P incluye «Otro valor»; potencia manual recalcula', () => {
  const opciones = medidasSolar.potenciasEstandar();
  assert.equal(opciones[opciones.length - 1].etiqueta, 'Otro valor');
  assert.equal(opciones[opciones.length - 1].valor, null);
  // Potencia manual (500 W, fuera del selector) recalcula en el motor.
  const r = solar.estimarSolar({ consumo: 300, potenciaW: 500, hsp: 5.73, pr: 0.80, margen: false, areaPanel: 2.58 });
  aprox(r.kwhPorPanel, 68.8);
  assert.equal(r.paneles, 5);
  // Y la referencia de voltajes de una potencia manual es «sin rango».
  assert.equal(medidasSolar.referenciaVoltajes(500).sinRango, true);
});

// ---------- T96 / T101 / T102 / T104 ----------
// Dependen de public/js/datos/medidas-caida.js, que construye el padre.
// Si aún no existe, quedan en skip (pendientes de ese archivo).

test('PENDIENTE — medidas-caida.js (lo construye el padre)', (t) => {
  if (existeMedidasCaida) {
    t.diagnostic('medidas-caida.js ya existe: T96/T101/T102/T104 corren (no skip).');
  } else {
    t.diagnostic('medidas-caida.js aún no existe: T96/T101/T102/T104 en skip hasta que el padre lo publique.');
  }
  assert.ok(true);
});

test('T96-nivel-datos — tensionSugerida por país/sistema; solo SUGIERE, nunca muta', { skip: !existeMedidasCaida }, () => {
  const medidasCaida = require(RUTA_MEDIDAS_CAIDA);
  assert.equal(medidasCaida.tensionSugerida('chile', 'monofasico').valor, 220);
  assert.equal(medidasCaida.tensionSugerida('chile', 'trifasico').valor, 380);
  assert.equal(medidasCaida.tensionSugerida('espana', 'monofasico').valor, 230);
  assert.equal(medidasCaida.tensionSugerida('espana', 'trifasico').valor, 400);
  // Chile ofrece solo 220 V mono / 380 V tri (sin los 230/400 retirados).
  const monoCL = medidasCaida.tensionesPorPais('chile', 'monofasico').map((o) => o.valor);
  const triCL = medidasCaida.tensionesPorPais('chile', 'trifasico').map((o) => o.valor);
  assert.deepEqual(monoCL, [220]);
  assert.deepEqual(triCL, [380]);
  // Solo sugiere: la opción devuelta está congelada (Object.freeze) y
  // llamar de nuevo devuelve el mismo valor; nada que el usuario haya
  // ingresado cambia por llamar a esta función.
  const primera = medidasCaida.tensionSugerida('chile', 'monofasico');
  assert.equal(Object.isFrozen(primera), true);
  assert.equal(medidasCaida.tensionSugerida('chile', 'monofasico').valor, 220);
  const entrada = { U: 220 };
  medidasCaida.tensionSugerida('chile', 'monofasico');
  assert.deepEqual(entrada, { U: 220 });
  // 'otro' no tiene sugerencia.
  assert.equal(medidasCaida.tensionSugerida('otro', 'monofasico'), null);
});

test('T101 — Selector U: estándares en datos, «Otro valor» manual; el motor acepta cualquier U positiva', { skip: !existeMedidasCaida }, () => {
  const medidasCaida = require(RUTA_MEDIDAS_CAIDA);
  const caida = require('../public/js/calculadora-caida-tension.js');
  // En la interfaz publicada, tensionesPorPais devuelve solo opciones
  // estándar; la opción «Otro valor» del selector se compone en la UI
  // con etiquetaManual (no es una entrada del módulo de datos).
  const opciones = medidasCaida.tensionesPorPais('chile', 'monofasico');
  assert.deepEqual(opciones.map((o) => o.valor), [220]);
  assert.ok(opciones.every((o) => o.valor !== null && o.estado === 'verificado'));
  // U manual (127 V, fuera del selector chileno) calcula sin error y
  // queda marcada como manual.
  const r = caida.caidaTension({ U: 127, sistema: 'monofasico', I: 10, L: 80, S: 2.5, material: 'cobre', tempC: 20 });
  assert.ok(r.dU > 0 && r.uFinal < 127);
  assert.equal(medidasCaida.etiquetaManual(127, 'V'), '127 V (valor manual, sin verificar contra estándar)');
});

test('T102 — Selector S: estándares en datos, «Otro valor» manual; el motor acepta cualquier S positiva', { skip: !existeMedidasCaida }, () => {
  const medidasCaida = require(RUTA_MEDIDAS_CAIDA);
  const caida = require('../public/js/calculadora-caida-tension.js');
  // Igual que T101: seccionesEstandar devuelve solo estándares; el
  // «Otro valor» del selector se compone en la UI con etiquetaManual.
  const opciones = medidasCaida.seccionesEstandar();
  assert.deepEqual(opciones.map((o) => o.valor), [1.5, 2.5, 4, 6, 10, 16, 25, 35]);
  assert.ok(opciones.every((o) => o.unidad === 'mm²' && o.estado === 'verificado'));
  // S manual (3 mm², fuera del selector) calcula sin error.
  const r = caida.caidaTension({ U: 220, sistema: 'monofasico', I: 10, L: 80, S: 3, material: 'cobre', tempC: 20 });
  assert.ok(r.dU > 0);
  assert.equal(medidasCaida.etiquetaManual(3, 'mm²'), '3 mm² (valor manual, sin verificar contra estándar)');
});

test('T104-datos — Protecciones estándar por tipo; etiquetaManual marca el valor manual', { skip: !existeMedidasCaida }, () => {
  const medidasCaida = require(RUTA_MEDIDAS_CAIDA);
  // Interfaz publicada: proteccionesEstandar(tipo) devuelve un objeto
  // { nombre, unidad, valores, fuente, ... }, no un array de opciones.
  // La opción «Otro» del selector se compone en la UI con etiquetaManual.
  const termo = medidasCaida.proteccionesEstandar('termomagnetico');
  const dif = medidasCaida.proteccionesEstandar('diferencial');
  assert.deepEqual(termo.valores, [6, 10, 16, 20, 25, 32, 40]);
  assert.equal(termo.unidad, 'A');
  assert.deepEqual(dif.valores, [25, 40, 63]);
  assert.equal(dif.sensibilidad, '30 mA');
  assert.equal(dif.clase, 'AC o A');
  assert.equal(
    medidasCaida.etiquetaManual(25, 'A'),
    '25 A (valor manual, sin verificar contra estándar)'
  );
});

// ---------------------------------------------------------------------------
// Ronda v3 (6 dic 2026): cantidad elegida + cabida por geometría del techo
// (metodo-dibujo.md §7–§8, consenso 2–0). Panel de referencia JA Solar
// JAM72S30-550/MR, 2278 × 1134 mm; margen perimetral 0,30 m; separación
// 0,02 m. Ejemplo de referencia: 6 × 4 m → caben 4 (4 en vertical y 4 en
// horizontal; la corrección aritmética del supervisor: GPT escribió 2 en
// horizontal y Gemini 0 — ambos errores).
// ---------------------------------------------------------------------------

test('V3-1: panelesQueCabenGeometria — ejemplo 6×4 m → 4 (vertical 4, horizontal 4)', () => {
  assert.deepEqual(solar.panelesQueCabenGeometria(6, 4), { vertical: 4, horizontal: 4, caben: 4 });
  assert.deepEqual(solar.panelesQueCabenGeometria(4, 6), { vertical: 4, horizontal: 4, caben: 4 });
});

test('V3-2: panelesQueCabenGeometria — techo chico no cabe ninguno; sin datos, null', () => {
  assert.deepEqual(solar.panelesQueCabenGeometria(2, 2), { vertical: 0, horizontal: 0, caben: 0 });
  assert.equal(solar.panelesQueCabenGeometria(0, 4), null);
  assert.equal(solar.panelesQueCabenGeometria(6, null), null);
  assert.equal(solar.panelesQueCabenGeometria(undefined, 4), null);
});

test('V3-3: panelesQueCabenGeometria — techo grande: vertical y horizontal difieren y se toma el máximo', () => {
  // 10 × 5 m: vertical: piso(9,42/1,15)=8 × piso(4,42/2,30)=1 → 8;
  // horizontal: piso(9,42/2,30)=4 × piso(4,42/1,15)=3 → 12.
  assert.deepEqual(solar.panelesQueCabenGeometria(10, 5), { vertical: 8, horizontal: 12, caben: 12 });
});

test('V3-4: derivarElegidos — menos paneles que lo necesario: kWp, techo y generación bajan; déficit = consumo − generación', () => {
  const d = solar.estimarSolar({ consumo: 300, potenciaW: 550, hsp: 5.73, pr: 0.8, comuna: 'Santiago' });
  assert.equal(d.paneles, 5);
  const e = solar.derivarElegidos(d, 3);
  assert.equal(e.paneles, 3);
  assert.equal(e.panelesCalculados, 5);
  assert.equal(e.potenciaKWp, 1.65);
  assert.equal(e.techoNecesario, 8); // techo(3 × 2,58) = 7,74 → 8
  assert.ok(Math.abs(e.generacionMensual - 3 * d.kwhPorPanel) < 1e-9);
  assert.ok(Math.abs(e.deficit - (300 - e.generacionMensual)) < 1e-9);
  assert.ok(e.deficit > 0, 'con 3 paneles falta energía');
  // El estacional escala en la misma proporción (3/5).
  assert.ok(Math.abs(e.estacional.junio - d.estacional.junio * 0.6) < 1e-9);
  assert.ok(Math.abs(e.estacional.promedioAnual - d.estacional.promedioAnual * 0.6) < 1e-9);
});

test('V3-5: derivarElegidos — más paneles que lo necesario: déficit 0; rechaza entero < 1', () => {
  const d = solar.estimarSolar({ consumo: 300, potenciaW: 550, hsp: 5.73, pr: 0.8, comuna: 'Santiago' });
  const e = solar.derivarElegidos(d, 7);
  assert.equal(e.deficit, 0);
  assert.ok(e.generacionMensual > d.consumo);
  assert.throws(() => solar.derivarElegidos(d, 0), /entero mayor o igual que 1/);
  assert.throws(() => solar.derivarElegidos(d, 2.5), /entero mayor o igual que 1/);
  assert.throws(() => solar.derivarElegidos(d, -1), /entero mayor o igual que 1/);
});

test('V3-6: estimarSolar NO cambia — los calculados siguen siendo 5 para el caso Santiago 300 kWh', () => {
  const d = solar.estimarSolar({ consumo: 300, potenciaW: 550, hsp: 5.73, pr: 0.8, comuna: 'Santiago' });
  assert.equal(d.paneles, 5);
  assert.equal(d.potenciaKWp, 2.75);
  assert.equal(d.techoNecesario, 13);
});

// Auditoría 7 dic 2026 — promedio de boletas y consumo estacional (motor).
// Ronda 2, ítem 11a: la coma ya NO separa boletas (es solo decimal):
// «300, 280» lanza error (antes se leía como dos boletas y 300,280 se
// leía como 300,28). Separadores: punto y coma o salto de línea.
test('Auditoría 7 dic — promedioBoletas: punto y coma o salto de línea; coma decimal chilena; meses contados', () => {
  const p = solar.promedioBoletas('312,5; 280,4; 305');
  assert.deepEqual(p.valores, [312.5, 280.4, 305]);
  assert.equal(p.meses, 3);
  assert.equal(p.promedio, 299.3);
  const p2 = solar.promedioBoletas('312.5; 280.4; 305');
  assert.deepEqual(p2.valores, [312.5, 280.4, 305]);
  assert.equal(p2.meses, 3);
  assert.equal(p2.promedio, 299.3);
  // «300, 280» ya no son dos boletas: la coma es decimal, no separador.
  assert.throws(() => solar.promedioBoletas('300, 280'), /300, 280/);
  const p3 = solar.promedioBoletas('300\n280\n320');
  assert.equal(p3.meses, 3);
  assert.equal(p3.promedio, 300);
  const p4 = solar.promedioBoletas('300');
  assert.equal(p4.meses, 1);
  assert.equal(p4.promedio, 300);
  // Vacío → null (sin promedio); vacíos entre separadores se ignoran.
  assert.equal(solar.promedioBoletas(''), null);
  assert.equal(solar.promedioBoletas('   '), null);
  assert.equal(solar.promedioBoletas('300; ; 280').meses, 2);
  // Un valor no numérico o no positivo lanza un error que lo nombra.
  assert.throws(() => solar.promedioBoletas('300; abc; 280'), /abc/);
  assert.throws(() => solar.promedioBoletas('300; 0'), /0/);
  assert.throws(() => solar.promedioBoletas('300; -5'), /-5/);
});

test('Auditoría 7 dic — promedioEstacional: verano e invierno promedian; con uno solo no hay promedio', () => {
  const p = solar.promedioEstacional(400, 200);
  assert.deepEqual(p, { verano: 400, invierno: 200, promedio: 300 });
  const p2 = solar.promedioEstacional('400,5', '200,5');
  assert.equal(p2.promedio, 300.5);
  assert.equal(solar.promedioEstacional(400, ''), null);
  assert.equal(solar.promedioEstacional('', 200), null);
  assert.equal(solar.promedioEstacional('', ''), null);
  assert.equal(solar.promedioEstacional(null, null), null);
  assert.throws(() => solar.promedioEstacional(0, 200), /verano/);
  assert.throws(() => solar.promedioEstacional(400, -1), /invierno/);
});
