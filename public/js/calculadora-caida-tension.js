// calculadora-caida-tension-v8.js — Calculadora 1 del PLAN (CABLE VIVO), v8.
// Cambios v9 (plan mejorado botones y calculadora, 5 dic 2026): SIN tocar
// ninguna función v8 ni ningún valor esperado. Añade: formatearNumero /
// textoParaCopiar (A3), PERFILES_NORMA + evaluarNorma (F1.5/F2.1),
// formulaDetallada (F1.3), calcularPresupuesto (F2.2) y
// revisarSimulacion (F2.3). La UI vive en calculadora-ui.js.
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

// CORRIENTE ADMISIBLE (AMPACIDAD) — RIC N° 04, Tabla 4.4, cobre aislado,
// temperatura de servicio 70 °C, método B1, ambiente 30 °C (cables para
// tendido fijo: H07V, H07Z1, THWN, NYIFY y acometida). Valores en A por
// sección (mm²): 1,5→16 · 2,5→21 · 4→28 · 6→36 · 10→50 · 16→68 · 25→89 ·
// 35→110.
// Verificado 7 dic 2026 contra dos reproducciones independientes de la
// tabla del pliego (esnida.com/calculadora_ric, que reproduce las Tablas
// 4.1/4.4/4.6/4.7 del RIC N° 04, y la presentación del RIC 04 en
// academia.edu; bentz.cl confirma que la Tabla 4.4 es del RIC N° 04 de
// la SEC). Las dos coinciden en la columna B1 para todas las secciones
// del selector (la columna E difiere en 2,5 mm² entre reproducciones:
// 24 vs 25 A; por eso se usa B1 y no E).
// Solo cobre y solo secciones exactas del selector: para aluminio no hay
// tabla verificada en el repo (la Tabla 4.4 es de cobre) y para secciones
// fuera del selector no se interpola ni se inventa nada: sin dato no hay
// alerta. La admisible real depende del método de instalación (A1/B1/E)
// y de los factores de corrección (Tablas 4.6 y 4.7): la alerta es una
// referencia con el método declarado, no un veredicto de cumplimiento.
const AMPACIDAD_RIC04_B1_COBRE = Object.freeze({
  1.5: 16, 2.5: 21, 4: 28, 6: 36, 10: 50, 16: 68, 25: 89, 35: 110,
});
const AMPACIDAD_FUENTE = 'RIC N° 04, Tabla 4.4 (cobre aislado, 70 °C, método B1, 30 °C)';

// Alerta de ampacidad (auditoría 7 dic 2026): si la corriente de la carga
// (marcha, continua) supera la corriente admisible de referencia del
// conductor elegido, avisa. Devuelve null cuando no hay dato verificado
// (aluminio, sección fuera del selector) o la corriente no es válida:
// sin dato no hay alerta, nunca un valor inventado.
// Devuelve { admisible, supera, fuente } o null.
function alertaAmpacidad(args) {
  const I = args.I;
  const S = args.S;
  const material = args.material;
  if (material !== 'cobre') return null;
  if (typeof I !== 'number' || !Number.isFinite(I) || I <= 0) return null;
  const admisible = AMPACIDAD_RIC04_B1_COBRE[S];
  if (admisible === undefined) return null;
  return { admisible: admisible, supera: I > admisible, fuente: AMPACIDAD_FUENTE };
}

// Marcha vs. arranque (auditoría 7 dic 2026): el resultado muestra los DOS
// escenarios juntos, con las corrientes ingresadas por separado. La bomba
// falla al arrancar, no en marcha: 10 A en marcha → 209 V; 50 A al
// arrancar → 165 V (ejemplo, 50 A supuesta y explícita, C2s). args: los
// de caidaTension + Iarranque (opcional; vacío o ausente = solo marcha).
// Devuelve { marcha: { dU, pct, uFinal }, arranque: { dU, pct, uFinal, I } | null }.
function compararMarchaArranque(args) {
  const marcha = caidaTension(args);
  let arranque = null;
  const iArr = args.Iarranque;
  if (iArr !== undefined && iArr !== null && iArr !== '') {
    const n = Number(iArr);
    if (!Number.isFinite(n) || n <= 0) {
      throw new Error('Corriente de arranque no válida: debe ser un número mayor que 0.');
    }
    const r = caidaTension(Object.assign({}, args, { I: n }));
    arranque = { dU: r.dU, pct: r.pct, uFinal: r.uFinal, I: n };
  }
  return { marcha: marcha, arranque: arranque };
}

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
//   ramal → lenguaje llano primero («X % en el tramo (ramal), por criterio
//     de diseño; es una recomendación, no una exigencia») y origen después
//     (recomendación NEC 2023, 210.19, Nota Informativa SIN NÚMERO
//     inmediatamente antes de 210.19(A) General; verificado en texto primario
//     NFPA LiNK, 5 dic 2026; la v4 citaba erróneamente "210.19(A), Nota N.º 4").
//     4.1 excluye los conductores que forman parte de un circuito; el circuito
//     se rige por el RIC N° 10 (reencuadre v6, deep research 5 dic 2026).
//     El texto cita el RIC solo para excluirlo (punto 4.1) y nunca usa el
//     5.1.3 como fundamento (T1/T5).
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
      criterio: limite + ' % en el tramo (ramal), por criterio de diseño; es una recomendación, no una exigencia. Origen: NEC 2023, 210.19, Nota Informativa sin número antes de 210.19(A). El RIC N° 03 no se aplica a un ramal (punto 4.1).',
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

// ===== v9 — botones y calculadora (plan mejorado, 5 dic 2026) =====
// Añade, sin tocar ninguna función v8 ni ningún valor esperado:
// - formatearNumero / textoParaCopiar (A3: coma chilena, mismo
//   formateador que lo visible, con norma y veredicto).
// - PERFILES_NORMA + perfilNorma + evaluarNorma (F1.5/F2.1): solo Chile
//   y «Otro país» están activos en el selector; el resto de perfiles
//   existe como datos con estado pendiente e inactivos hasta leer el
//   texto oficial (ver revision-plan/verificacion-datos-2026-12-05.md).
// - formulaDetallada (F1.3): sustitución con valores actuales.
// - calcularPresupuesto (F2.2): estimación educativa, precios vacíos,
//   protecciones «por definir» (sin calibre sugerido).
// - revisarSimulacion (F2.3): guía reducida de caída de tensión; nunca
//   emite «tablero correcto» ni evalúa tableros/diferenciales.

// Formato chileno para mostrar: coma decimal; 1 decimal en general,
// 2 decimales cuando |x| < 1 (misma convención que mostrar()).
function formatearNumero(x) {
  const n = Number(x);
  if (!Number.isFinite(n)) throw new Error('Valor no válido para mostrar: ' + x);
  return (Math.abs(n) < 1 ? n.toFixed(2) : n.toFixed(1)).replace('.', ',');
}

// Resistividad para mostrar: hasta 4 decimales, sin ceros sobrantes.
function formatearRho(x) {
  return Number(x).toFixed(4).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',');
}

// B2 (cacería de bugs 8 dic 2026): la tensión que llega no puede ser
// negativa. Con valores extremos (corriente muy alta, largo muy grande)
// la caída supera la tensión de alimentación y uFinal sale ≤ 0: se
// muestra 0 V con la explicación, nunca un voltaje negativo. El motor
// sigue devolviendo el número crudo; esto es solo presentación.
function textoTensionQueLlega(uFinal) {
  if (typeof uFinal !== 'number' || !Number.isFinite(uFinal) || uFinal <= 0) {
    return '0 V (la caída supera la tensión de alimentación: con estos datos el equipo no arranca)';
  }
  return formatearNumero(uFinal) + ' V';
}

// Límite para mostrar: sin decimales sobrantes («3», «3,5»), igual que el
// veredicto visible («No cumple el 3% en el tramo»).
function formatearLimite(x) {
  return String(x).replace('.', ',');
}

// Texto de «Copiar resultado» (A3): EXACTAMENTE lo visible, con coma
// chilena, norma activa y veredicto. datos: { dU, pct, uFinal,
// veredicto: {cumple, limite}|null, norma: string,
// sMin: number|null }.
function textoParaCopiar(d) {
  let t = 'Caída de tensión: ' + formatearNumero(d.dU) + ' V (' + formatearNumero(d.pct) + '%), llegan ' + formatearNumero(d.uFinal) + ' V. ';
  if (d.veredicto) {
    t += (d.veredicto.cumple ? 'Cumple' : 'No cumple') + ' el ' + formatearLimite(d.veredicto.limite) + '% en el tramo. ';
  } else {
    t += 'Sin veredicto: declara el tramo. ';
  }
  t += 'Sección mínima: ' + (d.sMin === null || d.sMin === undefined ? 'ninguna del selector cumple' : formatearLimite(d.sMin) + ' mm²') + '. ';
  t += 'Norma: ' + d.norma + '.';
  return t;
}

