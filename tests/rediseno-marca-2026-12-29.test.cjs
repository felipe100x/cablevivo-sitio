// Rediseño de marca (29 dic 2026, orden de Felipe: «cambiarla por
// completo»). Fija lo que no se debe perder: la marca, la captación y lo
// que la página NO puede prometer.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const RAIZ = path.join(__dirname, '..');
const leer = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');
const paginas = (dir = path.join(RAIZ, 'dist')) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? paginas(path.join(dir, e.name)) : e.name.endsWith('.html') ? [path.join(dir, e.name)] : []);
const servicios = leer('dist/servicios-electricos/index.html');

test('marca: tres colores, Manrope y superficies planas', () => {
  const css = leer('src/styles/marca.css');
  assert.match(css, /--marino: #0b1f3a;/);
  assert.match(css, /--crema: #f5f1e8;/);
  assert.match(css, /--dorado: #d4a017;/);
  assert.doesNotMatch(css + leer('src/styles/global.css'), /gradient\(/);
  assert.match(leer('src/styles/global.css'), /font-family: 'Manrope'/);
});

test('menús: un clic, uno a la vez, Escape y clic afuera', () => {
  const l = leer('src/layouts/Layout.astro');
  assert.equal((l.match(/<details class="nav-grupo" name="menu-principal">/g) || []).length, 3);
  assert.match(l, /e\.key !== 'Escape'/);
  assert.match(l, /querySelector\('summary'\)\.focus\(\)/);
});

test('captación: toda guía y herramienta ofrece cotizar la visita', () => {
  for (const f of paginas()) {
    const r = path.relative(path.join(RAIZ, 'dist'), f);
    if (/^(guias|calculadoras|diagnostico|lector-boleta|precio-kwh-por-comuna)/.test(r)) assert.match(fs.readFileSync(f, 'utf8'), /href="\/servicios-electricos\/#cot">Cotiza tu visita/, r);
  }
  assert.match(leer('dist/sitemap-0.xml'), /cablevivo\.cl\/servicios-electricos\//);
});

test('servicios: la visita se cotiza por distancia, sin precio publicado ni credenciales que no tenemos', () => {
  assert.match(servicios, /depende de la distancia y del trabajo/);
  assert.doesNotMatch(servicios.replace(/<script[\s\S]*?<\/script>/g, ''), /\$\s?\d/);
  assert.doesNotMatch(servicios, /mutual|F30|\bISL\b/i);
  assert.match(servicios, /rel="canonical" href="https:\/\/cablevivo\.cl\/servicios-electricos\/"/);
  assert.match(servicios, /src="\/js\/embudo\.js"/);
});

test('casa 3D: el contenido vive en el HTML y three.js solo se pide al acercarse', () => {
  const home = leer('dist/index.html');
  assert.equal((home.match(/class="c3-ficha"/g) || []).length, 7);
  assert.match(home, /src="\/img\/casa-3d\.webp"/);
  assert.doesNotMatch(home, /<script[^>]+src="[^"]*casa3d\./);
  assert.match(leer('src/components/Casa3D.astro'), /IntersectionObserver/);
  assert.match(leer('src/components/Casa3D.astro'), /saveData/);
});

test('embudo: cuenta el WhatsApp y el teléfono de servicios', () => {
  const js = leer('public/js/embudo.js');
  assert.match(js, /wa\.me\/56944069154/);
  assert.match(js, /'servicios'/);
  assert.match(leer('functions/api/embudo.js'), /'servicios'/);
});

test('contacto: un solo WhatsApp en todo el sitio y ningún enlace para llamar', () => {
  for (const f of paginas()) {
    const h = fs.readFileSync(f, 'utf8'); const r = path.relative(RAIZ, f);
    assert.doesNotMatch(h, /href="tel:/, r);
    assert.doesNotMatch(h, /40338277|4033 8277/, r);
  }
  for (const f of ['public/js/calculadora-ui.js', 'public/js/calculadora-solar-ui.js']) assert.match(leer(f), /wa\.me\/56944069154/);
  assert.match(leer('dist/index.html'), /class="wa-flotante"/);
});

test('casa 3D: gira sin tope, acerca y aleja, y no atrapa el desplazamiento', () => {
  const js = leer('src/scripts/casa3d.js');
  assert.match(js, /girar\(q\) \{ f\.giro \+= q;/);
  assert.match(js, /if \(!activo && !ev\.ctrlKey\) return;/);
  assert.match(js, /prefers-reduced-motion/);
  const c = leer('src/components/Casa3D.astro');
  for (const n of ['Acercar', 'Alejar', 'Girar a la izquierda', 'Girar a la derecha', 'Ver toda la casa', 'Ver de noche']) assert.ok(c.includes(n), n);
});
