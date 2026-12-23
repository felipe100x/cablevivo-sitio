const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const leer = (p) => fs.readFileSync(p, 'utf8');

test('subsidio post-cierre: regularizar 11 ene 2027 y resultados 1 mar 2027 en guia y ruta', () => {
  const mdx = leer('src/content/articulos/energia-solar/subsidios-paneles-solares-chile.mdx');
  assert.match(mdx, /11 de enero de 2027/);
  assert.match(mdx, /1 de marzo de 2027/);
  assert.doesNotMatch(mdx, /sigue abierto|sí está abierto|está abierta del 7/);
  const ruta = leer('src/components/RutaSubsidioElectrico.astro');
  assert.match(ruta, /11 de enero de 2027/);
  assert.match(ruta, /ya cerró/);
});

test('home: aviso subsidio se retira solo tras 23 dic 18:00', () => {
  const home = leer('src/pages/index.astro');
  assert.match(home, /data-aviso-subsidio/);
  assert.match(home, /2026-12-23T18:00:00-03:00/);
  assert.match(home, /remove\(\)/);
});
