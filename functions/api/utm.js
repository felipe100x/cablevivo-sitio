// POST /api/utm — contador propio agregado de aterrizajes con UTM
// (23 dic 2026, decisión Felipe: cablevivo.cl en comentario fijado de
// CABLE VIVO, UTM por pieza, experimento 28 días).
//
// POR QUÉ PROPIO: Cloudflare Web Analytics NO registra query strings
// (FAQ oficial: UTM «not yet», para no recolectar datos sensibles), así
// que utm_campaign nunca llegaría a esa analítica. Este contador es
// primera parte, sin cookies, sin localStorage y sin guardar IP ni
// identidad: solo suma 1 a la clave del día en SOL_KV (binding ya
// existente, $0) por source/medium/campaign. Un aterrizaje = proxy de
// clic en el enlace; recargar la página con el UTM aún en la URL
// vuelve a contar (el script cliente limpia el UTM de la barra tras
// contar, así que una recarga normal ya no recounta).
//
// POST {source, medium, campaign, path?, prueba?} -> {ok:true}
// POST {conteo:true, desde?, hasta?} -> agregados reales por campaña
//   (sin registros de prueba), para la medición 14/28 días.
// Registros de prueba (prueba:true) van con prefijo utm-prueba: y
// nunca entran al conteo del experimento.
import { leerJson, hayCupo, puedeLeerConteo } from './proteccion.js';

export const ORIGENES = ['https://cablevivo.cl', 'https://www.cablevivo.cl', 'https://cablevivo.pages.dev'];
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,63}$/;
const FECHA_RE = /^\d{4}-\d{2}-\d{2}$/;
const BOT_RE = /bot|crawler|spider|preview|facebookexternalhit|whatsapp|telegram|slackbot|discordbot|headless/i;

function json(status, cuerpo) {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

// Fecha del día en Chile, para que el corte 14/28 días sea el de Felipe
// y no el UTC del servidor.
export function fechaChile(ahora = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(ahora);
}

function slug(valor) {
  if (typeof valor !== 'string') return '';
  const limpio = valor.trim().toLowerCase();
  return SLUG_RE.test(limpio) ? limpio : '';
}

export async function onRequest({ request, env }) {
  if (!env || !env.SOL_KV || typeof env.SOL_KV.put !== 'function') {
    return json(503, { ok: false, error: 'conteo_no_configurado' });
  }
  if (request.method !== 'POST') return json(405, { ok: false, error: 'metodo_no_permitido' });
  const origen = request.headers.get('Origin') || '';
  if (!ORIGENES.includes(origen)) return json(403, { ok: false, error: 'origen_no_permitido' });
  if (!hayCupo(request, 'utm', 120)) return json(429, { ok: false, error: 'demasiados_envios', mensaje: 'Demasiados envíos seguidos. Inténtalo de nuevo más tarde.' });
  const cuerpo = await leerJson(request);
  if (cuerpo.error) return json(cuerpo.status, { ok: false, error: cuerpo.error });
  const datos = cuerpo.datos;

  if (datos?.conteo === true) {
    if (!puedeLeerConteo(request, env)) return json(403, { ok: false, error: 'conteo_privado' });
    const desde = FECHA_RE.test(datos.desde || '') ? datos.desde : '0000-01-01';
    const hasta = FECHA_RE.test(datos.hasta || '') ? datos.hasta : '9999-12-31';
    const porCampana = {};
    let total = 0, cursor;
    do {
      const pagina = await env.SOL_KV.list({ prefix: 'utm:', cursor });
      for (const k of pagina.keys) {
        const m = k.metadata || {};
        if (!m.fecha || m.fecha < desde || m.fecha > hasta) continue;
        const n = Number(m.conteo) || 0;
        const id = `${m.source}|${m.medium}|${m.campaign}`;
        porCampana[id] = (porCampana[id] || 0) + n;
        total += n;
      }
      cursor = pagina.list_complete ? undefined : pagina.cursor;
    } while (cursor);
    return json(200, { ok: true, desde, hasta, total, porCampana });
  }

  const campaign = slug(datos?.campaign);
  if (!campaign) return json(400, { ok: false, error: 'campaign_invalida' });
  const source = slug(datos?.source) || 'sin-source';
  const medium = slug(datos?.medium) || 'sin-medium';
  // Vista previa de enlace / robot: se acepta sin contar, para que el
  // experimento mida personas y no el prefetch de la plataforma.
  if (BOT_RE.test(request.headers.get('User-Agent') || '')) {
    return json(200, { ok: true, contado: false, motivo: 'robot_o_vista_previa' });
  }
  const fecha = fechaChile();
  const prefijo = datos?.prueba === true ? 'utm-prueba:' : 'utm:';
  const clave = `${prefijo}${fecha}:${source}:${medium}:${campaign}`;
  // Sin cupo de KV el sitio sigue igual: solo se pierde este conteo.
  try {
    const previo = await env.SOL_KV.getWithMetadata(clave);
    const conteo = (Number(previo?.metadata?.conteo) || 0) + 1;
    await env.SOL_KV.put(clave, String(conteo), {
      metadata: { conteo, fecha, source, medium, campaign },
    });
  } catch { return json(503, { ok: false, error: 'conteo_no_disponible' }); }
  return json(200, { ok: true, contado: true });
}
