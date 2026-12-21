// Minificación JS en build (21 dic 2026): el script existe, corre tras
// astro build y usa esbuild sin renombrar archivos.
const { test } = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const raiz = path.join(__dirname, '..');

test('build minifica dist/js tras astro build', () => {
  const pkg = JSON.parse(fs.readFileSync(path.join(raiz, 'package.json'), 'utf8'));
  assert.match(pkg.scripts.build, /astro build && node scripts\/minificar-js\.mjs/);
});

test('minificar-js usa esbuild sobre dist/js sin renombrar', () => {
  const s = fs.readFileSync(path.join(raiz, 'scripts/minificar-js.mjs'), 'utf8');
  assert.match(s, /from 'esbuild'/);
  assert.match(s, /dist\/js/);
  assert.match(s, /minify: true/);
});
