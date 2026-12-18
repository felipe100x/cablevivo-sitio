// dibujos-tamano-detalle-2026-12-18.test.cjs — Orden de Felipe 18 dic
// 2026 08:28/08:29: dibujos de calculadoras pequeños y desproporcionados
// al recuadro; dibujos en general poco detallados, sin relieves y con
// formas mal sobrepuestas. Fija: lienzos 320×140 propios para tarjetas,
// padding mínimo, escenas por tema con sombra de apoyo y tema propio
// para net billing. Se corre con: node --test tests/dibujos-tamano-detalle-2026-12-18.test.cjs
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const RAIZ = path.join(__dirname, '..');
const leer = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');

test('miniaturas de calculadoras: lienzo horizontal 320×140 con tamaño intrínseco', () => {
  for (const f of ['public/img/diagrama-caida.svg', 'public/img/casa-solar.svg']) {
    const svg = leer(f);
    assert.match(svg, /viewBox="0 0 320 140" width="320" height="140"/, f);
    assert.match(svg, /<ellipse[^>]+opacity/, `${f} sin sombra de apoyo`);
  }
});

test('tarjeta: la imagen llena el recuadro con margen mínimo, sin filtro saturado', () => {
  const css = leer('src/styles/global.css');
  assert.match(css, /\.tarjeta-visual img \{ object-fit: contain; padding: 0\.25rem 0\.35rem;/);
  assert.doesNotMatch(css, /filter: saturate/);
  assert.match(css, /\.tarjeta--net-billing \.tarjeta-visual/);
});

test('escenas de guías: tema net-billing propio y relieve en cada escena', () => {
  const tarjeta = leer('src/components/TarjetaContenido.astro');
  assert.match(tarjeta, /href\.includes\('net-billing'\) \? 'net-billing'/);
  assert.ok(tarjeta.indexOf("'net-billing'") < tarjeta.indexOf("'contactor'"), 'net-billing se detecta primero');
  const sombras = tarjeta.match(/<ellipse[^>]+opacity="\.1[0-9]"/g) || [];
  assert.ok(sombras.length >= 9, `solo ${sombras.length} sombras de apoyo`);
  for (const tema of ['contactor', 'diferencial', 'automatico', 'bomba', 'caida', 'paneles', 'net-billing', 'subsidios', 'costo', 'generica']) {
    assert.match(tarjeta, new RegExp(`tema === '${tema}'`), `falta escena ${tema}`);
  }
});

test('diagramas interactivos: relieve decorativo sin eventos, geometría intacta', () => {
  const caida = leer('src/components/DiagramaCaida.astro');
  assert.match(caida, /viewBox="0 0 560 430"/);
  assert.match(caida, /<g pointer-events="none" aria-hidden="true">/);
  const casa = leer('src/components/CasaSolar.astro');
  assert.match(casa, /viewBox="0 20 560 440"/);
  assert.match(casa, /<g pointer-events="none" aria-hidden="true">/);
});
