const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const leer = (p) => fs.readFileSync(p, 'utf8');

test('subsidios: ruta ¿puedo postular? antes de la tabla, solo requisitos publicados', () => {
  const mdx = leer('src/content/articulos/energia-solar/subsidios-paneles-solares-chile.mdx');
  assert.match(mdx, /<RutaSubsidioElectrico \/>/);
  assert.ok(mdx.indexOf('<RutaSubsidioElectrico') < mdx.indexOf('## El estado hoy'), 'jugar antes de leer');
  const c = leer('src/components/RutaSubsidioElectrico.astro');
  assert.match(c, /0–40% del Registro Social de Hogares/);
  assert.match(c, /electrodependiente registrada/);
  assert.match(c, /renovación automática/);
  assert.match(c, /\$18\.216/);
  assert.match(c, /\$23\.676/);
  assert.match(c, /\$32\.790/);
  assert.match(c, /2026-12-23T18:00:00-03:00/);
  assert.match(c, /subsidioelectrico\.cl/);
  assert.match(c, /aria-live/);
  assert.match(c, /prefers-reduced-motion/);
});

test('home: aviso subsidio post-cierre que se retira solo tras resultados (26 dic)', () => {
  const home = leer('src/pages/index.astro');
  assert.match(home, /data-aviso-subsidio/);
  assert.match(home, /subsidios-paneles-solares-chile\/#puedo-postular/);
  assert.match(home, /2027-04-01T00:00:00-03:00/);
  assert.doesNotMatch(home, /abierto hasta el 23/);
});
