// Tanda 1 de 4, 22 dic 2026: diagnóstico guiado de fallas «¿Qué te pasa?».
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const leer = (p) => fs.readFileSync(path.join(__dirname, '..', 'dist', p), 'utf8');
const leerSrc = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

test('diagnóstico publicado con los 7 síntomas y seguridad primero', () => {
  const html = leer('diagnostico/index.html');
  assert.match(html, /¿Qué te pasa\? Diagnóstico guiado de fallas eléctricas/);
  assert.match(html, /data-diagnostico/);
  for (const id of ['diferencial', 'automatico', 'enchufe', 'luces', 'motor', 'sin-luz', 'cosquilleo']) {
    assert.match(html, new RegExp(`data-dg-sintoma="${id}"`), `falta síntoma ${id}`);
  }
  assert.match(html, /Bomberos al 132/);
  assert.match(html, /Nunca abras el tablero/);
  assert.match(html, /olor a quemado: corta ese circuito/);
  assert.match(html, /og-diagnostico\.webp/);
  assert.match(html, /Causa probable/);
  assert.match(html, /Nivel de peligro/);
  assert.match(html, /Qué NO hacer/);
});

test('cada síntoma deriva a una guía existente y el diagrama está etiquetado', () => {
  const html = leer('diagnostico/index.html');
  for (const guia of [
    'diferencial-salta-cuando-llueve',
    'por-que-salta-el-automatico',
    'enchufe-se-calienta',
    'neutro-cortado-voltaje-sube-baja',
    'bomba-no-arranca-condensador',
    'tierra-de-proteccion-puesta-a-tierra',
    'caida-de-tension-cable-largo',
  ]) {
    assert.match(html, new RegExp(`/guias/fallas/${guia}/`), `falta deriva a ${guia}`);
  }
  assert.match(html, /DIFERENCIAL/);
  assert.match(html, /ancho · botón TEST/);
  assert.match(html, /angostos · sin botón/);
  assert.match(html, /Fuentes y fecha de verificación/);
  assert.match(html, /22 de diciembre de 2026/);
});

test('enlazado desde home, hub fallas, guías, mapa y buscador con sinónimos', () => {
  assert.match(leer('index.html'), /href="\/diagnostico\/"/);
  assert.match(leer('guias/fallas/index.html'), /href="\/diagnostico\/"/);
  assert.match(leer('guias/index.html'), /href="\/diagnostico\/"/);
  assert.match(leer('mapa-del-sitio/index.html'), /href="\/diagnostico\/"/);
  // El índice del buscador se sirve en /indice-busqueda.json (Opus 25 dic).
  assert.match(leer('indice-busqueda.json'), /diagnostico que te pasa falla problema salta diferencial/);
  assert.match(leer('indice-busqueda.json'), /sin luz parte casa corte total toda casa distribuidora cosquilleo/);
});

test('Sol conoce la página: ChatSol y allowlist del proxy', () => {
  const chat = leerSrc('src/components/ChatSol.astro');
  assert.match(chat, /'\/diagnostico\/': \{/);
  const sol = leerSrc('functions/api/sol-paginas.js');
  assert.match(sol, /'\/diagnostico\/': \{/);
  assert.match(sol, /Bomberos 132/);
  // La página construida lleva el widget con su ruta.
  assert.match(leer('diagnostico/index.html'), /id="sol-chat"/);
});

test('sin voseo en la página nueva', () => {
  const html = leer('diagnostico/index.html');
  assert.doesNotMatch(html, /tenés|pasame|avisame|querés|tocá /);
});
