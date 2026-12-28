// Calculadora caida compartible 27 dic 2026 (vigia, nivel A, Opus item 8).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const comp = readFileSync(new URL('../src/components/CalculadoraCaidaTension.astro', import.meta.url), 'utf8');
const ui = readFileSync(new URL('../public/js/calculadora-ui.js', import.meta.url), 'utf8');
const embudo = readFileSync(new URL('../public/js/embudo.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
test('caida enlace: boton copiar enlace con valores', () => {
  assert.match(comp, /id="calc-copiar-enlace">Copiar enlace con mis valores/);
});
test('caida enlace: parametros lista cerrada y rangos', () => {
  assert.match(ui, /CLAVES_ENLACE = \['U','sistema','tramo','modo','prioridad','I','Iarranque','P','L','S','material','tempC','cosPhi','limiteTramo','limiteTotal'\]/);
  assert.match(ui, /ENUM_ENLACE/);
  assert.match(ui, /RANGO_ENLACE/);
  assert.match(ui, /aplicarParametrosUrl/);
});
test('caida enlace: UTM propio calc-caida-compartido', () => {
  assert.match(ui, /utm_campaign', 'calc-caida-compartido'/);
});
test('caida enlace: embudo cuenta compartida', () => {
  assert.match(embudo, /#calc-copiar-enlace/);
});
test('caida enlace: SW v9 reemplaza cache PWA', () => {
  assert.match(sw, /cv-pwa-v10-2026-12-28/);
});
