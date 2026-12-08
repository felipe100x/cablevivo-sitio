// chat-sol.test.cjs — Widget de chat «Sol» en TODAS las páginas, 7 dic 2026.
// Se corre con: node --test tests/chat-sol.test.cjs
// Requiere haber corrido antes `npm run build` (lee dist/).
// Cubre: el widget existe en las 12 páginas con Layout menos la 404, el
// panel NO trae texto de límites ni de gratuidad (corrección del usuario,
// 7 dic 2026: los topes siguen en el proxy y solo se muestran al chocar
// con ellos, con su mensaje corto), el saludo se adapta a la página, el
// fetch va a /api/sol con la página actual, y el panel se abre sin JS
// (<details>/<summary>).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const RAIZ = path.join(__dirname, '..');
const DIST = path.join(RAIZ, 'dist');
const leer = (rel) => fs.readFileSync(path.join(DIST, rel), 'utf8');

const SOLAR = 'guias/energia-solar/cuantos-paneles-solares-necesito-para-una-casa/index.html';
const CAIDA = 'guias/fallas/caida-de-tension-cable-largo/index.html';
const HOME = 'index.html';
const CALC_CAIDA = 'calculadoras/caida-de-tension/index.html';
const CALC_SOLAR = 'calculadoras/cuantos-paneles-solares/index.html';

// Las 12 páginas con Layout que llevan el widget (el build son 13
// páginas: estas 12 + la 404, que NO lo lleva).
const CON_WIDGET = [
  'index.html',
  'guias/index.html',
  'guias/fallas/index.html',
  'guias/energia-solar/index.html',
  SOLAR,
  CAIDA,
  'calculadoras/index.html',
  CALC_CAIDA,
  CALC_SOLAR,
  'feed/index.html',
  'mapa-del-sitio/index.html',
  'sobre/index.html',
];

test('W1: el widget existe en el artículo solar', () => {
  const html = leer(SOLAR);
  assert.ok(html.includes('id="sol-chat"'), 'falta el details del chat');
  assert.ok(html.includes('Pregúntale a Sol'), 'falta el botón');
  assert.ok(html.includes('id="sol-form"'), 'falta el formulario');
  assert.ok(html.includes('id="sol-input"'), 'falta el input');
});

test('W2: el widget SÍ está en home, caída y calculadoras (ya no es solo solar)', () => {
  for (const rel of [HOME, CAIDA, CALC_CAIDA, CALC_SOLAR]) {
    assert.ok(leer(rel).includes('id="sol-chat"'), `falta el widget en ${rel}`);
  }
});

test('W3: el panel NO trae texto de límites ni de gratuidad (corrección 7 dic)', () => {
  for (const rel of [SOLAR, HOME, CALC_CAIDA]) {
    const html = leer(rel).replace(/\s+/g, ' ');
    assert.ok(!html.includes('15 preguntas por minuto'), `sigue el 15/min en ${rel}`);
    assert.ok(!html.includes('450 al día'), `sigue el 450/día en ${rel}`);
    assert.ok(!html.includes('500 al día'), `sigue el 500/día en ${rel}`);
    assert.ok(!html.includes('Nunca se paga nada'), `sigue el nunca-paga en ${rel}`);
    assert.ok(!html.includes('Es gratis'), `sigue el gratis en ${rel}`);
    assert.ok(!html.includes('sol-limites'), `sigue el bloque de límites en ${rel}`);
  }
  // El widget sí muestra el mensaje corto del proxy cuando choca con un
  // límite: el 429 trae `error` y se pinta tal cual, sin taparlo con el
  // mensaje genérico de caída.
  const comp = fs.readFileSync(path.join(RAIZ, 'src/components/ChatSol.astro'), 'utf8');
  assert.ok(comp.includes('data.error'), 'el widget no pinta el error del proxy (429)');
  assert.ok(/data\.respuesta[\s\S]*data\.error[\s\S]*CAIDA/.test(comp), 'el orden respuesta → error → caída no está en el widget');
});

