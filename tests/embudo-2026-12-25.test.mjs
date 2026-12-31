// Tests de functions/api/embudo.js + cableado (25 dic 2026).
// Uso: node --test tests/embudo-2026-12-25.test.mjs
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { onRequest, fechaChile, EVENTOS, HERRAMIENTAS } from '../functions/api/embudo.js';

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
    request: new Request('https://cablevivo.cl/api/embudo', {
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

test('embudo: cada paso suma 1 en la clave del día (Chile)', async () => {
  const kv = kvFalso();
  for (const evento of EVENTOS) {
    const res = await onRequest(ctx({ evento, herramienta: 'diagnostico' }, { SOL_KV: kv }));
    assert.equal(res.status, 200, evento);
    assert.equal((await res.json()).contado, true, evento);
  }
  const clave = `embudo:${fechaChile()}:completada:diagnostico`;
  assert.equal(kv.mapa.get(clave).metadata.conteo, 1);
  await onRequest(ctx({ evento: 'completada', herramienta: 'diagnostico' }, { SOL_KV: kv }));
  assert.equal(kv.mapa.get(clave).metadata.conteo, 2);
  assert.ok(HERRAMIENTAS.includes('lector-boleta'));
});

test('embudo: prueba no entra al conteo real; conteo agrega por evento y día', async () => {
  const kv = kvFalso();
  await onRequest(ctx({ evento: 'llegada', herramienta: 'home', prueba: true }, { SOL_KV: kv }));
  await onRequest(ctx({ evento: 'llegada', herramienta: 'home' }, { SOL_KV: kv }));
  await onRequest(ctx({ evento: 'herramienta-abierta', herramienta: 'lector-boleta' }, { SOL_KV: kv }));
  await onRequest(ctx({ evento: 'ocr-fallo', herramienta: 'lector-boleta' }, { SOL_KV: kv }));
  const res = await onRequest(ctx({ conteo: true, desde: '2026-12-25', hasta: fechaChile() }, { SOL_KV: kv, CONTEO_CLAVE: CLAVE }, { 'x-conteo-clave': CLAVE }));
  const cuerpo = await res.json();
  assert.equal(cuerpo.total, 3);
  assert.equal(cuerpo.porEvento['llegada|home'], 1);
  assert.equal(cuerpo.porEvento['ocr-fallo|lector-boleta'], 1);
  assert.equal(cuerpo.porDia[fechaChile()]['herramienta-abierta|lector-boleta'], 1);
});

test('embudo: evento/herramienta fuera de lista, origen ajeno y robot no cuentan', async () => {
  const kv = kvFalso();
  assert.equal((await onRequest(ctx({ evento: 'clic-cualquiera', herramienta: 'home' }, { SOL_KV: kv }))).status, 400);
  assert.equal((await onRequest(ctx({ evento: 'llegada', herramienta: 'pagina-secreta' }, { SOL_KV: kv }))).status, 400);
  assert.equal((await onRequest(ctx({ evento: 'llegada', herramienta: 'home' }, { SOL_KV: kv }, { Origin: 'https://otro.cl' }))).status, 403);
  const bot = await onRequest(ctx({ evento: 'llegada', herramienta: 'home' }, { SOL_KV: kv }, { 'User-Agent': 'facebookexternalhit/1.1' }));
  assert.equal((await bot.json()).contado, false);
  assert.equal(kv.mapa.size, 0);
});

test('embudo: sin binding responde 503, nunca finge conteo', async () => {
  assert.equal((await onRequest(ctx({ evento: 'llegada', herramienta: 'home' }, {}))).status, 503);
});

test('embudo: script cableado en BaseHead, sin cookies/almacenamiento, privacidad lo declara', () => {
  const head = fs.readFileSync(path.join(raiz, 'src/components/BaseHead.astro'), 'utf8');
  assert.match(head, /\/js\/embudo\.js/);
  const js = fs.readFileSync(path.join(raiz, 'public/js/embudo.js'), 'utf8');
  for (const evento of ['llegada', 'herramienta-abierta', 'completada', 'compartida', 'contacto', 'plantilla', 'ocr-intento', 'ocr-exito', 'ocr-fallo']) {
    assert.match(js, new RegExp(evento), evento);
  }
  assert.doesNotMatch(js, /document\.cookie|localStorage|sessionStorage/);
  const priv = fs.readFileSync(path.join(raiz, 'src/pages/privacidad/index.astro'), 'utf8');
  assert.match(priv, /Desde el 25 de diciembre de 2026 el sitio también suma conteos/);
  const sw = fs.readFileSync(path.join(raiz, 'public/sw.js'), 'utf8');
  assert.match(sw, /cv-pwa-v[0-9]+-2026-12-[0-9]+/);
});
