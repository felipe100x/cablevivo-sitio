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

// ---------------------------------------------------------------------------
// Baterías e inversor (ronda dibujos v2, 5 dic 2026; consenso 2–0).
// Funciones puras ADITIVAS: no tocan S1–S10 ni ninguna fórmula v7.
// ESTIMACIÓN educativa, no diseño de instalación: no comprueba corrientes
// máximas de carga/descarga, BMS, compatibilidad con el inversor,
// cableado, protecciones ni temperatura. Instalador autorizado SEC, TE4.
//
// Fórmulas (consenso 2–0):
//   E_diaria = kWh/mes ÷ 30 (Wh/día)
//   bancoWh = E_diaria × días ÷ (DoD × eficiencia)  [Wh nominales]
//   ahReq = bancoWh ÷ V_sistema
//   enSerie = V_sistema ÷ V_clase  (entero exacto; V_clase = clase nominal
//     de la unidad: 48 V para unidades de 51,2 V; 24 V para 25,6 V)
//   ramas = techo(ahReq ÷ Ah_unidad)
//   total = enSerie × ramas
//   energía nominal instalada = total × V_nominal_unidad × Ah_unidad
//     (con el voltaje NOMINAL de la unidad, no el de clase: 3 × Fidus =
//     15.360 Wh, no 14.400 Wh)
//   energía útil = nominal instalada × DoD × eficiencia
//   autonomía real = energía útil ÷ E_diaria
// DoD por defecto: 80 % litio, 50 % gel/AGM (editable 20–90 %).
// Eficiencia del inversor: 0,90 fija y declarada.
// Autonomía: 1 día por defecto, 1–5 días paso 0,5.
// ---------------------------------------------------------------------------

const EFICIENCIA_INVERSOR = 0.90;
const DIAS_AUTONOMIA_POR_DEFECTO = 1;
const ESCALONES_INVERSOR_KW = [1.5, 2, 2.5, 3, 4, 5, 6, 8, 10];

function validarBateriaNumero(x, nombre) {
  if (typeof x !== 'number' || !Number.isFinite(x) || x <= 0) {
    throw new Error('Valor no válido para ' + nombre + ': debe ser un número mayor que 0.');
  }
}

// Dimensionamiento del banco de baterías.
// args: { consumoMensualKwh, diasAutonomia, dod (0–1), eficiencia (0–1),
//   voltajeSistema (12/24/48), voltajeUnidad (V nominal de la unidad),
//   voltajeClase (clase nominal para la serie: 12/24/48),
//   ahUnidad, energiaNominalUnidadWh (opcional; si falta, voltaje×Ah) }
// Para unidades manuales: voltajeClase = clase declarada por el usuario.
// Devuelve el dimensionamiento completo, con la sustitución en texto.
function dimensionarBaterias(args) {
  var consumo = args.consumoMensualKwh;
  var dias = args.diasAutonomia === undefined ? DIAS_AUTONOMIA_POR_DEFECTO : args.diasAutonomia;
  var dod = args.dod;
  var eficiencia = args.eficiencia === undefined ? EFICIENCIA_INVERSOR : args.eficiencia;
  var vSistema = args.voltajeSistema;
  var vUnidad = args.voltajeUnidad;
  var vClase = args.voltajeClase === undefined ? vUnidad : args.voltajeClase;
  var ahUnidad = args.ahUnidad;
  validarBateriaNumero(consumo, 'consumo mensual (kWh/mes)');
  validarBateriaNumero(dias, 'días de autonomía');
  if (typeof dod !== 'number' || !Number.isFinite(dod) || dod <= 0 || dod > 1) {
    throw new Error('Profundidad de descarga (DoD) no válida: debe estar entre 0 (excluido) y 1.');
  }
  if (typeof eficiencia !== 'number' || !Number.isFinite(eficiencia) || eficiencia <= 0 || eficiencia > 1) {
    throw new Error('Eficiencia del inversor no válida: debe estar entre 0 (excluido) y 1.');
  }
  validarBateriaNumero(vSistema, 'tensión del sistema (V)');
  validarBateriaNumero(vUnidad, 'tensión de la batería (V)');
  validarBateriaNumero(vClase, 'clase de tensión de la batería (V)');
  validarBateriaNumero(ahUnidad, 'capacidad de la batería (Ah)');
  // La serie debe ser entera exacta: V_sistema ÷ V_clase entero.
  var enSerieExacto = vSistema / vClase;
  var enSerie = Math.round(enSerieExacto);
  if (enSerie < 1 || Math.abs(enSerieExacto - enSerie) > 1e-9) {
    throw new Error('La tensión de la batería debe dividir exactamente la tensión del sistema (12, 24 o 48 V).');
  }
  var energiaDiariaWh = (consumo / DIAS_MES) * 1000;
  var bancoWh = energiaDiariaWh * dias / (dod * eficiencia);
  var ahReq = bancoWh / vSistema;
  var ramas = Math.ceil(ahReq / ahUnidad);
  var total = enSerie * ramas;
  var energiaNominalUnidadWh = args.energiaNominalUnidadWh !== undefined
    ? args.energiaNominalUnidadWh : vUnidad * ahUnidad;
  var energiaNominalInstaladaWh = total * energiaNominalUnidadWh;
  var energiaUtilWh = energiaNominalInstaladaWh * dod * eficiencia;
  var autonomiaRealDias = energiaUtilWh / energiaDiariaWh;
  return {
    consumoMensualKwh: consumo,
    energiaDiariaWh: energiaDiariaWh,
    diasAutonomia: dias,
    dod: dod,
    eficiencia: eficiencia,
    voltajeSistema: vSistema,
    voltajeUnidad: vUnidad,
    voltajeClase: vClase,
    ahUnidad: ahUnidad,
    bancoNominalWh: bancoWh,
    ahRequeridos: ahReq,
    enSerie: enSerie,
    ramas: ramas,
    total: total,
    configuracion: enSerie + 'S × ' + ramas + 'P',
    energiaNominalUnidadWh: energiaNominalUnidadWh,
    energiaNominalInstaladaWh: energiaNominalInstaladaWh,
    energiaUtilWh: energiaUtilWh,
    autonomiaRealDias: autonomiaRealDias,
  };
}

