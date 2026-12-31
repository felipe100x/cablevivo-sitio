// POST /api/embudo — medición de embudo completa, primera parte y sin
// cookies (25 dic 2026, primera tanda Opus: medir → concentrar).
//
// POR QUÉ PROPIO: Cloudflare Web Analytics solo cuenta visitas por
// página; no sabe si la persona completó el diagnóstico, compartió el
// resultado o tocó WhatsApp. Este contador suma 1 por evento del
// embudo en SOL_KV (binding ya existente, $0), agregado por día
// (America/Santiago) + evento + herramienta. Sin cookies, sin
// localStorage, sin IP ni identidad guardadas: no se puede seguir a
// una persona entre pasos, solo comparar volúmenes por paso.
//
// Eventos (lista cerrada, cualquier otro se rechaza):
//   llegada              página vista, agrupada por tipo de página
//   herramienta-abierta  entró a diagnóstico/lector/precio/calculadora
//   completada           la herramienta entregó resultado (o la persona
//                        interactuó con la calculadora/precio)
//   compartida           copiar resultado/resumen o compartir WhatsApp
//   contacto             WhatsApp al número del sitio o correo
//   plantilla            tocó ir a la plantilla o envió la intención
//   ejemplo-visto        lector: vio el ejemplo sin foto (no es completada)
//   ocr-intento/exito/fallo  lector de boleta: foto elegida, kWh
//                        detectado, o sin detección (abandono probable)
//
// POST {evento, herramienta, prueba?} -> {ok:true, contado}
// POST {conteo:true, desde?, hasta?} -> agregados por evento|herramienta
//   y por día, sin registros de prueba (prefijo embudo-prueba:).
import { leerJson, hayCupo, puedeLeerConteo } from './proteccion.js';

export const ORIGENES = ['https://cablevivo.cl', 'https://www.cablevivo.cl', 'https://cablevivo.pages.dev'];
export const EVENTOS = [
  'llegada', 'herramienta-abierta', 'completada', 'compartida',
  'contacto', 'plantilla', 'ocr-intento', 'ocr-exito', 'ocr-fallo',
  'ejemplo-visto',
];
export const HERRAMIENTAS = [
  'home', 'guia', 'diagnostico', 'lector-boleta', 'precio-kwh',
  'calculadora-caida', 'calculadora-solar', 'calculadora-seccion',
  'calculadoras', 'plantilla', 'servicios', 'otra',
];
const FECHA_RE = /^\d{4}-\d{2}-\d{2}$/;
const BOT_RE = /bot|crawler|spider|preview|facebookexternalhit|whatsapp|telegram|slackbot|discordbot|headless/i;

function json(status, cuerpo) {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

export function fechaChile(ahora = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Santiago', year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(ahora);
}

export async function onRequest({ request, env }) {
  if (!env || !env.SOL_KV || typeof env.SOL_KV.put !== 'function') {
    return json(503, { ok: false, error: 'conteo_no_configurado' });
  }
  if (request.method !== 'POST') return json(405, { ok: false, error: 'metodo_no_permitido' });
  const origen = request.headers.get('Origin') || '';
  if (!ORIGENES.includes(origen)) return json(403, { ok: false, error: 'origen_no_permitido' });
  if (!hayCupo(request, 'embudo', 600)) return json(429, { ok: false, error: 'demasiados_envios', mensaje: 'Demasiados envíos seguidos. Inténtalo de nuevo más tarde.' });
  const cuerpo = await leerJson(request);
  if (cuerpo.error) return json(cuerpo.status, { ok: false, error: cuerpo.error });
  const datos = cuerpo.datos;

  if (datos?.conteo === true) {
    if (!puedeLeerConteo(request, env)) return json(403, { ok: false, error: 'conteo_privado' });
    const desde = FECHA_RE.test(datos.desde || '') ? datos.desde : '0000-01-01';
    const hasta = FECHA_RE.test(datos.hasta || '') ? datos.hasta : '9999-12-31';
    const porEvento = {};
    const porDia = {};
    let total = 0, cursor;
    do {
      const pagina = await env.SOL_KV.list({ prefix: 'embudo:', cursor });
      for (const k of pagina.keys) {
        const m = k.metadata || {};
        if (!m.fecha || m.fecha < desde || m.fecha > hasta) continue;
        const n = Number(m.conteo) || 0;
        const id = `${m.evento}|${m.herramienta}`;
        porEvento[id] = (porEvento[id] || 0) + n;
        porDia[m.fecha] = porDia[m.fecha] || {};
        porDia[m.fecha][id] = (porDia[m.fecha][id] || 0) + n;
        total += n;
      }
      cursor = pagina.list_complete ? undefined : pagina.cursor;
    } while (cursor);
    return json(200, { ok: true, desde, hasta, total, porEvento, porDia });
  }

  const evento = typeof datos?.evento === 'string' ? datos.evento : '';
  const herramienta = typeof datos?.herramienta === 'string' ? datos.herramienta : '';
  if (!EVENTOS.includes(evento)) return json(400, { ok: false, error: 'evento_invalido' });
  if (!HERRAMIENTAS.includes(herramienta)) return json(400, { ok: false, error: 'herramienta_invalida' });
  if (BOT_RE.test(request.headers.get('User-Agent') || '')) {
    return json(200, { ok: true, contado: false, motivo: 'robot_o_vista_previa' });
  }
  const fecha = fechaChile();
  const prefijo = datos?.prueba === true ? 'embudo-prueba:' : 'embudo:';
  const clave = `${prefijo}${fecha}:${evento}:${herramienta}`;
  // Sin cupo de KV el sitio sigue igual: solo se pierde este conteo.
  try {
    const previo = await env.SOL_KV.getWithMetadata(clave);
    const conteo = (Number(previo?.metadata?.conteo) || 0) + 1;
    await env.SOL_KV.put(clave, String(conteo), {
      metadata: { conteo, fecha, evento, herramienta },
    });
  } catch { return json(503, { ok: false, error: 'conteo_no_disponible' }); }
  return json(200, { ok: true, contado: true });
}
