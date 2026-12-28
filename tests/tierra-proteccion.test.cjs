// Nueva pieza 22 dic 2026: guía tierra de protección RIC N° 06.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const leer = (p) => fs.readFileSync(path.join(__dirname, '..', 'dist', p), 'utf8');

test('guía tierra publicada con simulador y valores RIC intactos', () => {
  const html = leer('guias/fallas/tierra-de-proteccion-puesta-a-tierra/index.html');
  assert.match(html, /Tierra de protección/);
  assert.match(html, /data-simulador-tierra/);
  assert.match(html, /20 Ω/);
  assert.match(html, /R = VS \/ I0/);
  assert.match(html, /og-tierra-de-proteccion-puesta-a-tierra\.webp/);
  assert.match(html, /data-checklist="tierra-casa"/);
});

test('home dice diecisiete guías, hub fallas y buscador enlazan la pieza', () => {
  assert.match(leer('index.html'), /diecisiete guías con la cuenta/);
  assert.match(leer('guias/fallas/index.html'), /tierra-de-proteccion-puesta-a-tierra/);
  assert.match(leer('indice-busqueda.json'), /tierra proteccion puesta a tierra ohm copperweld/);
});
