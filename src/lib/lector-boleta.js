// Lector de boleta (22 dic 2026, tanda 3 de 4, nivel A reversible).
// Extracción por patrones del texto OCR o pegado: corre SOLO en el
// navegador del visitante. La foto nunca sale del teléfono.
// Referencia verificada: Enel BT1 Santiago dic 2026, $243,33/kWh con
// IVA y cargo fijo $738 con IVA (pliego vigente desde el 1 dic 2026,
// verificado el 22 dic 2026 en /precio-kwh-por-comuna/).
import { tramoEnel } from './tarifa-enel.js';
export const PRECIO_ENEL = 243.33; // tramo T6; el resto, por tramo
export const FIJO_ENEL = 738;
export const INYECCION_ENEL = 110.46; // $/kWh exento, Santiago dic 2026
// Generación orientativa de un panel de 550 W en Santiago con margen:
// 69,6 kWh/mes (calculadora solar del sitio: 5,73 HSP, PR 0,80).
export const KWH_PANEL_SANTIAGO = 69.6;

// "74.010" -> 74010 ; "243,33" -> 243.33 ; "1.252,36" -> 1252.36
export function numeroChileno(txt) {
  if (txt == null) return null;
  let s = String(txt).replace(/[^0-9.,]/g, '');
  if (!s) return null;
  if (s.includes(',') && s.includes('.')) s = s.replace(/\./g, '').replace(',', '.');
  else if (s.includes(',')) s = s.replace(',', '.');
  else if (/^\d{1,3}(\.\d{3})+$/.test(s)) s = s.replace(/\./g, '');
  const n = Number(s);
  return Number.isFinite(n) ? n : null;
}

const sinTildes = (s) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

// Busca kWh y total en el texto. Devuelve { kwh, total } con null si
// no detecta: nunca inventa un número.
export function extraerBoleta(textoCrudo) {
  const texto = sinTildes(String(textoCrudo || ''))
    .replace(/[|]/g, ' ')
    .replace(/\bk\s?wh\b/gi, 'kWh')
    .replace(/\bkw\/h\b/gi, 'kWh');
  let kwh = null;
  const patronesKwh = [
    /consumo[^0-9]{0,40}?(\d{1,4}(?:[.,]\d{1,2})?)\s*kWh/i,
    /(\d{1,4}(?:[.,]\d{1,2})?)\s*kWh/i,
    /kWh[^0-9]{0,20}?(\d{1,4}(?:[.,]\d{1,2})?)/i,
  ];
  for (const re of patronesKwh) {
    const m = texto.match(re);
    if (m) {
      const n = numeroChileno(m[1]);
      if (n != null && n > 0 && n <= 10000) { kwh = n; break; }
    }
  }
  let total = null;
  const patronesTotal = [
    /total\s*(?:a\s*pagar|boleta|del\s*mes|mes)?[^0-9$]{0,25}\$?\s*(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d{4,7})/i,
    /monto\s*(?:total|a\s*pagar)[^0-9$]{0,25}\$?\s*(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d{4,7})/i,
    /a\s*pagar[^0-9$]{0,25}\$?\s*(\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d{4,7})/i,
  ];
  for (const re of patronesTotal) {
    const m = texto.match(re);
    if (m) {
      const n = numeroChileno(m[1]);
      if (n != null && n >= 1000 && n <= 5000000) { total = Math.round(n); break; }
    }
  }
  if (total == null) {
    // Respaldo: el monto con $ más grande suele ser el total.
    const montos = [...texto.matchAll(/\$\s*(\d{1,3}(?:\.\d{3})+|\d{4,7})/g)]
      .map((m) => numeroChileno(m[1]))
      .filter((n) => n != null && n >= 1000 && n <= 5000000);
    if (montos.length) total = Math.round(Math.max(...montos));
  }
  return { kwh, total };
}

// Explicación con los números del visitante. Sin kWh no hay cuenta.
export function explicarBoleta(kwh, total) {
  if (!kwh || !(kwh > 0)) return null;
  const tramo = tramoEnel(kwh);
  const variableEnel = kwh * tramo.conIva;
  const esperadoEnel = variableEnel + FIJO_ENEL;
  const precioEfectivo = total ? (total - FIJO_ENEL) / kwh : null;
  const paneles = Math.max(1, Math.ceil(kwh / KWH_PANEL_SANTIAGO));
  const nivel = kwh < 150 ? 'bajo' : kwh <= 300 ? 'medio' : 'alto';
  return {
    kwh, total: total || null,
    tramo: tramo.id, tramoTexto: tramo.texto, precioTramo: tramo.conIva,
    variableEnel, fijo: FIJO_ENEL, esperadoEnel,
    diferencia: total ? total - esperadoEnel : null,
    precioEfectivo, paneles, nivel,
    // Techo teórico del ahorro solar: la parte variable. El cargo fijo
    // se sigue pagando y lo inyectado vale $110,46 exento, no $243,33.
    techoAhorro: total ? Math.max(0, total - FIJO_ENEL) : variableEnel,
  };
}
