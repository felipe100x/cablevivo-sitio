// toc-movil-plegado.test.cjs — TOC plegado por defecto en móvil (5 dic 2026).
// Decisión del supervisor: en móvil (<=1099 px) el TOC «En esta página»
// queda plegado para que la calculadora suba en la página, sin recortar
// la respuesta corta ni quitar el TOC. En escritorio queda abierto como
// siempre. Se corre con: node --test tests/toc-movil-plegado.test.cjs
// Requiere haber corrido antes `npm run build` (lee dist/ y src/).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..');
const DIST = path.join(RAIZ, 'dist');
const leer = (rel) => fs.readFileSync(path.join(DIST, rel), 'utf8');
const leerSrc = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');
const ARTICULO = 'guias/fallas/caida-de-tension-cable-largo/index.html';

test('T1: TOC abierto por defecto en el markup (escritorio) y script que lo pliega en móvil', () => {
  const toc = leerSrc('src/components/Toc.astro');
  assert.match(toc, /<details class="toc" open>/);
  assert.match(toc, /<script is:inline>/);
  assert.match(toc, /window\.matchMedia\('\(max-width: 1099px\)'\)\.matches/);
  assert.match(toc, /removeAttribute\('open'\)/);
});

test('T2: chevron visible en el summary que gira al abrir', () => {
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.toc summary::after \{ content: "▾"; margin-left: auto;/);
  assert.match(css, /\.toc\[open\] summary::after \{ transform: rotate\(180deg\); \}/);
  assert.match(css, /\.toc summary \{[^}]*list-style: none;/);
});

test('T3: TOC nunca sticky (regresión P0) también tras este cambio', () => {
  const css = leerSrc('src/styles/global.css');
  assert.doesNotMatch(css, /\.toc \{[^}]*position: sticky/);
  assert.doesNotMatch(css, /\.toc \{[^}]*position: fixed/);
});

test('T4: el HTML compilado del artículo trae el TOC abierto y el script de plegado', () => {
  const html = leer(ARTICULO);
  assert.match(html, /<details class="toc" open>/);
  assert.match(html, /matchMedia\(["']\(max-width: 1099px\)["']\)\.matches/);
  assert.match(html, /removeAttribute\(["']open["']\)/);
});
