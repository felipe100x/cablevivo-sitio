// Piloto 3 capas guía diferencial (29 dic 2026, aprobado por Felipe tras
// medición 29): seguridad visible tras la respuesta, checklist visible,
// detalle y respaldo plegados en <details>, sin borrar texto.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');

const mdx = fs.readFileSync('src/content/articulos/fallas/diferencial-salta-cuando-llueve.mdx', 'utf8');
const slug = fs.readFileSync('src/pages/guias/[...slug].astro', 'utf8');
const sw = fs.readFileSync('public/sw.js', 'utf8');

test('piloto diferencial: aviso de seguridad antes del checklist', () => {
  const aviso = mdx.indexOf('Antes de probar');
  const checklist = mdx.indexOf('## Checklist: qué bajar primero');
  assert.ok(aviso > 0 && checklist > aviso);
  assert.match(mdx, /humo, chispas, agua visible/);
});

test('piloto diferencial: detalle y respaldo plegados, texto conservado', () => {
  assert.ok((mdx.match(/<details class="guia-detalle">/g) || []).length >= 8);
  for (const t of ['Por qué la lluvia', 'Errores comunes', 'Preguntas frecuentes', 'Fuentes, límites y autor', 'RIC N° 10']) {
    assert.ok(mdx.includes(t), t);
  }
  assert.ok(!mdx.includes('<Toc'));
});

test('piloto diferencial: autor plegado solo en esta guía y SW v11', () => {
  assert.match(slug, /diferencial-salta-cuando-llueve' \? \(/);
  assert.match(sw, /cv-pwa-v20-2026-12-29/);
});
