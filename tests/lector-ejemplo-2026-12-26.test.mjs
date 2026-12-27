// Lector ejemplo 26 dic 2026 (vigia 15:58, nivel A): ejemplo sin foto
// baja friccion (abierta 1, completada 0) sin contaminar completada:
// evento propio ejemplo-visto; uso real posterior si cuenta completada.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const comp = readFileSync(new URL('../src/components/LectorBoleta.astro', import.meta.url), 'utf8');
const embudo = readFileSync(new URL('../public/js/embudo.js', import.meta.url), 'utf8');
const api = readFileSync(new URL('../functions/api/embudo.js', import.meta.url), 'utf8');
const sw = readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8');
test('ejemplo: boton sin foto con cifras de referencia 300 kWh', () => {
  assert.match(comp, /data-lb-ejemplo>Ver un ejemplo sin foto \(300 kWh\)/);
  assert.match(comp, /pintar\(300, 73737, 'Ejemplo inventado/);
});
test('ejemplo: marcado como ejemplo, uso real lo limpia', () => {
  assert.match(comp, /cajaResultado\.dataset\.lbEjemplo = '1'/);
  assert.match(comp, /delete cajaResultado\.dataset\.lbEjemplo/);
});
test('ejemplo: embudo cuenta ejemplo-visto, no completada', () => {
  assert.match(embudo, /enviar\('ejemplo-visto'\);\s*\n\s*return;/);
  assert.match(embudo, /'data-lb-ejemplo'/);
});
test('ejemplo: API acepta el evento en lista cerrada', () => {
  assert.match(api, /'ejemplo-visto',/);
});
test('ejemplo: SW versionado reemplaza cache PWA', () => {
  assert.match(sw, /cv-pwa-v\d+-\d{4}-\d{2}-\d{2}/);
});
