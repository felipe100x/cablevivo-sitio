// Índice por página del chatbot «Sol» — CABLE VIVO (7 dic 2026).
//
// Allowlist EXACTA de rutas del sitio + contexto fijo por página, sacado
// del contenido REAL del sitio (los .mdx de guías y el texto de las
// calculadoras). El proxy solo usa estos textos fijos: el campo `pagina`
// que manda el visitante NUNCA se interpola en el prompt. Si `pagina` no
// está en esta lista (ruta desconocida, con `../`, con `[SYSTEM]`, con
// base64…), se ignora por completo y el modelo responde sin bloque de
// página (ver sol.js: bloquePagina).
//
// 13 rutas: todas las páginas que usan Layout menos la 404. La 404 no
// lleva widget y no está en la lista.

export const SOL_PAGINAS = {
  '/': {
    titulo: 'Inicio — CABLE VIVO',
    contexto: [
      'CABLE VIVO: electricidad y automatización en simple, con calculadoras y norma chilena.',
      'Artículos publicados: «Caída de tensión: el cable es el culpable» (una bomba a 80 m del tablero que a veces no arranca) y «¿Cuántos paneles solares necesito para una casa en Chile?» (300 kWh al mes en Santiago: 5 paneles de 550 W con margen).',
      'Calculadoras del sitio: caída de tensión y paneles solares. Canal de YouTube: @cablevivo.',
    ].join('\n'),
  },
  '/guias/': {
    titulo: 'Guías — CABLE VIVO',
    contexto: [
      'Índice de todas las guías de electricidad y automatización por categoría: fallas, componentes, PLC y energía solar.',
      'Cada guía responde un síntoma con mediciones, tablas y la norma chilena.',
    ].join('\n'),
  },
  '/guias/fallas/': {
    titulo: 'Fallas — CABLE VIVO',
    contexto: [
      'Índice de guías de fallas: síntomas eléctricos — por qué no arranca un motor, por qué salta el automático, caída de tensión en cables largos.',
      'Artículo publicado en esta sección: «Caída de tensión: el cable es el culpable».',
    ].join('\n'),
  },
  '/guias/energia-solar/': {
    titulo: 'Energía solar — CABLE VIVO',
    contexto: [
      'Índice de guías de energía solar: dimensionamiento y Net Billing en Chile.',
      'Artículo publicado en esta sección: «¿Cuántos paneles solares necesito para una casa en Chile?» (300 kWh al mes en Santiago: 5 paneles de 550 W con margen).',
    ].join('\n'),
  },
  '/guias/energia-solar/cuantos-paneles-solares-necesito-para-una-casa/': {
    titulo: '¿Cuántos paneles solares necesito para una casa en Chile?',
    contexto: [
      'Fórmula: kWh al mes por panel = potencia (kW) × horas sol pico (HSP) × 30 × 0,80.',
      'Santiago: 5,73 HSP de promedio anual (Explorador Solar, plano inclinado 28° al norte). Panel de 550 W: 75,6 kWh al mes; con margen de seguridad (HSP × 0,92): 69,6 kWh.',
      'Caso central, 300 kWh al mes en Santiago: 4 paneles sin margen, 5 con margen (2,75 kWp, 13 m²). Tabla por comuna: Calama 3, Arica 4, Antofagasta 4, Santiago 4 (5 con margen), Concepción 6, Puerto Montt 6–8.',
      'Net Billing (Ley 20.571, mod. Ley 21.118): tope 300 kW por inmueble. En Santiago, Enel BT1 tramo T6: consumido $203,49 neto, inyectado $110,46 neto (pliego Enel BT1 oct 2026): el inyectado vale el 54,3% del consumido.',
    ].join('\n'),
  },
  '/guias/fallas/caida-de-tension-cable-largo/': {
    titulo: 'Caída de tensión: el cable es el culpable',
    contexto: [
      'Si un motor está lejos del tablero, parte de la tensión se pierde en el cable, como calor. Crece con más corriente, más largo y cable más delgado; el aluminio pierde más que el cobre.',
      'Fórmulas (aproximación resistiva): monofásico ΔU = 2 · L · I · ρ / S; trifásico ΔU = √3 · L · I · ρ · cos φ / S.',
      'Ilustración: bomba a 80 m del tablero, 10 A en marcha y 50 A al arrancar. Con 2,5 mm² llegan 209 V en marcha y 165 V al arrancar; con 6 mm², 215,4 V y 197,1 V.',
      'Regla del 3% y el 5%: recomendación del NEC (3% en el ramal, 5% en total), no exigencia. En Chile rige el DS N° 8 y sus pliegos RIC: el RIC N° 03 punto 5.1.3 regula alimentador y subalimentador; el cable hasta la bomba es un circuito (ramal) y se rige por el RIC N° 10.',
    ].join('\n'),
  },
  '/calculadoras/': {
    titulo: 'Calculadoras — CABLE VIVO',
    contexto: [
      'Índice de las calculadoras de electricidad del sitio: caída de tensión en un cable y paneles solares.',
      'Ambas son cálculos orientativos para aprender y estimar; no reemplazan el proyecto, la placa del equipo ni la norma.',
    ].join('\n'),
  },
  '/calculadoras/caida-de-tension/': {
    titulo: 'Calculadora de caída de tensión',
    contexto: [
      'Cuánta tensión se pierde en un tramo de cable según su largo y sección, y si esa pérdida es aceptable frente a la recomendación del 3% para el tramo calculado.',
      'Entradas: tensión 220/380 V, sistema mono/trifásico, tramo (ramal / alimentador / subalimentador, obligatorio), corriente o potencia + cos φ (por defecto 0,85, editable), longitud en un solo sentido, sección 1,5 / 2,5 / 4 / 6 / 10 / 16 / 25 / 35 mm², material cobre/aluminio, temperatura 20/70 °C.',
      'Salidas: caída en V y %, tensión al final, veredicto del 3% según el tramo, veredicto del 5% total solo si se ingresa la caída del otro tramo a la misma tensión, y sección mínima por caída (≤3%), que no verifica la ampacidad.',
      'Cálculo instantáneo al escribir, sin botón de calcular; el botón «Ver resultado ↓» baja hasta el resultado. Cálculo orientativo: no reemplaza el proyecto, la placa del equipo ni la norma.',
    ].join('\n'),
  },
  '/calculadoras/cuantos-paneles-solares/': {
    titulo: 'Calculadora solar: ¿cuántos paneles necesito?',
    contexto: [
      'Cuántos paneles solares necesita una casa según su consumo mensual, la potencia del panel y las horas sol pico de su comuna, con y sin margen.',
      'Entradas: consumo mensual promedio (kWh/mes, promedio de 12 meses; precargado 300), potencia del panel (por defecto 550 W), HSP de la comuna (pre-cargadas: Calama 7,91; Arica 6,52; Antofagasta 6,2; Santiago 5,73 en plano inclinado 28° al norte), factor de rendimiento global PR editable 0,70–0,90 (por defecto 0,80), margen de seguridad activado por defecto (HSP × 0,92), techo disponible opcional y orientación (la calculadora NO corrige por orientación).',
      'Caso precargado: Santiago, 300 kWh/mes, 550 W, 5,73 HSP, PR 0,80, margen activado → 75,6 kWh/panel sin margen; 69,6 con margen; 5 paneles (2,75 kWp, 13 m²); sin margen 4 paneles (2,20 kWp, 11 m²).',
      'Cálculo orientativo para aprender y estimar. No reemplaza el proyecto, la visita del instalador ni la norma. No es dimensionamiento de la instalación, del inversor, de la estructura ni de las protecciones.',
    ].join('\n'),
  },
  '/feed/': {
    titulo: 'Feed RSS — CABLE VIVO',
    contexto: [
      'Página del feed RSS del sitio: cada artículo nuevo aparece aquí.',
      'Para seguir las publicaciones se copia la dirección del feed en un lector de feeds (archivo XML en /rss.xml); la página trae un botón «Copiar dirección» y lista los artículos publicados abajo.',
    ].join('\n'),
  },
  '/mapa-del-sitio/': {
    titulo: 'Mapa del sitio — CABLE VIVO',
    contexto: [
      'Todas las páginas publicadas de CABLE VIVO en un solo lugar: inicio, sobre, guías (fallas y energía solar), los 2 artículos y las calculadoras.',
      'El mapa para buscadores (XML) está en /sitemap-index.xml y el feed de artículos en /feed/ (archivo XML: /rss.xml).',
    ].join('\n'),
  },
  '/sobre/': {
    titulo: 'Sobre CABLE VIVO',
    contexto: [
      'CABLE VIVO es el canal de Felipe Almarcegui, ingeniero eléctrico: electricidad y automatización explicadas en simple, con el tablero real y mediciones. El canal está en YouTube (@cablevivo).',
      'Cada artículo pasa por un verificador técnico (segundo agente) que revisa cada cifra, fórmula y afirmación de norma contra sus fuentes, y solo se publica con la aprobación de Felipe por nombre exacto. Las calculadoras llevan tests ejecutados: sin test verde, no se publican.',
      'Contenido educativo: no reemplaza el proyecto eléctrico, la placa del equipo ni la norma de tu país. La referencia chilena es el DS N° 8 y sus pliegos RIC. El trabajo con tensión presente solo lo hace personal autorizado.',
    ].join('\n'),
  },
};

export const RUTAS_SOL = Object.keys(SOL_PAGINAS);

// Contexto fijo de una página, o null si la ruta no está en la allowlist.
// Comparación EXACTA (sin normalizar, sin prefijos): cualquier ruta
// desconocida o manipulada se ignora.
export function contextoPagina(pagina) {
  if (typeof pagina !== 'string') return null;
  const p = SOL_PAGINAS[pagina];
  return p ? p : null;
}

// Bloque que el proxy antepone al prompt, o '' si la página no es válida.
// Solo salen título y contexto FIJOS de la lista de arriba: el valor crudo
// que manda el visitante nunca llega al prompt.
export function bloquePagina(pagina) {
  const p = contextoPagina(pagina);
  if (!p) return '';
  return `PÁGINA ACTUAL: ${p.titulo} (${pagina})\n${p.contexto}`;
}
