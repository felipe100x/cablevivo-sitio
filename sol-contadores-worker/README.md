# Worker «cablevivo-sol-contadores» — activación del DO (R4-VSES, 8 dic 2026)

## Qué es

Un Durable Object (`SolContadores`) que reserva los cupos del chatbot Sol de
uno en uno, con consistencia fuerte. Corrige R4-VSES: con KV, el tope de
10/sesión/hora no se aplicó ni en ráfaga paralela ni en serie (revisión
literal del 2.º agente, 8 dic 2026: 11/11 con 200 en serie, dos corridas).

## Costo

$0. SQLite en Workers Free (100.000 req/día, 13.000 GB-s/día), sin tarjeta;
al superar el límite las operaciones fallan, no se cobra (página de precios
de Durable Objects, verificada 8 dic 2026). El tráfico de Sol es de decenas
de reservas al día.

## Estado: ACTIVADO 9 dic 2026 (decisión del equipo)

Decisión del equipo (ver `decisiones-equipo-sol-2026-12-09.md`): se activa el
DO. Motivo: la revisión literal del segundo agente del 8 dic 2026 demostró
que el tope de sesión tampoco se aplica en serie con KV (11/11 con 200, dos
corridas), no solo en ráfaga paralela como aceptó la cadena 3-0 del lote.
Dejarlo como «aproximado» habría significado documentar como aproximado un
límite que en la práctica no se aplica nunca en uso normal.

Activación hecha 10 dic 2026 ~02:40 UTC por API de Cloudflare (equivalente a
`wrangler deploy`; wrangler no tiene auth en la VM): Worker
`cablevivo-sol-contadores`, deployment `6dddeda32acb49a79a12237fccc6eb6e`,
namespace `bbb83186927f48b586f443f7b2af9f2a`
(`cablevivo-sol-contadores_SolContadores`, clase `SolContadores`, SQLite),
código subido byte-idéntico al local. Redespliegue 10 dic 2026 02:52 UTC
(deployment `9e1e0b6f-6ef1-4247-b27d-f96089e60594`, versión
`3d95ab04-3c18-44bd-942b-95a80754d595`, sin `migrations`): correcciones de
la ronda 2 de GPT — TTL diario hasta la medianoche PT (no 86400 s fijos;
un día PT de 25 h reiniciaría el contador en la última hora) y ventana por
minuto anclada en la marca más reciente con expiración monótona (una
petición desordenada no borra marcas de su ventana).
Redespliegue 10 dic 2026 03:01 UTC (deployment
`8fa95c66-f16a-43a7-902a-7da38fdf772a`, versión
`c56a637f-0e64-4a89-8d27-ec22eb7a9295`, sin `migrations`): corrección de la
ronda 5 de GPT — el DO mide todas las ventanas con su propio reloj de
procesamiento, no con el `ahoraMs` del cuerpo: las marcas quedan en orden
de procesamiento y la ventana por minuto es exacta, sin depender de
ninguna cota de reordenamiento. Redespliegue 10 dic 2026 03:04 UTC
(deployment `bbbf1452-8335-4140-b99e-9d72bcc0c0f7`, versión
`d412a968-7223-421d-a028-b5295acf237b`, sin `migrations`): solo un comentario
de precisión (sesión/IP por hora UTC de calendario). Código vigente
byte-idéntico al local (sha256
`32a35da3907b97c5b23eb933fcbe35ecf734a7d305e62fa476f0a6ee932e9194`).
El mismo cálculo de medianoche PT se corrigió también en
`functions/api/sol.js` (`segundosHastaMedianochePT` suponía que ahora+24 h
ya era el día siguiente; en un día de 25 h devolvía la medianoche del
comienzo del día). Binding
`SOL_CONTADORES` descomentado en `sitio/wrangler.toml`; sitio redesplegado
por snapshot 10 dic 2026 03:26 UTC (deployment Pages `dc9da3c4`, commit
`0a03a770`), pero la verificación en vivo NO PASÓ (11/11 con 200 en serie
y en paralelo, y TODAS las respuestas fueron el mensaje de caída, sin
`capa=modelo`): el DO fallaba en cada reserva, ver «Fallo del constructor»
abajo. **Corrección 10 dic 2026 ~03:43 UTC: redespliegue del Worker
(deployment `c97e1fe1761a4fdf807fa5e340759a91`, sin `migrations`), código
vigente byte-idéntico al local (sha256
`281a731ae3ae1f19e81d1b610fa526e9432a102da5f7dd3a06dadb8d4584a0ec`).
Verificación en vivo tras la corrección: PASA (serie 10×200 + 429 y
paralelo 10×200 + 429, con respuestas reales `capa=modelo`, 03:46–03:48Z).**

