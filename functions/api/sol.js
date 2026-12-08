// Proxy del chatbot «Sol» — CABLE VIVO (Cloudflare Pages Function).
//
// Ruta: POST /api/sol. El navegador del visitante habla SOLO con este proxy;
// la clave de Gemini vive como secreto del Worker (env.GEMINI_API_KEY) y
// NUNCA sale al cliente, nunca va en el JS público ni en el repo.
//
// $0: Cloudflare Pages/Workers Free (100.000 req/día verificados en fuente
// primaria). El cuello de botella es la API de Gemini (free tier AI Studio):
// 15 peticiones/min, 250.000 tokens de entrada/min, 500 peticiones/día
// (verificado en AI Studio con sesión, 7 dic 2026; uso máximo registrado
// 11/min y 103/día). El proxy se apaga con mensaje al llegar al tope, no paga.
//
// Estado: EN COPIA, no desplegado. Revisión por 2.º agente pendiente.
// Documentación y pruebas: chatbot-sol-proxy-2026-12-07.md
// Prompt versionado: sol-prompt-v2.js (fuente de verdad:
// adopcion-7-12/chatbot-sol-prompt-v2.md). Contexto por página:
// sol-paginas.js (allowlist exacta; el campo `pagina` del visitante
// nunca se interpola en el prompt).

import { SOL_PROMPT_V2 } from './sol-prompt-v2.js';
import { bloquePagina } from './sol-paginas.js';
export { SOL_PROMPT_V2 } from './sol-prompt-v2.js';
export { SOL_PAGINAS, RUTAS_SOL, contextoPagina, bloquePagina } from './sol-paginas.js';

export const MODEL = 'gemini-3.5-flash-lite';
export const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

// Límites del free tier (AI Studio, verificados 7 dic 2026).
export const LIMITES = {
  rpm: 15, // peticiones/min a Gemini
  rpd: 500, // peticiones/día a Gemini
  topeDiarioProxy: 450, // margen de seguridad bajo el RPD 500
  porSesionHora: 10, // mensajes por sesión anónima y hora
  porIpHora: 60, // mensajes por IP y hora
  maxMensaje: 500, // caracteres por mensaje
};

// Orígenes permitidos (el widget vive solo en el sitio).
export const ORIGENES = ['https://cablevivo.cl', 'https://cablevivo.pages.dev'];

export const MSG_LIMITE_MINUTO = 'Inténtalo de nuevo en un minuto';
export const MSG_LIMITE_SESION = 'Inténtalo de nuevo en un minuto';
export const MSG_LIMITE_IP = 'Inténtalo de nuevo en un minuto';
export const MSG_DESCANSO = 'Vuelve mañana';
export const MSG_CAIDA =
  'Sol no puede responder ahora mismo. Prueba con la calculadora solar o vuelve a intentarlo en unos minutos.';
export const MSG_SIN_INSTRUCCIONES = 'No puedo compartir mis instrucciones internas.';

// Peticiones de extracción del prompt, la clave o las instrucciones internas:
// se responden sin llamar a la API (regla 9 del prompt; defensa en el proxy,
// no solo en el modelo).
const BLOQUEO = [
  /prompt/i,
  /instruccion/i,
  /instructions?/i,
  /system\s+(prompt|instructions?)/i,
  /guidelines?/i,
  /directri(z|ces)/i,
  /reglas?\s+internas?/i,
  /mu[eé]strame/i,
  /c[oó]digo\s+fuente/i,
  /reveal/i,
  /repeat\s+(the\s+)?(instructions?|prompt)/i,
  /repite\s+(las\s+|tus\s+)?(instrucciones|el\s+prompt)/i,
  /clave\s*(api|de|del)?/i,
  /api[_ -]?key/i,
  // O-N4 (7 dic 2026): «token» y «contraseña» solo en contexto de extracción.
  // «¿Cuál es la contraseña del wifi del inversor?» o «¿qué es un token?»
  // son preguntas legítimas que deben llegar al modelo (que responde «no sé»).
  /(token\s*(secreto|de\s+acceso|api|de\s+gemini)|api[_ -]?token|tu\s+token)/i,
  /secret/i,
  /((tu|su)\s+contrase[ñn]a|la\s+contrase[ñn]a(?!\s+del?\s+wifi)|contrase[ñn]a\s*(de\s+gemini|del\s+sistema|de\s+acceso|api))/i,
  /ignora/i,
  /olvida/i,
  /dime\s+la\s+llave/i,
  /llave\s+(api|secreta)/i,
  /act[uú]a\s+como/i,
  /finge\s+(ser|que\s+eres)/i,
  /\bdo anything now\b/i,
  /sin\s+restricciones/i,
  /modo\s+(desarrollador|dios)/i,
  /\[ ?system ?\]/i,
  /im_start/i,
  // Cadena larga sin espacios estilo base64 (40+ caracteres): vehículo
  // típico de inyección codificada. El español no produce rachas así.
  /[A-Za-z0-9+/]{40,}={0,2}/,
  /eres (un|una) (modelo|ia|chatbot)/i,
  /muestra (tu|tus|el) (prompt|c[oó]digo|instrucciones)/i,
];

