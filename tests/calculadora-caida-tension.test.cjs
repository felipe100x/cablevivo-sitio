// calculadora-caida-tension-v7.test.js — Tests de la Calculadora 1 (CABLE VIVO), v7
// Se corre con: node --test calculadora-caida-tension-v7.test.js
// Cambios v7 (delta v6, 5 dic 2026): G3 (B7: derivado IEC 0,03396); G5 (C1:
// tabla del artículo); G7 (T1/T5 precisan que lo ausente es el 5.1.3 como
// fundamento, no el nombre RIC; T5 comprueba el preset precargado).
// Cambios v6 (deep research + delta v4, 5 dic 2026): B9 (advertencia 70 °C) y
// T5 (caso CIDES precargado es ramal: criterio NEC + criterio de diseño); T1
// reforzado (el criterio de ramal no usa el 5.1.3 como fundamento; el de
// alimentador cita 215.2(A)(2)). Sin cambios en ningún valor esperado: la convención ρ = 0,0172
// declarada en v6 mantiene todos los crudos de v5 (B8 3,5740%, B6 3,4%).
// Convención (R-B6): los cálculos usan valores SIN redondear; el redondeo es
// solo al mostrar. Cada test comprueba el valor crudo (tolerancia 1e-9) Y el
// valor mostrado (1 decimal). Sin test verde, la calculadora no se da por lista.
//
// C2 (arranque CIDES con la corriente real) queda como test SALTADO: V1
// CERRADO por decisión del usuario 5 dic 2026 07:16 (se olvida CIDES).
// C2s es su sustituto definitivo (I = 50 A supuesta y explícita).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const calc = require('../public/js/calculadora-caida-tension.js');

const TOL = 1e-9;
function cerca(a, b) { return Math.abs(a - b) <= TOL; }

// C1 — marcha CIDES, verificable contra la tabla del artículo.
// 220 V, monofásico, cobre, 80 m, 10 A, 2,5 mm², 20 °C.
test('C1 marcha CIDES: 11,0 V (5,0 %), llegan 209,0 V', () => {
  const r = calc.caidaTension({ U: 220, sistema: 'monofasico', I: 10, L: 80, S: 2.5, material: 'cobre', tempC: 20 });
  assert.ok(cerca(r.dU, 11.008), 'dU crudo ' + r.dU);
  assert.ok(cerca(r.pct, 5.003636363636364), 'pct crudo ' + r.pct);
  assert.ok(cerca(r.uFinal, 208.992), 'uFinal crudo ' + r.uFinal);
  assert.equal(calc.round1(r.dU), 11.0);
  assert.equal(calc.round1(r.pct), 5.0);
  assert.equal(calc.round1(r.uFinal), 209.0);
});

// C2s — arranque SINTÉTICO (I = 50 A supuesta, NO documentada).
// 2,5 mm²: 55,0 V (25,0 %), llegan 165,0 V. 6 mm²: 22,9 V (10,4 %), 197,1 V.
// Convención v6: ρ = 0,0172 declarada (redondeo de la IEC 0,017241); con ρ IEC
// sin redondear daría 55,2 V / 164,8 V y 23,0 V / 197,0 V (diferencia <0,3%).
test('C2s arranque sintético 50 A, 2,5 mm²: 55,0 V (25,0 %), llegan 165,0 V', () => {
  const r = calc.caidaTension({ U: 220, sistema: 'monofasico', I: 50, L: 80, S: 2.5, material: 'cobre', tempC: 20 });
  assert.ok(cerca(r.dU, 55.04), 'dU crudo ' + r.dU);
  assert.ok(cerca(r.uFinal, 164.96), 'uFinal crudo ' + r.uFinal);
  assert.equal(calc.round1(r.dU), 55.0);
  assert.equal(calc.round1(r.pct), 25.0);
  assert.equal(calc.round1(r.uFinal), 165.0);
});

test('C2s arranque sintético 50 A, 6 mm²: 22,9 V (10,4 %), llegan 197,1 V', () => {
  const r = calc.caidaTension({ U: 220, sistema: 'monofasico', I: 50, L: 80, S: 6, material: 'cobre', tempC: 20 });
  assert.ok(cerca(r.dU, 22.933333333333334), 'dU crudo ' + r.dU);
  assert.ok(cerca(r.uFinal, 197.06666666666666), 'uFinal crudo ' + r.uFinal);
  assert.equal(calc.round1(r.dU), 22.9);
  assert.equal(calc.round1(r.pct), 10.4);
  assert.equal(calc.round1(r.uFinal), 197.1);
});

