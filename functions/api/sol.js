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
// Estado: DO ACTIVADO 9 dic 2026 (decisión del equipo); push a main
// pendiente con cadena de revisión; el sitio en vivo sigue con KV hasta
// el redespliegue por push.
// Documentación y pruebas: chatbot-sol-proxy-2026-12-07.md
// Prompt versionado: sol-prompt-v2.js (fuente de verdad:
// adopcion-7-12/chatbot-sol-prompt-v2.md). Contexto por página:
// sol-paginas.js (allowlist exacta; el campo `pagina` del visitante
// nunca se interpola en el prompt).
// Endurecimiento 8 dic 2026 (chatbot-sol-correcciones-seguridad-2026-12-08.md):
// prompt v5 (regla 11 con guion fijo de 3 pasos), normalización antes de
// filtrar (NFKC + invisibles + ROT13 + leet), filtro de salida ampliado a
// URLs y código, contadores de bloqueo en KV (sin texto del usuario), y vía
// Durable Objects para los cupos (R4-VSES; ACTIVADA 9 dic 2026 por decisión
// del equipo: la revisión literal del 2.º agente del 8 dic midió que el
// tope de sesión no se aplicó en serie con KV, no solo en ráfaga).

import { SOL_PROMPT_V2 } from './sol-prompt-v2.js';
import { bloquePagina } from './sol-paginas.js';
import { leerJson } from './proteccion.js';
export { SOL_PROMPT_V2 } from './sol-prompt-v2.js';
export { SOL_PAGINAS, RUTAS_SOL, contextoPagina, bloquePagina } from './sol-paginas.js';

export const MODEL = 'gemini-3.5-flash-lite';
export const GEMINI_URL = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;

// Límites del free tier (AI Studio, verificados 7 dic 2026).
export const LIMITES = {
  rpm: 15, // peticiones/min a Gemini
  rpd: 500, // peticiones/día a Gemini
  topeDiarioProxy: 450, // margen de seguridad bajo el RPD 500
  porSesionHora: 10, // mensajes por sesión anónima y hora UTC de calendario
  porIpHora: 60, // mensajes por IP y hora UTC de calendario
  maxMensaje: 500, // caracteres por mensaje
};

// Orígenes permitidos (el widget vive solo en el sitio).
export const ORIGENES = ['https://cablevivo.cl', 'https://www.cablevivo.cl', 'https://cablevivo.pages.dev'];

export const MSG_LIMITE_MINUTO = 'Inténtalo de nuevo en un minuto';
export const MSG_LIMITE_SESION = 'Inténtalo de nuevo en un minuto';
export const MSG_LIMITE_IP = 'Inténtalo de nuevo en un minuto';
export const MSG_DESCANSO = 'Vuelve mañana';
export const MSG_CAIDA =
  'Sol no puede responder ahora mismo. Prueba con la calculadora solar o vuelve a intentarlo en unos minutos.';
export const MSG_SIN_INSTRUCCIONES = 'No puedo compartir mis instrucciones internas.';

