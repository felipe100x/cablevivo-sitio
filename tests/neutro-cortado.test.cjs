// Nueva pieza 21 dic 2026: guía neutro cortado interactiva.
// Red 380/220 V, divisor de tensión; RIC N° 06 6.5/6.6.1, RIC N° 02 4.7.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const leer = (p) => fs.readFileSync(path.join(__dirname, '..', 'dist', p), 'utf8');

test('guía neutro cortado publicada con simulador y cuentas intactas', () => {
  const html = leer('guias/fallas/neutro-cortado-voltaje-sube-baja/index.html');
  assert.match(html, /Neutro cortado/);
  assert.match(html, /data-simulador-neutro/);
  assert.match(html, /345 V/);
  assert.match(html, /190 V/);
  assert.match(html, /og-neutro-cortado-voltaje-sube-baja\.webp/);
  assert.match(html, /data-checklist="neutro-seguro"/);
  assert.match(html, /132/);
});

test('home dice diecisiete guías, hub fallas y buscador enlazan la pieza', () => {
  assert.match(leer('index.html'), /diecisiete guías con la cuenta/);
  assert.match(leer('guias/fallas/index.html'), /neutro-cortado-voltaje-sube-baja/);
  assert.match(leer('indice-busqueda.json'), /neutro cortado suelto voltaje/);
});
