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
| `--cta` / `--cta-text` | grafito / amarillo | Botones principales (modelo: «Calcular mi caída de tensión ↓») | 12,41:1 |
| `--link` | `#1D4ED8` | Hover de enlaces de texto y acentos de diagrama (ya no es color de acción) | 5,9:1 sobre blanco (AA) |
| `--accent-amber` | `#EA580C` | Barra de H2, borde superior de hero/calculadora (decorativo) | — |
| `--text` / `--text-muted` | `#0F172A` / `#334155` | Texto / texto secundario | 18,9:1 / 10,35:1 (AAA) |
| `--success` / `--danger` | `#15803D` / `#DC2626` | Veredicto cumple / no cumple | 5,02:1 / 4,83:1 con texto blanco |
| `--surface` / `--surface-2` / `--border` | `#F8FAFC` / `#F1F5F9` / `#E2E8F0` | Fondos claros y bordes | — |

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

## Lo que no cambia

Sin Tailwind, sin daisyUI instalado, sin dependencias nuevas.
Sin modo oscuro, sin glassmorphism, sin bento, sin 3D, sin autoplay.
