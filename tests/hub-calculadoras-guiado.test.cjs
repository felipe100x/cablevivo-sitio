// Hub calculadoras guiado (21 dic 2026): ruta «¿qué quieres calcular?»
// con 4 problemas tocables que derivan a la calculadora correcta.
// Ejemplos ya publicados, sin cifras nuevas. H1 intacto.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const leer = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');

test('hub calculadoras trae la ruta guiada con 4 problemas', () => {
  const html = leer('dist/calculadoras/index.html');
  assert.match(html, /¿Qué quieres calcular\?/);
  for (const texto of [
    'Un cable largo pierde fuerza',
    'Cuántos paneles necesito',
    'Mi motor o bomba no arranca bien',
    'No sé por dónde partir',
  ]) assert.match(html, new RegExp(texto.replace(/[?]/g, '\\?')));
  assert.equal((html.match(/data-rg-opcion=/g) || []).length, 4);
  assert.equal((html.match(/data-rg-panel=/g) || []).length, 4);
});

test('ruta guiada deriva a calculadoras y guías reales', () => {
  const html = leer('dist/calculadoras/index.html');
  for (const href of [
    '/calculadoras/caida-de-tension/',
    '/calculadoras/cuantos-paneles-solares/',
    '/guias/fallas/caida-de-tension-cable-largo/',
    '/guias/fallas/bomba-no-arranca-condensador/',
    '/guias/energia-solar/net-billing-chile/',
  ]) assert.ok(html.includes(`href="${href}"`), href);
});

test('ejemplos publicados y H1 intacto', () => {
  const html = leer('dist/calculadoras/index.html');
  assert.match(html, /80 m con cable de 2,5 mm² pierde 11,0 V y recibe 209,0 V/);
  assert.match(html, /300 kWh al mes en Santiago necesita 5 paneles de 550 W/);
  assert.match(html, /<h1[^>]*>Calculadoras gratis de electricidad y solar<\/h1>/);
});