// ---- Perfiles normativos (F1.5/F2.1) ----
// Estructura versionada, separada del motor de cálculo: cada perfil guarda
// país, identificador, documento y edición, tensiones sugeridas con su
// fuente, criterios por tramo y uso (cada uno con su propia fuente),
// condiciones y excepciones, carácter (obligatorio o recomendación),
// fuente primaria con apartado y URL, fecha de verificación y estado.
// estado: 'verificado' solo con texto oficial leído; 'pendiente' en caso
// contrario (verificado vía fuentes secundarias NO basta para publicar el
// perfil como validado). activo: solo los perfiles que el selector muestra.
// En fase 1 solo Chile + «Otro país». Sin «Latam». Colombia INACTIVO hasta
// leer la Res. 40284 de 2026 completa.
const VERSION_PERFILES_NORMA = 1;
const PERFILES_NORMA = Object.freeze([
  Object.freeze({
    id: 'chile', activo: true, pais: 'Chile',
    documento: 'Pliego Técnico Normativo RIC N°03',
    edicion: 'Res. Exenta N° 33.877 (2020), DS N°8/2019',
    vigencia: 'Vigente; confirmar en sec.cl',
    alcance: '3% por tramo en alimentadores y subalimentadores; 5% de caída total en el punto más desfavorable.',
    caracter: 'obligatorio',
    fuente: { apartado: '§5.1.3', url: 'https://www.sec.cl' },
    fechaVerificacion: '2026-12-05',
    estado: 'pendiente',
    notaEstado: 'NEC 2023, 210.19 verificado en el texto primario (NFPA LiNK, 5 dic 2026). El RIC N° 03 §4.1 excluye los conductores de circuito.',
    tensionSugerida: { valor: 220, texto: 'Tensión habitual en Chile: 220 V (monofásico) / 380 V (trifásico)' },
    criterios: Object.freeze([
      Object.freeze({ uso: 'tramo', tramo: 'alimentador', limiteTramo: 3, limiteTotal: 5, fuente: 'RIC N°03 §5.1.3 (sec.cl)', fuenteCorta: 'RIC N°03 §5.1.3', fuenteUrl: 'https://www.sec.cl', caracter: 'obligatorio' }),
      Object.freeze({ uso: 'tramo', tramo: 'subalimentador', limiteTramo: 3, limiteTotal: 5, fuente: 'RIC N°03 §5.1.3 (sec.cl)', fuenteCorta: 'RIC N°03 §5.1.3', fuenteUrl: 'https://www.sec.cl', caracter: 'obligatorio' }),
      Object.freeze({ uso: 'tramo', tramo: 'ramal', limiteTramo: 3, limiteTotal: 5, fuente: 'NEC 2023, 210.19, Nota Informativa sin número antes de 210.19(A) (recomendación, no exigencia); criterio de diseño. El RIC N°03 no se aplica a un ramal (punto 4.1).', fuenteCorta: 'NEC 2023, 210.19, Nota Informativa sin número antes de 210.19(A)', fuenteUrl: 'https://www.nfpa.org/codes-and-standards/nfpa-70-standard-development/70', caracter: 'recomendación' }),
    ]),
  }),
  Object.freeze({
    id: 'otro', activo: true, pais: 'Otro país',
    documento: 'Límites ingresados por el usuario',
    edicion: 'Sin edición normativa',
    vigencia: 'No aplica',
    alcance: 'El usuario fija sus propios límites; la herramienta no verifica ninguna norma.',
    caracter: 'referencia del usuario',
    fuente: { apartado: '—', url: '' },
    fechaVerificacion: '2026-12-05',
    estado: 'pendiente',
    notaEstado: 'Límite ingresado por el usuario; referencia normativa no verificada.',
    tensionSugerida: null,
    criterios: Object.freeze([]),
  }),
  Object.freeze({
    id: 'espana', activo: false, pais: 'España',
    documento: 'REBT (RD 842/2002)',
    edicion: 'Texto consolidado BOE-A-2002-18099',
    vigencia: 'Vigente; confirmar fecha de consulta del texto consolidado',
    alcance: 'Interior viviendas 3% (cualquier circuito); otras instalaciones interiores 3% alumbrado / 5% demás usos; industria con transformador propio 4,5% alumbrado / 6,5% demás usos. Derivación individual 0,5%/1%/1,5% según centralización; LGA 0,5%/1%.',
    caracter: 'obligatorio',
    fuente: { apartado: 'ITC-BT-19 §2.2.2 e ITC-BT-15 §3', url: 'https://www.boe.es/buscar/act.php?id=BOE-A-2002-18099' },
    fechaVerificacion: '2026-12-05',
    estado: 'pendiente',
    notaEstado: 'Verificado vía fuentes secundarias; texto oficial pendiente de lectura.',
    tensionSugerida: { valor: 230, texto: 'Tensión nominal en España: 230/400 V' },
    criterios: Object.freeze([
      Object.freeze({ uso: 'interior vivienda', tramo: 'ramal', limiteTramo: 3, limiteTotal: 5, fuente: 'REBT ITC-BT-19 §2.2.2', caracter: 'obligatorio' }),
      Object.freeze({ uso: 'interior, alumbrado', tramo: 'ramal', limiteTramo: 3, limiteTotal: 5, fuente: 'REBT ITC-BT-19 §2.2.2', caracter: 'obligatorio' }),
      Object.freeze({ uso: 'interior, demás usos', tramo: 'ramal', limiteTramo: 5, limiteTotal: 5, fuente: 'REBT ITC-BT-19 §2.2.2', caracter: 'obligatorio' }),
      Object.freeze({ uso: 'industria con transformador propio, alumbrado', tramo: 'ramal', limiteTramo: 4.5, limiteTotal: 6.5, fuente: 'REBT ITC-BT-19 §2.2.2', caracter: 'obligatorio' }),
      Object.freeze({ uso: 'industria con transformador propio, demás usos', tramo: 'ramal', limiteTramo: 6.5, limiteTotal: 6.5, fuente: 'REBT ITC-BT-19 §2.2.2', caracter: 'obligatorio' }),
      Object.freeze({ uso: 'derivación individual', tramo: 'alimentador', limiteTramo: 1, limiteTotal: 1, fuente: 'REBT ITC-BT-15 §3 (0,5%/1%/1,5% según centralización)', caracter: 'obligatorio' }),
    ]),
  }),
  Object.freeze({
    id: 'eeuu', activo: false, pais: 'EE. UU.',
    documento: 'NFPA 70 (NEC)',
    edicion: 'Edición por fijar antes de activar el perfil (2017/2020/2023/2026)',
    vigencia: 'Depende de la edición y de la adopción local',
    alcance: '3% circuito derivado y 5% total (alimentador + derivado) son notas informativas, NO exigibles (90.5(C)). Límites obligatorios solo donde una sección lo dice (p. ej. 647.4(D) y 695.7).',
    caracter: 'recomendación',
    fuente: { apartado: '2017/2020: 210.19(A) Nota N°4 y 215.2(A)(1) Nota N°2; 2023: 215.2(A)(2) Nota N°2', url: 'https://www.nfpa.org/codes-and-standards/nfpa-70-standard-development/70' },
    fechaVerificacion: '2026-12-05',
    estado: 'pendiente',
    notaEstado: 'Verificado vía fuentes secundarias; edición de referencia y texto oficial pendientes.',
    tensionSugerida: { valor: 120, texto: 'Tensiones habituales en EE. UU.: 120/240 V (residencial)' },
    criterios: Object.freeze([
      Object.freeze({ uso: 'circuito derivado', tramo: 'ramal', limiteTramo: 3, limiteTotal: 5, fuente: 'NEC 2023, 210.19, Nota Informativa (recomendación, no exigencia)', caracter: 'recomendación' }),
      Object.freeze({ uso: 'alimentador', tramo: 'alimentador', limiteTramo: 3, limiteTotal: 5, fuente: 'NEC 2023, 215.2(A)(2) Nota N°2 (recomendación, no exigencia)', caracter: 'recomendación' }),
    ]),
  }),
  Object.freeze({
    id: 'mexico', activo: false, pais: 'México',
    documento: 'NOM-001-SEDE-2012',
    edicion: 'DOF 29/11/2012',
    vigencia: 'Vigente; confirmar publicación oficial DOF y situación vigente',
    alcance: '3% circuito derivado y 3% alimentador; 5% total combinado. Carácter: nota informativa (límite de diseño, no obligatorio).',
    caracter: 'recomendación',
    fuente: { apartado: 'Art. 210-19 Nota 4 y 215-2 Nota 2', url: 'https://www.dof.gob.mx' },
    fechaVerificacion: '2026-12-05',
    estado: 'pendiente',
    notaEstado: 'Verificado vía fuentes secundarias (texto 2012, no 2005); publicación oficial pendiente.',
    tensionSugerida: { valor: 127, texto: 'Tensiones habituales en México: 127/220 V' },
    criterios: Object.freeze([
      Object.freeze({ uso: 'circuito derivado', tramo: 'ramal', limiteTramo: 3, limiteTotal: 5, fuente: 'NOM-001-SEDE-2012, art. 210-19 Nota 4', caracter: 'recomendación' }),
      Object.freeze({ uso: 'alimentador', tramo: 'alimentador', limiteTramo: 3, limiteTotal: 5, fuente: 'NOM-001-SEDE-2012, art. 215-2 Nota 2', caracter: 'recomendación' }),
    ]),
  }),
  Object.freeze({
    id: 'argentina', activo: false, pais: 'Argentina',
    documento: 'AEA 90364-7-771 ed. 2006 y AEA 90364-7-770 ed. 2017',
    edicion: '771 ed. 2006 (Corrigendum 2, junio 2007); 770 ed. 2017',
    vigencia: 'Vigente; confirmar texto autorizado y adopción por jurisdicción',
    alcance: '771.13 b): 3% circuitos terminales de iluminación; 5% en régimen y 15% en arranque solo para circuitos que alimentan únicamente motores. Seccionales ≤1% recomendado. 770 §770.15.6 (viviendas hasta 63 A): 3% iluminación y tomacorrientes, 5% otras cargas en régimen, 15% arranque.',
    caracter: 'obligatorio',
    fuente: { apartado: 'AEA 90364-7-771 cl. 771.13 b); AEA 90364-7-770 §770.15.6', url: '' },
    fechaVerificacion: '2026-12-05',
    estado: 'pendiente',
    notaEstado: 'Verificado vía fuentes secundarias; texto autorizado pendiente.',
    tensionSugerida: { valor: 220, texto: 'Tensiones nominales en Argentina: 220/380 V (actual 230/400 V)' },
    criterios: Object.freeze([
      Object.freeze({ uso: 'iluminación', tramo: 'ramal', limiteTramo: 3, limiteTotal: 5, fuente: 'AEA 90364-7-771 cl. 771.13 b)', caracter: 'obligatorio' }),
      Object.freeze({ uso: 'motores en régimen', tramo: 'ramal', limiteTramo: 5, limiteTotal: 5, fuente: 'AEA 90364-7-771 cl. 771.13 b)', caracter: 'obligatorio' }),
      Object.freeze({ uso: 'motores en arranque', tramo: 'ramal', limiteTramo: 15, limiteTotal: 15, fuente: 'AEA 90364-7-771 cl. 771.13 b) (solo circuitos que alimentan únicamente motores)', caracter: 'obligatorio' }),
    ]),
  }),
  Object.freeze({
    id: 'peru', activo: false, pais: 'Perú',
    documento: 'Código Nacional de Electricidad (CNE) — Utilización',
    edicion: 'R.M. N° 037-2006-MEM/DM',
    vigencia: 'Vigente; confirmar que no hay edición posterior a 2006 que cambie la regla',
    alcance: 'Alimentador ≤2,5%; circuito derivado ≤2,5%; total alimentador + derivados hasta la salida más alejada ≤4%.',
    caracter: 'obligatorio',
    fuente: { apartado: 'Regla 050-102', url: '' },
    fechaVerificacion: '2026-12-05',
    estado: 'pendiente',
    notaEstado: 'Verificado vía fuentes secundarias; documento oficial MINEM pendiente.',
    tensionSugerida: { valor: 220, texto: 'Tensiones habituales en Perú: 220/380 V' },
    criterios: Object.freeze([
      Object.freeze({ uso: 'alimentador', tramo: 'alimentador', limiteTramo: 2.5, limiteTotal: 4, fuente: 'CNE Utilización, Regla 050-102 (1)', caracter: 'obligatorio' }),
      Object.freeze({ uso: 'circuito derivado', tramo: 'ramal', limiteTramo: 2.5, limiteTotal: 4, fuente: 'CNE Utilización, Regla 050-102 (2)', caracter: 'obligatorio' }),
    ]),
  }),
  Object.freeze({
    id: 'colombia', activo: false, pais: 'Colombia',
    documento: 'RETIE, Res. 40284 de 2026',
    edicion: 'Resolución 40284 de 23 de junio de 2026, Diario Oficial 53.539, MinMinas',
    vigencia: 'Pendiente: leer la resolución completa (entrada en vigor, transición, ámbito)',
    alcance: 'Libro 3, Título 26, literal f: 3% en acometida (en el dispositivo de corte) y 5% en alimentadores y ramales a plena carga de diseño.',
    caracter: 'obligatorio',
    fuente: { apartado: 'Libro 3, Título 26, literal f', url: '' },
    fechaVerificacion: '2026-12-05',
    estado: 'pendiente',
    notaEstado: 'Verificado vía fuentes secundarias; TEXTO OFICIAL PENDIENTE. Perfil INACTIVO hasta leer la resolución completa.',
    tensionSugerida: null,
    criterios: Object.freeze([
      Object.freeze({ uso: 'acometida', tramo: 'alimentador', limiteTramo: 3, limiteTotal: 5, fuente: 'RETIE Res. 40284 de 2026, Libro 3, Título 26, literal f', caracter: 'obligatorio' }),
      Object.freeze({ uso: 'alimentadores y ramales', tramo: 'ramal', limiteTramo: 5, limiteTotal: 5, fuente: 'RETIE Res. 40284 de 2026, Libro 3, Título 26, literal f', caracter: 'obligatorio' }),
    ]),
  }),
]);

