// Descubrimiento 22 dic 2026: lastmod real en todas las URLs del
// sitemap y título home por intención de búsqueda.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const leer = (p) => fs.readFileSync(p, 'utf8');

test('sitemap: lastmod para guías nuevas y herramientas', () => {
  const s = leer('astro.config.mjs');
  for (const url of [
    'guias/fallas/enchufe-se-calienta/',
    'guias/fallas/neutro-cortado-voltaje-sube-baja/',
    'guias/fallas/colores-cables-electricos-chile/',
    'guias/fallas/tierra-de-proteccion-puesta-a-tierra/',
    'guias/energia-solar/precio-kwh-chile-leer-boleta-luz/',
    'guias/energia-solar/cuanto-consume-hervidor-estufa-artefactos/',
    'diagnostico/',
    'precio-kwh-por-comuna/',
    'lector-boleta/',
    'calculadoras/seccion-de-cable/',
    'privacidad/',
  ]) {
    assert.match(s, new RegExp(url.replaceAll('/', '\\/') + "': '2026-12-2[12]'"), url);
  }
});

test('home: título y descripción por intención, no genéricos', () => {
  const s = leer('src/pages/index.astro');
  assert.match(s, /title="CABLE VIVO: diagnóstico, calculadoras y boleta de luz en Chile"/);
  assert.match(s, /¿Salta el diferencial, se calienta un enchufe o tu boleta subió\?/);
});
