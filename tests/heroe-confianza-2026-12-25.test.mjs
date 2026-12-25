// Confianza/distribución 3 héroe (25 dic 2026): bloque autor/fuentes/
// fecha/límites + compartir WhatsApp con UTM en lector, diagnóstico y
// precio kWh; autor y dateModified en JSON-LD. Sin guía 16 ni Play.
// Uso: node --test tests/heroe-confianza-2026-12-25.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const paginas = [
  ['src/pages/diagnostico/index.astro', 'diagnostico'],
  ['src/pages/lector-boleta/index.astro', 'lector-boleta'],
  ['src/pages/precio-kwh-por-comuna/index.astro', 'precio-kwh'],
];

test('heroe: las 3 páginas usan ConfianzaHeroe con su UTM', () => {
  for (const [ruta, slug] of paginas) {
    const s = leer(ruta);
    assert.match(s, /import ConfianzaHeroe/);
    assert.ok(s.includes(`pagina="${slug}"`), ruta);
    assert.match(s, /revisado="25 de diciembre de 2026"/);
    assert.match(s, /fuentes="/);
    assert.match(s, /limites="/);
  }
});

test('heroe: JSON-LD con autor Person y dateModified', () => {
  for (const [ruta] of paginas) {
    const s = leer(ruta);
    assert.ok(s.includes("author: { '@id': 'https://cablevivo.cl/sobre/#felipe-almarcegui' }"), ruta);
    assert.ok(s.includes("dateModified: '2026-12-25'"), ruta);
  }
});

test('heroe: componente comparte por WhatsApp con UTM medible y sin datos', () => {
  const c = leer('src/components/ConfianzaHeroe.astro');
  assert.match(c, /instalador certificado SEC clase A/);
  assert.match(c, /utm_source=whatsapp&utm_medium=compartido&utm_campaign=heroe-/);
  assert.match(c, /https:\/\/wa\.me\/\?text=/);
  assert.match(c, /Sin registro y sin datos personales/);
  assert.match(c, /min-height: 48px/);
});