## Fallo del constructor (10 dic 2026, diagnóstico con sonda)

El código desplegado hasta las 03:43Z declaraba
`constructor(state, now = Date.now)`. El runtime construye el DO con
`(state, env)`: el 2.º argumento es el env del Worker (objeto), así que
`this.now` quedaba siendo ese objeto y `this.now()` lanzaba
`TypeError: this.now is not a function` ANTES de contar nada. El proxy
hacía fail-closed en TODAS las peticiones (mensaje de caída, 0 llamadas a
Gemini, ningún contador avanzaba): por eso nunca hubo un 429. El binding
SÍ llegaba al `env` (la hipótesis «tieneDO falso» quedó refutada). Las
pruebas locales no lo cazaron porque construían con
`new SolContadores(state, () => reloj)` (2.º argumento función). Regla:
**el 2.º argumento del constructor de un DO es siempre el env, nunca un
reloj**; el reloj se inyecta solo si es función
(`this.now = typeof env === 'function' ? env : Date.now`) y la prueba §F
de `probar-worker-real.mjs` construye con forma de producción
(`(state, env-objeto)`) para que no se repita.

Nota de operación: la migración `v1` (`new_sqlite_classes`) solo se aplica
una vez; un redespliegue posterior del Worker debe subir el código SIN el
campo `migrations`, o la API devuelve 10074 («Cannot apply new-sqlite-class
migration to class already depended on by existing Durable Objects»).

## Activación (la hace el agente de despliegue, NO en este lote)

1. Desplegar el Worker una vez (crea el namespace con la migración v1):
   `cd sitio/sol-contadores-worker && npx wrangler deploy` — hecho por API
   el 10 dic 2026, ver arriba.
2. En `sitio/wrangler.toml`, descomentar el bloque `[[durable_objects.bindings]]`
   de `SOL_CONTADORES` (apunta a este Worker por `script_name`) — hecho 9 dic.
3. Redesplegar el sitio y verificar en vivo: 11 llamadas paralelas con la
   misma sesión deben dar 10 con 200 y la 11.ª con 429; y 11 en serie igual.
   — HECHO 10 dic 2026: tras corregir el constructor del DO, verificación
   en vivo PASA (serie y paralelo 10×200 + 429, respuestas `capa=modelo`).
4. Si el DO falla, el proxy hace fail-closed (mensaje de caída), nunca cae a
   KV. Para volver a KV, basta con quitar el binding del `wrangler.toml`
   del sitio y redesplegar.

## Si se vuelve a KV (reversión)

Si se comenta el binding en `sitio/wrangler.toml` y se redespliega, los
topes vuelven a ser APROXIMADOS: con KV de consistencia eventual el tope
de sesión no se aplicó ni en serie ni en ráfaga paralela en las corridas
medidas (revisión literal del 2.º agente, 8 dic 2026: 11/11 con 200 en
serie, dos corridas). El respaldo real es el RPM 15/min y el RPD 500/día
de Gemini, más el tope diario 450 del proxy. El tope diario 450 existe en
ambas vías (mismo valor y mensaje); con DO se aplica estricto, con KV es
aproximado entre isolates.