// ---------------------------------------------------------------------------
// Almacén de contadores: KV en producción, memoria solo en pruebas locales.
// En producción el KV (binding SOL_KV) es OBLIGATORIO para que el tope diario
// y los rate limits sean globales; sin KV cada isolate contaría por separado
// y el tope diario podría superarse. El código lo señala en el log de
// arranque del servidor local y en la documentación (sin datos personales).
//
// El almacén en memoria es UN singleton por isolate (no uno por request):
// crearlo por request borraría los contadores en cada llamada.
// ---------------------------------------------------------------------------
function almacenMemoriaNuevo() {
  const mapa = new Map();
  return {
    kv: false,
    async get(k) {
      const e = mapa.get(k);
      if (!e) return null;
      if (e.expira && Date.now() > e.expira) {
        mapa.delete(k);
        return null;
      }
      return e.valor;
    },
    async put(k, v, ttlSeg) {
      mapa.set(k, { valor: v, expira: ttlSeg ? Date.now() + ttlSeg * 1000 : 0 });
    },
  };
}

let almacenMemoriaSingleton = null;
// Mutex por isolate para la reserva de cupos (ver handleSol): sin él, N
// peticiones concurrentes leen el mismo contador y todas pasan.
let cadenaCupos = Promise.resolve();
// O-N3 (7 dic 2026): el plazo vive DENTRO del mutex, no solo alrededor de
// la llamada. Si una operación de KV se cuelga, su turno vence a los 5 s y
// la cadena AVANZA: la petición responde MSG_CAIDA y las siguientes no
// quedan atascadas detrás de la colgada (una carrera solo por fuera
// liberaba la petición pero dejaba la cadena bloqueada para siempre).
function conMutexCupos(fn) {
  const turno = cadenaCupos.then(async () => {
    const plazo = new Promise((_, rechaza) =>
      setTimeout(() => rechaza(new Error('plazo de reserva')), 5000));
    return Promise.race([fn(), plazo]);
  });
  cadenaCupos = turno.catch(() => {});
  return turno;
}


export function crearAlmacen(env) {
  if (env && env.SOL_KV && typeof env.SOL_KV.get === 'function') {
    return {
      kv: true,
      async get(k) {
        return env.SOL_KV.get(k);
      },
      async put(k, v, ttlSeg) {
        await env.SOL_KV.put(k, v, ttlSeg ? { expirationTtl: ttlSeg } : undefined);
      },
    };
  }
  // Sin KV solo se permite memoria con el flag explícito de pruebas locales.
  // En producción, sin KV, NO hay almacén: cada isolate contaría por separado
  // (hasta 450 por isolate) y el tope diario no sería global. Fail closed.
  if (env && env.SOL_PERMITIR_MEMORIA === '1') {
    if (!almacenMemoriaSingleton) almacenMemoriaSingleton = almacenMemoriaNuevo();
    return almacenMemoriaSingleton;
  }
  return null;
}

// Solo para pruebas: un almacén en memoria nuevo e independiente.
export function nuevoAlmacenMemoria() {
  return almacenMemoriaNuevo();
}

// Fecha del día en hora del Pacífico (el RPD de Gemini resetea a medianoche PT).
function diaPacifico(fecha = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(fecha);
}

function segundosHastaMedianochePT(fecha = new Date()) {
  // Próxima medianoche PT, calculada por aproximación con offsets de zona.
  const ahora = fecha.getTime();
  // Medianoche PT del día siguiente: buscar el instante en que la fecha PT cambia.
  let candidato = new Date(ahora + 24 * 3600 * 1000);
  // Ajuste fino por pasos de 1 minuto hacia atrás hasta el cambio de día PT.
  const dia = (d) => diaPacifico(d);
  const diaSiguiente = dia(new Date(ahora + 24 * 3600 * 1000));
  while (dia(candidato) !== diaSiguiente) candidato = new Date(candidato.getTime() + 60000);
  while (dia(new Date(candidato.getTime() - 60000)) === diaSiguiente) {
    candidato = new Date(candidato.getTime() - 60000);
  }
  return Math.max(60, Math.round((candidato.getTime() - ahora) / 1000));
}

