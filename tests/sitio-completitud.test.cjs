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
// md5 del texto visible del §2 v7. CAMBIO 7 dic 2026 (corrección
// auditoría continua r2, punto 6, extendido por el 2.º agente al artículo
// de caída): la CTA «Calcular mi caída de tensión ↓» → «Ir a la
// calculadora de caída de tensión» (la flecha ↓ se quita por coherencia
// con la solar; CORRECCIÓN 7 dic 2026, revisión GPT: en caída el enlace
// apunta a #calculadora EN LA MISMA PÁGINA, así que la flecha sí indicaba
// un desplazamiento interno y no engañaba. El texto nuevo sigue válido).
// Diff visible verificado: SOLO esa línea cambió; el resto del
// §2 sigue intacto. Precedente r1: el md5 cambia con motivo escrito.
// CAMBIO 7 dic 2026 (corrección total auditoría Espectador Aburrido):
// respuesta corta en llano (cos φ = 1 y supuestos explicados, arranque
// 50 A/165 V distinguido de marcha 10 A/209 V), se quita la etiqueta
// interna «APORTE APROBADO» (el gancho queda como texto normal), se quita
// la sección «Video» con texto interno, se agregan la lista para preparar
// la visita del instalador y las otras causas a descartar. Conteo
// canónico 1.999 → 2.129 (sobre el techo de 2.000 del PLAN §4 por los
// agregados ordenados; se anota, no se recorta contenido aprobado).
// CAMBIO 8 dic 2026 (cacería de bugs, B1): el ancla #aviso-orientativo
// estaba rota en la guía (la calculadora la enlaza pero la página no
// tenía el div): se agrega el mismo aviso de las páginas de
// calculadora, tras el componente. Conteo canónico 2.129 → 2.176.
// CAMBIO 8 dic 2026 (ronda 2 de correcciones, 2.ª auditoría): ítem 13
// (aclaración cos φ 0,85 junto al ejemplo), se quita la referencia
// interna «PLAN §5» del cuerpo y la mínima pasa a decir «solo en
// CAMBIO 8 dic 2026 (frente 2 de diseño, P1-4): la respuesta corta se
// acorta a 2–3 líneas con la cifra clave (121 → 51 palabras) y el
// diagrama de apertura sube antes del TOC. Conteo canónico 2.231 → 2.161
// (sobre el techo de 2.000 del PLAN §4; se anota, no se recorta
// contenido aprobado).
// CAMBIO 11 dic 2026 (auditoría completa, lote fusión): badge 1a
// «Sin registro · 30 segundos» → «Sin registro» (sin promesa de
// tiempo) y enlace B1 «equipo adecuado» a herramientas. Conteo
// canónico 2.161 → 2.158 (scripts/conteo-palabras.mjs). Nuevo md5
// medido con el mismo método.
const MD5_V7 = '421dbc5a6bd88bd37b5a11eafc283db6';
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
// md5 del texto visible del §2 solar. CAMBIO 7 dic 2026 (corrección
// auditoría continua r2): punto 1 (se quita la sección «Video» con
// contenido interno y la etiqueta «APORTE APROBADO»; la frase queda como
// consejo), punto 2 (pista «Desliza →» antes de las 2 tablas), punto 5
// (HSP expandido en el encabezado de la tabla por comuna + frase «las
// cifras de paneles son sin margen») y punto 6 (CTA → «Ir a la
// calculadora solar»). Diff visible verificado: SOLO esas líneas
// cambiaron; tarifas ($203,49 neto / 54,3 %) y resto intactos.
// CAMBIO 7 dic 2026 (corrección total auditoría Espectador Aburrido):
// «hora sol pico» explicada en llano en la respuesta corta, ejemplo de
// promedio con varias boletas + período no mensual en Paso 1, cómo
// consultar Maipú/cualquier comuna en el Explorador Solar, segunda cadena
// del Paso 2 en <details> «Ver la cuenta completa» (mismas cifras),
// lista de preguntas para comparar 3 cotizaciones y enlaces verificados
// SEC (TE4 y plataformas GDA) en «Lo que exige la norma». Conteo
// canónico 1.996 → 2.230 (sobre el techo de 2.000 del PLAN §4 por los
// agregados ordenados; se anota, no se recorta contenido aprobado).
// CAMBIO 8 dic 2026 (ronda 2 de correcciones, 2.ª auditoría): ítem 4
// (la fórmula del Paso 2 pasa al <details> «Ver la cuenta completa»
// junto a la segunda cadena; fuera queda la frase en llano «cada panel
// genera unos 69,6 kWh al mes» con sus supuestos; y «5 dejan margen
// para el invierno» se matiza: el margen es anual, en junio 5 paneles
// generan 227,7 kWh frente a 300 kWh de consumo). Conteo canónico
// 2.230 → 2.262 (sobre el techo de 2.000 del PLAN §4; se anota, no se
// recorta contenido aprobado). Nuevo md5 medido con el mismo método.
// CAMBIO 8 dic 2026 (frente 2 de diseño, P1-4/P3-2): la respuesta corta
// se acorta a 2–3 líneas con la cifra clave (88 → 41 palabras) y se
// agrega el diagrama blueprint de apertura (componente por código, sin
// palabras nuevas en el .mdx) y los contadores del gráfico (atributos
// en tags SVG, sin palabras nuevas). Conteo canónico 2.304 → 2.257
// (sobre el techo de 2.000 del PLAN §4; se anota, no se recorta
// contenido aprobado). Nuevo md5 medido con el mismo método
// (scripts/conteo-palabras.mjs).
// CAMBIO 10 dic 2026 (auditoría de páginas, hallazgo 3): en móvil la
// última columna de las tablas quedaba cortada; las dos columnas que
// importan van primero — en la tabla por comuna, Comuna + Paneles, y en
// la tabla rápida, Consumo + Con margen. Solo cambia el orden de las
// columnas; las cifras y las palabras son las mismas. Conteo canónico
// 2.257, sin cambio. Nuevo md5 medido con el mismo método
// (scripts/conteo-palabras.mjs).
// CAMBIO 11 dic 2026 (auditoría completa, datos vivos): tarifa solar
// $203,49 → $204,48 neto, distribución $25,02 → $26,01, «octubre» →
// «diciembre de 2026», 54% → 54,0% (pliego Enel diciembre 2026).
// Conteo canónico 2.257, sin cambio. Nuevo md5 medido con el mismo método.
// CAMBIO 18 dic 2026 (orden de Felipe: dibujos con relieve): el gráfico
// junio/enero gana gradiente, cara superior y sombra (solo tags SVG,
// sin palabras ni cifras nuevas; el md5 cambia por los saltos de línea
// que deja la extracción al quitar tags). Nuevo md5, mismo método.
// CAMBIO 20 dic 2026 (auditoría completa): encuadre 45,4 % en boleta
// (neto 54,0 % declarado) en la sección de norma; nuevo md5 medido.
const MD5_SOLAR = '136e4db8d51d9322648c8b526e5c426e';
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
  assert.match(textoVisibleSolar(), /204,48 neto/);
  assert.doesNotMatch(textoVisibleSolar(), /242,20/);
});

