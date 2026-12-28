// contactor-zumba.test.cjs — Tests de la página «por qué zumba un contactor»
// (3.ª guía, CABLE VIVO). Se corre con: node --test tests/contactor-zumba.test.cjs
// Requiere haber corrido antes `npm run build` (lee dist/).
// Cubre (publicación 9 dic 2026, cadena 3-0): frontmatter dentro de los
// límites del esquema (title ≤ 60, description ≤ 155), draft false +
// humanApproved true, texto visible del §2 sin cambios (md5, mismo método
// que D1/D1b), FAQ del frontmatter idéntica a la del cuerpo (la corrección
// del 9 dic 2026: 3 respuestas diferían en redacción), página renderizada
// (schema FAQPage, 10 min, sin etiqueta de ruta, sin sección Video, sin
// calculadora) y presencia en índice de Fallas, home, RSS y sitemap.
// Sin test verde, el cambio no se da por listo.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const RAIZ = path.join(__dirname, '..');
const DIST = path.join(RAIZ, 'dist');
const MDX = 'src/content/articulos/fallas/por-que-zumba-un-contactor.mdx';
const PAG = 'guias/fallas/por-que-zumba-un-contactor/index.html';
const leer = (rel) => fs.readFileSync(path.join(DIST, rel), 'utf8');
const leerSrc = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');

// md5 del texto visible del §2 del contactor, medido 9 dic 2026 antes de
// publicar (extracción D1: sin frontmatter, sin imports, sin componentes
// incrustados, sin tags HTML). Si cambia una palabra, este test cae.
// Conteo canónico 1.991 palabras (scripts/conteo-palabras.mjs), ≤ 2.000.
// CAMBIO 11 dic 2026 (auditoría completa, B1): «multímetro» enlaza a
// /herramientas-que-recomiendo/; la extracción incluye el destino del
// enlace, por eso cambia el md5 sin cambiar el conteo. Nuevo md5 medido
// con el mismo método.
const MD5_CONTACTOR = 'add57e7ca41fbe9afbdb047826d4e36d';
const textoVisibleContactor = () => {
  let src = leerSrc(MDX);
  let body = src.replace(/^---.*?---\n/s, '');
  body = body.replace(/^import .*\n/gm, '');
  body = body.replace(/<(CalculadoraCaidaTension|Toc|DiagramaCircuito|ChannelCard)[^>]*\/>/g, '');
  return body.replace(/<[^>]+>/g, '').replace(/\n{3,}/g, '\n\n').trim();
};
const frontmatter = () => leerSrc(MDX).match(/^---\n([\s\S]*?)\n---\n/)[1];
const campo = (fm, nombre) => {
  const m = fm.match(new RegExp('^' + nombre + ': (.*)$', 'm'));
  return m ? m[1].trim() : null;
};

test('C1: frontmatter dentro de los límites del esquema y aprobado', () => {
  const fm = frontmatter();
  const titulo = campo(fm, 'title').replace(/^"|"$/g, '');
  const desc = campo(fm, 'description').replace(/^"|"$/g, '');
  assert.ok(titulo.length <= 60, 'title ' + titulo.length + ' > 60');
  assert.ok(desc.length <= 155, 'description ' + desc.length + ' > 155');
  assert.equal(campo(fm, 'draft'), 'false');
  assert.equal(campo(fm, 'humanApproved'), 'true');
  assert.equal(campo(fm, 'category'), '"fallas"');
  assert.match(fm, /^pubDate: 2026-12-07$/m);
});

test('C2: el §2 del contactor no cambió ni una palabra (md5)', () => {
  const md5 = crypto.createHash('md5').update(textoVisibleContactor(), 'utf8').digest('hex');
  assert.equal(md5, MD5_CONTACTOR);
});

test('C3: FAQ del frontmatter idéntica a la del cuerpo (5 respuestas)', () => {
  const fm = frontmatter();
  const fmFaq = [...fm.matchAll(/^  - q: "(.*)"\n    a: "(.*)"$/gm)].map((m) => [m[1], m[2]]);
  assert.equal(fmFaq.length, 5, 'frontmatter trae ' + fmFaq.length + ' preguntas');
  const cuerpo = leerSrc(MDX).split('## Preguntas frecuentes')[1].split('## Siguiente paso')[0];
  for (const [q, a] of fmFaq) {
    const m = cuerpo.match(new RegExp('### ' + q.replace(/[?¿]/g, '\\$&') + '\\n\\n([\\s\\S]*?)(?=\\n### |\\s*$)'));
    assert.ok(m, 'falta en el cuerpo: ' + q);
    assert.equal(m[1].trim(), a, 'respuesta distinta en: ' + q);
  }
});

test('C4: página renderizada — schema FAQPage, 10 min, sin ruta ni Video ni calculadora', () => {
  const html = leer(PAG);
  assert.match(html, /"@type":"FAQPage"/);
  assert.equal((html.match(/"@type":"Question"/g) || []).length, 5);
  assert.match(html, /10 min de lectura/);
  assert.doesNotMatch(html, /ruta-etiqueta/);
  assert.doesNotMatch(html, /<h2[^>]*>Video<\/h2>/);
  assert.doesNotMatch(html, /id="calculadora"/);
  assert.match(html, /85–110 % de Uc/);
  assert.match(html, /href="\/guias\/fallas\/caida-de-tension-cable-largo\/"/);
  assert.match(html, /Verificado: 7 dic 2026/);
  // Ideas clave y normas del contactor, no las de la caída (plantilla por artículo).
  assert.match(html, /El flujo pasa por cero 100 veces por segundo \(50 Hz\); la espira de sombra mantiene el núcleo cerrado/);
  assert.match(html, /Zumbido fuerte: tensión de mando baja en A1-A2, suciedad entre las caras del núcleo o espira de sombra rota\./);
  assert.match(html, /bajo el 85 %, eso sugiere que el problema está antes del contactor/);
  assert.match(html, /Normas citadas: IEC 60947-4-1 §8\.2\.1\.2; Schneider Electric FAQ FA93442 y FA174800\./);
  assert.doesNotMatch(html, /La caída crece con la corriente/);
  assert.doesNotMatch(html, /RIC N° 03 y N° 10/);
});

test('C5: el contactor aparece en Fallas, home, RSS y sitemap', () => {
  assert.match(leer('guias/fallas/index.html'), /por-que-zumba-un-contactor/);
  assert.match(leer('guias/fallas/index.html'), /nueve artículos publicados/);
  assert.match(leer('index.html'), /por-que-zumba-un-contactor/);
  // CAMBIO 10 dic 2026 (diseño F1): el hero dice ocho guías, no cinco:
  // el sitio tiene 8 artículos (5 piezas nuevas del 10 dic). Medido: 8 .mdx.
  assert.match(leer('index.html'), /diecisiete guías con la cuenta/);
  assert.match(leer('rss.xml'), /por-que-zumba-un-contactor/);
  assert.match(leer('sitemap-0.xml'), /por-que-zumba-un-contactor/);
  assert.match(leer('guias/index.html'), /9 artículos publicados · 10 min de lectura/);
});