test('W4: el widget habla con /api/sol y limita el mensaje a 500 caracteres', () => {
  const html = leer(SOLAR);
  assert.ok(html.includes('/api/sol'), 'el fetch no va a /api/sol');
  assert.ok(/fetch\(["']\/api\/sol["']/.test(html), 'el fetch no va a /api/sol');
  assert.ok(html.includes('maxlength="500"'), 'falta maxlength 500');
  assert.ok(html.includes('/api/sol'), 'falta la ruta del proxy');
});

test('W5: apertura sin JS (details/summary) y aviso genérico de no dimensionar', () => {
  const html = leer(SOLAR);
  assert.ok(html.includes('<details class="sol-chat"'), 'no es details/summary');
  assert.ok(html.includes('id="sol-cerrar"'), 'falta el botón Cerrar dentro del panel');
  assert.ok(html.includes('Sol no dimensiona tu instalación'), 'falta el aviso genérico de instalador');
  assert.ok(!html.includes('Sol no dimensiona tu casa'), 'sigue el aviso viejo «tu casa»');
  // 7 dic 2026, corrección 23:22: la licencia SEC clase A está OTORGADA
  // desde el 25/04/2025 (certificado e-RNII vigente hasta el 07/03/2027),
  // así que el botón SÍ afirma la certificación con el texto exacto
  // «Hablar con un instalador certificado clase A». Se verifica sobre el
  // markup del widget en el HTML construido, no sobre toda la página (los
  // artículos sí hablan de la SEC/RIC). La certificación solo se menciona
  // en ese botón: una sola aparición de «certificado» en el widget, sin
  // la sigla SEC y sin «certificada».
  const inicio = html.indexOf('<details class="sol-chat"');
  const fin = html.indexOf('</details>', inicio);
  const widget = html.slice(inicio, fin);
  assert.ok(widget.length > 0, 'no se pudo aislar el widget en el HTML');
  assert.ok(widget.includes('Hablar con un instalador certificado clase A'), 'el botón no dice el texto certificado exacto');
  assert.strictEqual((widget.match(/certificado/g) || []).length, 1, '«certificado» aparece fuera del botón');
  assert.ok(!widget.includes('SEC'), 'el widget menciona la sigla SEC');
  assert.ok(!widget.includes('certificada'), 'el widget menciona certificación en femenino');
});

test('W7: en móvil el panel es lámina inferior con su propio botón Cerrar', () => {
  const comp = fs.readFileSync(path.join(RAIZ, 'src/components/ChatSol.astro'), 'utf8');
  assert.ok(comp.includes('id="sol-cerrar"'), 'falta el botón Cerrar dentro del panel');
  assert.ok(comp.includes('@media (max-width: 720px)'), 'falta la lámina inferior en móvil');
  assert.ok(comp.includes('border-radius: 16px 16px 0 0'), 'la lámina no tiene el borde superior redondeado');
});

test('W6: Layout monta el widget en todas las páginas; el slug ya no lo monta', () => {
  const comp = fs.readFileSync(path.join(RAIZ, 'src/components/ChatSol.astro'), 'utf8');
  assert.ok(comp.includes('details class="sol-chat"'), 'componente sin details');
  const layout = fs.readFileSync(path.join(RAIZ, 'src/layouts/Layout.astro'), 'utf8');
  assert.ok(layout.includes('import ChatSol'), 'Layout no importa ChatSol');
  assert.ok(layout.includes('<ChatSol pagina={ruta}'), 'Layout no monta ChatSol con la ruta');
  assert.ok(layout.includes('sinSol'), 'Layout no tiene la exclusión para la 404');
  const slug = fs.readFileSync(path.join(RAIZ, 'src/pages/guias/[...slug].astro'), 'utf8');
  assert.ok(!slug.includes('ChatSol'), 'el slug sigue montando el widget');
  const notFound = fs.readFileSync(path.join(RAIZ, 'src/pages/404.astro'), 'utf8');
  assert.ok(notFound.includes('sinSol'), 'la 404 no excluye el widget');
});

test('W8: el widget está en las 12 páginas con Layout y NO en la 404', () => {
  for (const rel of CON_WIDGET) {
    assert.ok(leer(rel).includes('id="sol-chat"'), `falta el widget en ${rel}`);
    assert.ok(leer(rel).includes('data-pagina='), `falta data-pagina en ${rel}`);
  }
  assert.ok(!leer('404.html').includes('id="sol-chat"'), 'el widget se coló en la 404');
});

test('W9: el saludo se adapta a la página', () => {
  assert.ok(leer(SOLAR).includes('Pregúntame sobre paneles solares, Net Billing'), 'saludo solar');
  assert.ok(leer(CAIDA).includes('Pregúntame sobre caída de tensión, la regla del 3%'), 'saludo caída');
  assert.ok(leer(CALC_CAIDA).includes('Pregúntame sobre esta calculadora: largo, corriente'), 'saludo calculadora de caída');
  assert.ok(leer(CALC_SOLAR).includes('Pregúntame sobre esta calculadora: consumo, horas sol pico'), 'saludo calculadora solar');
  assert.ok(leer(HOME).includes('Pregúntame sobre el contenido de CABLE VIVO'), 'saludo genérico en home');
  assert.ok(leer('sobre/index.html').includes('Pregúntame sobre el contenido de CABLE VIVO'), 'saludo genérico en sobre');
});

test('W10: el fetch envía la página actual en el campo pagina', () => {
  const comp = fs.readFileSync(path.join(RAIZ, 'src/components/ChatSol.astro'), 'utf8');
  assert.ok(comp.includes('dataset.pagina'), 'el widget no lee la página del atributo');
  assert.ok(/JSON\.stringify\(\{\s*mensaje: texto, sesion, pagina\s*\}\)/.test(comp), 'el POST no incluye pagina');
  assert.ok(leer(HOME).includes('data-pagina="/"'), 'home sin data-pagina="/"');
  assert.ok(leer(CALC_SOLAR).includes('data-pagina="/calculadoras/cuantos-paneles-solares/"'), 'calc solar sin su data-pagina');
});

test('W12: botón de contacto al pie del panel (7 dic 2026)', () => {
  const comp = fs.readFileSync(path.join(RAIZ, 'src/components/ChatSol.astro'), 'utf8');
  const WA = 'https://wa.me/56940338277?text=Hola%2C%20vengo%20del%20sitio%20CABLE%20VIVO';
  const MAIL = 'mailto:contacto@cablevivo.cl';
  // El componente trae los dos enlaces exactos y el texto del botón.
  assert.ok(comp.includes(WA), 'falta el enlace de WhatsApp con mensaje prellenado');
  assert.ok(comp.includes(MAIL), 'falta el mailto de contacto');
  assert.ok(comp.includes('Hablar con un instalador certificado clase A'), 'falta el texto del botón');
  assert.ok(comp.includes('target="_blank"'), 'WhatsApp no abre en pestaña nueva');
  assert.ok(comp.includes('rel="noopener"'), 'falta rel=noopener en el enlace externo');
  // El bloque de contacto va en flujo normal dentro del panel (sin
  // position fixed/absolute que pueda tapar el campo o el botón Enviar),
  // después del formulario y del aviso.
  const regla = comp.match(/\.sol-contacto \{[^}]*\}/);
  assert.ok(regla, 'falta la regla CSS .sol-contacto');
  assert.ok(!/position\s*:/.test(regla[0]), 'el bloque de contacto usa position y podría tapar el campo');
  assert.ok(comp.indexOf('sol-form') < comp.indexOf('sol-contacto'), 'el contacto no va después del formulario');
  assert.ok(comp.indexOf('sol-aviso') < comp.indexOf('sol-contacto'), 'el contacto no va después del aviso');
  // En el HTML construido: el botón y los dos enlaces están en las 12
  // páginas con widget, y el botón NO dice «Felipe» (el texto certificado
  // exacto es el único que menciona certificación).
  for (const rel of CON_WIDGET) {
    const html = leer(rel);
    assert.ok(html.includes('Hablar con un instalador certificado clase A'), `falta el botón de contacto en ${rel}`);
    assert.ok(html.includes(WA), `falta el enlace de WhatsApp en ${rel}`);
    assert.ok(html.includes(MAIL), `falta el mailto en ${rel}`);
    const inicio = html.indexOf('<details class="sol-chat"');
    const widget = html.slice(inicio, html.indexOf('</details>', inicio));
    assert.ok(!widget.includes('Hablar con Felipe'), `el botón dice Felipe en ${rel}`);
    assert.ok(widget.includes('Hablar con un instalador certificado clase A'), `el botón no dice el texto certificado en ${rel}`);
  }
  // La 404 no lleva widget y por tanto tampoco contacto.
  assert.ok(!leer('404.html').includes('Hablar con un instalador certificado clase A'), 'el contacto se coló en la 404');
});

test('W11: el botón es compacto y visible, con pulso que respeta reduced-motion', () => {
  const comp = fs.readFileSync(path.join(RAIZ, 'src/components/ChatSol.astro'), 'utf8');
  assert.ok(comp.includes('@keyframes sol-pulso'), 'falta el pulso de atención');
  assert.ok(comp.includes('animation: sol-pulso'), 'el botón no usa el pulso');
  assert.ok(comp.includes('prefers-reduced-motion: reduce'), 'el pulso no respeta reduced-motion');
  // ACTUALIZACIÓN JUSTIFICADA (8 dic 2026, corrección Sol): el botón de
  // escritorio es compacto («☀ Sol», padding 0.6rem 0.9rem, igual que en
  // móvil). El texto largo «Pregúntale a Sol» (0.85rem 1.35rem, 227×62 px)
  // tapaba el 17 % del ancho de los campos de la columna derecha en las
  // calculadoras; medido antes/después, el tapa baja a 0 en escritorio.
  assert.ok(comp.includes('padding: 0.6rem 0.9rem'), 'el botón no es compacto');
  assert.ok(leer(HOME).includes('Pregúntale a Sol'), 'falta la etiqueta del botón en home');
});

test('W13: al llegar la respuesta de Sol el chat baja al final (B5, cacería de bugs 8 dic 2026)', () => {
  const comp = fs.readFileSync(path.join(RAIZ, 'src/components/ChatSol.astro'), 'utf8');
  // El scroll ya existía al agregar el mensaje; faltaba al reemplazar el
  // «Sol está escribiendo…» por la respuesta, y el último mensaje quedaba
  // cortado (había que desplazar a mano para leerlo entero).
  assert.strictEqual((comp.match(/lista\.scrollTop = lista\.scrollHeight;/g) || []).length, 2, 'el scroll debe estar en agregar() y en el finally');
  const fin = comp.indexOf('} finally {');
  assert.ok(fin > 0, 'falta el finally');
  assert.ok(comp.indexOf('lista.scrollTop = lista.scrollHeight;', fin) > fin, 'el finally no baja al final');
});