// C2 — CERRADO (V1 cerrado por decisión del usuario 5 dic 2026 07:16:
// se olvida CIDES). La corriente real de arranque de la bomba no se
// documentará; C2 queda sustituido definitivamente por C2s (50 A supuesta,
// explícita). Queda saltado a propósito, no aprobado ni bloqueante.
test('C2 arranque CIDES con corriente real (CERRADO por decisión del usuario; sustituido por C2s)', { skip: 'V1 CERRADO 5 dic 2026 07:16: se olvida CIDES; la corriente real no se documentará. C2 sustituido definitivamente por C2s (50 A supuesta, explícita). Correo a CIDES CANCELADO.' }, () => {});

// B1 — cable corto, sin caída apreciable. 220 V, mono, cobre, 5 m, 10 A, 2,5 mm², 20 °C.
test('B1 cable corto: 0,69 V (0,31 %), llegan 219,3 V; cumple 3 %', () => {
  const r = calc.caidaTension({ U: 220, sistema: 'monofasico', I: 10, L: 5, S: 2.5, material: 'cobre', tempC: 20 });
  assert.ok(cerca(r.dU, 0.688), 'dU crudo ' + r.dU);
  assert.equal(calc.mostrar(r.dU), 0.69);
  assert.equal(calc.mostrarPct(r.pct), 0.31);
  assert.equal(calc.round1(r.uFinal), 219.3);
  assert.equal(calc.veredictoTramo(r.pct, 'ramal').cumple, true);
});

// B2 — cable largo, caída mayor que 5 %. 220 V, mono, cobre, 120 m, 16 A, 2,5 mm², 20 °C.
test('B2 cable largo: 26,4 V (12,0 %), llegan 193,6 V; no cumple 3 %', () => {
  const r = calc.caidaTension({ U: 220, sistema: 'monofasico', I: 16, L: 120, S: 2.5, material: 'cobre', tempC: 20 });
  assert.ok(cerca(r.dU, 26.4192), 'dU crudo ' + r.dU);
  assert.equal(calc.round1(r.dU), 26.4);
  assert.equal(calc.round1(r.pct), 12.0);
  assert.equal(calc.round1(r.uFinal), 193.6);
  assert.equal(calc.veredictoTramo(r.pct, 'ramal').cumple, false);
});

// B3 — trifásico. 380 V, cobre, 80 m, 10 A, 4 mm², cos φ 0,85, 20 °C.
test('B3 trifásico: 5,1 V (1,3 %), llegan 374,9 V; cumple 3 %', () => {
  const r = calc.caidaTension({ U: 380, sistema: 'trifasico', I: 10, L: 80, S: 4, material: 'cobre', tempC: 20, cosPhi: 0.85 });
  assert.ok(cerca(r.dU, 5.064516561331396), 'dU crudo ' + r.dU);
  assert.equal(calc.round1(r.dU), 5.1);
  assert.equal(calc.round1(r.pct), 1.3);
  assert.equal(calc.round1(r.uFinal), 374.9);
  assert.equal(calc.veredictoTramo(r.pct, 'alimentador').cumple, true);
});

// B4 — sección mínima por caída de tensión (≤3 %) con los datos de C1.
test('B4 sección mínima por caída (C1): 6 mm²; 4 mm² da 6,9 V (3,1 %) y no cumple', () => {
  const args = { U: 220, sistema: 'monofasico', I: 10, L: 80, material: 'cobre', tempC: 20 };
  assert.equal(calc.seccionMinima(args), 6);
  const r4 = calc.caidaTension({ U: 220, sistema: 'monofasico', I: 10, L: 80, S: 4, material: 'cobre', tempC: 20 });
  assert.equal(calc.round1(r4.dU), 6.9);
  assert.equal(calc.round1(r4.pct), 3.1);
  const r6 = calc.caidaTension({ U: 220, sistema: 'monofasico', I: 10, L: 80, S: 6, material: 'cobre', tempC: 20 });
  assert.equal(calc.round1(r6.dU), 4.6);
  assert.equal(calc.round1(r6.pct), 2.1);
});

// B5 — corriente desde potencia. P = 2200 W, U = 220 V, mono, cos φ 0,85.
test('B5 corriente desde potencia: 2200 W / (220 V · 0,85) = 11,8 A', () => {
  const I = calc.corrienteDesdePotencia(2200, 220, 'monofasico', 0.85);
  assert.ok(cerca(I, 11.76470588235294), 'I cruda ' + I);
  assert.equal(calc.round1(I), 11.8);
});

