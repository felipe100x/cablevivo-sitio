const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const leer = (p) => fs.readFileSync(path.join(__dirname, '..', 'dist', p), 'utf8');

test('opus: índice buscador externo, home sin índice inline', () => {
  const indice = JSON.parse(leer('indice-busqueda.json'));
  assert.ok(indice.length >= 25, indice.length);
  assert.ok(indice.some((e) => e.url === '/diagnostico/'));
  assert.doesNotMatch(leer('index.html'), /data-buscador-indice/);
  assert.match(leer('index.html'), /indice-busqueda\.json/);
});

test('opus: Ohm y AWG en hub calculadoras con fórmula', () => {
  const hub = leer('calculadoras/index.html');
  assert.match(hub, /Ley de Ohm y conversor AWG/);
  assert.match(hub, /data-ohm/);
  assert.match(hub, /data-awg/);
  // 14 AWG = 2,08 mm2 por fórmula d=0,127*92^((36-14)/39)
  const d = 0.127 * Math.pow(92, (36 - 14) / 39);
  assert.ok(Math.abs((Math.PI * d * d) / 4 - 2.08) < 0.01);
});

test('opus: metas cortas en 4 páginas', () => {
  for (const p of ['diagnostico/index.html','lector-boleta/index.html','precio-kwh-por-comuna/index.html','plantilla-presupuesto-electrico/index.html']) {
    const m = leer(p).match(/name="description" content="([^"]*)"/);
    assert.ok(m && m[1].length <= 160, `${p} ${m && m[1].length}`);
  }
});

test('opus critica: buscador offline y Ohm/AWG encontrable', () => {
  const sw = fs.readFileSync(path.join(__dirname, '..', 'public/sw.js'), 'utf8');
  assert.match(sw, /indice-busqueda\.json/);
  assert.match(sw, /cv-pwa-v\d+-\d{4}-\d{2}-\d{2}/); // v4 desde diaglink 26 dic
  const indice = JSON.parse(leer('indice-busqueda.json'));
  assert.ok(indice.some((e) => /awg/.test(e.claves)), 'awg en claves');
  const hub = leer('calculadoras/index.html');
  assert.match(hub, /primera sección normalizada que lo cubre/);
  assert.match(hub, /no cuadran/);
});
