// Tanda 2 de 4, 22 dic 2026: precio del kWh por comuna y distribuidora.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const leer = (p) => fs.readFileSync(path.join(__dirname, '..', 'dist', p), 'utf8');
const leerSrc = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

test('página publicada con precios verificados y calculadora', () => {
  const html = leer('precio-kwh-por-comuna/index.html');
  assert.match(html, /Precio del kWh por comuna y distribuidora/);
  assert.match(html, /data-precio-kwh/);
  assert.match(html, /\$243,33/); // Enel Santiago con IVA
  assert.match(html, /\$204,48/); // neto
  assert.match(html, /\$256,68/); // Saesa Puerto Montt
  assert.match(html, /\$304,71/); // Frontel Temuco
  assert.match(html, /\$110,46/); // inyección Santiago exenta
  assert.match(html, /og-precio-kwh-por-comuna\.webp/);
  assert.match(html, /Calcula tu boleta estimada/);
  assert.match(html, /Cargo fijo mensual \(verificado en el pliego\)/);
  assert.match(html, /\$74\.010/); // 300 kWh Santiago: 72.999 + 738 + 273
});

test('CGE y Chilquinta sin cifra inventada, con salida por boleta', () => {
  const html = leer('precio-kwh-por-comuna/index.html');
  assert.match(html, /Concepción/);
  assert.match(html, /Viña del Mar/);
  assert.match(html, /Sin cifra verificada hoy/);
  assert.match(html, /Cómo ver tu precio en tu boleta/);
  assert.match(html, /no se inventan números/);
  assert.match(html, /22 de diciembre de 2026/);
});

test('enlazado desde home, hub solar, guía boleta, mapa y buscador', () => {
  assert.match(leer('index.html'), /href="\/precio-kwh-por-comuna\/"/);
  assert.match(leer('guias/energia-solar/index.html'), /href="\/precio-kwh-por-comuna\/"/);
  assert.match(leer('guias/energia-solar/precio-kwh-chile-leer-boleta-luz/index.html'), /href="\/precio-kwh-por-comuna\/"/);
  assert.match(leer('mapa-del-sitio/index.html'), /href="\/precio-kwh-por-comuna\/"/);
  assert.match(leer('indice-busqueda.json'), /precio kwh comuna distribuidora enel saesa frontel/);
});

test('Sol conoce la página: ChatSol y allowlist del proxy', () => {
  assert.match(leerSrc('src/components/ChatSol.astro'), /'\/precio-kwh-por-comuna\/': \{/);
  const sol = leerSrc('functions/api/sol-paginas.js');
  assert.match(sol, /'\/precio-kwh-por-comuna\/': \{/);
  assert.match(sol, /SIN cifra/);
  assert.match(leer('precio-kwh-por-comuna/index.html'), /id="sol-chat"/);
});

test('sin voseo en la página nueva', () => {
  const html = leer('precio-kwh-por-comuna/index.html');
  assert.doesNotMatch(html, /tenés|pasame|avisame|querés|tocá /);
});

test('competencia 24 dic: bidireccional kWh-pesos, aparato y referencia', () => {
  const html = leer('precio-kwh-por-comuna/index.html');
  assert.match(html, /data-pk-kwh-num/);
  assert.match(html, /data-pk-total-num/);
  assert.match(html, /la otra se calcula sola/);
  assert.match(html, /¿Cuánto cuesta un aparato\?/);
  assert.match(html, /data-pk-watts/);
  assert.match(html, /Referencia rápida en tu comuna/);
});