function perfilNorma(id) {
  const p = PERFILES_NORMA.find((x) => x.id === id);
  if (!p) throw new Error('Perfil normativo desconocido: ' + id);
  return p;
}

function perfilesActivos() {
  return PERFILES_NORMA.filter((p) => p.activo);
}

// Evaluador independiente (F1.5): compara solo criterios verificados y
// aplicables; si falta información devuelve «por verificar». Recibe el
// veredicto del motor (veredictoTramo) o null, y el tramo declarado.
// Devuelve { perfil, pais, documento, edicion, criterio, fuente, estado,
// nota } con estado 'cumple' | 'supera' | 'por verificar'.
function evaluarNorma(perfilId, veredicto, tramo) {
  const perfil = perfilNorma(perfilId);
  if (!perfil.activo) throw new Error('Perfil normativo no activo en el selector: ' + perfilId);
  const base = {
    perfil: perfil.id, pais: perfil.pais, documento: perfil.documento,
    edicion: perfil.edicion, alcance: perfil.alcance, vigencia: perfil.vigencia,
    fuente: perfil.fuente, estadoVerificacion: perfil.estado,
    notaEstado: perfil.notaEstado, fechaVerificacion: perfil.fechaVerificacion,
  };
  if (perfil.id === 'otro') {
    return Object.assign(base, {
      criterio: 'Límite ingresado por el usuario; referencia normativa no verificada.',
      fuenteTexto: 'Sin fuente normativa.',
      estado: 'por verificar',
      nota: 'Los límites los fija el usuario y son editables en «Límites y ajustes avanzados».',
    });
  }
  if (!veredicto) {
    return Object.assign(base, {
      criterio: 'Sin tramo declarado no hay criterio aplicable.',
      fuenteTexto: perfil.documento + ' ' + perfil.fuente.apartado,
      estado: 'por verificar',
      nota: 'Declara el tramo (ramal, alimentador o subalimentador) para ver el criterio que corresponde.',
    });
  }
  const crit = perfil.criterios.find((c) => c.tramo === tramo) || null;
  return Object.assign(base, {
    criterio: veredicto.criterio,
    fuenteTexto: crit ? crit.fuente : (perfil.documento + ' ' + perfil.fuente.apartado),
    // Fuente del CRITERIO aplicado por tramo (condición 2, 5 dic 2026): la
    // tarjeta de norma cita esta fuente, no siempre la del perfil. Ramal →
    // NEC 2023 210.19 (NFPA); alimentador/subalimentador → RIC N°03 §5.1.3
    // (sec.cl). Sin criterio por tramo, cae a la fuente del perfil.
    fuenteCorta: crit && crit.fuenteCorta ? crit.fuenteCorta : (perfil.documento + ' ' + perfil.fuente.apartado),
    fuenteUrl: crit && crit.fuenteUrl ? crit.fuenteUrl : perfil.fuente.url,
    estado: veredicto.cumple ? 'cumple' : 'supera',
    nota: 'Criterio aplicado: ' + formatearLimite(veredicto.limite) + '% en el tramo (' + tramo + '). El 3% de una norma no es el mismo criterio que el 3% de otra (tramo vs. total, obligatorio vs. recomendación).',
  });
}

