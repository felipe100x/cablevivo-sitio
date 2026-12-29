// Página de servicios (29 dic 2026). Es un documento propio, sin el menú
// del sitio ni el chat, para que la persona solo tenga una cosa que
// hacer: cotizar. El HTML vive en src/data y aquí se le suma la misma
// medición que usa el resto del sitio.
import type { APIRoute } from 'astro';
import pagina from '../../data/servicios-electricos.html?raw';

export const GET: APIRoute = () => {
  const token = import.meta.env.PUBLIC_CF_ANALYTICS_TOKEN;
  const cf = token
    ? `<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='${JSON.stringify({ token })}'></script>`
    : '';
  const medicion = `${cf}<script defer src="/js/utm.js"></script><script defer src="/js/embudo.js"></script></body>`;
  return new Response(pagina.replace('</body>', medicion), { headers: { 'content-type': 'text/html; charset=utf-8' } });
};
