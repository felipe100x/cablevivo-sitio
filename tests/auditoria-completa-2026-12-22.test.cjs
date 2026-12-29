// Auditoría completa 22 dic 2026: navegación por categorías, home por
// problema, footer completo y plantilla enlazada (antes huérfana).
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const leer = (p) => fs.readFileSync(path.join(__dirname, '..', 'dist', p), 'utf8');
const home = leer('index.html');

test('header: tres desplegables por tarea con las 3 ideas nuevas', () => {
  for (const t of ['Guías', 'Calculadoras', 'Tu boleta']) assert.match(home, new RegExp(`<summary[^>]*>${t}`));
  for (const href of ['/diagnostico/', '/lector-boleta/', '/precio-kwh-por-comuna/', '/calculadoras/seccion-de-cable/'])
    assert.ok(home.includes(`href="${href}"`), href);
});

test('home: tarjetas por problema y artículos por categoría', () => {
  assert.match(home, /aria-label="Elige tu problema"/);
  assert.match(home, /<h3>Guías de fallas eléctricas<\/h3>/);
  assert.match(home, /<h3>Guías de energía solar y boleta<\/h3>/);
  assert.match(home, /Calculadora de sección de cable/);
  assert.match(home, /<h1 id="titulo-home">La electricidad de tu casa, edificio o empresa, bien resuelta<\/h1>/);
});

test('plantilla enlazada desde footer, mapa y buscador (antes huérfana)', () => {
  assert.ok(home.includes('href="/plantilla-presupuesto-electrico/"'));
  assert.ok(leer('mapa-del-sitio/index.html').includes('href="/plantilla-presupuesto-electrico/"'));
  assert.ok(home.includes('Plantilla de presupuesto eléctrico'));
});

test('footer completo: sección, lector, precio y diagnóstico', () => {
  const pie = home.slice(home.indexOf('<footer'));
  for (const href of ['/calculadoras/seccion-de-cable/', '/lector-boleta/', '/precio-kwh-por-comuna/', '/diagnostico/'])
    assert.ok(pie.includes(`href="${href}"`), href);
});
