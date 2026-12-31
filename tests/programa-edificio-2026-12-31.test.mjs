// Programa de mantención del edificio: fechas, prioridades y textos.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { PARTIDAS, FRECUENCIAS, mesesDe, armar, periodo, leerPesos, pesos, mensaje, calendario, lista } from '../src/lib/programa-edificio.mjs';
const ini = { mes: 10, anio: 2026 };
const ms = (e, c) => mesesDe(e, c).map((t) => t.m);

test('toda combinación de estado y frecuencia cae dentro de los 12 meses y sin repetir mes', () => {
  for (const e of ['bien', 'falla', 'nose']) for (const [c] of FRECUENCIAS) {
    const m = ms(e, c); assert.ok(m.length >= 1, `${e} ${c}`); assert.ok(m.every((x) => x >= 0 && x < 12)); assert.equal(new Set(m).size, m.length);
    assert.equal(mesesDe(e, c)[0].tipo, { bien: 'mantener', falla: 'reparar', nose: 'inspeccionar' }[e]);
    // Nunca pasan más meses que los elegidos entre una tarea y la siguiente.
    m.slice(1).forEach((x, i) => assert.equal(x - m[i], c));
  }
  assert.deepEqual(ms('bien', 3), [2, 5, 8, 11]); assert.deepEqual(ms('falla', 3), [0, 3, 6, 9]); assert.deepEqual(ms('bien', 12), [2]);
  assert.deepEqual(ms('bien', 999), [2]);
});
test('lo que falla va primero, lo que no hay queda fuera y el año cambia bien', () => {
  const p = armar({ tableros: { estado: 'bien', cada: 12 }, bombas: { estado: 'falla', cada: 3, costo: 100000 }, grupo: { estado: 'no' }, luces: { estado: 'nose', cada: 6 } }, ini);
  assert.deepEqual(p.porPrioridad.map((f) => f.id), ['bombas', 'luces', 'tableros']);
  assert.deepEqual(p.porPrioridad.map((f) => f.prioridad), ['Alta', 'Media', 'Normal']);
  assert.equal(p.total, 100000); assert.equal(p.sinCosto, 2);
  assert.equal(periodo(ini), 'noviembre de 2026 a octubre de 2027');
  assert.deepEqual([p.meses[2].mes, p.meses[2].anio], [0, 2027]);
  assert.equal(p.filas.find((f) => f.id === 'bombas').frase, 'Reparar en noviembre. Después, mantención en febrero, mayo y agosto.');
  assert.equal(armar({}, ini).filas.length, 0);
});
test('los pesos aceptan puntos y signo, y no aceptan basura', () => {
  assert.equal(leerPesos('$ 1.200.000'), 1200000); assert.equal(leerPesos('abc'), 0); assert.equal(leerPesos(''), 0); assert.equal(leerPesos('99999999999999'), 999999999);
  assert.equal(pesos(1200000), '$1.200.000'); assert.equal(lista(['a', 'b', 'c']), 'a, b y c'); assert.equal(lista(['a', 'iluminación']), 'a e iluminación');
});
test('el mensaje no lleva costos ni nombre del edificio', () => {
  const t = mensaje(armar({ bombas: { estado: 'falla', cada: 3, costo: 987654 } }, ini), 'Maipú');
  assert.match(t, /Comuna: Maipú\./); assert.match(t, /Para reparar: tablero de bombas\./); assert.doesNotMatch(t, /987/);
});
test('el calendario es válido: un aviso por mes, líneas cortas y sin comas sueltas', () => {
  const p = armar({ emergencia: { estado: 'falla', cada: 1 }, tableros: { estado: 'bien', cada: 12 }, grupo: { estado: 'nose', cada: 2 } }, ini);
  const c = calendario(p, new Date('2026-12-31T12:00:00Z'));
  assert.equal(c.match(/BEGIN:VEVENT/g).length, 12); assert.equal(c.match(/END:VEVENT/g).length, 12);
  assert.ok(c.split('\r\n').every((l) => Buffer.byteLength(l) <= 75)); assert.match(c, /DTSTART;VALUE=DATE:20270101/); assert.match(c, /DTSTAMP:20261231T120000Z/);
  assert.equal(new Set(c.match(/UID:.*/g)).size, 12);
  assert.ok(c.replace(/\r\n /g, '').split('\r\n').filter((l) => /^SUMMARY/.test(l)).every((l) => !/[^\\],/.test(l)));
});
test('la página publicada trae fuentes oficiales, límites y no guarda nada', () => {
  const h = fs.readFileSync('dist/servicios-electricos/condominios/programa/index.html', 'utf8');
  for (const p of PARTIDAS) assert.ok(h.includes(p.nombre), p.nombre);
  assert.match(h, /diariooficial\.interior\.gob\.cl/); assert.match(h, /RIC-N08/); assert.match(h, /propuesta/);
  const js = fs.readFileSync('src/pages/servicios-electricos/condominios/programa.astro', 'utf8');
  assert.doesNotMatch(js, /localStorage|sessionStorage|document\.cookie|fetch\(|sendBeacon/);
  assert.match(fs.readFileSync('dist/servicios-electricos/condominios/index.html', 'utf8'), /\/servicios-electricos\/condominios\/programa\//);
});