// ---- Fórmula empleada (F1.3) ----
// Devuelve los datos del panel «Fórmula empleada» con los valores actuales
// sustituidos. args: los de caidaTension + { modo, P, dUOtro, UOtro,
// rhoManual (bool), rhoEfectiva, limiteTramo }. res: { dU, pct, uFinal }
// (valores SIN redondear). veredictoTotalRes: resultado de veredictoTotal
// o null. Precisión interna completa; redondeo solo al presentar.
function formulaDetallada(args, res, veredictoTotalRes) {
  const U = args.U;
  const sistema = args.sistema;
  const L = args.L;
  const S = args.S;
  const rhoEf = args.rhoEfectiva;
  const cosPhi = args.cosPhi === undefined ? 0.85 : args.cosPhi;
  // Valores de entrada: hasta 3 decimales, sin ceros sobrantes («10»,
  // «2,5», «11,765» para una corriente derivada de la potencia).
  const f = (x) => Number(x).toFixed(3).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',');
  const f3 = (x) => Number(x).toFixed(3).replace('.', ',');
  const tri = sistema === 'trifasico';
  const formulaBase = tri ? 'ΔU = √3·L·ρ·I·cosφ/S' : 'ΔU = 2·L·ρ·I/S';
  const factorTxt = tri ? '√3' : '2';
  const factorNum = tri ? Math.sqrt(3) : 2;
  const I = args.I;
  const numerador = factorNum * L * rhoEf * I * (tri ? cosPhi : 1);
  const numeradorTxt = tri
    ? '√3 × ' + f(L) + ' × ' + formatearRho(rhoEf) + ' × ' + f(I) + ' × ' + f(cosPhi) + ' = ' + f(numerador.toFixed(2)) + ' V·mm²'
    : '2 × ' + f(L) + ' × ' + formatearRho(rhoEf) + ' × ' + f(I) + ' = ' + f(numerador.toFixed(2)) + ' V·mm²';
  const sustitucion = 'ΔU = ' + factorTxt + ' × ' + f(L) + ' m × ' + formatearRho(rhoEf) + ' Ω·mm²/m × ' + f(I) + ' A' + (tri ? ' × ' + f(cosPhi) : '') + ' ÷ ' + f(S) + ' mm² = ' + f3(res.dU) + ' V ≈ ' + formatearNumero(res.dU) + ' V';
  const pasos = [
    'Caída % = ' + f3(res.dU) + ' ÷ ' + f(U) + ' × 100 ≈ ' + formatearNumero(res.pct) + ' %',
    'Tensión final = ' + f(U) + ' − ' + f3(res.dU) + ' ≈ ' + formatearNumero(res.uFinal) + ' V',
  ];
  let paso0 = null;
  if (args.modo === 'potencia') {
    const iTxt = tri
      ? 'I = P ÷ (√3 × U × cos φ) = ' + f(args.P) + ' ÷ (√3 × ' + f(U) + ' × ' + f(cosPhi) + ') = ' + f3(I) + ' A ≈ ' + formatearNumero(I) + ' A'
      : 'I = P ÷ (U × cos φ) = ' + f(args.P) + ' ÷ (' + f(U) + ' × ' + f(cosPhi) + ') = ' + f3(I) + ' A ≈ ' + formatearNumero(I) + ' A';
    paso0 = iTxt;
  }
  const terminos = [
    { s: 'U', d: 'tensión de alimentación (' + f(U) + ' V)' },
    { s: 'L', d: 'longitud de ida (' + f(L) + ' m); en monofásico el 2 cuenta ida y vuelta' },
    { s: 'ρ', d: 'resistividad del conductor (' + formatearRho(rhoEf) + ' Ω·mm²/m)' },
    { s: 'I', d: 'corriente (' + f(I) + ' A)' + (args.modo === 'potencia' ? ' derivada de la potencia (paso 0)' : '') },
    { s: 'S', d: 'sección del conductor (' + f(S) + ' mm²)' },
  ];
  if (tri) {
    terminos.push({ s: '√3', d: 'trifásico: relación entre tensión de línea y de fase' });
    terminos.push({ s: 'cos φ', d: 'factor de potencia (' + f(cosPhi) + '); entra en la fórmula trifásica y en la conversión desde potencia' });
  } else {
    terminos.push({ s: '2', d: 'ida y vuelta en monofásico' });
    terminos.push({ s: 'cos φ', d: 'factor de potencia (' + f(cosPhi) + '); en monofásico entra solo al calcular la corriente desde la potencia' });
  }
  let otroTramo = null;
  if (args.dUOtro !== undefined && args.dUOtro !== null && args.dUOtro !== '') {
    const dUOtro = Number(args.dUOtro);
    const uOtro = args.UOtro === undefined || args.UOtro === '' ? U : Number(args.UOtro);
    if (uOtro === U) {
      const pctOtro = (dUOtro / uOtro) * 100;
      otroTramo = {
        texto: 'Otro tramo: ' + formatearNumero(dUOtro) + ' V a ' + f(uOtro) + ' V = ' + formatearNumero(pctOtro) + ' %. Suma con el tramo calculado: ' + f3(res.dU) + ' V + ' + formatearNumero(dUOtro) + ' V = ' + (veredictoTotalRes && veredictoTotalRes.dUTotal !== undefined ? f3(veredictoTotalRes.dUTotal) + ' V ≈ ' + formatearNumero(veredictoTotalRes.dUTotal) + ' V (' + formatearNumero(veredictoTotalRes.pctTotal) + ' %)' : 'sin total (revisa los datos)') + '.',
        suma: veredictoTotalRes && veredictoTotalRes.dUTotal !== undefined ? veredictoTotalRes.dUTotal : null,
      };
    } else {
      otroTramo = {
        texto: 'Otro tramo: ' + formatearNumero(dUOtro) + ' V a ' + f(uOtro) + ' V (' + formatearNumero((dUOtro / uOtro) * 100) + ' %). Las tensiones nominales son distintas: los voltios de tramos con tensiones distintas NO se suman como si fueran equivalentes.',
        suma: null,
      };
    }
  }
  let rhoNota;
  if (args.rhoManual) {
    rhoNota = 'ρ personalizada por el usuario (' + formatearRho(rhoEf) + ' Ω·mm²/m). Se omite la corrección térmica automática.';
  } else {
    rhoNota = 'ρ de tabla con corrección térmica: ' + formatearRho(rhoEf) + ' Ω·mm²/m a ' + f(args.tempC) + ' °C (' + (args.material || 'cobre') + '). ρ_T = ρ_20·[1+α(T−20)]; α cobre 0,00393, aluminio 0,00403; ρ_20 cobre 0,017241, aluminio 0,028264 Ω·mm²/m.';
  }
  return {
    formulaBase: formulaBase,
    sustitucion: sustitucion,
    numerador: numeradorTxt,
    pasos: pasos,
    paso0: paso0,
    terminos: terminos,
    otroTramo: otroTramo,
    rhoNota: rhoNota,
    rhoManual: !!args.rhoManual,
    limitesModelo: 'Modelo resistivo: contempla solo la resistencia del conductor; omite reactancia y otros efectos. No es un cálculo completo de instalaciones de CA.',
  };
}

// ---- Presupuesto / estimación educativa (F2.2) ----
// Entradas versionadas (objeto, no argumentos sueltos: tres argumentos no
// contienen las hipótesis necesarias). Devuelve un objeto JSON puro:
// { calculatorResult, materialRules, priceCatalog, estimate }.
// Precios de referencia verificados (v2, auditoría 7 dic 2026): cuando el
// usuario no escribe un precio, se usa el de referencia y la partida
// lleva precioOrigen 'referencia' con su fuente y fecha; cuando lo edita,
// pasa a 'usuario'. Borrar un precio lo deja «sin precio» (null), NO $0.
// $0 solo cuenta si el usuario lo escribe. Protecciones «por definir»
// en calibre: el precio es de un modelo común de referencia, no una
// recomendación de calibre. Cantidad borrada = «pendiente», no cero.
const VERSION_PRESUPUESTO = 2;
const FECHA_PRECIOS_REFERENCIA = '2026-12-07';
const DISCLAIMER_PRESUPUESTO = 'Estimación educativa, no cotización real. Los materiales, cantidades y precios deben verificarse para la instalación específica. No incluye necesariamente mano de obra, despacho ni otros costos.';

