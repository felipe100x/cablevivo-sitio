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

test('paneles: simulador interactivo antes de la explicación, matemática del artículo', () => {
  const mdx = leer('src/content/articulos/energia-solar/cuantos-paneles-solares-necesito-para-una-casa.mdx');
  assert.match(mdx, /<SimuladorPaneles \/>/);
  assert.ok(mdx.indexOf('<SimuladorPaneles') < mdx.indexOf('## Paso 1'), 'jugar antes de leer');
  const c = leer('src/components/SimuladorPaneles.astro');
  assert.match(c, /0\.55 \* hsp \* 30 \* 0\.8/);
  // Santiago 5,73 HSP: 75,6 sin margen, 69,6 con margen; 300 kWh -> 4 / 5 paneles
  const porPanel = 0.55 * 5.73 * 30 * 0.8;
  assert.ok(Math.abs(porPanel - 75.636) < 1e-9);
  assert.strictEqual(Math.ceil(300 / porPanel), 4);
  assert.strictEqual(Math.ceil(300 / (porPanel * 0.92)), 5);
  assert.strictEqual(Math.ceil(5 * 2.58), 13);
  assert.match(c, /href="\/guias\/energia-solar\/net-billing-chile\/"/);
  assert.match(c, /prefers-reduced-motion/);
  assert.match(c, /aria-live/);
});
