// Nueva pieza 21 dic 2026 (g): guía consumo artefactos en pesos.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const leer = (p) => fs.readFileSync(path.join(__dirname, '..', 'dist', p), 'utf8');

test('guía consumo publicada con simulador y cuenta intacta', () => {
  const html = leer('guias/energia-solar/cuanto-consume-hervidor-estufa-artefactos/index.html');
  assert.match(html, /Cuánto consume un hervidor/);
  assert.match(html, /data-simulador-consumo/);
  assert.match(html, /\$58\.399/);
  assert.match(html, /\$2\.920/);
  assert.match(html, /og-cuanto-consume-hervidor-estufa-artefactos\.webp/);
  assert.match(html, /data-checklist="consumo-casa"/);
});

test('home dice diecisiete guías, hub solar y buscador enlazan la pieza', () => {
  assert.match(leer('index.html'), /diecisiete guías con la cuenta/);
  assert.match(leer('guias/energia-solar/index.html'), /cuanto-consume-hervidor-estufa-artefactos/);
  assert.match(leer('indice-busqueda.json'), /cuanto consume gasta hervidor estufa/);
});
