// Restauración 28 dic 2026: empalme y refrigerador (404 con 44/76 imp SC).
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const leer = (p) => fs.readFileSync(path.join(__dirname, '..', 'dist', p), 'utf8');

test('guía empalme publicada en su URL histórica con simulador y tabla RIC', () => {
  const html = leer('guias/instalaciones/empalme-electrico-chile/index.html');
  assert.match(html, /Empalme eléctrico en Chile/);
  assert.match(html, /data-simulador-empalme/);
  assert.match(html, /25 A = 5 kW/);
  assert.match(html, /40 A = 8 kW/);
  assert.match(html, /RIC N° 01/);
  assert.match(html, /og:image[^>]*og-empalme-electrico-chile\.webp/);
  assert.match(html, /data-checklist="empalme-casa"/);
});

test('guía refrigerador publicada en su URL histórica con simulador y cuenta', () => {
  const html = leer('guias/instalaciones/cuanto-consume-refrigerador-watts/index.html');
  assert.match(html, /Cuánto consume un refrigerador/);
  assert.match(html, /data-simulador-refrigerador/);
  assert.match(html, /\$5\.110/);
  assert.match(html, /\$3\.893/);
  assert.match(html, /etiqueta E2\.0/);
  assert.match(html, /og:image[^>]*og-cuanto-consume-refrigerador-watts\.webp/);
  assert.match(html, /data-checklist="refrigerador-consumo"/);
});

test('hub instalaciones, índice de guías, buscador y sitemap enlazan ambas', () => {
  const hub = leer('guias/instalaciones/index.html');
  assert.match(hub, /empalme-electrico-chile/);
  assert.match(hub, /cuanto-consume-refrigerador-watts/);
  assert.match(leer('guias/index.html'), /guias\/instalaciones\//);
  const indice = leer('indice-busqueda.json');
  assert.match(indice, /empalme electrico monofasico/);
  assert.match(indice, /cuanto consume gasta refrigerador/);
  const sitemap = leer('sitemap-0.xml');
  assert.match(sitemap, /guias\/instalaciones\/empalme-electrico-chile\//);
  assert.match(sitemap, /guias\/instalaciones\/cuanto-consume-refrigerador-watts\//);
});

test('home dice diecisiete guías', () => {
  assert.match(leer('index.html'), /diecisiete guías con la cuenta/);
});
