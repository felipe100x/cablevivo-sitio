// correccion-cls-2026-12-08.test.cjs — Tests del frente de corrección CLS
// (8 dic 2026). Se corre con:
//   node --test tests/correccion-cls-2026-12-08.test.cjs
// Requiere haber corrido antes `npm run build` (lee dist/ y src/).
// Cubre: formulario primero en el DOM (la causa raíz del CLS: el primer
// pintado ocurre antes de que el formulario exista y ningún CSS puede
// reordenar lo que aún no existe) + CSS crítico inline en <head> (lado
// a lado de escritorio y diagrama arriba en el artículo); sello clase A
// en las dos calculadoras (P1-5 pedía home Y calculadoras); botón de Sol
// compacto en escritorio y encogido al bajar, sin romper el cierre sin JS.
// La lógica de cálculo y las cifras no se tocan; el H1 «30 segundos»
// se sostiene por medición (resultado por defecto renderizado en el
// HTML, presente en ~0,1 s local), no por test.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..');
const DIST = path.join(RAIZ, 'dist');
const leer = (rel) => fs.readFileSync(path.join(DIST, rel), 'utf8');
const leerSrc = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');

const CALC_CAIDA = 'calculadoras/caida-de-tension/index.html';
const CALC_SOLAR = 'calculadoras/cuantos-paneles-solares/index.html';
const HOME = 'index.html';

