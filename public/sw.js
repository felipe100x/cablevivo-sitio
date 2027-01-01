// sw.js — service worker propio de CABLE VIVO (PWA offline, 22 dic 2026).
// Sin librerías. Estrategia:
// - Instalación: precache de home, hubs, diagnóstico, guías, calculadoras,
//   lector de boleta y precio kWh (lista derivada del sitemap en runtime,
//   con núcleo explícito de respaldo), más los estáticos que esas páginas
//   referencian (CSS/JS/fuente/SVG), para que abran sin conexión aunque
//   nunca se hayan visitado.
// - Navegación: network-first; sin red sirve la copia en caché y, si la
//   página no está cacheada, /sin-conexion/.
// - Estáticos con huella (_astro, fuentes): copia primero. El resto
//   (/js/, imágenes): red primero y copia si no hay conexión.
// - NUNCA se cachea /api/ (Sol, leads) ni peticiones que no sean GET,
//   ni orígenes externos (CDN del lector de boleta, analytics).
// Cachés versionadas: al activar se borran las versiones viejas.
// Al cambiar este archivo o el contenido precacheado, subir VERSION.
const VERSION = 'cv-pwa-v24-2026-12-31';
const CACHE_PAGINAS = VERSION + '-paginas';
const CACHE_ESTATICOS = VERSION + '-estaticos';
const VIGENTES = [CACHE_PAGINAS, CACHE_ESTATICOS];

const NUCLEO = [
  '/',
  '/servicios-electricos/',
  '/sin-conexion/',
  '/diagnostico/',
  '/guias/',
  '/guias/fallas/',
  '/guias/energia-solar/',
  '/calculadoras/',
  '/calculadoras/caida-de-tension/',
  '/calculadoras/seccion-de-cable/',
  '/calculadoras/cuantos-paneles-solares/',
  '/lector-boleta/',
  '/precio-kwh-por-comuna/',
  '/manifest.webmanifest',
  '/indice-busqueda.json',
  '/favicon.svg?v=3',
  '/logo.svg',
  '/icons/icon-192.png?v=3',
  '/icons/icon-512.png?v=3',
];

// Rutas del sitemap que se precachean: guías y calculadoras completas.
const esPrecacheable = (ruta) =>
  NUCLEO.includes(ruta) || ruta.startsWith('/guias/') || ruta.startsWith('/calculadoras/');

async function rutasDesdeSitemap() {
  try {
    const r = await fetch('/sitemap-0.xml');
    if (!r.ok) return [];
    const xml = await r.text();
    return [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)]
      .map((m) => new URL(m[1]).pathname)
      .filter(esPrecacheable);
  } catch {
    return [];
  }
}

// Guarda una página y los estáticos propios que referencia su HTML.
async function precachearPagina(cachePaginas, cacheEstaticos, ruta) {
  const respuesta = await fetch(ruta);
  if (!respuesta.ok) return;
  const html = await respuesta.clone().text();
  await cachePaginas.put(ruta, respuesta);
  const activos = new Set();
  for (const m of html.matchAll(/(?:src|href)="(\/[^"#]+\.(?:css|js|woff2|svg|png|webp|ico))"/g)) {
    activos.add(m[1]);
  }
  await Promise.allSettled(
    [...activos].map(async (activo) => {
      if (await cacheEstaticos.match(activo)) return;
      const r = await fetch(activo);
      if (r.ok) await cacheEstaticos.put(activo, r);
    })
  );
}

self.addEventListener('install', (evento) => {
  evento.waitUntil(
    (async () => {
      const [cachePaginas, cacheEstaticos, delSitemap] = await Promise.all([
        caches.open(CACHE_PAGINAS),
        caches.open(CACHE_ESTATICOS),
        rutasDesdeSitemap(),
      ]);
      const rutas = [...new Set([...NUCLEO, ...delSitemap])];
      await Promise.allSettled(
        rutas.map((ruta) => precachearPagina(cachePaginas, cacheEstaticos, ruta))
      );
      await self.skipWaiting();
    })()
  );
});

self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    (async () => {
      const nombres = await caches.keys();
      await Promise.all(
        nombres.filter((n) => !VIGENTES.includes(n)).map((n) => caches.delete(n))
      );
      await self.clients.claim();
    })()
  );
});

const esEstatico = (url, peticion) =>
  ['style', 'script', 'font', 'image'].includes(peticion.destination) ||
  /^\/(?:_astro|js|fonts|img|icons)\//.test(url.pathname) ||
  /\.(?:css|js|woff2|svg|png|webp|ico|webmanifest|json)$/.test(url.pathname);

self.addEventListener('fetch', (evento) => {
  const peticion = evento.request;
  if (peticion.method !== 'GET') return;
  const url = new URL(peticion.url);
  if (url.origin !== self.location.origin) return;
  // Sol, leads y cualquier API: siempre a la red, nunca a la caché.
  if (url.pathname.startsWith('/api/')) return;

  if (peticion.mode === 'navigate') {
    evento.respondWith(
      (async () => {
        try {
          // no-cache: pregunta siempre si hay versión nueva; nadie ve
          // una página vieja teniendo conexión (29 dic 2026).
          const respuesta = await fetch(peticion, { cache: 'no-cache' });
          if (respuesta.ok) {
            const cache = await caches.open(CACHE_PAGINAS);
            cache.put(url.pathname, respuesta.clone());
          }
          return respuesta;
        } catch {
          const cache = await caches.open(CACHE_PAGINAS);
          return (
            (await cache.match(url.pathname)) ||
            (await cache.match('/sin-conexion/')) ||
            Response.error()
          );
        }
      })()
    );
    return;
  }

  if (esEstatico(url, peticion)) {
    evento.respondWith(
      (async () => {
        const cache = await caches.open(CACHE_ESTATICOS);
        const guardado = (await cache.match(peticion)) || (await (await caches.open(CACHE_PAGINAS)).match(url.pathname));
        // Con huella en el nombre (_astro, fuentes) el archivo no cambia:
        // sale de la copia. Los demás (/js/, imágenes) van a la red
        // primero, para no mezclar una página nueva con un script viejo.
        const conHuella = /^\/(?:_astro|fonts)\//.test(url.pathname);
        if (guardado && conHuella) return guardado;
        try {
          const respuesta = await fetch(peticion);
          if (respuesta.ok) cache.put(peticion, respuesta.clone());
          return respuesta;
        } catch {
          return guardado || Response.error();
        }
      })()
    );
  }
});
