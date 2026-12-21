const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const comp = fs.readFileSync('src/components/SimuladorBomba.astro', 'utf8');
const mdx = fs.readFileSync('src/content/articulos/fallas/bomba-no-arranca-condensador.mdx', 'utf8');
test('bomba interactivo: datos del artículo y simulación segura', () => {
  for (const t of ['165 V', '220 V', 'µF', 'presostato', 'manómetro', 'prefiltro',
    'Condensador agotado', 'Eje trabado', 'Silencio total', 'Cable largo',
    'Simulación educativa', 'apágala de inmediato', 'guarda carga',
    'data-oculta-arriba', 'prefers-reduced-motion', 'aria-live']) assert.ok(comp.includes(t), t);
  assert.ok(mdx.includes('<SimuladorBomba />'));
  assert.ok(mdx.includes('<ChecklistInteractivo id="bomba-descarte"'));
  assert.ok(mdx.includes('# La bomba no arranca: el condensador (zumba pero no gira)'));
});
