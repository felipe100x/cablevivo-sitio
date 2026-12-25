// Tanda 3 de 4, 22 dic 2026: lector de boleta por foto (OCR en el
// navegador, foto nunca sale del teléfono) + manual + texto pegado.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const leer = (p) => fs.readFileSync(path.join(__dirname, '..', 'dist', p), 'utf8');
const leerSrc = (p) => fs.readFileSync(path.join(__dirname, '..', p), 'utf8');

test('página publicada con privacidad visible y referencia verificada', () => {
  const html = leer('lector-boleta/index.html');
  assert.match(html, /Lector de boleta de luz por foto/);
  assert.match(html, /Tu foto no sale de tu teléfono/);
  assert.match(html, /no se sube a ningún servidor/);
  assert.match(html, /data-lector-boleta/);
  assert.match(html, /\$243,33/); // Enel BT1 Santiago dic 2026 con IVA
  assert.match(html, /\$738/); // cargo fijo Enel
  assert.match(html, /\$110,46/); // inyección Santiago exenta
  assert.match(html, /og-lector-boleta\.webp/);
  assert.match(html, /accept="image\/\*"/);
});

test('OCR diferido: nada pesado al abrir, descarga solo con aviso de peso', () => {
  const html = leer('lector-boleta/index.html');
  // La URL del CDN va en el JS de la página pero solo se carga al tocar
  // el botón; no hay <script src=cdn> en el HTML inicial.
  assert.doesNotMatch(html, /<script[^>]+src="https:\/\/cdn\.jsdelivr/);
  assert.match(html, /6,2 MB/);
  const js = fs.readdirSync(path.join(__dirname, '..', 'dist', '_astro'))
    .filter((f) => f.endsWith('.js'))
    .map((f) => leer(path.join('_astro', f))).join('\n');
  assert.match(js, /TextDetector/);
  assert.match(js, /tesseract\.js@5\.1\.1/);
  assert.match(js, /4\.0\.0_best_int/);
});

test('extracción por patrones: kWh y total, sin inventar', async () => {
  const { extraerBoleta, explicarBoleta } = await import('../src/lib/lector-boleta.js');
  const sintetica = [
    'BOLETA DE EJEMPLO - SIN DATOS REALES',
    'Consumo del periodo: 300 kWh',
    'Cargo fijo $ 738',
    'Total a pagar $ 74.010',
  ].join('\n');
  assert.deepEqual(extraerBoleta(sintetica), { kwh: 300, total: 74010 });
  assert.deepEqual(extraerBoleta('texto sin numeros utiles'), { kwh: null, total: null });
  assert.equal(extraerBoleta('consumo 185 kwh total $45.678').kwh, 185);
  const r = explicarBoleta(300, 74010);
  assert.equal(Math.round(r.variableEnel), 72999); // 300 x 243,33
  assert.equal(Math.round(r.esperadoEnel), 73737); // + 738
  assert.equal(r.paneles, 5); // 300 / 69,6 -> 5
  assert.equal(explicarBoleta(0, 1000), null);
});

test('enlazado desde home, guía boleta, precio comuna, mapa y buscador', () => {
  assert.match(leer('index.html'), /href="\/lector-boleta\/"/);
  assert.match(leer('guias/energia-solar/precio-kwh-chile-leer-boleta-luz/index.html'), /href="\/lector-boleta\/"/);
  assert.match(leer('precio-kwh-por-comuna/index.html'), /href="\/lector-boleta\/"/);
  assert.match(leer('mapa-del-sitio/index.html'), /href="\/lector-boleta\/"/);
  assert.match(leer('indice-busqueda.json'), /lector boleta foto subir escanear/);
});

test('Sol conoce la página: ChatSol y allowlist del proxy', () => {
  assert.match(leerSrc('src/components/ChatSol.astro'), /'\/lector-boleta\/': \{/);
  const sol = leerSrc('functions/api/sol-paginas.js');
  assert.match(sol, /'\/lector-boleta\/': \{/);
  assert.match(sol, /nunca sale del teléfono/);
  assert.match(leer('lector-boleta/index.html'), /id="sol-chat"/);
});

test('sin voseo en la página nueva', () => {
  const html = leer('lector-boleta/index.html');
  assert.doesNotMatch(html, /tenés|pasame|avisame|querés|tocá /);
});
