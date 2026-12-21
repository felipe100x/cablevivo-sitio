/* Calculadora sección de cable (21 dic 2026): tabla RIC N°04 4.4/4.6/4.7
   y mínimos 5.4 verificados en el pliego SEC el 21 dic 2026. */
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const { SECCIONES, fn, ft, evaluar } = require('../public/js/seccion-cable.js');
const raiz = path.join(__dirname, '..');

test('tabla 4.4 70 °C A1/B1/E exacta', () => {
  assert.deepStrictEqual(SECCIONES, [
    { s: 1.5, a1: 14, b1: 16, e: 19 },
    { s: 2.5, a1: 18, b1: 21, e: 24 },
    { s: 4, a1: 24, b1: 28, e: 31 },
    { s: 6, a1: 31, b1: 36, e: 43 },
    { s: 10, a1: 42, b1: 50, e: 60 },
    { s: 16, a1: 56, b1: 68, e: 80 },
    { s: 25, a1: 73, b1: 89, e: 101 },
  ]);
});

test('factores 4.6 y 4.7', () => {
  assert.strictEqual(fn(3), 1); assert.strictEqual(fn(6), 0.8);
  assert.strictEqual(fn(24), 0.7); assert.strictEqual(fn(42), 0.6); assert.strictEqual(fn(50), 0.5);
  assert.strictEqual(ft(30), 1); assert.strictEqual(ft(35), 0.94);
  assert.strictEqual(ft(40), 0.87); assert.strictEqual(ft(45), 0.79);
});

test('enchufes 16 A embutido 20 m → 2,5 mm²', () => {
  const r = evaluar({ corriente: 16, largo: 20, tipo: 'enchufes', metodo: 'a1', conductores: 3, temperatura: 30, caidaMax: 3 });
  assert.strictEqual(r.elegida.seccion, 2.5);
  assert.strictEqual(r.elegida.ic, 18);
});

test('mínimo manda: iluminación 5 A → 1,5; alimentador 10 A → 4', () => {
  assert.strictEqual(evaluar({ corriente: 5, largo: 10, tipo: 'iluminacion', metodo: 'a1', conductores: 3, temperatura: 30, caidaMax: 3 }).elegida.seccion, 1.5);
  assert.strictEqual(evaluar({ corriente: 10, largo: 10, tipo: 'alimentador', metodo: 'a1', conductores: 3, temperatura: 30, caidaMax: 3 }).elegida.seccion, 4);
});

test('largo manda: 10 A a 100 m enchufes → 6 mm² por caída', () => {
  const r = evaluar({ corriente: 10, largo: 100, tipo: 'enchufes', metodo: 'a1', conductores: 3, temperatura: 30, caidaMax: 3 });
  assert.strictEqual(r.elegida.seccion, 6);
  assert.strictEqual(r.manda, 'caida');
});

test('corrección: 16 A con 6 conductores a 40 °C → sube a 4 mm²', () => {
  const r = evaluar({ corriente: 16, largo: 10, tipo: 'enchufes', metodo: 'a1', conductores: 6, temperatura: 40, caidaMax: 3 });
  assert.strictEqual(r.elegida.seccion, 4);
  assert.ok(Math.abs(r.factor - 0.8 * 0.87) < 1e-9);
});

test('página, hub, buscador y ruta enlazan la calculadora', () => {
  const pagina = fs.readFileSync(path.join(raiz, 'src/pages/calculadoras/seccion-de-cable/index.astro'), 'utf8');
  assert.match(pagina, /RIC N°04/);
  assert.match(pagina, /33\.877/);
  for (const f of ['src/pages/calculadoras/index.astro', 'src/components/Buscador.astro', 'src/components/RutaGuiadaCalculadoras.astro', 'src/pages/calculadoras/caida-de-tension/index.astro']) {
    assert.match(fs.readFileSync(path.join(raiz, f), 'utf8'), /seccion-de-cable/, f);
  }
  assert.match(fs.readFileSync(path.join(raiz, 'src/pages/index.astro'), 'utf8'), /tres calculadoras/);
});
