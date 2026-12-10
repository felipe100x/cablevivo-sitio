<?xml version="1.0" encoding="utf-8"?>
<!-- Hoja XSL del feed RSS de CABLE VIVO (5 dic 2026, bug del usuario: el
     feed se veía como un árbol XML sin formato). Muestra el feed como una
     página legible en el navegador; los lectores de feeds siguen leyendo
     el XML. Sin dependencias externas. -->
<xsl:stylesheet version="1.0" xmlns:xsl="http://www.w3.org/1999/XSL/Transform">
  <xsl:output method="html" encoding="utf-8" indent="yes"/>
  <xsl:template match="/">
    <html lang="es">
      <head>
        <meta charset="utf-8"/>
        <meta name="viewport" content="width=device-width, initial-scale=1"/>
        <title><xsl:value-of select="rss/channel/title"/> — Feed RSS</title>
        <style>
          body { font-family: system-ui, -apple-system, "Segoe UI", sans-serif; color: #0f172a; background: #fff; max-width: 68ch; margin: 0 auto; padding: 1rem; line-height: 1.6; }
          h1 { border-left: 4px solid #c8752d; padding-left: 0.75rem; }
          .aviso { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 8px; padding: 0.75rem 1rem; }
          .aviso code { background: #e2e8f0; padding: 0.1rem 0.3rem; border-radius: 4px; }
          ul { list-style: none; padding: 0; }
          li { border-top: 1px solid #e2e8f0; padding: 1rem 0; }
          a { color: #5c341e; }
          .fecha { color: #475569; font-size: 0.875rem; }
        </style>
      </head>
      <body>
        <h1><xsl:value-of select="rss/channel/title"/></h1>
        <p><xsl:value-of select="rss/channel/description"/></p>
        <p class="aviso">Este es el feed RSS del sitio. Para seguir las publicaciones, copia esta dirección en tu lector de feeds: <code><xsl:value-of select="rss/channel/link"/>rss.xml</code>. También puedes leer los artículos en <a href="/">cablevivo.cl</a>.</p>
        <h2>Artículos</h2>
        <ul>
          <xsl:for-each select="rss/channel/item">
            <li>
              <a href="{link}"><xsl:value-of select="title"/></a>
              <p class="fecha"><xsl:value-of select="pubDate"/></p>
              <p><xsl:value-of select="description"/></p>
            </li>
          </xsl:for-each>
        </ul>
      </body>
    </html>
  </xsl:template>
</xsl:stylesheet>
