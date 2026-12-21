// correccion-diseno-2026-12-07.test.cjs — Lote de diseño (corrección
// total, 8 dic 2026): tiempo de lectura en tarjetas, frases de ejemplo
// en calculadoras, tarjetas visuales de categorías, nota de
// estacionalidad, alerta de ampacidad fuerte, disclaimer único,
// gráfico junio vs. enero, lectores del feed, descripción del canal en
// /sobre/ y jerarquía de botones. Requiere `npm run build` antes (lee dist/).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..');
const DIST = path.join(RAIZ, 'dist');
const leer = (rel) => fs.readFileSync(path.join(DIST, rel), 'utf8');
const leerSrc = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');
const contar = (html, re) => (html.match(re) || []).length;

// Tiempo de lectura: la misma fórmula del artículo (palabras / 240).
// Caída: 10 min; solar: 11 min (medido 8 dic 2026).
test('Diseno-1: tiempo de lectura en las tarjetas de artículo (home, índices de guías, mapa, feed)', () => {
  const home = leer('index.html');
  assert.match(home, /10 min de lectura/);
  assert.match(home, /11 min de lectura/);
  assert.match(leer('guias/fallas/index.html'), /10 min de lectura/);
  assert.match(leer('guias/energia-solar/index.html'), /11 min de lectura/);
  const mapa = leer('mapa-del-sitio/index.html');
  assert.match(mapa, /Fallas · 10 min de lectura/);
  assert.match(mapa, /Energía solar · 11 min de lectura/);
  const feed = leer('feed/index.html');
  assert.match(feed, /10 min de lectura/);
  assert.match(feed, /11 min de lectura/);
});

test('Diseno-2: frase de ejemplo en cada tarjeta de calculadora y enlace «Mi bomba no arranca» en la home', () => {
  for (const rel of ['index.html', 'calculadoras/index.html']) {
    const html = leer(rel);
    assert.match(html, /Ejemplo: bomba a 80 m/, rel);
    assert.match(html, /Ejemplo: casa de 300 kWh\/mes/, rel);
  }
  const home = leer('index.html');
  // CAMBIO 10 dic 2026 (auditoría de páginas, hallazgo 6): el párrafo
  // suelto «Mi bomba no arranca» bajo la tarjeta de caída era un enlace
  // huérfano y se quita; el artículo sigue enlazado en la sección
  // «Artículos» de la misma home, con su descripción.
  assert.doesNotMatch(home, />Mi bomba no arranca<\/a>/);
  assert.match(home, /href="\/guias\/fallas\/caida-de-tension-cable-largo\/"/);
});

test('Diseno-3: tarjetas visuales de categorías en /guias/ (color, jerarquía, sin imágenes nuevas)', () => {
  const html = leer('guias/index.html');
  // CAMBIO 9 dic 2026 (decisión de diseño del equipo, paleta final sin
  // azul): Fallas cobre, Energía solar amarillo (antes ámbar / azul).
  assert.match(html, /tarjeta-acento-cobre/);
  assert.match(html, /tarjeta-acento-amarillo/);
  assert.match(html, /5 artículos publicados · 10 min de lectura/);
  // CAMBIO 10 dic 2026 (par solar publicado: costo + subsidios): Energía
  // solar pasa de 1 a 3 artículos; los minutos siguen en 11 porque la
  // tarjeta muestra el tiempo del primer artículo de la categoría.
  assert.match(html, /4 artículos publicados · 12 min de lectura/);
  // Sin imágenes nuevas ni fotos: las tarjetas de categoría no reciben
  // prop `imagen` (la franja sigue siendo icono SVG sobre grafito). El
  // <img> del logo de marca del header no cuenta: se comprueba la fuente.
  assert.doesNotMatch(leerSrc('src/pages/guias/index.astro'), /imagen=/);
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.tarjeta-acento-cobre \{[^}]*border-left: 4px solid var\(--acento-cobre\)/);
  assert.match(css, /\.tarjeta-acento-amarillo \{[^}]*border-left: 4px solid var\(--marca-amarillo\)/);
  assert.match(css, /\.tarjeta-cuerpo h3 a \{[^}]*min-height: 44px/);
});

test('Diseno-4: nota de estacionalidad en /guias/energia-solar/ como llamada sobria, con junio vs. enero', () => {
  const html = leer('guias/energia-solar/index.html');
  assert.match(html, /<p class="nota-estacional">/);
  assert.match(html, /junio da <strong>3,45 horas sol pico<\/strong>/);
  assert.match(html, /enero <strong>7,68<\/strong>/);
  assert.doesNotMatch(html, /position: fixed/, 'la nota no es flotante');
  const css = leerSrc('src/styles/global.css');
  // CAMBIO 9 dic 2026 (paleta final sin azul): el acento es cobre.
  assert.match(css, /\.nota-estacional \{[^}]*border-left: 4px solid var\(--acento-cobre\)/);
});

test('Diseno-5: alerta de ampacidad más prominente (estilo fuerte, misma lógica) y los indicadores de 5% / arranque ya existen', () => {
  const ui = leerSrc('public/js/calculadora-ui.js');
  assert.match(ui, /class="aviso aviso-fuerte" role="alert"/, ui);
  assert.match(ui, /<strong>⚠ Alerta de ampacidad:<\/strong>/, ui);
  // La lógica no cambia: el mismo umbral (alertaAmpacidad del motor).
  assert.match(ui, /alertaAmpacidad\(\{ I: I, S: S, material: material \}\)/, ui);
  // Indicadores visuales ya existentes (ronda 2): arranque sobre el
  // límite del tramo y caída total sobre el límite total.
  assert.match(ui, /const alertaArranque = d\.arranque\.pct > d\.limiteTramo/, ui);
  assert.match(ui, /const alertaTotal = !d\.vt\.cumple/, ui);
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.aviso-fuerte \{[^}]*border: 2px solid var\(--danger\)/);
});

