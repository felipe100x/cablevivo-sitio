// calculadora-scroll-independiente.test.cjs — Scroll independiente del
// dibujo en las dos calculadoras (11 dic 2026, reporte del usuario) +
// más aire al dibujo (11 dic 2026, mismo reporte: «la imagen bien
// acotada y todo muy junto»).
// Se corre con: node --test tests/calculadora-scroll-independiente.test.cjs
// Regla: en escritorio (≥1100 px) el dibujo de cada calculadora dedicada
// baja por su cuenta (max-height + overflow-y: auto + overscroll-behavior:
// contain, sticky), mientras el formulario baja con la página; en móvil
// van apilados, con el scroll único de la página, sin cambios. El
// comportamiento real (rueda, sticky, medidas) se verifica con Playwright
// en calculadora-scroll-verificacion.py; aquí se fija el CSS y el marcado
// para que una regresión no pase en silencio.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..');
const leer = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');

const css = leer('src/styles/global.css');
// Bloque de escritorio lado a lado (P1-2, ≥1100 px): todo lo del scroll
// independiente vive ahí dentro y solo ahí.
const inicioEscritorio = css.indexOf('@media (min-width: 1100px)');
assert.ok(inicioEscritorio !== -1, 'falta el media query de 1100 px');
const bloqueEscritorio = css.slice(inicioEscritorio);
const antesEscritorio = css.slice(0, inicioEscritorio);

test('el dibujo tiene scroll propio en escritorio (las dos calculadoras)', () => {
  assert.match(bloqueEscritorio, /\.calculadora-lado > details\.diagrama-detalle \{[^}]*position: sticky; top: 0\.5rem;/);
  assert.match(bloqueEscritorio, /\.calculadora-lado > details\.diagrama-detalle \{[^}]*max-height: calc\(100dvh - 1rem\);/);
  assert.match(bloqueEscritorio, /\.calculadora-lado > details\.diagrama-detalle \{[^}]*overflow-y: auto;/);
  // Sin overscroll-behavior: contain: al llegar el dibujo a su tope, la
  // rueda sigue a la página (encadenamiento estándar); mientras al dibujo
  // le quede recorrido, la página no se mueve.
  assert.ok(!/details\.diagrama-detalle \{[^}]*overscroll-behavior: contain/.test(bloqueEscritorio),
    'el dibujo no debe bloquear el encadenamiento a la página en su tope');
});

test('el título del dibujo queda fijo arriba de su propio scroll', () => {
  assert.match(bloqueEscritorio, /\.calculadora-lado > details\.diagrama-detalle > summary \{[^}]*position: sticky; top: -1rem;/);
  // El summary compensa el relleno del panel (1rem 1,25rem) con los
  // mismos márgenes negativos: si no, queda una franja sin fondo.
  assert.match(bloqueEscritorio, /\.calculadora-lado > details\.diagrama-detalle > summary \{[^}]*margin: -1rem -1\.25rem 0;/);
});

test('más aire al dibujo: sección más ancha, panel con más relleno', () => {
  // Solo el lateral se ensancha (1020 → 1160 px): la incrustada en el
  // artículo sigue a 1020 px. Se mantiene 5fr/6fr (CSS crítico inline).
  assert.match(bloqueEscritorio, /\.calculadora-lado \{[^}]*width: min\(1160px, calc\(100vw - 2rem\)\);/);
  assert.match(bloqueEscritorio, /\.calculadora-lado > details\.diagrama-detalle \{[^}]*padding: 1rem 1\.25rem;/);
  assert.match(bloqueEscritorio, /\.calculadora-lado \.diagrama-caida, \.calculadora-lado \.casa-solar \{[^}]*margin-top: 0\.75rem;/);
  assert.match(bloqueEscritorio, /\.calculadora-lado \.diagrama-barra \{[^}]*margin-bottom: 1rem;/);
  assert.match(bloqueEscritorio, /\.calculadora-lado \.diagrama-visor \{[^}]*padding: 0\.75rem;/);
});

test('el scroll propio del dibujo no se aplica fuera de escritorio', () => {
  assert.ok(!/details\.diagrama-detalle \{[^}]*overflow-y: auto/.test(antesEscritorio),
    'el overflow del dibujo apareció fuera del bloque de escritorio');
});

test('las dos páginas dedicadas usan el panel lateral', () => {
  for (const pagina of [
    'src/pages/calculadoras/caida-de-tension/index.astro',
    'src/pages/calculadoras/cuantos-paneles-solares/index.astro',
  ]) {
    assert.match(leer(pagina), /panelLateral/, `${pagina} perdió panelLateral`);
  }
});

test('cada calculadora trae su dibujo como details.diagrama-detalle', () => {
  assert.match(leer('src/components/CalculadoraCaidaTension.astro'),
    /<details class="diagrama-detalle" id="explorar-dibujo" open>/);
  assert.match(leer('src/components/CalculadoraSolar.astro'),
    /<details class="diagrama-detalle" id="explorar-casa" open>/);
});

test('la calculadora incrustada en el artículo no usa panel lateral', () => {
  const articulo = leer('src/content/articulos/fallas/caida-de-tension-cable-largo.mdx');
  assert.ok(!articulo.includes('panelLateral'),
    'el artículo no debe heredar el layout lateral ni el scroll propio');
});
