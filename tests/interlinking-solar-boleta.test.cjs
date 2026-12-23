// Mejora descubrimiento 23 dic 2026: guías solares y calculadora solar
// enlazan lector de boleta y precio kWh por comuna (SC 22 dic: paneles
// 8 imp y calculadora solar 6 imp, 0 clics; las herramientas nuevas no
// recibían enlaces desde las páginas solares con impresiones).
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const leer = (p) => fs.readFileSync(path.join(__dirname, '..', 'dist', p), 'utf8');

test('guía paneles enlaza lector y precio por comuna', () => {
  const html = leer('guias/energia-solar/cuantos-paneles-solares-necesito-para-una-casa/index.html');
  assert.match(html, /href="\/lector-boleta\/"/);
  assert.match(html, /href="\/precio-kwh-por-comuna\/"/);
});

test('calculadora solar enlaza lector y precio por comuna', () => {
  const html = leer('calculadoras/cuantos-paneles-solares/index.html');
  assert.match(html, /href="\/lector-boleta\/"/);
  assert.match(html, /href="\/precio-kwh-por-comuna\/"/);
});
