// Orientación para administradores de edificios (31 dic 2026). Reemplaza
// ocho preguntas de Sí/No que no dejaban deducir nada. Aquí las
// respuestas se cruzan: qué pasa, a qué afecta, cuándo ocurre y cómo es
// el edificio. Reglas de redacción: siempre «puede», nunca afirmar la
// causa, no dar puntajes ni probabilidades, no decir que el edificio está
// seguro y no proponer recableados por la edad. Solo se mira desde afuera.
// Plazo de cinco años para fallas de instalaciones: art. 18 LGUC (BCN).
export const GARANTIA = 'https://www.bcn.cl/portal/leyfacil/recurso/calidad-de-la-construccion';
// [id, texto de la ficha, texto para el mensaje]
export const PREGUNTAS = [
  { id: 'motivo', p: '¿Qué necesitas resolver?', tipo: 'una', o: [
    ['falla', 'Algo está fallando', 'algo está fallando'], ['mantencion', 'Mantención o un informe', 'quiero mantención o un informe'],
    ['pedido', 'Me lo pide el comité, el seguro o la municipalidad', 'me lo pide el comité, el seguro o la municipalidad'], ['cuenta', 'Subió la cuenta de luz común', 'subió la cuenta de luz de los espacios comunes'],
    ['cargadores', 'Quieren cargadores de autos', 'quieren instalar cargadores de autos'], ['recien', 'Recién asumí la administración', 'recién asumí la administración']] },
  { id: 'pasa', p: '¿Qué ha pasado en los últimos seis meses?', ayuda: 'Marca todo lo que corresponda.', tipo: 'varias', o: [
    ['automatico', 'Saltó un automático', 'saltó un automático'], ['parpadeo', 'Las luces parpadean o bajan', 'las luces parpadean o bajan'],
    ['calor', 'Olor a quemado, zumbido o marcas en un tablero', 'hay olor a quemado, zumbido o marcas en un tablero'], ['agua', 'Agua cerca de un tablero o enchufe', 'hay agua cerca de un tablero o enchufe'],
    ['bomba', 'Una bomba se detiene o da alarma', 'una bomba se detiene o da alarma'], ['emergencia', 'Hay luces de emergencia que no encienden', 'hay luces de emergencia que no encienden'],
    ['nada', 'Nada de esto', 'sin fallas a la vista']] },
  { id: 'alcance', p: '¿A qué afecta?', tipo: 'una', si: 'falla', o: [
    ['equipo', 'A un solo equipo', 'a un solo equipo'], ['sector', 'A un piso o sector', 'a un piso o sector'], ['torre', 'A una torre completa', 'a una torre completa'],
    ['todo', 'A todo el condominio', 'a todo el condominio'], ['deptos', 'También a deptos.', 'también a departamentos'], ['nose', 'No sé', '']] },
  { id: 'cuando', p: '¿Cuándo pasa?', ayuda: 'Es la respuesta que más acorta la búsqueda.', tipo: 'una', si: 'falla', o: [
    ['lluvia', 'Cuando llueve', 'cuando llueve'], ['uso', 'A la hora de más uso', 'a la hora de más uso'], ['partida', 'Cuando parte una bomba o motor', 'cuando parte una bomba o motor'],
    ['azar', 'En cualquier momento', 'en cualquier momento'], ['nose', 'No sé', '']] },
  { id: 'frecuencia', p: '¿Cada cuánto?', tipo: 'una', si: 'falla', o: [
    ['ahora', 'Está pasando ahora', 'está pasando ahora'], ['diario', 'Casi todos los días', 'casi todos los días'], ['mes', 'Algunas veces al mes', 'algunas veces al mes'], ['una', 'Pasó una vez', 'pasó una vez']] },
  { id: 'tipo', p: '¿Qué administras?', tipo: 'una', o: [
    ['torre', 'Un edificio', 'un edificio'], ['torres', 'Varias torres', 'varias torres'], ['casas', 'Condominio de casas', 'un condominio de casas'], ['mixto', 'Con locales u oficinas', 'un edificio con locales u oficinas']] },
  { id: 'unidades', p: '¿Cuántas casas o departamentos son?', tipo: 'una', o: [
    ['30', 'Hasta 30', 'hasta 30 unidades'], ['80', '31 a 80', '31 a 80 unidades'], ['200', '81 a 200', '81 a 200 unidades'], ['mas', 'Más de 200', 'más de 200 unidades']] },
  { id: 'edad', p: '¿Qué edad tiene?', tipo: 'una', o: [
    ['5', 'Menos de 5 años', 'menos de 5 años'], ['15', '5 a 15 años', '5 a 15 años'], ['30', '16 a 30 años', '16 a 30 años'], ['mas', 'Más de 30 años', 'más de 30 años']] },
  { id: 'equipos', p: '¿Qué tiene en los espacios comunes?', ayuda: 'Marca todo lo que corresponda.', tipo: 'varias', o: [
    ['bombas', 'Bombas de agua', 'bombas de agua'], ['ascensor', 'Ascensores', 'ascensores'], ['grupo', 'Grupo electrógeno', 'grupo electrógeno'], ['portones', 'Portones eléctricos', 'portones eléctricos'],
    ['subterraneo', 'Subterráneo', 'estacionamiento subterráneo'], ['cargadores', 'Cargadores de autos', 'cargadores de autos'], ['solar', 'Paneles solares', 'paneles solares'], ['piscina', 'Piscina o calderas', 'piscina o calderas']] },
  { id: 'informe', p: '¿Cuándo fue la última revisión eléctrica con informe?', tipo: 'una', o: [
    ['aldia', 'Este último año, todo resuelto', 'hace menos de un año, sin pendientes'], ['pendientes', 'Hay informe, con pendientes', 'hay informe con pendientes sin resolver'], ['vieja', 'Hace más de un año', 'hace más de un año'], ['nose', 'Nunca o no sé', 'no hay o no se sabe']] },
];
const TXT = Object.fromEntries(PREGUNTAS.map((q) => [q.id, Object.fromEntries(q.o.map(([id, , m]) => [id, m]))]));
const CON_PATRON = ['automatico', 'parpadeo', 'calor', 'agua', 'bomba'];
/** ¿Corresponde preguntar a qué afecta, cuándo y cada cuánto? */
export const hayFalla = (r) => { const p = r.pasa || []; return !p.includes('nada') && (r.motivo === 'falla' || p.some((x) => CON_PATRON.includes(x))); };
export const PRIORIDAD = { urgente: 'Atiéndelo ahora', pronto: 'Revísalo pronto', planificar: 'Prográmalo con calma' };

