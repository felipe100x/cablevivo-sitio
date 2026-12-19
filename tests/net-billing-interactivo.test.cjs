const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const leer = (p) => fs.readFileSync(p, 'utf8');

test('net billing interactivo: simulador, checklist y copiar en la guía', () => {
  const mdx = leer('src/content/articulos/energia-solar/net-billing-chile.mdx');
  assert.match(mdx, /<SimuladorNetBilling \/>/);
  assert.match(mdx, /<ChecklistInteractivo id="net-billing"/);
  assert.match(mdx, /<CopiarTexto/);
  assert.ok(mdx.indexOf('<SimuladorNetBilling') < mdx.indexOf('## El restaurante'), 'simulador antes que la explicación');
});

test('simulador: tarifas del artículo y matemática de historias', () => {
  const c = leer('src/components/SimuladorNetBilling.astro');
  assert.match(c, /compraConIva = 243\.33/);
  assert.match(c, /inyeccion = 110\.46/);
  const cargo = (gen, pct) => {
    const auto = Math.min(gen * pct / 100, 300);
    return Math.round((300 - auto) * 243.33 - (gen - auto) * 110.46);
  };
  assert.strictEqual(cargo(348, 70.1149), 2139);
  assert.strictEqual(cargo(348, 39.9425), 16090);
  assert.strictEqual(cargo(696, 30.0287), -31651);
  assert.match(c, /type="range"/);
  assert.match(c, /aria-live="polite"/);
  assert.match(c, /prefers-reduced-motion/);
});

test('patrón reutilizable aplicado en subsidios', () => {
  const mdx = leer('src/content/articulos/energia-solar/subsidios-paneles-solares-chile.mdx');
  assert.match(mdx, /<ChecklistInteractivo id="subsidios"/);
});

test('mejoras Gemini 19 dic: micro-textos, Sol/Luna, ¿Por qué? nativos', () => {
  const c = leer('src/components/SimuladorNetBilling.astro');
  assert.strictEqual((c.match(/data-nb-micro=/g) || []).length, 3);
  assert.match(c, /data-nb-micro-txt/);
  assert.match(c, /data-nb-icono/);
  assert.match(c, /tus paneles trabajando al máximo/i);
  assert.match(c, /comprando energía cara/);
  assert.ok((c.match(/<details class="nb-porque">/g) || []).length >= 6);
  assert.match(c, /<summary>¿Por qué\?<\/summary>/);
});

test('mejoras GPT 19 dic: P0-P3, P6 (voto 7/8/8 aprobado)', () => {
  const c = leer('src/components/SimuladorNetBilling.astro');
  // P0 nowrap, remanente aclarado, totales por grupo, límite real deslizador
  assert.match(c, /white-space:nowrap/);
  assert.match(c, /Remanente \$31\.651 a favor/);
  assert.doesNotMatch(c, /Sobran \$/);
  assert.match(c, /De lo que <strong>generas<\/strong>/);
  assert.match(c, /De lo que <strong>consumes<\/strong>/);
  assert.strictEqual(Math.floor(300 / 348 * 100), 86);
  assert.strictEqual(Math.floor(300 / 696 * 100), 43);
  assert.match(c, /max="86"/);
  assert.match(c, /sobran 48 kWh que igual se inyectan/);
  assert.match(c, /data-oculta-arriba/);
  const layout = leer('src/layouts/Layout.astro');
  assert.match(layout, /data-oculta-arriba/);
  assert.match(layout, /IntersectionObserver/);
  // P1 casa SVG flujos, P2 resumen móvil, P3 predicción
  assert.match(c, /data-nb-flujo-auto/);
  assert.match(c, /data-nb-flujo-iny/);
  assert.match(c, /data-nb-flujo-compra/);
  assert.match(c, /data-nb-medidor/);
  assert.match(c, /nb-resumen/);
  assert.match(c, /¿Quién pagará menos\?/);
  assert.strictEqual((c.match(/data-nb-veredicto=/g) || []).length, 3);
  // P6 diagnóstico checklist
  const chk = leer('src/components/ChecklistInteractivo.astro');
  assert.match(chk, /data-chk-diagnostico/);
  assert.match(chk, /Diagnóstico:/);
});
