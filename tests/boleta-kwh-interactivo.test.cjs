// Nueva pieza 21 dic 2026: guía boleta/precio kWh interactiva.
// Tarifas Enel BT1 Santiago dic 2026 verificadas 19 dic (net billing).
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const leer = (p) => fs.readFileSync(path.join(__dirname, '..', 'dist', p), 'utf8');

test('guía boleta publicada con simulador y matemática intacta', () => {
  const html = leer('guias/energia-solar/precio-kwh-chile-leer-boleta-luz/index.html');
  assert.match(html, /Cuánto cuesta el kWh en Chile/);
  assert.match(html, /data-simulador-boleta/);
  assert.match(html, /\$72\.999/);
  assert.match(html, /\$243,33/);
  assert.match(html, /\$204,48/);
  assert.match(html, /og-precio-kwh-chile-leer-boleta-luz\.webp/);
  assert.match(html, /data-checklist="boleta-lectura"/);
});

test('home dice diecisiete guías y hub solar enlaza la pieza', () => {
  assert.match(leer('index.html'), /diecisiete guías con la cuenta/);
  assert.match(leer('guias/energia-solar/index.html'), /precio-kwh-chile-leer-boleta-luz/);
});
