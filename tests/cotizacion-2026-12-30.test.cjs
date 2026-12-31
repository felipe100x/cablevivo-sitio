// Página de cotización nueva (30 dic 2026): cuatro preguntas que arman
// un mensaje. Nada se envía ni se guarda desde la página.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const leer = (r) => fs.readFileSync(path.join(__dirname, '..', r), 'utf8');
const h = leer('dist/servicios-electricos/index.html');

test('CO1: cotizador en #cot, con sus ocho fichas, lugar, comuna, plazo y detalle', () => {
  assert.match(h, /<form class="cot slab" id="cot">/);
  for (const id of ['b-falla', 'b-corte', 'b-tablero', 'b-recableado', 'b-luces', 'b-cargador', 'b-te1', 'b-mantencion', 'l-condominio', 'l-empresa', 'l-casa', 'comuna', 'c-ahora', 'c-dias', 'c-plan', 'detalle', 'wa', 'ml', 'wac', 'wa2']) assert.equal(h.split(`id="${id}"`).length, 2, id);
});
test('CO2: el formulario no envía ni guarda datos, y privacidad lo dice completo', () => {
  const js = h.slice(h.lastIndexOf('</main>'));
  assert.doesNotMatch(js.replace(/<script (defer )?src[^>]*>/g, ''), /fetch\(|sendBeacon|localStorage|sessionStorage|document\.cookie/);
  assert.doesNotMatch(h, /<form[^>]+action=/);
  assert.match(leer('dist/privacidad/index.html').replace(/\s+/g, ' '), /tu comuna, para cuándo lo quieres y los detalles que agregues/);
});
test('CO3: sin fotos propias no se ve ningún hueco', () => {
  assert.doesNotMatch(h, /pronto<\/div>|border: 2px dashed|data-picture-slot/);
  if (!fs.existsSync(path.join(__dirname, '..', 'public/fotos'))) for (const g of ['trabajo', 'felipe']) assert.ok(h.includes(`data-fotos="${g}" hidden`), g);
});
test('CO4: con peligro a la vista manda a Bomberos, y ninguna foto pide abrir un tablero', () => {
  assert.match(h, /id="av" hidden><strong>Si hay humo, chispas u olor a quemado,<\/strong> aléjate y llama a Bomberos al 132/);
  assert.match(h, /El tablero por fuera, sin abrirlo/);
  assert.doesNotMatch(h, /24\/7|mismo día|en menos de/i);
});
test('CO5: cada zona del edificio se puede tocar', () => {
  for (const z of ['z-pas', 'z-tab', 'z-bom', 'z-car']) { assert.ok(h.includes(`data-z="${z}"`)); assert.ok(h.includes(`id="${z}"`)); }
});
test('CO6: al imprimir, solo las calculadoras ocultan el resto de la página', () => {
  assert.match(leer('src/styles/global.css'), /:where\(body:has\(#calc-impresion, #solar-impresion\)\) \* \{ display: none !important; \}/);
  assert.doesNotMatch(leer('src/styles/global.css'), /\n\s*body \* \{ display: none/);
  assert.match(leer('dist/servicios-electricos/condominios/index.html'), /data-imprimir hidden>Imprimir la lista para el comité/);
});
