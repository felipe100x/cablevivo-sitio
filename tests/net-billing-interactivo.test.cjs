const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const leer = (p) => fs.readFileSync(p, 'utf8');

test('net billing interactivo: simulador, checklist y copiar en la guía', () => {
  const mdx = leer('src/content/articulos/energia-solar/net-billing-chile.mdx');
  assert.match(mdx, /<SimuladorNetBilling \/>/);
  assert.match(mdx, /<ChecklistInteractivo id="net-billing"/);
  assert.match(mdx, /<CopiarTexto/);
  assert.ok(mdx.indexOf('<SimuladorNetBilling') < mdx.indexOf('## El restaurante'), 'simulador antes que la explicación');
});

test('simulador: tarifas del artículo y matemática de historias', () => {
  const c = leer('src/components/SimuladorNetBilling.astro');
  assert.match(c, /compraConIva = 243\.33/);
  assert.match(c, /inyeccion = 110\.46/);
  const cargo = (gen, pct) => {
    const auto = Math.min(gen * pct / 100, 300);
    return Math.round((300 - auto) * 243.33 - (gen - auto) * 110.46);
  };
  assert.strictEqual(cargo(348, 70.1149), 2139);
  assert.strictEqual(cargo(348, 39.9425), 16090);
  assert.strictEqual(cargo(696, 30.0287), -31651);
  assert.match(c, /type="range"/);
  assert.match(c, /aria-live="polite"/);
  assert.match(c, /prefers-reduced-motion/);
});

test('patrón reutilizable aplicado en subsidios', () => {
  const mdx = leer('src/content/articulos/energia-solar/subsidios-paneles-solares-chile.mdx');
  assert.match(mdx, /<ChecklistInteractivo id="subsidios"/);
});
