// Tests de las decisiones de diseño del equipo — 9 dic 2026.
// Paleta final grafito+amarillo+cobre (sin azul), veto a bento y
// scrollytelling mantenido, botón con el resultado omitido.
// Método de la casa: cada test fija la decisión con su motivo.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { test } = require('node:test');

const RAIZ = path.join(__dirname, '..');
const DIST = path.join(RAIZ, 'dist');
const leer = (rel) => fs.readFileSync(path.join(DIST, rel), 'utf8');
const leerSrc = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');

const CALC_CAIDA = 'calculadoras/caida-de-tension/index.html';
const CALC_SOLAR = 'calculadoras/cuantos-paneles-solares/index.html';
const ART_CAIDA = 'guias/fallas/caida-de-tension-cable-largo/index.html';
const ART_SOLAR = 'guias/energia-solar/cuantos-paneles-solares-necesito-para-una-casa/index.html';

// Sin azul ni naranja fuera de marca en el CSS vivo: el azul solo queda
// en comentarios históricos («antes azul #1D4ED8»). Los valores vivos
// (#1D4ED8, #1E40AF, #60A5FA, #06B6D4, #EA580C, #075985, #0C4A6E) no
// aparecen en ninguna regla. Se verifica quitando los comentarios.
function cssSinComentarios() {
  return leerSrc('src/styles/global.css').replace(/\/\*[\s\S]*?\*\//g, '');
}

test('D9-1: paleta final sin azul — ningún valor azul/naranja en el CSS vivo', () => {
  const css = cssSinComentarios();
  for (const hex of ['#1d4ed8', '#1e40af', '#60a5fa', '#06b6d4', '#ea580c', '#075985', '#0c4a6e']) {
    assert.doesNotMatch(css, new RegExp(hex, 'i'), 'queda azul/naranja vivo: ' + hex);
  }
  assert.doesNotMatch(css, /--accent-amber/, 'el token ámbar se renombró a cobre');
  assert.doesNotMatch(css, /--link: #1d4ed8/i, 'el hover ya no es azul');
});

test('D9-2: tokens de la paleta final — hover cobre oscuro, foco cobre, acento cobre', () => {
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /--link: #5c341e;/);
  assert.match(css, /--focus: #c8752d;/);
  assert.match(css, /--acento-cobre: #c8752d;/);
  assert.match(css, /--link-text: #8a4d12;/);
  const tokens = leerSrc('src/styles/tokens.md');
  assert.match(tokens, /Paleta final \(decisión de diseño del equipo, 9 dic 2026\)/);
  assert.match(tokens, /`--link` \| `#5C341E`/);
  assert.match(tokens, /`--focus` \| `#C8752D`/);
});

test('D9-3: diagramas en paleta de marca — hilos y voluta cobre, paneles grafito con celdas amarillas, ventanas gris claro', () => {
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.tablero-hilo-cobre \{ stroke: #c8752d;/);
  assert.doesNotMatch(css, /\.tablero-hilo-azul/);
  assert.match(css, /\.bomba-voluta \{ fill: #b85f3c; stroke: #8a4d12;/); // redibujo 18 dic 2026: cobre sobrio, paleta anterior derogada por Felipe
  assert.match(css, /\.diagrama-popover \{[^}]*border: 2px solid #c8752d;/);
  assert.match(css, /\.sol \{ fill: #ffd400; stroke: #c8752d;/);
  assert.match(css, /\.rayo \{ stroke: #c8752d;/);
  assert.match(css, /\.casa-panel \{ fill: #243f49;/); // redibujo 18 dic 2026: panel petróleo (estudio GPT)
  assert.match(css, /\.casa-panel\.seleccionado \{[^}]*fill: #2e5563;/); // redibujo 18 dic 2026: seleccionado sin bloque naranja
  assert.match(css, /\.casa-celda \{ stroke: #779098;/); // redibujo 18 dic 2026: celdas sutiles
  assert.match(css, /\.ventana \{ fill: #cfdde2; stroke: #7a8a90;/); // redibujo 18 dic 2026: vidrio celeste suave
  assert.match(css, /\.resultado-enlace \{[^}]*color: var\(--marca-amarillo\);/);
  // Enlaces del resultado (panel oscuro): amarillo de marca, no azul
  // claro #93C5FD; el hover es ámbar claro, visible sobre grafito.
  assert.match(css, /\.resultado a \{ color: var\(--marca-amarillo\); \}/);
  assert.match(css, /\.resultado-enlace:hover \{ color: var\(--acento-calido-claro\); \}/);
  // PERO en el aviso (fondo claro #fef2f2) el amarillo daba 1,37:1
  // (Lighthouse color-contrast 0, auditoría técnica 10 dic 2026):
  // ahí manda el cobre del sistema de enlaces (6,37:1 / 10,21:1).
  assert.match(css, /\.resultado \.aviso \.resultado-enlace \{ color: var\(--link-text\); \}/);
  assert.match(css, /\.resultado \.aviso \.resultado-enlace:hover \{ color: var\(--link\); \}/);
  assert.doesNotMatch(css, /#93c5fd/i);
  // Foco cobre en el halo de las partes del diagrama (antes azul).
  assert.match(css, /drop-shadow\(0 0 6px rgba\(200, 117, 45, 0\.55\)\)/);
  // Gráfico junio vs. enero del artículo solar: barras grafito, línea cobre.
  const solar = leerSrc('src/content/articulos/energia-solar/cuantos-paneles-solares-necesito-para-una-casa.mdx');
  // Relieve 18 dic 2026: gradiente petróleo en vez de grafito plano.
  assert.match(solar, /<rect x="150" y="243\.6" width="110" height="36\.4" fill="url\(#barra-solar\)" \/>/);
  assert.match(solar, /<rect x="380" y="198\.9" width="110" height="81\.1" fill="url\(#barra-solar\)" \/>/);
  assert.match(solar, /<line x1="48" y1="40" x2="608" y2="40" stroke="#c8752d"/);
  assert.doesNotMatch(solar, /#1d4ed8|#ea580c/i);
});

test('D9-4: tarjetas de categoría en /guias/ — cobre para Fallas, amarillo para Energía solar (sin azul)', () => {
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.tarjeta-acento-cobre \{ border-left: 4px solid var\(--acento-cobre\); \}/);
  assert.match(css, /\.tarjeta-acento-amarillo \{ border-left: 4px solid var\(--marca-amarillo\); \}/);
  assert.doesNotMatch(css, /\.tarjeta-acento-ambar/);
  assert.doesNotMatch(css, /\.tarjeta-acento-azul/);
  const guias = leer('guias/index.html');
  assert.match(guias, /tarjeta-acento-cobre/);
  assert.match(guias, /tarjeta-acento-amarillo/);
  assert.doesNotMatch(guias, /tarjeta-acento-ambar|tarjeta-acento-azul/);
});

test('D9-5: veto a bento grid y scrollytelling mantenido y documentado (re-evaluación 9 dic 2026)', () => {
  const tokens = leerSrc('src/styles/tokens.md');
  assert.match(tokens, /Sin scrollytelling/);
  assert.match(tokens, /el veto del estudio del 5 dic 2026 se re-evaluó el/);
  assert.match(tokens, /9 dic 2026/);
  assert.match(tokens, /sin bento/);
  // Ningún bento ni scrollytelling en el sitio: ni grid de mosaico en
  // la home ni observador de scroll en los artículos (salvo los
  // contadores que ya existían, que no son scrollytelling).
  const home = leer('index.html');
  assert.doesNotMatch(home, /bento/i);
  const artCaida = leer(ART_CAIDA);
  assert.doesNotMatch(artCaida, /scrollytelling|data-scroll/i);
});

test('D9-6: botón con el resultado omitido en las 4 páginas con calculadora (dedicadas + artículos)', () => {
  for (const rel of [CALC_CAIDA, CALC_SOLAR, ART_CAIDA, ART_SOLAR]) {
    const html = leer(rel);
    assert.doesNotMatch(html, /btn-ver-resultado/, rel);
    assert.doesNotMatch(html, /ver-resultado/, rel);
    assert.doesNotMatch(html, /Calcular mi caída de tensión ↓|Calcular mis paneles solares ↓/, rel);
    assert.doesNotMatch(html, /este botón solo te lleva hasta él/, rel);
  }
  // El resultado y «Copiar mi resultado» siguen en ambas calculadoras.
  assert.match(leer(CALC_CAIDA), /id="calc-resultado"/);
  assert.match(leer(CALC_SOLAR), /id="solar-resultado-titulo"/);
  assert.match(leer(CALC_CAIDA), /id="calc-copiar">Copiar mi resultado</);
  assert.match(leer(CALC_SOLAR), /id="solar-copiar">Copiar mi resultado</);
  // La validación sigue corriendo en cada input en ambas UI.
  for (const js of ['public/js/calculadora-ui.js', 'public/js/calculadora-solar-ui.js']) {
    const src = leerSrc(js);
    assert.ok((src.match(/mostrarErrores\(errores\)/g) || []).length >= 2, js + ': la validación sigue sin el botón');
    assert.doesNotMatch(src, /btnVer|ver-resultado/, js + ': no queda handler del botón');
  }
});

// D9-7 (corrección tras el voto GPT v1, 9 dic 2026): los SVG estáticos
// de public/img/ son los que se ven en la home y en /calculadoras/
// (el hero y las tarjetas usan <img src="/img/...">, no el componente
// Astro). El inventario de hex de la decisión 1 solo cubrió src/ y los
// dejó con azul vivo: voluta e hilo azules en el hero. Ahora espejan la
// paleta de los componentes: hilo y voluta cobre, buje cobre oscuro,
// anillo cobre claro, paneles grafito con celdas amarillas, ventana gris
// claro, sol amarillo con rayos cobre, halo cobre.
test('D9-7: SVG estáticos de public/img/ en paleta final (sin azul ni naranja)', () => {
  const AZULES = ['#1d4ed8', '#1e40af', '#60a5fa', '#06b6d4', '#ea580c', '#075985', '#0c4a6e'];
  for (const rel of ['public/img/diagrama-caida.svg', 'public/img/casa-solar.svg']) {
    const svg = leerSrc(rel);
    for (const hex of AZULES) {
      assert.doesNotMatch(svg, new RegExp(hex, 'i'), rel + ': queda azul/naranja vivo: ' + hex);
    }
    assert.doesNotMatch(svg, /rgba\(29, 78, 216/, rel + ': queda halo azul');
    assert.doesNotMatch(svg, /hilo-azul/, rel + ': queda la clase hilo-azul');
  }
  // CAMBIO 18 dic 2026 (orden de Felipe: miniaturas pequeñas y sin
  // relieve; regla de paleta sin azul derogada el mismo día): los SVG
  // son lienzos horizontales 320×140 propios con gradientes petróleo/
  // cobre, sombra de apoyo y terminales; sin bloque naranja.
  const diagrama = leerSrc('public/img/diagrama-caida.svg');
  assert.match(diagrama, /viewBox="0 0 320 140" width="320" height="140"/);
  assert.match(diagrama, /radialGradient id="voluta"/);
  assert.match(diagrama, /ΔU 11,0 V \(5,0 %\)/);
  const casa = leerSrc('public/img/casa-solar.svg');
  assert.match(casa, /viewBox="0 0 320 140" width="320" height="140"/);
  assert.match(casa, /linearGradient id="panel"/);
  assert.doesNotMatch(casa, /#ea580c|seleccionado/i);
  // Los SVG estáticos son los que se sirven en la home y /calculadoras/.
  assert.match(leer('index.html'), /\/img\/diagrama-caida\.svg/);
  assert.match(leer('index.html'), /\/img\/casa-solar\.svg/);
});

// D9-8 (misma corrección): la hoja XSL del feed RSS también es una vista
// del sitio (el feed se ve como página en el navegador). Su borde naranja
// y sus enlaces azules pasan a cobre; el enlace usa el cobre oscuro
// legible sobre blanco, igual que --link.
test('D9-8: hoja XSL del RSS en paleta final (sin azul ni naranja)', () => {
  const xsl = leerSrc('public/rss.xsl');
  assert.doesNotMatch(xsl, /#1d4ed8|#ea580c/i);
  assert.match(xsl, /h1 \{ border-left: 4px solid #c8752d;/);
  assert.match(xsl, /a \{ color: #5c341e; \}/);
});
