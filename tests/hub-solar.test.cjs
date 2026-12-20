// Hub Solar expandido (15 dic 2026): datos verdes con fuente/fecha,
// amarilla declarada (Ponle Energía), sin cifra NREL no verificada,
// enlaces internos a calculadora y guías solares.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const leer = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');

test('hub solar trae la cuenta de inyección con fuente y fecha', () => {
  const html = leer('dist/guias/energia-solar/index.html');
  assert.match(html, /\$110,46 neto por kWh/);
  assert.match(html, /\$204,48 neto/);
  assert.match(html, /54&nbsp;%/);
  assert.match(html, /pliego de Enel vigente desde el 1 de diciembre de 2026/);
});

test('hub solar declara la amarilla y no usa la cifra NREL', () => {
  const html = leer('dist/guias/energia-solar/index.html');
  assert.match(html, /Ponle Energía a tu Pyme/);
  assert.match(html, /no\s+hay concurso abierto confirmado/);
  assert.doesNotMatch(html, /NREL/);
  assert.match(html, /Ong et al\./);
});

test('hub solar enlaza calculadora, costo, subsidios y guía de paneles', () => {
  const html = leer('dist/guias/energia-solar/index.html');
  for (const href of [
    '/calculadoras/cuantos-paneles-solares/',
    '/guias/energia-solar/cuanto-cuesta-instalar-paneles-solares-en-chile/',
    '/guias/energia-solar/subsidios-paneles-solares-chile/',
    '/guias/energia-solar/cuantos-paneles-solares-necesito-para-una-casa/',
  ]) assert.ok(html.includes(`href="${href}"`), href);
});

test('hub solar trae fechas de diciembre sin inventar postulación MINVU', () => {
  const html = leer('dist/guias/energia-solar/index.html');
  assert.match(html, /18 de diciembre de 2026/);
  assert.match(html, /no es un plazo para postular/);
  assert.match(html, /23 de diciembre de 2026, 18:00/);
  assert.match(html, /Última revisión de esta página: 20 de diciembre de 2026/);
  assert.match(html, /ya venció/);
  assert.match(html, /Región Metropolitana la baja promedio es de −4,0/);
});

test('etiqueta vieja: ejemplo solar rotulado fijo y aria-label vivo en JS', () => {
  const solar = leer('dist/calculadoras/cuantos-paneles-solares/index.html');
  assert.match(solar, /Ejemplo precargado \(fijo\)/);
  const js = leer('public/js/caida-diagrama.js');
  assert.match(js, /svg\.setAttribute\('aria-label'/);
  assert.match(js, /Ahora: cable de/);
});

test('hub solar ruta guiada deriva a las 4 guías interactivas', () => {
  const html = leer('dist/guias/energia-solar/index.html');
  assert.match(html, /¿Qué necesitas hoy\?/);
  for (const id of ['paneles', 'costo', 'boleta', 'subsidios']) {
    assert.ok(html.includes(`data-rg-opcion="${id}"`), id);
    assert.ok(html.includes(`data-rg-panel="${id}"`), id);
  }
  assert.ok(html.includes('href="/guias/energia-solar/net-billing-chile/"'));
  assert.match(html, /aria-pressed="true"/);
  // Título/H1 intactos
  assert.match(html, /<h1>Energía solar en Chile: paneles y Net Billing<\/h1>/);
});