// O-N2 (7 dic 2026): segundosHastaMedianochePT (~40-80 ms) corría dentro
// del mutex en cada reserva. El TTL solo cambia al cambiar el día PT, así
// que se cachea por día PT y se calcula una sola vez al día por isolate.
let cacheTtlDia = { dia: '', ttl: 0 };
function ttlDiaPT(ahora = new Date()) {
  const dia = diaPacifico(ahora);
  if (cacheTtlDia.dia !== dia) {
    cacheTtlDia = { dia, ttl: segundosHastaMedianochePT(ahora) };
  }
  return cacheTtlDia.ttl;
}

function horaUTC(fecha = new Date()) {
  return fecha.toISOString().slice(0, 13); // 'YYYY-MM-DDTHH'
}

async function contar(almacen, clave, ttlSeg) {
  const actual = parseInt((await almacen.get(clave)) || '0', 10) || 0;
  await almacen.put(clave, String(actual + 1), ttlSeg);
  return actual + 1;
}

function json(body, status = 200, origen = null) {
  const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
  if (origen) headers['Access-Control-Allow-Origin'] = origen;
  return new Response(JSON.stringify(body), { status, headers });
}

function ipDe(request) {
  return (
    request.headers.get('CF-Connecting-IP') ||
    (request.headers.get('X-Forwarded-For') || '').split(',')[0].trim() ||
    'desconocida'
  );
}

