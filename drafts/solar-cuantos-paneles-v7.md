# SOLAR — VERSIÓN 7 (no publicar)

- **Estado:** PUBLICADO 6 dic 2026 como `src/content/articulos/energia-solar/cuantos-paneles-solares-necesito-para-una-casa.mdx` (v7 + corrección de tarifas 6 dic 2026, ver «Publicación» al final). Este archivo queda como registro; el §2 de aquí es idéntico al publicado. BORRADOR v7 original en el historial del repo. Aplica las correcciones del deep research (verificación cruzada, 5 dic 2026) que tocan esta página —HSP 5,73 en plano inclinado 28° al norte, mes de 30 días, peso monofacial 27–29 kg, tope Net Billing «por inmueble o instalación», roles AFCI (Res. 31.661/2025 origen, Res. 33.038/2025 extensión), «2–10 semanas» solo tramitación tras la instalación, $242,20 BT1 T6 y $110,46 neto— y las correcciones C6–C9 de la delta v4 (margen que no cubre ±10%, entrada de área/modelo en la especificación, kWp con 2 decimales, referencias v3 actualizadas), y las correcciones G2, G4, G6 y N1–N3 de la delta v6 (5 dic 2026). Todo lo demás es la v6. No publicado. APTO técnico final (2.º agente, verificación completa) en `apto-tecnico-final-v7-segundo-agente.md` (5 dic 2026). Falta la puerta de calidad del PLAN §6: aprobación de Felipe por nombre exacto.
- **Fecha de la v7:** 5 dic 2026.
- **Autor:** Felipe, ingeniero eléctrico (CABLE VIVO).
- **Fecha de publicación:** 6 dic 2026. Última revisión: 6 dic 2026 (corrección de tarifas + «Siguiente paso»).
- **Decisión D1 vigente:** pieza 1 = caída de tensión + calculadora. Esta página solar va segunda, solo con su calculadora ESPECIFICADA (H5 cerrado como especificación: ver `especificacion-calculadora-solar-v7.md`). No se publica antes que la pieza 1 ni por la vía de los hechos.
- **Aporte de Felipe: CERRADO / APROBADO 5 dic 2026 00:05.** No se reabre ni se cambia.
- **Decisión del usuario 5 dic 2026 07:16, en sus palabras: «olvida cides, y acepto los nombres». Nombres/títulos de ambas piezas ACEPTADOS.**
- **Verificación primaria del bloque normativo EJECUTADA el 5 dic 2026** (`verificacion-primaria-ley21118-rgr022024.md`): Ley 21.118 leída en bcn.cl y RGR N° 02/2024 en sec.cl; 11 de 12 afirmaciones verificadas sin objeción, 1 parcial (tope por inmueble). Salvedad: el PDF de la RGR N° 02/2024 abierto es la versión de consulta pública (may 2024), no el consolidado final; los numerales 5.13 y 12.4 quedan verificados con esa salvedad documentada.
- **Nota sobre la lista de 10:** la lista del PDF v1 diverge del PLAN (solo comparte 2 temas con sus 10 artículos) y sus afirmaciones de demanda («muy buscada por técnicos», «duda práctica frecuente») no tienen volúmenes medidos: son hipótesis, no datos. Esta v3 reescribió solo la página solar (nota histórica de la v3); la lista queda pendiente de alineación con el PLAN antes de publicar.

---

## 1. Ficha SEO

