// calculadora-solar-v7.js — Calculadora 2 del PLAN (CABLE VIVO), v7.
// ¿Cuántos paneles solares necesito? Especificación cerrada v7, 5 dic 2026
// (especificacion-calculadora-solar-v7.md). NO se cambia ninguna fórmula
// ni ningún valor de la spec: este archivo solo la implementa.
// JavaScript vanilla, sin dependencias. Usable en el navegador
// (window.CalculadoraSolar) y en Node (module.exports).
// Mismo patrón que calculadora-caida-tension.js: funciones puras +
// 'use strict' + module.exports + window.
//
// FÓRMULAS (spec §3):
//   kWh/panel/mes = P(kW) × HSP × 30 × PR
//   HSP efectiva con margen = HSP × 0,92
//   paneles = techo(consumo / kWh por panel) (siempre hacia arriba)
//   kWp = paneles × P(kW)
//   techo = techo(paneles × A_panel) (m² enteros, hacia arriba)
//   kWh/mes del sistema = paneles × kWh por panel
//   paneles que caben = piso(techo_disponible / A_panel) (máximo teórico)
//
// CONVENCIÓN DE REDONDEO (igual que la Calculadora 1, R-B6): todos los
// cálculos se hacen con valores SIN redondear; el redondeo es SOLO al
// mostrar (1 decimal en kWh; 2 decimales en kWp; el techo en m² enteros,
// redondeado hacia arriba; los paneles siempre hacia arriba).
'use strict';

const DIAS_MES = 30;
const MARGEN_HSP = 0.92;
const PR_POR_DEFECTO = 0.80;
const AREA_PANEL_REFERENCIA_M2 = 2.58;
const POTENCIA_REFERENCIA_W = 550;
const TOPE_NET_BILLING_KW = 300;

const TEXTO_TECHO_ESTIMADO = 'techo estimado con el panel de referencia de 550 W (2,58 m²); usa el área de la ficha de tu modelo para un techo exacto';
const TEXTO_TOPE_NET_BILLING = 'supera el tope de Net Billing (300 kW por inmueble o instalación, Ley 21.118)';
const TEXTO_ORIENTACION = 'la generación real será menor que la calculada; simula tu techo en el Explorador Solar o PVGIS';
const TEXTO_TECHO_INSUFICIENTE = 'el techo no alcanza';
const TEXTO_ACLARACION_GENERACION = 'es un promedio mensual, no una garantía de generación ni de ahorro en pesos';

function validarPositivo(x, nombre) {
  if (typeof x !== 'number' || !Number.isFinite(x) || x <= 0) {
    throw new Error('Valor no válido para ' + nombre + ': debe ser un número mayor que 0.');
  }
}

function validarPR(pr) {
  if (typeof pr !== 'number' || !Number.isFinite(pr) || pr <= 0 || pr > 1) {
    throw new Error('Factor de rendimiento (PR) no válido: debe estar entre 0 (excluido) y 1.');
  }
}

// Generación de un panel: kWh/mes = P(kW) × HSP × 30 × PR.
// P_W en vatios; HSP en horas sol pico; PR factor 0–1 (por defecto 0,80).
function generacionPorPanel(P_W, hsp, pr) {
  if (pr === undefined) pr = PR_POR_DEFECTO;
  validarPositivo(P_W, 'potencia del panel (P)');
  validarPositivo(hsp, 'horas sol pico (HSP)');
  validarPR(pr);
  return (P_W / 1000) * hsp * DIAS_MES * pr;
}

// Paneles necesarios: techo(consumo / kWh por panel), siempre hacia arriba.
// Consumo 0 → error S6 (0 paneles no es un resultado válido).
function panelesNecesarios(consumo, kwhPorPanel) {
  if (typeof consumo !== 'number' || !Number.isFinite(consumo) || consumo <= 0) {
    throw new Error('ingresa tu consumo mensual en kWh');
  }
  validarPositivo(kwhPorPanel, 'generación por panel (kWh/panel)');
  return Math.ceil(consumo / kwhPorPanel);
}

// Potencia instalada en kWp: paneles × P(kW).
function potenciaInstalada(paneles, P_W) {
  if (typeof paneles !== 'number' || !Number.isFinite(paneles) || paneles < 1 || Math.floor(paneles) !== paneles) {
    throw new Error('Paneles no válidos: debe ser un entero mayor o igual que 1.');
  }
  validarPositivo(P_W, 'potencia del panel (P)');
  return (paneles * P_W) / 1000;
}

// Techo necesario en m² enteros, redondeado hacia arriba:
// techo(paneles × A_panel).
function techoNecesario(paneles, areaPanel) {
  if (typeof paneles !== 'number' || !Number.isFinite(paneles) || paneles < 1 || Math.floor(paneles) !== paneles) {
    throw new Error('Paneles no válidos: debe ser un entero mayor o igual que 1.');
  }
  validarPositivo(areaPanel, 'área del panel (A_panel)');
  return Math.ceil(paneles * areaPanel);
}

