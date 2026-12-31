// Programa de mantención eléctrica de 12 meses para edificios (31 dic
// 2026). Sigue lo que pide el reglamento de copropiedad (D.S. 7, MINVU,
// artículo 26 N° 1): diagnóstico, separar mantención de reparación,
// fechas, prioridad y costo. Las frecuencias son una propuesta de
// partida y la persona las cambia; el único tope con fuente es el de los
// sistemas de emergencia (RIC N° 08, 6.9 y 6.11: nunca más de un año).
// Aquí solo hay cálculo de fechas y texto: nada se guarda ni se envía.
export const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const FRECUENCIAS = [[1, 'Cada mes'], [2, 'Cada 2 meses'], [3, 'Cada 3 meses'], [6, 'Cada 6 meses'], [12, 'Una vez al año']];
export const PARTIDAS = [
  { id: 'tableros', nombre: 'Tableros generales y de cada piso', corto: 'tableros', mira: 'Míralos sin abrirlos. Funcionan si no hay olor a quemado, zumbido ni marcas oscuras, y no saltan automáticos.', cada: 12, quien: 'Instalador autorizado SEC', trabajo: 'Revisar conexiones, protecciones, temperatura, limpieza, rotulado y puesta a tierra' },
  { id: 'emergencia', nombre: 'Luces de emergencia', corto: 'luces de emergencia', mira: '¿Encienden solas cuando se corta la luz?', cada: 6, quien: 'Instalador autorizado SEC', trabajo: 'Probar que encienden y cuánto duran, y revisar las baterías' },
  { id: 'grupo', nombre: 'Grupo electrógeno', corto: 'grupo electrógeno', mira: '¿Parte solo y sin alarmas en su panel?', cada: 6, quien: 'Servicio técnico del equipo', trabajo: 'Probar la partida y el traspaso de carga, y revisar las baterías' },
  { id: 'bombas', nombre: 'Tablero de la sala de bombas', corto: 'tablero de bombas', mira: '¿Las bombas parten sin cortes, alarmas ni ruidos nuevos?', cada: 3, quien: 'Instalador autorizado SEC', trabajo: 'Revisar protecciones, contactores, alternancia y consumo de cada bomba' },
  { id: 'luces', nombre: 'Luces de pasillos, escaleras y accesos', corto: 'luces comunes', mira: '¿Encienden todas y sin parpadear?', cada: 6, quien: 'Instalador autorizado SEC', trabajo: 'Cambiar las que fallan y revisar sensores, temporizadores y conexiones' },
  { id: 'estacionamientos', nombre: 'Estacionamientos y cargadores de autos', corto: 'estacionamientos', mira: 'Funcionan si no hay enchufes sueltos, extensiones permanentes ni cargadores que se corten.', cada: 12, quien: 'Instalador autorizado SEC', trabajo: 'Revisar circuitos, enchufes, protecciones y capacidad disponible' },
  { id: 'portones', nombre: 'Portones eléctricos', corto: 'portones', mira: '¿Abren y cierran a la primera?', cada: 6, quien: 'Servicio técnico del equipo', trabajo: 'Revisar alimentación, protecciones y dispositivos de seguridad' },
];
const PRIORIDAD = { falla: 'Alta', nose: 'Media', bien: 'Normal' };
const ORDEN = { falla: 0, nose: 1, bien: 2 };

/** Meses (0 a 11, contados desde el inicio) en que toca cada cosa. */
export function mesesDe(estado, cada) {
  const c = FRECUENCIAS.some(([n]) => n === Number(cada)) ? Number(cada) : 12;
  const tareas = [];
  // Con falla o sin saber, el primer mes ya tiene su tarea y desde ahí se
  // cuenta. Lo anual que funciona va al tercer mes: antes hay que cotizar.
  let m = c === 12 ? 2 : c - 1;
  if (estado === 'falla' || estado === 'nose') { tareas.push({ m: 0, tipo: estado === 'falla' ? 'reparar' : 'inspeccionar' }); m = c; }
  for (; m < 12; m += c) tareas.push({ m, tipo: 'mantener' });
  return tareas;
}