test('Diseno-6: el disclaimer del presupuesto aparece una sola vez en cada calculadora', () => {
  for (const rel of ['calculadoras/caida-de-tension/index.html', 'calculadoras/cuantos-paneles-solares/index.html', 'guias/fallas/caida-de-tension-cable-largo/index.html']) {
    const html = leer(rel);
    assert.equal(contar(html, /class="presupuesto-disclaimer"/g), 1, 'un solo disclaimer en ' + rel);
    assert.match(html, /Estimación educativa, no cotización real/, rel);
  }
});

test('Diseno-7: gráfico junio vs. enero en el artículo solar (solo 45,5 / 101,4 / 300 kWh)', () => {
  const html = leer('guias/energia-solar/cuantos-paneles-solares-necesito-para-una-casa/index.html');
  assert.match(html, /<figure class="diagrama">/);
  assert.match(html, /<svg viewBox="0 0 640 340" role="img"/);
  assert.match(html, /45,5 kWh/);
  assert.match(html, /101,4 kWh/);
  assert.match(html, /Consumo de la casa: 300 kWh\/mes/);
  assert.match(html, /aria-label="Gráfico: un panel de 550 W en Santiago genera 45,5 kWh en junio y 101,4 kWh en enero; la casa consume 300 kWh al mes\."/);
  // La línea de consumo es discontinua (cobre de acento) y las barras
  // grafito de la paleta final (9 dic 2026, sin azul); sin animación ni
  // cifras nuevas.
  assert.match(html, /stroke="#c8752d" stroke-width="2\.5" stroke-dasharray="8 6"/);
  // Astro emite el <rect> sin `/>` en el HTML construido.
  // Relieve 18 dic 2026 (orden de Felipe): barras con gradiente
  // petróleo, cara superior y sombra; mismas cifras y geometría.
  assert.match(html, /<rect x="150" y="243\.6" width="110" height="36\.4" fill="url\(#barra-solar\)">/);
  assert.match(html, /<rect x="380" y="198\.9" width="110" height="81\.1" fill="url\(#barra-solar\)">/);
  assert.doesNotMatch(html, /<animate/, 'sin animación');
});

test('Diseno-8: /feed/ lista lectores recomendados con enlaces directos verificados', () => {
  const html = leer('feed/index.html');
  assert.match(html, /<a href="https:\/\/feedly\.com" target="_blank" rel="noopener noreferrer">Feedly<\/a>/);
  assert.match(html, /<a href="https:\/\/netnewswire\.com" target="_blank" rel="noopener noreferrer">NetNewsWire<\/a>/);
  assert.match(html, /<a href="https:\/\/www\.thunderbird\.net" target="_blank" rel="noopener noreferrer">Thunderbird<\/a>/);
  assert.match(html, /En tu lector, busca «Añadir feed» y pega la dirección de arriba\./);
});

test('Diseno-9: /sobre/ describe qué se encuentra en el canal junto al enlace', () => {
  const html = leer('sobre/index.html');
  assert.match(html, /En el canal están en video los temas de las guías, con el tablero real/);
  assert.match(html, /por qué no arranca un motor, cómo se mide la caída de/);
});

test('Diseno-10: jerarquía de botones en las calculadoras (copiar principal, contactar e imprimir secundarias)', () => {
  for (const rel of ['calculadoras/caida-de-tension/index.html', 'calculadoras/cuantos-paneles-solares/index.html', 'guias/fallas/caida-de-tension-cable-largo/index.html']) {
    const html = leer(rel);
    assert.match(html, /<button type="button" class="btn-primario" id="(calc|solar)-copiar">Copiar mi resultado<\/button>/, rel);
  }
  const caida = leer('calculadoras/caida-de-tension/index.html');
  assert.match(caida, /<button type="button" class="btn-secundario" id="calc-correo">Enviar por correo a contacto@cablevivo\.cl<\/button>/);
  assert.match(caida, /<button type="button" class="btn-secundario" id="calc-whatsapp">Enviar por WhatsApp<\/button>/);
  assert.match(caida, /<button type="button" class="btn-secundario" id="calc-imprimir">Imprimir o guardar como PDF<\/button>/);
  const solar = leer('calculadoras/cuantos-paneles-solares/index.html');
  assert.match(solar, /<button type="button" class="btn-secundario" id="solar-correo">Enviar por correo a contacto@cablevivo\.cl<\/button>/);
  assert.match(solar, /<button type="button" class="btn-secundario" id="solar-whatsapp">Enviar por WhatsApp<\/button>/);
  // CAMBIO 8 dic 2026 (frente 2, P1-3): «Ver resultado ↓» → botón con
  // el resultado («Calcular mi caída de tensión ↓»); sigue siendo
  // grafito/amarillo (navegación, no cálculo).
  // CAMBIO 9 dic 2026 (decisión de diseño del equipo: botón omitido, sin
  // prueba con personas): el botón ya no existe en ninguna calculadora.
  assert.doesNotMatch(caida, /btn-ver-resultado/);
  assert.doesNotMatch(caida, /Calcular mi caída de tensión ↓/);
});

test('Diseno-11: aire en las zonas densas (resultado y descripción de sección)', () => {
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.resultado p \{ margin: 0\.75rem 0; \}/);
  assert.match(css, /\.resultado-lista li \{ margin: 0\.5rem 0; \}/);
  assert.match(css, /\.seccion-desc \{[^}]*margin: 0\.25rem 0 1\.25rem; \}/);
});
