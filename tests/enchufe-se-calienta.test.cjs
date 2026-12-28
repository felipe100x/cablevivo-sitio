// Nueva pieza 21 dic 2026: guía enchufe se calienta interactiva.
// Cuentas a 220 V; RIC N° 04 mínimo enchufes 2,5 mm², RIC N° 10 5.1.2.9.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const leer = (p) => fs.readFileSync(path.join(__dirname, '..', 'dist', p), 'utf8');

test('guía enchufe publicada con simulador y cuentas intactas', () => {
  const html = leer('guias/fallas/enchufe-se-calienta/index.html');
  assert.match(html, /El enchufe se calienta/);
  assert.match(html, /data-simulador-enchufe/);
  assert.match(html, /18,2 A/);
  assert.match(html, /9,1 A/);
  assert.match(html, /41 W/);
  assert.match(html, /og-enchufe-se-calienta\.webp/);
  assert.match(html, /data-checklist="enchufe-seguro"/);
  assert.match(html, /132/);
});

test('home dice diecisiete guías, hub fallas y buscador enlazan la pieza', () => {
  assert.match(leer('index.html'), /diecisiete guías con la cuenta/);
  assert.match(leer('guias/fallas/index.html'), /enchufe-se-calienta/);
  assert.match(leer('indice-busqueda.json'), /enchufe calienta caliente quemado/);
});
