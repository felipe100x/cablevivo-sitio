// Tarifa BT1 de Enel, Santiago y Maipú, red aérea (BT_AA). Pliego vigente
// desde el 1 dic 2026 (Decretos 5T de 2024 y 8T de 2026), página 2, leído
// en el PDF oficial el 29 dic 2026. Lo único que cambia entre tramos de
// equidad tarifaria residencial (ETR) es la distribución. El tramo lo fija
// el «consumo promedio año anterior»; aquí se usa el consumo escrito como
// aproximación, y así se dice en pantalla.
export const ENERGIA = 136.169, POTENCIA = 25.078, TRANSPORTE = 17.218, IVA = 1.19;
export const SERVICIO_PUBLICO = 0.911; // por kWh, exento de IVA
export const TRAMOS = [
  { id: 'T1', hasta: 200, distribucion: 20.925, texto: 'hasta 200 kWh' },
  { id: 'T2', hasta: 210, distribucion: 21.942, texto: 'de 201 a 210 kWh' },
  { id: 'T3', hasta: 220, distribucion: 22.960, texto: 'de 211 a 220 kWh' },
  { id: 'T4', hasta: 230, distribucion: 23.977, texto: 'de 221 a 230 kWh' },
  { id: 'T5', hasta: 240, distribucion: 24.994, texto: 'de 231 a 240 kWh' },
  { id: 'T6', hasta: Infinity, distribucion: 26.012, texto: 'sobre 240 kWh' },
].map((t) => {
  const neto = ENERGIA + POTENCIA + t.distribucion + TRANSPORTE;
  return { ...t, neto, conIva: Math.round(neto * IVA * 100) / 100 };
});
export const tramoEnel = (kwh) => TRAMOS.find((t) => kwh <= t.hasta) ?? TRAMOS[5];
