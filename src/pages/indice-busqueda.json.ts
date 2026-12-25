import { getCollection } from 'astro:content';
import { ordenarArticulos } from '../lib/orden-articulos';
import { construirIndice } from '../lib/indice-busqueda';

export async function GET() {
  const articulos = ordenarArticulos(await getCollection('articulos', ({ data }) => data.draft === false));
  return new Response(JSON.stringify(construirIndice(articulos)), {
    headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
  });
}
