// sitio-completitud.test.cjs — Tests de completitud del sitio CABLE VIVO.
// Se corre con: node --test tests/sitio-completitud.test.cjs
// Requiere haber corrido antes `npm run build` (lee dist/).
// Cubre (consenso GPT + Gemini 5 dic 2026, 2–0): desplegable «Guías»,
// aria-current, footer en 3 bloques con iconos, favicon, 404, breadcrumbs
// en todas las páginas salvo home, y §2 v7 del artículo SIN CAMBIOS.
// Sin test verde, el cambio no se da por listo.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const RAIZ = path.join(__dirname, '..');
const DIST = path.join(RAIZ, 'dist');
const leer = (rel) => fs.readFileSync(path.join(DIST, rel), 'utf8');
const existe = (rel) => fs.existsSync(path.join(DIST, rel));

// md5 del texto visible del §2 v7, medido 5 dic 2026 antes de tocar el
// diseño (extracción: sin frontmatter, sin imports, sin componentes
// incrustados, sin tags HTML). Si cambia una palabra, este test cae.
const MD5_V7 = 'f870d8c12990fe45ec8f89f2d7e44f2d';
const textoVisibleV7 = () => {
  let src = fs.readFileSync(
    path.join(RAIZ, 'src/content/articulos/fallas/caida-de-tension-cable-largo.mdx'),
    'utf8',
  );
  let body = src.replace(/^---.*?---\n/s, '');
  body = body.replace(/^import .*\n/gm, '');
  body = body.replace(/<(CalculadoraCaidaTension|Toc|DiagramaCircuito|ChannelCard)[^>]*\/>/g, '');
  const texto = body.replace(/<[^>]+>/g, '').replace(/\n{3,}/g, '\n\n').trim();
  return texto;
};

test('D1: el §2 v7 del artículo no cambió ni una palabra (md5)', () => {
  const md5 = crypto.createHash('md5').update(textoVisibleV7(), 'utf8').digest('hex');
  assert.equal(md5, MD5_V7);
});

// D1b (6 dic 2026, publicación solar): mismo método que D1, sobre la
// solar. md5 del texto visible del .mdx publicado (incluye el botón a la
// calculadora, como D1 incluye el de la pieza 1). El §2 publicado es la
// v7 + corrección de tarifas 6 dic 2026 (neto/neto $203,49 / $110,46,
// 54,3%, atribuido al pliego Enel de octubre de 2026 — corrección del
// hallazgo GPT, que rechazó atribuirlo al pliego de diciembre sin haberlo
// leído directamente), «Siguiente paso» y 5 recortes sin cambio de
// sentido: 1.997 palabras. Si cambia una palabra, este test cae.
const MD5_SOLAR = '18a4544de720417a234ce045a3c8df70';
const textoVisibleSolar = () => {
  let src = fs.readFileSync(
    path.join(RAIZ, 'src/content/articulos/energia-solar/cuantos-paneles-solares-necesito-para-una-casa.mdx'),
    'utf8',
  );
  let body = src.replace(/^---.*?---\n/s, '');
  body = body.replace(/^import .*\n/gm, '');
  body = body.replace(/<Toc items=\{.*?\} \/>/g, '');
  body = body.replace(/<(CalculadoraCaidaTension|Toc|DiagramaCircuito|ChannelCard)[^>]*\/>/g, '');
  const texto = body.replace(/<[^>]+>/g, '').replace(/\n{3,}/g, '\n\n').trim();
  return texto;
};

test('D1b: el §2 solar publicado no cambió ni una palabra (md5)', () => {
  const md5 = crypto.createHash('md5').update(textoVisibleSolar(), 'utf8').digest('hex');
  assert.equal(md5, MD5_SOLAR);
  assert.match(textoVisibleSolar(), /203,49 neto/);
  assert.doesNotMatch(textoVisibleSolar(), /242,20/);
});

