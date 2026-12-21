/* Calculadora de sección de cable (21 dic 2026).
   Tabla RIC N°04 (SEC, Res. Exenta 33.877, 30-12-2020), tabla 4.4:
   cobre aislado 70 °C (H07V, H07Z1, THWN, NYIFY), ambiente 30 °C.
   Factores: tabla 4.6 (fn agrupamiento) y 4.7 (ft temperatura, 70 °C).
   Ic = It × fn × ft (punto 6.2.6). Mínimos punto 5.4.
   Caída monofásica: ΔU = 2·L·I·ρ/S, ρ cobre 0,0172 Ω·mm²/m a 20 °C
   (mismo supuesto de la calculadora de caída del sitio). */
(function (raiz) {
  'use strict';
  var SECCIONES = [
    { s: 1.5, a1: 14, b1: 16, e: 19 },
    { s: 2.5, a1: 18, b1: 21, e: 24 },
    { s: 4, a1: 24, b1: 28, e: 31 },
    { s: 6, a1: 31, b1: 36, e: 43 },
    { s: 10, a1: 42, b1: 50, e: 60 },
    { s: 16, a1: 56, b1: 68, e: 80 },
    { s: 25, a1: 73, b1: 89, e: 101 },
  ];
  var MINIMOS = { iluminacion: 1.5, enchufes: 2.5, mixto: 2.5, subalimentador: 2.5, alimentador: 4 };
  function fn(conductores) {
    if (conductores <= 3) return 1;
    if (conductores <= 6) return 0.8;
    if (conductores <= 24) return 0.7;
    if (conductores <= 42) return 0.6;
    return 0.5;
  }
  function ft(temp) {
    if (temp <= 10) return 1.22;
    if (temp <= 15) return 1.17;
    if (temp <= 20) return 1.12;
    if (temp <= 25) return 1.06;
    if (temp <= 30) return 1;
    if (temp <= 35) return 0.94;
    if (temp <= 40) return 0.87;
    if (temp <= 45) return 0.79;
    if (temp <= 50) return 0.71;
    if (temp <= 55) return 0.61;
    return 0.5;
  }
  function evaluar(op) {
    var f = fn(op.conductores) * ft(op.temperatura);
    var filas = SECCIONES.map(function (x) {
      var ic = x[op.metodo] * f;
      var caida = op.largo > 0 ? (2 * op.largo * op.corriente * 0.0172) / x.s : 0;
      return {
        seccion: x.s, it: x[op.metodo], ic: ic, caida: caida,
        caidaPct: (caida / 220) * 100,
        cumpleCorriente: ic >= op.corriente,
        cumpleCaida: op.largo <= 0 || (caida / 220) * 100 <= op.caidaMax,
        cumpleMinimo: x.s >= MINIMOS[op.tipo],
      };
    });
    var elegida = null;
    for (var i = 0; i < filas.length; i++) {
      if (filas[i].cumpleCorriente && filas[i].cumpleCaida && filas[i].cumpleMinimo) { elegida = filas[i]; break; }
    }
    var manda = 'corriente';
    if (elegida) {
      var porCorriente = filas.filter(function (x) { return x.cumpleCorriente && x.cumpleMinimo; })[0];
      var porCaida = filas.filter(function (x) { return x.cumpleCaida && x.cumpleMinimo; })[0];
      if (porCaida && porCorriente && porCaida.seccion > porCorriente.seccion) manda = 'caida';
      else if (elegida.seccion === MINIMOS[op.tipo] && porCorriente && porCorriente.seccion <= MINIMOS[op.tipo]) manda = 'minimo';
    }
    return { filas: filas, elegida: elegida, manda: manda, factor: f };
  }
  var api = { SECCIONES: SECCIONES, MINIMOS: MINIMOS, fn: fn, ft: ft, evaluar: evaluar };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  raiz.SeccionCable = api;
})(typeof window !== 'undefined' ? window : globalThis);
