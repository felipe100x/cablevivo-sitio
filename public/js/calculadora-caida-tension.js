// calculadora-caida-tension-v8.js — Calculadora 1 del PLAN (CABLE VIVO), v8.
// Cambios v8 (rediseño web, 5 dic 2026): límites editables (veredictoTramo
// y seccionMinima aceptan el límite del tramo, por defecto 3 %; veredictoTotal
// acepta el límite total, por defecto 5 %); resistividad editable (args.rho
// anula la tabla); temperatura arbitraria 0–100 °C (rhoTemperatura interpola
// con la derivación IEC; 20 °C y 70 °C siguen dando EXACTAMENTE los valores
// de la tabla v6/v7). SIN cambios en ningún valor v7 con los parámetros por
// defecto: todos los tests v7 (22/0/1) siguen en verde sin tocarlos.
// Cambios v6 (deep research + delta v4, 5 dic 2026): convención ρ UNIFICADA y
// declarada en un solo lugar (ρ = 0,0172, redondeo de la derivada IEC 0,017241;
// valores a 70 °C derivados IEC 0,02063/0,03396, NO «de tabla»); cita
// 215.2(A)(2) en el criterio del alimentador; el criterio de ramal es
// recomendación NEC + criterio de diseño (el RIC N° 03 no se aplica a un
// ramal, punto 4.1; el circuito se rige por el RIC N° 10). Sin cambios en
// ningún cálculo: todos los valores esperados son los de v5.
// Cambios v4 (revisión final v3, 5 dic 2026): validación de entradas (N-P3):
// sistema desconocido lanza error (antes caía en monofásico en silencio) y
// se rechazan valores no positivos (U, I, L, S, P; cos φ en (0, 1]).
// Caída de tensión en un tramo de cable. JavaScript vanilla, sin dependencias.
// Usable en el navegador (window.CalculadoraCaidaTension) y en Node (module.exports).
//
// CONVENCIÓN DE REDONDEO (R-B6, corrección de la revisión delta v2):
// todos los cálculos se hacen con valores SIN redondear; el redondeo es SOLO
// al mostrar (1 decimal en V, % y A). Sumar valores ya redondeados cambia el
// resultado: B6 con 6 mm² da 3,4485 % → 3,4 % (no 3,5 %, que es lo que saldría
// de sumar 4,6 V redondeados + 3,0 V).
//
// RESISTIVIDADES (Ω·mm²/m) — valores DERIVADOS IEC (IEC 60028/60228: ρ20 y
//   coeficiente α), NO «de tabla» (deep research, 5 dic 2026). CONVENCIÓN
//   ÚNICA v6, declarada aquí y usada igual en el artículo, la calculadora y
//   los tests: cobre 20 °C 0,0172 (IEC 0,017241) · cobre 70 °C 0,0206
//   (derivado 0,02063 = 0,017241×(1+0,00393×50)) · aluminio 20 °C 0,0282
//   (IEC 0,028264) · aluminio 70 °C 0,0340 (derivado 0,03396 =
//   0,028264×(1+0,00403×50)). La tabla REBT da 0,021/0,033; esta pieza usa
//   la derivación IEC redondeada a 4 decimales. Con ρ IEC sin redondear el
//   arranque daría 55,2 V / 164,8 V (2,5 mm²) y 23,0 V / 197,0 V (6 mm²);
//   con la convención declarada (0,0172) da 55,0 V / 165,0 V y 22,9 V /
//   197,1 V. La diferencia es <0,3% y no cambia ningún veredicto: se mantiene
//   ρ = 0,0172 para no mover B8 (3,5740%) ni B6 (3,4%).
//   El PLAN §5 decía cobre 0,0207 a 70 °C: es un error de redondeo del PLAN;
//   0,02063 redondea a 0,0206, no a 0,0207.
//   ADVERTENCIA 70 °C (v6): todos los valores de ejemplo son a 20 °C; a 70 °C
//   la caída sube ~20% (test B9: 13,2 V en marcha y 65,9 V al arrancar con
//   2,5 mm²). Un cálculo de diseño usa la temperatura de trabajo, no 20 °C.
//
// FÓRMULAS (aproximación resistiva, sin reactancia; para estimar, no para
// dimensionar): monofásico ΔU = 2·L·I·ρ/S · trifásico ΔU = √3·L·I·ρ·cosφ/S.
// %ΔU = ΔU/U·100 · U_final = U − ΔU.
'use strict';

