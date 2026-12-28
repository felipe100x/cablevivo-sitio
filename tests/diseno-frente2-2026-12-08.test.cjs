// diseno-frente2-2026-12-08.test.cjs — Tests del frente 2 de diseño
// (contenido + UX, 8 dic 2026). Se corre con:
//   node --test tests/diseno-frente2-2026-12-08.test.cjs
// Requiere haber corrido antes `npm run build` (lee dist/ y src/).
// Cubre: home con promesa + sello + orden de landing + FAQ (P1-1, P1-5,
// P3-1, T1, T2, T9); sort explícito de artículos; calculadoras con H1
// de propuesta de valor + botón con el resultado + formulario primero en
// escritorio (P1-2, P1-3, T14, T16); artículos con respuesta corta,
// diagrama de apertura, TOC, autor, ruta de aprendizaje, blueprint y
// contadores (P1-4, P3-2, P3-5, P3-6, T4, T5); residuales «se necesitan
// 1.» y coma decimal en boletas; beneficios en pesos solo con cifras
// verificadas (T8). La lógica de cálculo y las cifras no se tocan: los
// md5 de los §2 viven en D1/D1b y se actualizaron con motivo escrito.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..');
const DIST = path.join(RAIZ, 'dist');
const leer = (rel) => fs.readFileSync(path.join(DIST, rel), 'utf8');
const leerSrc = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');

const HOME = 'index.html';
const CALC_CAIDA = 'calculadoras/caida-de-tension/index.html';
const CALC_SOLAR = 'calculadoras/cuantos-paneles-solares/index.html';
const ART_CAIDA = 'guias/fallas/caida-de-tension-cable-largo/index.html';
const ART_SOLAR = 'guias/energia-solar/cuantos-paneles-solares-necesito-para-una-casa/index.html';
const ART_CONTACTOR = 'guias/fallas/por-que-zumba-un-contactor/index.html';

const respuestaCorta = (mdxRel) => {
  const mdx = leerSrc(mdxRel);
  const m = mdx.match(/<p class="respuesta-corta">(.*?)<\/p>/s);
  assert.ok(m, 'falta la respuesta corta en ' + mdxRel);
  return m[1].replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
};

// ===== 1) Home =====
test('F2-1: H1 con la promesa (el síntoma, 7 palabras), sello clase A junto al titular y logo en el hero', () => {
  const home = leer(HOME);
  assert.match(home, /<h1[^>]*>Tu bomba no arranca: revisa el cable<\/h1>/);
  assert.doesNotMatch(home, /<h1[^>]*>CABLE VIVO:/);
  // Sello cerca del titular: después del H1 y antes de la intro.
  assert.ok(home.indexOf('Tu bomba no arranca') < home.indexOf('Instalador certificado SEC clase A'));
  assert.ok(home.indexOf('Instalador certificado SEC clase A') < home.indexOf('Hay tres calculadoras gratis'));
  // Logo en el hero (chevron de marca, P2-4).
  assert.match(home, /<p class="hero-marca"><img src="\/favicon\.svg" alt="" width="32" height="32" ?\/?>CABLE VIVO<\/p>/);
  // Apertura con lo que SÍ hay; nada de vender escasez.
  // CAMBIO 10 dic 2026 (diseño F1): ocho guías, no cinco (8 .mdx medidos;
  // 5 piezas nuevas del 10 dic). La lista nombra las 8, con los 3 temas nuevos.
  assert.match(home, /Hay tres calculadoras gratis, sin registro, y diecisiete guías con la cuenta\s+completa/);
  assert.doesNotMatch(home, /Por ahora hay un artículo/);
  assert.doesNotMatch(home, /están en preparación/);
});