// Generación mensual estimada del sistema: paneles × kWh por panel.
function generacionSistema(paneles, kwhPorPanel) {
  if (typeof paneles !== 'number' || !Number.isFinite(paneles) || paneles < 1 || Math.floor(paneles) !== paneles) {
    throw new Error('Paneles no válidos: debe ser un entero mayor o igual que 1.');
  }
  validarPositivo(kwhPorPanel, 'generación por panel (kWh/panel)');
  return paneles * kwhPorPanel;
}

// Paneles que caben en un techo: piso(techo_disponible / A_panel).
// Máximo teórico: no descuenta geometría del techo, separaciones entre
// filas ni obstáculos.
function panelesQueCaben(techoDisponible, areaPanel) {
  if (typeof techoDisponible !== 'number' || !Number.isFinite(techoDisponible) || techoDisponible < 0) {
    throw new Error('Techo disponible no válido: debe ser un número mayor o igual que 0.');
  }
  validarPositivo(areaPanel, 'área del panel (A_panel)');
  return Math.floor(techoDisponible / areaPanel);
}

// Formato chileno para mostrar: coma decimal; 1 decimal en general,
// 2 decimales cuando |x| < 1 (misma convención que mostrar() del motor
// de caída de tensión).
function formatearNumero(x) {
  const n = Number(x);
  if (!Number.isFinite(n)) throw new Error('Valor no válido para mostrar: ' + x);
  return (Math.abs(n) < 1 ? n.toFixed(2) : n.toFixed(1)).replace('.', ',');
}

function redondear1(x) {
  return Math.round(x * 10) / 10;
}

function redondear2(x) {
  return Math.round(x * 100) / 100;
}

