// rediseno-v2.test.cjs — Tests del rediseño visual v2 del sitio CABLE VIVO.
// Se corre con: node --test tests/rediseno-v2.test.cjs
// Requiere haber corrido antes `npm run build` (lee dist/ y src/).
// Cubre el consenso 2–0 (puntos 1–12) + las 4 decisiones del supervisor
// (13–16). El §2 v7 del artículo NO se toca: V1 re-verifica su md5 y V9
// dejaba constancia de que la sección «Video» seguía ahí (forma parte del
// texto v7; quitarla cambiaría el md5). CAMBIO 7 dic 2026 (corrección
// total auditoría Espectador Aburrido): la sección «Video» y la etiqueta
// «APORTE APROBADO» se quitan del artículo de caída por orden expresa;
// V9 ahora fija el nuevo comportamiento y V1 lleva el md5 nuevo.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const RAIZ = path.join(__dirname, '..');
const DIST = path.join(RAIZ, 'dist');
const leer = (rel) => fs.readFileSync(path.join(DIST, rel), 'utf8');
const leerSrc = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');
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
// respuesta corta en llano, se quita «APORTE APROBADO» (gancho como texto
// normal), se quita la sección «Video» con texto interno, se agregan la
// lista para preparar la visita del instalador y las otras causas a
// descartar. Conteo canónico 1.999 → 2.129. Nuevo md5 medido con el
// mismo método (scripts/conteo-palabras.mjs).
// CAMBIO 8 dic 2026 (cacería de bugs, B1): se agrega el aviso
// #aviso-orientativo tras la calculadora (el ancla estaba rota en la
// guía). Conteo canónico 2.129 → 2.176; mismo método.
// CAMBIO 8 dic 2026 (ronda 2 de correcciones, 2.ª auditoría): ítem 13
// (aclaración cos φ 0,85 junto al ejemplo), se quita la referencia
// interna «PLAN §5» del cuerpo y la mínima pasa a decir «solo en
// marcha» con los 197,1 V al arrancar. Conteo canónico 2.176 → 2.231.
// Nuevo md5 medido con el mismo método.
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
  let src = leerSrc('src/content/articulos/fallas/caida-de-tension-cable-largo.mdx');
  let body = src.replace(/^---.*?---\n/s, '');
  body = body.replace(/^import .*\n/gm, '');
  body = body.replace(/<(CalculadoraCaidaTension|Toc|DiagramaCircuito|ChannelCard)[^>]*\/>/g, '');
  return body.replace(/<[^>]+>/g, '').replace(/\n{3,}/g, '\n\n').trim();
};

const ARTICULO = 'guias/fallas/caida-de-tension-cable-largo/index.html';
const CALC = 'calculadoras/caida-de-tension/index.html';

test('V1: el §2 v7 sigue intacto (md5)', () => {
  const md5 = crypto.createHash('md5').update(textoVisibleV7(), 'utf8').digest('hex');
  assert.equal(md5, MD5_V7);
});

