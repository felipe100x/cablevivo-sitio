// POST /api/lead-boleta — CABLE VIVO (Cloudflare Pages Function).
//
// Frente B, 10 dic 2026. Recibe el lead de la página de prueba
// /prueba-boleta/: el visitante ya calculó con su boleta y deja su correo
// (con consentimiento separado) para recibir el informe.
//
// VÍA ELEGIDA: KV (binding LEADS_KV), no MailChannels.
// DECISIÓN CONFIRMADA 10 dic 2026 (ítem 6, prueba real local con wrangler
// dev --local / Miniflare, wrangler 4.173.1): 3 POST reales con binding
// → 200 (115/144/276 ms), lead guardado y legible de vuelta en el KV
// local; sin binding → 503 «envio_no_configurado» honesto (70 ms).
// Tests del backend 9/9 en verde (node --test tests/lead-boleta.test.mjs).
// - KV ya existe como mecanismo en este proyecto (SOL_KV en wrangler.toml):
//   $0, sin cambios DNS, sin depender de la entrega de correo para guardar
//   el lead. El lead queda guardado con fecha y consentimientos.
// - MailChannels DESCARTADO como vía $0 sin cuenta: el envío gratuito sin
//   cuenta desde Cloudflare Workers TERMINÓ el 31 ago 2024 (aviso de
//   MailChannels; las peticiones sin autenticar hoy se rechazan 401/403).
//   La vía actual exige cuenta MailChannels + clave API (secreto) y DNS:
//   SPF con include:relay.mailchannels.net, DKIM mailchannels._domainkey
//   y Domain Lockdown _mailchannels. DNS de cablevivo.cl medido 10 dic
//   2026 (Google DoH): SPF EXISTE pero solo Zoho
//   (v=spf1 include:zohomail.com ~all); DMARC EXISTE p=none
//   (rua=mailto:contacto@cablevivo.cl); DKIM Zoho EXISTE (zmail._domainkey);
//   mailchannels._domainkey NO EXISTE; _mailchannels NO EXISTE; MX Zoho.
//   Cambiar el DNS es un cambio en vivo: NO se hace en esta copia.
//   Si algún día se quiere MailChannels (con cuenta), los registros exactos
//   están en el informe videos-1-25-boleta-transporte-2026-12-10.md §3.
// - La entrega del informe POR CORREO sigue pendiente: hoy el informe se
//   muestra en pantalla y el lead solo queda registrado en KV. Opciones
//   futuras (fuera de este ítem): Zoho SMTP con contacto@cablevivo.cl
//   (sesión perdida 9 dic, por recuperar) o Resend (plan gratis 100/día,
//   3.000/mes; exige cuenta + clave API).
// - PENDIENTE para estar en vivo: crear el namespace KV LEADS_KV y poner
//   su id real en wrangler.toml (bloque comentado al final de ese archivo).
//   Pasos exactos en el comentario de ese bloque.
//
// REGLA DURA: si el transporte no está configurado (sin binding LEADS_KV),
// la función responde 503 «envío no configurado» y NUNCA finge éxito.
// Sin binding no hay guardado, no hay correo, no hay 200.

export const MAX_BODY_BYTES = 8192;

