// Protección común de las funciones públicas (auditoría 31 dic 2026).
// No define onRequest: no es una ruta, solo la importan las demás.
//
// - leerJson: corta los cuerpos grandes antes de interpretarlos.
// - hayCupo: tope por conexión y hora, en memoria de cada instancia (mejor
//   esfuerzo, $0). Es holgado porque muchos celulares comparten una IP;
//   solo frena a quien intenta gastar las escrituras diarias del KV.
//   La IP no se guarda en ninguna parte ni sale de la memoria.
// - puedeLeerConteo: los totales del sitio son privados. El encabezado
//   Origin lo puede escribir cualquiera, así que no sirve como llave: hace
//   falta el secreto CONTEO_CLAVE. Sin el secreto configurado, nadie lee.
export async function leerJson(request, maximo = 4096) {
  if (Number(request.headers.get('content-length')) > maximo) return { status: 413, error: 'cuerpo_demasiado_grande' };
  let texto = '';
  if (request.body) {
    const lector = request.body.getReader(), deco = new TextDecoder(); let total = 0;
    for (;;) {
      const { done, value } = await lector.read(); if (done) break;
      total += value.byteLength;
      if (total > maximo) { await lector.cancel(); return { status: 413, error: 'cuerpo_demasiado_grande' }; }
      texto += deco.decode(value, { stream: true });
    }
    texto += deco.decode();
  }
  try { return { datos: JSON.parse(texto) }; } catch { return { status: 400, error: 'json_invalido' }; }
}

const ventanas = new Map();
export function hayCupo(request, ruta, porHora, ahora = Date.now()) {
  const ip = request.headers.get('cf-connecting-ip'); if (!ip) return true;
  const hora = Math.floor(ahora / 3600_000), clave = `${ruta}|${ip}`; const v = ventanas.get(clave);
  if (!v || v.hora !== hora) {
    if (ventanas.size > 5000) ventanas.clear();
    ventanas.set(clave, { hora, n: 1 }); return true;
  }
  v.n++; return v.n <= porHora;
}

export function puedeLeerConteo(request, env) {
  const buena = env?.CONTEO_CLAVE, dada = request.headers.get('x-conteo-clave') || '';
  if (typeof buena !== 'string' || buena.length < 20 || dada.length !== buena.length) return false;
  let dif = 0; for (let i = 0; i < buena.length; i++) dif |= buena.charCodeAt(i) ^ dada.charCodeAt(i);
  return dif === 0;
}
