// Páginas por servicio (29 dic 2026): una necesidad por página, sin
// promesas que Felipe no haya confirmado y sin invitar a abrir tableros.
const test = require('node:test'); const assert = require('node:assert/strict'); const fs = require('node:fs'); const path = require('node:path');
const D = path.join(__dirname, '..', 'dist'); const leer = (p) => fs.readFileSync(path.join(D, p), 'utf8');
const S = ['condominios', 'certificado-te1', 'cargador-auto-electrico', 'tableros-electricos', 'electricista-a-domicilio'];
const texto = (h) => h.slice(h.indexOf('<main'), h.indexOf('</main>')).replace(/<(script|style|svg)[\s\S]*?<\/\1>/g, '').replace(/<[^>]+>/g, ' ');
test('cada servicio tiene título propio, dirección canónica, imagen y está en el mapa', () => {
  const t = new Set(); const mapa = leer('sitemap-0.xml');
  for (const s of S) {
    const h = leer(`servicios-electricos/${s}/index.html`); const tit = h.match(/<title>(.*?)<\/title>/)[1];
    assert.ok(tit.length <= 62, tit); t.add(tit);
    assert.match(h, new RegExp(`rel="canonical" href="https://cablevivo.cl/servicios-electricos/${s}/"`));
    assert.equal((h.match(/<h1/g) || []).length, 1); assert.match(h, /"@type":"Service"/); assert.match(h, /"@type":"FAQPage"/);
    assert.ok(fs.existsSync(path.join(D, `og/og-servicio-${s}.png`))); assert.ok(mapa.includes(`/servicios-electricos/${s}/`));
    assert.match(h, /href="https:\/\/wa\.me\/56944069154\?text=/);
  }
  assert.equal(t.size, S.length);
});
test('sin teléfono para llamar, precios, plazos ni testimonios sin respaldo', () => {
  for (const s of S) {
    const h = leer(`servicios-electricos/${s}/index.html`); const x = texto(h);
    assert.doesNotMatch(h, /href="tel:/); assert.doesNotMatch(x, /\$\s?\d|24\/7|24 horas|mismo día|en menos de|testimonio|mutual|F30/i);
    assert.doesNotMatch(x, /instalador certificado|c[aá]maras/i);
  }
});
test('las guías ofrecen el servicio que corresponde y la página de servicios enlaza a todas', () => {
  assert.match(leer('guias/fallas/por-que-salta-el-automatico/index.html'), /href="\/servicios-electricos\/tableros-electricos\/">Ver servicio/);
  assert.match(leer('guias/instalaciones/empalme-electrico-chile/index.html'), /href="\/servicios-electricos\/certificado-te1\/">Ver servicio/);
  const p = leer('servicios-electricos/index.html'); for (const s of S) assert.ok(p.includes(`href="/servicios-electricos/${s}/"`), s);
});