// Endurecimiento auditoria 20 dic (M6), antes de activar LEADS_KV:
// mismo chequeo de Origin que Sol y tope por IP. El tope es en memoria
// del isolate (mejor esfuerzo, sin binding nuevo): frena rafagas de un
// mismo origen; el limite duro sigue siendo no activar el KV sin esto.
export const ORIGENES = ['https://cablevivo.cl', 'https://www.cablevivo.cl', 'https://cablevivo.pages.dev'];
export const TOPE_IP_HORA = 5;
const ventanaIp = new Map();
export function superaTope(ip, ahora = Date.now()) {
  const desde = ahora - 3600_000;
  const marcas = (ventanaIp.get(ip) || []).filter((m) => m > desde);
  if (marcas.length >= TOPE_IP_HORA) { ventanaIp.set(ip, marcas); return true; }
  marcas.push(ahora); ventanaIp.set(ip, marcas); return false;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Validación pura (testeable sin Cloudflare). Devuelve { ok, errores }.
export function validarLead(datos) {
  const errores = [];
  if (!datos || typeof datos !== 'object' || Array.isArray(datos)) {
    return { ok: false, errores: ['cuerpo_invalido'] };
  }
  if (typeof datos.email !== 'string' || !EMAIL_RE.test(datos.email.trim()) || datos.email.length > 254) {
    errores.push('email_invalido');
  }
  if (!Number.isInteger(datos.consumoKwh) || datos.consumoKwh < 1 || datos.consumoKwh > 100000) {
    errores.push('consumo_invalido');
  }
  if (datos.comercializadora !== undefined && (typeof datos.comercializadora !== 'string' || datos.comercializadora.length > 60)) {
    errores.push('comercializadora_invalida');
  }
  if (datos.montoPesos !== undefined && (!Number.isInteger(datos.montoPesos) || datos.montoPesos < 0 || datos.montoPesos > 100000000)) {
    errores.push('monto_invalido');
  }
  if (datos.consentimientoInforme !== true) {
    errores.push('consentimiento_faltante');
  }
  if (datos.consentimientoComercial !== undefined && typeof datos.consentimientoComercial !== 'boolean') {
    errores.push('consentimiento_comercial_invalido');
  }
  // El informe es texto generado por la página (no lo escribe el visitante);
  // se guarda recortado, nunca se reenvía tal cual sin revisión.
  if (datos.informe !== undefined && (typeof datos.informe !== 'string' || datos.informe.length > 4000)) {
    errores.push('informe_invalido');
  }
  return { ok: errores.length === 0, errores };
}

function json(status, cuerpo) {
  return new Response(JSON.stringify(cuerpo), {
    status,
    headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
  });
}

export async function onRequest({ request, env }) {
  if (request.method !== 'POST') {
    return json(405, { ok: false, error: 'metodo_no_permitido' });
  }
  const origen = request.headers.get('Origin') || '';
  if (!ORIGENES.includes(origen)) {
    return json(403, { ok: false, error: 'origen_no_permitido' });
  }
  const ip = request.headers.get('cf-connecting-ip') || 'sin-ip';
  if (superaTope(ip)) {
    return json(429, { ok: false, error: 'demasiados_envios', mensaje: 'Demasiados envíos desde esta conexión. Espera una hora e inténtalo de nuevo.' });
  }
  const texto = await request.text();
  if (new TextEncoder().encode(texto).length > MAX_BODY_BYTES) {
    return json(413, { ok: false, error: 'cuerpo_demasiado_grande' });
  }
  let datos;
  try {
    datos = JSON.parse(texto);
  } catch {
    return json(400, { ok: false, error: 'json_invalido' });
  }
  const validacion = validarLead(datos);
  if (!validacion.ok) {
    return json(400, { ok: false, error: 'datos_invalidos', detalles: validacion.errores });
  }
  // Regla dura: sin binding, 503 honesto. Nunca 200 fingido.
  if (!env || !env.LEADS_KV || typeof env.LEADS_KV.put !== 'function') {
    return json(503, {
      ok: false,
      error: 'envio_no_configurado',
      mensaje: 'El envío del informe por correo aún no está configurado. Tu informe sigue visible en pantalla.',
    });
  }
  const id = `lead-boleta-${Date.now().toString(36)}-${crypto.randomUUID().slice(0, 8)}`;
  const registro = {
    id,
    email: datos.email.trim().toLowerCase(),
    consumoKwh: datos.consumoKwh,
    comercializadora: datos.comercializadora ?? null,
    montoPesos: datos.montoPesos ?? null,
    consentimientoInforme: true,
    consentimientoComercial: datos.consentimientoComercial === true,
    informe: datos.informe ?? null,
    creado: new Date().toISOString(),
    origen: 'prueba-boleta',
  };
  await env.LEADS_KV.put(id, JSON.stringify(registro));
  return json(200, { ok: true, id });
}
