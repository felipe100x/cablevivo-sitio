// Worker «cablevivo-sol-contadores» — Durable Object SolContadores.
//
// Un solo objeto global («sol-contadores») reserva los cupos del chatbot
// Sol de uno en uno, con consistencia fuerte. Es la corrección de R4-VSES
// (8 dic 2026): con KV de consistencia eventual, una ráfaga paralela con la
// misma sesión admitía las 11 llamadas (tope 10/h); la revisión literal del
// segundo agente (8 dic) demostró que el tope tampoco se aplica en serie
// (11/11 con 200, dos corridas). El DO serializa, así que ni la serie ni la
// ráfaga pueden admitir de más.
//
// $0: SQLite en Workers Free (100.000 req/día, 13.000 GB-s/día), sin tarjeta;
// al superar el límite las operaciones fallan, no se cobra (página de
// precios de Durable Objects, verificada 8 dic 2026). El tráfico de Sol es
// de decenas de reservas al día: cabe de sobra.
//
// El Worker NO tiene superficie pública útil: su fetch solo responde un ok
// de salud. El objeto solo se alcanza por el binding SOL_CONTADORES desde
// la Pages Function (functions/api/sol.js, reservarCupoDO).
//
// Semántica idéntica a reservarCupoKV en sol.js (mismos límites y mensajes):
// sesión 10/h, IP 60/h, minuto 15, día 450. Sesión e IP se agrupan por hora
// UTC de calendario, no por ventana deslizante (igual en ambas vías: hasta
// 10 antes y 10 después de un cambio de hora, sujetos a los demás límites).
// Si un límite cambia en sol.js, cambiarlo aquí también. El proxy nunca cae
// a KV si el DO falla: si el DO no responde, fail-closed (MSG_CAIDA), no se
// admite de más.
//
// Reloj del DO, no del proxy (10 dic 2026, GPT r5): todas las ventanas se
// miden con el instante en que el DO PROCESA la petición, nunca con el
// `ahoraMs` que manda el proxy. Las marcas quedan en orden de
// procesamiento y la ventana por minuto es exacta: ninguna petición
// desordenada puede admitir de más, sin depender de ninguna cota de
// reordenamiento ni del plazo de 5 s del proxy. El `ahoraMs` del cuerpo se
// ignora (se sigue aceptando por compatibilidad). El reloj es inyectable
// solo para las pruebas locales (`new SolContadores(state, () => reloj)`);
// en producción el runtime llama con (state, env) y vale Date.now (el 2.º
// argumento es el env del Worker, nunca un reloj: ver el constructor).

const LIMITES = {
  rpm: 15,
  topeDiarioProxy: 450,
  porSesionHora: 10,
  porIpHora: 60,
};

const MSG_LIMITE_MINUTO = 'Inténtalo de nuevo en un minuto';
const MSG_LIMITE_SESION = 'Inténtalo de nuevo en un minuto';
const MSG_LIMITE_IP = 'Inténtalo de nuevo en un minuto';
const MSG_DESCANSO = 'Vuelve mañana';

function diaPacifico(fecha = new Date()) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Los_Angeles',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(fecha);
}

function horaUTC(fecha = new Date()) {
  return fecha.toISOString().slice(0, 13); // 'YYYY-MM-DDTHH'
}

// Segundos hasta la medianoche PT (misma idea que segundosHastaMedianochePT
// en sol.js). El día PT dura 23, 24 o 25 h según el horario de verano: un
// TTL fijo de 86400 s reiniciaría el contador diario en la última hora de
// un día de 25 h (GPT r2, 10 dic 2026). Y el cálculo NO puede suponer que
// ahora+24 h ya es el día siguiente: en un día de 25 h sigue siendo el
// mismo día PT. Se avanza por horas hasta cambiar de día y se retrocede
// por minutos hasta la medianoche. Se cachea por día PT: el TTL cacheado
// es el calculado a la primera reserva del día, siempre mayor o igual al
// restante, y la clave ya lleva la fecha PT, así que sobreestimar el TTL
// nunca reinicia el conteo dentro del día.
let cacheTtlDia = { dia: '', ttl: 0 };
function ttlDiaPT(ahora = new Date()) {
  const dia = diaPacifico(ahora);
  if (cacheTtlDia.dia !== dia) {
    const ahoraMs = ahora.getTime();
    let candidato = new Date(ahoraMs);
    while (diaPacifico(candidato) === dia) candidato = new Date(candidato.getTime() + 3600000);
    while (diaPacifico(new Date(candidato.getTime() - 60000)) !== dia) {
      candidato = new Date(candidato.getTime() - 60000);
    }
    cacheTtlDia = { dia, ttl: Math.max(60, Math.round((candidato.getTime() - ahoraMs) / 1000)) };
  }
  return cacheTtlDia.ttl;
}

