// RSS — @astrojs/rss. Solo artículos no borradores.
import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';
import { ordenarArticulos } from '../lib/orden-articulos';

export async function GET(context) {
  const articulos = ordenarArticulos(
    await getCollection('articulos', ({ data }) => data.draft === false),
  );
  return rss({
    title: 'CABLE VIVO',
    description: 'Electricidad y automatización en simple, con calculadoras y norma chilena.',
    site: context.site,
    // Bug 5 dic 2026 (usuario): el feed se veía como un árbol XML sin
    // formato («no lleva a nada»). La hoja XSL lo muestra como una página
    // legible en el navegador; los lectores de feeds siguen leyendo el XML.
    stylesheet: '/rss.xsl',
    items: articulos.map((a) => ({
      title: a.data.title,
      description: a.data.description,
      pubDate: a.data.pubDate,
      link: `/guias/${a.data.category}/${a.slug.split('/').pop()}/`,
    })),
  });
}
