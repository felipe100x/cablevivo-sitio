// Auditoría de seguridad del 31 dic 2026: deja fijo lo corregido.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as embudo from '../functions/api/embudo.js';
import * as utm from '../functions/api/utm.js';
import * as plantilla from '../functions/api/plantilla-intencion.js';
import { handleSol } from '../functions/api/sol.js';
import { hayCupo, puedeLeerConteo } from '../functions/api/proteccion.js';

const leer = (f) => fs.readFileSync(new URL('../' + f, import.meta.url), 'utf8');
const kvFalso = () => { const m = new Map(); return { m, listas: 0, async get(k) { return m.get(k)?.v ?? null; }, async getWithMetadata(k) { return m.get(k) || { value: null, metadata: null }; }, async put(k, v, o) { m.set(k, { v, metadata: o?.metadata }); }, async list() { this.listas++; return { keys: [], list_complete: true }; } }; };
const pide = (cuerpo, h = {}) => new Request('https://cablevivo.cl/api/x', { method: 'POST', headers: { Origin: 'https://cablevivo.cl', 'content-type': 'application/json', 'user-agent': 'Mozilla/5.0', ...h }, body: typeof cuerpo === 'string' ? cuerpo : JSON.stringify(cuerpo) });
const TRES = [['embudo', embudo], ['utm', utm], ['plantilla', plantilla]];

test('los totales son privados: sin la clave no se leen ni se gasta KV', async () => {
  for (const [n, f] of TRES) {
    const kv = kvFalso();
    for (const [env, h] of [[{}, {}], [{ CONTEO_CLAVE: 'a'.repeat(30) }, {}], [{ CONTEO_CLAVE: 'a'.repeat(30) }, { 'x-conteo-clave': 'b'.repeat(30) }], [{ CONTEO_CLAVE: 'corta' }, { 'x-conteo-clave': 'corta' }]])
      assert.equal((await f.onRequest({ request: pide({ conteo: true }, h), env: { SOL_KV: kv, ...env } })).status, 403, n);
    assert.equal(kv.listas, 0, n);
    const ok = await f.onRequest({ request: pide({ conteo: true }, { 'x-conteo-clave': 'a'.repeat(30) }), env: { SOL_KV: kv, CONTEO_CLAVE: 'a'.repeat(30) } });
    assert.equal(ok.status, 200, n);
  }
  assert.equal(puedeLeerConteo(pide({}), { CONTEO_CLAVE: '' }), false);
});
test('la lista de espera no revela si un correo ya estaba', async () => {
  const env = { SOL_KV: kvFalso() }, d = { email: 'prueba@example.com', consentimiento: true };
  const a = await (await plantilla.onRequest({ request: pide(d), env })).text(), b = await (await plantilla.onRequest({ request: pide(d), env })).text();
  assert.equal(a, b); assert.equal(env.SOL_KV.m.size, 1);
});
test('cuerpos gigantes, rotos o vacíos se rechazan sin caerse', async () => {
  for (const [n, f] of TRES) for (const [c, s] of [['x'.repeat(5000), 413], ['{roto', 400], ['', 400], ['null', 400], ['[]', 400], ['5', 400]])
    assert.equal((await f.onRequest({ request: pide(c), env: { SOL_KV: kvFalso() } })).status, s, `${n} ${c.slice(0, 8)}`);
  let llamadas = 0; const r = await handleSol(pide('{"mensaje":"' + 'x'.repeat(9000) + '"}'), {}, async () => { llamadas++; });
  assert.equal(r.status, 413); assert.equal(llamadas, 0);
});
test('una conexión no puede gastar las escrituras del día', async () => {
  const kv = kvFalso(); const h = { 'cf-connecting-ip': '192.0.2.7' }; let ok = 0, frenos = 0;
  for (let i = 0; i < 40; i++) { const s = (await plantilla.onRequest({ request: pide({ email: `p${i}@example.com`, consentimiento: true }, h), env: { SOL_KV: kv } })).status; if (s === 200) ok++; if (s === 429) frenos++; }
  assert.deepEqual([ok, frenos, kv.m.size], [20, 20, 20]);
  const r = pide({}, { 'cf-connecting-ip': '192.0.2.8' }); assert.ok(hayCupo(r, 'z', 1, 0)); assert.ok(!hayCupo(r, 'z', 1, 1)); assert.ok(hayCupo(r, 'z', 1, 3600_000));
});
test('si el KV falla, el conteo responde 503 y no una caída', async () => {
  const kv = { ...kvFalso(), async put() { throw new Error('cupo'); } };
  assert.equal((await embudo.onRequest({ request: pide({ evento: 'llegada', herramienta: 'home' }), env: { SOL_KV: kv } })).status, 503);
  assert.equal((await utm.onRequest({ request: pide({ campaign: 'a' }), env: { SOL_KV: kv } })).status, 503);
});
test('política de contenido activa y sin comodines', () => {
  const h = leer('public/_headers'); assert.match(h, /^ {2}Content-Security-Policy: /m); assert.doesNotMatch(h, /Report-Only:/);
  const c = h.match(/Content-Security-Policy: (.*)/)[1]; assert.doesNotMatch(c, /\*|http:|'unsafe-eval'/);
  for (const d of ["object-src 'none'", "base-uri 'self'", "frame-ancestors 'self'", "form-action 'self'"]) assert.ok(c.includes(d), d);
});
test('boleta: el nombre de la empresa entra al informe como texto', () => {
  assert.match(leer('public/js/prueba-boleta.js'), /String\(estado\.empresa\)\.slice\(0, 60\)\.replace\(\/\[&<>"'\]\/g/);
});