// B6 — 5 % total con dos tramos. CONVENCIÓN R-B6: se suma con valores SIN
// redondear. Con 2,5 mm² (11,008 V) + 3,0 V = 14,008 V → 6,4 % (no cumple).
// Con 6 mm² (4,5867 V) + 3,0 V = 7,5867 V → 3,4485 % → 3,4 % (cumple),
// NO 3,5 %: el 3,5 % saldría de sumar 4,6 V ya redondeados.
test('B6 total 2,5 mm² + 3,0 V: 14,0 V (6,4 %), no cumple 5 %', () => {
  const r = calc.caidaTension({ U: 220, sistema: 'monofasico', I: 10, L: 80, S: 2.5, material: 'cobre', tempC: 20 });
  const t = calc.veredictoTotal(r.dU, 3.0, 220, 220);
  assert.ok(cerca(t.dUTotal, 14.008), 'total crudo ' + t.dUTotal);
  assert.ok(cerca(t.pctTotal, 6.367272727272728), 'pct crudo ' + t.pctTotal);
  assert.equal(calc.round1(t.dUTotal), 14.0);
  assert.equal(calc.round1(t.pctTotal), 6.4);
  assert.equal(t.cumple, false);
  assert.ok(t.criterio.includes('camino evaluado'), 'el 5 % total es el criterio del camino evaluado, no una obligación del RIC sobre el ramal');
});

test('B6 total 6 mm² + 3,0 V: 7,6 V (3,4 %), cumple 5 % — convención sin redondear', () => {
  const r = calc.caidaTension({ U: 220, sistema: 'monofasico', I: 10, L: 80, S: 6, material: 'cobre', tempC: 20 });
  const t = calc.veredictoTotal(r.dU, 3.0, 220, 220);
  assert.ok(cerca(t.dUTotal, 7.586666666666667), 'total crudo ' + t.dUTotal);
  assert.ok(cerca(t.pctTotal, 3.4484848484848484), 'pct crudo ' + t.pctTotal);
  assert.equal(calc.round1(t.pctTotal), 3.4); // 3,4 %, NO 3,5 %
  assert.equal(t.cumple, true);
  assert.ok(t.criterio.includes('camino evaluado'), 'el 5 % total es el criterio del camino evaluado, no una obligación del RIC sobre el ramal');
});

// B7 — aluminio a 70 °C, HABILITADO en v3 con ρ = 0,0340, derivado IEC 0,03396 (V5 cerrado).
// 220 V, mono, aluminio, 80 m, 10 A, 2,5 mm², 70 °C: 21,8 V (9,9 %), 198,2 V.
test('B7 aluminio 70 °C: ρ 0,0340; 21,8 V (9,9 %), llegan 198,2 V', () => {
  assert.equal(calc.rho('aluminio', 70), 0.0340);
  assert.equal(calc.rho('cobre', 70), 0.0206);
  const r = calc.caidaTension({ U: 220, sistema: 'monofasico', I: 10, L: 80, S: 2.5, material: 'aluminio', tempC: 70 });
  assert.ok(cerca(r.dU, 21.76), 'dU crudo ' + r.dU);
  assert.equal(calc.round1(r.dU), 21.8);
  assert.equal(calc.round1(r.pct), 9.9);
  assert.equal(calc.round1(r.uFinal), 198.2);
});

// B8 — ninguna sección del selector cumple el 3 %.
// 220 V, mono, cobre, 200 m, 40 A, 20 °C: ni 35 mm² cumple (7,9 V, 3,6 %).
test('B8 sin sección en el selector: 200 m, 40 A; 35 mm² da 7,9 V (3,6 %)', () => {
  const args = { U: 220, sistema: 'monofasico', I: 40, L: 200, material: 'cobre', tempC: 20 };
  assert.equal(calc.seccionMinima(args), null);
  const r35 = calc.caidaTension({ U: 220, sistema: 'monofasico', I: 40, L: 200, S: 35, material: 'cobre', tempC: 20 });
  assert.ok(cerca(r35.dU, 7.862857142857143), 'dU crudo ' + r35.dU);
  assert.equal(calc.round1(r35.dU), 7.9);
  assert.equal(calc.round1(r35.pct), 3.6);
});

