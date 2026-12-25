const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const leer = (p) => fs.readFileSync(p, 'utf8');

test('buscador: índice desde páginas reales, sin librerías', () => {
  const c = leer('src/lib/indice-busqueda.ts') + leer('src/pages/indice-busqueda.json.ts');
  assert.match(c, /getCollection\('articulos'/);
  assert.match(c, /\/calculadoras\/caida-de-tension\//);
  assert.match(c, /\/calculadoras\/cuantos-paneles-solares\//);
  assert.doesNotMatch(c, /from '(?!\.|astro:)/);
  // Las 10 guías tienen sinónimos en lenguaje de casa.
  for (const slug of ['net-billing-chile', 'diferencial-salta-cuando-llueve', 'por-que-salta-el-automatico', 'bomba-no-arranca-condensador']) {
    assert.ok(c.includes(`'${slug}'`), slug);
  }
});

test('buscador: accesible por teclado y combobox ARIA', () => {
  const c = leer('src/components/Buscador.astro');
  assert.match(c, /role="combobox"/);
  assert.match(c, /role="listbox"/);
  assert.match(c, /ArrowDown/);
  assert.match(c, /ArrowUp/);
  assert.match(c, /Escape/);
  assert.match(c, /aria-activedescendant/);
  assert.match(c, /<noscript>/);
  // Búsqueda sin acentos: «tension» encuentra «tensión».
  assert.match(c, /normalize\('NFD'\)/);
});

test('buscador: montado en el header de todas las páginas', () => {
  const l = leer('src/layouts/Layout.astro');
  assert.match(l, /import Buscador from '\.\.\/components\/Buscador\.astro';/);
  assert.match(l, /<Buscador \/>/);
});
