// Worker «cablevivo-sol-contadores» — Durable Object SolContadores.
//
// Un solo objeto global («sol-contadores») reserva los cupos del chatbot
// Sol de uno en uno, con consistencia fuerte. Es la corrección de R4-VSES
// (8 dic 2026): con KV de consistencia eventual, una ráfaga paralela con la
// misma sesión admitía las 11 llamadas (tope 10/h); en serie el tope sí se
// aplicaba (10 admitidas, la 11.ª con 429). El DO serializa, así que la
// ráfaga ya no puede admitir de más.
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
// sesión 10/h, IP 60/h, minuto 15, día 450. Si un límite cambia en sol.js,
// cambiarlo aquí también. El proxy nunca cae a KV si el DO falla: si el DO
// no responde, fail-closed (MSG_CAIDA), no se admite de más.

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

export class SolContadores {
  constructor(state) {
    this.storage = state.storage;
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
    const ahoraMs = Number(body?.ahoraMs) || Date.now();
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
    ventana = ventana.filter((t) => ahoraMs - t < 60000);
    if (ventana.length >= LIMITES.rpm) return Response.json({ limite: MSG_LIMITE_MINUTO });
    ventana.push(ahoraMs);
    await this.storage.put('sol:min', { v: ventana, expiraMs: ahoraMs + 120000 });

    const nDia = await this.contar(`sol:dia:${diaPacifico(ahora)}`, 86400, ahoraMs);
    if (nDia > LIMITES.topeDiarioProxy) return Response.json({ limite: MSG_DESCANSO });
    return Response.json({ limite: null });
  }
}

export default {
  async fetch() {
    return Response.json({ ok: true, servicio: 'cablevivo-sol-contadores' });
  },
};
