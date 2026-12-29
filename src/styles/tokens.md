# Marca CABLE VIVO: colores, letra y formas

Vigente desde el 29 dic 2026 (rediseño completo pedido por Felipe). Se aplica en
`src/styles/marca.css`, que va después de `global.css` y manda sobre él.

| Uso | Valor |
|---|---|
| Azul marino: cabecera, pie, títulos y texto | `#0B1F3A` |
| Crema: fondo de lectura y texto sobre azul | `#F5F1E8` |
| Dorado: acción principal y lo encendido | `#D4A017` |
| Texto de apoyo sobre crema | `#33445E` |
| `--link` | `#6B4F00` |
| `--focus` | `#D4A017` |

Reglas:

- Un solo botón dorado por zona. Encima del dorado, el texto va en azul marino.
- El dorado nunca es texto sobre crema: no se lee bien.
- Manrope para todo, pesos 400 a 800. Sin cursivas.
- Superficies planas: sin degradados ni sombras. Radios de 4 y 8 px.
- Los colores con significado no se cambian: fase (azul, negro, rojo), neutro
  (blanco), tierra (verde), cumple (verde) y no cumple (rojo).
- Los dibujos salen de `src/components/Dibujo.astro`: trazo marino y un solo
  punto dorado, el que marca el problema.

---

# Historial (hasta el 28 dic 2026, reemplazado por lo de arriba)

# Tokens de diseño — CABLE VIVO (frente 1, 8 dic 2026)

Fuente de verdad de los valores de marca. Método Primer (tokens como
fuente de verdad), sin instalar nada: CSS puro en `src/styles/global.css`
(`:root`). Si un componente nuevo necesita un valor, lo toma de aquí;
no inventa otro.

## Color

| Token | Valor | Rol | Contraste |
|---|---|---|---|
| `--marca-grafito` | `#17181A` | Fondos oscuros (cabecera, footer, CTA, resultado) | — |
| `--marca-amarillo` | `#FFD400` | Acento y texto sobre grafito | 12,41:1 sobre grafito |
| `--marca-cobre` | `#C8752D` | **Decorativo solamente** (punto del logo) | 3,48:1 sobre blanco — **NO pasa AA para texto** |
| `--marca-cobre-texto` / `--link-text` | `#8A4D12` | Enlaces de texto en cobre | 6,66:1 sobre blanco (AA) |
| `--cta` / `--cta-text` | grafito / amarillo | Botones principales (modelo: «Copiar resultado») | 12,41:1 |
| `--link` | `#5C341E` | Hover de enlaces de texto (oscurece el cobre; 10,69:1) y acento de controles (`input[type=range]`) | 10,69:1 sobre blanco (AA) |
| `--focus` | `#C8752D` | Anillo de foco visible | 3,48:1 sobre blanco y 5,11:1 sobre grafito (pasa 3:1 en ambos fondos) |
| `--acento-cobre` | `#C8752D` | Barra de H2, borde superior de hero/calculadora, borde de popover, hilos y voluta de diagramas (decorativo, nunca texto) | 3,48:1 sobre blanco (no texto) |
| `--text` / `--text-muted` | `#17181A` / `#3d3a36` | Texto / texto secundario | 17,77:1 / 11,31:1 (AAA) |
| `--success` / `--danger` | `#15803D` / `#DC2626` | Veredicto cumple / no cumple | 5,02:1 / 4,83:1 con texto blanco |
| `--surface` / `--surface-2` / `--border` | `#FAF8F3` / `#F4F1EA` / `#E7E2D9` | Fondos claros y bordes | — |

Regla del cobre (P2-1): el cobre `#C8752D` es decorativo, nunca texto.
El cobre que se lee es el oscuro `#8A4D12`.

## Tipografía fluida (Utopia)

Base 16 px → 18 px, ratio 1,2 → 1,25, viewport 320 → 1280 px.
Sin breakpoints por tamaño.

| Token | Uso |
|---|---|
| `--step--2` a `--step-5` | Escala completa (ver `:root` en `global.css`) |
| `--step-0` | Cuerpo (`html { font-size: var(--step-0) }`) |
| `--step-4` | H1 (paso mayor) |
| `--step-2` | H2 (un paso menor que el H1) |
| `--step-1` | H3 |

## Mono