const SECCIONES_MM2 = [1.5, 2.5, 4, 6, 10, 16, 25, 35];

const RHO = {
  cobre: { 20: 0.0172, 70: 0.0206 },
  aluminio: { 20: 0.0282, 70: 0.0340 },
};

// Base IEC sin redondear + coeficiente α (IEC 60028/60228), SOLO para
// interpolar temperaturas distintas de 20 °C y 70 °C (v8). A 20 °C y 70 °C
// se devuelve SIEMPRE el valor de la tabla RHO (0,0172/0,0206 y
// 0,0282/0,0340), para no mover ningún valor v7: la interpolación a 70 °C
// daría 0,02063/0,03396, que redondean a lo mismo pero NO son idénticos.
const RHO_IEC_20 = { cobre: 0.017241, aluminio: 0.028264 };
const ALPHA = { cobre: 0.00393, aluminio: 0.00403 };

const LIMITES_DEFECTO = Object.freeze({ tramo: 3, total: 5 });

const TRAMOS = ['ramal', 'alimentador', 'subalimentador'];

// Caso precargado CIDES (§3.4 del artículo, v7): el cable de 80 m hasta la
// bomba es un CIRCUITO (ramal). El preset existe para que el test T5
// compruebe la configuración precargada en vez de llamar a veredictoTramo
// con 'ramal' escrito a mano (G7, delta v6).
const CASO_PRECARGADO_CIDES = Object.freeze({
  U: 220, sistema: 'monofasico', I: 10, L: 80, S: 2.5,
  material: 'cobre', tempC: 20, tramo: 'ramal',
});

function rho(material, tempC) {
  const porMaterial = RHO[material];
  if (!porMaterial) throw new Error('Material desconocido: ' + material);
  const valor = porMaterial[tempC];
  if (valor === undefined) throw new Error('Temperatura no soportada: ' + tempC + ' °C');
  return valor;
}

// Resistividad a cualquier temperatura de trabajo 0–100 °C (v8, opciones
// avanzadas de la calculadora). A 20 °C y 70 °C devuelve el valor de la
// tabla RHO (idéntico a v7); a otras temperaturas interpola con la
// derivación IEC: ρ(T) = ρ20_IEC · (1 + α·(T − 20)). Ejemplo: cobre a 40 °C
// → 0,017241 · (1 + 0,00393·20) ≈ 0,01860 Ω·mm²/m. Fuera de 0–100 °C, o con
// material desconocido, lanza error (la tabla rho() original sigue existiendo
// sin cambios para 20 °C y 70 °C).
function rhoTemperatura(material, tempC) {
  if (typeof tempC !== 'number' || !Number.isFinite(tempC) || tempC < 0 || tempC > 100) {
    throw new Error('Temperatura no soportada: ' + tempC + ' °C (rango 0–100 °C).');
  }
  if (tempC === 20 || tempC === 70) return rho(material, tempC);
  if (RHO_IEC_20[material] === undefined) throw new Error('Material desconocido: ' + material);
  return RHO_IEC_20[material] * (1 + ALPHA[material] * (tempC - 20));
}

function validarLimite(limite, nombre) {
  if (typeof limite !== 'number' || !Number.isFinite(limite) || limite <= 0 || limite > 100) {
    throw new Error('Límite no válido para ' + nombre + ': debe ser un número entre 0 (excluido) y 100.');
  }
}

// Corriente desde potencia activa. Monofásico I = P/(U·cosφ);
// trifásico I = P/(√3·U·cosφ). La potencia es eléctrica activa: si la placa
// indica potencia mecánica, dividir por el rendimiento antes de ingresar P,
// o usar la corriente de placa directamente.
// Validación (N-P3, v4): P y U deben ser positivos; cos φ debe estar en
// (0, 1]. Un sistema distinto de 'monofasico'/'trifasico' cae en monofásico
// solo si se declara así; cualquier otro valor lanza error.
function corrienteDesdePotencia(P, U, sistema, cosPhi) {
  if (cosPhi === undefined) cosPhi = 0.85;
  validarPositivo(P, 'potencia (P)');
  validarPositivo(U, 'tensión (U)');
  validarCosPhi(cosPhi);
  if (sistema === 'trifasico') return P / (Math.sqrt(3) * U * cosPhi);
  if (sistema === 'monofasico') return P / (U * cosPhi);
  throw new Error('Sistema desconocido: ' + sistema);
}