// Precios de referencia verificados el 7 dic 2026 (páginas abiertas;
// auditoria-correccion-total-precios-2026-12-07.md §1). El cable se vende
// en rollos de 100 m: el precio por metro sale del rollo (rollo ÷ 100).
// Solo las secciones con precio verificado tienen referencia; el resto
// queda sin precio (nunca inventado).
const PRECIOS_REFERENCIA = {
  cablePorSeccion: {
    '2.5': { precio: 432, rollo: 43184, tienda: 'Sodimac', url: 'https://www.sodimac.cl/sodimac-cl/articulo/113214486/Cable-Libre-de-Halogenos-H07Z1-K-1x2,5-mm2-100-metro(s)-Rojo/113214489', producto: 'Cable libre de halógenos H07Z1-K 1x2,5 mm², cobre, 100 m, MADECO' },
    '4': { precio: 694, rollo: 69364, tienda: 'Sodimac', url: 'https://sodimac.falabella.com/sodimac-cl/product/131134957/Cable-libre-de-halogenos-H07Z1-K-4mm-verde-100-mt/131134963', producto: 'Cable libre de halógenos H07Z1-K 1x4 mm², cobre, 100 m, MADECO' },
    '6': { precio: 1012, rollo: 101213, tienda: 'Falabella', url: 'https://www.falabella.com/falabella-cl/product/129413430/cable-libre-de-halogenos-h07z1-k-1x6-mm2-verde-100-metros/129413431', producto: 'Cable libre de halógenos H07Z1-K 1x6 mm², cobre, 100 m, MADECO' },
  },
  conduit: { precio: 990, tienda: 'Construfer', url: 'https://www.construfer.cl/electrico/cables-y-conductores', producto: 'Tubo conduit 20 mm × 3 m, Hoffens, PVC naranjo' },
  accesorios: { precio: 12060, tienda: 'AguaClima y Construfer', url: 'https://www.aguaclima.cl/product-category/electricidad/distribucion/?add-to-cart=16708&product_count=60', producto: 'Kit orientativo: 29 coplas, 4 curvas 90°, 60 abrazaderas, 2 salidas de caja, 1 caja chuqui y 2 terminales (hipótesis para un tendido recto de 80 m con 4 curvas)' },
  termomagnetico: { precio: 4390, tienda: 'Galinea', url: 'https://galinea.cl/tienda/?query_type_polos=or&filter_polos=2-polos,4-polos', producto: 'Interruptor automático 2x16 A termomagnético, curva C, 6 kA, riel DIN, marca CNC' },
  diferencial: { precio: 19390, tienda: 'Sodimac', url: 'https://www.sodimac.cl/sodimac-cl/articulo/110263408/Interruptor-diferencial-25-A-Easy9/110263417', producto: 'Interruptor diferencial Schneider Electric Easy9 2P 25 A 30 mA tipo AC, ref. EZ9R34225' },
};

// Referencia de cable por sección (mm²): null si la sección no tiene
// precio verificado. La clave se normaliza a texto ('2.5', '4', '6').
function precioCableReferencia(seccion) {
  const clave = String(seccion);
  const ref = PRECIOS_REFERENCIA.cablePorSeccion[clave];
  return ref === undefined ? null : ref;
}

// Texto de origen que acompaña a cada precio de referencia en la fila.
function textoPrecioReferencia(ref) {
  return 'Precio de referencia, ' + ref.tienda + ', dic 2026; verifícalo al cotizar';
}

