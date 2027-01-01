// Orientación para administradores (31 dic 2026): las respuestas se cruzan
// y nunca se afirma una causa, un puntaje ni que el edificio sea seguro.
import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs';
import { PREGUNTAS, deducir, ficha, hayFalla } from '../src/lib/diagnostico-edificio.mjs';
const txt = (d) => [...d.puede, ...d.revisar, ...d.hoy, ...d.mandar].map((x) => x.t).join('\n');
test('DE1: sin responder no deduce nada', () => { const d = deducir({}); assert.equal(d.algo, false); assert.equal(txt(d), ''); });
test('DE2: el mismo automático da pistas distintas según cuándo salta', () => {
  const s = new Set(['lluvia', 'uso', 'partida', 'azar'].map((cuando) => deducir({ pasa: ['automatico'], cuando }).puede[0].t)); assert.equal(s.size, 4);
  assert.match(txt(deducir({ pasa: ['automatico'], cuando: 'nose' })), /anota la hora/);
});
test('DE3: calor, agua, parpadeo general y falla en curso son urgentes; lo demás no', () => {
  for (const r of [{ pasa: ['calor'] }, { pasa: ['agua'] }, { pasa: ['parpadeo'], alcance: 'deptos' }, { pasa: ['automatico'], frecuencia: 'ahora' }]) assert.equal(deducir(r).nivel, 'urgente');
  assert.match(txt(deducir({ pasa: ['calor'] })), /nadie toque ni abra[\s\S]*132/);
  assert.equal(deducir({ pasa: ['parpadeo'], alcance: 'sector' }).nivel, 'pronto'); assert.equal(deducir({ pasa: ['nada'] }).nivel, 'planificar');
});
test('DE4: a quién afecta, la edad y el informe cambian por dónde partir', () => {
  assert.match(txt(deducir({ pasa: ['automatico'], alcance: 'sector' })), /No hace falta partir por todo/);
  assert.match(txt(deducir({ pasa: ['automatico'], alcance: 'todo' })), /corte de la distribuidora/);
  assert.match(txt(deducir({ pasa: ['automatico'], edad: '5' })), /cinco años para reclamar/); assert.doesNotMatch(txt(deducir({ pasa: ['nada'], edad: '5' })), /reclamar/);
  assert.match(txt(deducir({ motivo: 'mantencion', informe: 'pendientes' })), /pendientes del último informe/);
});
test('DE5: lo que quedó oculto no cuenta', () => {
  const r = { motivo: 'mantencion', pasa: ['nada'], cuando: 'lluvia', frecuencia: 'ahora', alcance: 'todo' };
  assert.equal(hayFalla(r), false); assert.equal(deducir(r).nivel, 'planificar'); assert.doesNotMatch(ficha(r), /llueve|ahora/); assert.equal(deducir(r).sinFalla, true);
});
test('DE6: ninguna combinación afirma causas, puntajes, normas incumplidas ni seguridad', () => {
  const op = (id) => [undefined, ...PREGUNTAS.find((q) => q.id === id).o.map(([v]) => v)]; let n = 0;
  for (const motivo of op('motivo')) for (const p of op('pasa')) for (const alcance of op('alcance')) for (const cuando of op('cuando')) for (const edad of op('edad')) for (const informe of op('informe')) {
    const d = deducir({ motivo, pasa: p ? [p] : [], alcance, cuando, edad, informe, equipos: ['bombas', 'ascensor', 'subterraneo'] }); n++;
    for (const x of d.puede) assert.match(x.t, /puede|hay que saber/);
    assert.doesNotMatch(txt(d), /está segur[oa]|incumpl|recable|probabilidad|puntaje|%|undefined/);
    for (const l of [d.puede, d.revisar, d.hoy, d.mandar]) assert.equal(new Set(l.map((x) => x.t)).size, l.length);
    if (d.algo) assert.ok(d.hoy.length + d.revisar.length + Number(d.sinFalla) > 0 || motivo, JSON.stringify([motivo, p]));
  }
  assert.ok(n > 20000);
});
test('DE7: la ficha de WhatsApp sale ordenada y sin líneas vacías', () => {
  const m = ficha({ motivo: 'falla', pasa: ['automatico', 'bomba'], alcance: 'sector', cuando: 'partida', frecuencia: 'mes', tipo: 'torre', unidades: '80', edad: '30', equipos: ['bombas'], informe: 'vieja' }, ' Ñuñoa ');
  assert.match(m, /^Hola Felipe[^\n]+\n\nComuna: Ñuñoa\nMotivo: .+\nQué ha pasado: .+\nAfecta: .+\nCuándo: .+\nCada cuánto: .+\nCondominio: un edificio, 31 a 80 unidades, 16 a 30 años\nTiene: .+\nÚltima revisión: .+\nPrioridad según la página: revísalo pronto$/);
  assert.doesNotMatch(ficha({}), /: *$/m);
});
test('DE8: la página la usa y ya no quedan las ocho preguntas de Sí o No', () => {
  const h = fs.readFileSync('dist/servicios-electricos/condominios/index.html', 'utf8');
  assert.match(h, /data-de/); assert.doesNotMatch(h, /¿Guardan los planos eléctricos|rv-sino/); for (const q of PREGUNTAS) assert.ok(h.includes(q.p), q.p);
  assert.match(h, /condominios\/programa\//);
});