// Estimación del inversor (consenso 2–0).
//   porArreglo = kWp ÷ 1,2 (ratio DC/AC 1,2)
//   escalón = siguiente escalón comercial de la lista (1,5…10 kW)
//   con carga pico: porRespaldo = cargaPicoKw ÷ 0,8; se toma el mayor
//   tipo: 'hibrido' si hay baterías (opción a estudiar), 'on-grid' si no.
// Si porArreglo supera 10 kW (arreglos grandes, ej. 316 kWp), no hay
// escalón comercial en la lista: se devuelve el valor por arreglo y
// escalonKw = null, con nota de que requiere varios inversores o un
// equipo de mayor potencia (lo define el instalador).
// NO elige modelo comercial ni comprueba strings, MPPT ni compatibilidad.
function estimarInversor(kwp, opts) {
  opts = opts || {};
  validarBateriaNumero(kwp, 'potencia instalada (kWp)');
  var porArreglo = kwp / 1.2;
  var porRespaldo = null;
  if (opts.cargaPicoKw !== undefined && opts.cargaPicoKw !== null) {
    validarBateriaNumero(opts.cargaPicoKw, 'carga máxima simultánea (kW)');
    porRespaldo = opts.cargaPicoKw / 0.8;
  }
  var referencia = porRespaldo !== null ? Math.max(porArreglo, porRespaldo) : porArreglo;
  var escalon = null;
  for (var i = 0; i < ESCALONES_INVERSOR_KW.length; i++) {
    if (ESCALONES_INVERSOR_KW[i] >= referencia - 1e-9) { escalon = ESCALONES_INVERSOR_KW[i]; break; }
  }
  return {
    kwp: kwp,
    porArregloKw: porArreglo,
    porRespaldoKw: porRespaldo,
    referenciaKw: referencia,
    escalonKw: escalon,
    tipo: opts.conBaterias ? 'hibrido' : 'on-grid',
    notaEscalon: escalon === null
      ? 'La potencia supera los escalones comerciales habituales (hasta 10 kW): requiere varios inversores o un equipo de mayor potencia; lo define el instalador.'
      : null,
  };
}

