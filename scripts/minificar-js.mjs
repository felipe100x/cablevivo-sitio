// Minifica el JS de public/js ya copiado a dist/ (21 dic 2026).
// Astro copia public/ tal cual: las calculadoras (páginas con más
// impresiones) servían ~400 KB de JS sin minificar. Se minifica en el
// build, en el mismo nombre de archivo: el fuente en public/js queda
// legible y ninguna URL cambia. esbuild ya viene con astro/vite.
import { readdir, readFile, writeFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { transform } from 'esbuild';

const raiz = fileURLToPath(new URL('../dist/js/', import.meta.url));

async function* js(dir) {
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = join(dir, e.name);
    if (e.isDirectory()) yield* js(p);
    else if (e.name.endsWith('.js')) yield p;
  }
}

let antes = 0, despues = 0, n = 0;
for await (const p of js(raiz)) {
  const codigo = await readFile(p, 'utf8');
  const { code } = await transform(codigo, { minify: true, legalComments: 'none' });
  antes += (await stat(p)).size;
  await writeFile(p, code);
  despues += code.length;
  n++;
}
console.log(`JS minificado: ${n} archivos, ${antes} -> ${despues} bytes (${Math.round((1 - despues / antes) * 100)}% menos)`);
