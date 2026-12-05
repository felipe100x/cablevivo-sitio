(function () {
// medidas-caida.js — Medidas estándar de la calculadora de caída de
// tensión (plan mejorado orden+3D, 5 dic 2026; decisiones 20, 24).
// Un módulo de datos por calculadora: tensiones por país y sistema,
// secciones y protecciones tienen fuentes, significado y ciclos de
// revisión distintos de los solares (medidas-solar.js).
// Cada opción guarda valor, unidad, fuente, fecha de verificación y
// estado ('verificado' solo con texto oficial leído; 'pendiente' en caso
// contrario). NO se inventa ninguna opción: lo no verificado queda como
// «Otro valor» con su campo manual.
// Usable en el navegador (window.MedidasCaida) y en Node (module.exports).
'use strict';

const FECHA_VERIFICACION = '2026-12-05';

// Tensiones nominales de red por país y sistema (V). Chile con fuente
// primaria (NCh Elect. 4/2003; Res. SEC 24.730/2018): verificado. Resto:
// verificado vía fuentes secundarias 5 dic 2026, texto oficial pendiente.
const TENSIONES = Object.freeze([
  Object.freeze({
    pais: 'chile', paisNombre: 'Chile', sistema: 'monofasico',
    valor: 220, unidad: 'V', etiqueta: '220 V (monofásico)',
    fuente: 'NCh Elect. 4/2003 cap. 5.3; Res. SEC N° 24.730/2018',
    fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado',
  }),
  Object.freeze({
    pais: 'chile', paisNombre: 'Chile', sistema: 'trifasico',
    valor: 380, unidad: 'V', etiqueta: '380 V entre fases (trifásico)',
    fuente: 'NCh Elect. 4/2003 cap. 5.3; Res. SEC N° 24.730/2018',
    fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado',
  }),
  Object.freeze({
    pais: 'espana', paisNombre: 'España', sistema: 'monofasico',
    valor: 230, unidad: 'V', etiqueta: '230 V (monofásico)',
    fuente: 'REBT (RD 842/2002), vía fuentes secundarias',
    fechaVerificacion: FECHA_VERIFICACION, estado: 'pendiente',
  }),
  Object.freeze({
    pais: 'espana', paisNombre: 'España', sistema: 'trifasico',
    valor: 400, unidad: 'V', etiqueta: '400 V entre fases (trifásico)',
    fuente: 'REBT (RD 842/2002), vía fuentes secundarias',
    fechaVerificacion: FECHA_VERIFICACION, estado: 'pendiente',
  }),
  Object.freeze({
    pais: 'eeuu', paisNombre: 'EE. UU.', sistema: 'monofasico',
    valor: 120, unidad: 'V', etiqueta: '120 V (monofásico)',
    fuente: 'NFPA 70 (NEC), tensiones residenciales habituales, vía fuentes secundarias',
    fechaVerificacion: FECHA_VERIFICACION, estado: 'pendiente',
  }),
  Object.freeze({
    pais: 'eeuu', paisNombre: 'EE. UU.', sistema: 'monofasico',
    valor: 240, unidad: 'V', etiqueta: '240 V (monofásico)',
    fuente: 'NFPA 70 (NEC), tensiones residenciales habituales, vía fuentes secundarias',
    fechaVerificacion: FECHA_VERIFICACION, estado: 'pendiente',
  }),
  Object.freeze({
    pais: 'eeuu', paisNombre: 'EE. UU.', sistema: 'trifasico',
    valor: 208, unidad: 'V', etiqueta: '208 V entre fases (trifásico)',
    fuente: 'NFPA 70 (NEC), vía fuentes secundarias',
    fechaVerificacion: FECHA_VERIFICACION, estado: 'pendiente',
  }),
  Object.freeze({
    pais: 'eeuu', paisNombre: 'EE. UU.', sistema: 'trifasico',
    valor: 480, unidad: 'V', etiqueta: '480 V entre fases (trifásico)',
    fuente: 'NFPA 70 (NEC), vía fuentes secundarias',
    fechaVerificacion: FECHA_VERIFICACION, estado: 'pendiente',
  }),
  Object.freeze({
    pais: 'mexico', paisNombre: 'México', sistema: 'monofasico',
    valor: 127, unidad: 'V', etiqueta: '127 V (monofásico)',
    fuente: 'NOM-001-SEDE-2012, vía fuentes secundarias',
    fechaVerificacion: FECHA_VERIFICACION, estado: 'pendiente',
  }),
  Object.freeze({
    pais: 'mexico', paisNombre: 'México', sistema: 'trifasico',
    valor: 220, unidad: 'V', etiqueta: '220 V entre fases (trifásico)',
    fuente: 'NOM-001-SEDE-2012, vía fuentes secundarias',
    fechaVerificacion: FECHA_VERIFICACION, estado: 'pendiente',
  }),
  Object.freeze({
    pais: 'argentina', paisNombre: 'Argentina', sistema: 'monofasico',
    valor: 220, unidad: 'V', etiqueta: '220 V (monofásico, valor histórico)',
    fuente: 'AEA 90364, vía fuentes secundarias',
    fechaVerificacion: FECHA_VERIFICACION, estado: 'pendiente',
  }),
  Object.freeze({
    pais: 'argentina', paisNombre: 'Argentina', sistema: 'monofasico',
    valor: 230, unidad: 'V', etiqueta: '230 V (monofásico, nominal actual)',
    fuente: 'AEA 90364, vía fuentes secundarias',
    fechaVerificacion: FECHA_VERIFICACION, estado: 'pendiente',
  }),
  Object.freeze({
    pais: 'argentina', paisNombre: 'Argentina', sistema: 'trifasico',
    valor: 380, unidad: 'V', etiqueta: '380 V entre fases (trifásico, valor histórico)',
    fuente: 'AEA 90364, vía fuentes secundarias',
    fechaVerificacion: FECHA_VERIFICACION, estado: 'pendiente',
  }),
  Object.freeze({
    pais: 'argentina', paisNombre: 'Argentina', sistema: 'trifasico',
    valor: 400, unidad: 'V', etiqueta: '400 V entre fases (trifásico, nominal actual)',
    fuente: 'AEA 90364, vía fuentes secundarias',
    fechaVerificacion: FECHA_VERIFICACION, estado: 'pendiente',
  }),
  Object.freeze({
    pais: 'peru', paisNombre: 'Perú', sistema: 'monofasico',
    valor: 220, unidad: 'V', etiqueta: '220 V (monofásico)',
    fuente: 'Código Nacional de Electricidad (CNE), vía fuentes secundarias',
    fechaVerificacion: FECHA_VERIFICACION, estado: 'pendiente',
  }),
  Object.freeze({
    pais: 'peru', paisNombre: 'Perú', sistema: 'trifasico',
    valor: 380, unidad: 'V', etiqueta: '380 V entre fases (trifásico)',
    fuente: 'Código Nacional de Electricidad (CNE), vía fuentes secundarias',
    fechaVerificacion: FECHA_VERIFICACION, estado: 'pendiente',
  }),
]);

// Países con tensión sugerida (para el botón «Usar tensión sugerida»).
// La función solo SUGIERE: nunca cambia la tensión por sí sola.
const PAISES_TENSION = Object.freeze([
  Object.freeze({ id: 'chile', nombre: 'Chile' }),
  Object.freeze({ id: 'espana', nombre: 'España' }),
  Object.freeze({ id: 'eeuu', nombre: 'EE. UU.' }),
  Object.freeze({ id: 'mexico', nombre: 'México' }),
  Object.freeze({ id: 'argentina', nombre: 'Argentina' }),
  Object.freeze({ id: 'peru', nombre: 'Perú' }),
  Object.freeze({ id: 'otro', nombre: 'Otro país' }),
]);

// Secciones estándar del selector (mm²). IEC 60228 / SEC Chile.
const SECCIONES = Object.freeze([
  Object.freeze({ valor: 1.5, unidad: 'mm²', etiqueta: '1,5', fuente: 'IEC 60228 / SEC Chile', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' }),
  Object.freeze({ valor: 2.5, unidad: 'mm²', etiqueta: '2,5', fuente: 'IEC 60228 / SEC Chile', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' }),
  Object.freeze({ valor: 4, unidad: 'mm²', etiqueta: '4', fuente: 'IEC 60228 / SEC Chile', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' }),
  Object.freeze({ valor: 6, unidad: 'mm²', etiqueta: '6', fuente: 'IEC 60228 / SEC Chile', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' }),
  Object.freeze({ valor: 10, unidad: 'mm²', etiqueta: '10', fuente: 'IEC 60228 / SEC Chile', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' }),
  Object.freeze({ valor: 16, unidad: 'mm²', etiqueta: '16', fuente: 'IEC 60228 / SEC Chile', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' }),
  Object.freeze({ valor: 25, unidad: 'mm²', etiqueta: '25', fuente: 'IEC 60228 / SEC Chile', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' }),
  Object.freeze({ valor: 35, unidad: 'mm²', etiqueta: '35', fuente: 'IEC 60228 / SEC Chile', fechaVerificacion: FECHA_VERIFICACION, estado: 'verificado' }),
]);

// Protecciones estándar en venta en Chile (dic 2026): termomagnéticos
// curva C 1P/2P/3P/4P y diferenciales 2P 30 mA, clase AC o A.
// Fuente: Tecnored, Diacon, EMAT Chile (plan §4.4). Son valores de venta,
// no una sugerencia de calibre para una instalación concreta: el usuario
// elige; la herramienta no sugiere el calibre.
const PROTECCIONES = Object.freeze({
  termomagnetico: Object.freeze({
    nombre: 'Termomagnético',
    unidad: 'A',
    valores: Object.freeze([6, 10, 16, 20, 25, 32, 40]),
    fuente: 'Schneider iC60N, Chint NXB-63H, Hyundai HGD63M, Steck (Tecnored, Diacon, EMAT Chile)',
    fechaVerificacion: FECHA_VERIFICACION, estado: 'pendiente',
  }),
  diferencial: Object.freeze({
    nombre: 'Diferencial',
    unidad: 'A',
    valores: Object.freeze([25, 40, 63]),
    sensibilidad: '30 mA',
    clase: 'AC o A',
    fuente: 'Schneider iID, Hyundai HRC63S, DLX (EMAT, Diacon)',
    fechaVerificacion: FECHA_VERIFICACION, estado: 'pendiente',
  }),
});

function tensionesPorPais(pais, sistema) {
  if (sistema !== 'monofasico' && sistema !== 'trifasico') {
    throw new Error('Sistema desconocido: ' + sistema);
  }
  return TENSIONES.filter((t) => t.pais === pais && t.sistema === sistema);
}

// Tensión sugerida para un país y sistema: la PRIMERA opción estándar
// (la habitual). Solo sugiere; el cambio ocurre solo si el usuario
// acepta «Usar tensión sugerida». 'otro' no tiene sugerencia.
function tensionSugerida(pais, sistema) {
  const lista = tensionesPorPais(pais, sistema);
  return lista.length > 0 ? lista[0] : null;
}

function seccionesEstandar() {
  return SECCIONES.slice();
}

function proteccionesEstandar(tipo) {
  const p = PROTECCIONES[tipo];
  if (!p) throw new Error('Protección desconocida: ' + tipo);
  return p;
}

// Etiqueta de un valor manual (aclaración del usuario, 5 dic 2026): todo
// valor escrito a mano se usa en el cálculo y queda marcado como manual,
// sin verificar contra estándar.
function etiquetaManual(valor, unidad) {
  return String(valor).replace('.', ',') + ' ' + unidad + ' (valor manual, sin verificar contra estándar)';
}

const api = {
  FECHA_VERIFICACION: FECHA_VERIFICACION,
  TENSIONES: TENSIONES,
  PAISES_TENSION: PAISES_TENSION,
  SECCIONES: SECCIONES,
  PROTECCIONES: PROTECCIONES,
  tensionesPorPais: tensionesPorPais,
  tensionSugerida: tensionSugerida,
  seccionesEstandar: seccionesEstandar,
  proteccionesEstandar: proteccionesEstandar,
  etiquetaManual: etiquetaManual,
};

if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.MedidasCaida = api;

})();