test('F2-2: orden de landing — hero → prueba → problema → solución → FAQ → CTA final → Calculadoras → Artículos', () => {
  const home = leer(HOME);
  const orden = [
    'id="titulo-home"',
    'id="prueba-titulo"',
    'id="problema-titulo"',
    'id="solucion-titulo"',
    'id="faq-titulo"',
    'id="cta-final-titulo"',
    '<h2>Calculadoras</h2>',
    '<h2>Guías de fallas eléctricas</h2>'  /* auditoría 22 dic 2026: artículos por categoría */,
  ];
  let anterior = -1;
  for (const marca of orden) {
    const i = home.indexOf(marca);
    assert.ok(i > anterior, 'fuera de orden o ausente: ' + marca);
    anterior = i;
  }
  // FAQ de objeciones reales, con acordeón y schema.
  assert.match(home, /¿Esto reemplaza el cálculo de un profesional\?/);
  assert.match(home, /¿Para qué norma está calculado\?/);
  assert.match(home, /¿Tengo que registrarme o dejar mi WhatsApp para ver el resultado\?/);
  assert.match(home, /<section class="banda banda-faq faq-home" id="faq-home"/);
  assert.match(home, /"@type":"FAQPage"/);
  // Solución en 3 pasos honestos: sin prometer visita ni instalación.
  assert.match(home, /<ol class="pasos">/);
  assert.match(home, /esta página no promete visitas\s+técnicas ni instalaciones/);
  // CTA final a la calculadora.
  assert.match(home, /<section class="cta-final"/);
});

test('F2-3: sort explícito de artículos en home (caída 5 dic antes que solar 6 dic)', () => {
  // Sort en el helper compartido (auditoría técnica 10 dic 2026:
  // `orden` + pubDate, mismo orden en home, índices, RSS y
  // anterior/siguiente; el sort inline por pubDate dejaba los
  // empates del mismo día al orden del sistema de archivos).
  const src = leerSrc('src/pages/index.astro');
  assert.match(src, /ordenarArticulos\(articulos\)/);
  assert.match(leerSrc('src/lib/orden-articulos.ts'), /a\.data\.orden/);
  const home = leer(HOME);
  const iCaida = home.indexOf('/guias/fallas/caida-de-tension-cable-largo/');
  const iSolar = home.indexOf('/guias/energia-solar/cuantos-paneles-solares-necesito-para-una-casa/');
  assert.ok(iCaida > -1 && iSolar > -1 && iCaida < iSolar, 'la caída va antes que la solar');
});

// ===== 2) Calculadoras =====
// CAMBIO 9 dic 2026 (decisión de diseño del equipo: botón con el
// resultado omitido, F1.2 provisional sin prueba con personas): el
// botón ya no existe; el H1 como propuesta de valor sigue.
test('F2-4: H1 como propuesta de valor; botón con el resultado omitido', () => {
  const caida = leer(CALC_CAIDA);
  assert.match(caida, /<h1>Calcula la caída de tensión en 30 segundos<\/h1>/);
  assert.doesNotMatch(caida, /btn-ver-resultado/);
  assert.doesNotMatch(caida, /Calcular mi caída de tensión ↓/);
  assert.match(caida, /id="calc-resultado"/);
  const solar = leer(CALC_SOLAR);
  assert.match(solar, /<h1>Calcula cuántos paneles solares necesita tu casa<\/h1>/);
  assert.doesNotMatch(solar, /btn-ver-resultado/);
  assert.doesNotMatch(solar, /Calcular mis paneles solares ↓/);
  assert.match(solar, /id="solar-resultado-titulo"/);
});

