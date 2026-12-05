# CABLE VIVO — sitio (Astro)

**Estado: BUILD LOCAL, NO DESPLEGADO.** Nada publicado, sin dominio
comprado, sin cuentas conectadas. No desplegar `dist/` hasta: APTO técnico
final de la v7 + aprobación de Felipe por nombre exacto de la pieza +
decisión de dominio canónico (H2/D2) + conexión Cloudflare/GitHub (H14).

## Qué hay

- Pieza 1 publicada en el build local: `/guias/fallas/caida-de-tension-cable-largo/`
  (artículo v7 §2, 1.999 palabras; título 54; meta 151).
- Calculadora 1: `/calculadoras/caida-de-tension/` con el JS v7
  (`public/js/calculadora-caida-tension.js`, copia exacta de
  `calculadora-caida-tension-v7.js`).
- Solar: **borrador, fuera del build** (`drafts/solar-cuantos-paneles-v7.md`
  + `drafts/especificacion-calculadora-solar-v7.md`). D1: no se publica
  antes que la pieza 1. Su URL devuelve 404 en el build local.

## Comandos

- `npm install` — dependencias (Astro 5.18.2, @astrojs/sitemap, @astrojs/rss).
- `npm test` — tests de la calculadora (`node --test`, 22 pasan, 0 fallan,
  1 saltado C2 por V1).
- `npm run build` — build a `dist/` (8 páginas + sitemap-index.xml + rss.xml).
- `npm run dev` / `npm run preview` — desarrollo / vista previa local.

## Decisiones técnicas (con su porqué)

- `site: https://cablevivo.cl` — dominio canónico, decisión H2/D2
  (5 dic 2026, Felipe). Comprado en NIC Chile, $9.990/año exento de IVA,
  lo paga Felipe. El sitio nunca se publicó en pages.dev.
- `trailingSlash: 'always'` — una sola regla en canónico, sitemap, og:url
  y JSON-LD (ESTUDIO §1 paso 9).
- Un solo `BaseHead.astro` — nada de meta hardcodeado por página.
- Sitemap generado (`sitemap-index.xml`, no `/sitemap.xml`); `robots.txt`
  apunta al índice.
- `public/js/package.json` (`{"type": "commonjs"}`) — la copia de la
  calculadora es CommonJS (fuente v7) y el proyecto es `"type": "module"`;
  sin ese archivo el `require` del test la cargaría como ESM y no exportaría
  nada. Se copia a `dist/js/package.json` (20 bytes, inofensivo).
- OG: `public/og/og-cablevivo.png` 1200×630, generado localmente con PIL
  (paleta grafito/amarillo/cobre, texto de la pieza). No es la portada
  definitiva: es un OG funcional hasta que Felipe apruebe una portada.
- `pubDate: 2026-12-05` en el artículo es la fecha de la v7 (última
  revisión), NO la fecha de publicación: el borrador dice que las fechas se
  completan al publicar. Al desplegar, poner la fecha real de publicación.

## Despliegue (pasos exactos, sin hacer todavía)

Estado: build verificado en local con `site: https://cablevivo.cl`.
NO desplegado, NO conectado a Cloudflare ni a GitHub. El dominio
cablevivo.cl lo compra Felipe en NIC Chile y lo paga él.

1. **Repo GitHub `cablevivo-sitio`**: `git push` de este repo local
   (rama `main`). Sin remote configurado todavía.
2. **Cloudflare Pages**: Dashboard → Workers & Pages → Create →
   Pages → Connect to Git → repo `cablevivo-sitio` → Framework
   preset **Astro** → Build command `npm run build` → Build output
   directory `dist/` → Save and Deploy.
3. **Dominio `cablevivo.cl` en Cloudflare**: en el proyecto Pages →
   Custom domains → Set up a custom domain → `cablevivo.cl`.
   Cloudflare indica ahí mismo qué DNS poner. Son una de dos vías
   (la que pida el panel en ese momento):
   - **(a) Nameservers**: cambiar en NIC Chile los nameservers del
     dominio por los dos de Cloudflare, o
   - **(b) CNAME**: en NIC Chile, registro CNAME de `cablevivo.cl` (y
     de `www`) apuntando a `<nombre-del-proyecto>.pages.dev`, donde
     `<nombre-del-proyecto>` es el nombre que se le dio al proyecto
     Pages al crearlo. El SSL/HTTPS lo emite Cloudflare solo.
   No inventar valores DNS antes de ver el panel: los muestra Cloudflare.
4. **Antes del primer despliegue**: poner la fecha real de publicación
   en `pubDate` (y `updatedDate` si corresponde), y verificar que
   `humanApproved` de la pieza sea `true` solo con la aprobación de
   Felipe por nombre exacto. La solar sigue en `drafts/`, fuera del build.
5. **Después del despliegue**: Search Console → enviar
   `https://cablevivo.cl/sitemap-index.xml`; activar Cloudflare Web
   Analytics; comprobar la página en PageSpeed Insights y que la
   calculadora responda en producción.

## Lo que falta para desplegar (ver sitio-build.md)

Dominio canónico (H2/D2), conexión Cloudflare/GitHub (H14), APTO técnico
final + aprobación por nombre, construcción de la calculadora solar (H5),
tarifas Enel vigentes al publicar.