function validarPositivo(x, nombre) {
  if (typeof x !== 'number' || !Number.isFinite(x) || x <= 0) {
    throw new Error('Valor no válido para ' + nombre + ': debe ser un número mayor que 0.');
  }
}

function validarCosPhi(cosPhi) {
  if (typeof cosPhi !== 'number' || !Number.isFinite(cosPhi) || cosPhi <= 0 || cosPhi > 1) {
    throw new Error('cos φ no válido: debe estar entre 0 (excluido) y 1.');
  }
}

// Caída de tensión de un tramo. Devuelve valores SIN redondear:
// { dU, pct, uFinal }. L es longitud en un solo sentido (ida); en monofásico
// la fórmula duplica (factor 2). cos φ solo entra en trifásico.
// Validación (N-P3, v4): U, I, L y S deben ser mayores que 0; el sistema
// debe ser 'monofasico' o 'trifasico' (antes, cualquier otro valor caía en
// monofásico en silencio). cos φ se valida solo si se usa (trifásico).
function caidaTension(args) {
  const U = args.U;
  const sistema = args.sistema;
  const I = args.I;
  const L = args.L;
  const S = args.S;
  const material = args.material;
  const tempC = args.tempC;
  const cosPhi = args.cosPhi === undefined ? 0.85 : args.cosPhi;
  validarPositivo(U, 'tensión (U)');
  validarPositivo(I, 'corriente (I)');
  validarPositivo(L, 'longitud (L)');
  validarPositivo(S, 'sección (S)');
  if (sistema !== 'monofasico' && sistema !== 'trifasico') {
    throw new Error('Sistema desconocido: ' + sistema);
  }
  if (sistema === 'trifasico') validarCosPhi(cosPhi);
  // v8: args.rho (resistividad editable, opciones avanzadas) anula la tabla;
  // si no viene, se usa rhoTemperatura (tabla exacta a 20/70 °C, interpolada
  // en el resto del rango 0–100 °C). S acepta cualquier valor positivo, no
  // solo el selector (sección personalizada).
  let r;
  if (args.rho !== undefined && args.rho !== null && args.rho !== '') {
    const rhoNum = Number(args.rho);
    if (!Number.isFinite(rhoNum) || rhoNum <= 0) {
      throw new Error('Resistividad no válida: debe ser un número mayor que 0.');
    }
    r = rhoNum;
  } else {
    r = rhoTemperatura(material, tempC);
  }
  let dU;
  if (sistema === 'trifasico') {
    dU = (Math.sqrt(3) * L * I * r * cosPhi) / S;
  } else {
    dU = (2 * L * I * r) / S;
  }
  return { dU: dU, pct: (dU / U) * 100, uFinal: U - dU };
}

// Primera sección del selector que cumple %ΔU ≤ límite. Devuelve la sección
// en mm², o null si NINGUNA sección del selector cumple (ver test B8).
// Esta salida es solo por caída de tensión: NO verifica la corriente
// admisible (ampacidad) según RIC N° 03 / N° 04.
// v8: el límite es editable (por defecto 3 %); args.rho y tempC arbitraria
// se pasan tal cual a caidaTension.
function seccionMinima(args, limite) {
  if (limite === undefined) limite = LIMITES_DEFECTO.tramo;
  validarLimite(limite, 'límite del tramo');
  for (const S of SECCIONES_MM2) {
    const r = caidaTension({ U: args.U, sistema: args.sistema, I: args.I, L: args.L, S: S, material: args.material, tempC: args.tempC, cosPhi: args.cosPhi, rho: args.rho });
    if (r.pct <= limite) return S;
  }
  return null;
}