test('F2-5: formulario primero en escritorio — lado a lado solo en las páginas dedicadas', () => {
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.calculadora-lado \{[^}]*display: grid;[^}]*grid-template-columns: minmax\(0, 5fr\) minmax\(0, 6fr\)/);
  assert.match(css, /\.calculadora-lado > form \{[^}]*grid-column: 2;/);
  assert.match(css, /\.calculadora-lado > details\.diagrama-detalle \{[^}]*position: sticky;/);
  for (const rel of [CALC_CAIDA, CALC_SOLAR]) {
    assert.match(leer(rel), /<section class="calculadora[^"]* calculadora-lado"/, rel);
  }
  // En el artículo incrustado NO se aplica: el diagrama sigue arriba, apilado.
  // ACTUALIZACIÓN JUSTIFICADA (8 dic 2026, corrección CLS): el <style>
  // crítico inline del <head> (BaseHead) menciona `calculadora-lado` en
  // TODAS las páginas, así que el chequeo ya no puede ser sobre todo el
  // HTML; se acota a la clase de la <section> de la calculadora, que es
  // lo que realmente decide el layout.
  for (const rel of [ART_CAIDA, ART_SOLAR]) {
    assert.doesNotMatch(leer(rel), /<section class="calculadora[^"]* calculadora-lado"/, rel);
  }
  // El diagrama sigue abierto por defecto (no se cerró para meter el form).
  assert.match(leer(CALC_CAIDA), /<details class="diagrama-detalle" id="explorar-dibujo" open>/);
  assert.match(leer(CALC_SOLAR), /<details class="diagrama-detalle" id="explorar-casa" open>/);
});

test('F2-6: microinteracción con propósito — destello del resultado (sin botón con el resultado, omitido 9 dic 2026)', () => {
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /@keyframes resultado-aparece/);
  assert.match(css, /\.resultado\.destello \{[^}]*animation: resultado-aparece/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ \.resultado\.destello \{ animation: none; \} \}/);
  assert.doesNotMatch(css, /\.btn-ver-resultado/);
  for (const [src, res] of [
    ['src/components/CalculadoraCaidaTension.astro', 'calc-resultado'],
    ['src/components/CalculadoraSolar.astro', 'solar-resultado'],
  ]) {
    const comp = leerSrc(src);
    assert.ok(comp.includes("getElementById('" + res + "')"), src + ': falta el destello');
    assert.ok(comp.includes("classList.add('destello')"), src + ': falta la clase destello');
    assert.ok(!comp.includes("classList.add('pulsado')"), src + ': el estado pulsado se fue con el botón');
  }
});

// ===== 3) Artículos =====
test('F2-7: respuesta corta de 2–3 líneas con la cifra clave (caída 51 palabras, solar 41)', () => {
  const caida = respuestaCorta('src/content/articulos/fallas/caida-de-tension-cable-largo.mdx');
  const nCaida = caida.split(/\s+/).length;
  assert.ok(nCaida <= 60, 'caída: ' + nCaida + ' palabras');
  assert.match(caida, /165 V/);
  assert.match(caida, /209 V/);
  const solar = respuestaCorta('src/content/articulos/energia-solar/cuantos-paneles-solares-necesito-para-una-casa.mdx');
  const nSolar = solar.split(/\s+/).length;
  assert.ok(nSolar <= 60, 'solar: ' + nSolar + ' palabras');
  assert.match(solar, /4 paneles de 550 W, 5 con margen de seguridad/);
});

