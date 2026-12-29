// diseno-frente1-2026-12-08.test.cjs — Tests del frente 1 de diseño
// (sistema de diseño + chrome del sitio), 8 dic 2026.
// Se corre con: node --test tests/diseno-frente1-2026-12-08.test.cjs
// Requiere haber corrido antes `npm run build` (lee dist/ y src/).
// Cubre: tokens propios (P2-5), escala fluida Utopia (P2-6), CTA con
// colores de marca (P2-1), menú Guías como ítem (P3-3), cabecera fija en
// móvil + volver arriba (P3-4), skip-link + foco visible (repos §d),
// footer con logo y nombres completos (P2-4), tarjetas con recorte
// (P2-2) y botón de Sol en móvil + sin duplicado en escritorio (P0-2).
// Reglas duras del frente: $0, sin dependencias nuevas, sin binarios
// nuevos, sin tocar textos protegidos ni la lógica de las calculadoras.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..');
const DIST = path.join(RAIZ, 'dist');
const leer = (rel) => fs.readFileSync(path.join(DIST, rel), 'utf8');
const leerSrc = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');
const existeSrc = (rel) => fs.existsSync(path.join(RAIZ, rel));

const PAGINAS = [
  'index.html',
  'calculadoras/index.html',
  'calculadoras/caida-de-tension/index.html',
  'calculadoras/cuantos-paneles-solares/index.html',
  'guias/index.html',
  'guias/fallas/caida-de-tension-cable-largo/index.html',
  'guias/energia-solar/cuantos-paneles-solares-necesito-para-una-casa/index.html',
  'sobre/index.html',
  'feed/index.html',
  'mapa-del-sitio/index.html',
];

