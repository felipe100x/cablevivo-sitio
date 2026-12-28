// CTA plantilla tras resultado calculadora 28 dic 2026 (Adrian Saenz 2).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const cta = readFileSync(new URL('../src/components/CtaPlantilla.astro', import.meta.url), 'utf8');
const caida = readFileSync(new URL('../src/pages/calculadoras/caida-de-tension/index.astro', import.meta.url), 'utf8');
const seccion = readFileSync(new URL('../src/pages/calculadoras/seccion-de-cable/index.astro', import.meta.url), 'utf8');
const embudo = readFileSync(new URL('../public/js/embudo.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
test('cta plantilla: enlace con UTM por calculadora', () => {
  assert.match(cta, /utm_medium=calculadora&utm_campaign=calc-\$\{origen\}-plantilla/);
  assert.match(cta, /Ver la plantilla de presupuesto/);
});
test('cta plantilla: tras la calculadora en caida y seccion', () => {
  assert.ok(caida.indexOf('<CalculadoraCaidaTension') < caida.indexOf('<CtaPlantilla origen="caida"'));
  assert.ok(seccion.indexOf('<CalculadoraSeccionCable') < seccion.indexOf('<CtaPlantilla origen="seccion"'));
});
test('cta plantilla: embudo ya cuenta clic a plantilla', () => {
  assert.match(embudo, /enviar\('plantilla', 'plantilla'\)/);
});
test('cta plantilla: boton tactil 44px y SW v9', () => {
  assert.match(cta, /min-height:44px/);
  assert.match(sw, /cv-pwa-v10-2026-12-28/);
});
