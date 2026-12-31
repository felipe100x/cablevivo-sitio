// Índices «En esta página» (30 dic 2026): 10 enlaces de 4 guías no
// llevaban a ninguna parte porque iban sin tildes y los títulos sí las llevan.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const dist = path.join(__dirname, '..', 'dist');
test('AI1: cada enlace del índice de una guía lleva a un título que existe', () => {
  let revisados = 0;
  for (const cat of ['fallas', 'energia-solar', 'instalaciones']) for (const g of fs.readdirSync(path.join(dist, 'guias', cat), { withFileTypes: true })) {
    if (!g.isDirectory()) continue;
    const h = fs.readFileSync(path.join(dist, 'guias', cat, g.name, 'index.html'), 'utf8');
    const toc = h.match(/<details class="toc"[\s\S]*?<\/details>/);
    for (const m of (toc ? toc[0] : '').matchAll(/href="#([^"]+)"/g)) { revisados++; assert.ok(h.includes(`id="${m[1]}"`), `${g.name}: #${m[1]}`); }
  }
  assert.ok(revisados > 60, String(revisados));
});