test('D2: home tiene desplegable Guías con solo páginas publicadas', () => {
  const html = leer('index.html');
  assert.match(html, /<details class="nav-grupo">/);
  assert.match(html, /<summary[^>]*>\s*Guías/);
  assert.match(html, /href="\/guias\/"/);
  assert.match(html, /href="\/guias\/fallas\/"/);
  assert.match(html, /href="\/guias\/energia-solar\/"/);
  // Nada de secciones futuras en el menú (la palabra «componentes» sí puede
  // aparecer en el texto de la home; lo que no puede haber es el enlace).
  assert.doesNotMatch(html, /href="\/guias\/(componentes|plc-automatizacion)\//);
});

test('D3: aria-current="page" marca la página exacta (Sobre y Fallas)', () => {
  const sobre = leer('sobre/index.html');
  assert.match(sobre, /<a href="\/sobre\/" aria-current="page">Sobre<\/a>/);
  const fallas = leer('guias/fallas/index.html');
  assert.match(fallas, /<a href="\/guias\/fallas\/" aria-current="page">Fallas<\/a>/);
  const home = leer('index.html');
  assert.doesNotMatch(home, /aria-current="page"/);
});

test('D4: footer en 3 bloques con canal, RSS y mapa del sitio', () => {
  const html = leer('index.html');
  assert.match(html, /Navegación/);
  assert.match(html, /Canal y recursos/);
  assert.match(html, /https:\/\/www\.youtube\.com\/@cablevivo/);
  // Bug 6 dic 2026 (usuario): el feed «sigue sin llevar a nada». El enlace
  // visible «Feed RSS» lleva ahora a la página HTML /feed/ (legible en
  // cualquier navegador, tenga o no XSLT); el archivo /rss.xml sigue intacto
  // para lectores (D4c) y se enlaza desde /feed/ (D4d). El autodiscovery NO
  // existía en BaseHead (la consulta GPT+Gemini lo asumió): se añadió el
  // 6 dic 2026 para que los lectores encuentren /rss.xml.
  assert.match(html, /href="\/feed\/"/);
  assert.match(html, /<link[^>]*rel="alternate"[^>]*href="\/rss\.xml"/);
  // Bug 5 dic 2026 (usuario): «Mapa del sitio» llevaba al sitemap XML sin
  // formato y parecía no llevar a nada. Ahora apunta a la página legible
  // /mapa-del-sitio/; el XML para buscadores sigue en /sitemap-index.xml
  // y se enlaza desde esa página.
  assert.match(html, /href="\/mapa-del-sitio\/"/);
  assert.match(html, /© 2026 CABLE VIVO/);
  assert.match(html, /aria-hidden="true"/);
});

test('D4b: página /mapa-del-sitio/ legible: lista páginas, guías, artículos y calculadoras; enlaza el sitemap XML y el RSS', () => {
  assert.ok(existe('mapa-del-sitio/index.html'));
  const html = leer('mapa-del-sitio/index.html');
  assert.match(html, /<h1>Mapa del sitio<\/h1>/);
  assert.match(html, /href="\/guias\/fallas\/"/);
  assert.match(html, /href="\/guias\/energia-solar\/"/);
  assert.match(html, /href="\/calculadoras\/caida-de-tension\/"/);
  assert.match(html, /href="\/calculadoras\/cuantos-paneles-solares\/"/);
  assert.match(html, /href="\/sobre\/"/);
  assert.match(html, /href="\/guias\/fallas\/caida-de-tension-cable-largo\/"/);
  assert.match(html, /href="\/sitemap-index\.xml"/);
  assert.match(html, /href="\/rss\.xml"/);
});

test('D4c: el feed RSS lleva hoja XSL para verse como página legible (bug 5 dic 2026)', () => {
  assert.ok(existe('rss.xsl'));
  const rss = leer('rss.xml');
  assert.match(rss, /<\?xml-stylesheet href="\/rss\.xsl" type="text\/xsl"\?>/);
  const xsl = leer('rss.xsl');
  assert.match(xsl, /<xsl:stylesheet/);
  assert.match(xsl, /Este es el feed RSS del sitio/);
});

test('D4d: página /feed/ legible (bug 6 dic 2026): lista artículos, explica cómo suscribirse y enlaza el XML', () => {
  assert.ok(existe('feed/index.html'));
  const html = leer('feed/index.html');
  assert.match(html, /<h1>Feed RSS<\/h1>/);
  assert.match(html, /cablevivo\.cl\/rss\.xml/);
  assert.match(html, /href="\/rss\.xml"/);
  assert.match(html, /Caída de tensión: el cable es el culpable/);
  assert.match(html, /href="\/guias\/fallas\/caida-de-tension-cable-largo\/"/);
  assert.match(html, /lector de feeds/);
});

test('D5: favicon SVG declarado; ICO y apple-touch NO declarados (pendiente)', () => {
  // El conector GitHub no sube binarios (push-files rechaza UTF-8 inválido;
  // create_or_update_file guarda el base64 como texto). Hasta subirlos por
  // la web de GitHub, solo se declara el SVG (válido, en el repo por snapshot).
  const html = leer('index.html');
  assert.match(html, /rel="icon" type="image\/svg\+xml" href="\/favicon\.svg"/);
  // Solo enlaces <link>: el comentario de BaseHead menciona los nombres.
  assert.doesNotMatch(html, /<link[^>]*favicon\.ico/);
  assert.doesNotMatch(html, /<link[^>]*apple-touch-icon/);
  assert.ok(existe('favicon.svg'));
});

test('D6: página 404 con noindex y enlaces de rescate', () => {
  assert.ok(existe('404.html'));
  const html = leer('404.html');
  assert.match(html, /noindex/);
  assert.match(html, /No encontramos esta página/);
  assert.match(html, /href="\/"/);
  assert.match(html, /href="\/guias\/fallas\/"/);
  assert.match(html, /href="\/calculadoras\/caida-de-tension\/"/);
});

test('D7: breadcrumbs + BreadcrumbList en sección, calculadora y Sobre; no en home', () => {
  for (const rel of [
    'guias/index.html',
    'guias/fallas/index.html',
    'guias/energia-solar/index.html',
    'calculadoras/index.html',
    'sobre/index.html',
  ]) {
    const html = leer(rel);
    assert.match(html, /aria-label="Migas de pan"/, rel);
    assert.match(html, /"@type":"BreadcrumbList"/, rel);
  }
  assert.doesNotMatch(leer('index.html'), /Migas de pan/);
  // La calculadora dedicada y los artículos ya tenían migas: siguen ahí.
  assert.match(leer('calculadoras/caida-de-tension/index.html'), /aria-label="Migas de pan"/);
  assert.match(
    leer('guias/fallas/caida-de-tension-cable-largo/index.html'),
    /aria-label="Migas de pan"/,
  );
  assert.match(
    leer('guias/energia-solar/cuantos-paneles-solares-necesito-para-una-casa/index.html'),
    /aria-label="Migas de pan"/,
  );
});

test('D8: Sobre enlaza al canal de YouTube', () => {
  assert.match(leer('sobre/index.html'), /https:\/\/www\.youtube\.com\/@cablevivo/);
});

test('D9: sin enlaces a páginas futuras ni a videos inventados', () => {
  const paginas = [
    'index.html',
    'guias/index.html',
    'guias/fallas/index.html',
    'guias/energia-solar/index.html',
    'guias/energia-solar/cuantos-paneles-solares-necesito-para-una-casa/index.html',
    'calculadoras/index.html',
    'sobre/index.html',
    '404.html',
  ];
  for (const rel of paginas) {
    const html = leer(rel);
    assert.doesNotMatch(html, /\/guias\/componentes\/|\/guias\/plc-automatizacion\//, rel);
    assert.doesNotMatch(html, /youtube\.com\/watch|youtu\.be\//, rel);
  }
});

test('D10a: artículo solar lleva la meta M9 adoptada (videos 7–12, pista 2); título T1 sin cambio', () => {
  const html = leer('guias/energia-solar/cuantos-paneles-solares-necesito-para-una-casa/index.html');
  assert.match(
    html,
    /Cuántos paneles solares necesito para una casa en Chile: la cuenta con tu boleta en 3 pasos, qué es una hora sol pico y cuántos paneles caben en tu techo\./,
  );
  assert.match(html, /<title>¿Cuántos paneles solares necesito para una casa en Chile\?<\/title>/);
});

test('D10b: página solar lleva la CTA vanilla (videos 7–12, pista 7); 0 JS nuevo, enlaces existentes', () => {
  const html = leer('calculadoras/cuantos-paneles-solares/index.html');
  assert.match(html, /id="cta-21st-primario"/);
  assert.match(html, /href="\/guias\/energia-solar\/cuantos-paneles-solares-necesito-para-una-casa\/"/);
  assert.match(html, /id="cta-21st-secundario"/);
  assert.match(html, /href="\/calculadoras\/"/);
  assert.match(html, /¿Ya sabes cuántos paneles necesitas\?/);
});
