// RSS — @astrojs/rss. Solo artículos no borradores.
import rss from '@astrojs/rss';
import { getCollection } from 'astro:content';

export async function GET(context) {
  const articulos = await getCollection('articulos', ({ data }) => data.draft === false);
  return rss({
    title: 'CABLE VIVO',
    description: 'Electricidad y automatización en simple, con calculadoras y norma chilena.',
    site: context.site,
    items: articulos.map((a) => ({
      title: a.data.title,
      description: a.data.description,
      pubDate: a.data.pubDate,
      link: `/guias/${a.data.category}/${a.slug.split('/').pop()}/`,
    })),
  });
}
