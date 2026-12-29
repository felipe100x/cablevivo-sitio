// Logo nuevo (29 dic 2026): la C de cable reemplaza a la V en todo el sitio.
const test = require('node:test'); const assert = require('node:assert/strict'); const fs = require('node:fs'); const path = require('node:path');
const D = path.join(__dirname, '..', 'dist');
test('no queda la V antigua y el logo existe en cabecera y pestaña', () => {
  const recorre = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => e.isDirectory() ? recorre(path.join(d, e.name)) : [path.join(d, e.name)]);
  for (const f of recorre(D).filter((x) => /\.(html|svg|js|css)$/.test(x))) assert.doesNotMatch(fs.readFileSync(f, 'utf8'), /20,28 50,74 80,28|M20 28l30 46/, f);
  for (const a of ['logo.svg', 'favicon.svg']) assert.match(fs.readFileSync(path.join(D, a), 'utf8'), /<title>CABLE VIVO<\/title>/);
  assert.match(fs.readFileSync(path.join(D, 'index.html'), 'utf8'), /class="brand"[^>]*><img src="\/logo\.svg"/);
});
