// Correcciones pedidas por Felipe el 29 dic 2026: empresa a la vista,
// «autorizado», tarifa por tramo de Enel, privacidad y fotos reales.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const raiz = path.join(__dirname, '..');
const leer = (r) => fs.readFileSync(path.join(raiz, r), 'utf8');
const paginas = (d) => fs.readdirSync(path.join(raiz, d), { withFileTypes: true }).flatMap((e) => e.isDirectory() ? paginas(`${d}/${e.name}`) : e.name.endsWith('.html') ? [`${d}/${e.name}`] : []);

test('X1: la empresa está en el pie de todas las páginas y bajo el logo de Servicios', () => {
  for (const p of paginas('dist')) assert.match(leer(p), /Cable Vivo es el sitio educativo de Globalservices SpA/, p);
  const s = leer('dist/servicios-electricos/index.html');
  assert.ok(s.indexOf('Servicios eléctricos de Globalservices SpA') < s.indexOf('<main'));
});
test('X2: ninguna página dice «instalador certificado»', () => {
  for (const p of paginas('dist')) assert.doesNotMatch(leer(p).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' '), /instalador(es)? certificad/i, p);
});
test('X3: tarifa Enel por tramo, con los valores del pliego de diciembre de 2026', async () => {
  const { TRAMOS, tramoEnel } = await import('../src/lib/tarifa-enel.js');
  assert.deepEqual(TRAMOS.map((t) => t.conIva), [237.27, 238.48, 239.7, 240.91, 242.12, 243.33]);
  assert.deepEqual([120, 200, 201, 240, 241, 300].map((k) => tramoEnel(k).id), ['T1', 'T1', 'T2', 'T5', 'T6', 'T6']);
  assert.equal(Math.round(120 * tramoEnel(120).conIva), 28472);
  assert.equal(Math.round((237.27 + 0.911) * 100) / 100, 238.18); // los $238 de la portada
  const g = leer('dist/guias/energia-solar/precio-kwh-chile-leer-boleta-luz/index.html');
  assert.match(g, /120 kWh \(tramo T1, \$237,27\):<\/strong> \$28\.472/); assert.doesNotMatch(g, /\$29\.200/);
});
test('X4: privacidad cubre las solicitudes por WhatsApp y correo', () => {
  const p = leer('dist/privacidad/index.html');
  for (const x of [/Cuando pides una cotización/, /Globalservices SpA/, /Zoho Mail/, /Meta/]) assert.match(p, x);
});
test('X5: la medición va a la ruta propia (la externa respondía 404 y ensuciaba la consola)', () => {
  for (const p of ['dist/index.html', 'dist/sobre/index.html', 'dist/servicios-electricos/index.html']) assert.match(leer(p), /window\.__cfBeacon\s*=\s*\{\s*send:\s*\{\s*to:\s*'\/cdn-cgi\/rum'/, p);
});
test('X6: hay espacio para la foto de Felipe y para tres trabajos', () => {
  const s = leer('dist/servicios-electricos/index.html');
  for (const n of ['felipe', 'trabajo-1', 'trabajo-2', 'trabajo-3']) assert.ok(s.includes(`data-foto="${n}"`) || s.includes(`/fotos/${n}.`), n);
});
test('X7: vista previa al compartir — las cuatro etiquetas y una imagen PNG que existe, en cada página del sitemap', () => {
  const urls = [...leer('dist/sitemap-0.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  assert.ok(urls.length >= 35);
  for (const u of urls) {
    const h = leer('dist' + new URL(u).pathname + 'index.html');
    const og = Object.fromEntries([...h.matchAll(/<meta property="(og:\w+)" content="([^"]*)"/g)].map((m) => [m[1], m[2]]));
    for (const k of ['og:title', 'og:description', 'og:image', 'og:url']) assert.ok(og[k], `${u} sin ${k}`);
    assert.equal(og['og:url'], u);
    assert.match(og['og:image'], /^https:\/\/cablevivo\.cl\/.+\.(png|jpg)$/, u);
    assert.ok(fs.existsSync(path.join(raiz, 'dist', new URL(og['og:image']).pathname)), og['og:image']);
  }
});
