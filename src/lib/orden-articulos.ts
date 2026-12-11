// Orden determinista de artículos (auditoría técnica, 10 dic 2026).
// `getCollection` no garantiza orden: devuelve el orden interno del
// sistema de archivos, que cambia entre copias y entre builds (en vivo
// el anterior/siguiente salió en un orden distinto al del build local
// del 10 dic, y en la copia de auditoría en un tercer orden).
// `orden` es el orden de publicación (1 = pieza 1, caída de tensión);
// desempata por pubDate y, sin `orden`, el artículo va al final.
// Se usa en [...slug].astro (anterior/siguiente), índices, mapa,
// feed, home y RSS: el mismo orden en todos lados.
export function ordenarArticulos(articulos) {
  return [...articulos].sort(
    (a, b) =>
      (a.data.orden ?? 999) - (b.data.orden ?? 999) ||
      a.data.pubDate.valueOf() - b.data.pubDate.valueOf(),
  );
}