test('F1-1: tokens propios en CSS (método Primer, sin instalar nada)', () => {
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /--marca-grafito: #0b1f3a;/);
  assert.match(css, /--marca-amarillo: #d4a017;/);
  assert.match(css, /--marca-cobre: #d4a017;/);
  assert.match(css, /--marca-cobre-texto: #6b4f00;/);
  assert.match(css, /--space-4: 1rem;/);
  assert.ok(existeSrc('src/styles/tokens.md'), 'falta src/styles/tokens.md');
  const tokens = leerSrc('src/styles/tokens.md');
  assert.match(tokens, /#0B1F3A/i);
  assert.match(tokens, /#F5F1E8/i);
  assert.match(tokens, /#D4A017/i);
});

test('F1-2: escala fluida Utopia con clamp() para Inter; cuerpo 16→18 px, H1 paso mayor, H2 menor', () => {
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /--step-0: clamp\(1rem, 0\.94rem \+ 0\.31vw, 1\.13rem\);/);
  assert.match(css, /--step-4: clamp\(2\.07rem, 1\.83rem \+ 1\.22vw, 2\.75rem\);/);
  assert.match(css, /--step-2: clamp\(1\.44rem, 1\.31rem \+ 0\.62vw, 1\.76rem\);/);
  assert.match(css, /html \{[^}]*font-size: var\(--step-0\);/);
  assert.match(css, /h1 \{ font-size: var\(--step-4\);/);
  assert.match(css, /h2 \{ font-size: var\(--step-2\);/);
  assert.doesNotMatch(css, /h1 \{ font-size: clamp\(2rem, 4vw, 2\.5rem\)/);
});

test('F1-3: mono de sistema para fórmulas y resultados; sin woff2 nuevo', () => {
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /--fuente-mono: ui-monospace, SFMono-Regular, Menlo, Consolas, 'Liberation Mono', monospace;/);
  assert.match(css, /code, pre \{ font-family: var\(--fuente-mono\); \}/);
  // Sin archivos woff2 nuevos en public/fonts (solo el Inter latino que
  // ya estaba): una mono autoalojada queda pendiente de subida por el
  // Chrome del usuario.
  const fuentes = fs.readdirSync(path.join(RAIZ, 'public/fonts'));
  assert.deepEqual(fuentes, ['manrope-latin-wght-normal.woff2']);
});

test('F1-4: CTA con colores de marca; el azul deja de ser el color de acción', () => {
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /--cta: #0b1f3a;/);
  assert.match(css, /--cta-text: #d4a017;/);
  assert.doesNotMatch(css, /--cta: #1d4ed8;/);
  assert.match(css, /\.btn-primario:hover, button\[type="submit"\]:hover, \.btn:hover \{ background: #0b1f3a;/);
  // El cobre #D4A017 no se usa como color de TEXTO en el CSS global.
  // (El regex exige `color:` al inicio de la propiedad: los bordes
  // `border-right-color` / `border-left-color` de la flecha del popover
  // son cobre decorativo, no texto — 9 dic 2026, paleta final.)
  // 29 dic 2026: el dorado va solo sobre azul marino, nunca como texto sobre crema.
  const marca = leerSrc('src/styles/marca.css');
  assert.match(marca, /--cta: var\(--dorado\);/);
  assert.match(marca, /--cta-text: var\(--marino\);/);
  assert.doesNotMatch(marca, /[\s{;]color: var\(--dorado\)/);
});

test('F1-5: menú «Guías» como ítem, no como botón; targets de 48 px en móvil', () => {
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.nav-grupo summary \{[^}]*background: transparent;/);
  assert.match(css, /\.nav-grupo summary \{[^}]*border: 0;/);
  assert.match(css, /\.nav-menu > summary \{[^}]*min-height: 48px; min-width: 48px;/);
  assert.match(css, /\.nav-grupo summary \{[^}]*min-height: 48px; min-width: 48px;/);
});

test('F1-6: cabecera fija solo en móvil + botón «volver arriba»', () => {
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /@media \(max-width: 719px\) \{\s*\.site-header \{ position: sticky; top: 0;/);
  assert.match(css, /\.volver-arriba \{[^}]*position: fixed;/);
  assert.match(css, /\.volver-arriba \{[^}]*left: 1rem;/);
  const layout = leerSrc('src/layouts/Layout.astro');
  assert.match(layout, /<button type="button" class="volver-arriba" id="volver-arriba" aria-label="Volver arriba">↑ Arriba<\/button>/);
  // Auditoría de páginas 10 dic 2026 (hallazgo 5): en móvil el botón
  // aparece recién a los 1.200 px, para no tapar títulos a mitad de
  // página; en escritorio sigue a los 600 px.
  assert.match(layout, /max-width: 719px.*\? 1200 : 600/s);
  assert.match(layout, /window\.scrollY > umbral\(\)/);
  assert.match(layout, /prefers-reduced-motion/);
  for (const rel of PAGINAS) {
    assert.match(leer(rel), /id="volver-arriba"/, rel);
  }
});

test('F1-7: skip-link «Saltar al contenido» + foco visible en todas las páginas', () => {
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /:focus-visible \{ outline: 3px solid var\(--focus\);/);
  for (const rel of PAGINAS) {
    const html = leer(rel);
    assert.match(html, /<a class="skip-link" href="#contenido">Saltar al contenido<\/a>/, rel);
    assert.match(html, /<main id="contenido"/, rel);
  }
});

test('F1-8: footer con logo y nombres completos de las calculadoras', () => {
  const html = leer('index.html');
  assert.match(html, /<div class="footer-marca">/);
  assert.match(html, /<a href="\/"><img src="\/favicon\.svg\?v=2"[^>]*>CABLE VIVO<\/a>/);
  assert.match(html, /<a href="\/calculadoras\/caida-de-tension\/">Calculadora de caída de tensión<\/a>/);
  assert.match(html, /<a href="\/calculadoras\/cuantos-paneles-solares\/">Calculadora de paneles solares<\/a>/);
});

test('F1-9: tarjetas ilustradas por tema (rediseño 18 dic 2026, orden de Felipe: fuera iconos repetidos)', () => {
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.tarjeta-visual img \{ object-fit: contain;/);
  assert.match(css, /\.tarjeta-visual img\.tarjeta-recorte-tablero \{ object-position: left center; \}/);
  assert.match(css, /\.tarjeta-visual img\.tarjeta-recorte-paneles \{ object-position: center center; \}/);
  assert.match(css, /\.tarjeta--contactor \.tarjeta-visual/);
  assert.match(css, /\.tarjeta--paneles \.tarjeta-visual/);
  const home = leer('index.html');
  // Cada guía lleva su ilustración por tema, no el icono repetido.
  const fallas = leer('guias/fallas/index.html');
  assert.match(fallas, /<article class="tarjeta tarjeta--contactor">/);
  assert.match(fallas, /<article class="tarjeta tarjeta--diferencial">/);
  assert.doesNotMatch(home, /tarjeta-visual--chevron/);
  const componente = leerSrc('src/components/TarjetaContenido.astro');
  assert.match(componente, /recorte\?: 'tablero' \| 'paneles'/);
  assert.match(componente, /icono\?: 'rayo' \| 'sol' \| 'calculadora' \| 'guias' \| 'chevron'/);
});

test('F1-10: botón de Sol — píldora con texto visible en escritorio, círculo 56 px en móvil, con colores de marca, sin duplicado en escritorio (corrección coordinador 10 dic 2026)', () => {
  const comp = leerSrc('src/components/ChatSol.astro');
  assert.match(comp, /<span class="sol-boton-texto-corto sol-sr" aria-hidden="true">Sol<\/span>/);
  assert.match(comp, /\.sol-boton \{[^}]*background: #0b1f3a;[^}]*color: #d4a017;/);
  assert.match(comp, /\.sol-enviar-circulo \{[^}]*background: #0b1f3a;[^}]*color: #d4a017;/);
  assert.match(comp, /\.sol-user-msg \{[^}]*background: #0b1f3a;/);
  assert.doesNotMatch(comp, /\.sol-boton \{[^}]*background: #1d4ed8;/);
  // CORRECCIÓN DEL COORDINADOR (10 dic 2026): el encargo fija el botón
  // visible «☀ Pregúntale a Sol» en escritorio (píldora con el texto
  // visible, regla .sol-chat:not([open]) .sol-boton-texto); el círculo
  // solo-sol queda solo en móvil (56 px). La base sigue siendo el
  // círculo de 60 px.
  assert.match(comp, /\.sol-boton \{[^}]*width: 60px;[^}]*height: 60px;/);
  assert.match(comp, /\.sol-sr \{[^}]*position: absolute;/);
  assert.match(comp, /\.sol-chat:not\(\[open\]\) \.sol-boton-texto \{[^}]*position: static;/);
  // En escritorio con el panel abierto el botón pasa a «Cerrar chat»
  // (no hay dos «Pregúntale a Sol»); sigue siendo el <summary> nativo,
  // así que el cierre funciona sin JS.
  assert.match(comp, /\.sol-chat\[open\] \.sol-boton::after \{\s*content: "✕ Cerrar chat";/);
  assert.match(comp, /aria-label', chat\.open/);
});
