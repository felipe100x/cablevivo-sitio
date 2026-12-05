# Especificación completa de la Calculadora 2 — ¿Cuántos paneles solares necesito? (H5, v7)

- **Estado:** ESPECIFICACIÓN CERRADA (v7, 5 dic 2026). Cambios v7 (delta v6): plano inclinado 28° al norte añadido en §1 (presets) y §4 (texto precargado) (G4); referencias a la v6 actualizadas a v7. Cambios v6 (deep research + delta v4): entrada de área/modelo definida (C7; S10 nuevo); kWp con 2 decimales en todos los ejemplos (C8: 2,20 / 3,30 / 4,40 kWp); referencias a la v3 actualizadas a v6 (C9); tope Net Billing «por inmueble o instalación», sin «(por empalme)». Cambios v4 (revisión final v3): margen exacto 92% de 5,73 = 5,27 HSP / 69,6 kWh (N-S2; S2, S7, S8, S9 re-derivados); S6 unificado a error sin resultado (N-S4); kWp con 2 decimales (antes 1 decimal, contradictorio con S2/S4/S7); techo con el área de la ficha de cada modelo (antes 2,58 m² fijo para cualquier potencia); S9 como máximo teórico; tope Net Billing «por inmueble o instalación». La calculadora NO está construida: esta especificación existe para construirla después, como exige la decisión D1 (la página solar va segunda, solo con su calculadora especificada). La página solar no promete una calculadora construida.
- **Slug de la página propia:** `/calculadoras/cuantos-paneles-solares/`
- **Qué calcula:** cuántos paneles solares necesita una casa según su consumo mensual, la potencia del panel y las horas sol pico de su comuna, con y sin margen de seguridad.
- **Tecnología:** JavaScript vanilla, sin framework, sin librerías externas. La calculadora es una página propia con método, supuestos y ejemplo en texto rastreable, no un widget pelado. Si JavaScript falla, la página explica qué ocurrió y muestra el ejemplo trabajado en texto.
- **Disclaimer visible en la página:** cálculo orientativo para aprender y estimar. No reemplaza el proyecto, la visita del instalador ni la norma. No es dimensionamiento de la instalación, del inversor, de la estructura ni de las protecciones. La instalación solar la hace un instalador autorizado SEC, con declaración TE4.
- **Convención de redondeo (igual que la Calculadora 1, R-B6):** todos los cálculos se hacen con valores SIN redondear; el redondeo es SOLO al mostrar (1 decimal en kWh; 2 decimales en kWp; el techo en m² enteros, redondeado hacia arriba; los paneles siempre hacia arriba, nunca hacia abajo).
- **Artículo asociado:** `/guias/energia-solar/cuantos-paneles-solares-necesito-para-una-casa/` (v7).

## 1. Entradas

| Campo | Valores / formato |
|---|---|
| Consumo mensual promedio (kWh/mes) | Número, obligatorio, mayor que 0. Es el promedio de los últimos 12 meses de la boleta. Ayuda junto al campo: «mira el consumo en kWh, no el monto en pesos». Si no tiene las 12 boletas, la página dice que use las que tenga y anote que es un promedio parcial. |
| Potencia del panel (W) | Selector: 450 / 500 / 550 / 600, u otro valor numérico. Por defecto: 550 W. |
| Modelo / área del panel (A_panel) | Selector de modelos con su área de ficha técnica (m²). Por defecto: panel de 550 W de referencia, 2,58 m² (2.278 × 1.134 mm). Para otra potencia, el usuario ingresa el área de la ficha técnica de su modelo; si no la ingresa, la calculadora usa el área del panel de referencia (2,58 m²) y advierte que el techo es estimado (ver §2 y test S10). La potencia por sí sola no identifica una ficha técnica: sin área, no hay techo exacto. |
| Horas sol pico de la comuna (HSP) | Selector de comunas con dato con fuente + entrada manual. Pre-cargadas (promedio anual, Explorador Solar): Calama 7,91; Arica 6,52; Antofagasta 6,2; Santiago 5,73, en plano inclinado 28° al norte. Concepción y Puerto Montt NO tienen preset: son rangos referenciales (4,0–4,4 y 3,2–3,8) y el usuario ingresa el valor manual; la página indica que consulte su comuna en el Explorador Solar (exploradorsolar.minenergia.cl). Opción «otra comuna»: HSP manual, obligatoria, mayor que 0. |
| Factor de rendimiento global (PR) | Número editable, 0,70–0,90. Por defecto: 0,80. Ayuda: «descuenta suciedad, temperatura, cables e inversor; es un supuesto, no una medición de tu techo». |
| Margen de seguridad | Casilla, por defecto ACTIVADA (recomendado). Cuando está activa, la HSP efectiva es HSP × 0,92 (método SolarPro: 92% del dato oficial). La página muestra el resultado con y sin margen para que la decisión sea visible. |
| Techo disponible (m², opcional) | Número. Solo si el usuario lo conoce. Si el techo necesario supera el disponible, la calculadora emite la advertencia del test S9 (no recorta paneles en silencio). |
| Orientación del techo | Selector: norte / este u oeste / sur / no lo sé. La calculadora NO aplica ninguna corrección automática por orientación: no existe un factor universal con fuente. Si la orientación es sur, este u oeste, muestra la advertencia: «la generación real será menor que la calculada; simula tu techo en el Explorador Solar o PVGIS». Por defecto: norte (óptima en Chile). |

