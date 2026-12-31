// Corriente de motores, textos prudentes y traspaso solar (30 dic 2026).
// Los números y textos los valida Felipe antes de publicar.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const leer = (r) => fs.readFileSync(path.join(__dirname, '..', r), 'utf8');
const CF = require('../public/js/calc-facil.js');
const Cable = require('../public/js/seccion-cable.js');
const Motor = require('../public/js/calculadora-caida-tension.js');

test('MT1: la corriente de un motor es la misma que da el cálculo completo', () => {
  for (const equipo of ['bomba', 'aire', 'lavadora']) for (const watts of [1100, 1870, 2200, 2420, 4400]) {
    const r = CF.cable({ equipo, watts, metros: 30, cable: 2.5 }, Cable);
    assert.ok(Math.abs(r.corriente - Motor.corrienteDesdePotencia(watts, 220, 'monofasico', 0.85)) < 1e-9);
    if (r.conviene) assert.ok(r.conviene.ic >= watts / 187);
    if (r.actual.ic < watts / 187) assert.equal(r.nivel, 'peligro');
  }
  assert.equal(CF.cable({ equipo: 'termo', watts: 2200, metros: 30, cable: 2.5 }, Cable).corriente, 10);
});
test('MT2: ir al cálculo completo y volver por el enlace conserva la corriente del motor', () => {
  for (const watts of [1100, 2200, 2420, 3300]) {
    const I = CF.cable({ equipo: 'bomba', watts, metros: 50, cable: 4 }, Cable).corriente;
    const d = CF.deEnlace(`?I=${I.toFixed(1)}&L=50&S=4`);
    assert.ok(d, String(watts));
    assert.ok(Math.abs(CF.cable(d, Cable).corriente - I) < 0.06);
  }
});
test('MT3: la vista simple no ordena cambiar cables ni da por sana la instalación', () => {
  const js = leer('public/js/calc-facil.js') + leer('dist/calculadoras/caida-de-tension/index.html');
  assert.doesNotMatch(js, /Cámbialo por|No lo uses así|No necesitas cambiar|y no se calienta/);
  assert.match(js, /un instalador debe confirmar/); assert.match(js, /no revisa el estado del cable/);
});
test('MT4: un enlace que la vista simple no puede mostrar lo dice', () => {
  assert.match(leer('dist/calculadoras/caida-de-tension/index.html'), /data-cf-enlace[^>]*hidden/);
});
test('MT5: el consumo elegido en la portada solar llega a la calculadora', () => {
  for (let k = 100; k <= 800; k += 10) assert.equal(CF.consumoDeEnlace(`?consumo=${k}`, 50, 1500, 10), k);
  for (const q of ['', '?consumo=abc', '?consumo=-5', '?consumo=99999']) assert.equal(CF.consumoDeEnlace(q, 50, 1500, 10), null);
  assert.match(leer('src/components/VistaPreviaSolar.astro'), /enlace\.search = new URLSearchParams\(\{ consumo: String\(kwh\) \}\)/);
});