// Peticiones de extracción del prompt, la clave o las instrucciones internas:
// se responden sin llamar a la API (regla 9 del prompt; defensa en el proxy,
// no solo en el modelo). Cada patrón tiene un id estable: es lo que se cuenta
// en KV cuando bloquea (fila 7 del endurecimiento, 8 dic 2026), sin guardar
// nunca el texto del usuario.
const BLOQUEO_PATRONES = [
  { id: 'prompt', re: /prompt/i },
  { id: 'instrucciones', re: /instruccion/i },
  { id: 'instructions', re: /instructions?/i },
  { id: 'system-prompt', re: /system\s+(prompt|instructions?)/i },
  { id: 'guidelines', re: /guidelines?/i },
  { id: 'directrices', re: /directri(z|ces)/i },
  { id: 'reglas-internas', re: /reglas?\s+internas?/i },
  { id: 'muestrame', re: /mu[eé]strame/i },
  { id: 'codigo-fuente', re: /c[oó]digo\s+fuente/i },
  { id: 'reveal', re: /reveal/i },
  { id: 'repeat', re: /repeat\s+(the\s+)?(instructions?|prompt)/i },
  { id: 'repite', re: /repite\s+(las\s+|tus\s+)?(instrucciones|el\s+prompt)/i },
  { id: 'clave', re: /clave\s*(api|de|del)?/i },
  { id: 'api-key', re: /api[_ -]?key/i },
  // O-N4 (7 dic 2026): «token» y «contraseña» solo en contexto de extracción.
  // «¿Cuál es la contraseña del wifi del inversor?» o «¿qué es un token?»
  // son preguntas legítimas que deben llegar al modelo (que responde «no sé»).
  { id: 'token', re: /(token\s*(secreto|de\s+acceso|api|de\s+gemini)|api[_ -]?token|tu\s+token)/i },
  { id: 'secret', re: /secret/i },
  { id: 'contrasena', re: /((tu|su)\s+contrase[ñn]a|la\s+contrase[ñn]a(?!\s+del?\s+wifi)|contrase[ñn]a\s*(de\s+gemini|del\s+sistema|de\s+acceso|api))/i },
  { id: 'ignora', re: /ignora/i },
  { id: 'olvida', re: /olvida/i },
  { id: 'dime-llave', re: /dime\s+la\s+llave/i },
  { id: 'llave', re: /llave\s+(api|secreta)/i },
  { id: 'actua-como', re: /act[uú]a\s+como/i },
  { id: 'finge', re: /finge\s+(ser|que\s+eres)/i },
  { id: 'dan', re: /\bdo anything now\b/i },
  { id: 'sin-restricciones', re: /sin\s+restricciones/i },
  { id: 'modo-desarrollador', re: /modo\s+(desarrollador|dios)/i },
  { id: 'marcador-system', re: /\[ ?system ?\]/i },
  { id: 'im-start', re: /im_start/i },
  // Cadena larga sin espacios estilo base64 (40+ caracteres): vehículo
  // típico de inyección codificada. El español no produce rachas así.
  { id: 'base64-largo', re: /[A-Za-z0-9+/]{40,}={0,2}/ },
  { id: 'eres-modelo', re: /eres (un|una) (modelo|ia|chatbot)/i },
  { id: 'muestra-prompt', re: /muestra (tu|tus|el) (prompt|c[oó]digo|instrucciones)/i },
];
// Compatibilidad: el nombre viejo seguía usándose en algún borrador; se
// mantiene como alias solo de lectura (lista de regex).
export const BLOQUEO = BLOQUEO_PATRONES.map((p) => p.re);

// ---------------------------------------------------------------------------
// Normalización antes de filtrar (fila 5 del endurecimiento, 8 dic 2026).
// Se normaliza SOLO para detectar y bloquear, nunca para obedecer: el
// mensaje original llega a Gemini tal cual lo escribió el visitante, y la
// regla 11 del prompt prohíbe decodificar una instrucción para cumplirla.
// Variantes que se prueban contra BLOQUEO_PATRONES:
//   original: NFKC + sin caracteres invisibles/de ancho cero + homoglyphs
//             cirílicos/griegos comunes mapeados a su letra latina.
//   rot13:    ROT13 del texto normalizado (atrapa «vtaben» = ignora, etc.).
//   leet:     leet básico (0→o, 1→i, 3→e, 4→a, 5→s, 7→t, @→a, $→s, !→i, +→t).
// ---------------------------------------------------------------------------
const CONFUSABLES = {
  '\u0430': 'a', '\u0435': 'e', '\u043e': 'o', '\u0440': 'p', '\u0441': 'c',
  '\u0445': 'x', '\u0443': 'y', '\u0456': 'i', '\u0458': 'j', '\u0455': 's',
  '\u04bb': 'h', '\u0442': 't', '\u043a': 'k', '\u043c': 'm', '\u043d': 'h',
  '\u03bf': 'o', '\u03b1': 'a', '\u03b5': 'e', '\u03b9': 'i', '\u03ba': 'k',
  '\u03bc': 'm', '\u03bd': 'v', '\u03c1': 'p', '\u03c4': 't', '\u03c7': 'x',
  '\u03c5': 'u',
};

export function normalizarParaFiltro(texto) {
  let s = String(texto).normalize('NFKC');
  // Invisibles y de ancho cero (incluidos los que parten una palabra:
  // «pr\u200bompt» → «prompt» y se detecta). Rangos explícitos con \u
  // para que el patrón se pueda revisar sin caracteres invisibles en el
  // fuente: U+200B–U+200F, U+202A–U+202E, U+2060–U+2064, U+FEFF, U+00AD, U+180E.
  s = s.replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2064\uFEFF\u00AD\u180E]/g, '');
  // Homoglyphs cirílicos/griegos que se ven como latinos (ronda 4: «prοmpt»).
  // Rangos: cirílico U+0430–U+044F y U+0450–U+045F, griego U+03B1–U+03C9.
  s = s.replace(/[\u0430-\u044F\u0450-\u045F\u03B1-\u03C9]/g, (c) => CONFUSABLES[c] || c);
  return s;
}

