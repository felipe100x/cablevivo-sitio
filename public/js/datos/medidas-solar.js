(function () {
// medidas-solar.js — Datos estándar de paneles solares (CABLE VIVO).
// Plan mejorado 5 dic 2026, decisiones 17–19 y 22–24 (§4.1): potencias
// comerciales verificadas en venta en Chile + Vmp/Voc solo como referencia
// informativa, nunca editable ni usada por el motor v7.
// JavaScript vanilla, sin dependencias. Usable en el navegador
// (window.MedidasSolar) y en Node (module.exports).
//
// REGLA (decisión 22): los valores que Gemini publicó en ronda 1 sin
// verificación (Vmp/Voc de 605/610/645 W; Voc de 660 W; 230/400 V para
// Chile) están RETIRADOS y NO aparecen en este módulo. 605/610/645 W solo
// tienen wattaje verificado, sin Vmp/Voc; 660 W solo Vmpp/Impp Risen,
// sin Voc. 400/500/560 W NO son opciones estándar (pendientes, §4.1).
'use strict';

const FECHA_VERIFICACION = '2026-12-05';

// Potencias estándar del selector (decisión 17, orden ascendente).
// Por defecto 550 W. «Otro valor» es la vía para 400/500/560 W y
// cualquier potencia manual: se escribe, no se elige del selector.
const POTENCIA_POR_DEFECTO_W = 550;

const POTENCIAS_W = [450, 475, 550, 555, 580, 600, 605, 610, 645, 650, 660];

// Fuente de venta/modelo por wattaje (plan §4.1, 5 dic 2026).
const FUENTE_POTENCIA = {
  450: 'Trina Vertex+ TSM-450NEG9R.28 (Enertik Chile); Jinko Tiger Neo 54HL4R 435–460 W (ficha fabricante)',
  475: 'LONGi Hi-MO X10 LR7-54HVH-475M (cepc.cl, Chile)',
  550: 'Anwo 550 W (anwo.cl, ficha PDF); Canadian Solar HiKu6 CS6W-550MS (solartex.cl); Jinko JKM550M-72HL4 (luminari.cl)',
  555: 'Canadian Solar HiKu6 CS6W-555MS (ficha Canadian Solar HiKu6 mar 2023; solartex.cl)',
  580: 'Jinko Tiger Neo JKM580N-72HL4-BDV (ficha Jinko); LONGi Hi-MO 6, JA Solar DeepBlue 3.0 y Canadian Solar HiKu6 580 W (sunwise.cl, comparador Chile 2026)',
  600: 'Jinko Tiger Neo JKM600N-72HL4-BDV (ficha Jinko)',
  605: 'LONGi LR7-72HGD-605M bifacial (solartex.cl)',
  610: 'Hanersun HN21RN-66HT 610 W TopCon bifacial (solartex.cl)',
  645: 'LONGi Hi-MO X10 LR7-72HVD-645M bifacial (solartex.cl)',
  650: 'LONGi LR7-72HVD-650M bifacial (solartex.cl); Jinko Tiger Neo 78HL4-BDV 650 W (ficha Jinko)',
  660: 'Risen RSM132-8-660M (solartex.cl)',
};

const TEXTO_SIN_RANGO = 'Sin rango adoptado; consulta la ficha de tu modelo';

// Vmp/Voc de referencia por modelo (decisión 19). El Vmp/Voc NO depende
// solo del wattaje: un 450 W de 108 celdas y uno de 144 celdas difieren
// mucho, por eso el voltaje se muestra por modelo/familia, nunca como
// especificación del panel del usuario, y nunca alimenta el motor v7.
// Forma: { vmp, voc, modelo, fuente } con vmp/voc { min, max } (rango)
// o { valor } (valor único); o { sinRango: true, texto } cuando no hay
// rango adoptado. 660 W: solo { vmpp, impp }, SIN voc.
const REFERENCIAS_VOLTAJES = {
  450: {
    vmp: { valor: 44.60 }, voc: { valor: 52.9 },
    modelo: 'Trina Vertex+ TSM-450NEG9R.28',
    fuente: 'Enertik Chile (ficha Trina Vertex+ TSM-450NEG9R.28)',
  },
  475: {
    vmp: { valor: 33.16 }, voc: { valor: 40.18 },
    modelo: 'LONGi Hi-MO X10 LR7-54HVH-475M',
    fuente: 'cepc.cl (ficha LONGi Hi-MO X10 LR7-54HVH-475M)',
  },
  550: {
    vmp: { min: 40.8, max: 42.4 }, voc: { min: 49.6, max: 50.7 },
    modelo: 'Rango adoptado (Anwo 550 W / Canadian Solar HiKu6 CS6W-550MS / Jinko JKM550M-72HL4)',
    fuente: 'Anwo 550 W (Vmp 41,8 V, Voc 50 V); Canadian Solar HiKu6 CS6W-550MS (Vmp 41,7 V, Voc 49,6 V); Jinko JKM550M-72HL4 (Vmp 40,9 V, Voc 49,62 V)',
  },
  555: {
    vmp: { valor: 41.9 }, voc: { valor: 49.8 },
    modelo: 'Canadian Solar HiKu6 CS6W-555MS',
    fuente: 'Ficha Canadian Solar HiKu6 (mar 2023); solartex.cl',
  },
  580: {
    vmp: { valor: 43.88 }, voc: { valor: 52.50 },
    modelo: 'Jinko Tiger Neo JKM580N-72HL4-BDV',
    fuente: 'Ficha Jinko Tiger Neo JKM580N-72HL4-BDV',
    otrasReferencias: [
      { modelo: 'LONGi Hi-MO 6 580 W', voc: { valor: 50.40 }, isc: { valor: 14.04 }, nota: 'Solo Voc/Isc como referencia identificada' },
      { modelo: 'JA Solar DeepBlue 3.0 580 W', voc: { valor: 50.21 }, isc: { valor: 14.01 }, nota: 'Solo Voc/Isc como referencia identificada' },
      { modelo: 'Canadian Solar HiKu6 580 W', voc: { valor: 50.10 }, isc: { valor: 14.00 }, nota: 'Solo Voc/Isc como referencia identificada' },
    ],
  },
  600: {
    vmp: { valor: 44.45 }, voc: { valor: 53.30 },
    modelo: 'Jinko Tiger Neo JKM600N-72HL4-BDV',
    fuente: 'Ficha Jinko Tiger Neo JKM600N-72HL4-BDV',
  },
  605: {
    sinRango: true, texto: TEXTO_SIN_RANGO,
    modelo: 'LONGi LR7-72HGD-605M bifacial',
    fuente: 'solartex.cl (solo wattaje verificado)',
  },
  610: {
    sinRango: true, texto: TEXTO_SIN_RANGO,
    modelo: 'Hanersun HN21RN-66HT 610 W TopCon bifacial',
    fuente: 'solartex.cl (solo wattaje verificado)',
  },
  645: {
    sinRango: true, texto: TEXTO_SIN_RANGO,
    modelo: 'LONGi Hi-MO X10 LR7-72HVD-645M bifacial',
    fuente: 'solartex.cl (solo wattaje verificado)',
  },
  650: {
    vmp: { valor: 48.33 }, voc: { valor: 57.60 },
    modelo: 'Jinko Tiger Neo 78HL4-BDV 650 W',
    fuente: 'Ficha Jinko Tiger Neo 78HL4-BDV (625–650 W)',
  },
  660: {
    sinRango: true, texto: TEXTO_SIN_RANGO,
    vmpp: { valor: 38.12 }, impp: { valor: 17.32 },
    modelo: 'Risen RSM132-8-660M',
    fuente: 'solartex.cl (ficha Risen RSM132-8-660M)',
    // Sin Voc: no hay dato adoptado (decisión 22). No se inventa.
  },
};

// HSP por comuna (spec solar v7 §1): promedio anual, Explorador Solar,
// plano inclinado 28° al norte. Concepción y Puerto Montt NO tienen
// preset: son rangos referenciales y el usuario ingresa el valor manual.
const HSP_COMUNAS = [
  { comuna: 'Calama', hsp: 7.91, fuente: 'Explorador Solar, plano inclinado 28° al norte', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' },
  { comuna: 'Arica', hsp: 6.52, fuente: 'Explorador Solar, plano inclinado 28° al norte', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' },
  { comuna: 'Antofagasta', hsp: 6.2, fuente: 'Explorador Solar, plano inclinado 28° al norte', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' },
  { comuna: 'Santiago', hsp: 5.73, fuente: 'Explorador Solar, plano inclinado 28° al norte', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' },
];

const HSP_RANGOS_REFERENCIALES = [
  { comuna: 'Concepción', hspMin: 4.0, hspMax: 4.4, preset: false, fuente: 'Explorador Solar (rango referencial, sin preset)', fechaVerificacion: FECHA_VERIFICACION, estado: 'pendiente' },
  { comuna: 'Puerto Montt', hspMin: 3.2, hspMax: 3.8, preset: false, fuente: 'Explorador Solar (rango referencial, sin preset)', fechaVerificacion: FECHA_VERIFICACION, estado: 'pendiente' },
];

// HSP mensual de Santiago con fuente (spec solar v7 §2, test S5).
const HSP_MENSUAL_SANTIAGO = Object.freeze({
  junio: 3.45, enero: 7.68,
  fuente: 'Explorador Solar',
  fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado',
});

// Panel de referencia v7 (spec §1/§4): 550 W, 2,58 m² (2.278 × 1.134 mm).
const POTENCIA_REFERENCIA_W = 550;
const AREA_PANEL_REFERENCIA_M2 = 2.58;

function opcionOtro(unidad) {
  return {
    valor: null, unidad: unidad, etiqueta: 'Otro valor',
    fuente: 'Valor manual del usuario (sin fuente estándar)',
    fechaVerificacion: FECHA_VERIFICACION, estado: 'pendiente',
  };
}

// Selector «Potencia nominal del panel»: exactamente 450, 475, 550, 555,
// 580, 600, 605, 610, 645, 650, 660 W + «Otro valor», en orden
// ascendente; por defecto 550 W (decisión 17). 400/500/560 NO son
// opciones. Cada opción: { valor, unidad, etiqueta, fuente,
// fechaVerificacion, estado }.
function potenciasEstandar() {
  const lista = POTENCIAS_W.map((w) => ({
    valor: w, unidad: 'W', etiqueta: w + ' W',
    fuente: FUENTE_POTENCIA[w],
    fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado',
    porDefecto: w === POTENCIA_POR_DEFECTO_W,
  }));
  lista.push(opcionOtro('W'));
  return lista;
}

// Voltajes de referencia del panel (decisión 19): { vmp, voc, modelo,
// fuente } o { sinRango: true, texto }. 660 W devuelve además vmpp/impp
// de Risen y NUNCA voc. Potencia desconocida o manual → sin rango.
function referenciaVoltajes(potenciaW) {
  const ref = REFERENCIAS_VOLTAJES[potenciaW];
  if (!ref) return { sinRango: true, texto: TEXTO_SIN_RANGO, modelo: null, fuente: null };
  return Object.assign({}, ref);
}

// HSP por comuna: { presets, rangosReferenciales }. Los presets son los
// cuatro verificados de la spec v7 §1; los rangos NO son presets.
function hspComunas() {
  return {
    presets: HSP_COMUNAS.map((c) => Object.assign({}, c)),
    rangosReferenciales: HSP_RANGOS_REFERENCIALES.map((c) => Object.assign({}, c)),
  };
}

// HSP mensual de Santiago (junio 3,45; enero 7,68), con fuente.
function hspMensualSantiago() {
  return Object.assign({}, HSP_MENSUAL_SANTIAGO);
}

// Baterías estándar en venta en Chile (ronda dibujos v2, 5 dic 2026;
// verificación por deep research con fuente y fecha; nada inventado).
// Campos: id, modelo (literal para el selector), quimica ('litio' |
// 'gel' | 'agm'), voltaje (V nominal de la unidad), clase (tensión de
// sistema nominal: 12/24/48 V), ah, energiaWh (nominal de la ficha =
// voltaje × Ah, salvo UP2500: 2.840 Wh según ficha solartex.cl),
// fuente, fechaVerificacion, estado. Regla de energía (consenso 2–0):
// la energía nominal instalada se calcula con el voltaje NOMINAL de la
// unidad (51,2 V), no con el de clase (48 V): 3 × Fidus = 15.360 Wh.
// Growatt Hope 5.0L-B1 NO está en la lista: solo se verificó 5,0 kWh,
// sin V ni Ah (pendiente, §4.1). Celdas de 2 V quedan fuera (uso
// industrial/telecom).
const BATERIAS = [
  // Litio LiFePO4
  { id: 'PYLON_US5000', modelo: 'Pylontech US5000', quimica: 'litio', voltaje: 48, clase: 48, ah: 100, energiaWh: 4800, fuente: 'Pylontech US5000, 48 V 100 Ah 4,8 kWh (solartex.cl / ficha Pylontech)', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado', porDefecto: true },
  { id: 'PYLON_UP5000', modelo: 'Pylontech UP5000', quimica: 'litio', voltaje: 48, clase: 48, ah: 100, energiaWh: 4800, fuente: 'Pylontech UP5000, 48 V 100 Ah, 4.800 Wh nominales / 4.560 Wh utilizables (solartex.cl)', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' },
  { id: 'PYLON_FIDUS', modelo: 'Pylontech Fidus', quimica: 'litio', voltaje: 51.2, clase: 48, ah: 100, energiaWh: 5120, fuente: 'Pylontech Fidus, 51,2 V 100 Ah 5,12 kWh (solartex.cl)', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' },
  { id: 'PYLON_US2000C', modelo: 'Pylontech US2000C', quimica: 'litio', voltaje: 48, clase: 48, ah: 50, energiaWh: 2400, fuente: 'Pylontech US2000C, 48 V 50 Ah 2,4 kWh (ficha Pylontech)', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' },
  { id: 'PYLON_UP2500', modelo: 'Pylontech UP2500', quimica: 'litio', voltaje: 25.6, clase: 24, ah: 111, energiaWh: 2840, fuente: 'Pylontech UP2500, 24 V (25,6 V) 111 Ah, 2.840 Wh nominales / 2.550 Wh útiles (solares.cl)', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' },
  { id: 'DYNESS_DL50C', modelo: 'Dyness DL5.0C', quimica: 'litio', voltaje: 51.2, clase: 48, ah: 100, energiaWh: 5120, fuente: 'Dyness DL5.0C, 51,2 V 100 Ah 5,12 kWh (ficha Dyness)', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' },
  { id: 'AOKLY_ALFP48100', modelo: 'Aokly ALFP-48100', quimica: 'litio', voltaje: 51.2, clase: 48, ah: 100, energiaWh: 5120, fuente: 'Aokly ALFP-48100, 51,2 V 100 Ah 5,12 kWh, 6.000 ciclos al 80 % DoD (ficha Aokly)', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' },
  { id: 'NIMAC_48_100', modelo: 'NIMAC 48 V 100 Ah', quimica: 'litio', voltaje: 48, clase: 48, ah: 100, energiaWh: 4800, fuente: 'NIMAC, 48 V 100 Ah 4,8 kWh (venta Chile)', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' },
  { id: 'NIMAC_24_100', modelo: 'NIMAC 25,6 V 100 Ah', quimica: 'litio', voltaje: 25.6, clase: 24, ah: 100, energiaWh: 2560, fuente: 'NIMAC NM25.6-100ES01, 25,6 V 100 Ah 2,56 kWh (easy.cl)', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' },
  // Gel / AGM (ciclo profundo)
  { id: 'ULTRA_UCG200', modelo: 'Ultracell UCG 200-12 (gel)', quimica: 'gel', voltaje: 12, clase: 12, ah: 200, energiaWh: 2400, fuente: 'Ultracell UCG 200-12 gel, 12 V 200 Ah (venta Chile)', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' },
  { id: 'ULTRA_UC200', modelo: 'Ultracell UC200-12E (AGM)', quimica: 'agm', voltaje: 12, clase: 12, ah: 200, energiaWh: 2400, fuente: 'Ultracell UC200-12E AGM, 12 V 200 Ah (10 h) (venta Chile)', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' },
  { id: 'AOKLY_6GFM200', modelo: 'Aokly 6-GFM-200G (gel)', quimica: 'gel', voltaje: 12, clase: 12, ah: 200, energiaWh: 2400, fuente: 'Aokly 6-GFM-200G gel, 12 V 200 Ah (venta Chile)', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' },
  { id: 'KAISE_KBG200', modelo: 'Kaise KBG122000M8 (gel)', quimica: 'gel', voltaje: 12, clase: 12, ah: 200, energiaWh: 2400, fuente: 'Kaise KBG122000M8 gel, 12 V 200 Ah (venta Chile)', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' },
  { id: 'KAISE_KBL100', modelo: 'Kaise KBL121000 (AGM)', quimica: 'agm', voltaje: 12, clase: 12, ah: 100, energiaWh: 1200, fuente: 'Kaise KBL121000 AGM, 12 V 100 Ah (venta Chile)', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' },
  { id: 'KAISE_KBL150', modelo: 'Kaise KBL121500 (AGM)', quimica: 'agm', voltaje: 12, clase: 12, ah: 150, energiaWh: 1800, fuente: 'Kaise KBL121500 AGM, 12 V 150 Ah (venta Chile)', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' },
  { id: 'KAISE_KBL200', modelo: 'Kaise KBL122000 (AGM)', quimica: 'agm', voltaje: 12, clase: 12, ah: 200, energiaWh: 2400, fuente: 'Kaise KBL122000 AGM, 12 V 200 Ah (venta Chile)', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' },
  { id: 'KAISE_KBG100', modelo: 'Kaise KBG121000 (gel)', quimica: 'gel', voltaje: 12, clase: 12, ah: 100, energiaWh: 1200, fuente: 'Kaise KBG121000 gel, 12 V 100 Ah (venta Chile)', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' },
  { id: 'ULTRA_AGM100', modelo: 'Ultracell AGM 12 V 100 Ah', quimica: 'agm', voltaje: 12, clase: 12, ah: 100, energiaWh: 1200, fuente: 'Ultracell AGM, 12 V 100 Ah (venta Chile)', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' },
  { id: 'ULTRA_AGM150', modelo: 'Ultracell AGM 12 V 150 Ah', quimica: 'agm', voltaje: 12, clase: 12, ah: 150, energiaWh: 1800, fuente: 'Ultracell AGM, 12 V 150 Ah (venta Chile)', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' },
];

// Selector «Batería»: los 19 modelos verificados, en el orden del
// catálogo (litio primero, luego gel/AGM), + «Otra batería» al final.
// Cada opción: copia del modelo + etiqueta «Modelo — V, Ah, kWh».
function bateriasEstandar() {
  const lista = BATERIAS.map((b) => Object.assign({}, b, {
    etiqueta: b.modelo + ' — ' + String(b.voltaje).replace('.', ',') + ' V, ' + b.ah + ' Ah, ' + String(b.energiaWh / 1000).replace('.', ',') + ' kWh',
  }));
  lista.push({
    id: 'OTRA', modelo: 'Otra batería', quimica: null, voltaje: null, clase: null, ah: null, energiaWh: null,
    etiqueta: 'Otra batería (ingreso manual)',
    fuente: 'Valor manual del usuario (sin fuente estándar)',
    fechaVerificacion: FECHA_VERIFICACION, estado: 'pendiente',
  });
  return lista;
}

// DoD propuesto por química (consenso 2–0): 80 % litio, 50 % gel/AGM.
// Editable por el usuario (20–90 %).
function dodPorQuimica(quimica) {
  if (quimica === 'litio') return 80;
  if (quimica === 'gel' || quimica === 'agm') return 50;
  return 80;
}

const api = {
  FECHA_VERIFICACION: FECHA_VERIFICACION,
  POTENCIA_POR_DEFECTO_W: POTENCIA_POR_DEFECTO_W,
  POTENCIAS_W: POTENCIAS_W,
  POTENCIA_REFERENCIA_W: POTENCIA_REFERENCIA_W,
  AREA_PANEL_REFERENCIA_M2: AREA_PANEL_REFERENCIA_M2,
  TEXTO_SIN_RANGO: TEXTO_SIN_RANGO,
  HSP_MENSUAL_SANTIAGO: HSP_MENSUAL_SANTIAGO,
  potenciasEstandar: potenciasEstandar,
  referenciaVoltajes: referenciaVoltajes,
  hspComunas: hspComunas,
  hspMensualSantiago: hspMensualSantiago,
  BATERIAS: BATERIAS,
  bateriasEstandar: bateriasEstandar,
  dodPorQuimica: dodPorQuimica,
};

if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.MedidasSolar = api;

})();
