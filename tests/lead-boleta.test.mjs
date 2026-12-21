// Tests de functions/api/lead-boleta.js (frente B, 10 dic 2026).
// Uso: node --test tests/lead-boleta.test.mjs  (desde la raíz de la copia)
// No toca red ni Cloudflare: el KV se simula con un Map.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validarLead, onRequest, MAX_BODY_BYTES } from '../functions/api/lead-boleta.js';

const valido = {
  email: 'prueba@ejemplo.cl',
  consumoKwh: 300,
  comercializadora: 'CGE',
  montoPesos: 72660,
  consentimientoInforme: true,
  consentimientoComercial: false,
  informe: '3 paneles, 1,65 kWp.',
};

function ctx(datos, env = {}) {
  return {
    request: new Request('https://cablevivo.cl/api/lead-boleta', {
      method: 'POST',
      headers: { 'content-type': 'application/json', Origin: 'https://cablevivo.cl', 'cf-connecting-ip': `192.0.2.${Math.floor(Math.random()*250)+1}` },
      body: typeof datos === 'string' ? datos : JSON.stringify(datos),
    }),
    env,
  };
}

function kvFalso() {
  const mapa = new Map();
  return {
    mapa,
    put: async (k, v) => { mapa.set(k, v); },
  };
}

test('validarLead: payload válido pasa', () => {
  assert.deepEqual(validarLead(valido), { ok: true, errores: [] });
});

test('validarLead: email inválido, consumo fuera de rango y sin consentimiento se rechazan', () => {
  assert.equal(validarLead({ ...valido, email: 'no-es-correo' }).ok, false);
  assert.equal(validarLead({ ...valido, consumoKwh: 0 }).ok, false);
  assert.equal(validarLead({ ...valido, consumoKwh: 100001 }).ok, false);
  assert.equal(validarLead({ ...valido, consumoKwh: 300.5 }).ok, false);
  assert.equal(validarLead({ ...valido, consentimientoInforme: false }).ok, false);
  assert.equal(validarLead({ ...valido, consentimientoInforme: undefined }).ok, false);
  assert.equal(validarLead(null).ok, false);
  assert.equal(validarLead('texto').ok, false);
});

test('onRequest: sin binding LEADS_KV responde 503 envio_no_configurado, nunca 200', async () => {
  const res = await onRequest(ctx(valido, {}));
  assert.equal(res.status, 503);
  const cuerpo = await res.json();
  assert.equal(cuerpo.error, 'envio_no_configurado');
  assert.equal(cuerpo.ok, false);
});

// Ítem 6, 10 dic 2026: la página /prueba-boleta/ distingue el 503 por
// código de estado, pero el mensaje del cuerpo es el contrato que ve
// cualquier otro consumidor: debe existir y decir que nada quedó guardado.
test('onRequest: el 503 incluye mensaje que dice que el correo no quedó guardado', async () => {
  const res = await onRequest(ctx(valido, {}));
  const cuerpo = await res.json();
  assert.equal(typeof cuerpo.mensaje, 'string');
  assert.match(cuerpo.mensaje, /aún no está configurado/);
  assert.match(cuerpo.mensaje, /en pantalla/);
});

test('onRequest: con KV e informe ausente guarda con informe null y responde 200', async () => {
  const kv = kvFalso();
  const sinInforme = { ...valido };
  delete sinInforme.informe;
  const res = await onRequest(ctx(sinInforme, { LEADS_KV: kv }));
  assert.equal(res.status, 200);
  const guardado = JSON.parse([...kv.mapa.values()][0]);
  assert.equal(guardado.informe, null);
  assert.equal(guardado.comercializadora, 'CGE');
});

test('onRequest: con KV guarda el lead y responde 200 con id', async () => {
  const kv = kvFalso();
  const res = await onRequest(ctx(valido, { LEADS_KV: kv }));
  assert.equal(res.status, 200);
  const cuerpo = await res.json();
  assert.equal(cuerpo.ok, true);
  assert.match(cuerpo.id, /^lead-boleta-/);
  assert.equal(kv.mapa.size, 1);
  const guardado = JSON.parse([...kv.mapa.values()][0]);
  assert.equal(guardado.email, 'prueba@ejemplo.cl');
  assert.equal(guardado.consumoKwh, 300);
  assert.equal(guardado.consentimientoInforme, true);
  assert.equal(guardado.origen, 'prueba-boleta');
});

test('onRequest: payload inválido responde 400 sin tocar KV', async () => {
  const kv = kvFalso();
  const res = await onRequest(ctx({ ...valido, email: 'mal' }, { LEADS_KV: kv }));
  assert.equal(res.status, 400);
  assert.equal(kv.mapa.size, 0);
});

test('onRequest: JSON roto responde 400; método GET responde 405', async () => {
  const resJson = await onRequest(ctx('{roto', { LEADS_KV: kvFalso() }));
  assert.equal(resJson.status, 400);
  const resGet = await onRequest({
    request: new Request('https://cablevivo.cl/api/lead-boleta', { method: 'GET' }),
    env: { LEADS_KV: kvFalso() },
  });
  assert.equal(resGet.status, 405);
});

test('onRequest: cuerpo mayor que MAX_BODY_BYTES responde 413', async () => {
  const grande = { ...valido, informe: 'x'.repeat(MAX_BODY_BYTES) };
  const res = await onRequest(ctx(grande, { LEADS_KV: kvFalso() }));
  assert.equal(res.status, 413);
});

test('onRequest: Origin ajeno o ausente responde 403 sin tocar KV (M6)', async () => {
  const kv = kvFalso();
  for (const headers of [{ 'content-type': 'application/json', Origin: 'https://ejemplo-malicioso.cl' }, { 'content-type': 'application/json' }]) {
    const res = await onRequest({ request: new Request('https://cablevivo.cl/api/lead-boleta', { method: 'POST', headers, body: JSON.stringify(valido) }), env: { LEADS_KV: kv } });
    assert.equal(res.status, 403);
  }
  assert.equal(kv.mapa.size, 0);
});

test('onRequest: tope por IP responde 429 tras 5 envíos en una hora (M6)', async () => {
  const kv = kvFalso();
  const headers = { 'content-type': 'application/json', Origin: 'https://cablevivo.cl', 'cf-connecting-ip': '203.0.113.99' };
  let ultimo;
  for (let i = 0; i < 6; i++) {
    ultimo = await onRequest({ request: new Request('https://cablevivo.cl/api/lead-boleta', { method: 'POST', headers, body: JSON.stringify(valido) }), env: { LEADS_KV: kv } });
  }
  assert.equal(ultimo.status, 429);
  assert.equal(kv.mapa.size, 5);
});