function calcularPresupuesto(entradas) {
  if (!entradas || entradas.version !== VERSION_PRESUPUESTO) {
    throw new Error('Entradas de presupuesto no válidas: se requiere version ' + VERSION_PRESUPUESTO + '.');
  }
  const sistema = entradas.sistema;
  if (sistema !== 'monofasico' && sistema !== 'trifasico') throw new Error('Sistema desconocido: ' + sistema);
  const L = entradas.L;
  const S = entradas.S;
  const material = entradas.material || 'cobre';
  validarPositivo(L, 'longitud (L)');
  validarPositivo(S, 'sección (S)');
  const reservaPct = entradas.reservaPct === undefined ? 10 : entradas.reservaPct;
  if (typeof reservaPct !== 'number' || !Number.isFinite(reservaPct) || reservaPct < 0 || reservaPct > 100) {
    throw new Error('Reserva no válida: debe ser un porcentaje entre 0 y 100.');
  }
  const largoTiraM = entradas.largoTiraM === undefined ? 3 : entradas.largoTiraM;
  validarPositivo(largoTiraM, 'largo de tira (conduit)');
  const conNeutro = sistema === 'monofasico' ? true : entradas.neutro !== false;
  // Hipótesis explícita prellenada (editable): monofásico 1 fase + 1 neutro
  // + 1 tierra; trifásico con neutro 3 + 1 + 1; sin neutro 3 + 0 + 1.
  const hipotesis = sistema === 'monofasico'
    ? { fase: 1, neutro: 1, tierra: 1 }
    : (conNeutro ? { fase: 3, neutro: 1, tierra: 1 } : { fase: 3, neutro: 0, tierra: 1 });
  const cant = entradas.cantidades || {};
  const secciones = entradas.secciones || {};
  const precios = entradas.precios || {};
  const factor = 1 + reservaPct / 100;
  const largoConReserva = L * factor;

  function cantidadEstado(valor, defecto) {
    if (valor === undefined || valor === null) return { cantidad: defecto, estado: 'hipotesis' };
    if (valor === '') return { cantidad: null, estado: 'pendiente' };
    const n = Number(valor);
    if (!Number.isFinite(n) || n < 0 || Math.floor(n) !== n) throw new Error('Cantidad no válida: debe ser un entero mayor o igual que 0, o vacía (pendiente).');
    return { cantidad: n, estado: 'cantidad' };
  }
  // Precio: valor del usuario > referencia verificada > sin precio.
  // valor undefined/null = no tocado: se usa la referencia si existe.
  // valor '' = borrado por el usuario: sin precio, NO vuelve a la
  // referencia en silencio. Número válido = precio del usuario.
  function precioEstado(valor, ref) {
    if (valor === undefined || valor === null) {
      if (ref) return { precio: ref.precio, estado: 'con-precio', origen: 'referencia', fuente: ref };
      return { precio: null, estado: 'sin-precio', origen: null, fuente: null };
    }
    if (valor === '') return { precio: null, estado: 'sin-precio', origen: null, fuente: null };
    const n = Number(valor);
    if (!Number.isFinite(n) || n < 0) return { precio: null, estado: 'precio-invalido', origen: null, fuente: null };
    return { precio: Math.round(n), estado: 'con-precio', origen: 'usuario', fuente: null };
  }
  function camposReferencia(pe) {
    if (pe.origen !== 'referencia' || !pe.fuente) return { fuenteTienda: null, fuenteUrl: null, fechaPrecio: null, textoReferencia: null };
    return { fuenteTienda: pe.fuente.tienda, fuenteUrl: pe.fuente.url, fechaPrecio: FECHA_PRECIOS_REFERENCIA, textoReferencia: textoPrecioReferencia(pe.fuente) };
  }

  const partidas = [];
  const conductores = [
    { id: 'fase', nombre: 'Cable fase', hilos: hipotesis.fase },
    { id: 'neutro', nombre: 'Cable neutro', hilos: hipotesis.neutro },
    { id: 'tierra', nombre: 'Cable tierra', hilos: hipotesis.tierra },
  ];
  for (const c of conductores) {
    const ce = cantidadEstado(cant[c.id], c.hilos);
    const sec = secciones[c.id] === undefined ? S : secciones[c.id];
    validarPositivo(sec, 'sección de ' + c.id);
    const refCable = precioCableReferencia(sec);
    const pe = precioEstado(precios[c.id], refCable);
    const metrosPorConductor = ce.cantidad === null ? null : Math.round(largoConReserva * 10) / 10;
    const metrosTotales = ce.cantidad === null ? null : Math.round(largoConReserva * ce.cantidad * 10) / 10;
    // Cantidad 0: la partida no existe en la estimación (subtotal $0, no
    // necesita precio). Cantidad borrada (null): «pendiente», no cero.
    const subtotal = ce.cantidad === null ? null : (ce.cantidad === 0 ? 0 : (pe.precio === null ? null : Math.round(metrosTotales * pe.precio)));
    partidas.push({
      id: c.id, tipo: 'conductor',
      material: 'Cable ' + material + ' ' + String(sec).replace('.', ',') + ' mm²',
      especificacion: c.nombre + ' — ' + (ce.cantidad === null ? 'cantidad pendiente' : ce.cantidad + (ce.cantidad === 1 ? ' conductor' : ' conductores') + ' × ' + String(L).replace('.', ',') + ' m de ida'),
      hipotesis: true,
      hipotesisTexto: 'Hipótesis — edítala según tu instalación: ' + hipotesis.fase + ' fase(s) + ' + hipotesis.neutro + ' neutro(s) + ' + hipotesis.tierra + ' tierra(s).',
      cantidad: ce.cantidad, cantidadEstado: ce.estado, unidad: 'm',
      metrosPorConductor: metrosPorConductor, metrosTotales: metrosTotales,
      seccion: sec, materialConductor: material,
      precioUnitario: pe.precio, precioEstado: pe.estado, precioOrigen: pe.origen,
      fuenteTienda: camposReferencia(pe).fuenteTienda, fuenteUrl: camposReferencia(pe).fuenteUrl,
      fechaPrecio: camposReferencia(pe).fechaPrecio, textoReferencia: camposReferencia(pe).textoReferencia,
      notaReferencia: null, precioRollo: refCable ? refCable.rollo : null,
      subtotal: subtotal,
      estado: ce.estado === 'pendiente' ? 'pendiente' : (ce.cantidad === 0 ? 'cantidad-cero' : (pe.estado === 'precio-invalido' ? 'precio-invalido' : (pe.estado === 'sin-precio' ? 'sin-precio' : 'con-precio'))),
    });
  }
  // Canalización: longitud con reserva convertida a unidades comerciales.
  const tiras = Math.ceil(largoConReserva / largoTiraM);
  const peConduit = precioEstado(precios.conduit, PRECIOS_REFERENCIA.conduit);
  const refConduit = camposReferencia(peConduit);
  partidas.push({
    id: 'conduit', tipo: 'canalizacion',
    material: 'Tubo conduit PVC 20 mm',
    especificacion: 'Recorrido ' + String(Math.round(largoConReserva * 10) / 10).replace('.', ',') + ' m con reserva del ' + String(reservaPct).replace('.', ',') + ' %, en tiras de ' + String(largoTiraM).replace('.', ',') + ' m',
    hipotesis: true,
    hipotesisTexto: 'Hipótesis — edítala según tu instalación: el largo de tira es editable.',
    cantidad: tiras, cantidadEstado: 'calculada', unidad: 'tira de ' + String(largoTiraM).replace('.', ',') + ' m',
    metrosPorConductor: null, metrosTotales: null,
    precioUnitario: peConduit.precio, precioEstado: peConduit.estado, precioOrigen: peConduit.origen,
    fuenteTienda: refConduit.fuenteTienda, fuenteUrl: refConduit.fuenteUrl,
    fechaPrecio: refConduit.fechaPrecio, textoReferencia: refConduit.textoReferencia,
    notaReferencia: null, precioRollo: null,
    subtotal: peConduit.precio === null ? null : Math.round(tiras * peConduit.precio),
    estado: peConduit.estado === 'precio-invalido' ? 'precio-invalido' : (peConduit.estado === 'sin-precio' ? 'sin-precio' : 'con-precio'),
  });
  // Accesorios: cantidad editable, no inferida solo desde la longitud.
  const ceAcc = cantidadEstado(cant.accesorios, 1);
  const peAcc = precioEstado(precios.accesorios, PRECIOS_REFERENCIA.accesorios);
  const refAcc = camposReferencia(peAcc);
  partidas.push({
    id: 'accesorios', tipo: 'accesorios',
    material: 'Kit de accesorios',
    especificacion: 'Uniones, curvas, abrazaderas, cajas y terminales (hipótesis; la cantidad no se infiere de la longitud)',
    hipotesis: true,
    hipotesisTexto: 'Hipótesis — edítala según tu instalación.',
    cantidad: ceAcc.cantidad, cantidadEstado: ceAcc.estado, unidad: 'kit',
    metrosPorConductor: null, metrosTotales: null,
    precioUnitario: peAcc.precio, precioEstado: peAcc.estado, precioOrigen: peAcc.origen,
    fuenteTienda: refAcc.fuenteTienda, fuenteUrl: refAcc.fuenteUrl,
    fechaPrecio: refAcc.fechaPrecio, textoReferencia: refAcc.textoReferencia,
    notaReferencia: peAcc.origen === 'referencia' ? 'Kit orientativo: 29 coplas, 4 curvas 90°, 60 abrazaderas, 2 salidas de caja, 1 caja chuqui y 2 terminales (hipótesis para un tendido recto de 80 m con 4 curvas; si el tubo trae campana, las coplas sobran y el kit baja $2.900).' : null,
    precioRollo: null,
    subtotal: ceAcc.cantidad === null ? null : (ceAcc.cantidad === 0 ? 0 : (peAcc.precio === null ? null : Math.round(ceAcc.cantidad * peAcc.precio))),
    estado: ceAcc.estado === 'pendiente' ? 'pendiente' : (ceAcc.cantidad === 0 ? 'cantidad-cero' : (peAcc.estado === 'precio-invalido' ? 'precio-invalido' : (peAcc.estado === 'sin-precio' ? 'sin-precio' : 'con-precio'))),
  });
  // Protecciones: partidas «por definir» en calibre, con precio de
  // referencia de un modelo común (no recomendación de calibre).
  for (const prot of [
    { id: 'termomagnetico', nombre: 'Termomagnético', desc: 'Cantidad y características las define el usuario; la herramienta no sugiere el calibre.', ref: PRECIOS_REFERENCIA.termomagnetico, nota: 'Precio de referencia para un modelo común (CNC 2x16 A); el calibre lo define el instalador.' },
    { id: 'diferencial', nombre: 'Diferencial', desc: 'Cantidad y características las define el usuario; la herramienta no sugiere el calibre.', ref: PRECIOS_REFERENCIA.diferencial, nota: 'Precio de referencia para un modelo común (Schneider Easy9 2x25 A 30 mA); el calibre lo define el instalador.' },
  ]) {
    const ce = cantidadEstado(cant[prot.id], 1);
    const pe = precioEstado(precios[prot.id], prot.ref);
    const refProt = camposReferencia(pe);
    partidas.push({
      id: prot.id, tipo: 'proteccion',
      material: prot.nombre + ' — por definir',
      especificacion: prot.desc,
      hipotesis: false, hipotesisTexto: null,
      cantidad: ce.cantidad, cantidadEstado: ce.estado, unidad: 'unidad',
      metrosPorConductor: null, metrosTotales: null,
      precioUnitario: pe.precio, precioEstado: pe.estado, precioOrigen: pe.origen,
      fuenteTienda: refProt.fuenteTienda, fuenteUrl: refProt.fuenteUrl,
      fechaPrecio: refProt.fechaPrecio, textoReferencia: refProt.textoReferencia,
      notaReferencia: pe.origen === 'referencia' ? prot.nota : null,
      precioRollo: null,
      subtotal: ce.cantidad === null ? null : (ce.cantidad === 0 ? 0 : (pe.precio === null ? null : Math.round(ce.cantidad * pe.precio))),
      estado: ce.estado === 'pendiente' ? 'pendiente' : (ce.cantidad === 0 ? 'cantidad-cero' : (pe.estado === 'precio-invalido' ? 'precio-invalido' : (pe.estado === 'sin-precio' ? 'sin-precio' : 'con-precio'))),
    });
  }

  let subtotalConPrecio = 0;
  let faltan = 0;
  let pendientes = 0;
  for (const p of partidas) {
    if (p.estado === 'pendiente') { pendientes += 1; faltan += 1; continue; }
    if (p.estado === 'cantidad-cero') continue; // cantidad 0: $0, no bloquea el total
    if (p.subtotal === null) { faltan += 1; continue; }
    subtotalConPrecio += p.subtotal;
  }
  const total = faltan === 0 ? subtotalConPrecio : null;
  // Compra real por rollos (auditoría 7 dic 2026 §1.4): el cable se vende
  // en rollos de 100 m, no por metro cortado. Por conductor se compra
  // techo(metros/100) rollos; el costo por rollos sustituye al costo por
  // metro solo en el cable, el resto de partidas no cambia. Sin precio
  // de rollo verificado para la sección, no hay total por rollos.
  let rollos = null;
  const conductoresActivos = partidas.filter((p) => p.tipo === 'conductor' && p.cantidad !== null && p.cantidad > 0);
  if (conductoresActivos.length > 0 && conductoresActivos.every((p) => p.metrosPorConductor !== null && p.precioRollo !== null && p.subtotal !== null)) {
    let rollosTotales = 0;
    let costoCablePorRollos = 0;
    let costoCablePorMetro = 0;
    const detalle = [];
    for (const p of conductoresActivos) {
      const n = Math.ceil(p.metrosPorConductor / 100);
      rollosTotales += n;
      costoCablePorRollos += n * p.precioRollo;
      costoCablePorMetro += p.subtotal;
      detalle.push({ id: p.id, metrosPorConductor: p.metrosPorConductor, rollos: n, precioRollo: p.precioRollo });
    }
    rollos = {
      rollosTotales: rollosTotales,
      costoCablePorMetro: costoCablePorMetro,
      costoCablePorRollos: costoCablePorRollos,
      totalPorRollos: total === null ? null : total - costoCablePorMetro + costoCablePorRollos,
      detalle: detalle,
      nota: 'El cable se vende en rollos de 100 m: se compran ' + rollosTotales + ' rollo' + (rollosTotales === 1 ? '' : 's') + ' ($' + costoCablePorRollos.toLocaleString('es-CL') + ') en vez de $' + costoCablePorMetro.toLocaleString('es-CL') + ' por metro.',
      totalPorRollosTexto: total === null ? null : 'Total con compra por rollos: $' + (total - costoCablePorMetro + costoCablePorRollos).toLocaleString('es-CL'),
    };
  }
  // Ronda 2, 8 dic 2026 (auditoría 2.ª pasada, ítem 12): un precio
  // editado en $0 baja el total en silencio. El total NO cambia (un $0
  // explícito sigue siendo $0: test F2.2 lo fija); lo que cambia es que
  // la UI advierte: las partidas con precio $0 puesto por el usuario
  // (cantidad > 0) se listan en preciosEnCero para mostrar
  // «$0: si ya tienes el material déjalo, si no pon su precio».
  const preciosEnCero = partidas
    .filter((p) => p.precioUnitario === 0 && p.precioOrigen === 'usuario' && p.cantidad !== null && p.cantidad > 0)
    .map((p) => ({ id: p.id, material: p.material }));
  return {
    calculatorResult: { U: entradas.U, sistema: sistema, L: L, S: S, material: material, neutro: conNeutro },
    materialRules: {
      version: VERSION_PRESUPUESTO, reservaPct: reservaPct, largoTiraM: largoTiraM,
      hipotesis: hipotesis,
      hipotesisTexto: 'Conductores: monofásico 1 fase + 1 neutro + 1 tierra; trifásico con neutro 3 fases + 1 neutro + 1 tierra; trifásico sin neutro 3 fases + 1 tierra. Reserva ' + reservaPct + '% editable, nunca aplicada en silencio.',
    },
    priceCatalog: { moneda: 'CLP', fecha: FECHA_PRECIOS_REFERENCIA, partidas: partidas.map((p) => ({ id: p.id, precio: p.precioUnitario, origen: p.precioOrigen, fuente: p.fuenteTienda, url: p.fuenteUrl, fecha: p.fechaPrecio })) },
    estimate: {
      partidas: partidas,
      subtotalConPrecio: subtotalConPrecio,
      faltanPrecios: faltan,
      pendientes: pendientes,
      preciosEnCero: preciosEnCero,
      total: total,
      totalTexto: total === null
        ? 'Total incompleto: ' + (faltan === 1 ? 'falta 1 precio' : 'faltan ' + faltan + ' precios') + (pendientes > 0 ? ' (' + pendientes + ' con cantidad pendiente)' : '')
        : 'Total estimado: $' + total.toLocaleString('es-CL'),
      rollos: rollos,
      disclaimer: DISCLAIMER_PRESUPUESTO,
    },
  };
}

