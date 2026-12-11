// boleta-extractor.js — Extracción de campos desde el texto OCR de una
// boleta eléctrica chilena (pista 4, copia 7 dic 2026).
// JavaScript vanilla, sin dependencias. Usable en el navegador
// (window.BoletaExtractor) y en Node (module.exports). La misma lógica la
// usa la página /prueba-boleta/ y el script de medición de precisión, para
// que el % medido sea el del código real, no una copia.
// Campos: comercializadora, consumo (kWh/mes), monto (pesos chilenos).
// El OCR confunde letras (kWh -> kW/h, rn -> m): las regex son tolerantes.
// Los números chilenos usan punto como separador de miles ($72.660).
'use strict';

var COMERCIALIZADORAS = [
  'Enel Distribucion Chile',
  'Enel',
  'CGE',
  'Chilquinta Energia',
  'Chilquinta',
  'Saesa',
  'Frontel',
  'Edelaysen',
  'Luz Osorno',
  'Luz Linares',
  'Luz Parral',
  'Emelectric',
  'Coopelan',
  'Emelca',
  'Edelnor',
];

function limpiarNumero(txt) {
  // "72.660" -> 72660 ; "1.234,56" -> 1234.56 ; "300" -> 300.
  var s = String(txt).replace(/\s/g, '');
  if (s.indexOf(',') !== -1) {
    s = s.replace(/\./g, '').replace(',', '.');
  } else {
    s = s.replace(/\./g, '');
  }
  var n = Number(s);
  return Number.isFinite(n) ? n : null;
}

function normalizarTexto(txt) {
  return String(txt || '')
    .replace(/[‘’´`]/g, "'")
    .replace(/\s+/g, ' ');
}

function extraerComercializadora(texto) {
  var t = normalizarTexto(texto);
  for (var i = 0; i < COMERCIALIZADORAS.length; i++) {
    var nombre = COMERCIALIZADORAS[i];
    var re = new RegExp(nombre.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    if (re.test(t)) return { valor: nombre, fuente: 'texto OCR' };
  }
  return { valor: null, fuente: null };
}

function extraerConsumo(texto) {
  var t = normalizarTexto(texto);
  // Tolerante a errores de OCR: "kWh", "kW/h", "kW h", "kWh" con h->n.
  var patrones = [
    /consumo del per[ií]odo:\s*([\d][\d.,]*)\s*k\s*w\s*[hhn]?/i,
    /consumo[^0-9]{0,40}([\d][\d.,]*)\s*k\s*w\s*[hhn]?/i,
    /energ[ií]a consumida:\s*([\d][\d.,]*)\s*k\s*w\s*[hhn]?/i,
    /([\d][\d.,]*)\s*k\s*w\s*[hhn]/i,
  ];
  for (var i = 0; i < patrones.length; i++) {
    var m = t.match(patrones[i]);
    if (m) {
      var n = limpiarNumero(m[1]);
      if (n !== null && n > 0 && n < 100000) {
        return { valor: n, fuente: m[0] };
      }
    }
  }
  return { valor: null, fuente: null };
}

function extraerMonto(texto) {
  var t = normalizarTexto(texto);
  var patrones = [
    /total a pagar:\s*\$?\s*([\d][\d.,]*)/i,
    /total:\s*\$?\s*([\d][\d.,]*)/i,
    /\$\s*([\d]{1,3}(?:\.\d{3})+|\d{4,})/,
  ];
  for (var i = 0; i < patrones.length; i++) {
    var m = t.match(patrones[i]);
    if (m) {
      var n = limpiarNumero(m[1]);
      if (n !== null && n > 0) return { valor: n, fuente: m[0] };
    }
  }
  return { valor: null, fuente: null };
}

function extraer(texto) {
  var com = extraerComercializadora(texto);
  var con = extraerConsumo(texto);
  var mon = extraerMonto(texto);
  return {
    comercializadora: com.valor,
    consumoKwh: con.valor,
    montoPesos: mon.valor,
    fuentes: {
      comercializadora: com.fuente,
      consumoKwh: con.fuente,
      montoPesos: mon.fuente,
    },
    textoNormalizado: normalizarTexto(texto),
  };
}

var apiBoleta = {
  extraer: extraer,
  extraerComercializadora: extraerComercializadora,
  extraerConsumo: extraerConsumo,
  extraerMonto: extraerMonto,
  COMERCIALIZADORAS: COMERCIALIZADORAS,
};

if (typeof module !== 'undefined' && module.exports) module.exports = apiBoleta;
if (typeof window !== 'undefined') window.BoletaExtractor = apiBoleta;
