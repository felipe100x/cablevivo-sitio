// Optimización GPT+Gemini+Muse (22 dic 2026): 8 prioridades reversibles.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const leer = (p) => fs.readFileSync(p, 'utf8');

test('privacidad: lista de espera, retención, Sol y Cloudflare', () => {
  const s = leer('src/pages/privacidad/index.astro');
  assert.match(s, /Lista de espera de la plantilla/);
  assert.match(s, /Cuánto se guarda y dónde/);
  assert.match(s, /Cloudflare Web Analytics/);
  assert.match(s, /sin cookies/);
});

test('sección: mínima estimada, no certifica, supuestos junto al resultado', () => {
  const s = leer('src/components/CalculadoraSeccionCable.astro');
  assert.match(s, /mínima estimada bajo estos supuestos/);
  assert.match(s, /no certifica/);
  assert.match(s, /data-sc-supuestos/);
});

test('home: 3 rutas problema/calcular/boleta', () => {
  const s = leer('src/pages/index.astro');
  assert.match(s, /href="\/diagnostico\/"/);
  assert.match(s, /href="\/calculadoras\/caida-de-tension\/"/);
  assert.match(s, /href="\/lector-boleta\/"/);
});

test('vigencia tarifas y fecha datos sin conexión', () => {
  assert.match(leer('src/components/PrecioKwhComuna.astro'), /Datos vigentes/);
  assert.match(leer('src/pages/sin-conexion/index.astro'), /pliegos de diciembre de 2026/);
});

test('instalar oculto en app/TWA y Sol offline limpio', () => {
  assert.match(leer('src/layouts/Layout.astro'), /android-app:\/\//);
  assert.match(leer('src/components/ChatSol.astro'), /navigator\.onLine/);
  assert.match(leer('src/components/ChatSol.astro'), /Estás sin conexión: Sol necesita internet/);
});

test('analítica lista sin activar sin token', () => {
  const s = leer('src/components/BaseHead.astro');
  assert.match(s, /PUBLIC_CF_ANALYTICS_TOKEN/);
  assert.match(s, /cfAnalyticsToken &&/);
});

test('interlinking guías fallas a diagnóstico y sección', () => {
  const s = leer('src/pages/guias/[...slug].astro');
  assert.match(s, /href="\/diagnostico\/"/);
  assert.match(s, /href="\/calculadoras\/seccion-de-cable\/"/);
});