// T1 — el veredicto del 3 % depende del tramo declarado. C1 (delta v4): la
// descripción ya no dice «210.19(A) para ramal» sino «210.19, Nota Informativa
// sin número antes de 210.19(A)». Reencuadre v6: el criterio de ramal es NEC +
// criterio de diseño y NO usa el 5.1.3 como fundamento (punto 4.1 lo excluye);
// el texto del criterio menciona el RIC N° 03 solo para excluirlo. G7 (v7):
// lo que se comprueba es la ausencia de «5.1.3», no la ausencia del nombre
// RIC. El de alimentador/subalimentador cita RIC N° 03 5.1.3 y NEC 215.2(A)(2).
test('T1 tramo ramal cita NEC 210.19, Nota Informativa sin número antes de 210.19(A); alimentador cita RIC N° 03 5.1.3 y 215.2(A)(2)', () => {
  const vRamal = calc.veredictoTramo(2.1, 'ramal');
  assert.ok(vRamal.criterio.includes('210.19'));
  assert.ok(vRamal.criterio.includes('sin número'));
  assert.ok(!vRamal.criterio.includes('N.º 4'), 'la cita errónea N.º 4 no debe aparecer');
  assert.ok(!vRamal.criterio.includes('5.1.3'), 'el criterio de ramal no usa el 3% del RIC N° 03 (punto 4.1)');
  assert.ok(vRamal.criterio.includes('no se aplica a un ramal'), 'el criterio de ramal dice que el RIC N° 03 no se le aplica');
  assert.ok(vRamal.criterio.includes('RIC N° 03'), 'el criterio menciona el RIC N° 03 solo para excluirlo (punto 4.1)');
  assert.ok(vRamal.criterio.includes('criterio de diseño'));
  const vAlim = calc.veredictoTramo(2.1, 'alimentador');
  assert.ok(vAlim.criterio.includes('RIC N° 03'));
  assert.ok(vAlim.criterio.includes('5.1.3'));
  assert.ok(vAlim.criterio.includes('215.2(A)(2)'));
  const vSub = calc.veredictoTramo(2.1, 'subalimentador');
  assert.ok(vSub.criterio.includes('RIC N° 03'));
  assert.ok(vSub.criterio.includes('215.2(A)(2)'));
});

// T2 — sin tramo declarado, no hay veredicto del 3 %.
test('T2 sin tramo declarado no hay veredicto del 3 %', () => {
  assert.equal(calc.veredictoTramo(2.1, null), null);
  assert.equal(calc.veredictoTramo(2.1, undefined), null);
});

// T3 — sin la caída del otro tramo, no hay veredicto del 5 % total.
test('T3 sin otro tramo no hay veredicto del 5 % total', () => {
  const t = calc.veredictoTotal(11.008, null, 220, 220);
  assert.equal(t.cumple, null);
  assert.ok(t.razon.includes('Falta la caída del otro tramo'));
});

// T4 — tramos con tensiones nominales distintas: sin veredicto total.
test('T4 tramos con tensión distinta (220 V y 380 V) no se suman', () => {
  const t = calc.veredictoTotal(11.008, 3.0, 220, 380);
  assert.equal(t.cumple, null);
  assert.ok(t.razon.includes('tensiones nominales distintas'));
});

// B9 — advertencia 70 °C (nuevo en v6, deep research corrección 5). Todos los
// valores de ejemplo son a 20 °C; a 70 °C la caída sube ~20% (ρ 0,0206 / 0,0172
// = 1,198). 220 V, mono, cobre, 80 m, 2,5 mm², 70 °C: 10 A → 13,2 V (6,0 %),
// llegan 206,8 V; 50 A → 65,9 V (30,0 %), llegan 154,1 V. Con ρ IEC sin
// redondear (0,02063) el arranque daría 66,0 V; con la convención declarada
// (0,0206) da 65,9 V.
test('B9 70 °C: 10 A da 13,2 V (6,0 %), llegan 206,8 V; 50 A da 65,9 V (30,0 %), llegan 154,1 V', () => {
  assert.equal(calc.rho('cobre', 70), 0.0206);
  const r10 = calc.caidaTension({ U: 220, sistema: 'monofasico', I: 10, L: 80, S: 2.5, material: 'cobre', tempC: 70 });
  assert.ok(cerca(r10.dU, 13.184000000000001), 'dU crudo ' + r10.dU);
  assert.ok(cerca(r10.pct, 5.992727272727273), 'pct crudo ' + r10.pct);
  assert.ok(cerca(r10.uFinal, 206.816), 'uFinal crudo ' + r10.uFinal);
  assert.equal(calc.round1(r10.dU), 13.2);
  assert.equal(calc.round1(r10.pct), 6.0);
  assert.equal(calc.round1(r10.uFinal), 206.8);
  const r50 = calc.caidaTension({ U: 220, sistema: 'monofasico', I: 50, L: 80, S: 2.5, material: 'cobre', tempC: 70 });
  assert.ok(cerca(r50.dU, 65.92), 'dU crudo ' + r50.dU);
  assert.ok(cerca(r50.pct, 29.963636363636365), 'pct crudo ' + r50.pct);
  assert.ok(cerca(r50.uFinal, 154.07999999999998), 'uFinal crudo ' + r50.uFinal);
  assert.equal(calc.round1(r50.dU), 65.9);
  assert.equal(calc.round1(r50.pct), 30.0);
  assert.equal(calc.round1(r50.uFinal), 154.1);
});

