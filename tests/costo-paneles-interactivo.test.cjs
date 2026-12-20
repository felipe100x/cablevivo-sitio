const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const comp = fs.readFileSync('src/components/SimuladorCostoPaneles.astro', 'utf8');
const mdx = fs.readFileSync('src/content/articulos/energia-solar/cuanto-cuesta-instalar-paneles-solares-en-chile.mdx', 'utf8');
test('costo interactivo: rangos exactos del artículo con fuente y fecha', () => {
  for (const t of ['$2.500.000 – $3.800.000','$3.800.000 – $5.800.000','$10.267.200','desde $4.990.000','desde $6.100.000','desde $8.300.000','10 de diciembre de 2026','Punto Solar','Sunwise','Nikola']) assert.ok(comp.includes(t), t);
  assert.ok(mdx.includes('<SimuladorCostoPaneles />'));
  assert.ok(comp.includes('data-oculta-arriba') && comp.includes('prefers-reduced-motion'));
});
