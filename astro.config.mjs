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
      // La sirve un endpoint (index.html.ts): el mapa no la descubre solo.
      customPages: ['https://cablevivo.cl/servicios-electricos/'],
      // Astro genera sitemap-index.xml + sitemap-0.xml; se envía el índice.
      // lastmod = fecha real de cambio del contenido (updatedDate/pubDate),
      // no la fecha del build. Los borradores no entran: la solar vive en
      // drafts/ fuera de las colecciones y no se genera ninguna URL suya.
      // Frente B (10 dic 2026): /prueba-boleta/ y /prueba-scrolly/ son
      // páginas de PRUEBA (noindex, sin enlaces) y nunca entran al sitemap.
      filter: (page) =>
        !page.includes('/draft') &&
        !page.includes('/prueba-boleta/') &&
        !page.includes('/prueba-scrolly') &&
        // PWA (22 dic 2026): /sin-conexion/ es la página offline del
        // service worker (noindex), nunca entra al sitemap.
        !page.includes('/sin-conexion/') &&
        page !== 'https://cablevivo.cl/feed/',
      // lastmod real por URL (auditoría SEO 17 dic 2026): fecha de
      // revisión/publicación del frontmatter de cada guía y del hub
      // solar (revisión visible 15 dic 2026). Nunca fecha de build.
      // Si se actualiza una guía, actualizar aquí su fecha junto al
      // updatedDate del frontmatter.
      serialize: (item) => {
        const lastmod = {
          'https://cablevivo.cl/servicios-electricos/': '2026-12-29',
          'https://cablevivo.cl/guias/fallas/caida-de-tension-cable-largo/': '2026-12-20',
          'https://cablevivo.cl/guias/energia-solar/cuantos-paneles-solares-necesito-para-una-casa/': '2026-12-20',
          'https://cablevivo.cl/guias/fallas/por-que-zumba-un-contactor/': '2026-12-20',
          'https://cablevivo.cl/guias/fallas/diferencial-salta-cuando-llueve/': '2026-12-20',
          'https://cablevivo.cl/guias/fallas/por-que-salta-el-automatico/': '2026-12-20',
          'https://cablevivo.cl/guias/fallas/bomba-no-arranca-condensador/': '2026-12-20',
          'https://cablevivo.cl/guias/energia-solar/cuanto-cuesta-instalar-paneles-solares-en-chile/': '2026-12-20',
          'https://cablevivo.cl/guias/energia-solar/subsidios-paneles-solares-chile/': '2026-12-20',
          'https://cablevivo.cl/guias/energia-solar/net-billing-chile/': '2026-12-19',
          'https://cablevivo.cl/guias/energia-solar/': '2026-12-20',
          'https://cablevivo.cl/': '2026-12-29',
          'https://cablevivo.cl/guias/': '2026-12-22',
          'https://cablevivo.cl/guias/fallas/': '2026-12-22',
          'https://cablevivo.cl/guias/fallas/enchufe-se-calienta/': '2026-12-21',
          'https://cablevivo.cl/guias/fallas/neutro-cortado-voltaje-sube-baja/': '2026-12-21',
          'https://cablevivo.cl/guias/fallas/colores-cables-electricos-chile/': '2026-12-21',
          'https://cablevivo.cl/guias/fallas/tierra-de-proteccion-puesta-a-tierra/': '2026-12-22',
          'https://cablevivo.cl/guias/energia-solar/precio-kwh-chile-leer-boleta-luz/': '2026-12-21',
          'https://cablevivo.cl/guias/energia-solar/cuanto-consume-hervidor-estufa-artefactos/': '2026-12-21',
          'https://cablevivo.cl/diagnostico/': '2026-12-22',
          'https://cablevivo.cl/precio-kwh-por-comuna/': '2026-12-22',
          'https://cablevivo.cl/lector-boleta/': '2026-12-22',
          'https://cablevivo.cl/calculadoras/': '2026-12-21',
          'https://cablevivo.cl/calculadoras/caida-de-tension/': '2026-12-20',
          'https://cablevivo.cl/calculadoras/cuantos-paneles-solares/': '2026-12-20',
          'https://cablevivo.cl/calculadoras/seccion-de-cable/': '2026-12-21',
          'https://cablevivo.cl/privacidad/': '2026-12-22',
          'https://cablevivo.cl/sobre/': '2026-12-20',
          'https://cablevivo.cl/herramientas-que-recomiendo/': '2026-12-20',
          'https://cablevivo.cl/plantilla-presupuesto-electrico/': '2026-12-21',
          'https://cablevivo.cl/mapa-del-sitio/': '2026-12-22',
        }[item.url];
        return lastmod ? { ...item, lastmod } : item;
      },
    }),
  ],
});
