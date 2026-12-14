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

// B3b (cacería de bugs 8 dic 2026): «1 paneles» → «1 panel». La UI y el
// diagrama usan este mismo texto para no duplicar la regla.
function textoPaneles(n) {
  return n === 1 ? '1 panel' : n + ' paneles';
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

// Promedio de boletas (auditoría 7 dic 2026; ronda 2, 8 dic 2026:
// separador inequívoco). Varios consumos mensuales (kWh/mes)
// separados SOLO por punto y coma o salto de línea. La coma es
// ÚNICAMENTE decimal («312,5» vale 312,5); nunca separa valores:
// «300, 280» ya no se lee como dos boletas (antes sí, y ahí estaba la
// ambigüedad: la coma era decimal y separador a la vez). Cada valor con
// coma decimal se convierte a punto. Los vacíos se ignoran. Un valor no
// numérico, con formato no válido o menor o igual que 0 lanza un error
// que nombra el valor. Vacío → null (sin promedio). Devuelve
// { valores, meses, promedio } (promedio redondeado a 1 decimal).
function promedioBoletas(texto) {
  const raw = String(texto === undefined || texto === null ? '' : texto).trim();
  if (raw === '') return null;
  const partes = raw.split(/[;\n]+/);
  const valores = [];
  for (const p of partes) {
    const t = String(p).trim();
    if (t === '') continue;
    // Un solo número, con punto o coma decimal; nada más. «312, 280»
    // tiene un espacio y dos números: no es un valor válido y se
    // informa como tal, en vez de partirlo en silencio.
    if (!/^\d+([.,]\d+)?$/.test(t)) {
      throw new Error('Consumo no válido en las boletas: «' + t + '». Usa solo números mayores que 0, separados por punto y coma; usa coma o punto para los decimales (por ejemplo, 312,5).');
    }
    const n = Number(t.replace(',', '.'));
    if (!Number.isFinite(n) || n <= 0) {
      throw new Error('Consumo no válido en las boletas: «' + t + '». Usa solo números mayores que 0, separados por punto y coma; usa coma o punto para los decimales (por ejemplo, 312,5).');
    }
    valores.push(n);
  }
  if (valores.length === 0) return null;
  const suma = valores.reduce(function (a, b) { return a + b; }, 0);
  return { valores: valores, meses: valores.length, promedio: redondear1(suma / valores.length) };
}

// Consumo estacional opcional (auditoría 7 dic 2026): el consumo de un mes
// de verano y el de un mes de invierno, que promedian en el consumo
// mensual. Faltando uno de los dos no hay promedio: devuelve null.
// Devuelve { verano, invierno, promedio } o null.
function promedioEstacional(verano, invierno) {
  const v = (verano === undefined || verano === null || String(verano).trim() === '') ? null : Number(String(verano).replace(',', '.'));
  const i = (invierno === undefined || invierno === null || String(invierno).trim() === '') ? null : Number(String(invierno).replace(',', '.'));
  if (v === null || i === null) return null;
  if (!Number.isFinite(v) || v <= 0) throw new Error('El consumo de verano debe ser un número mayor que 0.');
  if (!Number.isFinite(i) || i <= 0) throw new Error('El consumo de invierno debe ser un número mayor que 0.');
  return { verano: v, invierno: i, promedio: redondear1((v + i) / 2) };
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
  // B3 (cacería de bugs 8 dic 2026): HSP sin tope aceptaba 100 (un error
  // de tipeo: 57,3 en vez de 5,73) y devolvía 1 panel en silencio. Una
  // hora sol pico es una hora de sol a 1.000 W/m²: no puede pasar de 12
  // al día (en Chile el máximo ronda 8; Calama 7,91).
  if (hsp > 12) {
    throw new Error('las horas sol pico no pueden pasar de 12 al día: revisa el valor (en Chile el máximo ronda 8)');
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
  if (areaEstimada) {
    // La nota nombra la potencia elegida (14 dic 2026): con otro panel
    // no basta decir «referencia de 550 W», hay que decir que el área
    // supuesta no es la de tu panel.
    advertencias.push(potenciaW === POTENCIA_REFERENCIA_W
      ? TEXTO_TECHO_ESTIMADO
      : 'techo estimado con el área del panel de referencia de 550 W (2,58 m²), no con la de tu panel de ' + String(potenciaW).replace('.', ',') + ' W; usa el área de la ficha de tu modelo para un techo exacto');
  }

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
    // B3b (cacería de bugs 8 dic 2026): «1 paneles» → «1 panel».
    frase: 'Con estos datos, necesitas ' + textoPaneles(paneles) + ' de ' + potenciaW + ' W.',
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
// Presupuesto solar (auditoría de precios 7 dic 2026).
// Funciones puras ADITIVAS: no tocan S1–S10, baterías ni estimarInversor.
// ESTIMACIÓN educativa, no cotización: los precios son de referencia
// verificados en páginas abiertas el 7 dic 2026 (ver PRECIOS_REFERENCIA_SOLAR).
// Cuando el visitante no escribe un precio, se usa el de referencia y la
// partida lleva precioOrigen 'referencia' con su fuente y fecha; cuando lo
// edita, pasa a 'usuario'. Borrar un precio lo deja «sin precio» (null),
// NO $0. Lo que no se verificó queda sin precio con su motivo, nunca
// inventado. Mano de obra, despacho y tramitación TE4/SEC quedan FUERA
// del total (incluyeEnTotal false) con su nota explícita.
//
// Escalón del inversor (resuelto 8 dic 2026): el presupuesto sigue el
// escalón de estimarInversor (kWp ÷ ratio DC/AC 1,2, primer escalón
// comercial ≥ ese valor). Para el caso base (2,75 kWp) eso es 2,5 kW —
// el informe de precios §2.1 se equivocó al decir 3 kW («primer
// escalón ≥ kWp»), porque estimarInversor divide por 1,2 antes de
// buscar el escalón. Precio del escalón 2,5 kW verificado: Growatt MIN
// 2500TL-X2, $559.800 c/IVA, Enertik (página abierta 8 dic 2026; copia
// rastreada 24 oct 2026 — re-verificar al cotizar). El escalón de 3 kW
// conserva su precio verificado ($529.000, Growatt MIN 3000TL-X,
// Bramanic, 7 dic 2026) para los casos en que el motor lo recomiende
// (p. ej. 3,6 kWp). Otros escalones quedan sin precio; no se extrapola.
// ---------------------------------------------------------------------------

const VERSION_PRESUPUESTO_SOLAR = 2;
const FECHA_PRECIOS_SOLAR = '2026-12-07';
const DISCLAIMER_PRESUPUESTO_SOLAR = 'Estimación educativa, no cotización real. Los materiales, cantidades y precios deben verificarse para la instalación específica. No incluye necesariamente mano de obra, despacho ni otros costos.';

// Precios de referencia verificados el 7 dic 2026 (páginas abiertas;
// auditoria-correccion-total-precios-2026-12-07.md §2). `iva` dice el
// estado del IVA tal como lo publica la tienda: 'incluido' cuando la
// tienda lo declara o la variante neta es exactamente precio ÷ 1,19;
// 'no declarado' cuando la página no lo dice; 'calculado' cuando el
// precio publicado es neto y el valor con IVA se calculó (× 1,19).
const PRECIOS_REFERENCIA_SOLAR = {
  paneles: { precio: 107990, tienda: 'SolarBess', url: 'https://www.solarbess.cl/product/panel-solar-sunova-550w-24v-monocristalino-perc-144-media-celdas-sec', producto: 'Panel solar Sunova 550 W monocristalino PERC, media celda, 144 celdas, certificado SEC', iva: 'incluido' },
  inversor2_5kw: { precio: 559800, tienda: 'Enertik', url: 'https://enertik.com/cl/categoria/fotovoltaica/inversores-con-conexion-a-red/sin-backup/?shop_view=list', producto: 'Inversor on-grid Growatt MIN 2500TL-X2, monofásico, 2.500 W, 2 MPPT, con AFCI (serie MIN certificada SEC)', iva: 'incluido', fecha: '2026-10-24' },
  inversor3kw: { precio: 529000, tienda: 'Bramanic', url: 'https://bramanic.cl/categoria-producto/energia-solar-fotovoltaica/?shop_view=list&per_page=24', producto: 'Inversor on-grid Growatt MIN 3000TL-X, monofásico, 3.000 W, certificado SEC', iva: 'no declarado' },
  estructura: { precio: 86900, tienda: 'Bramanic', url: 'https://bramanic.cl/categoria-producto/energia-solar-fotovoltaica/?shop_view=list&per_page=24', producto: 'Kit coplanar Bramanic para 6 paneles (rieles de aluminio 240 cm, conectores terminal, unión placa y base fijo)', iva: 'no declarado' },
  termomagneticoAc: { precio: 4390, tienda: 'Galinea', url: 'https://galinea.cl/tienda/?query_type_polos=or&filter_polos=2-polos,4-polos', producto: 'Interruptor automático CNC 2P 16 A, curva C, 6 kA, riel DIN', iva: 'incluido' },
  diferencialAc: { precio: 19390, tienda: 'Sodimac', url: 'https://www.sodimac.cl/sodimac-cl/articulo/110263408/Interruptor-diferencial-25-A-Easy9/110263417', producto: 'Interruptor diferencial Schneider Electric Easy9 2P 25 A 30 mA tipo AC, ref. EZ9R34225', iva: 'incluido' },
  dpsDc: { precio: 16100, precioNeto: 13529, tienda: 'Enertik', url: 'https://enertik.com/cl/tienda/materiales-electricos/protecciones/corriente-continua/protector-contra-sobretensiones-500vcc-tomzn-fotovoltaico-2p-20-40ka-2026vers/', producto: 'Protector de sobretensiones TOMZN TOV1-PV, Tipo 2, 500 Vcc, 2P, In 20 kA / Imax 40 kA, riel DIN', iva: 'calculado' },
  cableSolar: { precio: 1160, tienda: 'Rielec', url: 'https://www.rielec.cl/electricidad2/energia-solar/cable-solar', producto: 'Cable solar genérico 1x4 mm² (negro $1.170/m; rojo $1.150/m)', iva: 'no declarado' },
  conectoresMc4: { precio: 1400, tienda: 'SolarBess', url: 'https://www.solarbess.cl/product/conector-mc4-hembra-y-macho-par', producto: 'Par MC4 hembra + macho, 1000 V DC, 25 A, IP67, para cable 2,5–6 mm²', iva: 'incluido' },
  baterias: { precio: 959990, tienda: 'Natura Energy', url: 'https://www.naturaenergy.cl/product/bateria-de-litio-100ah-5-12kwh-dyness-dl5-0c', producto: 'Batería de litio Dyness DL5.0C LiFePO4 5,12 kWh, 51,2 V, 100 Ah, ≥6.000 ciclos', iva: 'incluido' },
};

// Estructura coplanar Bramanic por cantidad de paneles (página abierta
// 7 dic 2026; IVA no declarado). Sin kit de 5 paneles: se usa el de 6.
// Más de 8 paneles: sin precio (lo define el instalador).
const ESTRUCTURA_COPLANAR_POR_PANELES = { 2: 33900, 4: 58900, 6: 86900, 8: 114900 };

// Inversor on-grid: solo los escalones de 2,5 kW (MIN 2500TL-X2,
// $559.800, Enertik) y 3 kW (MIN 3000TL-X, $529.000, Bramanic) tienen
// precio verificado. Otros escalones quedan sin precio; no se extrapola.
const PRECIOS_INVERSOR_POR_ESCALON_KW = { 2.5: 559800, 3: 529000 };

const AVISOS_PRESUPUESTO_SOLAR = [
  'Sin baterías: para bajar la boleta no hacen falta. Referencia si las quieres después: Dyness DL5.0C 5,12 kWh, $959.990 (Natura Energy, dic 2026); con batería el inversor debe ser híbrido, no el on-grid de este presupuesto.',
  'El presupuesto usa el Growatt MIN 2500TL-X2 (2,5 kW). El inversor Growatt MIC3000TL-X ($469.990) es más barato pero su certificación SEC venció el 31 dic 2025: no sirve para un TE4 nuevo.',
  'La estructura es coplanar (sigue el techo). Si tu techo es plano o necesita inclinación, el kit inclinado cuesta más: Bramanic inclinada 15–30° 8 paneles $157.900.',
];

// Primer escalón comercial mayor o igual que los kWp instalados; null si
// supera los 10 kW (requiere varios inversores o un equipo mayor).
// Compatibilidad: el presupuesto ya NO usa esta función; sigue el
// escalón de estimarInversor (kWp ÷ 1,2), resuelto 8 dic 2026.
function escalonPresupuesto(kwp) {
  for (var i = 0; i < ESCALONES_INVERSOR_KW.length; i++) {
    if (ESCALONES_INVERSOR_KW[i] >= kwp - 1e-9) return ESCALONES_INVERSOR_KW[i];
  }
  return null;
}

// Menor kit coplanar con capacidad mayor o igual que los paneles; null si
// son más de 8 (lo define el instalador).
function kitEstructura(paneles) {
  var capacidades = [2, 4, 6, 8];
  for (var i = 0; i < capacidades.length; i++) {
    if (capacidades[i] >= paneles) return capacidades[i];
  }
  return null;
}

var MESES_ES_CORTO = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
function textoPrecioReferenciaSolar(ref) {
  var mes = 'dic 2026';
  if (ref.fecha) {
    var partes = ref.fecha.split('-');
    if (partes.length === 3) mes = MESES_ES_CORTO[Number(partes[1]) - 1] + ' ' + partes[0];
  }
  return 'Precio de referencia, ' + ref.tienda + ', ' + mes + '; verifícalo al cotizar';
}

// Presupuesto solar de materiales.
// entradas: {
//   version (debe ser VERSION_PRESUPUESTO_SOLAR),
//   paneles (entero ≥ 1, obligatorio),
//   potenciaKWp (kWp instalados, obligatorio, > 0),
//   potenciaW (W del panel; por defecto 550: el precio de referencia es
//     del Sunova de 550 W; con otra potencia los paneles quedan sin precio),
//   precios (opcional: { id: valor }; undefined = referencia, '' = sin
//     precio, número = precio del usuario),
//   cantidades (opcional: { 'cable-solar': metros, 'conectores-mc4': pares,
//     baterias: unidades }; el resto de cantidades las fija el cálculo),
// }
// Devuelve { calculatorResult, priceCatalog, estimate } con la misma
// forma que calcularPresupuesto de caída. Las partidas con
// incluyeEnTotal false (mano de obra, despacho, tramitación TE4) se
// muestran sin precio y NO bloquean el total.
function calcularPresupuestoSolar(entradas) {
  if (!entradas || entradas.version !== VERSION_PRESUPUESTO_SOLAR) {
    throw new Error('Entradas de presupuesto solar no válidas: se requiere version ' + VERSION_PRESUPUESTO_SOLAR + '.');
  }
  var paneles = entradas.paneles;
  if (!Number.isInteger(paneles) || paneles < 1) {
    throw new Error('Paneles no válidos: debe ser un entero mayor o igual que 1.');
  }
  var potenciaKWp = entradas.potenciaKWp;
  if (typeof potenciaKWp !== 'number' || !Number.isFinite(potenciaKWp) || potenciaKWp <= 0) {
    throw new Error('Potencia instalada (kWp) no válida: debe ser un número mayor que 0.');
  }
  var potenciaW = entradas.potenciaW === undefined ? 550 : entradas.potenciaW;
  if (typeof potenciaW !== 'number' || !Number.isFinite(potenciaW) || potenciaW <= 0) {
    throw new Error('Potencia del panel (W) no válida: debe ser un número mayor que 0.');
  }
  var precios = entradas.precios || {};
  var cant = entradas.cantidades || {};
  // El escalón del inversor lo recomienda el motor (estimarInversor:
  // kWp ÷ 1,2, primer escalón comercial ≥ ese valor). NO se usa el
  // primer escalón ≥ kWp: para 2,75 kWp el motor dice 2,5 kW.
  var escalonKw = estimarInversor(potenciaKWp).escalonKw;
  var kit = kitEstructura(paneles);

  function precioEstado(valor, ref) {
    if (valor === undefined || valor === null) {
      if (ref) return { precio: ref.precio, estado: 'con-precio', origen: 'referencia', fuente: ref };
      return { precio: null, estado: 'sin-precio', origen: null, fuente: null };
    }
    if (valor === '') return { precio: null, estado: 'sin-precio', origen: null, fuente: null };
    var n = Number(valor);
    if (!Number.isFinite(n) || n < 0) return { precio: null, estado: 'precio-invalido', origen: null, fuente: null };
    return { precio: Math.round(n), estado: 'con-precio', origen: 'usuario', fuente: null };
  }
  function cantidadEntera(valor, defecto) {
    if (valor === undefined || valor === null) return { cantidad: defecto, estado: 'calculada' };
    if (valor === '') return { cantidad: null, estado: 'pendiente' };
    var n = Number(valor);
    if (!Number.isFinite(n) || n < 0 || Math.floor(n) !== n) throw new Error('Cantidad no válida: debe ser un entero mayor o igual que 0, o vacía (pendiente).');
    return { cantidad: n, estado: 'cantidad' };
  }
  function cantidadMetros(valor, defecto) {
    if (valor === undefined || valor === null) return { cantidad: defecto, estado: 'calculada' };
    if (valor === '') return { cantidad: null, estado: 'pendiente' };
    var n = Number(valor);
    if (!Number.isFinite(n) || n < 0) throw new Error('Cantidad no válida: debe ser un número mayor o igual que 0, o vacía (pendiente).');
    return { cantidad: Math.round(n * 10) / 10, estado: 'cantidad' };
  }
  function partida(def) {
    var pe = precioEstado(def.precioEntrada, def.ref);
    var refTxt = null;
    var fuenteTienda = null;
    var fuenteUrl = null;
    var fechaPrecio = null;
    if (pe.origen === 'referencia' && pe.fuente) {
      refTxt = textoPrecioReferenciaSolar(pe.fuente);
      fuenteTienda = pe.fuente.tienda;
      fuenteUrl = pe.fuente.url;
      fechaPrecio = pe.fuente.fecha || FECHA_PRECIOS_SOLAR;
    }
    var cantidad = def.cantidad;
    var cantidadEstado = def.cantidadEstado;
    var subtotal;
    if (cantidad === null) subtotal = null;
    else if (cantidad === 0) subtotal = 0;
    else subtotal = pe.precio === null ? null : Math.round(cantidad * pe.precio);
    var estado;
    if (cantidadEstado === 'pendiente') estado = 'pendiente';
    else if (cantidad === 0) estado = 'cantidad-cero';
    else if (pe.estado === 'precio-invalido') estado = 'precio-invalido';
    else if (pe.estado === 'sin-precio') estado = 'sin-precio';
    else estado = 'con-precio';
    return {
      id: def.id, tipo: def.tipo,
      material: def.material,
      especificacion: def.especificacion,
      hipotesis: !!def.hipotesis,
      hipotesisTexto: def.hipotesisTexto || null,
      cantidad: cantidad, cantidadEstado: cantidadEstado, unidad: def.unidad,
      metrosPorConductor: null, metrosTotales: null,
      precioUnitario: pe.precio, precioEstado: pe.estado, precioOrigen: pe.origen,
      fuenteTienda: fuenteTienda, fuenteUrl: fuenteUrl,
      fechaPrecio: fechaPrecio, textoReferencia: refTxt,
      notaReferencia: pe.origen === 'referencia' ? (def.notaReferencia || null) : null,
      motivoSinPrecio: pe.precio === null && pe.estado === 'sin-precio' ? (def.motivoSinPrecio || null) : null,
      incluyeEnTotal: def.incluyeEnTotal !== false,
      subtotal: subtotal,
      estado: estado,
    };
  }

  var partidas = [];
  // Paneles: el precio verificado es del Sunova de 550 W; con otra
  // potencia no hay referencia (el precio cambia con el modelo).
  var refPaneles = potenciaW === 550 ? PRECIOS_REFERENCIA_SOLAR.paneles : null;
  partidas.push(partida({
    id: 'paneles', tipo: 'paneles',
    material: 'Paneles solares ' + String(potenciaW).replace('.', ',') + ' W',
    especificacion: 'Sunova 550 W monocristalino PERC, media celda, 144 celdas, certificado SEC; Pmax 550 W, Voc 49,6 V, Isc 14,04 A, eficiencia 21,3 %',
    cantidad: paneles, cantidadEstado: 'calculada', unidad: 'panel',
    precioEntrada: precios.paneles, ref: refPaneles,
    motivoSinPrecio: potenciaW !== 550 ? 'Precio verificado solo para el panel Sunova de 550 W; con un panel de ' + String(potenciaW).replace('.', ',') + ' W el precio queda por verificar.' : null,
  }));
  // Inversor: el escalón lo recomienda el motor; solo 2,5 kW y 3 kW
  // tienen precio verificado (2,5 kW: MIN 2500TL-X2, Enertik; 3 kW:
  // MIN 3000TL-X, Bramanic).
  var refInversorPorEscalon = { 2.5: PRECIOS_REFERENCIA_SOLAR.inversor2_5kw, 3: PRECIOS_REFERENCIA_SOLAR.inversor3kw };
  var refInversor = escalonKw !== null && PRECIOS_INVERSOR_POR_ESCALON_KW[escalonKw] !== undefined
    ? Object.assign({}, refInversorPorEscalon[escalonKw], { precio: PRECIOS_INVERSOR_POR_ESCALON_KW[escalonKw] }) : null;
  partidas.push(partida({
    id: 'inversor', tipo: 'inversor',
    material: 'Inversor on-grid' + (escalonKw !== null ? ' ' + String(escalonKw).replace('.', ',') + ' kW' : ''),
    especificacion: escalonKw === 2.5
      ? 'Growatt MIN 2500TL-X2, monofásico, 2.500 W, 2 MPPT, con AFCI; PV máx. recomendada 3.750 W, rango MPPT 40–500 V, arranque 50 V (serie MIN certificada SEC)'
      : (escalonKw === 3
      ? 'Growatt MIN 3000TL-X, monofásico, 3.000 W, certificado SEC; PV máx. 4.200 W, 2 MPPT, rango MPPT 80–500 V, arranque 80 V'
      : (escalonKw === null
        ? 'La potencia supera los escalones comerciales habituales (hasta 10 kW): requiere varios inversores o un equipo de mayor potencia; lo define el instalador.'
        : 'Inversor on-grid, escalón de ' + String(escalonKw).replace('.', ',') + ' kW (modelo por definir)')),
    cantidad: 1, cantidadEstado: 'calculada', unidad: 'unidad',
    precioEntrada: precios.inversor, ref: refInversor,
    notaReferencia: escalonKw === 2.5 ? 'Precio con IVA (Enertik). Página abierta 8 dic 2026; la copia rastreada es del 24 oct 2026: re-verificar el precio al cotizar. El escalón sigue la estimación del motor (ratio DC/AC 1,2).'
      : (escalonKw === 3 ? 'Bramanic no declara si el precio incluye IVA. El escalón sigue la estimación del motor (ratio DC/AC 1,2).' : null),
    motivoSinPrecio: escalonKw === null
      ? 'La potencia supera los escalones comerciales habituales (hasta 10 kW); lo define el instalador.'
      : 'Solo los escalones de 2,5 kW (Growatt MIN 2500TL-X2, $559.800, Enertik) y 3 kW (Growatt MIN 3000TL-X, $529.000, Bramanic) tienen precio verificado; el escalón de ' + String(escalonKw).replace('.', ',') + ' kW queda por verificar.',
  }));
  // Estructura: menor kit coplanar con capacidad ≥ paneles.
  var refEstructura = kit !== null
    ? Object.assign({}, PRECIOS_REFERENCIA_SOLAR.estructura, { precio: ESTRUCTURA_COPLANAR_POR_PANELES[kit] }) : null;
  partidas.push(partida({
    id: 'estructura', tipo: 'estructura',
    material: 'Estructura de techo' + (kit !== null ? ' (kit coplanar de ' + kit + ' paneles)' : ''),
    especificacion: kit !== null
      ? 'Kit coplanar Bramanic para ' + kit + ' paneles (rieles de aluminio 240 cm, conectores terminal, unión placa y base fijo; paneles de hasta 115 cm de ancho)'
      : 'Bramanic publica kits coplanares hasta 8 paneles; más paneles se resuelven combinando kits o con estructura a medida, lo define el instalador.',
    cantidad: 1, cantidadEstado: 'calculada', unidad: 'kit',
    precioEntrada: precios.estructura, ref: refEstructura,
    notaReferencia: kit !== null ? 'Bramanic no declara si el precio incluye IVA. Estructura coplanar (sigue el techo).' : null,
    motivoSinPrecio: kit === null ? 'Bramanic publica kits coplanares hasta 8 paneles; más paneles se resuelven combinando kits o con estructura a medida, lo define el instalador.' : null,
  }));
  // Protecciones AC: referencias de precio, no recomendación de calibre.
  partidas.push(partida({
    id: 'termomagnetico-ac', tipo: 'proteccion',
    material: 'Termomagnético AC — por definir',
    especificacion: 'Cantidad y características las define el instalador; la herramienta no sugiere el calibre.',
    cantidad: 1, cantidadEstado: 'calculada', unidad: 'unidad',
    precioEntrada: precios['termomagnetico-ac'], ref: PRECIOS_REFERENCIA_SOLAR.termomagneticoAc,
    notaReferencia: 'Precio de referencia para un modelo común (CNC 2P 16 A); el calibre lo define el instalador.',
  }));
  partidas.push(partida({
    id: 'diferencial-ac', tipo: 'proteccion',
    material: 'Diferencial AC — por definir',
    especificacion: 'Cantidad y características las define el instalador; la herramienta no sugiere el calibre.',
    cantidad: 1, cantidadEstado: 'calculada', unidad: 'unidad',
    precioEntrada: precios['diferencial-ac'], ref: PRECIOS_REFERENCIA_SOLAR.diferencialAc,
    notaReferencia: 'Precio de referencia para un modelo común (Schneider Easy9 2x25 A 30 mA); el calibre lo define el instalador.',
  }));
  // Protección DC: DPS. Enertik publica el precio neto; el valor con IVA
  // se calculó (13.529,41 × 1,19 = 16.100).
  partidas.push(partida({
    id: 'dps-dc', tipo: 'proteccion',
    material: 'Protector de sobretensiones DC (DPS)',
    especificacion: 'TOMZN TOV1-PV, Tipo 2, 500 Vcc, 2P, In 20 kA / Imax 40 kA, riel DIN; 1 por string (caso base: 1 string de 5 paneles en serie, Voc 248 V < 500 Vcc)',
    cantidad: 1, cantidadEstado: 'calculada', unidad: 'unidad',
    precioEntrada: precios['dps-dc'], ref: PRECIOS_REFERENCIA_SOLAR.dpsDc,
    notaReferencia: 'Enertik publica el precio neto ($13.529); con IVA $16.100 (13.529,41 × 1,19).',
  }));
  // Cableado FV: 30 m por defecto editable (15 m negro + 15 m rojo).
  var ceCable = cantidadMetros(cant['cable-solar'], 30);
  var pCable = partida({
    id: 'cable-solar', tipo: 'cableado',
    material: 'Cable solar FV 4 mm²',
    especificacion: 'Cable solar genérico 1x4 mm²; 15 m negro + 15 m rojo (por defecto editable; en general, 2 × distancia techo–inversor)',
    cantidad: ceCable.cantidad, cantidadEstado: ceCable.estado, unidad: 'm',
    precioEntrada: precios['cable-solar'], ref: PRECIOS_REFERENCIA_SOLAR.cableSolar,
    notaReferencia: 'Promedio de negro $1.170/m y rojo $1.150/m. Rielec no declara el IVA; solo retiro en tienda física (Ovalle).',
  });
  partidas.push(pCable);
  // Conectores MC4: 2 pares (ida y vuelta del string).
  var ceMc4 = cantidadEntera(cant['conectores-mc4'], 2);
  partidas.push(partida({
    id: 'conectores-mc4', tipo: 'cableado',
    material: 'Conectores MC4',
    especificacion: 'Par MC4 hembra + macho, 1000 V DC, 25 A, IP67, para cable 2,5–6 mm²; 2 pares (ida y vuelta del string)',
    cantidad: ceMc4.cantidad, cantidadEstado: ceMc4.estado, unidad: 'par',
    precioEntrada: precios['conectores-mc4'], ref: PRECIOS_REFERENCIA_SOLAR.conectoresMc4,
  }));
  // Baterías: cantidad 0 por defecto (para bajar la boleta no hacen
  // falta). Precio de referencia solo si el visitante las pide.
  var ceBat = cantidadEntera(cant.baterias, 0);
  partidas.push(partida({
    id: 'baterias', tipo: 'baterias',
    material: 'Baterías (no incluidas)',
    especificacion: 'Para bajar la boleta no hacen falta; solo se suman si las pides. Referencia: Dyness DL5.0C LiFePO4 5,12 kWh, 51,2 V, 100 Ah, ≥6.000 ciclos. Con batería el inversor debe ser híbrido, no el on-grid de este presupuesto.',
    cantidad: ceBat.cantidad, cantidadEstado: ceBat.estado, unidad: 'unidad',
    precioEntrada: precios.baterias, ref: PRECIOS_REFERENCIA_SOLAR.baterias,
  }));
  // Fuera del total: mano de obra, despacho y tramitación TE4/SEC.
  // Sin precio verificado; se muestran con su motivo y NO bloquean el total.
  var fueraDelTotal = [
    { id: 'mano-obra', material: 'Mano de obra / instalación', especificacion: 'Instalación de los paneles y puesta en marcha.', motivo: 'No hay precio fijo publicado para instalar solo 5 paneles: depende del instalador, del terreno y de la comuna. Las referencias de sistema completo llave en mano no son mano de obra sola.' },
    { id: 'despacho', material: 'Despacho', especificacion: 'Traslado de los materiales a la obra.', motivo: 'Depende de comuna, peso y tienda; se calcula al pagar. Referencia: Construfer da despacho gratis en Santiago Norte sobre $100.000 de compra.' },
    { id: 'tramitacion-te4', material: 'Tramitación TE4 / SEC', especificacion: 'Declaración del sistema ante la SEC (TE4).', motivo: 'Va incluida en los kits llave en mano; como partida sola no se encontró precio publicado. Pendiente de cotizar con el instalador.' },
  ];
  for (var i = 0; i < fueraDelTotal.length; i++) {
    var f = fueraDelTotal[i];
    partidas.push(partida({
      id: f.id, tipo: 'sin-precio',
      material: f.material,
      especificacion: f.especificacion,
      cantidad: 1, cantidadEstado: 'calculada', unidad: 'servicio',
      precioEntrada: precios[f.id], ref: null,
      motivoSinPrecio: f.motivo,
      incluyeEnTotal: false,
    }));
  }

  var subtotalConPrecio = 0;
  var faltan = 0;
  var pendientes = 0;
  for (var j = 0; j < partidas.length; j++) {
    var p = partidas[j];
    if (!p.incluyeEnTotal) continue;
    if (p.estado === 'pendiente') { pendientes += 1; faltan += 1; continue; }
    if (p.estado === 'cantidad-cero') continue;
    if (p.subtotal === null) { faltan += 1; continue; }
    subtotalConPrecio += p.subtotal;
  }
  var total = faltan === 0 ? subtotalConPrecio : null;
  // Ronda 2, 8 dic 2026 (auditoría 2.ª pasada, ítem 12): un precio
  // editado en $0 baja el total en silencio. El total NO cambia (un $0
  // explícito sigue siendo $0); lo que cambia es que la UI advierte:
  // las partidas con precio $0 puesto por el usuario (cantidad > 0) se
  // listan en preciosEnCero para mostrar «$0: si ya tienes el material
  // déjalo, si no pon su precio».
  var preciosEnCero = [];
  for (var k = 0; k < partidas.length; k++) {
    var pk = partidas[k];
    if (pk.precioUnitario === 0 && pk.precioOrigen === 'usuario' && pk.cantidad !== null && pk.cantidad > 0) {
      preciosEnCero.push({ id: pk.id, material: pk.material });
    }
  }
  return {
    calculatorResult: { paneles: paneles, potenciaKWp: potenciaKWp, potenciaW: potenciaW, escalonKw: escalonKw, kitEstructura: kit },
    priceCatalog: { moneda: 'CLP', fecha: FECHA_PRECIOS_SOLAR, partidas: partidas.map(function (x) { return { id: x.id, precio: x.precioUnitario, origen: x.precioOrigen, fuente: x.fuenteTienda, url: x.fuenteUrl, fecha: x.fechaPrecio }; }) },
    estimate: {
      partidas: partidas,
      subtotalConPrecio: subtotalConPrecio,
      faltanPrecios: faltan,
      pendientes: pendientes,
      preciosEnCero: preciosEnCero,
      total: total,
      totalTexto: total === null
        ? 'Total incompleto: ' + (faltan === 1 ? 'falta 1 precio' : 'faltan ' + faltan + ' precios') + (pendientes > 0 ? ' (' + pendientes + ' con cantidad pendiente)' : '')
        : 'Total estimado de materiales: $' + total.toLocaleString('es-CL'),
      avisos: AVISOS_PRESUPUESTO_SOLAR.slice(),
      disclaimer: DISCLAIMER_PRESUPUESTO_SOLAR,
    },
  };
}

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
  textoPaneles: textoPaneles,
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
  // v8 (auditoría 7 dic 2026): promedio de boletas y consumo estacional.
  promedioBoletas: promedioBoletas,
  promedioEstacional: promedioEstacional,
  estimarSolar: estimarSolar,
  EFICIENCIA_INVERSOR: EFICIENCIA_INVERSOR,
  DIAS_AUTONOMIA_POR_DEFECTO: DIAS_AUTONOMIA_POR_DEFECTO,
  ESCALONES_INVERSOR_KW: ESCALONES_INVERSOR_KW,
  dimensionarBaterias: dimensionarBaterias,
  estimarInversor: estimarInversor,
  // Presupuesto solar (auditoría de precios 7 dic 2026).
  VERSION_PRESUPUESTO_SOLAR: VERSION_PRESUPUESTO_SOLAR,
  FECHA_PRECIOS_SOLAR: FECHA_PRECIOS_SOLAR,
  DISCLAIMER_PRESUPUESTO_SOLAR: DISCLAIMER_PRESUPUESTO_SOLAR,
  PRECIOS_REFERENCIA_SOLAR: PRECIOS_REFERENCIA_SOLAR,
  ESTRUCTURA_COPLANAR_POR_PANELES: ESTRUCTURA_COPLANAR_POR_PANELES,
  PRECIOS_INVERSOR_POR_ESCALON_KW: PRECIOS_INVERSOR_POR_ESCALON_KW,
  AVISOS_PRESUPUESTO_SOLAR: AVISOS_PRESUPUESTO_SOLAR,
  escalonPresupuesto: escalonPresupuesto,
  kitEstructura: kitEstructura,
  calcularPresupuestoSolar: calcularPresupuestoSolar,
};

if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.CalculadoraSolar = api;
