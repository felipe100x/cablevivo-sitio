// Redirección canónica (auditoría completa 20 dic 2026): www y el
// dominio pages.dev duplicaban el sitio y Sol rechazaba el origen www.
// 301 al apex conservando ruta y query. Solo hostnames exactos: las
// vistas previas *.cablevivo.pages.dev no se tocan.
const DUPLICADOS = new Set(['www.cablevivo.cl', 'cablevivo.pages.dev']);

export async function onRequest(context) {
  const url = new URL(context.request.url);
  if (DUPLICADOS.has(url.hostname)) {
    url.hostname = 'cablevivo.cl';
    url.protocol = 'https:';
    return Response.redirect(url.toString(), 301);
  }
  return context.next();
}
