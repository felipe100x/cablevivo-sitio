// calculadora-solar-comparacion-margen.test.cjs — Regresión S8
// (auditoría 10 dic 2026): con el margen de seguridad DESACTIVADO la
// comparación «con margen» mostraba los valores sin margen (4 paneles y
// 75,6 kWh/mes, HSP efectiva 5,7) en vez de los valores con margen
// (5 paneles y 69,6 kWh/mes, HSP efectiva 5,3). Causa: el motor devuelve
// hspEfectiva y kwhPorPanelConMargen «aplicados» — con el margen
// desactivado valen lo mismo que sin margen — y la UI los reutilizaba
// para la comparación. La UI ahora calcula la comparación siempre con
// el margen aplicado (api.MARGEN_HSP + api.generacionPorPanel), en
// ambas ramas. El motor no se toca: S1–S10 lo fijan exacto.
//
// Valores de la casa: 300 kWh/mes, Santiago 5,73 HSP, panel 550 W,
// PR 0,80 → 69,6 kWh/mes por panel con margen; 75,6 sin margen.
// Se corre con: node --test tests/calculadora-solar-comparacion-margen.test.cjs
'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const solar = require('../public/js/calculadora-solar.js');

const RAIZ = path.join(__dirname, '..');
const leerSrc = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');

// Los cálculos se hacen sin redondear; el redondeo es solo al mostrar:
// la comparación es con tolerancia de medio décimo (0,05).
function aprox(actual, esperado, eps) {
  assert.ok(
    Math.abs(actual - esperado) <= (eps === undefined ? 0.05 : eps),
    'esperado ' + esperado + ' (±' + (eps === undefined ? 0.05 : eps) + '), obtenido ' + actual
  );
}

const SANTIAGO = { potenciaW: 550, hsp: 5.73, pr: 0.80, areaPanel: 2.58 };

// La comparación «con margen» tal como la calcula la UI tras la
// corrección: siempre con el margen aplicado, use o no el resultado
// principal ese supuesto.
function comparacionConMargen(consumo) {
  const hspConMargen = SANTIAGO.hsp * solar.MARGEN_HSP;
  const kwhConMargen = solar.generacionPorPanel(SANTIAGO.potenciaW, hspConMargen, SANTIAGO.pr);
  return {
    hspConMargen: hspConMargen,
    kwhConMargen: kwhConMargen,
    paneles: Math.ceil(consumo / kwhConMargen),
  };
}

function comparacionSinMargen(consumo) {
  const r = solar.estimarSolar(Object.assign({}, SANTIAGO, { consumo: consumo, margen: false }));
  return {
    kwhSinMargen: r.kwhPorPanelSinMargen,
    paneles: Math.ceil(consumo / r.kwhPorPanelSinMargen),
  };
}

test('S8-r1 — 300 kWh/mes, margen desactivado: principal 4, comparación con margen 5', () => {
  const r = solar.estimarSolar(Object.assign({}, SANTIAGO, { consumo: 300, margen: false }));
  assert.equal(r.paneles, 4);
  aprox(r.potenciaKWp, 2.20);
  const comp = comparacionConMargen(300);
  aprox(comp.hspConMargen, 5.27, 0.005);
  aprox(comp.kwhConMargen, 69.6);
  assert.equal(comp.paneles, 5);
  // La trampa que causó el bug: con el margen desactivado el motor
  // devuelve los campos «con margen» iguales a los sin margen. Si la
  // UI los reutilizara, la comparación diría 4 paneles y 75,6.
  aprox(r.kwhPorPanelConMargen, 75.6);
  aprox(r.hspEfectiva, 5.73);
});

test('S8-r2 — 300 kWh/mes, margen activado: principal 5, comparación sin margen 4', () => {
  const r = solar.estimarSolar(Object.assign({}, SANTIAGO, { consumo: 300, margen: true }));
  assert.equal(r.paneles, 5);
  aprox(r.potenciaKWp, 2.75);
  const comp = comparacionSinMargen(300);
  aprox(comp.kwhSinMargen, 75.6);
  assert.equal(comp.paneles, 4);
  // Con el margen activado la comparación con margen coincide con el
  // resultado principal (la rama que ya estaba bien en la auditoría).
  const compCon = comparacionConMargen(300);
  assert.equal(compCon.paneles, r.paneles);
  aprox(compCon.kwhConMargen, r.kwhPorPanel);
});

test('S8-r3 — 600 kWh/mes, margen desactivado: principal 8, comparación con margen 9', () => {
  const r = solar.estimarSolar(Object.assign({}, SANTIAGO, { consumo: 600, margen: false }));
  assert.equal(r.paneles, 8);
  aprox(r.potenciaKWp, 4.40);
  const comp = comparacionConMargen(600);
  aprox(comp.kwhConMargen, 69.6);
  assert.equal(comp.paneles, 9);
});

test('S8-r4 — 600 kWh/mes, margen activado: principal 9, comparación sin margen 8', () => {
  const r = solar.estimarSolar(Object.assign({}, SANTIAGO, { consumo: 600, margen: true }));
  assert.equal(r.paneles, 9);
  aprox(r.potenciaKWp, 4.95);
  const comp = comparacionSinMargen(600);
  aprox(comp.kwhSinMargen, 75.6);
  assert.equal(comp.paneles, 8);
});

test('S8-r5 — La UI calcula la comparación con el margen aplicado, no con los campos del motor', () => {
  const ui = leerSrc('public/js/calculadora-solar-ui.js');
  // La comparación usa la constante y la fórmula del motor.
  assert.ok(ui.includes('d.hsp * api.MARGEN_HSP'), 'falta hspConMargen = d.hsp * api.MARGEN_HSP');
  assert.ok(ui.includes('api.generacionPorPanel(d.potenciaW, hspConMargen, d.pr)'), 'falta kwhConMargen con generacionPorPanel');
  assert.ok(ui.includes('Math.ceil(d.consumo / kwhConMargen)'), 'falta conMargen con kwhConMargen');
  assert.ok(ui.includes('fmt1(kwhConMargen)'), 'la línea de generación por panel no usa kwhConMargen');
  assert.ok(ui.includes('fmt1(hspConMargen)'), 'la comparación no usa hspConMargen');
  // Y ya no lee los campos «aplicados» del motor en el resultado: con
  // el margen desactivado esos campos valen lo mismo que sin margen.
  assert.doesNotMatch(ui, /d\.kwhPorPanelConMargen/, 'la UI sigue leyendo d.kwhPorPanelConMargen');
  assert.doesNotMatch(ui, /fmt1\(d\.hspEfectiva\)/, 'la UI sigue leyendo d.hspEfectiva');
});