// ---- Simulación guiada, fase 2 reducida (F2.3) ----
// Solo guía de caída de tensión (pasos: recorrido y carga; conductor y
// caída). NO evalúa tableros ni diferenciales. Las reglas normativas
// concretas (RIC N°03 §6.3 y RIC N°08) están NO VERIFICADAS: no se
// implementa ninguna regla de ellas. Cada comprobación tiene entradas,
// regla y resultado. Nunca emite «tablero correcto».
// args: { U, sistema, modo, I, P, L, S, material, tempC, cosPhi, rho,
// limiteTramo, limiteTotal, dUOtro, UOtro }.
// Devuelve { checks: [...], resumen: { errores, cumple, advertencias,
// porVerificar }, nota }.
function revisarSimulacion(args) {
  const checks = [];
  // 1. Entradas: ausente o fuera de rango → error de entrada con instrucción.
  const invalidos = [];
  function numValido(x) { return typeof x === 'number' && Number.isFinite(x); }
  if (!numValido(args.U) || args.U <= 0) invalidos.push({ campo: 'U', mensaje: 'La tensión (U) debe ser mayor que 0.' });
  if (args.modo === 'potencia') {
    if (!numValido(args.P) || args.P <= 0) invalidos.push({ campo: 'P', mensaje: 'La potencia (P) debe ser mayor que 0.' });
  } else if (!numValido(args.I) || args.I <= 0) {
    invalidos.push({ campo: 'I', mensaje: 'La corriente (I) debe ser mayor que 0.' });
  }
  if (!numValido(args.L) || args.L <= 0) invalidos.push({ campo: 'L', mensaje: 'La longitud (L) debe ser mayor que 0.' });
  if (!numValido(args.S) || args.S <= 0) invalidos.push({ campo: 'S', mensaje: 'La sección (S) debe ser mayor que 0.' });
  if (args.tempC !== undefined && (!numValido(args.tempC) || args.tempC < 0 || args.tempC > 100)) invalidos.push({ campo: 'tempC', mensaje: 'La temperatura debe estar entre 0 y 100 °C.' });
  if (args.sistema === 'trifasico' && (args.cosPhi === undefined || !numValido(args.cosPhi) || args.cosPhi <= 0 || args.cosPhi > 1)) invalidos.push({ campo: 'cosPhi', mensaje: 'cos φ debe estar entre 0 (excluido) y 1.' });
  if (args.limiteTramo !== undefined && (!numValido(args.limiteTramo) || args.limiteTramo <= 0 || args.limiteTramo > 100)) invalidos.push({ campo: 'limiteTramo', mensaje: 'El límite del tramo debe estar entre 0 (excluido) y 100 %.' });
  if (args.dUOtro !== undefined && args.dUOtro !== null && args.dUOtro !== '' && (!numValido(Number(args.dUOtro)) || Number(args.dUOtro) < 0)) invalidos.push({ campo: 'dUOtro', mensaje: 'La caída del otro tramo debe ser 0 o mayor.' });
  if (invalidos.length > 0) {
    checks.push({
      id: 'entradas', estado: 'error', titulo: 'Faltan datos o hay valores fuera de rango',
      detalle: invalidos.map((i) => i.mensaje).join(' '),
      causa: 'Una o más entradas no son válidas.',
      riesgo: 'Sin entradas válidas no se puede calcular la caída.',
      solucion: 'Corrige el primer campo indicado y vuelve a revisar.',
      campo: invalidos[0].campo,
    });
    return { checks: checks, resumen: { errores: 1, cumple: 0, advertencias: 0, porVerificar: 0 }, nota: 'No certifica la instalación.' };
  }
  checks.push({
    id: 'entradas', estado: 'cumple', titulo: 'Entradas válidas',
    detalle: 'Tensión, sistema, carga, longitud y sección tienen valores válidos.',
    causa: '', riesgo: '', solucion: '', campo: null,
  });
  const I = args.modo === 'potencia'
    ? corrienteDesdePotencia(args.P, args.U, args.sistema, args.cosPhi === undefined ? 0.85 : args.cosPhi)
    : args.I;
  const r = caidaTension({ U: args.U, sistema: args.sistema, I: I, L: args.L, S: args.S, material: args.material, tempC: args.tempC, cosPhi: args.cosPhi, rho: args.rho });
  const limite = args.limiteTramo === undefined ? LIMITES_DEFECTO.tramo : args.limiteTramo;
  // 2. Caída vs límite elegido: superar el límite es un resultado válido
  // etiquetado «supera el límite elegido», no un error del formulario.
  if (r.pct > limite) {
    checks.push({
      id: 'caida-limite', estado: 'error',
      titulo: 'La caída supera el límite elegido',
      detalle: 'La caída calculada es ' + formatearNumero(r.pct) + ' % y supera el límite elegido de ' + formatearLimite(limite) + ' % (diferencia ' + formatearNumero(r.pct - limite) + ' puntos).',
      causa: 'La combinación de longitud, corriente y sección produce una caída mayor que el límite que elegiste.',
      riesgo: 'La tensión en la carga queda por debajo de lo previsto para ese límite.',
      solucion: 'Prueba una sección mayor o revisa la longitud y la carga. El 3% no es una regla universal: es el límite que elegiste para este tramo.',
      campo: 'S',
    });
  } else {
    checks.push({
      id: 'caida-limite', estado: 'cumple',
      titulo: 'La caída está bajo el límite elegido',
      detalle: 'La caída calculada es ' + formatearNumero(r.pct) + ' %, bajo el límite elegido de ' + formatearLimite(limite) + ' %.',
      causa: '', riesgo: '', solucion: '', campo: null,
    });
  }
  // 3. Sección mínima por caída de tensión.
  const sMin = seccionMinima({ U: args.U, sistema: args.sistema, I: I, L: args.L, material: args.material, tempC: args.tempC, cosPhi: args.cosPhi, rho: args.rho }, limite);
  if (sMin === null) {
    checks.push({
      id: 'seccion', estado: 'error',
      titulo: 'Ninguna sección del selector cumple el límite de caída',
      detalle: 'Con estos datos, ni 35 mm² cumple el ' + formatearLimite(limite) + ' %. Revisa la longitud y la carga, o usa una sección fuera del selector.',
      causa: 'La caída es demasiado alta para las secciones del selector.',
      riesgo: 'La sección mínima por caída está fuera del rango habitual.',
      solucion: 'Revisa la longitud y la carga; la ampacidad también debe verificarse por separado.',
      campo: 'S',
    });
  } else if (args.S < sMin) {
    checks.push({
      id: 'seccion', estado: 'error',
      titulo: 'La sección no cumple el límite de caída',
      detalle: 'La sección ' + String(args.S).replace('.', ',') + ' mm² no cumple el límite de ' + formatearLimite(limite) + ' %; la mínima por caída de tensión es ' + sMin + ' mm².',
      causa: 'La sección elegida es menor que la mínima por caída de tensión.',
      riesgo: 'La caída supera el límite elegido con esta sección.',
      solucion: 'Prueba una sección mayor (' + sMin + ' mm² o más). La sección mínima por caída no verifica la corriente admisible (ampacidad).',
      campo: 'S',
    });
  } else {
    checks.push({
      id: 'seccion', estado: 'cumple',
      titulo: 'La sección cumple el límite de caída',
      detalle: 'La sección ' + String(args.S).replace('.', ',') + ' mm² cumple el límite de ' + formatearLimite(limite) + ' % (mínima por caída: ' + sMin + ' mm²). Solo por caída de tensión; la ampacidad debe verificarse por separado.',
      causa: '', riesgo: '', solucion: '', campo: null,
    });
  }
  // 4. Caída total (otro tramo).
  if (args.dUOtro === undefined || args.dUOtro === null || args.dUOtro === '') {
    checks.push({
      id: 'caida-total', estado: 'por verificar',
      titulo: 'Caída total por verificar',
      detalle: 'Falta la caída del otro tramo para evaluar el total (alimentador + ramal).',
      causa: 'No se conoce la caída del tramo que no se está calculando.',
      riesgo: 'El total podría superar el límite aunque este tramo cumpla.',
      solucion: 'Ingresa la caída del otro tramo en «Otro tramo» si la conoces.',
      campo: 'dUOtro',
    });
  } else {
    const limiteTotal = args.limiteTotal === undefined ? LIMITES_DEFECTO.total : args.limiteTotal;
    const vt = veredictoTotal(r.dU, Number(args.dUOtro), args.U, args.UOtro === undefined || args.UOtro === '' ? undefined : Number(args.UOtro), limiteTotal);
    if (vt.cumple === null) {
      checks.push({
        id: 'caida-total', estado: 'por verificar',
        titulo: 'Caída total por verificar',
        detalle: vt.razon,
        causa: 'Los tramos no son comparables en voltios.',
        riesgo: 'No se puede emitir un veredicto total.',
        solucion: 'Usa la misma tensión nominal en ambos tramos o evalúalos por separado.',
        campo: 'dUOtro',
      });
    } else if (vt.cumple) {
      checks.push({
        id: 'caida-total', estado: 'cumple',
        titulo: 'La caída total está bajo el límite',
        detalle: 'Caída total ' + formatearNumero(vt.pctTotal) + ' %, bajo el límite total de ' + formatearLimite(limiteTotal) + ' %.',
        causa: '', riesgo: '', solucion: '', campo: null,
      });
    } else {
      checks.push({
        id: 'caida-total', estado: 'error',
        titulo: 'La caída total supera el límite',
        detalle: 'Caída total ' + formatearNumero(vt.pctTotal) + ' %, sobre el límite total de ' + formatearLimite(limiteTotal) + ' %. ',
        causa: 'La suma de ambos tramos supera el límite total elegido.',
        riesgo: 'La tensión en el punto más desfavorable queda por debajo de lo previsto.',
        solucion: 'Prueba una sección mayor en uno de los tramos o revisa la longitud y la carga.',
        campo: 'S',
      });
    }
  }
  // 5. Ampacidad: contra la tabla de referencia verificada (RIC N° 04,
  // Tabla 4.4, método B1) cuando hay dato (cobre, sección del selector).
  // Superarla es un error: el cable se puede calentar aunque la caída
  // cumpla. Estar bajo la tabla NO es un veredicto de cumplimiento: la
  // admisible real depende del método de instalación. Sin dato verificado
  // (aluminio, sección fuera del selector), queda por verificar.
  const amp = alertaAmpacidad({ I: I, S: args.S, material: args.material });
  if (amp && amp.supera) {
    checks.push({
      id: 'ampacidad', estado: 'error',
      titulo: 'La corriente supera la corriente admisible de referencia',
      detalle: 'La corriente de marcha (' + formatearNumero(I) + ' A) supera la corriente admisible de referencia del cable (' + amp.admisible + ' A para ' + String(args.S).replace('.', ',') + ' mm² de cobre, ' + amp.fuente + ').',
      causa: 'La corriente de la carga es mayor que la admisible de referencia para esta sección.',
      riesgo: 'El cable se puede calentar aunque la caída cumpla el límite elegido.',
      solucion: 'Prueba una sección mayor o revisa la solución con un profesional. La admisible real depende del método de instalación.',
      campo: 'S',
    });
  } else if (amp) {
    checks.push({
      id: 'ampacidad', estado: 'cumple',
      titulo: 'La corriente está bajo la admisible de referencia',
      detalle: 'La corriente de marcha (' + formatearNumero(I) + ' A) está bajo la corriente admisible de referencia (' + amp.admisible + ' A para ' + String(args.S).replace('.', ',') + ' mm² de cobre, ' + amp.fuente + '). La admisible real depende del método de instalación: verifícala con la tabla que corresponda.',
      causa: '', riesgo: '', solucion: '', campo: null,
    });
  } else {
    checks.push({
      id: 'ampacidad', estado: 'advertencia',
      titulo: 'Capacidad de corriente por verificar',
      detalle: 'Falta conocer el método de instalación para evaluar la capacidad de corriente del conductor.',
      causa: 'La ampacidad depende del método de instalación, la temperatura ambiente y otros factores que esta guía no recoge.',
      riesgo: 'Una sección que cumple por caída podría no cumplir por corriente admisible.',
      solucion: 'Verifica la ampacidad con la tabla que corresponda a tu método de instalación.',
      campo: null,
    });
  }
  // 6. Cortocircuito, puesta a tierra y selectividad: por verificar.
  checks.push({
    id: 'cortocircuito', estado: 'por verificar',
    titulo: 'Cortocircuito, puesta a tierra y selectividad por verificar',
    detalle: 'No hay datos suficientes para evaluar la coordinación de la protección ni la puesta a tierra.',
    causa: 'Esta guía solo calcula caída de tensión.',
    riesgo: 'La protección y la puesta a tierra requieren su propio cálculo.',
    solucion: 'Evalúa cortocircuito, puesta a tierra y selectividad con sus propios métodos y datos.',
    campo: null,
  });
  const resumen = { errores: 0, cumple: 0, advertencias: 0, porVerificar: 0 };
  for (const c of checks) {
    if (c.estado === 'error') resumen.errores += 1;
    else if (c.estado === 'cumple') resumen.cumple += 1;
    else if (c.estado === 'advertencia') resumen.advertencias += 1;
    else resumen.porVerificar += 1;
  }
  return { checks: checks, resumen: resumen, nota: 'No certifica la instalación.' };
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
  // v10 (auditoría 7 dic 2026): ampacidad y marcha vs. arranque.
  AMPACIDAD_RIC04_B1_COBRE: AMPACIDAD_RIC04_B1_COBRE,
  AMPACIDAD_FUENTE: AMPACIDAD_FUENTE,
  alertaAmpacidad: alertaAmpacidad,
  compararMarchaArranque: compararMarchaArranque,
  round1: round1,
  mostrar: mostrar,
  mostrarPct: mostrarPct,
  // v9 (plan mejorado, 5 dic 2026)
  VERSION_PERFILES_NORMA: VERSION_PERFILES_NORMA,
  PERFILES_NORMA: PERFILES_NORMA,
  VERSION_PRESUPUESTO: VERSION_PRESUPUESTO,
  FECHA_PRECIOS_REFERENCIA: FECHA_PRECIOS_REFERENCIA,
  PRECIOS_REFERENCIA: PRECIOS_REFERENCIA,
  precioCableReferencia: precioCableReferencia,
  textoPrecioReferencia: textoPrecioReferencia,
  DISCLAIMER_PRESUPUESTO: DISCLAIMER_PRESUPUESTO,
  formatearNumero: formatearNumero,
  formatearRho: formatearRho,
  textoTensionQueLlega: textoTensionQueLlega,
  formatearLimite: formatearLimite,
  textoParaCopiar: textoParaCopiar,
  perfilNorma: perfilNorma,
  perfilesActivos: perfilesActivos,
  evaluarNorma: evaluarNorma,
  formulaDetallada: formulaDetallada,
  calcularPresupuesto: calcularPresupuesto,
  revisarSimulacion: revisarSimulacion,
};

if (typeof module !== 'undefined' && module.exports) module.exports = api;
if (typeof window !== 'undefined') window.CalculadoraCaidaTension = api;