export class SolContadores {
  constructor(state, env) {
    this.storage = state.storage;
    // El runtime pasa (state, env): el 2.º argumento es el env del Worker
    // (objeto con los bindings), NO un reloj. La versión anterior lo
    // declaraba `now = Date.now` y en producción `this.now` quedaba siendo
    // el objeto env → `this.now()` lanzaba TypeError y TODA reserva fallaba
    // en fail-closed (diagnóstico 10 dic 2026, sonda sol-do-sonda:
    // «TypeError: this.now is not a function»). Solo se acepta como reloj
    // si es función (pruebas locales con `new SolContadores(state, () =>
    // reloj)`); en producción vale Date.now.
    this.now = typeof env === 'function' ? env : Date.now;
  }

  // Contador con expiración: se guarda { v, expiraMs }; vencido vale 0.
  async contar(clave, ttlSeg, ahoraMs) {
    const actual = (await this.storage.get(clave)) || { v: 0, expiraMs: 0 };
    const base = ahoraMs > actual.expiraMs ? 0 : actual.v;
    const nuevo = base + 1;
    await this.storage.put(clave, { v: nuevo, expiraMs: ahoraMs + ttlSeg * 1000 });
    return nuevo;
  }

  async fetch(request) {
    if (request.method !== 'POST') {
      return Response.json({ error: 'Método no permitido.' }, { status: 405 });
    }
    let body;
    try {
      body = await request.json();
    } catch {
      return Response.json({ error: 'JSON inválido.' }, { status: 400 });
    }
    const sesion = typeof body?.sesion === 'string' ? body.sesion : '';
    const ip = typeof body?.ip === 'string' ? body.ip : 'desconocida';
    // Reloj del DO (ver cabecera): el ahoraMs del cuerpo se ignora.
    const ahoraMs = this.now();
    const ahora = new Date(ahoraMs);
    if (!/^[A-Za-z0-9_-]{1,64}$/.test(sesion)) {
      return Response.json({ error: 'Sesión inválida.' }, { status: 400 });
    }

    // El DO procesa una petición a la vez: estas lecturas y escrituras son
    // atómicas entre sí. Misma semántica que reservarCupoKV en sol.js.
    const nSesion = await this.contar(`sol:sesion:${sesion}:${horaUTC(ahora)}`, 3600, ahoraMs);
    if (nSesion > LIMITES.porSesionHora) return Response.json({ limite: MSG_LIMITE_SESION });
    const nIp = await this.contar(`sol:ip:${ip}:${horaUTC(ahora)}`, 3600, ahoraMs);
    if (nIp > LIMITES.porIpHora) return Response.json({ limite: MSG_LIMITE_IP });

    const crudoMin = (await this.storage.get('sol:min')) || { v: [], expiraMs: 0 };
    let ventana = ahoraMs > crudoMin.expiraMs ? [] : crudoMin.v;
    // Ventana por minuto exacta: las marcas se guardan en orden de
    // procesamiento con el reloj del DO (ver cabecera), así que el filtro
    // es la ventana deslizante de siempre, sin retención especial ni
    // supuestos de reordenamiento.
    ventana = ventana.filter((t) => ahoraMs - t < 60000);
    if (ventana.length >= LIMITES.rpm) return Response.json({ limite: MSG_LIMITE_MINUTO });
    ventana.push(ahoraMs);
    await this.storage.put('sol:min', { v: ventana, expiraMs: ahoraMs + 120000 });

    const nDia = await this.contar(`sol:dia:${diaPacifico(ahora)}`, ttlDiaPT(ahora), ahoraMs);
    if (nDia > LIMITES.topeDiarioProxy) return Response.json({ limite: MSG_DESCANSO });
    return Response.json({ limite: null });
  }
}

export default {
  async fetch() {
    return Response.json({ ok: true, servicio: 'cablevivo-sol-contadores' });
  },
};