// ===== 1) Orden del DOM: el formulario va primero; el CSS solo reproduce el orden visual =====
test('C1: el formulario va ANTES del diagrama en el DOM (la causa raíz del CLS)', () => {
  // Antes el diagrama iba primero y en carga fría el primer pintado lo
  // mostraba arriba y saltaba ~6.000 px al parsearse el formulario
  // (CLS 0,79): ningún CSS puede reordenar lo que aún no existe en el DOM.
  for (const [pagina, formId, detId] of [
    [CALC_CAIDA, 'calc-form', 'explorar-dibujo'],
    [CALC_SOLAR, 'solar-form', 'explorar-casa'],
  ]) {
    const html = leer(pagina);
    assert.ok(html.indexOf(`id="${formId}"`) < html.indexOf(`id="${detId}"`),
      `en ${pagina} el formulario debe ir antes del diagrama en el DOM`);
  }
  // La intro sigue tras el diagrama (mismo orden relativo que antes) y
  // lleva la clase que usa la restauración del artículo.
  for (const pagina of [CALC_CAIDA, CALC_SOLAR]) {
    const html = leer(pagina);
    assert.match(html, /<p class="calc-intro">/);
  }
  // El reorden móvil por order SE ELIMINÓ: el DOM ya manda. No debe
  // quedar ningún `#calc-form { order: -1 }` ni en global.css ni inline.
  const css = leerSrc('src/styles/global.css');
  const baseHead = leerSrc('src/components/BaseHead.astro');
  assert.doesNotMatch(css, /\.calculadora > #calc-form/);
  assert.doesNotMatch(css, /\.calculadora > #solar-form/);
  assert.doesNotMatch(baseHead, /\.calculadora > #calc-form/);
  assert.doesNotMatch(baseHead, /@media \(max-width: 719px\)\s*\{[^}]*\.calculadora\s*\{\s*display:\s*flex/);
});

test('C2: CSS crítico inline en <head> (grid de escritorio + diagrama arriba en el artículo), antes del CSS externo', () => {
  for (const pagina of [CALC_CAIDA, CALC_SOLAR, HOME]) {
    const html = leer(pagina);
    const head = html.slice(0, html.indexOf('</head>'));
    const m = head.match(/<style>([\s\S]*?)<\/style>/);
    assert.ok(m, 'falta el <style> inline en el head de ' + pagina);
    const critico = m[1];
    // Lado a lado de escritorio (el DOM ya no lo resuelve solo).
    assert.match(critico, /@media \(min-width: 1100px\)\s*\{[^}]*\.calculadora-lado\s*\{\s*display:\s*grid;/);
    assert.match(critico, /\.calculadora-lado > form\s*\{\s*grid-column:\s*2;\s*grid-row:\s*1 \/ span 10;/);
    // Restauración del artículo: diagrama arriba en escritorio.
    assert.match(critico, /\.calculadora:not\(\.calculadora-lado\) > details\.diagrama-detalle/);
    assert.match(critico, /\.calculadora:not\(\.calculadora-lado\) > p\.calc-intro/);
    // El inline va ANTES del <link rel="stylesheet">.
    const posStyle = head.indexOf('<style>');
    const posLink = head.indexOf('rel="stylesheet"');
    assert.ok(posStyle > -1 && posLink > -1 && posStyle < posLink,
      'el <style> crítico debe ir antes del <link> del CSS en ' + pagina);
  }
  // La copia inline y global.css dicen lo mismo (fuente única).
  const css = leerSrc('src/styles/global.css');
  const baseHead = leerSrc('src/components/BaseHead.astro');
  for (const regla of [
    /\.calculadora:not\(\.calculadora-lado\) > form \{ min-width: 0; \}/,
    /\.calculadora-lado > form \{ grid-column: 2; grid-row: 1 \/ span 10;/,
  ]) {
    assert.match(css, regla, 'falta la regla en global.css: ' + regla);
    assert.match(baseHead, regla, 'falta la regla en BaseHead.astro: ' + regla);
  }
  assert.match(css, /Orden del DOM \(corrección CLS 8 dic 2026/);
  assert.match(baseHead, /Fuente de\s+verdad:\s+src\/styles\/global\.css/);
});

// ===== 2) Sello clase A en las calculadoras =====
test('C3: sello «Instalador certificado SEC clase A» en las dos calculadoras, tras el H1', () => {
  const caida = leer(CALC_CAIDA);
  assert.match(caida, /<h1>Calcula la caída de tensión en 30 segundos<\/h1>/);
  assert.match(caida, /<p class="hero-sello">✓ Instalador certificado SEC clase A<\/p>/);
  assert.ok(caida.indexOf('Calcula la caída de tensión en 30 segundos') < caida.indexOf('Instalador certificado SEC clase A'));
  assert.ok(caida.indexOf('Instalador certificado SEC clase A') < caida.indexOf('id="calculadora"'));
  const solar = leer(CALC_SOLAR);
  assert.match(solar, /<h1>Calcula cuántos paneles solares necesita tu casa<\/h1>/);
  assert.match(solar, /<p class="hero-sello">✓ Instalador certificado SEC clase A<\/p>/);
  assert.ok(solar.indexOf('Calcula cuántos paneles solares necesita tu casa') < solar.indexOf('Instalador certificado SEC clase A'));
  assert.ok(solar.indexOf('Instalador certificado SEC clase A') < solar.indexOf('id="calculadora-solar"'));
  // El sello es el mismo de la home (misma clase, mismo texto).
  const home = leer(HOME);
  assert.match(home, /<p class="hero-sello">✓ Instalador certificado SEC clase A<\/p>/);
});

// ===== 3) Botón de Sol: compacto y encogido al bajar, cierre sin JS intacto =====
test('C4: botón de Sol compacto en todos los anchos («☀ Sol», ~79×45 px)', () => {
  const sol = leerSrc('src/components/ChatSol.astro');
  // Tamaño compacto en la regla base (ya no solo en móvil).
  assert.match(sol, /\.sol-boton \{[\s\S]*?padding: 0\.6rem 0\.9rem;/);
  assert.match(sol, /\.sol-boton \{[\s\S]*?font-size: 1rem;/);
  // Texto corto visible y texto largo oculto por defecto.
  assert.match(sol, /\.sol-boton-texto \{ display: none; \}/);
  assert.match(sol, /\.sol-boton-texto-corto \{ display: inline; \}/);
  // Con el panel abierto en escritorio sigue siendo «✕ Cerrar chat».
  assert.match(sol, /\.sol-chat\[open\] \.sol-boton::after \{\s*content: "✕ Cerrar chat";/);
});

test('C5: al bajar, el botón se encoge a solo el sol (48 px); sin JS nunca se encoge', () => {
  const sol = leerSrc('src/components/ChatSol.astro');
  // CSS: solo con el panel cerrado, solo el sol, padding de 48 px.
  assert.match(sol, /\.sol-chat:not\(\[open\]\)\.sol-compacto \.sol-boton \{ padding: 0\.9rem; \}/);
  assert.match(sol, /\.sol-chat:not\(\[open\]\)\.sol-compacto \.sol-boton-texto-corto \{ display: none; \}/);
  // JS: la clase se pone al bajar de 600 px, con listener pasivo.
  assert.match(sol, /classList\.toggle\('sol-compacto', window\.scrollY > 600\)/);
  assert.match(sol, /window\.addEventListener\('scroll', compactar, \{ passive: true \}\)/);
  // El cierre sin JS sigue siendo el <summary> nativo: el botón es un
  // summary, no se oculta jamás con display:none.
  assert.match(sol, /<summary class="sol-boton" aria-label="Abrir el chat con Sol/);
  assert.doesNotMatch(sol, /\.sol-boton \{[^}]*display:\s*none/);
  assert.doesNotMatch(sol, /\.sol-chat \{[^}]*display:\s*none/);
});

test('C6: el resultado por defecto sigue renderizado en el HTML (H1 «30 segundos» medido, no prometido)', () => {
  const caida = leer(CALC_CAIDA);
  assert.match(caida, /<strong>209,0 V<\/strong> a la carga/);
  assert.match(caida, /<strong>165,0 V<\/strong> a la carga/);
});
