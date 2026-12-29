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

test('dibujos: cada guía publicada tiene el suyo y no cae en el genérico', () => {
  const reglas = [...leer('src/lib/tema-dibujo.ts').matchAll(/\['([^']+)', '([^']+)'\]/g)].map((m) => [m[1], m[2]]);
  const dibujos = leer('src/components/Dibujo.astro');
  const vistos = new Set();
  for (const cat of ['fallas', 'energia-solar', 'instalaciones']) {
    for (const f of fs.readdirSync(path.join(RAIZ, 'src/content/articulos', cat))) {
      const href = `/guias/${cat}/${f.replace('.mdx', '')}/`;
      const tema = (reglas.find(([clave]) => href.includes(clave)) || [])[1];
      assert.ok(tema, `sin dibujo: ${href}`);
      assert.match(dibujos, new RegExp(`^  '?${tema}'?: '<`, 'm'), `falta el dibujo ${tema}`);
      assert.ok(!vistos.has(tema), `dibujo repetido: ${tema} (${href})`);
      vistos.add(tema);
    }
  }
  assert.equal(vistos.size, 17);
});

test('diagramas interactivos: relieve decorativo sin eventos, geometría intacta', () => {
  const caida = leer('src/components/DiagramaCaida.astro');
  assert.match(caida, /viewBox="0 0 560 430"/);
  assert.match(caida, /<g pointer-events="none" aria-hidden="true">/);
  const casa = leer('src/components/CasaSolar.astro');
  assert.match(casa, /viewBox="0 20 560 440"/);
  assert.match(casa, /<g pointer-events="none" aria-hidden="true">/);
});
