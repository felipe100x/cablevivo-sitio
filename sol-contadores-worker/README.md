# Worker «cablevivo-sol-contadores» — activación del DO (R4-VSES, 8 dic 2026)

## Qué es

Un Durable Object (`SolContadores`) que reserva los cupos del chatbot Sol de
uno en uno, con consistencia fuerte. Corrige R4-VSES: con KV, una ráfaga
paralela con la misma sesión admitía las 11 llamadas (tope 10/h); en serie
el tope sí se aplicaba (verificado 8 dic 2026: 10 admitidas, la 11.ª con 429).

## Costo

$0. SQLite en Workers Free (100.000 req/día, 13.000 GB-s/día), sin tarjeta;
al superar el límite las operaciones fallan, no se cobra (página de precios
de Durable Objects, verificada 8 dic 2026). El tráfico de Sol es de decenas
de reservas al día.

## Activación (la hace el agente de despliegue, NO en este lote)

1. Desplegar el Worker una vez (crea el namespace con la migración v1):
   `cd sitio/sol-contadores-worker && npx wrangler deploy`
2. En `sitio/wrangler.toml`, descomentar el bloque `[[durable_objects.bindings]]`
   de `SOL_CONTADORES` (apunta a este Worker por `script_name`).
3. Redesplegar el sitio y verificar en vivo: 11 llamadas paralelas con la
   misma sesión deben dar 10 con 200 y la 11.ª con 429; y 11 en serie igual.
4. Si el DO falla, el proxy hace fail-closed (mensaje de caída), nunca cae a
   KV. Para volver a KV, basta con quitar el binding del `wrangler.toml`
   del sitio y redesplegar.

## Mientras no se active

Los topes son APROXIMADOS bajo ráfaga paralela (KV de consistencia
eventual). El respaldo real es el RPM 15/min y el RPD 500/día de Gemini,
más el tope diario 450 del proxy. El tope diario 450 y el de Gemini
500/día quedan intactos en ambas vías.