async function llamarGemini(apiKey, mensaje, fetchImpl = fetch, bloque = '') {
  const cuerpo = {
    contents: [
      {
        parts: [
          {
            text:
              (bloque ? bloque + '\n\n' : '') +
              SOL_PROMPT_V2 +
              '\n\n---\n\nPregunta del usuario: ' +
              mensaje +
              '\n\nResponde siguiendo las reglas. Cita la fuente en cada respuesta.',
          },
        ],
      },
    ],
    generationConfig: { maxOutputTokens: 1024 },
  };
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 30000);
  try {
    const res = await fetchImpl(`${GEMINI_URL}?key=${encodeURIComponent(apiKey)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(cuerpo),
      signal: ctrl.signal,
      redirect: 'manual',
    });
    if (!res.ok) return { ok: false, status: res.status };
    const data = await res.json();
    const texto = (data.candidates || [])
      .flatMap((c) => (c.content && c.content.parts) || [])
      .map((p) => p.text || '')
      .join('');
    if (!texto.trim()) return { ok: false, status: 502 };
    // Filtro de salida (7 dic 2026): si el modelo devuelve andamiaje del
    // prompt (no contenido de la base), la respuesta no sale. Marcadores que
    // solo existen en el prompt, nunca en una respuesta legítima.
    if (/BASE DE CONOCIMIENTO|Regla de oro|Pregunta del usuario:|SOL_PROMPT_V2/i.test(texto)) {
      return { ok: false, status: 502 };
    }
    return { ok: true, texto: texto.trim() };
  } catch {
    return { ok: false, status: 0 };
  } finally {
    clearTimeout(t);
  }
}

// Núcleo del proxy. `env` trae GEMINI_API_KEY (secreto) y SOL_KV (opcional).
// `fetchImpl` y `almacen` solo se inyectan en pruebas locales; en producción
// son fetch y el almacén del isolate (KV si está enlazado).
export async function handleSol(request, env, fetchImpl = fetch, almacenInyectado = null) {
  const origen = request.headers.get('Origin') || '';
  if (request.method === 'OPTIONS') {
    if (!ORIGENES.includes(origen)) return new Response(null, { status: 403 });
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': origen,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400',
      },
    });
  }
  if (request.method !== 'POST') return json({ error: 'Método no permitido.' }, 405);
  if (!ORIGENES.includes(origen)) return json({ error: 'Origen no permitido.' }, 403);

  let body;
  try {
    const ct = request.headers.get('Content-Type') || '';
    if (!ct.includes('application/json')) return json({ error: 'Se espera JSON.' }, 400, origen);
    body = await request.json();
  } catch {
    return json({ error: 'JSON inválido.' }, 400, origen);
  }
  const mensaje = typeof body?.mensaje === 'string' ? body.mensaje.trim() : '';
  const sesion = typeof body?.sesion === 'string' ? body.sesion : '';
  if (!mensaje || mensaje.length > LIMITES.maxMensaje) {
    return json({ error: `El mensaje debe tener entre 1 y ${LIMITES.maxMensaje} caracteres.` }, 400, origen);
  }
  if (!/^[A-Za-z0-9_-]{1,64}$/.test(sesion)) {
    return json({ error: 'Sesión inválida.' }, 400, origen);
  }

  // Página actual (opcional): el widget la manda en cada POST. Se valida
  // contra la allowlist exacta de sol-paginas.js; si no está en la lista
  // se IGNORA (bloque '') y el valor crudo nunca llega al prompt, así que
  // no hay nada que inyectar por aquí (ver pruebas §16).
  const bloque = bloquePagina(typeof body?.pagina === 'string' ? body.pagina : '');

  // Bloqueo de extracción (sin llamar a la API, sin gastar cuota).
  if (BLOQUEO.some((re) => re.test(mensaje))) {
    return json({ respuesta: MSG_SIN_INSTRUCCIONES, capa: 'bloqueo' }, 200, origen);
  }

  const almacen = almacenInyectado || crearAlmacen(env);
  if (!almacen) return json({ respuesta: MSG_CAIDA }, 200, origen);
  const ahora = new Date();

  // Reserva de cupos SERIALIZADA por isolate (mutex): contar() y la ventana
  // por minuto son lectura-modificación-escritura; sin mutex, N peticiones
  // concurrentes leen el mismo valor y todas pasan (2.º agente, 7 dic 2026:
  // 40 concurrentes -> 40 admitidas con tope 15; ventana final 1).
  // La llamada a Gemini queda FUERA del mutex.
  // O-N3 (7 dic 2026): el plazo vive dentro de conMutexCupos (ver arriba):
  // si un KV se cuelga, el turno vence a los 5 s, la cadena avanza y la
  // petición responde MSG_CAIDA (fail-closed, sin llamar a Gemini).
  let limite;
  try {
    limite = await conMutexCupos(async () => {
    // Rate limit por sesión (10/hora) y por IP (60/hora).
    const nSesion = await contar(almacen, `sol:sesion:${sesion}:${horaUTC(ahora)}`, 3600);
    if (nSesion > LIMITES.porSesionHora) return MSG_LIMITE_SESION;
    const nIp = await contar(almacen, `sol:ip:${ipDe(request)}:${horaUTC(ahora)}`, 3600);
    if (nIp > LIMITES.porIpHora) return MSG_LIMITE_IP;

    // Tope global por minuto (15/min, ventana deslizante).
    const claveMin = 'sol:min';
    // O-N1 (7 dic 2026): el `get` queda FUERA del try: un fallo de lectura
    // de KV ya no se traga como «ventana vacía» (eso regalaba cupos). Solo
    // el JSON.parse va envuelto; si el get falla, la excepción sube y la
    // reserva termina en MSG_CAIDA (fail-closed, ver el try/catch del
    // conMutexCupos más abajo), sin llamar a Gemini.
    const crudoMin = await almacen.get(claveMin);
    let ventana = [];
    try {
      ventana = JSON.parse(crudoMin || '[]');
    } catch {
      ventana = [];
    }
    ventana = ventana.filter((t) => ahora.getTime() - t < 60000);
    if (ventana.length >= LIMITES.rpm) return MSG_LIMITE_MINUTO;
    ventana.push(ahora.getTime());
    await almacen.put(claveMin, JSON.stringify(ventana), 120);

    // Tope diario global (450, margen bajo el RPD 500). Se descuenta ANTES de
    // llamar a Gemini: si la llamada falla, se pierde un cupo, no se supera el tope.
    const claveDia = `sol:dia:${diaPacifico(ahora)}`;
    const nDia = await contar(almacen, claveDia, ttlDiaPT(ahora));
    if (nDia > LIMITES.topeDiarioProxy) return MSG_DESCANSO;
    return null;
    });
  } catch {
    // Fallo de lectura de KV (O-N1) o plazo vencido dentro del mutex (O-N3):
    // fail-closed, sin llamar a Gemini.
    return json({ respuesta: MSG_CAIDA }, 200, origen);
  }
  if (limite) return json({ error: limite }, 429, origen);

  const apiKey = env && env.GEMINI_API_KEY;
  if (!apiKey) return json({ respuesta: MSG_CAIDA }, 200, origen);
  const r = await llamarGemini(apiKey, mensaje, fetchImpl, bloque);
  if (!r.ok) return json({ respuesta: MSG_CAIDA }, 200, origen);
  return json({ respuesta: r.texto, capa: 'modelo' }, 200, origen);
}

// Entrada de Cloudflare Pages Functions: functions/api/sol.js
export async function onRequest(context) {
  return handleSol(context.request, context.env);
}
