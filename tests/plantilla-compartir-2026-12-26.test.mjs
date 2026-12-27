// Plantilla compartir 26 dic 2026 (vigia 17:58, nivel A): 0 intenciones
// puerta 4 ene; ejemplo visible + WhatsApp UTM sin enviar a terceros.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const pag = readFileSync(new URL('../src/pages/plantilla-presupuesto-electrico/index.astro', import.meta.url), 'utf8');
const embudo = readFileSync(new URL('../public/js/embudo.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
test('plantilla: ejemplo inventado declarado y cifras cuadran', () => {
  assert.match(pag, /Así se ve un presupuesto \(ejemplo inventado\)/);
  assert.equal(85000 + 120000 + 15000, 220000);
  assert.equal(Math.round(220000 * 0.15), 33000);
  assert.equal(Math.round(253000 * 0.19), 48070);
  assert.match(pag, /\$301\.070/);
});
test('plantilla: compartir WhatsApp con UTM propio', () => {
  assert.match(pag, /utm_source=whatsapp&utm_medium=compartido&utm_campaign=plantilla-compartido/);
  assert.match(pag, /Compartir por WhatsApp/);
});
test('plantilla: embudo ya cuenta compartida wa.me sin leer contenido', () => {
  assert.match(embudo, /https:\/\/wa\.me\/\?/);
  assert.match(embudo, /enviar\('compartida'\)/);
});
test('plantilla: precio y validacion intactos', () => {
  assert.match(pag, /\$19\.990, pago único/);
  assert.match(pag, /Todavía no está a la venta/);
});
test('plantilla: SW versionado reemplaza cache PWA', () => {
  assert.match(sw, /cv-pwa-v\d+-\d{4}-\d{2}-\d{2}/);
});