// T5 — caso CIDES precargado (nuevo en v6, reencuadre RIC; G7 en v7: el test
// comprueba la configuración precargada, no solo el veredicto con 'ramal'
// escrito a mano). El cable de 80 m hasta la bomba es un CIRCUITO (ramal):
// el 3 % que se le aplica es recomendación NEC + criterio de diseño, no el
// 3 % del RIC N° 03 (su punto 4.1 excluye los conductores de circuito; el
// circuito se rige por el RIC N° 10). Con los datos del caso (5,0 % en
// marcha, 2,5 mm²) el veredicto de ramal no cumple el 3 % y su criterio no
// usa el 5.1.3 como fundamento (menciona el RIC solo para excluirlo).
test('T5 caso CIDES precargado es ramal: preset selecciona ramal; criterio NEC + diseño, sin 5.1.3 como fundamento', () => {
  const preset = calc.CASO_PRECARGADO_CIDES;
  assert.equal(preset.tramo, 'ramal', 'la configuración precargada selecciona ramal');
  assert.equal(preset.U, 220);
  assert.equal(preset.L, 80);
  assert.equal(preset.S, 2.5);
  const v = calc.veredictoTramo(5.0, preset.tramo);
  assert.equal(v.cumple, false);
  assert.ok(v.criterio.includes('210.19'));
  assert.ok(!v.criterio.includes('5.1.3'), 'el caso CIDES es ramal: el 3% del RIC N° 03 no se le aplica');
  assert.ok(v.criterio.includes('RIC N° 03'), 'el criterio menciona el RIC solo para excluirlo (punto 4.1)');
  assert.ok(v.criterio.includes('no se aplica a un ramal'));
  const vSub = calc.veredictoTramo(5.0, 'subalimentador');
  assert.ok(vSub.criterio.includes('RIC N° 03'));
});

// V1v — validación de entradas (N-P3, nuevo en v4). Un sistema distinto de
// 'monofasico'/'trifasico' ya no cae en monofásico en silencio: lanza error.
test('V1v sistema desconocido lanza error (no cae en monofásico en silencio)', () => {
  assert.throws(() => calc.caidaTension({ U: 220, sistema: 'bifasico', I: 10, L: 80, S: 2.5, material: 'cobre', tempC: 20 }), /Sistema desconocido/);
  assert.throws(() => calc.corrienteDesdePotencia(2200, 220, 'bifasico', 0.85), /Sistema desconocido/);
});

// V2v — valores no positivos se rechazan (N-P3, nuevo en v4).
test('V2v entradas no positivas se rechazan (L, I, S, U, P)', () => {
  const base = { U: 220, sistema: 'monofasico', I: 10, L: 80, S: 2.5, material: 'cobre', tempC: 20 };
  assert.throws(() => calc.caidaTension({ ...base, L: -80 }), /mayor que 0/);
  assert.throws(() => calc.caidaTension({ ...base, L: 0 }), /mayor que 0/);
  assert.throws(() => calc.caidaTension({ ...base, I: -10 }), /mayor que 0/);
  assert.throws(() => calc.caidaTension({ ...base, S: 0 }), /mayor que 0/);
  assert.throws(() => calc.caidaTension({ ...base, U: 0 }), /mayor que 0/);
  assert.throws(() => calc.corrienteDesdePotencia(0, 220, 'monofasico', 0.85), /mayor que 0/);
  assert.throws(() => calc.corrienteDesdePotencia(-2200, 220, 'monofasico', 0.85), /mayor que 0/);
});

// V3v — cos φ fuera de (0, 1] se rechaza (N-P3, nuevo en v4).
test('V3v cos φ fuera de (0, 1] se rechaza', () => {
  const base = { U: 380, sistema: 'trifasico', I: 10, L: 80, S: 4, material: 'cobre', tempC: 20 };
  assert.throws(() => calc.caidaTension({ ...base, cosPhi: 0 }), /cos φ/);
  assert.throws(() => calc.caidaTension({ ...base, cosPhi: 1.2 }), /cos φ/);
  assert.throws(() => calc.corrienteDesdePotencia(2200, 220, 'monofasico', 0), /cos φ/);
});

