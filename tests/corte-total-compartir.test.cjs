// 22 dic 2026: ruta corte total + compartir diagnóstico (GPT/Gemini, nivel A).
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const leer = (p) => fs.readFileSync(path.join(__dirname, '..', 'dist', p), 'utf8');

test('octavo síntoma: sin luz en toda la casa, distribuidora vs protección', () => {
  const html = leer('diagnostico/index.html');
  assert.match(html, /data-dg-sintoma="corte-total"/);
  assert.match(html, /Sin luz en toda la casa/);
  assert.match(html, /Los ocho síntomas/);
  assert.match(html, /distribuidora eléctrica/);
  assert.match(html, /No toques el medidor ni el empalme/);
  assert.match(html, /sistema de transferencia/);
  assert.match(html, /corte de luz en toda la casa/);
});

test('compartir resultado por WhatsApp o copiar, sin datos personales', () => {
  const html = leer('diagnostico/index.html');
  assert.match(html, /Compartir por WhatsApp/);
  assert.match(html, /Copiar resumen para el instalador/);
  assert.match(html, /wa\.me\/\?text=/);
  assert.match(html, /Sin datos personales/);
});

test('buscador encuentra el corte total', () => {
  assert.match(leer('indice-busqueda.json'), /corte total toda casa distribuidora/);
});
