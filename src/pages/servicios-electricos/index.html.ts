// Página de servicios (29 dic 2026). Es un documento propio, sin el menú
// del sitio ni el chat, para que la persona solo tenga una cosa que
// hacer: cotizar. El HTML vive en src/data y aquí se le suma la misma
// medición que usa el resto del sitio.
import type { APIRoute } from 'astro';
import fs from 'node:fs';
import pagina from '../../data/servicios-electricos.html?raw';

export const GET: APIRoute = () => {
  const token = import.meta.env.PUBLIC_CF_ANALYTICS_TOKEN;
  const cf = token
    ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='${JSON.stringify({ token, send: { to: '/cdn-cgi/rum' } })}'></script>`
    : '';
  const medicion = `<script>window.__cfBeacon={send:{to:'/cdn-cgi/rum'}}</script>${cf}<script defer src="/js/utm.js"></script><script defer src="/js/embudo.js"></script></body>`;
  // Fotos propias: si está public/fotos/<nombre>, ocupa su lugar y se
  // muestra su sección. Sin foto no se ve ningún hueco.
  const hay = (n: string) => ['webp', 'jpg', 'png'].some((e) => fs.existsSync(`public/fotos/${n}.${e}`));
  const grupos: Record<string, string[]> = { felipe: ['felipe'], trabajo: ['trabajo-1', 'trabajo-2', 'trabajo-3'] };
  const visible = pagina.replace(/data-fotos="(\w+)" hidden/g, (t, g) => (grupos[g].some(hay) ? `data-fotos="${g}"` : t));
  const conFotos = visible.replace(/<div data-foto="([\w-]+)" data-alt="([^"]*)"([^>]*)>[^<]*<\/div>/g, (hueco, nombre, alt, resto) => {
    const archivo = ['webp', 'jpg', 'png'].map((e) => `${nombre}.${e}`).find((a) => fs.existsSync(`public/fotos/${a}`));
    return archivo ? `<img src="/fotos/${archivo}" alt="${alt}" loading="lazy"${resto.replace('border-radius', 'object-fit: cover; border-radius')}>` : hueco;
  });
  return new Response(conFotos.replace('</body>', medicion), { headers: { 'content-type': 'text/html; charset=utf-8' } });
};
