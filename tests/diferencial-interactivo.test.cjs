const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const comp = fs.readFileSync('src/components/SimuladorDiferencial.astro', 'utf8');
const mdx = fs.readFileSync('src/content/articulos/fallas/diferencial-salta-cuando-llueve.mdx', 'utf8');
test('diferencial interactivo: datos del artículo y simulación segura', () => {
  for (const t of ['30 mA', 'RIC N° 10', 'máximo 3 circuitos', 'Simulación educativa',
    'Fuga a tierra', 'Enchufe terraza', 'Luz de patio', 'Lavadora', 'Circuito sano',
    'data-oculta-arriba', 'prefers-reduced-motion', 'aria-live']) assert.ok(comp.includes(t), t);
  assert.ok(mdx.includes('<SimuladorDiferencial />'));
  assert.ok(mdx.includes('<ChecklistInteractivo id="diferencial-descarte"'));
  assert.ok(mdx.includes('# El diferencial salta cuando llueve: cómo encontrar la fuga'));
});