`--fuente-mono`: `ui-monospace, SFMono-Regular, Menlo, Consolas,
'Liberation Mono', monospace` (pila de sistema, para `code`/`pre`,
fórmulas y resultados). **No se agregó ningún woff2 nuevo**: los
binarios no se pueden subir por snapshot. Una mono autoalojada
(JetBrains Mono o IBM Plex Mono) queda pendiente de subida por el
Chrome del usuario. Nota: `@fontsource-variable/jetbrains-mono` ya
está en `package.json` pero no se importa en `src/`; importarla
metería woff2 en `dist/` que el snapshot no subiría, así que no se usa.

## Espaciado (Utopia)

`--space-1` (0,25 rem) a `--space-8` (3 rem). Para márgenes y rellenos
de componentes nuevos.

## Paleta final (decisión de diseño del equipo, 9 dic 2026)

Grafito `#17181A` + amarillo `#FFD400` + cobre `#C8752D` (guía de marca
v2: taller, sin azul). **El azul `#1D4ED8`/`#1E40AF`/`#60A5FA`/`#06B6D4`
y el naranja `#EA580C` quedan eliminados del sitio**: el hover de
enlaces es cobre oscuro profundo `#5C341E`, el foco es cobre `#C8752D`,
los hilos y la voluta de los diagramas son cobre, los paneles solares
son grafito con celdas amarillas, las ventanas son gris claro y la
barra de H2 / bordes superiores son cobre. Los marrones cálidos de los
diagramas (`#92400E`, `#B45309`, `#D97706`, `#7C4527`, `#5C341E`) se
conservan: son familia del cobre, no otro matiz. Verde `#15803D` y rojo
`#DC2626` solo para veredictos; verde `#65A30D` solo para el hilo de
tierra (color eléctrico estándar, no de marca). La paleta cubre también
los SVG estáticos de `public/img/` (`diagrama-caida.svg` y
`casa-solar.svg`, que son los que se ven en la home y en
`/calculadoras/`) y la hoja XSL del RSS (`public/rss.xsl`, borde cobre
y enlaces cobre oscuro): el inventario inicial solo cubrió `src/` y
dejó azul vivo en el hero — lo detectó el voto GPT v1 (NO PASA, 9 dic
2026) y se corrigió el mismo día con los tests D9-7 y D9-8, que fijan
que ningún hex azul/naranja quede en ningún archivo servido.

## Lo que no cambia

Sin Tailwind, sin daisyUI instalado, sin dependencias nuevas.
Sin modo oscuro, sin glassmorphism, sin bento, sin 3D, sin autoplay.
Sin scrollytelling: el veto del estudio del 5 dic 2026 se re-evaluó el
9 dic 2026 con evidencia (LCP 32–288 ms y CLS ≤0,0142 en la línea base;
sin Search Console ni analítica; tráfico 1.008 vistas 5–7 dic, casi
todo lanzamiento/bots; sin 1.000 visitas reales no hay test A/B; la
home con orden de landing pasó 3-0 el 8 dic; la Pieza 1 ya tiene
diagrama de apertura + contadores) y **se mantiene**: el bento
confunde la jerarquía lineal y con 2 calculadoras + 2 artículos
privilegiaría una pieza sin datos; el scrollytelling duplica el
sistema de contadores y el estudio de YouTube descarta el
scroll-jacking y el movimiento decorativo. Revisit: cuando haya Search
Console conectado + 1.000 visitas reales, se puede probar el bento en
la home con test A/B de un elemento.

- 29 dic 2026 (tarde): modo fácil en las tres calculadoras (`CalcFacil.astro`,
  `public/js/calc-facil.js`, `facil.css`): tres preguntas con dibujos y una
  respuesta sin jerga; el cálculo completo queda plegado (`#calculo-completo`).
  Regla de fichas: lo que se marca lleva cuadro (varias) o círculo (una);
  lo que lleva a otra página, flecha dorada. En celular, barra inferior en
  vez de botones flotantes; Sol se abre desde el menú.
- 29 dic 2026, logo nuevo elegido por Felipe: la C es un cable pelado (funda
  dorada, capa interior, hilos azul, blanco y rojo con punta de cobre).
  Reemplaza la V. Tres versiones según tamaño: `public/logo.svg` (28 a 64 px,
  sin fondo, para superficies azul marino), `public/favicon.svg` (pestaña, un
  solo hilo) y la completa con hebras en `public/icons/` y perfiles.
