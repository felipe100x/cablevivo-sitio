// Qué dibujo le toca a cada página (29 dic 2026).
const REGLAS: [string, string][] = [
  ['net-billing', 'net-billing'], ['contactor', 'contactor'], ['diferencial', 'diferencial'],
  ['automatico', 'automatico'], ['bomba', 'bomba'], ['caida-de-tension', 'caida'],
  ['seccion-de-cable', 'seccion'], ['subsidios', 'subsidios'], ['cuanto-cuesta', 'costo'],
  ['enchufe', 'enchufe'], ['neutro', 'neutro'], ['colores', 'colores'], ['tierra', 'tierra'],
  ['refrigerador', 'refrigerador'], ['hervidor', 'consumo'], ['empalme', 'empalme'],
  ['precio-kwh-por-comuna', 'comuna'], ['precio-kwh', 'boleta'], ['boleta', 'boleta'],
  ['diagnostico', 'diagnostico'], ['/instalaciones/', 'instalaciones'], ['/fallas/', 'automatico'],
  ['paneles', 'paneles'], ['energia-solar', 'paneles'], ['calculadoras', 'calculadora'],
];
export const temaDibujo = (href: string) => REGLAS.find(([clave]) => href.includes(clave))?.[1] ?? 'guias';
