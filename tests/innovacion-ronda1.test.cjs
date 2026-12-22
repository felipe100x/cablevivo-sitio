// Innovación ronda 1 (14 dic 2026): hero-tablero interactivo, promesa
// «haz la cuenta antes de gastar», progreso de lectura en guías y
// movimiento accesible. Sin librerías nuevas ni vetos rotos.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const leer = (rel) => fs.readFileSync(path.join(__dirname, '..', rel), 'utf8');

test('home integra la promesa sin cambiar H1 ni título', () => {
  const home = leer('dist/index.html');
  assert.match(home, /<title>CABLE VIVO: diagnóstico, calculadoras y boleta de luz en Chile<\/title>/);
  assert.match(home, /<h1[^>]*>Tu bomba no arranca: revisa el cable<\/h1>/);
  assert.match(home, /<p class="hero-promesa">Haz la cuenta antes de gastar\.<\/p>/);
  assert.match(home, /<h2 id="cta-final-titulo">Haz la cuenta antes de gastar<\/h2>/);
});

test('vista previa parte correcta sin JS y declara fórmula y supuestos', () => {
  const home = leer('dist/index.html');
  assert.match(home, /data-vista-previa/);
  assert.match(home, /Ejemplo: bomba de 10 A en marcha, tablero a 220 V\./);
  assert.match(home, /Caen 11,0 V \(5,0 %\): llegan 209,0 V\./);
  assert.match(home, /ΔU = 2 × largo × 0,0172 × 10 A ÷ sección/);
  assert.match(home, /El 3&nbsp;% es criterio de diseño, no una exigencia chilena/);
  assert.match(home, /type="range" min="10" max="150" step="5" value="80"/);
  assert.match(home, /data-vp-seccion="2\.5" aria-pressed="true"/);
});

test('guías llevan conductor de progreso y CSS respeta movimiento reducido', () => {
  const guia = leer('dist/guias/fallas/caida-de-tension-cable-largo/index.html');
  const css = leer('src/styles/global.css');
  assert.match(guia, /class="progreso-lectura" aria-hidden="true"/);
  assert.match(guia, /data-progreso-lectura/);
  assert.match(css, /\.progreso-lectura span \{/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{\s*\.vp-corriente, \.vp-pulso \{ animation: none !important; \}/);
});

test('la ronda no introduce bento, scrollytelling ni librerías de animación', () => {
  const home = leer('dist/index.html');
  const css = leer('src/styles/global.css');
  assert.doesNotMatch(home, /class="[^"]*(bento|scrollytelling)[^"]*"/i);
  assert.doesNotMatch(css, /\.(bento|scrollytelling)\b/i);
  assert.doesNotMatch(home, /gsap|framer-motion|three\.js/i);
});