test('V2: H1 escala fluida Utopia paso mayor, peso 800 (decisión 13); H2 barra lateral cobre 4 px (decisión 14)', () => {
  const css = leerSrc('src/styles/global.css');
  // CAMBIO 8 dic 2026 (frente 1 de diseño, P2-6): el H1 ya no usa el
  // clamp fijo 32–40 px; usa el paso mayor de la escala fluida Utopia
  // (--step-4, 33–44 px) y el H2 un paso menor (--step-2, 23–28 px),
  // sin breakpoints por tamaño.
  assert.match(css, /h1 \{ font-size: var\(--step-4\); font-weight: 800;/);
  assert.match(css, /h2 \{ font-size: var\(--step-2\);[^}]*border-left: 4px solid var\(--acento-cobre\)/);
  assert.doesNotMatch(css, /h2 \{[^}]*border-top: 2px solid var\(--marca-amarillo\)/);
});

test('V3: desplegable Guías visible — chevron 20 px, summary como ítem de menú (sin fondo ni borde de botón), menú grafito con borde #FFD400', () => {
  const home = leer('index.html');
  assert.match(home, /<svg class="chevron"[^>]*width="20" height="20"/);
  const css = leerSrc('src/styles/global.css');
  // CAMBIO 8 dic 2026 (frente 1 de diseño, P3-3): «Guías» deja de verse
  // como botón CTA (fondo rgba(255,255,255,0.08) + borde amarillo) y
  // pasa a ítem de menú como los demás: sin fondo ni borde; el chevron
  // marca que despliega. El hover es el tinte de los demás enlaces.
  assert.match(css, /\.nav-grupo summary \{[^}]*background: transparent;/);
  assert.match(css, /\.nav-grupo summary \{[^}]*border: 0;/);
  assert.doesNotMatch(css, /\.nav-grupo summary \{[^}]*background: rgba\(255, 255, 255, 0\.08\)/);
  assert.doesNotMatch(css, /\.nav-grupo summary \{[^}]*border: 1px solid rgba\(255, 212, 0, 0\.45\)/);
  assert.match(css, /\.nav-grupo \.menu \{[^}]*border: 2px solid var\(--marca-amarillo\)/);
  assert.match(css, /\.nav-grupo \.menu a:hover \{[^}]*background: rgba\(255, 212, 0, 0\.1\)/);
  assert.match(css, /min-height: 48px; min-width: 48px;/);
});

// ACTUALIZACIÓN JUSTIFICADA (6 dic 2026, auditoría continua, decisión 16;
 // Gemini + 2.º agente; GPT sin respuesta): el H1 ya no es solo la marca;
 // lleva la frase con la palabra clave. El párrafo ya no repite la frase.
test('V4 (revisado 6 dic 2026, ronda v3; frente 2, 8 dic 2026, P1-1/P3-1): hero de home con promesa — H1 con el síntoma + sello clase A + UNA sola acción principal en el hero + diagrama v3 real como imagen; sin segundo botón ni esquema abstracto', () => {
  const home = leer('index.html');
  assert.match(home, /<section class="hero"/);
  // CAMBIO 8 dic 2026 (frente 2, P1-1): el H1 ya no repite la marca de
  // la cabecera; lleva la promesa (el síntoma, 7 palabras). El logo
  // vive en .hero-marca y el sello clase A va junto al titular (P1-5).
  assert.match(home, /<h1[^>]*>Tu bomba no arranca: revisa el cable<\/h1>/);
  assert.match(home, /Instalador certificado SEC clase A/);
  assert.doesNotMatch(home, /Por ahora hay un artículo/);
  // Una sola acción principal EN EL HERO: el CTA a la calculadora de caída.
  // (El CTA final de la página repite el mismo enlace: es el cierre de
  // la landing P3-1, no un segundo botón del hero.)
  assert.match(home, /<a class="btn-primario" href="\/calculadoras\/caida-de-tension\/">Calcula la caída de tensión de tu cable<\/a>/);
  // Una sola acción principal: el CTA a la calculadora de caída.
  assert.match(home, /<a class="btn-primario" href="\/calculadoras\/caida-de-tension\/">Calcula la caída de tensión de tu cable<\/a>/);
  assert.doesNotMatch(home, /<a class="btn-secundario" href="\/guias\/">Guías<\/a>/);
  assert.doesNotMatch(home, /<a class="btn-primario" href="\/calculadoras\/">Calculadoras<\/a>/);
  // La solar es un enlace en texto plano, no un segundo botón.
  assert.match(home, /¿Paneles solares\?<\/strong><span>Calcula cuántos necesita tu casa/); /* auditoría 22 dic 2026: tarjeta por problema */
  // Innovación ronda 1 (14 dic 2026): el diagrama estático del hero se
  // reemplaza por una vista previa interactiva con la misma cuenta; la
  // imagen del diagrama sigue en la tarjeta de la calculadora.
  assert.match(home, /data-vista-previa/);
  assert.match(home, /<img[^>]*src="\/img\/diagrama-caida\.svg\?v=[0-9a-f]+"/);
  assert.doesNotMatch(home, /Esquema unifilar simplificado/);
  assert.doesNotMatch(home, /MAGNÉTICO/);
  // En móvil la vista previa va después de los accesos (orden del DOM).
  assert.ok(home.indexOf('hero-accesos') < home.indexOf('data-vista-previa'));
  // Las calculadoras van por encima de los artículos (el blog baja).
  assert.ok(home.indexOf('<h2>Calculadoras</h2>') < home.indexOf('<h2>Guías de fallas eléctricas</h2>'  /* auditoría 22 dic 2026: artículos por categoría */), 'Calculadoras antes que Artículos');
  assert.match(home, /href="\/calculadoras\/cuantos-paneles-solares\/"/);
  assert.match(home, /<img[^>]*src="\/img\/casa-solar\.svg\?v=[0-9a-f]+"/);
});

test('V5: tarjetas ilustradas por tema (rediseño 18 dic 2026), solo páginas publicadas', () => {
  for (const rel of ['index.html', 'guias/index.html', 'guias/fallas/index.html', 'calculadoras/index.html', ARTICULO, CALC]) {
    const html = leer(rel);
    // CAMBIO 8 dic 2026 (lote diseño): las tarjetas de categoría de
    // /guias/ llevan además la clase de acento (tarjeta-acento-cobre o
    // tarjeta-acento-amarillo); el resto sigue siendo <article class="tarjeta">.
    // CAMBIO 9 dic 2026 (paleta final sin azul): ámbar/azul → cobre/amarillo.
    assert.match(html, /<article class="tarjeta tarjeta--[a-z]+( tarjeta-acento-(cobre|amarillo))?">/, rel);
    assert.match(html, /<div class="tarjeta-visual"/, rel);
    assert.doesNotMatch(html, /href="\/guias\/(componentes|plc-automatizacion)\//, rel);
  }
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.tarjeta-visual \{[^}]*aspect-ratio: 320 \/ 140;/);
});

test('V6: calculadora protagonista — contenedor #F8FAFC con borde superior cobre 4 px, número hasta 2,5rem, barra de veredicto (decisión 16), sin badge RIC (decisión 15)', () => {
  const css = leerSrc('src/styles/global.css');
  // CAMBIO 9 dic 2026 (paleta final sin azul): el borde es cobre.
  assert.match(css, /\.calculadora \{[^}]*background: var\(--surface\);[^}]*border-top: 4px solid var\(--acento-cobre\)/);
  assert.match(css, /\.resultado \.numero-grande \{[^}]*font-size: clamp\(2rem, 8vw, 2\.5rem\)/);
  assert.match(css, /\.barra-veredicto\.cumple \{ background: var\(--success\)/);
  assert.match(css, /\.barra-veredicto\.no-cumple \{ background: var\(--danger\)/);
  for (const rel of [ARTICULO, CALC]) {
    const html = leer(rel);
    assert.match(html, /id="calc-veredicto-barra" class="barra-veredicto no-cumple"/, rel);
    assert.doesNotMatch(html, /Herramienta de Cálculo Técnico|Pliegos RIC/, rel);
  }
});

test('V7: comparador de secciones — 4 filas a escala 14/18/23/28 px, leyenda IEC 60228 / SEC Chile, fila 2,5 mm² resaltada por defecto', () => {
  for (const rel of [ARTICULO, CALC]) {
    const html = leer(rel);
    assert.match(html, /id="titulo-comparador">Comparador de secciones/, rel);
    assert.match(html, /data-seccion="1\.5"/, rel);
    assert.match(html, /data-seccion="2\.5"/, rel);
    assert.match(html, /data-seccion="4"/, rel);
    assert.match(html, /data-seccion="6"/, rel);
    assert.match(html, /IEC 60228 \/ SEC Chile/, rel);
    assert.match(html, /sin\s+aislamiento; la representación no está a tamaño real/, rel);
  }
  // Círculos a escala d = 2√(A/π): radios 7/9/11,5/14 px.
  const comp = leerSrc('src/components/ComparadorSecciones.astro');
  assert.match(comp, /px: 14/);
  assert.match(comp, /px: 18/);
  assert.match(comp, /px: 23/);
  assert.match(comp, /px: 28/);
});

// CAMBIO 8 dic 2026 (frente 2 de diseño, P1-4): diagrama DE APERTURA
// (H1 → respuesta corta → esquema → TOC → calculadora). El esquema sube
// antes del TOC y de la calculadora para que el artículo abra con el
// diagrama; el resto no cambia (grande, a color, resistencia y largo
// rotulados).
test('V8: diagrama DE APERTURA (H1 → respuesta corta → esquema → calculadora), grande y a color, con resistencia y largo rotulados', () => {
  const mdx = leerSrc('src/content/articulos/fallas/caida-de-tension-cable-largo.mdx');
  assert.ok(mdx.indexOf('<DiagramaCircuito') < mdx.indexOf('<CalculadoraCaidaTension'));
  const html = leer(ARTICULO);
  assert.ok(html.indexOf('diag-titulo') < html.indexOf('id="calculadora"'));
  const diag = leerSrc('src/components/DiagramaCircuito.astro');
  assert.match(diag, /width="720" height="320"/);
  assert.match(diag, /resistencia R ≈ 1,1 Ω/);
  assert.match(diag, /cable de cobre 2,5 mm² · 80 m/);
  assert.match(diag, /209 V/);
  assert.match(diag, /165 V al arrancar/);
});

test('V9: la sección «Video» SE QUITÓ (corrección total auditoría 7 dic 2026) — no hay texto interno ni video incrustado; el gancho queda como texto normal', () => {
  const mdx = leerSrc('src/content/articulos/fallas/caida-de-tension-cable-largo.mdx');
  assert.doesNotMatch(mdx, /## Video/);
  assert.doesNotMatch(mdx, /Sin video en la publicación inicial/);
  assert.doesNotMatch(mdx, /excepción al PLAN §3/);
  assert.doesNotMatch(mdx, /APORTE APROBADO/);
  // El gancho sigue, como texto normal, sin etiqueta interna.
  assert.match(mdx, /En el tablero hay 220\. En la bomba, 165 al arrancar\. El cable se comió el resto\./);
  // No hay Short publicado: tampoco se incrusta ningún video.
  assert.doesNotMatch(mdx, /youtube\.com\/watch|youtu\.be\//);
});

test('V10: respuesta corta con borde cobre oscuro 4 px, callouts con color de texto, tablas con encabezado grafito y texto blanco', () => {
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.respuesta-corta \{[^}]*background: var\(--surface\);[^}]*border-left: 4px solid var\(--link-text\)/);
  assert.match(css, /\.aviso \{[^}]*background: #fef2f2; color: #991b1b/);
  assert.match(css, /\.nota \{[^}]*background: #f0fdf4; color: #166534/);
  assert.match(css, /th \{ background: var\(--marca-grafito\); color: #ffffff/);
  assert.match(css, /table \{[^}]*font-variant-numeric: tabular-nums/);
});

test('V11 (regresión bug P0 5 dic 2026): el TOC NUNCA es sticky — en flujo, no tapa el artículo al hacer scroll en escritorio', () => {
  // Fuente: ninguna regla .toc con position: sticky.
  const css = leerSrc('src/styles/global.css');
  assert.doesNotMatch(css, /\.toc \{[^}]*position:\s*sticky/);
  assert.doesNotMatch(css, /@media \(min-width: 1100px\) \{\s*\.toc/);
  // Compilado: el CSS servido tampoco tiene sticky en .toc.
  const cssDist = fs.readdirSync(path.join(DIST, '_astro'))
    .filter((f) => f.endsWith('.css'))
    .map((f) => fs.readFileSync(path.join(DIST, '_astro', f), 'utf8'))
    .join('\n');
  assert.doesNotMatch(cssDist, /\.toc\{[^}]*position:sticky/);
});
