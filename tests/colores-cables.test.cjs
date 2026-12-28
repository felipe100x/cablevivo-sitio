// Nueva pieza 21 dic 2026: guía colores de cables RIC N° 04 interactiva.
// Fase 1 azul, fase 2 negro, fase 3 rojo, neutro blanco, tierra verde.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const leer = (p) => fs.readFileSync(path.join(__dirname, '..', 'dist', p), 'utf8');

test('guía colores publicada con simulador y código RIC intacto', () => {
  const html = leer('guias/fallas/colores-cables-electricos-chile/index.html');
  assert.match(html, /Colores de cables/);
  assert.match(html, /data-simulador-colores/);
  assert.match(html, /FASE 1 · AZUL/);
  assert.match(html, /NEUTRO · BLANCO/);
  assert.match(html, /og-colores-cables-electricos-chile\.webp/);
  assert.match(html, /data-checklist="colores-verificar"/);
  assert.match(html, /21 mm²/);
});

test('home dice diecisiete guías, hub fallas y buscador enlazan la pieza', () => {
  assert.match(leer('index.html'), /diecisiete guías con la cuenta/);
  assert.match(leer('guias/fallas/index.html'), /colores-cables-electricos-chile/);
  assert.match(leer('indice-busqueda.json'), /colores cables azul rojo negro/);
});
