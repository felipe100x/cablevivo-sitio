// POST /api/plantilla-intencion — validación a $0 de la plantilla eléctrica
// (21 dic 2026, autorizado por Felipe). Guarda intención (correo +
// consentimiento explícito) en SOL_KV con prefijo propio. Sin cobro.
// GET ?conteo=1 devuelve solo el número de intenciones reales (sin correos),
// para la puerta día 14. Registros de prueba (prueba:true) no cuentan.
import { leerJson, hayCupo, puedeLeerConteo } from './proteccion.js';

export const ORIGENES = ['https://cablevivo.cl', 'https://www.cablevivo.cl', 'https://cablevivo.pages.dev'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PREFIJO = 'plantilla-intencion:';

function json(status, cuerpo) {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

export async function onRequest({ request, env }) {
  if (!env || !env.SOL_KV || typeof env.SOL_KV.put !== 'function') {
    return json(503, { ok: false, error: 'envio_no_configurado', mensaje: 'El registro aún no está configurado. Inténtalo más tarde.' });
  }
  if (request.method !== 'POST') return json(405, { ok: false, error: 'metodo_no_permitido' });
  const origen = request.headers.get('Origin') || '';
  if (!ORIGENES.includes(origen)) return json(403, { ok: false, error: 'origen_no_permitido' });
  if (!hayCupo(request, 'plantilla', 20)) return json(429, { ok: false, error: 'demasiados_envios', mensaje: 'Demasiados envíos seguidos. Inténtalo de nuevo más tarde.' });
  const cuerpo = await leerJson(request);
  if (cuerpo.error) return json(cuerpo.status, { ok: false, error: cuerpo.error });
  const datos = cuerpo.datos;
  if (datos?.conteo === true) {
    if (!puedeLeerConteo(request, env)) return json(403, { ok: false, error: 'conteo_privado' });
    let total = 0, cursor;
    do {
      const pagina = await env.SOL_KV.list({ prefix: PREFIJO, cursor });
      for (const k of pagina.keys) if (!k.metadata?.prueba) total++;
      cursor = pagina.list_complete ? undefined : pagina.cursor;
    } while (cursor);
    return json(200, { ok: true, intenciones: total });
  }
  const email = typeof datos?.email === 'string' ? datos.email.trim().toLowerCase() : '';
  if (!EMAIL_RE.test(email) || email.length > 254) return json(400, { ok: false, error: 'email_invalido' });
  if (datos?.consentimiento !== true) return json(400, { ok: false, error: 'consentimiento_faltante' });
  const prueba = datos.prueba === true;
  const clave = PREFIJO + email;
  const existente = await env.SOL_KV.get(clave);
  if (!existente) {
    await env.SOL_KV.put(clave, JSON.stringify({ email, consentimiento: true, prueba, creado: new Date().toISOString(), origen: 'plantilla-presupuesto-electrico' }), { metadata: { prueba } });
  }
  // Misma respuesta esté o no registrado: así nadie averigua correos ajenos.
  return json(200, { ok: true });
}