export function deducir(r) {
  const p = new Set(r.pasa || []); const eq = new Set(r.equipos || []); const falla = hayFalla(r);
  const alcance = falla ? r.alcance : ''; const cuando = falla ? r.cuando : ''; const cada = falla ? r.frecuencia : '';
  const general = ['torre', 'todo', 'deptos'].includes(alcance);
  const puede = []; const revisar = []; const hoy = []; const mandar = [];
  const pon = (a, t, extra) => { if (!a.some((x) => x.t === t)) a.push({ t, ...extra }); };
  let nivel = 'planificar'; const sube = (n) => { const o = ['planificar', 'pronto', 'urgente']; if (o.indexOf(n) > o.indexOf(nivel)) nivel = n; };

  // 1. Lo que no espera
  if (p.has('calor')) { sube('urgente'); pon(puede, 'El olor, el zumbido o las marcas oscuras pueden venir de una conexión que se calienta.'); pon(hoy, 'Que nadie toque ni abra ese tablero. Si hay humo, chispas o fuego, aléjense y llama a Bomberos al 132.'); pon(revisar, 'Conexiones y protecciones de ese tablero, midiendo temperatura.'); }
  if (p.has('agua')) { sube('urgente'); pon(puede, 'El agua cerca de un tablero o enchufe puede dar la corriente a quien lo toque y hacer saltar las protecciones.'); pon(hoy, 'Aleja a la gente de la zona mojada, no toques el tablero y busca de dónde viene el agua.'); pon(revisar, 'El tablero o enchufe mojado, antes de volver a usarlo.'); }
  if (p.has('parpadeo') && general) { sube('urgente'); pon(puede, 'Si las luces bajan o parpadean en varios lugares a la vez, el problema puede estar en la alimentación general o venir de la red.'); pon(hoy, 'Pregunta a los vecinos en qué pisos pasó. Si la calle también está afectada, avisa a la distribuidora.'); pon(revisar, 'Alimentación general y su neutro, midiendo el voltaje.'); }
  if (cada === 'ahora') sube('urgente');

  // 2. El patrón
  if (falla) {
    sube('pronto');
    if (alcance === 'sector') pon(revisar, 'Los circuitos de ese piso o sector. No hace falta partir por todo el edificio.');
    if (alcance === 'equipo') pon(revisar, 'El equipo que falla y el circuito que lo alimenta.');
    if (cuando === 'lluvia') { pon(puede, 'Si pasa cuando llueve, puede estar entrando agua a una luz exterior, un ducto o un portón.'); pon(revisar, eq.has('subterraneo') ? 'Circuitos exteriores y del subterráneo, midiendo la aislación.' : 'Circuitos exteriores, midiendo la aislación.'); pon(hoy, 'La próxima lluvia, anota qué se apagó y dónde hay agua o humedad.'); }
    if (cuando === 'uso') { pon(puede, 'Si pasa a la hora de más uso, ese circuito puede estar trabajando cerca de su límite.'); pon(revisar, 'Consumo del circuito a esa hora.'); pon(hoy, 'No aceptes que lo arreglen con un automático más grande: deja sin protección al cable.'); }
    if (cuando === 'partida') { pon(puede, 'Si pasa cuando parte una bomba o un motor, puede ser el motor, su protección o una baja de voltaje al partir.'); pon(revisar, 'Corriente de partida del motor, su protección y el voltaje en ese momento.'); }
    if (cuando === 'azar') { pon(puede, 'Sin un patrón claro, puede ser una conexión suelta o una falla que aparece y desaparece.'); pon(revisar, 'Conexiones y aislación del circuito afectado. Eso se encuentra midiendo.'); }
    if (!cuando || cuando === 'nose') pon(hoy, 'Cada vez que pase, anota la hora, si llovía y qué equipo estaba funcionando.');
    if (p.has('bomba') && cuando !== 'partida') { pon(puede, 'Una bomba que se detiene puede ser por su protección, el control de nivel o el motor.'); pon(revisar, 'Tablero y control de la sala de bombas.'); }
    if (p.has('bomba')) pon(hoy, 'Pregunta a quien mantiene las bombas si la de respaldo funciona, para no quedar sin agua.');
    if (general && !p.has('parpadeo')) { pon(puede, 'Si se corta una torre completa o todo el condominio, puede ser la alimentación general o un corte de la distribuidora.'); pon(revisar, 'Alimentación y protección general.'); pon(hoy, 'Averigua con la distribuidora si hubo un corte en esas fechas.'); }
  }
  if (p.has('emergencia')) { sube('pronto'); pon(puede, 'Las luces de emergencia que no encienden pueden tener la batería agotada o su circuito cortado.'); pon(hoy, 'Anota el piso y el lugar de cada luz de emergencia que no enciende.'); pon(revisar, 'Baterías y circuito de las luces de emergencia.'); }

  // 3. El motivo
  if (r.motivo === 'cuenta') { pon(puede, eq.has('bombas') ? 'La cuenta puede subir por la tarifa o por más consumo. Una fuga de agua, por ejemplo, hace partir más veces la bomba.' : 'La cuenta puede subir por la tarifa o por más consumo.'); pon(hoy, 'Compara los kWh de la boleta con el mismo mes del año pasado. Si son parecidos, lo que subió fue la tarifa.'); pon(revisar, eq.has('bombas') ? 'Luces encendidas de día, horarios y partidas de las bombas.' : 'Luces encendidas de día, horarios y equipos que no se apagan.'); pon(mandar, 'Las boletas de luz común de los últimos meses.'); }
  if (r.motivo === 'cargadores') { pon(puede, 'Antes de elegir cargadores hay que saber cuánta capacidad le queda al edificio.'); pon(revisar, 'Capacidad disponible del empalme y de los cables principales.'); pon(hoy, 'Averigua cuántos vecinos quieren cargador y en qué estacionamientos.', { href: '/servicios-electricos/cargador-auto-electrico/', ancla: 'Cómo se instalan' }); pon(mandar, 'Cuántos cargadores quieren y una boleta de luz común.'); }
  if (r.motivo === 'pedido') { pon(hoy, 'Pide por escrito qué documento te exigen. Un informe, un certificado TE1 y un programa de mantención son cosas distintas.'); pon(mandar, 'La carta o el correo donde te lo piden.'); }
  if (r.motivo === 'recien') pon(hoy, 'Pide a la administración anterior los planos, los informes y los contactos de quienes mantienen bombas, ascensores y generador.');

  // 4. El edificio
  if (r.edad === '5' && (falla || p.has('emergencia'))) pon(hoy, 'Antes de pagar la reparación, mira la fecha de recepción municipal: la ley da cinco años para reclamar fallas de las instalaciones a quien vendió el edificio.', { href: GARANTIA, ancla: 'Ver la ley explicada' });
  if (r.edad === 'mas') { pon(puede, 'Con más de 30 años puede haber partes originales. La edad sola no dice que estén malas.'); pon(revisar, 'Tableros y cables principales originales, midiendo su estado.'); }
  if (r.informe === 'pendientes') { sube('pronto'); pon(revisar, 'Los pendientes del último informe, antes que lo demás.'); pon(mandar, 'El último informe eléctrico.'); }
  if (r.informe === 'vieja') { pon(revisar, 'Qué cambió desde el último informe.'); pon(mandar, 'El último informe eléctrico.'); }
  if (r.informe === 'nose') pon(revisar, 'Una primera revisión completa, para tener con qué comparar después.');
  if (r.motivo === 'mantencion' && !revisar.length) pon(revisar, 'Tableros, luces de emergencia y los equipos que marcaste.');

  const algo = Boolean(r.motivo || p.size);
  const sinFalla = algo && !falla && !p.has('emergencia') && p.has('nada');
  if (algo) { pon(mandar, 'Foto del tablero por fuera, sin abrirlo.'); if (falla) pon(mandar, 'Fecha y hora de las últimas veces que pasó.'); }
  const otros = ['ascensor', 'grupo'].filter((x) => eq.has(x)).map((x) => TXT.equipos[x]);
  const nota = otros.length ? `${otros.join(' y ').replace(/^./, (c) => c.toUpperCase())}: los mantiene su servicio técnico. Nosotros revisamos la alimentación eléctrica que les llega.` : '';
  return { algo, nivel, sinFalla, puede, revisar, hoy, mandar, nota };
}

/** Ficha que llega por WhatsApp: ordenada, para priorizar y cotizar. */
export function ficha(r, comuna = '') {
  const t = (id) => TXT[id][r[id]] || ''; const v = (id) => (r[id] || []).map((x) => TXT[id][x]).filter(Boolean).join('; ');
  const falla = hayFalla(r); const d = deducir(r);
  const lineas = [
    ['Comuna', comuna.trim()], ['Motivo', t('motivo')], ['Qué ha pasado', v('pasa')],
    ['Afecta', falla && t('alcance')], ['Cuándo', falla && t('cuando')], ['Cada cuánto', falla && t('frecuencia')],
    ['Condominio', [t('tipo'), t('unidades'), t('edad')].filter(Boolean).join(', ')], ['Tiene', v('equipos')], ['Última revisión', t('informe')],
    ['Prioridad según la página', d.algo && !d.sinFalla && PRIORIDAD[d.nivel].toLowerCase()],
  ].filter(([, x]) => x).map(([k, x]) => `${k}: ${x}`);
  return ['Hola Felipe, administro un condominio y quiero cotizar una revisión eléctrica.', ...(lineas.length ? ['', ...lineas] : [])].join('\n');
}
