const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const leer = (p) => fs.readFileSync(p, 'utf8');

test('caída: simulador interactivo antes de la explicación, matemática del artículo', () => {
  const mdx = leer('src/content/articulos/fallas/caida-de-tension-cable-largo.mdx');
  assert.match(mdx, /<SimuladorCaida \/>/);
  assert.ok(mdx.indexOf('<SimuladorCaida') < mdx.indexOf('## La ilustración'), 'jugar antes de leer');
  const c = leer('src/components/SimuladorCaida.astro');
  assert.match(c, /2 \* 0\.0172 \* L \* corriente \/ seccion/);
  // 80 m, 2,5 mm², 10 A -> 11,008 V (tabla publicada); 50 A -> 55,04 V, llegan 165 V
  assert.ok(Math.abs(2 * 0.0172 * 80 * 10 / 2.5 - 11.008) < 1e-9);
  assert.ok(Math.abs(220 - 2 * 0.0172 * 80 * 50 / 2.5 - 164.96) < 1e-9);
  assert.match(c, /prefers-reduced-motion/);
  assert.match(c, /aria-live/);
});

test('enlaces internos: subsidios y calculadora solar hacia net billing y costo', () => {
  const sub = leer('src/content/articulos/energia-solar/subsidios-paneles-solares-chile.mdx');
  assert.match(sub, /\(\/guias\/energia-solar\/net-billing-chile\/\)/);
  const calc = leer('src/pages/calculadoras/cuantos-paneles-solares/index.astro');
  assert.match(calc, /href="\/guias\/energia-solar\/net-billing-chile\/"/);
  assert.match(calc, /href="\/guias\/energia-solar\/cuanto-cuesta-instalar-paneles-solares-en-chile\/"/);
});