test('F2-8: diagrama de apertura en los artículos (SVG que ya existe, sin imágenes nuevas)', () => {
  const caida = leer(ART_CAIDA);
  assert.match(caida, /id="diag-titulo"/);
  assert.ok(caida.indexOf('diag-titulo') < caida.indexOf('id="calculadora"'), 'el diagrama abre el artículo de caída');
  const solar = leer(ART_SOLAR);
  assert.match(solar, /id="diagrama-solar-blueprint"/);
  assert.match(solar, /PANEL SOLAR/);
  assert.match(solar, /INVERSOR/);
  assert.match(solar, /TABLERO/);
  assert.match(solar, /Net Billing/);
  assert.ok(solar.indexOf('diagrama-solar-blueprint') < solar.indexOf('id="paso-1-mira-tu-consumo-en-la-boleta"'), 'el blueprint abre el artículo solar');
  const blueprint = leerSrc('src/components/DiagramaSolarBlueprint.astro');
  assert.match(blueprint, /font-family="ui-monospace/);
  assert.doesNotMatch(blueprint, /<img/);
});

test('F2-9: TOC colapsable + «Ir a la calculadora» visible sin scroll en cada artículo', () => {
  for (const rel of [ART_CAIDA, ART_SOLAR]) {
    const html = leer(rel);
    assert.match(html, /<details class="toc" open>/, rel);
    assert.match(html, /En esta página/, rel);
  }
  assert.match(leer(ART_CAIDA), /<a class="btn-primario" href="#calculadora">Ir a la calculadora de caída de tensión<\/a>/);
  assert.match(leer(ART_SOLAR), /<a class="btn-primario" href="\/calculadoras\/cuantos-paneles-solares\/">Ir a la calculadora solar<\/a>/);
});

test('F2-10: bloque de autor al final de cada artículo (sin foto) + fecha + normas + reporte de error', () => {
  for (const rel of [ART_CAIDA, ART_SOLAR]) {
    const html = leer(rel);
    assert.match(html, /<aside class="bloque-autor" aria-label="Sobre el autor">/, rel);
    assert.doesNotMatch(html, /licencia otorgada 25 abr 2025/, rel);
    assert.match(html, /href="https:\/\/www\.youtube\.com\/@cablevivo"/, rel);
    assert.match(html, /Última revisión: 2026-12-20/, rel);
    assert.match(html, /¿Viste un error en este cálculo\?/, rel);
    assert.match(html, /<a href="\/sobre\/">Repórtalo por correo o por WhatsApp<\/a>/, rel);
    // Después del contenido y antes de las ideas clave.
    assert.ok(html.indexOf('bloque-autor') > html.indexOf('Disclaimer'), rel);
    assert.ok(html.indexOf('bloque-autor') < html.indexOf('Ideas clave'), rel);
  }
  assert.match(leer(ART_CAIDA), /Normas citadas: DS N° 8 y sus pliegos RIC \(RIC N° 03 y N° 10\); NEC 2023/);
  assert.match(leer(ART_SOLAR), /Normas citadas: Ley 20\.571 y Ley 21\.118 \(Net Billing\); DS N° 8/);
});

test('F2-11: ruta de aprendizaje — etiqueta de paso solo en caída y solar; anterior/siguiente por orden de la colección', () => {
  const caida = leer(ART_CAIDA);
  assert.match(caida, /Ruta de aprendizaje · Paso 1 de 2: empieza aquí/);
  assert.match(caida, /<a href="\/guias\/energia-solar\/cuantos-paneles-solares-necesito-para-una-casa\/">Siguiente: ¿Cuántos paneles solares necesito para una casa en Chile\? →<\/a>/);
  assert.match(caida, /href="\/guias\/energia-solar\/cuantos-paneles-solares-necesito-para-una-casa\/"/);
  const solar = leer(ART_SOLAR);
  assert.match(solar, /Ruta de aprendizaje · Paso 2 de 2/);
  assert.match(solar, /<a href="\/guias\/fallas\/caida-de-tension-cable-largo\/">← Anterior: Caída de tensión: el cable es el culpable<\/a>/);
  assert.doesNotMatch(caida, /Paso 3 de/);
  assert.doesNotMatch(solar, /Paso 3 de/);
  // El contactor (3.ª guía, fuera de la ruta caída → solar) no lleva
  // etiqueta de paso. Su anterior/siguiente sigue el orden real de la
  // colección (corrección 10 dic 2026, defecto lote solar): anterior es
  // cuántos paneles y siguiente es el diferencial, no «Todas las guías»
  // ni el solar como antes.
  const contactor = leer(ART_CONTACTOR);
  assert.doesNotMatch(contactor, /Paso \d+ de/);
  assert.doesNotMatch(contactor, /ruta-etiqueta/);
  assert.match(contactor, /<a href="\/guias\/energia-solar\/cuantos-paneles-solares-necesito-para-una-casa\/">← Anterior: ¿Cuántos paneles solares necesito para una casa en Chile\?<\/a>/);
  assert.match(contactor, /<a href="\/guias\/fallas\/diferencial-salta-cuando-llueve\/">Siguiente: El diferencial salta cuando llueve: cómo encontrar la fuga →<\/a>/);
});

test('F2-12: contadores que «cuentan» al hacer scroll (solar, cifras del gráfico junio/enero)', () => {
  const solar = leer(ART_SOLAR);
  assert.match(solar, /data-contar="45\.5" data-sufijo=" kWh">45,5 kWh<\/text>/);
  assert.match(solar, /data-contar="101\.4" data-sufijo=" kWh">101,4 kWh<\/text>/);
  const plantilla = leerSrc('src/pages/guias/[...slug].astro');
  assert.match(plantilla, /IntersectionObserver/);
  assert.match(plantilla, /prefers-reduced-motion: reduce/);
  assert.match(plantilla, /requestAnimationFrame/);
  // Sin librerías: el script es vanilla, sin import de paquetes.
  assert.doesNotMatch(plantilla, /from '[^']*count[^']*'/);
});

// ===== 4) Residuales =====
test('F2-13: residual «se necesitan 1.» — singular y plural en la UI solar', () => {
  const ui = leerSrc('public/js/calculadora-solar-ui.js');
  assert.match(ui, /se necesita ' \+ api\.textoPaneles\(d\.paneles\)/);
  assert.match(ui, /se necesitan ' \+ api\.textoPaneles\(d\.paneles\)/);
  assert.match(ui, /sería ' \+ api\.textoPaneles\(sinMargen\)/);
  assert.match(ui, /serían ' \+ api\.textoPaneles\(sinMargen\)/);
  assert.match(ui, /usa el panel que elegiste\./);
  assert.doesNotMatch(ui, /se necesitan 1 panel/);
  assert.doesNotMatch(ui, /d\.paneles \+ ' paneles'/);
  assert.doesNotMatch(ui, /sinMargen \+ ' paneles'/);
  assert.doesNotMatch(ui, /conMargen \+ ' paneles'/);
});

test('F2-14: ayuda de boletas con coma decimal (el separador ya es punto y coma)', () => {
  const solar = leer(CALC_SOLAR);
  assert.match(solar, /La coma es el decimal \(por ejemplo, 312,5\); el punto también vale/);
  const motor = leerSrc('public/js/calculadora-solar.js');
  assert.match(motor, /usa coma o punto para los decimales \(por ejemplo, 312,5\)/);
  assert.doesNotMatch(motor, /usa punto para los decimales/);
  // El comportamiento no cambió: la coma sigue siendo decimal y «300, 280» sigue dando error.
  const api = require('../public/js/calculadora-solar.js');
  assert.deepEqual(api.promedioBoletas('312,5; 280,4; 305').valores, [312.5, 280.4, 305]);
  assert.throws(() => api.promedioBoletas('300, 280'), /punto y coma/);
});

// ===== 5) Beneficios en pesos (T8) =====
test('F2-15: beneficios en pesos solo con cifras verificadas; sin promesas de ahorro ni visitas', () => {
  const home = leer(HOME);
  // CAMBIO 10 dic 2026 (auditoría SEO, hallazgo 18): la cifra de octubre
  // ($203,49 neto) queda desactualizada; el pliego vigente es el de
  // diciembre de 2026: $238 por kWh con IVA (Enel BT1, Santiago, consumo
  // de hasta 200 kWh al mes). CORRECCIÓN 11 dic 2026 (fusión auditoría):
  // el artículo solar ya lleva diciembre de 2026, $204,48 neto (D1b la
  // pinnea), con su aviso de verificar el pliego vigente.
  assert.match(home, /\$238 por kWh con IVA/);
  assert.match(home, /pliego\s+Enel, diciembre de 2026/);
  assert.doesNotMatch(home, /ahorra (hasta )?70%/i);
  assert.doesNotMatch(home, /Ahorra hasta/i);
  assert.doesNotMatch(home, /visita técnica gratuita/i);
  assert.doesNotMatch(home, /visita gratis/i);
  assert.doesNotMatch(home, /instalación gratis/i);
  for (const rel of [CALC_CAIDA, CALC_SOLAR]) {
    assert.doesNotMatch(leer(rel), /visita técnica gratuita/i, rel);
  }
  // La calculadora sigue gratis y sin registro, y el resultado no se bloquea.
  assert.match(home, /Gratis, sin registro/);
  assert.doesNotMatch(home, /deja tu WhatsApp para ver el resultado/i);
});

// ===== 6) Regresión 10 dic 2026: plantilla por slug, no por categoría =====
test('F2-16: las 5 piezas nuevas no muestran ruta ni ideas clave ajenas; su anterior/siguiente sigue la colección', () => {
  // Orden real de la colección: caída → cuántos paneles → contactor →
  // diferencial → automático → bomba → cuánto cuesta → subsidios.
  const nuevas = {
    'guias/fallas/diferencial-salta-cuando-llueve/index.html': [
      /← Anterior: El contactor zumba: la espira de sombra rota/,
      /Siguiente: Por qué salta el automático: sobrecarga o cortocircuito →/,
    ],
    'guias/fallas/por-que-salta-el-automatico/index.html': [
      /← Anterior: El diferencial salta cuando llueve: cómo encontrar la fuga/,
      /Siguiente: La bomba no arranca: el condensador \(zumba pero no gira\) →/,
    ],
    'guias/fallas/bomba-no-arranca-condensador/index.html': [
      /← Anterior: Por qué salta el automático: sobrecarga o cortocircuito/,
      /Siguiente: Cuánto cuesta instalar paneles solares en Chile \(2026\) →/,
    ],
    'guias/energia-solar/cuanto-cuesta-instalar-paneles-solares-en-chile/index.html': [
      /← Anterior: La bomba no arranca: el condensador \(zumba pero no gira\)/,
      /Siguiente: Subsidios paneles solares en Chile: qué hay abierto →/,
    ],
    // CAMBIO 19 dic 2026: net billing (orden 9) es la siguiente de subsidios.
    'guias/energia-solar/subsidios-paneles-solares-chile/index.html': [
      /← Anterior: Cuánto cuesta instalar paneles solares en Chile \(2026\)/,
      /Siguiente: Net billing en Chile: vendes barato, compras caro →/,
    ],
  };
  for (const [rel, enlaces] of Object.entries(nuevas)) {
    const html = leer(rel);
    // Sin ruta de aprendizaje ni ideas clave (las del solar eran falsas acá).
    assert.doesNotMatch(html, /ruta-etiqueta/, rel);
    assert.doesNotMatch(html, /Ruta de aprendizaje/, rel);
    assert.doesNotMatch(html, /Ideas clave/, rel);
    assert.doesNotMatch(html, /Para una casa de 300 kWh/, rel);
    assert.doesNotMatch(html, /Lo inyectado vale cerca de la mitad/, rel);
    // Sin «Anterior: Caída de tensión» hardcodeado.
    assert.doesNotMatch(html, /Anterior: Caída de tensión/, rel);
    for (const re of enlaces) assert.match(html, re, rel);
  }
  // Cuántos paneles SÍ sigue mostrando su ruta y sus ideas clave.
  const solar = leer(ART_SOLAR);
  assert.match(solar, /Ruta de aprendizaje · Paso 2 de 2/);
  assert.match(solar, /Para una casa de 300 kWh al mes en Santiago/);
  assert.match(solar, /Lo inyectado vale cerca de la mitad de lo consumido/);
  assert.match(solar, /Siguiente: El contactor zumba: la espira de sombra rota →/);
});