test('D2: home tiene desplegable Guías con solo páginas publicadas', () => {
  const html = leer('index.html');
  assert.match(html, /<details class="nav-grupo" name="menu-principal">/);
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
  assert.match(fallas, /<a href="\/guias\/fallas\/" aria-current="page">[\s\S]*?<strong>Fallas<\/strong>/);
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

test('D5: favicon SVG y apple-touch-icon declarados (binario ya en el repo)', () => {
  // Actualizado 22 dic 2026 (PWA): apple-touch-icon.png ya está en el repo
  // (subida de binarios b33bbc2), así que se declara; favicon.ico sigue
  // sin declararse porque el SVG cubre los navegadores modernos.
  const html = leer('index.html');
  assert.match(html, /rel="icon" type="image\/svg\+xml" href="\/favicon\.svg\?v=3"/);
  assert.doesNotMatch(html, /<link[^>]*favicon\.ico/);
  assert.match(html, /<link rel="apple-touch-icon" href="\/apple-touch-icon\.png\?v=3">/);
  assert.ok(existe('favicon.svg'));
  assert.ok(existe('apple-touch-icon.png'));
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

test('D10a: artículo solar lleva la meta adoptada por consenso GPT+Gemini 10 dic 2026 (frente C, videos 1–25); título T1 sin cambio', () => {
  const html = leer('guias/energia-solar/cuantos-paneles-solares-necesito-para-una-casa/index.html');
  // Ronda 2, ítem 7: la descripción ya no repite casi íntegro el título.
  assert.match(
    html,
    /¿Cuántos paneles solares necesito para una casa en Chile\? Tu boleta, tu comuna y una estimación, con el techo y la norma, sin venderte nada, en simple\./,
  );
  assert.doesNotMatch(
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

// ===== D11 — Correcciones auditoría continua r2 (7 dic 2026) =====
// Cada test fija un hallazgo del §4 de la r2 (GPT + Gemini + 2.º agente
// 3–0). El punto 10 (rapidez) se verifica con el script de rendimiento,
// no aquí; el punto 11 es una decisión documentada (D11j), no un cambio.
const ART_SOLAR = 'guias/energia-solar/cuantos-paneles-solares-necesito-para-una-casa/index.html';
const ART_CAIDA = 'guias/fallas/caida-de-tension-cable-largo/index.html';
const leerSrc2 = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');

test('D11a (r2 #1): artículo solar sin contenido interno — no hay sección «Video» ni etiqueta «APORTE APROBADO»; la frase queda como consejo', () => {
  const html = leer(ART_SOLAR);
  assert.doesNotMatch(html, /Sin video en la publicación inicial/);
  assert.doesNotMatch(html, /APORTE APROBADO/);
  assert.doesNotMatch(html, /excepción al PLAN §3/);
  assert.match(html, /Consejo: lo primero que miro en una boleta es el consumo en kWh, no el monto en pesos\./);
});

test('D11b (r2 #2): tablas del artículo solar con pista «Desliza →» visible solo en móvil', () => {
  const html = leer(ART_SOLAR);
  const pistas = html.match(/Desliza → para ver todas las columnas/g) || [];
  assert.equal(pistas.length, 2);
  assert.match(html, /class="pista-tabla solo-movil"/);
  const css = leerSrc2('src/styles/global.css');
  assert.match(css, /\.solo-movil \{ display: none; \}/);
  assert.match(css, /@media \(max-width: 640px\) \{\s*\.solo-movil \{ display: block; \}/);
});

test('D11c (r2 #3): editor solar en una sola columna, más ancho, avanzados y voltajes plegados, con pista de scroll', () => {
  const css = leerSrc2('src/styles/global.css');
  assert.doesNotMatch(css, /#casa-popover-cuerpo \{ display: grid;/);
  assert.match(css, /#casa-popover\.popover-api \{ width: min\(22rem, calc\(100vw - 16px\)\); \}/);
  assert.match(css, /\.popover-avanzados summary/);
  assert.match(css, /\.popover-scroll-hint/);
  const js = leerSrc2('public/js/solar-diagrama.js');
  assert.match(js, /Ajustes avanzados \(orientación y baterías\)/);
  assert.match(js, /Voltajes de referencia del panel/);
  assert.match(js, /actualizarHintScroll/);
  assert.doesNotMatch(js, /Parte estimada del total por panel: /);
});

test('D11d (r2 #4): editor de caída con panel lateral propio — SVG se angosta ≥640 px y el popover va siempre a la derecha', () => {
  const css = leerSrc2('src/styles/global.css');
  assert.match(css, /\.diagrama-caida\.con-editor \.diagrama-visor svg \{ width: calc\(100% - 21rem\);/);
  const js = leerSrc2('public/js/caida-diagrama.js');
  assert.match(js, /root\.classList\.add\('con-editor'\)/);
  assert.match(js, /root\.classList\.remove\('con-editor'\)/);
  // ACTUALIZACIÓN JUSTIFICADA (7 dic 2026, r2 #4, revisión GPT): el
  // umbral bajó de 1024 a 640 px; en tableta (640–1023) el cable quedaba
  // cubierto al 60 % y el tablero al 100 % al editar cable/bomba.
  assert.match(js, /window\.innerWidth >= 640 \|\| parte === 'tablero'/);
});

test('D11e (r2 #5): margen explícito — artículo define HSP junto a la tabla y dice que las filas son sin margen; la calculadora muestra el supuesto aplicado', () => {
  const html = leer(ART_SOLAR);
  assert.match(html, /HSP — horas sol pico \(promedio anual\)/);
  assert.match(html, /Las cifras de paneles de esta tabla son sin margen; con margen, Santiago necesita 5 paneles/);
  const js = leerSrc2('public/js/calculadora-solar-ui.js');
  assert.match(js, /Supuesto aplicado: margen de seguridad activado/);
  assert.match(js, /Supuesto aplicado: sin margen de seguridad/);
});

test('D11f (r2 #6): CTAs sin flecha engañosa — «Ir a la calculadora…» en ambos artículos', () => {
  // CAMBIO 8 dic 2026 (frente 2, P1-3): el botón de la calculadora
  // incrustada se llamaba «Calcular mi caída de tensión ↓» /
  // «Calcular mis paneles solares ↓», así que esas cadenas aparecían
  // en la página del artículo (venían del componente, no del CTA del
  // artículo).
  // CAMBIO 9 dic 2026 (decisión de diseño del equipo: botón omitido, sin
  // prueba con personas): esas cadenas ya no aparecen en ningún lado; la
  // comprobación se acota al enlace CTA del artículo: su texto exacto
  // sigue sin flecha.
  assert.match(leer(ART_SOLAR), /<a class="btn-primario" href="\/calculadoras\/cuantos-paneles-solares\/">Ir a la calculadora solar<\/a>/);
  assert.match(leer(ART_CAIDA), /<a class="btn-primario" href="#calculadora">Ir a la calculadora de caída de tensión<\/a>/);
});

test('D11g (r2 #7): vista números de caída sin hablar del dibujo', () => {
  const js = leerSrc2('public/js/caida-diagrama.js');
  assert.match(js, /AYUDA_NUMEROS = 'Datos del circuito en texto, sin dibujo\. Para editar un valor, usa el formulario de la calculadora\.';/);
  assert.match(js, /fichaCuerpo\.textContent = 'Los datos del circuito están en la tabla de arriba\. Para editar un valor, usa el formulario de la calculadora\.';/);
  const astro = leerSrc2('src/components/DiagramaCaida.astro');
  assert.match(astro, /id="diagrama-ayuda"/);
});

test('D11h (r2 #8): «Cerrar mantiene los cambios» en la ayuda de ambos editores', () => {
  assert.match(leerSrc2('public/js/caida-diagrama.js'), /Cerrar mantiene los cambios/);
  assert.match(leerSrc2('public/js/solar-diagrama.js'), /Cerrar mantiene los cambios/);
});

test('D11i (r2 #9): mapa del sitio con títulos de artículo sin sufijo « | CABLE VIVO »', () => {
  const html = leer('mapa-del-sitio/index.html');
  assert.match(html, /<a href="\/guias\/fallas\/caida-de-tension-cable-largo\/">Caída de tensión: el cable es el culpable<\/a>/);
  assert.match(html, /<a href="\/guias\/energia-solar\/cuantos-paneles-solares-necesito-para-una-casa\/">¿Cuántos paneles solares necesito para una casa en Chile\?<\/a>/);
  assert.doesNotMatch(html, /Caída de tensión: el cable es el culpable \| CABLE VIVO/);
});

test('D11j (r2 #11, decisión; corrección 11 dic 2026: sin promesa de tiempo en ningún badge): «Sin registro» en ambos artículos — el de caída ya no promete «30 segundos»', () => {
  assert.match(leer(ART_SOLAR), /<span class="meta">Sin registro<\/span>/);
  assert.match(leer(ART_CAIDA), /<span class="meta">Sin registro<\/span>/);
  assert.doesNotMatch(leer(ART_CAIDA), /30 segundos/);
});

// ===== D12 — Página «Herramientas que recomiendo» (8 dic 2026) =====
// ÚNICA página del sitio con enlaces de afiliado (decisión del usuario,
// chat de UGC). Dos cursos Hotmart verificados en su página de venta el
// 8 dic 2026; sin promesas del vendedor ni cifras de descuento/plazos.
const HERR = 'herramientas-que-recomiendo/index.html';

test('D12a: la página existe, con los dos enlaces Hotmart exactos y aviso de afiliado', () => {
  assert.ok(existe(HERR));
  const html = leer(HERR);
  assert.match(html, /<h1>Herramientas que recomiendo<\/h1>/);
  assert.match(html, /href="https:\/\/go\.hotmart\.com\/M108842845S"/);
  assert.match(html, /href="https:\/\/go\.hotmart\.com\/M108842856N"/);
  assert.match(html, /Guía de Instalaciones Eléctricas Domiciliarias/);
  assert.match(html, /Electricista Experto de Cero a Cien/);
  // Los dos enlaces llevan rel="sponsored" (afiliado) y abren en pestaña nueva.
  const enlaces = html.match(/<a[^>]*href="https:\/\/go\.hotmart\.com\/M[0-9A-Z]+"[^>]*>/g) || [];
  assert.equal(enlaces.length, 2);
  for (const a of enlaces) {
    assert.match(a, /rel="sponsored noopener noreferrer"/);
    assert.match(a, /target="_blank"/);
  }
  // Aviso claro de afiliado, sin montos de comisión publicados.
  // CAMBIO 10 dic 2026 (NO PASA GPT): comisión en posible («puede
  // recibir»), porque la tasa del taladro Bauker en Sodimac está sin
  // confirmar; y «sin que pagues más» cubre curso y producto.
  assert.match(html, /Aviso de afiliado:/);
  assert.match(html, /CABLE VIVO puede\s+recibir una comisión, sin que pagues más por el curso o el producto/);
  assert.doesNotMatch(html, /CABLE VIVO recibe una comisión/);
  assert.match(html, /única página\s+del sitio con enlaces de afiliado/);
  assert.doesNotMatch(html, /33,48|26,72/);
  // Precios de lista verificados; sin publicidad del vendedor.
  assert.match(html, /US\$47,00/);
  assert.match(html, /hasta US\$49,99/);
  assert.doesNotMatch(html, /78%|en 1 semana|de cero a PRO|oferta finaliza|contador/);
});

test('D12b: navegación — header, footer, mapa y aria-current en la propia página', () => {
  const home = leer('index.html');
  assert.match(home, /<a href="\/herramientas-que-recomiendo\/"[^>]*>Herramientas que recomiendo<\/a>/);
  assert.match(home, /href="\/herramientas-que-recomiendo\/"/);
  const mapa = leer('mapa-del-sitio/index.html');
  assert.match(mapa, /<a href="\/herramientas-que-recomiendo\/">Herramientas que recomiendo<\/a>/);
  const html = leer(HERR);
  assert.match(html, /<a href="\/herramientas-que-recomiendo\/" aria-current="page"[^>]*>Herramientas que recomiendo<\/a>/);
  assert.match(html, /aria-label="Migas de pan"/);
  assert.match(html, /"@type":"BreadcrumbList"/);
  // Sitemap generado por Astro: la página entra sola.
  const sitemap = leer('sitemap-0.xml');
  assert.match(sitemap, /herramientas-que-recomiendo/);
});

test('D12c: ningún otro HTML del sitio lleva enlaces de afiliado', () => {
  const paginas = [];
  const recorrer = (dir, rel) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) recorrer(path.join(dir, e.name), r);
      else if (e.name.endsWith('.html')) paginas.push(r);
    }
  };
  recorrer(DIST, '');
  const conHotmart = paginas.filter((p) => leer(p).includes('go.hotmart.com'));
  assert.deepEqual(conHotmart, [HERR]);
});

// ===== D12d — Sección «Herramientas y materiales» Falabella (10 dic 2026) =====
// 8 productos reales verificados en falabella.com el 10 dic 2026, con
// enlaces Creators (campaña 16240, cuenta trabajo.felip3). Precios:
// Bauker $48.990 (re-verificado 10 dic 2026, 23:49 hora de Chile: el
// panel lo tenía a $38.990 al desplegar y falabella.com volvió a
// $48.990 el mismo día; corrección auditoría monetización) y MOVI
// $14.990 (bajó de $29.990), verificados en el panel el 10 dic 2026.
// Sin montos ni tasas de comisión publicados en la página. Taladro
// Bauker: enlace Creators generado, tasa sin confirmar en el panel
// para Sodimac; se incluye porque la página no publica montos de
// comisión (decisión del equipo 10 dic 2026; confirmar la tasa con
// soporte de Creators).
const CREADORES = [
  ['-6hWJ', 'Truper MUT-202', '$35.490'],
  ['-6hWK', 'Yato YT-2254', '$15.990'],
  ['-6hWL', 'Truper DTJ-7D', '$22.990'],
  ['-6hWM', 'Bauker 12 V', '$48.990'],
  ['-6hWN', 'Philco', '$11.990'],
  ['-6hWO', 'BELUG', '$42.049'],
  ['-6hWP', 'Kit Solar de Emergencia', '$13.990'],
  ['-6hWQ', 'MOVI', '$14.990'],
];

test('D12d: los 8 enlaces Creators exactos, con precios verificados y sin tasas publicadas', () => {
  const html = leer(HERR);
  assert.match(html, /<h2>Herramientas y materiales<\/h2>/);
  // La sección va después de Cursos y antes del disclaimer de norma.
  const iCursos = html.indexOf('<h2>Cursos</h2>');
  const iHerr = html.indexOf('<h2>Herramientas y materiales</h2>');
  const iDisc = html.indexOf('class="disclaimer-norma"');
  assert.ok(iCursos > -1 && iHerr > iCursos && iDisc > iHerr);
  // Los 8 enlaces exactos, cada uno con rel="sponsored" y target="_blank".
  const enlaces = html.match(/<a[^>]*href="https:\/\/creators\.falabella\.com\/-[0-9A-Za-z]+"[^>]*>/g) || [];
  assert.equal(enlaces.length, 8);
  for (const [codigo] of CREADORES) {
    assert.match(html, new RegExp(`href="https://creators\\.falabella\\.com/${codigo}"`));
  }
  for (const a of enlaces) {
    assert.match(a, /rel="sponsored noopener noreferrer"/);
    assert.match(a, /target="_blank"/);
  }
  // Precios verificados el 10 dic 2026; el precio del panel ($38.990)
  // ya no está: falabella.com lo volvió a $48.990 el mismo día.
  for (const [, , precio] of CREADORES) {
    const rx = precio.replace(/\$/g, '\\$').replace(/\./g, '\\.');
    assert.match(html, new RegExp(rx));
  }
  assert.doesNotMatch(html, /\$38\.990/);
  assert.doesNotMatch(html, /\$29\.990/);
  // Sin URLs públicas de falabella.com (todo pasa por Creators) y sin
  // tasas ni montos de comisión publicados.
  assert.doesNotMatch(html, /www\.falabella\.com/);
  // Los enlaces llevan texto codificado (%20): se mira solo lo visible.
  const visible = html.replace(/href="[^"]*"/g, '');
  assert.doesNotMatch(visible, /[0-9]+%/);
  assert.doesNotMatch(visible, /10%|15%|6%|5%/);
  // CAMBIO 10 dic 2026 (NO PASA GPT): sin prometer que el aislamiento
  // basta para trabajar con tensión presente, y sin afirmar que estas
  // herramientas son las de los videos (sin verificar).
  assert.doesNotMatch(html, /con más seguridad en tableros/);
  assert.doesNotMatch(html, /las mismas que se usan en los videos/);
  assert.match(html, /El trabajo con tensión\s+presente solo lo hace personal autorizado\./);
  // jsonLd con los 10 ítems: 2 cursos + 8 herramientas con sus URLs.
  for (const [codigo] of CREADORES) {
    assert.match(html, new RegExp(`"url":"https://creators\\.falabella\\.com/${codigo}"`));
  }
  assert.match(html, /"position":10/);
  // Meta description menciona las herramientas.
  assert.match(html, /<meta name="description" content="Cursos y herramientas de electricidad que recomiendo/);
});

test('D12e: ningún otro HTML del sitio lleva enlaces de Falabella Creators', () => {
  const paginas = [];
  const recorrer = (dir, rel) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const r = rel ? `${rel}/${e.name}` : e.name;
      if (e.isDirectory()) recorrer(path.join(dir, e.name), r);
      else if (e.name.endsWith('.html')) paginas.push(r);
    }
  };
  recorrer(DIST, '');
  const conCreadores = paginas.filter((p) => leer(p).includes('creators.falabella.com'));
  assert.deepEqual(conCreadores, [HERR]);
});
