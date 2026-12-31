// Tests de functions/api/utm.js + cableado en el sitio (23 dic 2026).
// Uso: node --test tests/utm-conteo.test.mjs
// No toca red ni Cloudflare: el KV se simula con un Map.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { onRequest, fechaChile } from '../functions/api/utm.js';

const raiz = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');

const CLAVE = 'clave-de-prueba-solo-local-123';
function kvFalso() {
  const mapa = new Map();
  return {
    mapa,
    put: async (k, v, opts) => { mapa.set(k, { v, metadata: opts?.metadata }); },
    getWithMetadata: async (k) => mapa.get(k) || { value: null, metadata: null },
    list: async ({ prefix }) => ({
      keys: [...mapa.entries()]
        .filter(([k]) => k.startsWith(prefix))
        .map(([name, e]) => ({ name, metadata: e.metadata })),
      list_complete: true,
    }),
  };
}

function ctx(datos, env, headers = {}) {
  return {
    request: new Request('https://cablevivo.cl/api/utm', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        Origin: 'https://cablevivo.cl',
        'User-Agent': 'Mozilla/5.0 (Linux; Android 14) Chrome/131 Mobile',
        ...headers,
      },
      body: JSON.stringify(datos),
    }),
    env,
  };
}

const pieza = { source: 'youtube', medium: 'comentario-fijado', campaign: 'cv-polo-contactor-20261226', path: '/diagnostico/' };

test('utm: aterrizaje válido suma 1 en la clave del día (Chile)', async () => {
  const kv = kvFalso();
  const res = await onRequest(ctx(pieza, { SOL_KV: kv }));
  assert.equal(res.status, 200);
  assert.equal((await res.json()).contado, true);
  const clave = `utm:${fechaChile()}:youtube:comentario-fijado:cv-polo-contactor-20261226`;
  assert.equal(kv.mapa.get(clave).metadata.conteo, 1);
  await onRequest(ctx(pieza, { SOL_KV: kv }));
  assert.equal(kv.mapa.get(clave).metadata.conteo, 2);
});

test('utm: prueba no entra al conteo real y conteo agrega por campaña', async () => {
  const kv = kvFalso();
  await onRequest(ctx({ ...pieza, prueba: true }, { SOL_KV: kv }));
  await onRequest(ctx(pieza, { SOL_KV: kv }));
  await onRequest(ctx({ ...pieza, source: 'tiktok' }, { SOL_KV: kv }));
  const res = await onRequest(ctx({ conteo: true, desde: '2026-12-23', hasta: '2027-01-20' }, { SOL_KV: kv, CONTEO_CLAVE: CLAVE }, { 'x-conteo-clave': CLAVE }));
  const cuerpo = await res.json();
  assert.equal(cuerpo.total, 2);
  assert.equal(cuerpo.porCampana['youtube|comentario-fijado|cv-polo-contactor-20261226'], 1);
  assert.equal(cuerpo.porCampana['tiktok|comentario-fijado|cv-polo-contactor-20261226'], 1);
});

test('utm: campaign inválida, origen ajeno y robot no cuentan', async () => {
  const kv = kvFalso();
  assert.equal((await onRequest(ctx({ campaign: 'con espacios!' }, { SOL_KV: kv }))).status, 400);
  assert.equal((await onRequest(ctx(pieza, { SOL_KV: kv }, { Origin: 'https://otro.cl' }))).status, 403);
  const bot = await onRequest(ctx(pieza, { SOL_KV: kv }, { 'User-Agent': 'facebookexternalhit/1.1' }));
  assert.equal((await bot.json()).contado, false);
  assert.equal(kv.mapa.size, 0);
});

test('utm: sin binding responde 503, nunca finge conteo', async () => {
  const res = await onRequest(ctx(pieza, {}));
  assert.equal(res.status, 503);
});

test('utm: script cableado en BaseHead, sin cookies, y privacidad lo declara', () => {
  const head = fs.readFileSync(path.join(raiz, 'src/components/BaseHead.astro'), 'utf8');
  assert.match(head, /\/js\/utm\.js/);
  const js = fs.readFileSync(path.join(raiz, 'public/js/utm.js'), 'utf8');
  assert.match(js, /utm_campaign/);
  assert.doesNotMatch(js, /document\.cookie|localStorage|sessionStorage/);
  const priv = fs.readFileSync(path.join(raiz, 'src/pages/privacidad/index.astro'), 'utf8');
  assert.match(priv, /23\s+de diciembre de 2026, si llegas desde un enlace nuestro con marca/);
});