// ---------------------------------------------------------------------------
// Cantidad elegida y cabida por geometría (ronda v3, 6 dic 2026; consenso
// 2–0, metodo-dibujo.md §7–§8). Funciones puras ADITIVAS: no tocan S1–S10
// ni ninguna fórmula v7. El panel de referencia es el JA Solar
// JAM72S30-550/MR de 550 W: 2278 × 1134 mm (1,13 × 2,28 m; 2,58 m²).
// La cabida es una ESTIMACIÓN con supuestos declarados de la calculadora
// (margen perimetral 0,30 m, separación 0,02 m), no una norma: no verifica
// estructura, orientación, sombras ni requisitos; no descuenta chimeneas
// ni otros obstáculos; en techos no rectangulares, usar la vertiente
// rectangular más grande.
//   columnas = piso((A − 2m + s) / (p + s))
//   filas    = piso((L − 2m + s) / (q + s))
//   caben    = columnas × filas
// Se evalúa en vertical (p=1,13, q=2,28) y en horizontal y se toma el
// máximo. Ejemplo: 6 × 4 m → 4 (4 en vertical, 4 en horizontal).
// ---------------------------------------------------------------------------

const PANEL_ANCHO_M = 1.13;
const PANEL_LARGO_M = 2.28;
const MARGEN_TECHO_M = 0.30;
const SEPARACION_PANEL_M = 0.02;

function panelesQueCabenGeometria(ancho, largo) {
  if (typeof ancho !== 'number' || typeof largo !== 'number' ||
      !Number.isFinite(ancho) || !Number.isFinite(largo) || ancho <= 0 || largo <= 0) return null;
  function caben(p, q) {
    const columnas = Math.floor((ancho - 2 * MARGEN_TECHO_M + SEPARACION_PANEL_M) / (p + SEPARACION_PANEL_M));
    const filas = Math.floor((largo - 2 * MARGEN_TECHO_M + SEPARACION_PANEL_M) / (q + SEPARACION_PANEL_M));
    return Math.max(0, columnas) * Math.max(0, filas);
  }
  const vertical = caben(PANEL_ANCHO_M, PANEL_LARGO_M);
  const horizontal = caben(PANEL_LARGO_M, PANEL_ANCHO_M);
  return { vertical: vertical, horizontal: horizontal, caben: Math.max(vertical, horizontal) };
}

// Deriva lo que depende de la cantidad ELEGIDA de paneles a partir del
// resultado de estimarSolar (que siempre trae los CALCULADOS). Recalcula
// kWp, techo necesario, generación mensual y rango estacional; el déficit
// es lo que falta para cubrir el consumo (0 si sobra). NO cambia el
// consumo, la cantidad calculada ni las baterías (dependen del consumo).
function derivarElegidos(d, elegidos) {
  if (!d || typeof d !== 'object') throw new Error('falta el resultado de estimarSolar');
  if (!Number.isInteger(elegidos) || elegidos < 1) throw new Error('la cantidad de paneles elegidos debe ser un entero mayor o igual que 1');
  const potenciaKWp = potenciaInstalada(elegidos, d.potenciaW);
  const techo = techoNecesario(elegidos, d.areaPanel);
  const generacionMensual = generacionSistema(elegidos, d.kwhPorPanel);
  const deficit = Math.max(0, d.consumo - generacionMensual);
  let estacional = null;
  if (d.estacional) {
    const factor = elegidos / d.paneles;
    estacional = {
      junio: d.estacional.junio * factor,
      enero: d.estacional.enero * factor,
      promedioAnual: d.estacional.promedioAnual * factor,
    };
  }
  return {
    paneles: elegidos,
    panelesCalculados: d.paneles,
    potenciaKWp: potenciaKWp,
    techoNecesario: techo,
    generacionMensual: generacionMensual,
    deficit: deficit,
    estacional: estacional,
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
  PANEL_ANCHO_M: PANEL_ANCHO_M,
  PANEL_LARGO_M: PANEL_LARGO_M,
  MARGEN_TECHO_M: MARGEN_TECHO_M,
  SEPARACION_PANEL_M: SEPARACION_PANEL_M,
  panelesQueCabenGeometria: panelesQueCabenGeometria,
  derivarElegidos: derivarElegidos,
  formatearNumero: formatearNumero,
  redondear1: redondear1,
  redondear2: redondear2,
  estimarSolar: estimarSolar,
  EFICIENCIA_INVERSOR: EFICIENCIA_INVERSOR,
  DIAS_AUTONOMIA_POR_DEFECTO: DIAS_AUTONOMIA_POR_DEFECTO,
  ESCALONES_INVERSOR_KW: ESCALONES_INVERSOR_KW,
  dimensionarBaterias: dimensionarBaterias,
  estimarInversor: estimarInversor,
};

if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.CalculadoraSolar = api;
