const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const leer = (p) => fs.readFileSync(p, 'utf8');

test('middleware redirige www y pages.dev al apex con 301', () => {
  const mw = leer('functions/_middleware.js');
  assert.match(mw, /www\.cablevivo\.cl/);
  assert.match(mw, /'cablevivo\.pages\.dev'/);
  assert.match(mw, /Response\.redirect\(url\.toString\(\), 301\)/);
});

test('Sol acepta el origen www', () => {
  assert.match(leer('functions/api/sol.js'), /https:\/\/www\.cablevivo\.cl/);
});

test('hero móvil: titular primero y compacto', () => {
  const css = leer('src/styles/global.css');
  assert.match(css, /\.hero \.hero-previas \{ order: 7; \}/);
  assert.match(leer('src/pages/index.astro'), /class="hero-texto"/);
});