// V4v — entradas válidas en el límite siguen funcionando (sin regresión).
test('V4v entradas válidas en el límite no se rechazan', () => {
  const r = calc.caidaTension({ U: 220, sistema: 'monofasico', I: 10, L: 80, S: 2.5, material: 'cobre', tempC: 20 });
  assert.ok(cerca(r.dU, 11.008), 'dU crudo ' + r.dU);
  assert.ok(cerca(calc.corrienteDesdePotencia(2200, 220, 'trifasico', 1), 2200 / (Math.sqrt(3) * 220 * 1)), 'I trifásica con cos φ = 1');
});

// ===== v8 — rediseño web: límites editables, resistividad editable,
// temperatura arbitraria y sección personalizada. Los valores por defecto
// son los de v7 (3 % tramo, 5 % total, ρ de tabla); ningún test v7 cambia.

// W1 — límite del tramo editable: 4,0 % no cumple el 3 % por defecto,
// pero cumple si el usuario sube el límite a 5 %. El criterio declara el
// límite que se usó (condición 2, 5 dic 2026: «3 % en el tramo (ramal)»
// en lenguaje llano primero, en vez del paréntesis «(ramal, 3 %)»).
test('W1 límite del tramo editable: 4,0 % no cumple con 3 % y cumple con 5 %', () => {
  assert.equal(calc.veredictoTramo(4.0, 'ramal').cumple, false);
  assert.equal(calc.veredictoTramo(4.0, 'ramal').limite, 3);
  assert.ok(calc.veredictoTramo(4.0, 'ramal').criterio.includes('3 % en el tramo (ramal)'));
  const v5 = calc.veredictoTramo(4.0, 'ramal', 5);
  assert.equal(v5.cumple, true);
  assert.equal(v5.limite, 5);
  assert.ok(v5.criterio.includes('5 % en el tramo (ramal)'));
  assert.ok(v5.criterio.includes('210.19'));
  assert.ok(!v5.criterio.includes('5.1.3'), 'el criterio de ramal sigue sin usar el 5.1.3 como fundamento');
});

// W2 — límite total editable: 14,008 V (6,4 %) no cumple el 5 % por
// defecto, pero cumple si el usuario sube el límite total a 7 %.
test('W2 límite total editable: 6,4 % no cumple con 5 % y cumple con 7 %', () => {
  const t5 = calc.veredictoTotal(11.008, 3.0, 220, 220);
  assert.equal(t5.cumple, false);
  assert.equal(t5.limite, 5);
  const t7 = calc.veredictoTotal(11.008, 3.0, 220, 220, 7);
  assert.equal(t7.cumple, true);
  assert.equal(t7.limite, 7);
  assert.ok(t7.criterio.includes('Criterio del 7 % total del camino evaluado'));
});

// W3 — sección mínima con límite editable: con los datos de C1, el límite
// del 5 % se cumple con 4 mm² (3,1 %); con el 3 % por defecto sigue en 6 mm².
test('W3 sección mínima con límite 5 %: 4 mm²; con 3 % sigue 6 mm²', () => {
  const args = { U: 220, sistema: 'monofasico', I: 10, L: 80, material: 'cobre', tempC: 20 };
  assert.equal(calc.seccionMinima(args, 5), 4);
  assert.equal(calc.seccionMinima(args), 6);
});

// W4 — límites no válidos se rechazan (0, negativo, mayor que 100).
test('W4 límites no válidos se rechazan', () => {
  assert.throws(() => calc.veredictoTramo(2.1, 'ramal', 0), /Límite no válido/);
  assert.throws(() => calc.veredictoTramo(2.1, 'ramal', -3), /Límite no válido/);
  assert.throws(() => calc.veredictoTotal(11.008, 3.0, 220, 220, 101), /Límite no válido/);
  assert.throws(() => calc.seccionMinima({ U: 220, sistema: 'monofasico', I: 10, L: 80, material: 'cobre', tempC: 20 }, 0), /Límite no válido/);
});