- **Título (H1 y title):** ¿Cuántos paneles solares necesito para una casa en Chile? (57 caracteres, medido; rango 50–60)
- **Slug:** `/guias/energia-solar/cuantos-paneles-solares-necesito-para-una-casa/` (estructura del PLAN, `/guias/energia-solar/...`; no cambiar la URL después de publicar: no tocar URLs ni H1 durante 90 días)
- **Meta descripción:** Cuántos paneles solares necesita tu casa en Chile: la cuenta con tu boleta, qué es una hora sol pico y cómo ajustar el número a tu comuna y a tu techo. (151 caracteres, medido; rango 150–160)
- **Palabra clave principal:** cuántos paneles solares necesito para una casa
- **Palabras clave secundarias:** horas sol pico Chile; panel 550 W kWh mes; dimensionar paneles solares boleta
- **Categoría / clúster:** energía solar (`/guias/energia-solar/`)
- **Calculadora asociada:** `/calculadoras/cuantos-paneles-solares/` — CONSTRUIDA y publicada (motor v7, tests S1–S10 en verde, 5–6 dic 2026). La página enlaza la calculadora construida (botón, «Siguiente paso», anterior/siguiente y relacionados) y enseña la cuenta a mano.
- **Imagen OG:** 1200×630, paleta CABLE VIVO (grafito #17181A, amarillo #FFD400, cobre #C8752D), texto a ≥90 px de los bordes. Archivo por verificar en build, no solo el tag.
- **Schema:** Article + BreadcrumbList. FAQPage solo si las preguntas de la FAQ son visibles en la página; sin esperar rich result: el rich result de FAQ se discontinuó en mayo de 2026.
- **Enlaces internos:** solo a URLs que existan. Al publicar (6 dic 2026): calculadora solar `/calculadoras/cuantos-paneles-solares/`, pieza 1 `/guias/fallas/caida-de-tension-cable-largo/` (relacionados) y home `/` (migas). Sin enlaces rotos.
- **Video:** sin video en la publicación inicial, como excepción registrada al PLAN §3. Cuando el Short exista, se incrusta con fachada (lite embed), sin autoplay, a mitad del artículo. No se inventa ID de YouTube. No se cambia la URL al agregar el video.

---

## 2. Artículo completo

# ¿Cuántos paneles solares necesito para una casa en Chile?

**Respuesta corta:** para una casa de 300 kWh al mes en Santiago, el dato oficial da 4 paneles de 550 W (5,73 horas sol pico, 75,6 kWh al mes por panel) y 5 con margen de seguridad. Para las comunas de la tabla, la misma casa necesita entre 3 y 8 paneles. Necesitas tres datos: tu consumo en kWh, la potencia del panel y las horas sol pico de tu comuna.

## Paso 1: mira tu consumo en la boleta

En la boleta busca el consumo en kWh de cada mes y promedia los últimos 12 meses. Ese promedio es el criterio principal: el sistema se dimensiona por energía anual, no por el mes pico. Dimensionar por el mes de mayor consumo sobredimensiona el sistema.

Mira el consumo en kWh, no el monto en pesos: el monto cambia con la tarifa. Si no tienes las 12 boletas, usa las que tengas y anota que el promedio es parcial. Si viene un consumo nuevo (aire, auto eléctrico, calefón), súmalo hoy, antes de dimensionar.

## Paso 2: calcula cuánto genera un panel

**kWh al mes de un panel (mes de 30 días) = potencia (kW) × horas sol pico × 30 × 0,80**

Una hora sol pico es una irradiación acumulada de 1 kWh/m², equivalente a una hora a 1.000 W/m²: no es una hora de reloj con sol pleno. El 0,80 es un supuesto de rendimiento global (suciedad, temperatura, cables e inversor), no una medición.

**El dato oficial para Santiago es 5,73 horas sol pico de promedio anual, en plano inclinado 28° al norte** (Explorador Solar, Ministerio de Energía / Universidad de Chile; vía calculador.cl, verificado el 10 sep 2026; SolarPro da 5,74, revisado el 23 sep 2026).

Ejemplo con un panel de 550 W (0,55 kW) en Santiago: 0,55 × 5,73 × 30 × 0,80 = 75,6 kWh al mes por panel. Sin el factor 0,80 daría 94,5 kWh: un 25% más; al revés, 75,6 es un 20% menos que 94,5.

**Con margen de seguridad:** el método de SolarPro usa el 92% del dato oficial: 5,73 × 0,92 = 5,2716 → 5,27 horas sol pico; 0,55 × 5,2716 × 30 × 0,80 = 69,6 kWh al mes por panel. (SolarPro publica 5,28 porque su dato es 5,74.) El margen atenúa la incertidumbre del dato solar (±10%) y la variación entre años, sin cubrir por sí solo el extremo inferior. Es una decisión de diseño declarada, no un dato medido de tu techo.

En Santiago, junio tiene 3,45 horas sol pico y enero 7,68; el mismo panel genera 45,5 kWh en junio y 101,4 kWh en enero.

## Paso 3: divide y redondea hacia arriba

300 kWh / 75,6 kWh = 3,97 → 4 paneles. Se redondea hacia arriba: agregar un panel después implica otra visita y otro trámite. Con margen (69,6 kWh por panel): 300 / 69,6 = 4,31 → 5 paneles. **Recomendación: 5 paneles.** Cuatro cubren el promedio anual sin margen; 5 dejan margen para el invierno y los años con menos sol.

## Cuántos paneles según tu comuna (300 kWh al mes, panel de 550 W)

| Comuna | HSP (promedio anual) | kWh/mes por panel | Paneles |
|---|---:|---:|---:|
| Calama | 7,91 | 104,4 | 3 |
| Arica | 6,52 | 86,1 | 4 |
| Antofagasta | 6,2 | 81,8 | 4 |
| Santiago | 5,73 | 75,6 | 4 (5 con margen) |
| Concepción | 4,0–4,4 | 52,8–58,1 | 6 |
| Puerto Montt | 3,2–3,8 | 42,2–50,2 | 6–8 |

Horas: Calama, Arica y Santiago, Explorador Solar vía calculador.cl (10 sep 2026); Antofagasta, Explorador Solar 2004–2016 vía solarvolt.cl; Concepción y Puerto Montt, rango referencial (ferreteriaukra.cl, nov 2026). Consulta tu comuna en el Explorador Solar. En las comunas de la tabla el rango es de 3 a 8 paneles.

## Tabla rápida según tu consumo (Santiago, panel de 550 W)

| Consumo | Sin margen (5,73 HSP) | Con margen (5,27 HSP) | Potencia (con margen) | Techo (con margen) |
|---|---:|---:|---:|---:|
| 200 kWh | 3 | 3 | 1,65 kWp | 8 m² |
| 300 kWh | 4 | 5 | 2,75 kWp | 13 m² |
| 400 kWh | 6 | 6 | 3,30 kWp | 16 m² |
| 500 kWh | 7 | 8 | 4,40 kWp | 21 m² |
| 600 kWh | 8 | 9 | 4,95 kWp | 24 m² |

Cada panel ocupa 2,58 m² (2.278 × 1.134 mm, ficha del panel de 550 W de referencia). El techo se redondea hacia arriba. Potencia y techo son los de la columna con margen: 4 paneles sin margen son 2,20 kWp y 11 m². La tabla vale solo para Santiago; en otra comuna, usa sus horas con la cuenta a mano (pasos 2 y 3).

## kWh no es kW

Cinco paneles de 550 W son 2,75 kWp: potencia, lo que el sistema puede entregar en un instante con sol pleno. El kWh al mes es energía: lo que entrega en un mes. Cubrir la energía mensual no garantiza respaldar picos sin red ni baterías: 2,75 kWp no entrega 2,75 kW a toda hora. Para bajar la boleta, eso no es un problema en una casa conectada a la red: la red aporta lo que el sistema no entrega en ese momento, dentro de la capacidad del empalme.

## Estacionalidad: el invierno no genera lo mismo

En invierno las horas bajan y el consumo puede subir: esta cuenta es un promedio mensual, no una promesa. Con 5 paneles en Santiago, junio genera 227,7 kWh y enero 506,9 kWh, frente a un consumo promedio de 300 kWh. Dimensionar por el promedio anual es una elección, no una garantía: en invierno compras energía y en verano inyectas el excedente a un precio menor. Los excedentes se descuentan de las boletas siguientes, reajustados por IPC (Ley 21.118). Si quieres cubrir también el invierno, usa las horas del mes con menos sol: tendrás más paneles.

## El techo: espacio, orientación y peso

Un techo al sur es la peor orientación: recibe menos sol directo que uno al norte. Cuánto menos depende de la inclinación y la latitud (Explorador Solar o PVGIS).

El peso y la estructura los define el instalador. Ficha técnica: 2,58 m² y 27–29 kg por panel monofacial con marco; doble vidrio, unos 32 kg (31–33 kg). 5 paneles necesitan 13 m² despejados, sin sombras. Si el techo es chico, se usan paneles de mayor potencia o se acepta cubrir una parte de la boleta: el monto baja en proporción a la energía que dejas de comprar, no a la generada, porque los cargos fijos se siguen pagando y la inyección vale menos.

## Baterías: para la boleta, no; para el respaldo, sí

Para bajar la boleta, no necesitas baterías: el sistema inyecta los excedentes a la red y Net Billing los descuenta. Las baterías sirven para respaldo ante cortes, y se dimensionan aparte.

## Lo que exige la norma en Chile

Instalar paneles es una instalación eléctrica que se declara, no solo ponerlos en el techo. En Chile rige el Net Billing (Ley 20.571 de 2012, modificada por la Ley 21.118 de 2018, art. 149 bis de la Ley General de Servicios Eléctricos): puedes inyectar tus excedentes a la red, con un tope de 300 kW por inmueble o instalación. Lo inyectado se valoriza al precio que la distribuidora traspasa a clientes regulados, más las menores pérdidas; el saldo se descuenta de las boletas siguientes, reajustado por IPC, y puede traspasarse a otro inmueble del mismo dueño y distribuidora si no se alcanza a descontar en el plazo del contrato, a voluntad del cliente. La capacidad permitida puede ser menor por criterios de seguridad de la red. En Santiago, con Enel BT1 tramo T6 (consumo promedio mayor que 240 kWh al mes), red aérea, sin cargo fijo, el kWh consumido estaba en $203,49 neto (energía $136,17 + compras de potencia $25,08 + distribución $25,02 + transporte $17,22) y el inyectado en $110,46 neto (pliego Enel de octubre de 2026): el inyectado vale cerca del 54% del consumido; verifica el pliego vigente al cotizar. Por eso generar 378 kWh al mes (5 × 75,6) no equivale a cubrir el monto de la boleta: importan el horario de consumo, la inyección, los cargos fijos y el diseño del sistema.

La instalación se declara con el formulario TE4 ante la SEC, firmado por un instalador SEC clase A o B (salvo sistemas con microinversores de hasta 60 V en corriente continua, que pueden declarar instaladores clase C o D con límites). Desde el 1 de enero de 2026, toda TE4 exige inversores con AFCI integrado certificado (IEC 63027 o UL 1699B), salvo proyecto especial con AFCI externo autorizado. La exigencia nace del RGR N° 02/2024 (§12.4; también 5.13) y de la Res. Ex. SEC N° 31.661/2025; la Res. Ex. N° 33.038/2025 (8 jul 2025) solo extendió la transición hasta el 31 dic 2025, cuando vencieron las autorizaciones sin AFCI. Aplica a nuevas declaraciones TE4, no es retroactiva. La SEC responde la TE4 en 10 días hábiles; la tramitación con la distribuidora y el medidor bidireccional, tras la instalación, toma de 2 a 10 semanas según la distribuidora (SolarPro, nov 2026).

Casa Solar hoy no tiene llamados abiertos (revisado nov 2026). El último llamado (2024–2025) fue en Antofagasta y O'Higgins; las inscripciones quedan registradas para un próximo llamado en casasolar.cl. En ese llamado, el cofinanciamiento fue del 40% hasta 1.000 UF de avalúo fiscal y del 20% entre 1.000 y 2.000 UF; cada llamado fija sus propios porcentajes. Pide 3 cotizaciones con los mismos supuestos y compara.

**APORTE APROBADO por Felipe, 5 dic 2026 00:05.** «Lo primero que miro en una boleta es el consumo en kWh, no el monto en pesos.»

## Errores que dejan el sistema corto

- **Dimensionar con el mes de menor consumo.** Un solo mes no representa el año: el criterio es el promedio de 12 meses.
- **No descontar pérdidas.** Sin el factor 0,80 la cuenta promete un 25% más de lo que el sistema entrega.
- **Olvidar los consumos futuros.** Si viene un aire, un auto eléctrico o un calefón eléctrico, se cuentan hoy.
- **No mirar la orientación del techo.** Un techo al sur es la peor orientación; cuánto menos genera se calcula para tu comuna.
- **Confundir kWh con kW.** 2,75 kWp no es 2,75 kWh: uno es potencia instantánea y el otro es energía en un mes.
- **Creer que generar 378 kWh al mes cubre el monto de la boleta.** La generación estimada no garantiza cubrir el monto: importan el horario, la inyección, los cargos fijos y el diseño.

## Video

Sin video en la publicación inicial (excepción al PLAN §3). Cuando el Short exista, se incrusta con fachada, sin autoplay.

## Preguntas frecuentes

**¿Y si mi techo es chico?**
Se usan paneles de mayor potencia o se acepta cubrir una parte de la boleta: el monto baja aproximadamente en proporción a la energía que dejas de comprar.

**¿Necesito baterías?**
Para bajar la boleta, no. Las baterías sirven para respaldo ante cortes, y se dimensionan aparte.

**¿La cuenta sirve para el sur de Chile?**
Sí, cambiando las horas sol pico: en Puerto Montt (3,2–3,8 horas) la casa de 300 kWh necesita 6–8 paneles, no 5.

**¿Tengo que cambiar el medidor?**
El medidor bidireccional lo instala la distribuidora en el trámite TE4. La SEC responde en 10 días hábiles y la tramitación tras la instalación toma de 2 a 10 semanas según la distribuidora.

## Siguiente paso

Haz la cuenta en la [calculadora de paneles solares](/calculadoras/cuantos-paneles-solares/).

## Disclaimer

Contenido educativo. No reemplaza el proyecto, la visita del instalador ni la norma. La instalación solar la hace un instalador autorizado SEC, con declaración TE4. En Chile, la referencia es el DS N° 8 y sus pliegos RIC y el Net Billing (Ley 20.571/21.118).

## Fuentes

- Explorador Solar (Ministerio de Energía / Universidad de Chile) — radiación por comuna, público y gratis. exploradorsolar.minenergia.cl
- calculador.cl — horas sol pico por comuna, verificadas contra el Explorador Solar el 10 sep 2026: Santiago 5,73 en plano inclinado 28° al norte (enero 7,68; junio 3,45); Calama 7,91; Arica 6,52. La fuente advierte ±10% de incertidumbre en el dato solar. El 5,73 no es un dato PVGIS: calculador.cl dice expresamente que no usa PVGIS.
- SolarPro — Santiago 5,74 horas sol pico (revisado 23 sep 2026); margen de seguridad: 92% del dato oficial (5,27 HSP sobre nuestro dato 5,73; SolarPro publica 5,28 HSP sobre su dato 5,74); precio de inyección Enel $110,46/kWh neto (pliego desde el 1 sep 2026); tramitación TE4 tras la instalación de 2 a 10 semanas según distribuidora (actualizado nov 2026). Corrección 6 dic 2026: la comparación correcta es neto/neto — tarifa BT1 T6 neta $203,49 (energía $136,17 + compras de potencia $25,08 + distribución $25,02 + transporte $17,22), inyección $110,46 neto, 54,3% —, no $242,20 con IVA contra $110,46 neto (45,6%). Fuente primaria: pliego Enel BT1 en enel.cl (oct 2026) + SolarPro (29 nov 2026).
- solarvolt.cl — Antofagasta 6,2 horas sol pico (Explorador Solar 2004–2016).
- ferreteriaukra.cl — rango referencial Concepción 4,0–4,4 y Puerto Montt 3,2–3,8 horas sol pico; cofinanciamiento Casa Solar del último llamado (40% hasta 1.000 UF, 20% entre 1.000 y 2.000 UF) (nov 2026).
- Solarity — Net Billing: Ley 20.571 (2012), Ley 21.118 (2018, publicada 17 nov 2018), art. 149 bis LGSE; tope 300 kW; valorización de la inyección; saldo a boletas siguientes reajustado por IPC; traspaso a otro inmueble del mismo dueño con la misma distribuidora.
- Lifegreen / ChileAtiende — TE4: respuesta de la SEC en 10 días hábiles; AFCI obligatorio desde el 1 ene 2026 (IEC 63027 o UL 1699B); tarifas Chilquinta de referencia (jul 2026, CNE).
- Ingcer — AFCI desde el 1 ene 2026: RGR N° 02/2024 numerales 5.13 y 12.4; Res. Ex. SEC N° 31.661/2025 (origen de la exigencia) y N° 33.038/2025 (8 jul 2025, extensión de la transición hasta el 31 dic 2025); autorizaciones sin AFCI vencidas el 31 dic 2025.
- enerlife.cl — Casa Solar sin llamados abiertos (revisado 17 nov 2026); último llamado 2024–2025 en Antofagasta y O'Higgins. https://enerlife.cl/conoce-el-programa-casa-solar/
- ruuf.cl — Casa Solar: sin convocatoria general activa confirmada al 23 nov 2026. https://ruuf.cl/blog/casa-solar
- terralink.cl — Casa Solar: inscripciones registradas para un próximo llamado (nov 2026). https://www.terralink.cl/aprende/subsidios-beneficios-energia-solar-chile-2026
- Panel 550 W, dimensiones y peso: Jinko Tiger Pro 550 W, 2.278 × 1.134 mm, 27 kg (solartex.co); monofacial típico 27–29 kg (Canadian Solar 27,6 kg; Anwo 28,5 kg; Jinko 28,9 kg; Risen 27,4 kg); doble vidrio ~32 kg (JA Solar 31,8 kg; Tata 33 ± 1 kg); BYD 27 kg (fichas técnicas).
- Skill `solar-chile` (30 nov 2026) — punto de partida; sus cifras se re-verificaron en esta v3 y tres cambiaron: 5 HSP (supuesto) → 5,73 HSP oficial de Santiago; proceso 45–75 días hábiles → 2–10 semanas según distribuidora; inyección $110,46 → $110,5 (pliego sep 2026).
- Ley 20.571 (2012), modificada por la Ley 21.118 (2018) — Net Billing, tope 300 kW por inmueble o instalación; D.S. N° 57 de 2019. Texto primario leído en bcn.cl el 5 dic 2026 (ver `verificacion-primaria-ley21118-rgr022024.md`).
- PLAN del sitio CABLE VIVO, `PLAN.md` §4 y §7 — estructura `/guias/energia-solar/...`, decisión D1.
- Estudio de construcción del sitio, `ESTUDIO-CONSTRUCCION-WEB.md` — BLUF, FAQ visible sin rich result, video con fachada.
- Revisión por delta, `revision-delta-v2-segundo-agente-gpt-gemini.md` (5 dic 2026) — correcciones aplicadas en esta v3.
- Especificación de la calculadora solar (H5): `especificacion-calculadora-solar-v7.md`.
- Verificación cruzada (deep research), `research_notes/cable-vivo-v4-verificacion-cruzada-20261205-0402/report.md` (5 dic 2026): correcciones 6–8 aplicadas en esta v6 (HSP, Net Billing, peso).
- Análisis de temas CABLE VIVO, 2 dic 2026 — demanda solar medida en video (top 1,6 M de vistas); las vistas de video no prueban la demanda de búsqueda en Google.

---

## 3. Resumen de la revisión v6

### Qué se corrigió en la v6 (respecto de la v4)

1. **HSP 5,73 con su plano (corrección 6 del deep research).** El dato es del Explorador Solar en plano inclinado 28° al norte, no GHI horizontal; no se atribuye a PVGIS (calculador.cl dice expresamente que no usa PVGIS). La fórmula declara el mes de 30 días.
2. **Margen (C6, delta v4).** «El margen cubre la incertidumbre (±10%)» queda reformulado: un margen del 8% no cubre el extremo inferior de ±10%; el margen atenúa la incertidumbre, no la elimina.
3. **Net Billing (corrección 7).** Tope «por inmueble o instalación», sin «(por empalme)»; la capacidad permitida puede ser menor por criterios de seguridad de la red. AFCI: la exigencia nace del RGR N° 02/2024 §12.4 y de la Res. Ex. SEC N° 31.661/2025; la Res. N° 33.038/2025 solo extendió la transición hasta el 31 dic 2025; excepción de proyecto especial con AFCI externo; no retroactiva. «2–10 semanas» es solo la tramitación tras la instalación, no el proceso completo. $242,20 = BT1 tramo T6, red aérea, Santiago, sin cargo fijo (energía $221,71 + transporte $20,49); $110,46 neto (antes $110,5).
4. **Peso (corrección 6).** Monofacial típico 27–29 kg; ~32 kg solo doble vidrio (31–33 kg). El rango 27–33 kg queda precisado.
5. **kWp con 2 decimales (C8, delta v4).** 2,20 kWp, 3,30 kWp y 4,40 kWp en el artículo y en la especificación (antes 2,2 / 3,3 / 4,4).
6. **Especificación solar v6 (C7 y C9, delta v4).** Entrada de área/modelo definida (ver `especificacion-calculadora-solar-v7.md`); test S10 nuevo (panel de 600 W sin área de ficha: techo estimado con el panel de referencia y advertencia). Referencias a la v3 actualizadas a v6.
7. **Conteos re-medidos con método declarado:** artículo 1983 palabras (dentro de 1.200–2.000), título 57, meta 151, sin voseo.

### Qué se corrigió en la v7 (respecto de la v6)

1. **Avalúo fiscal (G2, delta v6).** Casa Solar: «40% hasta 1.000 UF de avalúo fiscal y del 20% entre 1.000 y 2.000 UF».
2. **Desglose $242,20 (G6, delta v6).** §2 muestra el desglose (energía $221,71 + transporte $20,49 = $242,20); §3 mantiene 242,20 en la aritmética (110,46 / 242,20 = 45,6%).
3. **Plano en la especificación (G4, delta v6).** `especificacion-calculadora-solar-v7.md` §1 y §4 dicen «plano inclinado 28° al norte» junto a 5,73 HSP.
4. **Rótulos de versión (N1–N3, delta v6).** Línea 1 «VERSIÓN 7»; aritmética «Recalculada con python3 en esta v7»; nota de la lista de 10 marcada como histórica de la v3.
5. **Conteos re-medidos con método declarado:** artículo 1991 palabras (dentro de 1.200–2.000), título 57, meta 151, sin voseo.

### Qué se corrigió respecto de la v2

1. **Caso central con dato oficial, no supuesto (corrección 3 de la delta, ahora ejecutada).** La v2 usaba 5 horas sol pico como supuesto conservador sin fuente (66 kWh/panel, 5 paneles para 300 kWh). La v3 usa el dato oficial del Explorador Solar para Santiago: **5,73 HSP → 75,6 kWh/panel → 4 paneles sin margen; 5 paneles con margen (5,27 HSP: 92% exacto de 5,73; SolarPro publica 5,28 porque su dato oficial es 5,74)**. La recomendación sigue siendo 5 paneles, pero ahora con el dato oficial y el margen explícitos, no con un supuesto sin fuente. En v4 se corrigió la inconsistencia 92% / 5,28 de la v3 (N-S2): 5,73 × 0,92 = 5,2716, no 5,28; el margen es 5,27 HSP y 69,6 kWh/panel, no 69,7.
2. **Rango corregido (R-S1).** La v2 prometía «entre 4 y 6 paneles» según la comuna, pero su propio ejemplo a 3,5 HSP pedía 7, y el dato oficial de Santiago (75,6 kWh) quedaba fuera del rango 55–75 kWh. La v3 define el rango por comuna con horas con fuente: **3 a 8 paneles para 300 kWh en las comunas de la tabla** (tabla por comuna). El rango 55–75 kWh de la v2 queda eliminado. En v4 el rango queda acotado a las comunas mostradas: no demuestra el rango de todas las comunas de Chile.
3. **Definición de HSP (R-S2).** Una hora sol pico es una irradiación acumulada de 1 kWh/m², equivalente a una hora a 1.000 W/m²; no «una hora de sol con una irradiancia de 1.000 W/m²». El 0,80 es un supuesto de rendimiento global, no «las pérdidas reales» medidas.
4. **Afirmaciones económicas (R-S3).** «El mes pico se cubre con la red» queda eliminado como garantía: dimensionar por promedio anual es una elección con consecuencia (en invierno se compra al precio de consumo; en verano se inyecta al precio de inyección, menor). «Baja el monto en proporción» queda acotado: en proporción a la energía que se deja de comprar, no a la generada. El precio de inyección se da con pliego y fecha (Enel BT1, $110,5 vs $242, pliego sep 2026, ~46%; en v6: $110,46 neto). El plazo «45–75 días hábiles» queda reemplazado por lo verificado: SEC 10 días hábiles + tramitación tras la instalación de 2–10 semanas según distribuidora (en v6; la v3 decía «proceso completo»).
5. **N-S1.** El error «Dimensionar con el mes más bajo» queda precisado: «Dimensionar con el mes de menor consumo».
6. **R-V6.** TODOS los anexos actualizados: V6 CERRADO / APROBADO 5 dic 00:05. El resumen de la v2 que lo presentaba como propuesta pendiente queda corregido.
7. **H5 — Calculadora solar (BLOQUEANTE por D1). CERRADO como especificación.** La especificación completa existe en `especificacion-calculadora-solar-v7.md` (entradas, salidas, fórmulas, casos de borde, supuestos, disclaimer, casos de test S1–S10 con valores esperados). En v6 la especificación se corrigió: entrada de área/modelo definida (C7), kWp con 2 decimales (C8), referencias a la v3 actualizadas a v6 (C9), tope Net Billing «por inmueble o instalación» sin «(por empalme)», S10 nuevo. En v4 la especificación se corrigió: margen 5,27 HSP / 69,6 kWh (N-S2), S6 unificado a error sin resultado (N-S4), kWp con 2 decimales, techo por potencia con el área de la ficha de cada modelo, S8 = 575 paneles / 316,25 kWp y S9 = 208,8 kWh con margen. La página no promete una calculadora construida; la construcción es una tarea posterior. El checklist de la v2 que decía «si la página la va a tener» queda corregido: D1 la exige y la especificación existe.
8. **Techo y peso con fuente.** 2,58 m² por panel (2.278 × 1.134 mm, ficha técnica; la v2 decía 2,6 sin fuente). Peso: monofacial típico 27–29 kg; doble vidrio ~32 kg (31–33 kg), con fuentes (v6: el rango 27–33 kg de la v4 queda precisado). La estructura la define el instalador, como antes.
9. **Bloque normativo re-verificado con fuente y fecha.** Net Billing (Ley 20.571/21.118, art. 149 bis, tope 300 kW por inmueble o instalación, valorización de la inyección, saldo reajustado por IPC, traspaso a otro inmueble); TE4 + AFCI desde el 1 ene 2026 (RGR N° 02/2024 §12.4; Res. Ex. SEC N° 31.661/2025 como origen y N° 33.038/2025 como extensión de la transición; excepción de proyecto especial); Casa Solar sin llamados abiertos (revisado nov 2026, tres fuentes) con el cofinanciamiento del último llamado (40%/20%) y la advertencia de que cada llamado fija sus porcentajes. En v4, el contraste con el texto primario quedó EJECUTADO (`verificacion-primaria-ley21118-rgr022024.md`, 5 dic 2026): 11 de 12 afirmaciones sin objeción, 1 parcial; precisiones aplicadas: tope «por inmueble o instalación», traspaso condicionado al plazo del contrato y a voluntad del cliente, excepción de microinversores ≤60 V CC (clases C/D), cita de la Res. 31.661/2025 junto a la 33.038/2025. Salvedad: el PDF de la RGR 02/2024 abierto es la versión de consulta pública (may 2024), no el consolidado final. En v6, el deep research precisa los roles de las resoluciones, el alcance de «2–10 semanas» y las calificaciones de las tarifas ($242,20 BT1 T6, red aérea, Santiago, sin cargo fijo; $110,46 neto).
10. **Tabla central rehecha con el dato oficial.** Sin margen (5,73 HSP) y con margen (5,27 HSP), con potencia y techo recomendados, rotulados como «con margen» (N-S3). La tabla de la v2 (5 HSP) queda reemplazada. En v6, kWp con 2 decimales (2,20 / 3,30 / 4,40 kWp).
11. **Conteos re-medidos con método declarado.** Las cifras 1.972/1.974 de la v2 no se reproducían con `wc -w`; las de esta v7 sí (ver abajo). En v7 el total con fuentes es 2.586 (la v4 decía 2.504; las Fuentes crecieron con las precisiones de la v6) y el método fija el locale (`LC_ALL=C.UTF-8 wc -w`).

### Verificación de la aritmética (recalculado con python3 en esta v7)

- 0,55 × 5,73 × 30 × 0,80 = **75,636 kWh/panel/mes** ✓
- 300 / 75,636 = 3,966 → **4 paneles** (sin margen) ✓
- Margen exacto: 5,73 × 0,92 = **5,2716 → 5,27 HSP**; 0,55 × 5,2716 × 30 × 0,80 = **69,585 kWh/panel/mes**; 300 / 69,585 = 4,311 → **5 paneles** (con margen) ✓ (la v3 usaba 5,28 HSP y 69,7 kWh: 5,28 es el 92% de 5,74, no de 5,73; corregido en esta v4, N-S2)
- Sin el factor 0,80 a 5,73 HSP: 94,545 kWh; 94,545 / 75,636 = 1,25 → **25% más**; 75,636 es **20% menos** que 94,545 ✓
- Santiago junio 3,45 HSP: **45,5 kWh/panel**; enero 7,68 HSP: **101,4 kWh/panel** ✓
- Con 5 paneles: junio 227,7 kWh; enero 506,9 kWh ✓
- Comunas (300 kWh): Calama 7,91 → 104,4 kWh → 3; Arica 6,52 → 86,1 → 4; Antofagasta 6,2 → 81,8 → 4; Santiago 5,73 → 75,6 → 4 (5 con margen); Concepción 4,0 → 52,8 → 6 y 4,4 → 58,1 → 6; Puerto Montt 3,2 → 42,2 → 8 y 3,8 → 50,2 → 6 ✓
- Tabla central Santiago: sin margen 3/4/6/7/8 paneles (200–600 kWh); con margen 3/5/6/8/9; potencias (con margen) 1,65/2,75/3,30/4,40/4,95 kWp; techos (con margen) 8/13/16/21/24 m² (paneles × 2,58 m², redondeado hacia arriba) ✓
- Panel 550 W: 2,278 × 1,134 m = **2,5833 m²** → 2,58 m² ✓
- 5 paneles × 75,636 = **378,18 kWh/mes** ✓
- Desglose del consumo Enel (neto, pliego oct 2026, verificado 6 dic 2026): 136,17 + 25,08 + 25,02 + 17,22 = **203,49** ✓ (energía + compras de potencia + distribución T6 + transporte; §2 muestra el desglose). La v7 decía 221,71 + 20,49 = 242,20: ese era el total CON IVA (203,53 × 1,19) con la energía mal rotulada (221,71 con IVA = energía + potencia + distribución). Corregido al publicar, ver «Publicación».
- Inyección/consumo Enel (neto/neto): 110,46 / 203,49 = **54,3%** ✓ (la v7 decía 45,6% porque comparaba neto contra con IVA)
- Título: 57 caracteres; meta: 151 caracteres (medidos)
- Artículo: **1.991 palabras** (método: `LC_ALL=C.UTF-8 wc -w` sobre §2, del H1 al final del Disclaimer, sin la sección Fuentes; con locale POSIX da 1.976). Con fuentes: 2.586. Dentro de la guía 1.200–2.000. (La v6 medía 1.983 / 2.578; la v7 suma 8 palabras en §2 por G2 y G6.)
- Sin voseo (verificado por palabra completa).

### Qué se EJECUTÓ (con evidencia, no declarado)

| Ítem | Evidencia |
|---|---|
| HSP Santiago 5,73 (oficial) | Explorador Solar (Ministerio de Energía / U. de Chile), vía calculador.cl, verificado contra la fuente el 10 sep 2026; SolarPro 5,74, revisado 23 sep 2026. |
| HSP por comuna | calculador.cl (Calama 7,91; Arica 6,52; Santiago 5,73; enero 7,68; junio 3,45); solarvolt.cl (Antofagasta 6,2, Explorador Solar 2004–2016); ferreteriaukra.cl (Concepción 4,0–4,4; Puerto Montt 3,2–3,8, rango referencial, nov 2026). |
| Margen: HSP × 0,92 = 5,27 HSP sobre el dato oficial 5,73 (69,6 kWh/panel) | SolarPro, método publicado (revisado 23 sep 2026): SolarPro publica 5,28 HSP porque su dato oficial es 5,74 (5,74 × 0,92 = 5,2808). La v3 mezclaba ambas bases; corregido en esta v4 (N-S2). |
| Net Billing | Solarity: Ley 20.571 (2012), Ley 21.118 (2018, publicada 17 nov 2018), art. 149 bis LGSE, tope 300 kW, valorización, saldo IPC, traspaso. |
| Precio de inyección Enel $110,46/kWh neto; tarifa BT1 T6 neta $203,49/kWh | Pliego Enel BT1 (Santiago, red aérea BT_AA, tramo T6, sin cargo fijo) leído en enel.cl, vigente desde el 1 oct 2026 (energía $136,169; compras de potencia $25,078; distribución T6 $25,022; transporte $17,218; inyección BT $110,4588, exenta de IVA); SolarPro (29 nov 2026): $110,46, 54,3% neto/neto, pliego sep 2026 $203,53; OCC Ingeniería (pliego nov 2026): energía $136,17, transporte $17,22; pliego dic 2026 existe (El Mostrador, 2 dic 2026, mismos decretos 8T/5T) y su titular $238/kWh con IVA no cambia (ahorrahogar.cl, revisado 6 dic 2026). Verificación completa en `publicar-articulo-solar-2026-12-06.md`. |
| TE4 / AFCI | Lifegreen / ChileAtiende (SEC 10 días hábiles); Ingcer (RGR N° 02/2024 numerales 5.13 y 12.4; Res. Ex. SEC N° 33.038/2025; autorizaciones sin AFCI vencidas 31 dic 2025). |
| Tramitación tras la instalación 2–10 semanas | SolarPro (actualizado nov 2026). Es solo la tramitación tras la instalación, no el proceso completo. Reemplaza el «45–75 días hábiles» de la skill, sin fuente independiente. |
| Casa Solar sin llamados | enerlife.cl (revisado 17 nov 2026); ruuf.cl (23 nov 2026); terralink.cl (nov 2026). Cofinanciamiento último llamado: ferreteriaukra.cl (nov 2026, citando casasolar.cl). |
| Panel 550 W: 2,58 m²; monofacial 27–29 kg, doble vidrio ~32 kg | Fichas técnicas: Jinko Tiger Pro (2.278 × 1.134 mm, 27 kg); Canadian Solar 27,6 kg; Anwo 28,5 kg; Jinko 28,9 kg; Risen 27,4 kg; JA Solar doble vidrio 31,8 kg; Tata 33 ± 1 kg; BYD 27 kg. |
| Aritmética de la página | Recalculada con python3 en esta v7 (ver arriba). |
| Especificación calculadora solar (H5) | `especificacion-calculadora-solar-v7.md` (completa: entradas, salidas, fórmulas, bordes, supuestos, disclaimer, tests S1–S10). |

### Qué quedó bloqueado

- **V6 — Aporte de Felipe: CERRADO / APROBADO 5 dic 2026 00:05.** La línea está en §2 tal como se aprobó. No se reabre. (La v6 no la toca.)
- **H5 — Calculadora solar: especificación CERRADA; construcción pendiente.** La especificación existe y es completa. La construcción (código + tests ejecutados, como la Calculadora 1) es una tarea posterior y no bloquea el contenido de esta página, que no promete una calculadora construida.
- **Texto primario de la Ley 21.118 y de la RGR N° 02/2024. CONTRASTADO en primaria el 5 dic 2026** (`verificacion-primaria-ley21118-rgr022024.md`): Ley 21.118 leída en bcn.cl (publicada 17 nov 2018; art. 149 bis/149 ter) y RGR N° 02/2024 en sec.cl (numerales 5.13 y 12.4; Res. Ex. SEC N° 33.038/2025, 8 jul 2025). 11 de 12 afirmaciones verificadas sin objeción, 1 parcial (tope por inmueble); las 4 precisiones están aplicadas en esta v4. Salvedad: el PDF de la RGR 02/2024 abierto es la versión de consulta pública (may 2024), no el consolidado final (Res. Ex. N° 29.787/2024, mod. 33.038/2025); los numerales 5.13 y 12.4 quedan verificados con esa salvedad.
- **HSP de Concepción y Puerto Montt.** Son rangos referenciales (ferreteriaukra.cl, nov 2026), no dato oficial por comuna. El artículo lo dice y manda al Explorador Solar. Quién lo puede cerrar: la consulta directa al Explorador Solar por comuna (pública y gratis).
- **Tarifas Enel ($242,20 / $110,46).** Citadas con pliego y fecha (sep 2026). Las tarifas cambian con cada pliego: verificar el vigente al publicar. Quién: quien cotice (pliego Enel vigente).
- **Lista de 10.** Sigue pendiente de alineación con el PLAN; la v3 la marca en el encabezado pero no la corrige (como pedía la revisión v1: no se corrige aquí, se alinea antes de publicar).

### Qué falta para APTO

1. Verificador técnico (2.º agente) APTO sobre esta v7.
2. Aprobación de Felipe por nombre exacto.
3. Checklist antes de publicar (PLAN §6): verificar title/meta en build, OG 1200×630, schema Article + BreadcrumbList, sitemap, robots.txt, canonical, slug sin cambios futuros, HSP por comuna en el Explorador Solar si se afina la tabla, pliego Enel vigente, y construcción de la calculadora solar según su especificación (H5) antes de enlazarla como construida.
4. La pieza 1 (caída de tensión) se publica primera (D1); esta página va segunda.

### Medición al cerrar la v7

- Artículo (§2, sin fuentes): **1.991 palabras**. Con fuentes: 2.586. Título: 57 caracteres. Meta: 151 caracteres (rango 150–160). Sin voseo.
- Estado: **APTO técnico final dado por el 2.º agente (5 dic 2026, `apto-tecnico-final-v7-segundo-agente.md`)**; NO PUBLICABLE todavía sin la aprobación de Felipe por nombre. Todo lo de la revisión final de la v3 está ejecutado o corregido, salvo la construcción de la calculadora solar (tarea posterior, con su especificación ya cerrada y corregida en v6).

---

## Publicación (6 dic 2026)

- **Publicado:** 6 dic 2026 en `/guias/energia-solar/cuantos-paneles-solares-necesito-para-una-casa/` (frontmatter: title 57, description 151, pubDate 2026-12-06, category `energia-solar`, calculator `/calculadoras/cuantos-paneles-solares/`, draft false, humanApproved true). Autorización del usuario en sus palabras: «publica articulo solar».
- **Cambios al §2 respecto de la v7 (únicos):**
  1. **Tarifas (corrección real, verificada con fuente primaria):** $242,20 (energía $221,71 + transporte $20,49) y «cerca del 46%» → $203,49 neto (energía $136,17 + compras de potencia $25,08 + distribución $25,02 + transporte $17,22) y «cerca del 54%». La v7 mezclaba neto con IVA: $242,20 es el total CON IVA (203,53 × 1,19) y «energía $221,71» era energía + potencia + distribución con IVA. Verificación: pliego Enel BT1 leído en enel.cl (oct 2026) + SolarPro 29 nov 2026 + OCC Ingeniería (pliego nov 2026) + pliego dic 2026 (El Mostrador 2 dic 2026; titular $238/kWh con IVA sin cambio, ahorrahogar.cl 6 dic 2026). Detalle en `publicar-articulo-solar-2026-12-06.md`. **Corrección GPT 6 dic 2026 (hallazgo de la revisión delta, NO APTO → corregido):** la frase publicada atribuía los valores al pliego de diciembre («pliego Enel desde el 1 dic 2026») sin haberlos leído directamente en ese pliego; se atribuyen al pliego de octubre de 2026, que es el leído en enel.cl. El «verifica el pliego vigente al cotizar» se mantiene.
  2. **«Siguiente paso» (nuevo, +11 palabras):** «Haz la cuenta en la [calculadora de paneles solares](/calculadoras/cuantos-paneles-solares/).» La calculadora ya está construida; el artículo la enlaza como construida (la ficha v7 decía que aún no existía).
  3. **Recortes (−12 palabras, sin cambio de sentido):** «Para 300 kWh, » (el encabezado ya dice 300 kWh); «antes de decidir»; «(unos 27 kg)» (redundante con 27–29 kg); «unos» en «unos 13 m²»; «en Chile, » en «Un techo al sur, en Chile» (todo el artículo es Chile).
- **Conteos al publicar:** §2 (sin fuentes) **1.998 palabras** (método: `LC_ALL=C.UTF-8 wc -w`, del H1 al final del Disclaimer), dentro de la guía 1.200–2.000 (a 2 palabras del techo). Título 57, meta 151, sin voseo.
- **Plantilla:** `src/pages/guias/[...slug].astro` se generalizó por categoría (migas, FAQ por frontmatter con fallback a la pieza 1, ideas clave, anterior/siguiente y relacionados); `Toc.astro` acepta `items` (la pieza 1 no pasa props y no cambia); `config.ts` añade `faq` opcional; `/guias/energia-solar/` lista los artículos publicados como `/guias/fallas/`.
- **Verificación:** tests completos + build 0 errores + revisión GPT + Gemini + verificación independiente (ver `publicar-articulo-solar-2026-12-06.md`).