// Veredicto del 3 % para el tramo calculado. El criterio depende del tramo,
// por eso la calculadora PIDE la clasificación (corrección GPT delta v2):
//   ramal → recomendación NEC 2023, 210.19, Nota Informativa SIN NÚMERO
//     (inmediatamente antes de 210.19(A) General; verificado en texto primario
//     NFPA LiNK, 5 dic 2026; la v4 citaba erróneamente "210.19(A), Nota N.º 4"),
//     MÁS criterio de diseño. El RIC N° 03 NO se aplica a un ramal: su punto
//     4.1 excluye los conductores que forman parte de un circuito; el circuito
//     se rige por el RIC N° 10 (reencuadre v6, deep research 5 dic 2026).
//   alimentador / subalimentador → RIC N° 03, punto 5.1.3 (Chile, 3 %),
//     y recomendación NEC 2023, 215.2(A)(2), Nota Informativa N.º 2 (el 3 % del
//     alimentador se mide desde su fuente hasta el último dispositivo de
//     sobrecorriente del ramal).
// Sin tramo declarado no hay veredicto. Devuelve { cumple, criterio } o null.
function veredictoTramo(pct, tramo, limite) {
  if (!tramo || TRAMOS.indexOf(tramo) === -1) return null;
  if (limite === undefined) limite = LIMITES_DEFECTO.tramo;
  validarLimite(limite, 'límite del tramo');
  if (tramo === 'ramal') {
    return {
      cumple: pct <= limite,
      limite: limite,
      criterio: 'Recomendación NEC 2023, 210.19, Nota Informativa sin número antes de 210.19(A) (ramal, ' + limite + ' %), y criterio de diseño; no es una exigencia. El RIC N° 03 no se aplica a un ramal (punto 4.1).',
    };
  }
  return {
    cumple: pct <= limite,
    limite: limite,
    criterio: 'RIC N° 03, punto 5.1.3 (Chile, ' + limite + ' % en el alimentador/subalimentador); recomendación NEC 2023, 215.2(A)(2), Nota Informativa N.º 2 (no exigencia).',
  };
}

// Veredicto del 5 % total. Solo si se conocen AMBOS tramos y comparten la
// misma tensión nominal: la suma en voltios exige bases compatibles
// (corrección GPT delta v2). Sin el otro tramo, o con tensión distinta,
// NO se emite veredicto. Devuelve { cumple, dUTotal, pctTotal } o
// { cumple: null, razon }.
function veredictoTotal(dUTramo, dUOtro, U, UOtro, limiteTotal) {
  if (dUOtro === null || dUOtro === undefined) {
    return { cumple: null, razon: 'Falta la caída del otro tramo: el 5 % total requiere sumar alimentador + ramal.' };
  }
  if (UOtro !== undefined && UOtro !== U) {
    return { cumple: null, razon: 'Los tramos tienen tensiones nominales distintas; la suma en voltios no es comparable.' };
  }
  if (limiteTotal === undefined) limiteTotal = LIMITES_DEFECTO.total;
  validarLimite(limiteTotal, 'límite total');
  const dUTotal = dUTramo + dUOtro;
  const pctTotal = (dUTotal / U) * 100;
  // Criterio del 5 % total (G7, delta v6): es el criterio total del camino
  // evaluado (alimentador/subalimentador + ramal); no se presenta como
  // obligación del RIC N° 03 sobre el conductor del ramal.
  // v8: el límite total es editable (por defecto 5 %).
  return { cumple: pctTotal <= limiteTotal, dUTotal: dUTotal, pctTotal: pctTotal, razon: null, limite: limiteTotal, criterio: 'Criterio del ' + limiteTotal + ' % total del camino evaluado (alimentador/subalimentador + ramal); no es una obligación del RIC N° 03 sobre el conductor del ramal.' };
}

// Redondeo SOLO para mostrar. Regla: 1 decimal en general; 2 decimales
// cuando el valor es menor que 1 (si no, 0,69 V se mostraría como 0,7 V y
// 0,31 % como 0,3 %, y se pierde información). El cálculo siempre usa el
// valor crudo, sin redondear.
function round1(x) {
  return Math.round(x * 10) / 10;
}

function mostrar(x) {
  if (Math.abs(x) < 1) return Math.round(x * 100) / 100;
  return round1(x);
}

function mostrarPct(x) {
  if (Math.abs(x) < 1) return Math.round(x * 100) / 100;
  return round1(x);
}

const api = {
  CASO_PRECARGADO_CIDES: CASO_PRECARGADO_CIDES,
  SECCIONES_MM2: SECCIONES_MM2,
  RHO: RHO,
  LIMITES_DEFECTO: LIMITES_DEFECTO,
  TRAMOS: TRAMOS,
  rho: rho,
  rhoTemperatura: rhoTemperatura,
  corrienteDesdePotencia: corrienteDesdePotencia,
  caidaTension: caidaTension,
  seccionMinima: seccionMinima,
  veredictoTramo: veredictoTramo,
  veredictoTotal: veredictoTotal,
  round1: round1,
  mostrar: mostrar,
  mostrarPct: mostrarPct,
};

if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.CalculadoraCaidaTension = api;