export function mesReal(inicio, m) {
  const t = inicio.mes + m;
  return { mes: t % 12, anio: inicio.anio + Math.floor(t / 12) };
}
export const nombreMes = (inicio, m) => MESES[mesReal(inicio, m).mes];
export const lista = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} ${/^h?i/.test(a[a.length - 1]) ? 'e' : 'y'} ${a[a.length - 1]}`);

/** «Reparar en enero. Después, mantención en abril y julio.» */
export function frase(fila, inicio) {
  const primero = fila.tareas.find((t) => t.tipo !== 'mantener');
  const resto = fila.tareas.filter((t) => t.tipo === 'mantener').map((t) => nombreMes(inicio, t.m));
  const meses = resto.length === 12 ? 'todos los meses' : `en ${lista(resto)}`;
  if (!primero) return `Mantención ${meses}.`;
  const a = `${primero.tipo === 'reparar' ? 'Reparar' : 'Inspeccionar'} en ${nombreMes(inicio, primero.m)}.`;
  return resto.length ? `${a} Después, mantención ${resto.length === 11 ? 'todos los meses' : meses}.` : `${a} La mantención siguiente cae en el próximo programa.`;
}

/** respuestas: { id: { estado, cada, costo } }. Lo que no está o es «no» queda fuera. */
export function armar(respuestas, inicio) {
  const filas = PARTIDAS.filter((p) => PRIORIDAD[respuestas[p.id]?.estado]).map((p) => {
    const r = respuestas[p.id];
    const cada = FRECUENCIAS.some(([n]) => n === Number(r.cada)) ? Number(r.cada) : p.cada;
    const costo = Number.isFinite(r.costo) && r.costo > 0 ? Math.round(r.costo) : 0;
    const f = { ...p, estado: r.estado, cada, costo, prioridad: PRIORIDAD[r.estado], tareas: mesesDe(r.estado, cada) };
    return { ...f, frase: frase(f, inicio) };
  });
  const porPrioridad = [...filas].sort((a, b) => ORDEN[a.estado] - ORDEN[b.estado]);
  const total = filas.reduce((s, f) => s + f.costo, 0);
  const meses = Array.from({ length: 12 }, (_, m) => ({ ...mesReal(inicio, m), m, tareas: porPrioridad.flatMap((f) => f.tareas.filter((t) => t.m === m).map((t) => ({ id: f.id, corto: f.corto, tipo: t.tipo }))) }));
  return { inicio, filas, porPrioridad, meses, total, sinCosto: filas.filter((f) => !f.costo).length };
}

export const periodo = (inicio) => { const f = mesReal(inicio, 11); return `${MESES[inicio.mes]} de ${inicio.anio} a ${MESES[f.mes]} de ${f.anio}`; };
export const pesos = (n) => `$${String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`;
/** Lee «1.200.000», «$ 350000» o vacío. Tope para que un error de tecleo no arruine la hoja. */
export const leerPesos = (t) => Math.min(Number(String(t).replace(/\D/g, '').slice(0, 10)) || 0, 999999999);

export function mensaje(p, comuna = '') {
  const g = (tipo, tit) => { const n = p.porPrioridad.filter((f) => f.tareas[0]?.tipo === tipo).map((f) => f.corto); return n.length ? `${tit}: ${lista(n)}.` : ''; };
  return ['Hola Felipe, administro un condominio y armé el programa de mantención eléctrica de 12 meses. Quiero cotizarlo.',
    comuna.trim() && `Comuna: ${comuna.trim().slice(0, 60)}.`, `Período: ${periodo(p.inicio)}.`,
    g('reparar', 'Para reparar'), g('inspeccionar', 'Para inspeccionar'), g('mantener', 'Para mantener')].filter(Boolean).join('\n');
}

const VERBO = { reparar: 'Reparar', inspeccionar: 'Inspeccionar', mantener: 'Mantención' };
const d2 = (n) => String(n).padStart(2, '0');
const escapar = (t) => t.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
// El formato pide líneas de 75 bytes como máximo; la que sigue parte con espacio.
function plegar(l) {
  const b = new TextEncoder(); let salida = ''; let n = 0;
  for (const c of l) { const k = b.encode(c).length; if (n + k > 74) { salida += '\r\n '; n = 1; } salida += c; n += k; }
  return salida;
}
/** Un aviso por mes con tareas, el día 1, para cualquier calendario. */
export function calendario(p, sello = new Date()) {
  const dt = `${sello.toISOString().replace(/[-:]/g, '').slice(0, 15)}Z`;
  const ev = p.meses.filter((x) => x.tareas.length).flatMap((x) => {
    const f = `${x.anio}${d2(x.mes + 1)}`;
    return ['BEGIN:VEVENT', `UID:programa-${f}-${dt}@cablevivo.cl`, `DTSTAMP:${dt}`, `DTSTART;VALUE=DATE:${f}01`, `DTEND;VALUE=DATE:${f}02`,
      `SUMMARY:${escapar(`Electricidad del edificio: ${lista(x.tareas.map((t) => t.corto))}`)}`,
      `DESCRIPTION:${escapar(`${x.tareas.map((t) => `${VERBO[t.tipo]}: ${t.corto}`).join('\n')}\nAnota en la hoja la fecha, quién lo hizo y el resultado.`)}`,
      'TRANSP:TRANSPARENT', 'END:VEVENT'];
  });
  return ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Cable Vivo//Programa del edificio//ES', 'CALSCALE:GREGORIAN', ...ev, 'END:VCALENDAR'].map(plegar).join('\r\n') + '\r\n';
}
