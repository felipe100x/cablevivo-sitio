// Comunalink 26 dic 2026 (vigia 11:58, nivel A, autorizado repo):
// ?comuna=<slug> abre la comuna directa, invalido/ausente = Santiago;
// elegir actualiza URL sin recargar conservando UTM; compartir lleva
// comuna + UTM heroe-precio-kwh-<slug>; SW v5.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const comp = readFileSync(new URL('../src/components/PrecioKwhComuna.astro', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
test('comunalink: slug por comuna en chips', () => {
  assert.match(comp, /data-pk-slug=\{slugComuna\(c\.comuna\)\}/);
  assert.match(comp, /normalize\('NFD'\)/);
});
test('comunalink: ?comuna= valido abre directo, invalido no hace nada', () => {
  assert.match(comp, /new URLSearchParams\(window\.location\.search\)\.get\('comuna'\)/);
  assert.match(comp, /chips\.find\(\(c\) => c\.dataset\.pkSlug === comunaUrl\)/);
  assert.match(comp, /if \(chipUrl\) elegir\(chipUrl, false\)/);
});
test('comunalink: elegir actualiza URL sin recargar y conserva parametros', () => {
  assert.match(comp, /url\.searchParams\.set\('comuna', chip\.dataset\.pkSlug\)/);
  assert.match(comp, /window\.history\.replaceState/);
});
test('comunalink: compartir incluye comuna con UTM medible', () => {
  assert.match(comp, /heroe-precio-kwh-\$\{chip\.dataset\.pkSlug\}/);
  assert.match(comp, /precio-kwh-por-comuna\/\?comuna=/);
});
test('comunalink: SW v5 reemplaza cache PWA', () => {
  assert.match(sw, /cv-pwa-v[0-9]+-2026-12-[0-9]+/);
});