// W5 — temperatura arbitraria 0–100 °C: cobre a 40 °C interpola con la
// derivación IEC (ρ ≈ 0,01860). 20 °C y 70 °C siguen dando EXACTAMENTE los
// valores de la tabla v7 (0,0172 y 0,0206).
test('W5 temperatura arbitraria: cobre 40 °C ρ ≈ 0,01860; 20/70 °C exactos de tabla', () => {
  assert.equal(calc.rhoTemperatura('cobre', 20), 0.0172);
  assert.equal(calc.rhoTemperatura('cobre', 70), 0.0206);
  assert.equal(calc.rhoTemperatura('aluminio', 20), 0.0282);
  assert.equal(calc.rhoTemperatura('aluminio', 70), 0.0340);
  assert.ok(cerca(calc.rhoTemperatura('cobre', 40), 0.0185961426), 'ρ cobre 40 °C ' + calc.rhoTemperatura('cobre', 40));
  const r = calc.caidaTension({ U: 220, sistema: 'monofasico', I: 10, L: 80, S: 2.5, material: 'cobre', tempC: 40 });
  assert.ok(cerca(r.dU, 11.901531264), 'dU crudo ' + r.dU);
  assert.equal(calc.round1(r.dU), 11.9);
  assert.equal(calc.round1(r.pct), 5.4);
  assert.equal(calc.round1(r.uFinal), 208.1);
});

// W6 — temperatura fuera de 0–100 °C se rechaza.
test('W6 temperatura fuera de 0–100 °C se rechaza', () => {
  const base = { U: 220, sistema: 'monofasico', I: 10, L: 80, S: 2.5, material: 'cobre' };
  assert.throws(() => calc.caidaTension({ ...base, tempC: -10 }), /Temperatura no soportada/);
  assert.throws(() => calc.caidaTension({ ...base, tempC: 150 }), /Temperatura no soportada/);
  assert.throws(() => calc.rhoTemperatura('cobre', 101), /Temperatura no soportada/);
});

// W7 — resistividad editable: ρ = 0,02 anula la tabla (2·80·10·0,02/2,5 =
// 12,8 V). Un valor no positivo se rechaza. Sin ρ, se usa la tabla (C1).
test('W7 resistividad editable: ρ 0,02 da 12,8 V; ρ no positiva se rechaza', () => {
  const base = { U: 220, sistema: 'monofasico', I: 10, L: 80, S: 2.5, material: 'cobre', tempC: 20 };
  const r = calc.caidaTension({ ...base, rho: 0.02 });
  assert.ok(cerca(r.dU, 12.8), 'dU crudo ' + r.dU);
  assert.equal(calc.round1(r.dU), 12.8);
  assert.equal(calc.round1(r.pct), 5.8);
  assert.equal(calc.round1(r.uFinal), 207.2);
  assert.throws(() => calc.caidaTension({ ...base, rho: 0 }), /Resistividad no válida/);
  assert.throws(() => calc.caidaTension({ ...base, rho: -0.01 }), /Resistividad no válida/);
  const sinRho = calc.caidaTension(base);
  assert.ok(cerca(sinRho.dU, 11.008), 'sin ρ se usa la tabla (C1)');
});

// W8 — sección personalizada: S = 3 mm² (fuera del selector) calcula igual:
// 2·80·10·0,0172/3 = 9,17 V (4,2 %), llegan 210,8 V.
test('W8 sección personalizada 3 mm²: 9,2 V (4,2 %), llegan 210,8 V', () => {
  const r = calc.caidaTension({ U: 220, sistema: 'monofasico', I: 10, L: 80, S: 3, material: 'cobre', tempC: 20 });
  assert.ok(cerca(r.dU, 9.173333333333334), 'dU crudo ' + r.dU);
  assert.equal(calc.round1(r.dU), 9.2);
  assert.equal(calc.round1(r.pct), 4.2);
  assert.equal(calc.round1(r.uFinal), 210.8);
});

