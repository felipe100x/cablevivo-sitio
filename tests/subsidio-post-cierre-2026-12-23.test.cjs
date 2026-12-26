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

test('home: aviso subsidio en pasado, sin decir abierto (auditoria 26 dic)', () => {
  const home = leer('src/pages/index.astro');
  assert.match(home, /data-aviso-subsidio/);
  assert.doesNotMatch(home, /Subsidio Eléctrico abierto hasta/);
  assert.match(home, /cerró el 23 de diciembre/);
  assert.match(home, /11 de enero de 2027/);
  assert.match(home, /1 de marzo de 2027/);
  assert.match(home, /2027-04-01T00:00:00-03:00/);
  assert.match(home, /remove\(\)/);
  for (const p of ['src/components/RutaSubsidioElectrico.astro', 'src/components/RutaGuiadaSolar.astro', 'src/pages/guias/energia-solar/index.astro']) {
    const s = leer(p);
    assert.doesNotMatch(s, /postula hasta el miércoles 23|cierra el 23 de diciembre de 2026 a las 18:00|> cierra la/, p);
  }
});