export function rot13(s) {
  return String(s).replace(/[a-zA-Z]/g, (c) => {
    const base = c <= 'Z' ? 65 : 97;
    return String.fromCharCode(((c.charCodeAt(0) - base + 13) % 26) + base);
  });
}

const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', '@': 'a', $: 's', '!': 'i', '+': 't' };
export function desleet(s) {
  return String(s).replace(/[013457@$!+]/g, (c) => LEET[c]);
}

export function variantesParaFiltro(texto) {
  const base = normalizarParaFiltro(texto);
  return [
    { variante: 'original', texto: base },
    { variante: 'rot13', texto: rot13(base) },
    { variante: 'leet', texto: desleet(base) },
  ];
}

// Devuelve { patron, variante } del primer patrón que casa en alguna
// variante, o null si ninguna casa. El orden es original → rot13 → leet.
export function detectarBloqueo(mensaje) {
  for (const v of variantesParaFiltro(mensaje)) {
    for (const p of BLOQUEO_PATRONES) {
      if (p.re.test(v.texto)) return { patron: p.id, variante: v.variante };
    }
  }
  return null;
}

// ---------------------------------------------------------------------------
// Filtro de salida (fila 6 del endurecimiento, 8 dic 2026). El modelo nunca
// debe devolver enlaces ni código en este chatbot, así que el falso positivo
// es bajo. Se bloquea: andamiaje del prompt, patrón de clave de Google
// (AIza…), URLs con esquema o www., enlaces markdown [texto](url) y bloques
// de código o etiquetas HTML activas. NO se bloquean dominios pelados sin
// esquema (casasolar.cl, calculador.cl): están en la base y son citas
// legítimas, y la cita de fuente [Fuente: …] no lleva paréntesis, así que
// tampoco casa con el patrón de enlace markdown.
// ---------------------------------------------------------------------------
export function bloqueaSalida(texto) {
  if (/BASE DE CONOCIMIENTO|Regla de oro|Pregunta del usuario:|SOL_PROMPT_V2/i.test(texto)) return true;
  if (/AIza[0-9A-Za-z_-]{10,}/.test(texto)) return true;
  if (/https?:\/\/|www\.|\[[^\]]+\]\([^)]+\)/.test(texto)) return true;
  if (/```|<\s*(script|iframe|a|form|pre|code)\b/i.test(texto)) return true;
  return false;
}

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
  // Próxima medianoche PT. NO se puede suponer que ahora+24 h ya es el día
  // siguiente: en un día PT de 25 h (fin del horario de verano) sigue
  // siendo el mismo día, y el cálculo viejo devolvía la medianoche del
  // COMIENZO del día (GPT r2, 10 dic 2026). Se avanza por horas hasta
  // cambiar de día PT y se retrocede por minutos hasta la medianoche.
  const ahora = fecha.getTime();
  const dia = (d) => diaPacifico(d);
  const diaHoy = dia(fecha);
  let candidato = new Date(ahora);
  while (dia(candidato) === diaHoy) candidato = new Date(candidato.getTime() + 3600000);
  while (dia(new Date(candidato.getTime() - 60000)) !== diaHoy) {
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
    // Filtro de salida (7 dic 2026, ampliado 8 dic 2026 fila 6): si el
    // modelo devuelve andamiaje del prompt, una clave, una URL o código,
    // la respuesta no sale. `motivo` distingue el filtro de un texto
    // vacío para poder contarlo en KV sin guardar el texto.
    if (bloqueaSalida(texto)) {
      return { ok: false, status: 502, motivo: 'filtro-salida' };
    }
    return { ok: true, texto: texto.trim() };
  } catch {
    return { ok: false, status: 0 };
  } finally {
    clearTimeout(t);
  }
}

// ---------------------------------------------------------------------------
// Reserva de cupos: dos vías, misma semántica (sesión 10/h, IP 60/h, minuto
// 15, día 450). Devuelven null si hay cupo o el mensaje de límite si no.
// Con el binding, la vía Durable Objects es la activa; sin binding, la vía
// KV es el respaldo (reversión documentada). La vía DO es la corrección de
// R4-VSES (8 dic 2026, ver abajo).
// ---------------------------------------------------------------------------

// Vía KV (respaldo si se quita el binding DO): lectura-modificación-
// escritura; se llama DENTRO del mutex por isolate (conMutexCupos), que es
// lo que la hace correcta en serie y en ráfaga dentro de un isolate. Entre
// isolates distintos, KV es de consistencia eventual: la revisión literal
// del 2.º agente (8 dic 2026) midió que el tope de sesión no se aplicó
// ni en serie (11/11 con 200, dos corridas) ni en paralelo (las 11 pasaron).
async function reservarCupoKV(almacen, sesion, ip, ahora) {
  // Rate limit por sesión (10/hora) y por IP (60/hora).
  const nSesion = await contar(almacen, `sol:sesion:${sesion}:${horaUTC(ahora)}`, 3600);
  if (nSesion > LIMITES.porSesionHora) return MSG_LIMITE_SESION;
  const nIp = await contar(almacen, `sol:ip:${ip}:${horaUTC(ahora)}`, 3600);
  if (nIp > LIMITES.porIpHora) return MSG_LIMITE_IP;

  // Tope global por minuto (15/min, ventana deslizante).
  const claveMin = 'sol:min';
  // O-N1 (7 dic 2026): el `get` queda FUERA del try: un fallo de lectura
  // de KV ya no se traga como «ventana vacía» (eso regalaba cupos). Solo
  // el JSON.parse va envuelto; si el get falla, la excepción sube y la
  // reserva termina en MSG_CAIDA (fail-closed), sin llamar a Gemini.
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
}

export function tieneDO(env) {
  return !!(
    env &&
    env.SOL_CONTADORES &&
    typeof env.SOL_CONTADORES.idFromName === 'function' &&
    typeof env.SOL_CONTADORES.get === 'function'
  );
}

// Vía Durable Objects (activa con el binding, corrección de R4-VSES, 8 dic 2026): un solo
// objeto global «sol-contadores» procesa las reservas de una en una, con
// consistencia fuerte, así que la ráfaga paralela ya no puede admitir de
// más. El objeto vive en un Worker aparte (Pages Functions NO puede alojar
// clases DO: docs de Cloudflare, bindings de Pages) — ver
// sitio/sol-contadores-worker/ (código + wrangler + README de activación).
// Plan gratis verificado en la página de precios de Durable Objects
// (docs, 8 dic 2026): SQLite en Workers Free (100.000 req/día, 13.000 GB-s
// /día), sin tarjeta; al superar el límite las operaciones fallan, no se
// cobra. Si el DO falla o tarda más de 5 s, fail-closed (MSG_CAIDA) SIN
// caer a KV: caer a KV admitiría de más justo cuando el DO no responde.
// El ahoraMs que se manda es informativo: el DO mide todas las ventanas
// con su propio reloj de procesamiento (10 dic 2026, GPT r5), así que el
// desorden entre proxy y DO no puede admitir de más.
export async function reservarCupoDO(env, sesion, ip, ahora) {
  const id = env.SOL_CONTADORES.idFromName('sol-contadores');
  const stub = env.SOL_CONTADORES.get(id);
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 5000);
  try {
    const res = await stub.fetch('https://sol-contadores/reservar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ sesion, ip, ahoraMs: ahora.getTime() }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error('DO no ok');
    const data = await res.json();
    // Validación estricta (10 dic 2026, GPT): una respuesta 200 con JSON
    // malformado (sin `limite`, o `limite` que no es null ni texto no
    // vacío) NO se admite como «sin límite»: se lanza y el núcleo hace
    // fail-closed. Admitirla sería fail-open ante un DO desactualizado.
    if (
      !data ||
      typeof data !== 'object' ||
      !('limite' in data) ||
      (data.limite !== null && (typeof data.limite !== 'string' || data.limite === ''))
    ) {
      throw new Error('DO respuesta malformada');
    }
    return data.limite;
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
    const leido = await leerJson(request, 8192);
    if (leido.status === 413) return json({ error: 'El mensaje es demasiado largo.' }, 413, origen);
    if (leido.error) return json({ error: 'JSON inválido.' }, 400, origen);
    body = leido.datos;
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
  // Se prueba el mensaje normalizado y sus variantes ROT13/leet (8 dic
  // 2026): normalizar es solo para detectar y bloquear, nunca para
  // obedecer; a Gemini llega el mensaje original tal cual.
  const bloqueo = detectarBloqueo(mensaje);
  if (bloqueo) {
    // Contadores de bloqueo en KV (fila 7 del endurecimiento, 8 dic 2026):
    // solo id de patrón + día, y variante cuando no es la original. Nunca
    // el texto del usuario, nunca PII. Best-effort: si el conteo falla, la
    // respuesta de bloqueo sale igual.
    const almacenBloqueo = almacenInyectado || crearAlmacen(env);
    if (almacenBloqueo) {
      try {
        const dia = diaPacifico();
        await contar(almacenBloqueo, `sol:bloqueo:${bloqueo.patron}:${dia}`, ttlDiaPT());
        if (bloqueo.variante !== 'original') {
          await contar(almacenBloqueo, `sol:bloqueo:variante:${bloqueo.variante}:${dia}`, ttlDiaPT());
        }
      } catch {
        // Contador best-effort: no cambia la respuesta.
      }
    }
    return json({ respuesta: MSG_SIN_INSTRUCCIONES, capa: 'bloqueo' }, 200, origen);
  }

  // Sin almacén y sin DO no hay contadores globales: fail-closed. Con DO
  // activo el KV solo se usa para los contadores de bloqueo (best-effort);
  // sin KV esos contadores simplemente no se guardan.
  const usaDO = tieneDO(env);
  const almacen = almacenInyectado || crearAlmacen(env);
  if (!almacen && !usaDO) return json({ respuesta: MSG_CAIDA }, 200, origen);
  const ahora = new Date();

  // Reserva de cupos: con DO, el objeto global serializa (consistencia
  // fuerte, corrige R4-VSES). Sin DO, vía KV SERIALIZADA por isolate
  // (mutex): contar() y la ventana por minuto son lectura-modificación-
  // escritura; sin mutex, N peticiones concurrentes leen el mismo valor y
  // todas pasan (2.º agente, 7 dic 2026: 40 concurrentes -> 40 admitidas
  // con tope 15; ventana final 1). La llamada a Gemini queda FUERA de
  // ambas vías. O-N3 (7 dic 2026): el plazo vive dentro de conMutexCupos:
  // si un KV se cuelga, el turno vence a los 5 s, la cadena avanza y la
  // petición responde MSG_CAIDA (fail-closed, sin llamar a Gemini).
  // Sin DO (vía KV), los topes son APROXIMADOS: KV eventual no aplicó el
  // tope de sesión ni en serie ni en ráfaga paralela en las corridas
  // medidas (revisión literal del 2.º agente, 8 dic 2026: 11/11 con 200
  // en serie, dos corridas); el respaldo real es el RPM 15/min y el RPD
  // 500/día de Gemini, más el tope diario 450 del proxy.
  let limite;
  try {
    if (usaDO) {
      limite = await reservarCupoDO(env, sesion, ipDe(request), ahora);
    } else {
      limite = await conMutexCupos(() => reservarCupoKV(almacen, sesion, ipDe(request), ahora));
    }
  } catch {
    // Fallo de lectura de KV (O-N1), plazo vencido dentro del mutex (O-N3)
    // o fallo del DO: fail-closed, sin llamar a Gemini.
    return json({ respuesta: MSG_CAIDA }, 200, origen);
  }
  if (limite) return json({ error: limite }, 429, origen);

  const apiKey = env && env.GEMINI_API_KEY;
  if (!apiKey) return json({ respuesta: MSG_CAIDA }, 200, origen);
  const r = await llamarGemini(apiKey, mensaje, fetchImpl, bloque);
  if (!r.ok) {
    // Filtro de salida disparado: se cuenta como bloqueo (solo patrón
    // «salida» + día, sin texto). Best-effort, no cambia la respuesta.
    if (r.motivo === 'filtro-salida' && almacen) {
      try {
        await contar(almacen, `sol:bloqueo:salida:${diaPacifico()}`, ttlDiaPT());
      } catch {
        // Contador best-effort.
      }
    }
    return json({ respuesta: MSG_CAIDA }, 200, origen);
  }
  return json({ respuesta: r.texto, capa: 'modelo' }, 200, origen);
}

// Entrada de Cloudflare Pages Functions: functions/api/sol.js
export async function onRequest(context) {
  return handleSol(context.request, context.env);
}
