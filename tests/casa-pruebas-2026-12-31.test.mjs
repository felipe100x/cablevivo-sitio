import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PUNTOS, responder, coma } from '../src/lib/casa-pruebas.mjs';

const r = (id, e) => responder(id, e);
test('enchufe: un hervidor cabe justo y dos aparatos grandes ya se pasan', () => {
  assert.equal(r('enchufe', { activos: [] }).nivel, 'bien');
  assert.equal(r('enchufe', { activos: ['hervidor'] }).nivel, 'ojo');
  const p = PUNTOS.find((x) => x.id === 'enchufe');
  for (const [a] of p.cargas) for (const [b] of p.cargas) if (a !== b) assert.equal(r('enchufe', { activos: [a, b] }).nivel, 'mal', a + b);
  assert.match(r('enchufe', { activos: ['hervidor', 'estufa'] }).texto, /18,2 A/);
  assert.equal(r('enchufe', { activos: ['horno'] }).nivel, 'ojo');
});
test('enchufe: si quema manda la alarma aunque no haya sobrecarga', () => {
  const q = r('enchufe', { activos: [], quema: true });
  assert.equal(q.nivel, 'mal'); assert.match(q.texto, /no abras la placa/); assert.match(q.texto, /Bomberos al 132/);
});
test('empalme: 25, 40 y 50 A son 5, 8 y 10 kW, y el corte llega al pasarse', () => {
  const todo = ['estufa', 'termo', 'horno'];
  assert.equal(r('empalme', { activos: todo, limite: '25' }).nivel, 'mal');
  assert.equal(r('empalme', { activos: todo, limite: '40' }).nivel, 'bien');
  assert.equal(r('empalme', { activos: todo, limite: '40' }).lectura, '6,4 kW de 8 kW');
  assert.equal(r('empalme', { activos: [], limite: '50' }).lectura, '0 kW de 10 kW');
});
test('cargador: 7 kW no caben en 25 A, van justos en 40 A y holgados en 50 A', () => {
  assert.deepEqual(['25', '40', '50'].map((limite) => r('cargador', { activos: [], limite }).nivel), ['mal', 'ojo', 'bien']);
});
test('paneles: coincide con el ejemplo publicado de la calculadora solar', () => {
  assert.equal(r('paneles', { valor: 300 }).paneles, 5);
  assert.equal(r('paneles', { valor: 50 }).titulo, 'Necesitas 1 panel de 550 W');
  assert.match(r('paneles', { valor: 1000 }).texto, /En el dibujo caben 6/);
});
test('síntomas: cada opción responde y ninguna invita a insistir ni a puentear', () => {
  for (const p of PUNTOS.filter((x) => x.sintomas)) {
    assert.equal(r(p.id, {}).lectura, 'Funcionando normal');
    for (const s of p.sintomas) { const x = r(p.id, { sintoma: s.id }); assert.ok(x.titulo && x.texto && ['bien', 'ojo', 'mal'].includes(x.nivel), s.id); }
  }
  assert.match(r('tablero', { sintoma: 'instante' }).texto, /una sola vez/);
  assert.match(r('tablero', { sintoma: 'lluvia' }).texto, /No lo puentees/);
  assert.match(r('bomba', { sintoma: 'zumba' }).texto, /No la desarmes/);
  assert.equal(responder('no-existe'), null); assert.equal(coma(5), '5'); assert.equal(coma(9.09), '9,1');
});
test('página: cada punto trae su prueba, su salida y la nota de simulación', () => {
  const h = fs.readFileSync(new URL('../dist/index.html', import.meta.url), 'utf8');
  assert.equal((h.match(/data-c3-carga=/g) || []).length, 14);
  assert.equal((h.match(/data-c3-sintoma=/g) || []).length, 12);
  assert.match(h, /Es una simulación para orientarte/);
  for (const p of PUNTOS) assert.ok(h.includes(`id="c3-${p.id}"`) && h.includes(p.guia), p.id);
});
test('dibujo: un cuadro con hora anterior al toque no lo detiene', () => {
  const js = fs.readFileSync(new URL('../src/scripts/casa3d.js', import.meta.url), 'utf8');
  assert.match(js, /dt = Math\.max\(0, /); assert.match(js, /Math\.max\(0, \(t - desde\) \/ 1000\)/);
});