## 2. Salidas

- Generación por panel: kWh al mes por panel, con y sin margen (si el margen está activado, se muestran los dos valores).
- Paneles necesarios: número entero, redondeado hacia arriba. Frase en texto plano: «Con estos datos, necesitas X paneles de Y W».
- Potencia instalada: paneles × potencia del panel, en kWp (2 decimales: 2,75 kWp, no 2,8).
- Techo necesario: paneles × A_panel, redondeado hacia arriba a m² enteros. A_panel es el área de la ficha técnica del modelo elegido (ver §1). Si no se ingresó el área, se usa 2,58 m² (panel de referencia de 550 W) y la página advierte que el techo es estimado: «techo estimado con el panel de referencia de 550 W (2,58 m²); usa el área de la ficha de tu modelo para un techo exacto». Para otra potencia NO se aplica 2,58 m² en silencio.
- Generación mensual estimada del sistema: paneles × kWh por panel (1 decimal). Aclaración visible: «es un promedio mensual, no una garantía de generación ni de ahorro en pesos».
- Rango estacional (solo si la comuna tiene HSP mensual con fuente): para Santiago, generación en junio (3,45 HSP) y en enero (7,68 HSP) con los paneles calculados. Para otras comunas: «consulta el Explorador Solar para las horas de cada mes».
- Advertencias (visibles, no silenciosas):
  - Techo insuficiente: si se ingresó techo disponible y el necesario lo supera, la calculadora dice cuántos paneles caben y cuánta energía cubren (test S9).
  - Tope Net Billing: si paneles × potencia supera 300 kW, advertencia «supera el tope de Net Billing (300 kW por inmueble o instalación, Ley 21.118)» (test S8).
  - Orientación no óptima: ver §1 (sin corrección automática).
  - Consumo 0 o HSP 0/vacía: error, no resultado (test S6).
- Frase de resultado en texto plano, legible sin ejecutar la calculadora. El ejemplo precargado debe estar renderizado en HTML, no solo tras ejecutar JavaScript.
- Enlace a la explicación: artículo `/guias/energia-solar/cuantos-paneles-solares-necesito-para-una-casa/`.

## 3. Fórmulas

- Generación por panel: `kWh/panel/mes = P(kW) × HSP × 30 × PR`
- HSP efectiva con margen: `HSP_efectiva = HSP × 0,92`
- Paneles: `paneles = techo(consumo / kWh por panel)` (siempre hacia arriba)
- Potencia instalada: `kWp = paneles × P(kW)`
- Techo necesario: `techo = techo(paneles × A_panel)` (m² enteros, hacia arriba). A_panel = 2,58 m² para el panel de 550 W de referencia; para otra potencia, el área de la ficha técnica de ese modelo.
- Generación del sistema: `kWh/mes = paneles × kWh por panel`
- Paneles que caben en un techo: `paneles_caben = piso(techo_disponible / A_panel)`. Es un máximo teórico: no descuenta geometría del techo, separaciones entre filas ni obstáculos; la página lo dice («caben hasta X paneles, según la forma del techo»).
- Supuestos visibles en la página: 30 días por mes; paneles sin sombras; orientación norte e inclinación óptima salvo advertencia; PR 0,80 por defecto; el área del panel es la de la ficha del modelo elegido y, si falta, la del panel de referencia de 550 W (2,58 m²) con advertencia; el resultado es energía promedio mensual; no incluye baterías, inversor, estructura, trámite ni ahorro en pesos; la inyección se paga menos que el consumo (ver el artículo).

## 4. Caso precargado: Santiago, 300 kWh

- Entradas precargadas: consumo 300 kWh/mes, panel 550 W, Santiago 5,73 HSP (plano inclinado 28° al norte), PR 0,80, margen activado.
- Salidas: 75,6 kWh por panel sin margen; 69,6 kWh por panel con margen (HSP efectiva 5,27 = 5,73 × 0,92); **5 paneles** (2,75 kWp, 13 m²). Sin margen: 4 paneles (2,20 kWp, 11 m²). Panel de referencia: 550 W, 2,58 m².
- La página debe decir, junto al caso precargado: «Caso Santiago, casa de 300 kWh al mes. Dato oficial: 5,73 horas sol pico de promedio anual, en plano inclinado 28° al norte (Explorador Solar, Ministerio de Energía / Universidad de Chile). El margen (92% del dato oficial = 5,27 HSP) es una decisión de diseño declarada, no un dato medido de tu techo.»

## 5. Casos de borde para test (con valores esperados)