// Estimación completa (spec §1–§2).
// args: {
//   consumo (kWh/mes, obligatorio, > 0),
//   potenciaW (W, obligatorio, > 0; acepta cualquier valor positivo:
//     el selector ofrece estándares, «Otro valor» es manual),
//   hsp (horas sol pico, obligatoria, > 0),
//   pr (opcional, por defecto 0,80),
//   margen (opcional, por defecto true: HSP efectiva = HSP × 0,92),
//   areaPanel (opcional, m² de la ficha del modelo; si falta se usa
//     2,58 m² del panel de referencia de 550 W CON advertencia),
//   techoDisponible (opcional, m²),
//   orientacion (opcional: 'norte' | 'este' | 'oeste' | 'este u oeste' |
//     'sur' | 'no lo sé'; por defecto 'norte'),
//   comuna (opcional; 'Santiago' activa el rango estacional con fuente),
//   hspMensual (opcional: { junio, enero } para el rango estacional),
// }
// Errores S6 (sin resultado): consumo 0 o inválido → error de consumo;
// HSP 0 o vacía → error de HSP. Devuelve el resultado con advertencias
// visibles (nunca silenciosas): techo insuficiente (S9), tope Net
// Billing 300 kW (S8), orientación no óptima (sin corrección automática),
// techo estimado sin área de ficha (S10).
function estimarSolar(args) {
  if (!args || typeof args !== 'object') throw new Error('ingresa tu consumo mensual en kWh');
  const consumo = args.consumo;
  const potenciaW = args.potenciaW;
  const hsp = args.hsp;
  const pr = args.pr === undefined ? PR_POR_DEFECTO : args.pr;
  const margen = args.margen === undefined ? true : !!args.margen;
  const orientacion = args.orientacion === undefined ? 'norte' : args.orientacion;

  // S6: consumo 0 o inválido → error, sin resultado.
  if (typeof consumo !== 'number' || !Number.isFinite(consumo) || consumo <= 0) {
    throw new Error('ingresa tu consumo mensual en kWh');
  }
  // S6: HSP 0 o vacía → error, sin resultado.
  if (typeof hsp !== 'number' || !Number.isFinite(hsp) || hsp <= 0) {
    throw new Error('ingresa las horas sol pico de tu comuna (Explorador Solar)');
  }
  validarPositivo(potenciaW, 'potencia del panel (P)');
  validarPR(pr);

  // Área: la de la ficha del modelo si se ingresó; si no, la del panel
  // de referencia de 550 W (2,58 m²) CON advertencia (S10). Para otra
  // potencia NO se aplica 2,58 m² en silencio.
  const areaEstimada = args.areaPanel === undefined || args.areaPanel === null || args.areaPanel === '';
  const areaPanel = areaEstimada ? AREA_PANEL_REFERENCIA_M2 : Number(args.areaPanel);
  validarPositivo(areaPanel, 'área del panel (A_panel)');

  const hspEfectiva = margen ? hsp * MARGEN_HSP : hsp;
  const kwhSinMargen = generacionPorPanel(potenciaW, hsp, pr);
  const kwhConMargen = generacionPorPanel(potenciaW, hspEfectiva, pr);
  const kwhPorPanel = margen ? kwhConMargen : kwhSinMargen;
  const paneles = panelesNecesarios(consumo, kwhPorPanel);
  const potenciaKWp = potenciaInstalada(paneles, potenciaW);
  const techo = techoNecesario(paneles, areaPanel);
  const generacionMensual = generacionSistema(paneles, kwhPorPanel);

  const advertencias = [];
  if (areaEstimada) advertencias.push(TEXTO_TECHO_ESTIMADO);

  let caben = null;
  let energiaCubiertaTecho = null;
  if (args.techoDisponible !== undefined && args.techoDisponible !== null && args.techoDisponible !== '') {
    const techoDisponible = Number(args.techoDisponible);
    if (!Number.isFinite(techoDisponible) || techoDisponible < 0) {
      throw new Error('Techo disponible no válido: debe ser un número mayor o igual que 0.');
    }
    caben = panelesQueCaben(techoDisponible, areaPanel);
    energiaCubiertaTecho = generacionSistema(caben, kwhPorPanel);
    // S9: la calculadora NO recorta paneles en silencio: muestra los
    // necesarios y los que caben.
    if (techo > techoDisponible) {
      advertencias.push(
        TEXTO_TECHO_INSUFICIENTE + ': necesitas ' + techo + ' m² y tienes ' + String(techoDisponible).replace('.', ',') + ' m²; caben hasta ' + caben + ' paneles, según la forma del techo, que cubren ' + formatearNumero(energiaCubiertaTecho) + ' kWh/mes.'
      );
    }
  }

  // S8: tope Net Billing 300 kW por inmueble o instalación (Ley 21.118).
  if (potenciaKWp > TOPE_NET_BILLING_KW) advertencias.push(TEXTO_TOPE_NET_BILLING);

  // Orientación no óptima: advertencia SIN corrección automática (no
  // existe un factor universal con fuente).
  if (orientacion === 'sur' || orientacion === 'este' || orientacion === 'oeste' || orientacion === 'este u oeste') {
    advertencias.push(TEXTO_ORIENTACION);
  }

  // Rango estacional (spec §2): solo si la comuna tiene HSP mensual con
  // fuente. Santiago: junio 3,45 / enero 7,68 HSP (Explorador Solar).
  let estacional = null;
  const hspMensual = args.hspMensual || (args.comuna === 'Santiago'
    ? { junio: 3.45, enero: 7.68 } : null);
  if (hspMensual && typeof hspMensual.junio === 'number' && typeof hspMensual.enero === 'number') {
    estacional = {
      junio: generacionSistema(paneles, generacionPorPanel(potenciaW, hspMensual.junio, pr)),
      enero: generacionSistema(paneles, generacionPorPanel(potenciaW, hspMensual.enero, pr)),
      // Promedio anual con la HSP oficial (sin margen): S5, 5 paneles de
      // 550 W en Santiago → 5 × 75,636 = 378,2 kWh/mes.
      promedioAnual: generacionSistema(paneles, kwhSinMargen),
    };
  }

  return {
    consumo: consumo,
    potenciaW: potenciaW,
    hsp: hsp,
    hspEfectiva: hspEfectiva,
    pr: pr,
    margen: margen,
    kwhPorPanelSinMargen: kwhSinMargen,
    kwhPorPanelConMargen: kwhConMargen,
    kwhPorPanel: kwhPorPanel,
    paneles: paneles,
    potenciaKWp: potenciaKWp,
    techoNecesario: techo,
    areaPanel: areaPanel,
    areaEstimada: areaEstimada,
    generacionMensual: generacionMensual,
    techoDisponible: args.techoDisponible === undefined ? null : Number(args.techoDisponible),
    panelesQueCaben: caben,
    energiaCubiertaTecho: energiaCubiertaTecho,
    orientacion: orientacion,
    advertencias: advertencias,
    estacional: estacional,
    frase: 'Con estos datos, necesitas ' + paneles + ' paneles de ' + potenciaW + ' W.',
    aclaracionGeneracion: TEXTO_ACLARACION_GENERACION,
  };
}

const api = {
  DIAS_MES: DIAS_MES,
  MARGEN_HSP: MARGEN_HSP,
  PR_POR_DEFECTO: PR_POR_DEFECTO,
  AREA_PANEL_REFERENCIA_M2: AREA_PANEL_REFERENCIA_M2,
  POTENCIA_REFERENCIA_W: POTENCIA_REFERENCIA_W,
  TOPE_NET_BILLING_KW: TOPE_NET_BILLING_KW,
  TEXTO_TECHO_ESTIMADO: TEXTO_TECHO_ESTIMADO,
  TEXTO_TOPE_NET_BILLING: TEXTO_TOPE_NET_BILLING,
  TEXTO_ORIENTACION: TEXTO_ORIENTACION,
  TEXTO_TECHO_INSUFICIENTE: TEXTO_TECHO_INSUFICIENTE,
  generacionPorPanel: generacionPorPanel,
  panelesNecesarios: panelesNecesarios,
  potenciaInstalada: potenciaInstalada,
  techoNecesario: techoNecesario,
  generacionSistema: generacionSistema,
  panelesQueCaben: panelesQueCaben,
  formatearNumero: formatearNumero,
  redondear1: redondear1,
  redondear2: redondear2,
  estimarSolar: estimarSolar,
};

if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.CalculadoraSolar = api;
