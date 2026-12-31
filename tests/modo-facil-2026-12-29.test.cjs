// Modo fácil de las calculadoras (29 dic 2026, Felipe: «difícil de
// entender para una persona común y corriente»): tres preguntas, una
// respuesta en español normal y el cálculo completo plegado debajo.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const raiz = path.join(__dirname, '..');
const leer = (r) => fs.readFileSync(path.join(raiz, r), 'utf8');
const CF = require('../public/js/calc-facil.js');
const Cable = require('../public/js/seccion-cable.js');
const Solar = require('../public/js/calculadora-solar.js');
const PAG = { caida: 'caida-de-tension', seccion: 'seccion-de-cable', solar: 'cuantos-paneles-solares' };

test('F1: las tres páginas traen el modo fácil antes del cálculo completo, y este parte plegado', () => {
  for (const [tipo, ruta] of Object.entries(PAG)) {
    const h = leer(`dist/calculadoras/${ruta}/index.html`);
    assert.match(h, new RegExp(`data-calc-facil="${tipo}"`));
    assert.match(h, /<details class="modo-tecnico" id="calculo-completo">/);
    assert.ok(h.indexOf('data-calc-facil') < h.indexOf('id="calculo-completo"'));
    assert.ok(h.indexOf('<h1') > h.indexOf('data-calc-facil'), 'el H1 va dentro de la banda');
  }
});
test('F2: el ejemplo escrito en el HTML es el que da el motor (se ve igual sin JS)', () => {
  const c = CF.cable({ equipo: 'bomba', watts: 1870, metros: 80, cable: 2.5 }, Cable);
  assert.equal(Math.round(220 - c.actual.caida), 209);
  assert.equal(c.nivel, 'mal'); assert.equal(c.conviene.seccion, 6);
  assert.equal(Math.round(220 - c.conviene.caida), 215);
  const hc = leer('dist/calculadoras/caida-de-tension/index.html');
  assert.match(hc, /data-cf-numero[^>]*>209</); assert.match(hc, /uno de 6 mm² perdería menos: llegarían cerca de 215 volts/);
  const s = CF.cable({ equipo: 'enchufes', watts: 3520, metros: 20, cable: 0, metodo: 'a1' }, Cable);
  assert.equal(s.conviene.seccion, 2.5); assert.equal(s.manda, 'minimo');
  assert.match(leer('dist/calculadoras/seccion-de-cable/index.html'), /data-cf-numero[^>]*>2,5</);
  const p = CF.solar({ kwh: 300, cubrir: 1, hsp: 5.73 }, Solar);
  assert.equal(p.paneles, 5); assert.equal(p.techoNecesario, 13); assert.equal(Math.round(p.generacionMensual), 348);
  assert.match(leer('dist/calculadoras/cuantos-paneles-solares/index.html'), /Ocupan unos 13 m² de techo y producen cerca de 348 kWh al mes/);
});
test('F3: seguridad — nunca recomienda un cable que no aguante el consumo, y avisa si el tuyo se recalienta', () => {
  for (const watts of [440, 2200, 3520, 6600, 7040, 8800]) for (const metros of [2, 20, 80, 150]) for (const metodo of ['a1', 'b1', 'e']) for (const cable of [0, 1.5, 2.5, 4, 6, 10, 16]) {
    const r = CF.cable({ equipo: watts === 440 ? 'luces' : 'enchufes', watts, metros, cable, metodo }, Cable);
    if (r.conviene) { assert.ok(r.conviene.ic >= watts / 220); assert.ok(r.conviene.caidaPct <= 3); assert.ok(r.conviene.seccion >= (watts === 440 ? 1.5 : 2.5)); }
    if (r.actual && r.actual.ic < watts / 220) assert.equal(r.nivel, 'peligro');
    if (r.actual && r.nivel === 'bien') assert.ok(r.actual.seccion >= r.conviene.seccion);
  }
});
test('F4: las preguntas y respuestas fáciles no usan jerga', () => {
  for (const ruta of Object.values(PAG)) {
    const h = leer(`dist/calculadoras/${ruta}/index.html`);
    const f = h.slice(h.indexOf('data-cf-form'), h.indexOf('id="calculo-completo"')).replace(/<[^>]+>/g, ' ');
    assert.doesNotMatch(f, /ramal|monofásic|cos φ|ampacidad|HSP|resistividad|veredicto|sección|alimentador/i);
  }
});
test('F5: lo que se toca se ve: cuadro de marca en fichas y cotizador, flecha en los enlaces', () => {
  const css = leer('src/styles/facil.css');
  assert.match(css, /\.ficha::after \{/); assert.match(css, /\.tablero-inicio li a::after/);
  assert.match(leer('dist/servicios-electricos/index.html'), /\.br::after/);
});
test('F6: celular — barra inferior en vez de botones flotantes, y sin «tel:»', () => {
  for (const r of ['index.html', 'calculadoras/index.html', 'diagnostico/index.html']) {
    const h = leer('dist/' + r);
    assert.equal((h.match(/class="barra-movil"/g) || []).length, 1); assert.doesNotMatch(h, /href="tel:/);
  }
  assert.match(leer('src/styles/facil.css'), /@media \(max-width: 1023px\) \{\s*body \{ padding-bottom/);
});
