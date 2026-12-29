// PWA instalable offline (22 dic 2026): manifest válido, service worker
// propio que nunca cachea /api/ ni POST, página /sin-conexion/ fuera del
// sitemap y registro diferido + botón instalar en el Layout.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const leerDist = (p) => fs.readFileSync(path.join(__dirname, '..', 'dist', p), 'utf8');
const leerPublic = (p) => fs.readFileSync(path.join(__dirname, '..', 'public', p), 'utf8');
const home = leerDist('index.html');

test('manifest válido: nombre, es-CL, standalone, colores e iconos 192/512/maskable', () => {
  const m = JSON.parse(leerDist('manifest.webmanifest'));
  assert.equal(m.short_name, 'CABLE VIVO');
  assert.match(m.name, /^CABLE VIVO/);
  assert.equal(m.lang, 'es-CL');
  assert.equal(m.display, 'standalone');
  assert.equal(m.start_url, '/');
  assert.equal(m.scope, '/');
  assert.equal(m.theme_color, '#0B1F3A');
  assert.equal(m.background_color, '#0B1F3A');
  const iconos = Object.fromEntries(m.icons.map((i) => [i.src, i]));
  assert.equal(iconos['/icons/icon-192.png?v=3'].sizes, '192x192');
  assert.equal(iconos['/icons/icon-512.png?v=3'].sizes, '512x512');
  assert.equal(iconos['/icons/icon-maskable-512.png?v=3'].purpose, 'maskable');
  assert.equal(iconos['/favicon.svg?v=3'].type, 'image/svg+xml');
  for (const i of m.icons) {
    const ruta = path.join(__dirname, '..', 'dist', i.src.split('?')[0]);
    assert.ok(fs.existsSync(ruta) && fs.statSync(ruta).size > 0, i.src);
  }
});

test('head: enlace manifest, theme-color y apple-touch-icon en la home', () => {
  assert.ok(home.includes('<link rel="manifest" href="/manifest.webmanifest">'));
  assert.ok(home.includes('<meta name="theme-color" content="#0B1F3A">'));
  assert.ok(home.includes('<link rel="apple-touch-icon" href="/apple-touch-icon.png?v=3">'));
});

test('service worker: precache núcleo+sitemap, network-first y fallback offline', () => {
  const sw = leerDist('sw.js');
  for (const ruta of ['/', '/sin-conexion/', '/diagnostico/', '/guias/fallas/', '/calculadoras/'])
    assert.ok(sw.includes(`'${ruta}'`), ruta);
  assert.ok(sw.includes("fetch('/sitemap-0.xml')"), 'lista derivada del sitemap');
  assert.ok(sw.includes("peticion.mode === 'navigate'"), 'navegación network-first');
  assert.ok(sw.includes("cache.match('/sin-conexion/')"), 'fallback a página offline');
  assert.match(sw, /const VERSION = 'cv-pwa-v\d+/, 'caché versionada');
  assert.ok(sw.includes('caches.delete'), 'limpia versiones viejas al activar');
});

test('service worker: nunca cachea /api/, POST ni orígenes externos', () => {
  const sw = leerPublic('sw.js');
  assert.ok(sw.includes("url.pathname.startsWith('/api/')"), 'excluye /api/');
  assert.ok(sw.includes("peticion.method !== 'GET'"), 'solo GET');
  assert.ok(sw.includes('url.origin !== self.location.origin'), 'solo mismo origen');
});

test('página /sin-conexion/: existe, noindex, enlaces cacheados y aviso de seguridad', () => {
  const pagina = leerDist('sin-conexion/index.html');
  assert.ok(pagina.includes('content="noindex, nofollow"'));
  for (const href of ['/diagnostico/', '/guias/fallas/', '/calculadoras/', '/lector-boleta/'])
    assert.ok(pagina.includes(`href="${href}"`), href);
  assert.ok(pagina.includes('Bomberos al 132'));
  assert.ok(pagina.includes('solo lo hace personal autorizado'));
  const sitemap = leerDist('sitemap-0.xml');
  assert.ok(!sitemap.includes('/sin-conexion/'), 'fuera del sitemap');
});

test('registro diferido del SW y botón Instalar app solo con oferta del navegador', () => {
  assert.match(home, /serviceWorker\.register\("\/sw\.js"\)/);
  assert.match(home, /addEventListener\("load"/, 'registro diferido tras load');
  assert.ok(home.includes('beforeinstallprompt'));
  assert.ok(home.includes('id="instalar-app" hidden'), 'botón oculto por defecto');
  assert.ok(home.includes('Instalar app'));
  assert.ok(home.includes('Agregar a pantalla de inicio'), 'instrucción iOS breve');
});
