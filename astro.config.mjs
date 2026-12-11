// astro.config.mjs — CABLE VIVO
// DECISIÓN H2/D2 (5 dic 2026, Felipe): dominio canónico cablevivo.cl.
// Felipe lo compra en NIC Chile ($9.990/año, exento de IVA) y lo paga él.
// El sitio nunca se difundió en pages.dev, así que no hay migración ni
// redirects: cablevivo.cl es la canónica desde la primera publicación.
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import mdx from '@astrojs/mdx';

export default defineConfig({
  site: 'https://cablevivo.cl',
  // Una sola regla de trailing slash para todo el sitio (ESTUDIO §1 paso 9):
  // canónico, sitemap, og:url y JSON-LD idénticos, siempre con / final.
  trailingSlash: 'always',
  integrations: [
    // MDX (rediseño, 5 dic 2026): el artículo v7 es .mdx para incrustar la
    // calculadora, el TOC, el diagrama y la tarjeta al canal en el flujo,
    // SIN cambiar ni una palabra del §2 (verificado por script).
    mdx(),
    sitemap({
      // Astro genera sitemap-index.xml + sitemap-0.xml; se envía el índice.
      // lastmod = fecha real de cambio del contenido (updatedDate/pubDate),
      // no la fecha del build. Los borradores no entran: la solar vive en
      // drafts/ fuera de las colecciones y no se genera ninguna URL suya.
      // Frente B (10 dic 2026): /prueba-boleta/ y /prueba-scrolly/ son
      // páginas de PRUEBA (noindex, sin enlaces) y nunca entran al sitemap.
      filter: (page) => !page.includes('/draft') && !page.includes('/prueba-boleta/') && !page.includes('/prueba-scrolly'),
    }),
  ],
});
