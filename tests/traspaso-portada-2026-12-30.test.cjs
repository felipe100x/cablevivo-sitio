// De la portada a la calculadora de caída (30 dic 2026): lo que se elige
// en la vista previa llega igual a la vista simple y al cálculo completo.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const leer = (r) => fs.readFileSync(path.join(__dirname, '..', r), 'utf8');
const CF = require('../public/js/calc-facil.js');
const Cable = require('../public/js/seccion-cable.js');
const Motor = require('../public/js/calculadora-caida-tension.js');

test('TP1: las cuatro secciones y todas las distancias de la portada caben en la vista simple', () => {
  for (const S of [1.5, 2.5, 4, 6]) for (let L = 10; L <= 150; L += 5) {
    assert.deepEqual(CF.deEnlace(`?I=10&L=${L}&S=${S}`), { equipo: 'bomba', watts: 1870, metros: L, cable: S });
  }
});
test('TP2: portada, vista simple y motor completo dan la misma tensión', () => {
  for (const [S, espera] of [[1.5, 201.7], [2.5, 209], [4, 213.1], [6, 215.4]]) {
    const portada = 220 - (2 * 80 * 0.0172 * 10) / S;
    assert.equal(portada.toFixed(1), espera.toFixed(1));
    const d = CF.deEnlace(`?I=10&L=80&S=${S}`);
    const simple = 220 - CF.cable(d, Cable).actual.caida;
    assert.ok(Math.abs(simple - portada) < 0.5, `${S} mm²: ${simple} y ${portada}`);
    const m = Motor.caidaTension({ U: 220, sistema: 'monofasico', I: 10, L: 80, S, material: 'cobre', tempC: 20, cosPhi: 0.85 });
    assert.ok(Math.abs(m.uFinal - portada) < 0.05);
  }
});
test('TP3: sin datos no cambia nada; un valor inválido deja el del ejemplo', () => {
  assert.equal(CF.deEnlace(''), null);
  assert.equal(CF.deEnlace('?utm_source=x'), null);
  assert.deepEqual(CF.deEnlace('?L=-5&S=99&I=abc'), { equipo: 'bomba', watts: 1870, metros: 80, cable: 2.5 });
  assert.equal(CF.deEnlace('?S=desconocida').cable, 0);
});
test('TP4: lo que la vista simple no puede mostrar entero no se muestra a medias', () => {
  for (const q of ['U=380', 'sistema=trifasico', 'material=aluminio', 'modo=potencia', 'tempC=70']) assert.equal(CF.deEnlace(`?I=10&L=80&S=4&${q}`), null, q);
  for (const q of ['?L=300', '?L=1', '?L=80.5', '?S=25', '?I=11.3', '?I=60']) assert.equal(CF.deEnlace(q), null, q);
});
test('TP5: la portada actualiza el enlace y lo guardado no se mezcla con sus datos', () => {
  assert.match(leer('src/components/VistaPreviaCaida.astro'), /enlace\.search = new URLSearchParams\(\{ I: '10', L: String\(largo\), S: String\(seccion\) \}\)/);
  assert.match(leer('public/js/calculadora-ui.js'), /if \(!Object\.keys\(aplicados\)\.length\) \{ restaurarGuardado\(\); return; \}/);
});
