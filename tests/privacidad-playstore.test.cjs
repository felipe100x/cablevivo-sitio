// Privacidad (22 dic 2026, preparación app Play Store): página pública
// enlazada en footer y mapa, con los hechos verificados del sitio.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const leerDist = (p) => fs.readFileSync(path.join(__dirname, '..', 'dist', p), 'utf8');

test('privacidad: existe, dice que la foto no se sube y nombra a Sol/Gemini', () => {
  const html = leerDist('privacidad/index.html');
  assert.match(html, /La foto de tu boleta no se sube/);
  assert.match(html, /API de Gemini de Google/);
  assert.match(html, /contacto@cablevivo\.cl/);
  assert.match(html, /rel="canonical" href="https:\/\/cablevivo\.cl\/privacidad\/"/);
});

test('privacidad: enlazada en footer de la home y en el mapa del sitio', () => {
  assert.match(leerDist('index.html'), /href="\/privacidad\/"/);
  assert.match(leerDist('mapa-del-sitio/index.html'), /href="\/privacidad\/"/);
});

test('privacidad: entra al sitemap', () => {
  const sm = leerDist('sitemap-0.xml');
  assert.match(sm, /https:\/\/cablevivo\.cl\/privacidad\//);
});
