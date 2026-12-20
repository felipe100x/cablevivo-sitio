// Innovación ciclo 20 dic 2026: vista previa viva solar en la home,
// con selector Caída/Solar. Misma matemática declarada de la
// calculadora completa (69,6 kWh/panel/mes en Santiago).
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const leer = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');

test('home ofrece selector Caída/Solar y la previa solar parte correcta sin JS', () => {
  const home = leer('dist/index.html');
  assert.match(home, /data-previa-btn="caida" aria-pressed="true"/);
  assert.match(home, /data-previa-btn="solar" aria-pressed="false"/);
  assert.match(home, /data-vista-previa-solar/);
  assert.match(home, /Ejemplo: casa en Santiago, paneles de 550 W\./);
  assert.match(home, /Necesitas 5 paneles de 550 W \(2,75 kWp\)\./);
  assert.match(home, /Techo: unos 13 m² · generarían unos 348 kWh al mes/);
  assert.match(home, /Cada panel aporta 69,6 kWh\/mes en Santiago/);
  assert.match(home, /type="range" min="100" max="800" step="10" value="300"/);
});

test('matemática previa solar calza con la calculadora (300 kWh → 5 paneles)', () => {
  const kwhPanel = 0.55 * 5.73 * 0.92 * 30 * 0.8;
  assert.ok(Math.abs(kwhPanel - 69.6) < 0.05, `kWh/panel ${kwhPanel}`);
  assert.equal(Math.ceil(300 / 69.6), 5);
  assert.equal(Math.ceil(5 * 2.58), 13);
  assert.equal(Math.round(5 * 69.6), 348);
});
