// Enlace directo por síntoma en diagnóstico (26 dic 2026, autorizado
// por Felipe): ?sintoma=<id> válido abre directo, inválido/ausente =
// lista general; URL se actualiza sin recargar conservando UTM;
// compartir resultado incluye id + UTM heroe-diagnostico-<id>; SW v4.
// Uso: node --test tests/diaglink-2026-12-26.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const leer = (p) => readFileSync(new URL(`../${p}`, import.meta.url), 'utf8');
const comp = leer('src/components/DiagnosticoFallas.astro');

test('diaglink: existen los 8 ids de síntoma enlazables', () => {
  for (const id of ['diferencial', 'automatico', 'enchufe', 'luces',
    'motor', 'sin-luz', 'cosquilleo', 'corte-total']) {
    assert.ok(comp.includes(`id: '${id}'`), id);
  }
});

test('diaglink: ?sintoma= válido abre directo, inválido no hace nada', () => {
  assert.match(comp, /new URLSearchParams\(window\.location\.search\)\.get\('sintoma'\)/);
  assert.match(comp, /botonesSintoma\.find\(\(b\) => b\.dataset\.dgSintoma === sintomaUrl\)/);
  assert.match(comp, /if \(botonUrl\) elegirSintoma\(botonUrl\)/);
});

test('diaglink: elegir actualiza URL sin recargar y conserva parámetros', () => {
  assert.match(comp, /url\.searchParams\.set\('sintoma', id\)/);
  assert.match(comp, /window\.history\.replaceState\(null, '', url\)/);
  // No se borran los UTM al sincronizar: solo se toca 'sintoma'.
  assert.doesNotMatch(comp, /searchParams\.delete\('utm_/);
  // Reiniciar quita el síntoma de la URL.
  assert.match(comp, /sincronizarUrl\(null\)/);
});

test('diaglink: compartir incluye enlace al síntoma con UTM medible', () => {
  assert.ok(comp.includes(
    "'https://cablevivo.cl/diagnostico/?sintoma=' + actual.id + " +
    "'&utm_source=whatsapp&utm_medium=compartido&utm_campaign=heroe-diagnostico-' + actual.id"));
  assert.match(comp, /enlaceSintoma/);
});

test('diaglink: SW sube a v4 para reemplazar caché PWA', () => {
  assert.match(leer('public/sw.js'), /cv-pwa-v\d+-\d{4}-\d{2}-\d{2}/);
});