Sin test verde, no se publica. Los tests se corren con `node:test` o el runner que defina el desarrollador; lo que no cambia es la lista de tests y los valores esperados. Los valores esperados de S1–S10 se recalcularon con python3 el 5 dic 2026 (v4: margen exacto 5,73 × 0,92 = 5,2716 → 69,58512 kWh/panel; v6: S10, 0,60 × 5,73 × 30 × 0,80 = 82,512 kWh/panel).

- **S1 — Santiago, caso central sin margen.** Entradas: 300 kWh, 550 W, 5,73 HSP, PR 0,80, margen desactivado. Esperado: 75,6 kWh/panel; **4 paneles** (2,20 kWp, 11 m²).
- **S2 — Santiago, con margen (caso precargado).** Entradas: 300 kWh, 550 W, 5,73 HSP, PR 0,80, margen activado (HSP efectiva 5,27 = 5,73 × 0,92 = 5,2716). Esperado: 69,6 kWh/panel; **5 paneles** (2,75 kWp, 13 m²).
- **S3 — Puerto Montt, extremo bajo.** Entradas: 300 kWh, 550 W, 3,2 HSP, PR 0,80, sin margen. Esperado: 42,2 kWh/panel; **8 paneles** (4,40 kWp, 21 m²).
- **S4 — Calama, extremo alto.** Entradas: 300 kWh, 550 W, 7,91 HSP, PR 0,80, sin margen. Esperado: 104,4 kWh/panel; **3 paneles** (1,65 kWp, 8 m²).
- **S5 — Estacionalidad Santiago (5 paneles).** Entradas: 5 paneles de 550 W, PR 0,80. Esperado: junio (3,45 HSP) **227,7 kWh**; enero (7,68 HSP) **506,9 kWh**; promedio anual 378,2 kWh/mes.
- **S6 — Borde: consumo 0 y HSP vacía.** Entradas: consumo 0 → error «ingresa tu consumo mensual en kWh», sin resultado (un consumo 0 no dimensiona nada: 0 paneles no es un resultado válido). HSP 0 o vacía → error «ingresa las horas sol pico de tu comuna (Explorador Solar)», sin resultado. El tratamiento es el mismo en ambos casos (N-S4).
- **S7 — Consumo alto, Santiago con margen.** Entradas: 600 kWh, 550 W, 5,73 HSP, PR 0,80, margen activado. Esperado: 69,6 kWh/panel; **9 paneles** (4,95 kWp, 24 m²).
- **S8 — Tope Net Billing.** Entradas: 40.000 kWh, 550 W, 5,73 HSP, PR 0,80, margen activado. Esperado: **575 paneles, 316,25 kWp** + advertencia «supera el tope de Net Billing (300 kW por inmueble o instalación)». Límite: 545 paneles = 299,75 kWp (dentro); 546 paneles = 300,30 kWp (fuera).
- **S9 — Techo insuficiente.** Entradas: caso S2 (5 paneles, 13 m²) con techo disponible 10 m². Esperado: advertencia «el techo no alcanza»; caben **3 paneles** (piso(10 / 2,58)), que cubren 208,8 kWh/mes con margen (226,9 kWh/mes sin margen). Los 3 paneles son un máximo teórico (no descuenta geometría, separaciones ni obstáculos). La calculadora NO recorta paneles en silencio: muestra los 5 necesarios y los 3 que caben.
- **S10 — Panel de otra potencia sin área de ficha (nuevo en v6, C7).** Entradas: 300 kWh, panel 600 W sin área ingresada, 5,73 HSP, PR 0,80, sin margen. Esperado: 82,5 kWh/panel (0,60 × 5,73 × 30 × 0,80 = 82,512); **4 paneles** (2,40 kWp); techo estimado **11 m²** (4 × 2,58 m²) con la advertencia «techo estimado con el panel de referencia de 550 W (2,58 m²); usa el área de la ficha de tu modelo para un techo exacto». Sin área de ficha, el techo nunca se presenta como exacto.

## 6. Accesibilidad y comportamiento

- Todos los campos con `<label>` visible; resultados en texto plano; teclado accesible; sin autoplay ni contenido que se mueva solo.
- La calculadora no es la única forma de entender el resultado: método, fórmula, supuestos y ejemplo trabajado están en texto en la misma página.
- Sin JavaScript: la página muestra el ejemplo trabajado (caso precargado, §4) en texto y explica que la calculadora necesita JavaScript para calcular con otros valores.

## 7. Qué falta para construirla (no para especificarla)

1. Implementación en JS vanilla (mismo patrón que `calculadora-caida-tension.js`: funciones puras + `node:test`), con los tests S1–S10 ejecutados en verde. Sin test verde, no se publica.
2. Datos de HSP por comuna: los presets de §1 son los verificados en esta v7 (Calama, Arica, Antofagasta, Santiago). Ampliar la lista exige fuente y fecha por comuna (Explorador Solar); no se agregan comunas sin fuente.
3. Revisión técnica (2.º agente) APTO sobre la implementación + aprobación de Felipe por nombre exacto (puerta de calidad del PLAN §6).
4. La página solar (v7) se publica segunda, después de la pieza 1 (D1); la calculadora se enlaza como construida solo cuando exista y pase sus tests.