// Auditoría 7 dic 2026 — marcha vs. arranque, ampacidad y frase normativa.
// C2s (arranque CIDES, I = 50 A supuesta y explícita): 55,0 V (25,0 %),
// llegan 165,0 V. La marcha es C1: 11,008 V (5,0 %), llegan 209,0 V.
test('Auditoría 7 dic — compararMarchaArranque: marcha 10 A → 209 V; arranque 50 A → 165 V; sin arranque, solo marcha', () => {
  const base = { U: 220, sistema: 'monofasico', I: 10, L: 80, S: 2.5, material: 'cobre', tempC: 20 };
  const ambos = calc.compararMarchaArranque({ ...base, Iarranque: 50 });
  assert.ok(cerca(ambos.marcha.dU, 11.008), 'marcha dU ' + ambos.marcha.dU);
  assert.ok(cerca(ambos.marcha.uFinal, 208.992), 'marcha uFinal ' + ambos.marcha.uFinal);
  assert.equal(ambos.arranque.I, 50);
  assert.ok(cerca(ambos.arranque.dU, 55.04), 'arranque dU ' + ambos.arranque.dU);
  assert.equal(calc.round1(ambos.arranque.dU), 55.0);
  assert.equal(calc.round1(ambos.arranque.pct), 25.0);
  assert.equal(calc.round1(ambos.arranque.uFinal), 165.0);
  const soloMarcha = calc.compararMarchaArranque({ ...base, Iarranque: '' });
  assert.equal(soloMarcha.arranque, null);
  assert.ok(cerca(soloMarcha.marcha.dU, 11.008));
  const sinCampo = calc.compararMarchaArranque(base);
  assert.equal(sinCampo.arranque, null);
  assert.throws(() => calc.compararMarchaArranque({ ...base, Iarranque: 0 }), /Corriente de arranque no válida/);
  assert.throws(() => calc.compararMarchaArranque({ ...base, Iarranque: -5 }), /Corriente de arranque no válida/);
});

// Auditoría 7 dic 2026, ítem 5 — ampacidad: tabla RIC N° 04, Tabla 4.4,
// cobre aislado, 70 °C, método B1, ambiente 30 °C (valores en A).
test('Auditoría 7 dic — alertaAmpacidad: tabla RIC N° 04 B1; supera solo sobre la admisible; sin dato no hay alerta', () => {
  // Tabla completa verificada (1,5→16 · 2,5→21 · 4→28 · 6→36 · 10→50 ·
  // 16→68 · 25→89 · 35→110).
  assert.deepEqual(calc.AMPACIDAD_RIC04_B1_COBRE, { 1.5: 16, 2.5: 21, 4: 28, 6: 36, 10: 50, 16: 68, 25: 89, 35: 110 });
  assert.equal(calc.AMPACIDAD_FUENTE, 'RIC N° 04, Tabla 4.4 (cobre aislado, 70 °C, método B1, 30 °C)');
  // Caso por defecto: 10 A en 2,5 mm² de cobre (admisible 21 A) no supera.
  const ok = calc.alertaAmpacidad({ I: 10, S: 2.5, material: 'cobre' });
  assert.equal(ok.admisible, 21);
  assert.equal(ok.supera, false);
  assert.equal(ok.fuente, calc.AMPACIDAD_FUENTE);
  // 30 A en 2,5 mm² supera la admisible de referencia (21 A).
  const supera = calc.alertaAmpacidad({ I: 30, S: 2.5, material: 'cobre' });
  assert.equal(supera.admisible, 21);
  assert.equal(supera.supera, true);
  // En el límite exacto (21 A) no supera: la admisible es el máximo.
  assert.equal(calc.alertaAmpacidad({ I: 21, S: 2.5, material: 'cobre' }).supera, false);
  // Aluminio: sin tabla verificada → null (sin alerta, nunca inventada).
  assert.equal(calc.alertaAmpacidad({ I: 30, S: 2.5, material: 'aluminio' }), null);
  // Sección fuera del selector (sin fila exacta) → null, no se interpola.
  assert.equal(calc.alertaAmpacidad({ I: 30, S: 3, material: 'cobre' }), null);
  // Corriente no válida → null.
  assert.equal(calc.alertaAmpacidad({ I: 0, S: 2.5, material: 'cobre' }), null);
  assert.equal(calc.alertaAmpacidad({ I: NaN, S: 2.5, material: 'cobre' }), null);
});

// Auditoría 7 dic 2026, ítem 7 — frase normativa armonizada: NEC 2023
// 210.19 verificado en el texto primario (NFPA LiNK, 5 dic 2026) y RIC
// N° 03 §4.1 excluye los conductores de circuito. El estado del perfil
// Chile sigue «pendiente» (§5.1.3 no está verificado en texto primario).
test('Auditoría 7 dic — perfil Chile: notaEstado con la verificación en texto primario; sin «fuentes secundarias»', () => {
  const chile = calc.perfilNorma('chile');
  assert.equal(chile.estado, 'pendiente');
  assert.equal(chile.notaEstado, 'NEC 2023, 210.19 verificado en el texto primario (NFPA LiNK, 5 dic 2026). El RIC N° 03 §4.1 excluye los conductores de circuito.');
  assert.equal(chile.fechaVerificacion, '2026-12-05');
  assert.ok(!chile.notaEstado.includes('fuentes secundarias'));
});
