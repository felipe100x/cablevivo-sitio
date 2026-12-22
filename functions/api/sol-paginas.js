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
// 25 rutas: páginas que usan Layout con contexto fijo (22 dic 2026 se
// sumó /diagnostico/). La 404 no lleva widget y no está en la lista.

export const SOL_PAGINAS = {
  '/': {
    titulo: 'Inicio — CABLE VIVO',
    contexto: [
      'CABLE VIVO: electricidad y automatización en simple, con calculadoras y norma chilena.',
      'Guías publicadas: caída de tensión, contactor que zumba, diferencial que salta cuando llueve, automático que salta, bomba que zumba y no gira, cuántos paneles necesita una casa, cuánto cuesta instalarlos y subsidios solares en Chile.',
      'Calculadoras del sitio: caída de tensión y paneles solares. Canal de YouTube: @cablevivo.',
    ].join('\n'),
  },
  '/guias/': {
    titulo: 'Guías — CABLE VIVO',
    contexto: [
      'Índice de todas las guías de electricidad por categoría: fallas eléctricas y energía solar.',
      'Cada guía responde un síntoma con mediciones, tablas y la norma chilena.',
    ].join('\n'),
  },
  '/guias/fallas/': {
    titulo: 'Fallas — CABLE VIVO',
    contexto: [
      'Índice de guías de fallas: caída de tensión en cable largo, contactor que zumba, diferencial que salta cuando llueve, automático que salta y bomba que zumba pero no gira.',
      'Cada guía distingue el síntoma, la causa probable y qué no hay que hacer; el trabajo con tensión lo hace personal autorizado.',
    ].join('\n'),
  },
  '/guias/energia-solar/': {
    titulo: 'Energía solar — CABLE VIVO',
    contexto: [
      'Índice de guías de energía solar: cuántos paneles necesita una casa, cuánto cuesta instalarlos, subsidios y Net Billing en Chile.',
      'Inyectar no vale lo mismo que consumir: Enel dic 2026, inyección $110,46 neto/kWh frente a consumo BT1 $204,48 neto/kWh (cerca del 54,0%).',
    ].join('\n'),
  },
  '/guias/energia-solar/cuantos-paneles-solares-necesito-para-una-casa/': {
    titulo: '¿Cuántos paneles solares necesito para una casa en Chile?',
    contexto: [
      'Fórmula: kWh al mes por panel = potencia (kW) × horas sol pico (HSP) × 30 × 0,80.',
      'Santiago: 5,73 HSP de promedio anual (Explorador Solar, plano inclinado 28° al norte). Panel de 550 W: 75,6 kWh al mes; con margen de seguridad (HSP × 0,92): 69,6 kWh.',
      'Caso central, 300 kWh al mes en Santiago: 4 paneles sin margen, 5 con margen (2,75 kWp, 13 m²). Tabla por comuna: Calama 3, Arica 4, Antofagasta 4, Santiago 4 (5 con margen), Concepción 6, Puerto Montt 6–8.',
      'Net Billing (Ley 20.571, mod. Ley 21.118): tope 300 kW por inmueble. En Santiago, Enel BT1 tramo T6: consumido $204,48 neto, inyectado $110,46 neto (pliego Enel BT1 dic 2026): el inyectado vale cerca del 54,0% del consumido.',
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
  '/guias/fallas/por-que-zumba-un-contactor/': {
    titulo: 'El contactor zumba: la espira de sombra rota',
    contexto: [
      'Un contactor de corriente alterna zumba porque su electroimán pierde fuerza 100 veces por segundo (red chilena de 50 Hz); la espira de sombra, un anillo de cobre, mantiene el núcleo cerrado.',
      'Zumbido leve y parejo es normal. Zumbido fuerte, creciente, con vibración o calor: suciedad entre las caras del núcleo, espira de sombra rota o tensión de mando baja.',
      'Primera prueba: medir la tensión de mando en A1-A2 con la orden dada; debe estar entre el 85% y el 110% de la tensión nominal de la bobina (Uc) según IEC 60947-4-1. Medir es trabajo con tensión: personal autorizado.',
      'Nunca empujar el contactor con un destornillador. La espira rota no se repara en terreno: se cambia el contactor o el conjunto magnético.',
    ].join('\n'),
  },
  '/guias/fallas/diferencial-salta-cuando-llueve/': {
    titulo: 'El diferencial salta cuando llueve: cómo encontrar la fuga',
    contexto: [
      'Cuando llueve y se corta la luz, casi siempre es el diferencial (aparato ancho con botón T o TEST) por agua en un punto exterior: enchufe de terraza, luz de patio, caja o bomba. El automático (angosto, sin botón) salta por sobrecarga o cortocircuito.',
      'Descarte sin abrir el tablero: bajar todos los automáticos, subir el diferencial y subirlos de a uno; el circuito que lo vuelve a hacer saltar es el sospechoso. Ese circuito queda bajado y se llama a un profesional.',
      'El botón TEST simula una fuga: el diferencial debe saltar de inmediato; si no salta, no está protegiendo y hay que cambiarlo.',
      'No es normal que salte con lluvia, aunque sea frecuente: la fuga hay que repararla, no forzar el rearme.',
    ].join('\n'),
  },
  '/guias/fallas/por-que-salta-el-automatico/': {
    titulo: 'Por qué salta el automático: sobrecarga o cortocircuito',
    contexto: [
      'Un automático salta por dos motivos y se distinguen por el momento: al instante puede ser cortocircuito o falla franca; después de un rato, con varios equipos funcionando, puede ser sobrecarga (el térmico se calienta y dispara con demora).',
      'Automático y diferencial no son lo mismo: el automático (angosto, sin botón) protege los cables de sobrecarga y cortocircuito; el diferencial (ancho, con botón TEST) protege a las personas de las fugas.',
      'Subir el automático a uno de más amperios no arregla nada: quita protección al cable, que se calienta. La solución es repartir los equipos o revisar la instalación con un profesional.',
      'Si saltó una vez, se puede subir tras desenchufar lo del circuito; si vuelve a saltar, no se sube de nuevo: la falla sigue ahí.',
    ].join('\n'),
  },
  '/guias/fallas/bomba-no-arranca-condensador/': {
    titulo: 'La bomba no arranca: el condensador (zumba pero no gira)',
    contexto: [
      'Si la bomba zumba pero no gira, el motor recibe corriente y algo le impide partir: la causa más frecuente es el condensador agotado y la otra es el eje trabado. Un motor que zumba sin girar se calienta rápido: apagarlo de inmediato.',
      'El condensador crea el campo desfasado que da el par de arranque al motor monofásico. Al agotarse pierde capacidad; a veces se ve hinchado o con aceite y muchas veces se ve normal.',
      'El repuesto debe tener la misma capacidad (microfaradios) y tensión igual o mayor que la de la placa; el cambio lo hace un técnico porque el condensador puede conservar carga aunque la bomba esté desconectada.',
      'Si la bomba no hace ningún ruido, la corriente probablemente no llega: timer, automático, diferencial, presostato o cable, no el condensador.',
    ].join('\n'),
  },
  '/guias/fallas/enchufe-se-calienta/': {
    titulo: 'El enchufe se calienta: causas y qué hacer ahora',
    contexto: [
      'Un enchufe que quema al tacto, huele a plástico, está derretido o la clavija baila no es normal y se deja de usar. El calor nace donde la corriente encuentra resistencia: borne suelto o contacto gastado (causa más común), sobrecarga de watts en un punto o regleta, o cable más delgado de lo que la carga pide.',
      'El automático puede no saltar: mira la corriente total, no la temperatura de un contacto. Un borne suelto calienta con corriente normal (ejemplo: hervidor 2.000 W = 9,1 A a 220 V; con resistencia de contacto de ejemplo 0,5 ohm, el punto disipa unos 41 W). Estufa más hervidor son 4.000 W = 18,2 A, sobre un enchufe de 16 A.',
      'Norma chilena: RIC N° 04 fija 2,5 mm² mínimo en circuitos de enchufes; RIC N° 10 punto 5.1.2.9 exige que la capacidad del módulo no sea inferior a la protección del circuito; cocina/lavadero enchufes 10/16 A con circuito exclusivo mínimo 16 A.',
      'Qué hacer: dejar de usar el punto, desenchufar sin tocar metal ni la zona dañada, cortar el automático si hay olor/marcas/derretido/chispas, no abrir la placa y llamar a un instalador autorizado SEC. Con humo o llama: salir y Bomberos 132, nunca agua.',
    ].join('\n'),
  },
  '/guias/fallas/neutro-cortado-voltaje-sube-baja/': {
    titulo: 'Neutro cortado: por qué el voltaje sube y baja solo',
    contexto: [
      'Si unas luces brillan de más, otras quedan tenues y la intensidad cambia sola al prender artefactos, sospecha del neutro cortado o suelto. La red es 380/220 V: sin neutro, las cargas de fases distintas quedan en serie entre 380 V y la tensión se reparte según el consumo.',
      'Ejemplo resistivo de la guía: casa A 2.200 W (22 ohm) y casa B 220 W (220 ohm) en serie a 380 V dan corriente de 1,57 A, unos 35 V para A y unos 345 V para B. Con cargas iguales, 190 V cada una. La casa que menos consume recibe de más.',
      'El automático (exceso de corriente) y el diferencial (fuga a tierra) pueden no saltar: la falla es de tensión, no de corriente ni de fuga. Norma chilena: RIC N° 06 punto 6.5 exige corte omnipolar simultáneo de fase y neutro; punto 6.6.1, neutro de red con sección como mínimo igual a las fases.',
      'Qué hacer: desenchufar lo sensible, cortar el general si las luces brillan de más, preguntar a vecinos (si es la cuadra, distribuidora; si es un circuito de la casa, instalador autorizado SEC), no abrir el tablero ni puentear el neutro con la tierra. Con llama: salir y Bomberos 132.',
    ].join('\n'),
  },
  '/guias/fallas/colores-cables-electricos-chile/': {
    titulo: 'Colores de cables eléctricos en Chile: fase, neutro y tierra',
    contexto: [
      'Código chileno RIC N° 04 punto 5.32: fase 1 azul, fase 2 negro, fase 3 rojo, neutro y tierra de servicio blanco, tierra de protección verde o verde/amarillo. El verde/verde-amarillo está reservado solo a protección.',
      'La trampa: en Europa el neutro es azul, pero en Chile el azul es fase 1 con tensión. El neutro chileno es blanco y es conductor activo: lleva la corriente de vuelta y puede quedar con tensión si se corta.',
      'Sobre 21 mm², si solo hay aislaciones monocolor, los conductores se marcan en los extremos y cada 5 m con el color del código (RIC N° 04 punto 5.33): un cable grueso negro puede ser cualquier conductor según su marca.',
      'El color identifica cómo debió quedar la instalación, no garantiza cómo quedó: reparaciones antiguas pueden no respetar el código. Identificar de verdad se hace cortando y midiendo, por personal autorizado; no abrir cajas ni tablero con tensión.',
    ].join('\n'),
  },
  '/guias/energia-solar/cuanto-consume-hervidor-estufa-artefactos/': {
    titulo: 'Cuánto consume un hervidor y una estufa, en pesos (en pesos)',
    contexto: [
      'La cuenta: watts de la etiqueta por horas de uso dividido por 1.000 da los kWh; por el precio del kWh con IVA da los pesos. Ejemplo guía: Enel BT1 Santiago dic 2026, $243,33 con IVA, verificado 19 dic 2026.',
      'Hervidor típico 2.000 W, hervida de 3 minutos: 0,10 kWh, unos $24; cuatro al día, cerca de $2.920 al mes. Estufa 2.000 W 4 horas al día: 8 kWh diarios, 240 al mes, $58.399. Misma potencia: manda el tiempo encendido.',
      'Plancha 1.200 W media hora diaria: $4.380 al mes. Microondas 1.000 W 15 min diarios: $1.825. LED 9 W 5 horas diarias: $329. Potencias típicas de ejemplo ajustables; manda la placa del artefacto.',
      'Termostato (estufa oleoeléctrica, termo, horno) corta al llegar a temperatura: la cuenta a plena potencia es el techo. Refrigerador: el compresor parte y para, su etiqueta declara kWh al mes; watts por 24 horas es cifra falsa. Enel publica tabla referencial con $236/kWh promedio feb 2026.',
    ].join('\n'),
  },
  '/guias/fallas/tierra-de-proteccion-puesta-a-tierra/': {
    titulo: 'Tierra de protección: cuántos ohm exige Chile',
    contexto: [
      'Dos tierras: la de servicio une el neutro del empalme a tierra (RIC N° 06 punto 6.1: máximo 20 ohm; hasta 80 ohm solo con las condiciones del punto 6.2) y la de protección une las carcasas metálicas por el conductor verde o verde/amarillo.',
      'La tierra de protección no tiene cifra fija: R = VS / I0 (RIC N° 06 punto 7.3), con tensión de seguridad VS de 50 V en lugares secos y 24 V en húmedos o mojados (RIC N° 05 punto 5.8) e I0 corriente de operación de la protección.',
      'Tierra y diferencial trabajan juntos: la tierra da el camino a la fuga y el diferencial de 30 mA corta. Sin tierra, la carcasa queda con tensión esperando que una persona complete el circuito.',
      'Nunca puentear neutro con tierra en un enchufe: si el neutro se corta, las carcasas quedan con tensión. Cosquilleo en un artefacto metálico es falla: dejar de usar y llamar instalador autorizado SEC; con llama, Bomberos 132.',
    ].join('\n'),
  },
  '/guias/energia-solar/cuanto-cuesta-instalar-paneles-solares-en-chile/': {
    titulo: 'Cuánto cuesta instalar paneles solares en Chile (2026)',
    contexto: [
      'Rangos de mercado 2026 con fuente y fecha, no un precio de CABLE VIVO: sistema de 3 kWp entre $2.500.000 y $3.800.000 sin IVA, o desde $4.990.000 con IVA; 5 kWp entre $3.800.000 y $5.800.000 sin IVA, o desde $6.100.000 con IVA; 8 kWp desde $8.300.000 con IVA.',
      'Comparar siempre en la misma base: un precio sin IVA de $3.000.000 es $3.570.000 con IVA. El precio se mueve con techo, región, marca de equipos, distancia y si incluye trámites.',
      'Trámites: algunos paquetes incluyen TE-4 y medidor bidireccional y otros los cobran aparte (estimaciones de $100.000 a $200.000 cada uno según la fuente citada); pedir el desglose por escrito.',
      'Baterías: para bajar la boleta no suelen hacer falta; son respaldo ante cortes y encarecen el sistema. El valor de una casa sale de una cotización con su boleta.',
    ].join('\n'),
  },
  '/guias/energia-solar/subsidios-paneles-solares-chile/': {
    titulo: 'Subsidios paneles solares en Chile: qué hay abierto',
    contexto: [
      'Al 10 de diciembre de 2026 no hay subsidio abierto para poner paneles en cualquier casa de Chile: Casa Solar no tuvo convocatoria nacional en 2026 y el llamado 2026 del MINVU DS 27 Cap. IV (hasta 75 UF fotovoltaico, 59 UF solar térmico) cerró el 31 de agosto de 2026, con calificación hasta el 18 de diciembre de 2026.',
      'El Subsidio Eléctrico (6.ª convocatoria, 7 al 23 de diciembre de 2026) es un descuento en la boleta para hogares vulnerables: no financia paneles.',
      'El net billing no es un subsidio: es el mecanismo permanente de la Ley 20.571 (mod. Ley 21.118) para valorizar excedentes inyectados. Inyección Enel dic 2026: $110,46 neto/kWh frente a consumo BT1 $204,48 neto/kWh, cerca del 54,0%.',
      'Sin fecha publicada para el próximo llamado de Casa Solar o MINVU al 10 de diciembre de 2026; confirmar siempre el estado vigente en el sitio oficial citado.',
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
  '/diagnostico/': {
    titulo: '¿Qué te pasa? Diagnóstico guiado de fallas eléctricas',
    contexto: [
      'Diagnóstico guiado por síntoma: salta el diferencial, salta el automático, el enchufe se calienta o huele, las luces suben y bajan, el motor zumba y no arranca, sin luz en parte de la casa y cosquilleo al tocar un artefacto metálico.',
      'Cada síntoma hace dos o tres preguntas y entrega causa probable, nivel de peligro, qué hacer ahora, qué no hacer y la guía completa de fallas que corresponde.',
      'Seguridad primero: con humo o llama, salir y Bomberos 132, nunca agua; con olor a quemado, cortar el circuito en el tablero moviendo solo la palanca; nunca abrir el tablero ni la placa de un enchufe.',
      'Diferencial ancho con botón TEST protege a las personas de fugas (30 mA, RIC N° 10); automático angosto sin botón protege los cables de sobrecarga y cortocircuito. Cosquilleo es fuga a carcasa: tierra de protección y diferencial trabajan juntos.',
    ].join('\n'),
  },
  '/precio-kwh-por-comuna/': {
    titulo: 'Precio del kWh por comuna y distribuidora',
    contexto: [
      'Precio del kWh BT1 red aérea con IVA por comuna, pliegos vigentes desde el 1 de diciembre de 2026 verificados el 22 de diciembre de 2026: Enel Santiago y Maipú $243,33 (neto $204,48, cargo fijo $738 con IVA); Saesa Ancud y Chonchi $252,29, Puerto Montt $256,68, Calbuco/Castro/Corral/Curaco de Vélez $262,04, Osorno y Puerto Varas $266,42 (cargo fijo $1.252); Frontel Alto Bío Bío $254,14, Antuco $262,58, Cabrero $292,10, Arauco y Bulnes $297,02, Angol y Temuco sector Frontel $304,71 (cargo fijo $1.325).',
      'Método: energía + compras de potencia + distribución + transmisión, con IVA. Sin cargo fijo en el precio por kWh; cargo por servicio público $0,911/kWh exento aparte; recargo del fondo de estabilización sobre 350 kWh no incluido. En Enel tramo ETR alto T6: con consumo bajo el precio puede ser algo menor.',
      'CGE (Concepción, Rancagua) y Chilquinta (Viña del Mar, Valparaíso) van SIN cifra: su pliego de diciembre no se pudo leer directo el 22 de diciembre de 2026 y no se inventa el número. El precio exacto sale de la boleta: parte variable con IVA dividida por los kWh; el cargo fijo va aparte.',
      'Inyección net billing en Santiago: $110,46/kWh exento de IVA (Enel, diciembre de 2026), frente a $243,33 con IVA por consumir. Una misma comuna puede tener más de una distribuidora según el sector: manda la boleta.',
    ].join('\n'),
  },
  '/lector-boleta/': {
    titulo: 'Lector de boleta de luz por foto',
    contexto: [
      'Lector de boleta por foto con OCR en el navegador del visitante: la foto nunca sale del teléfono ni se sube a ningún servidor. Detecta kWh y total a pagar si la foto es legible; si no, entrada manual o pegado de texto con la misma explicación.',
      'Referencia verificada: Enel BT1 Santiago diciembre de 2026, $243,33/kWh con IVA (neto $204,48), cargo fijo $738 con IVA, inyección $110,46/kWh exento. Precio efectivo del visitante: (total menos cargo fijo) dividido por sus kWh.',
      'Solar según consumo: bajo 150 kWh/mes suele convenir poco porque el cargo fijo se sigue pagando; medio y alto puede convenir si hay gasto en el día, porque autoconsumir vale $243,33 e inyectar $110,46. Referencia Santiago: un panel de 550 W genera unos 69,6 kWh/mes con margen.',
      'Límite honesto: foto borrosa o torcida puede fallar o cambiar un dígito; los números detectados quedan editables. El lector descargable es Tesseract.js 5.1.1 con modelo español, unos 6,2 MB, solo si la persona lo pide.',
    ].join('\n'),
  },
  '/herramientas-que-recomiendo/': {
    titulo: 'Herramientas que recomiendo',
    contexto: [
      'Página de herramientas y cursos recomendados con enlaces de afiliado declarados: si compras por esos enlaces, CABLE VIVO puede recibir una comisión sin costo extra para ti.',
      'Es el único lugar del sitio con enlaces de afiliado; las guías y calculadoras son educativas y no venden productos.',
      'Precios y disponibilidad cambian: confirmar siempre en la tienda antes de comprar.',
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
      'Todas las páginas publicadas de CABLE VIVO en un solo lugar: inicio, sobre, guías de fallas y energía solar, y las calculadoras.',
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
  if (!Object.prototype.hasOwnProperty.call(SOL_PAGINAS, pagina)) return null;
  return SOL_PAGINAS[pagina];
}

// Bloque que el proxy antepone al prompt, o '' si la página no es válida.
// Solo salen título y contexto FIJOS de la lista de arriba: el valor crudo
// que manda el visitante nunca llega al prompt.
export function bloquePagina(pagina) {
  const p = contextoPagina(pagina);
  if (!p) return '';
  return `PÁGINA ACTUAL: ${p.titulo} (${pagina})\n${p.contexto}`;
}
