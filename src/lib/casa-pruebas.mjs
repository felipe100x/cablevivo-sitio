// Qué se puede probar en la casa 3D y qué responde (31 dic 2026).
// Lógica pura, sin DOM ni three.js: la usan la página, el dibujo y las pruebas.
// Todas las cifras y reglas salen de guías ya publicadas en el sitio:
// enchufe-se-calienta, por-que-salta-el-automatico, neutro-cortado,
// bomba-no-arranca, empalme-electrico-chile y la calculadora solar.

export const VOLTIOS = 220;
export const KWH_POR_PANEL = 69.6; // panel de 550 W en Santiago, con margen
export const miles = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
export const coma = (n, d = 1) => (Math.round(n * 10 ** d) / 10 ** d).toFixed(d).replace('.', ',').replace(/,0+$/, '');

export const PUNTOS = [
  { id: 'enchufe', nombre: 'Enchufe', tipo: 'carga', titulo: '¿Cuánto aguanta un solo enchufe?',
    pide: '¿Qué tienes en la misma regleta? Toca los aparatos para enchufarlos.',
    limites: [{ id: '10', w: 2200, a: 10 }], limite: '10', fijo: null,
    cargas: [['hervidor', 'Hervidor', 2000], ['estufa', 'Estufa eléctrica', 2000], ['plancha', 'Plancha', 1800], ['horno', 'Horno eléctrico', 2200]],
    aviso: 'Quema o huele a quemado',
    base: 'El calor aparece donde el contacto está flojo o la carga es demasiada. Deja de usarlo. Si huele a quemado, corta ese circuito en el tablero y no abras la placa.',
    guia: '/guias/fallas/enchufe-se-calienta/', leer: 'Qué hacer si el enchufe se calienta', cotiza: 'luces' },
  { id: 'tablero', nombre: 'Tablero', tipo: 'sintoma', titulo: '¿Por qué salta el automático?',
    pide: '¿Cuándo salta el tuyo? Elige y míralo en la casa.',
    base: 'Si un automático salta apenas lo subes, puede ser un cortocircuito. Si salta después de un rato, puede ser una sobrecarga. No lo cambies por uno más grande: el cable quedaría sin protección.',
    sintomas: [
      { id: 'instante', nombre: 'Apenas lo subo', nivel: 'mal', lectura: 'Salta al instante', titulo: 'Puede ser un cortocircuito',
        texto: 'Desenchufa lo de ese circuito y súbelo una sola vez. Si vuelve a saltar con todo desenchufado, la falla está en los cables: déjalo abajo y pide una revisión.' },
      { id: 'rato', nombre: 'Después de un rato', nivel: 'ojo', lectura: 'Aguanta un rato y salta', titulo: 'Hay demasiado prendido a la vez',
        texto: 'Es una sobrecarga. Reparte el hervidor, el horno y la estufa en circuitos distintos. No pongas un automático más grande: el cable quedaría sin protección.' },
      { id: 'aparato', nombre: 'Al prender un aparato', nivel: 'ojo', lectura: 'Salta con un aparato', titulo: 'Lo más probable es que falle ese aparato',
        texto: 'Si con los demás no salta, déjalo desenchufado y hazlo revisar. No lo sigas usando para ver si se le pasa.' },
      { id: 'lluvia', nombre: 'Cuando llueve', nivel: 'mal', lectura: 'Salta con la lluvia', titulo: 'Puede haber una fuga de corriente',
        texto: 'La humedad deja escapar corriente. El ancho, con botón TEST, es el diferencial: protege a las personas. No lo puentees. Deja abajo el circuito del patio hasta que lo reparen.' },
    ],
    guia: '/guias/fallas/por-que-salta-el-automatico/', leer: 'Por qué salta el automático', cotiza: 'tablero' },
  { id: 'luces', nombre: 'Luces', tipo: 'sintoma', titulo: '¿Qué te dicen las luces?',
    pide: '¿Qué hacen las tuyas? Elige y compáralas en la casa.',
    base: 'Si la intensidad cambia sola cuando alguien prende un artefacto, sospecha del neutro. Desenchufa lo sensible, corta el general y llama a la distribuidora o a un instalador autorizado.',
    sintomas: [
      { id: 'unas', nombre: 'Unas brillan más y otras menos', nivel: 'mal', lectura: 'Una con exceso, otra tenue', titulo: 'Corta el general ahora',
        texto: 'Puede ser el neutro cortado: llega demasiado voltaje a unos equipos y muy poco a otros. Desenchufa lo sensible y pregunta a un vecino. Si también le pasa, llama a la distribuidora.' },
      { id: 'cambian', nombre: 'Cambian al prender algo grande', nivel: 'mal', lectura: 'Cambian con la estufa', titulo: 'Sospecha del neutro y no sigas probando',
        texto: 'Desenchufa televisor, computador y cargadores, y corta el general. Lo revisa la distribuidora si viene de la calle, o un instalador autorizado si es adentro.' },
      { id: 'todas', nombre: 'Todas tenues, también en la cuadra', nivel: 'ojo', lectura: 'Todas tenues por igual', titulo: 'El problema viene de la calle',
        texto: 'Es baja tensión de la red, no de tu casa. El reclamo es a tu distribuidora.' },
      { id: 'sector', nombre: 'Una parte de la casa sin luz', nivel: 'ojo', lectura: 'Un circuito sin corriente', titulo: 'Se cortó un solo circuito',
        texto: 'Mira si bajó su automático y súbelo una sola vez. Si está arriba y sigue sin luz, hay un cable cortado: no abras nada y pide una revisión.' },
    ],
    guia: '/guias/fallas/neutro-cortado-voltaje-sube-baja/', leer: 'Neutro cortado: cómo reconocerlo', cotiza: 'falla' },
  { id: 'bomba', nombre: 'Bomba de agua', tipo: 'sintoma', titulo: '¿Qué le pasa a tu bomba?',
    pide: '¿Qué hace la tuya? Elige y mira el motor.',
    base: 'Si zumba y no gira, el motor recibe corriente y algo le impide partir. La causa más frecuente es el condensador agotado. Puede guardar carga aunque esté desconectada, así que no la desarmes.',
    sintomas: [
      { id: 'zumba', nombre: 'Zumba y no gira', nivel: 'mal', lectura: 'Zumba y no gira', titulo: 'Apágala de inmediato',
        texto: 'Le llega corriente, pero no logra partir. Suele ser el condensador agotado o el eje trabado. Así se calienta rápido y puede quemarse. No la desarmes, el condensador puede guardar carga.' },
      { id: 'nada', nombre: 'No suena nada', nivel: 'ojo', lectura: 'No le llega corriente', titulo: 'Lo más probable es que no le llegue corriente',
        texto: 'Revisa el timer y si bajó su automático o su diferencial. Súbelo una sola vez. Si vuelve a saltar, no insistas.' },
      { id: 'apaga', nombre: 'Parte y se apaga sola', nivel: 'ojo', lectura: 'Parte, se calienta y para', titulo: 'El motor se está recalentando',
        texto: 'Su protección la apaga. Mira que tenga ventilación y agua. No la hagas partir una y otra vez: cada partida la desgasta.' },
      { id: 'sinagua', nombre: 'Gira, pero no sube agua', nivel: 'bien', lectura: 'Gira sin mover agua', titulo: 'Suele no ser eléctrico',
        texto: 'El motor funciona. Lo más común es que haya perdido el cebado o entre aire por la succión: eso lo ve un gásfiter o el técnico de la bomba.' },
    ],
    guia: '/guias/fallas/bomba-no-arranca-condensador/', leer: 'La bomba no arranca', cotiza: 'falla' },
  { id: 'cargador', nombre: 'Cargador de auto', tipo: 'carga', titulo: '¿Tu casa resiste un cargador?',
    pide: 'El auto ya está cargando. Toca lo que usas a esa misma hora.',
    limites: [{ id: '25', w: 5000, a: 25 }, { id: '40', w: 8000, a: 40 }, { id: '50', w: 10000, a: 50 }], limite: '40',
    fijo: ['Cargador de auto', 7040],
    cargas: [['termo', 'Termo eléctrico', 2200], ['horno', 'Horno eléctrico', 2200], ['estufa', 'Estufa eléctrica', 2000], ['aire', 'Aire acondicionado', 1540]],
    base: 'Un cargador usa mucha energía durante varias horas. Primero se revisa si el empalme, el tablero y el cable lo resisten; después se instala y se declara en la SEC.',
    guia: '/calculadoras/seccion-de-cable/', leer: 'Calcula qué cable necesitas', cotiza: 'cargador' },
  { id: 'empalme', nombre: 'Empalme y medidor', tipo: 'carga', titulo: '¿Cuánto puedes prender a la vez?',
    pide: 'Toca todo lo que usas al mismo tiempo en una noche de invierno.',
    limites: [{ id: '25', w: 5000, a: 25 }, { id: '40', w: 8000, a: 40 }, { id: '50', w: 10000, a: 50 }], limite: '25', fijo: null,
    cargas: [['estufa', 'Estufa eléctrica', 2000], ['hervidor', 'Hervidor', 2000], ['horno', 'Horno eléctrico', 2200], ['termo', 'Termo eléctrico', 2200], ['lavadora', 'Lavadora o secadora', 2420], ['aire', 'Aire acondicionado', 1540]],
    base: 'El empalme fija cuánta potencia puedes usar a la vez. Aumentarlo no es cambiar un automático: lo hace un instalador autorizado, con declaración TE1 en la SEC.',
    guia: '/guias/instalaciones/empalme-electrico-chile/', leer: 'Empalme eléctrico: potencia y trámite', cotiza: 'te1' },
  { id: 'paneles', nombre: 'Paneles solares', tipo: 'deslizador', titulo: '¿Cuántos paneles necesita tu casa?',
    pide: 'Mueve la barra hasta los kWh al mes que salen en tu boleta.',
    min: 50, max: 1000, paso: 10, valor: 300,
    base: 'Depende de lo que consumes al mes, de la potencia de cada panel y del sol de tu comuna. Con tu boleta a mano, la cuenta sale en menos de un minuto.',
    guia: '/calculadoras/cuantos-paneles-solares/', leer: 'Hazlo con tu comuna y tu techo', cotiza: '' },
];

const nivelDe = (parte) => (parte > 1 ? 'mal' : parte > 0.8 ? 'ojo' : 'bien');

function carga(p, { activos = [], limite = p.limite, quema = false } = {}) {
  const tope = p.limites.find((l) => l.id === limite) || p.limites[0];
  const usados = p.cargas.filter(([id]) => activos.includes(id));
  const watts = usados.reduce((a, [, , w]) => a + w, p.fijo ? p.fijo[1] : 0);
  const parte = watts / tope.w; const nivel = quema ? 'mal' : nivelDe(parte);
  const cifras = p.id === 'enchufe' ? `${miles(watts)} W de ${miles(tope.w)} W` : `${coma(watts / 1000)} kW de ${tope.w / 1000} kW`;
  const r = { nivel, parte, watts, amperes: watts / VOLTIOS, lectura: cifras };
  if (p.id === 'enchufe') {
    if (quema) return { ...r, lectura: 'Enchufe caliente', titulo: 'Deja de usarlo, aunque sea un solo aparato', texto: 'Un contacto flojo calienta el enchufe aunque la carga sea normal. Corta ese circuito en el tablero, no abras la placa y pide una revisión. Si hay humo o llama, sal y llama a Bomberos al 132.' };
    if (!watts) return { ...r, titulo: 'Todavía no hay nada enchufado', texto: 'Un enchufe común de 10 A aguanta hasta 2.200 W en total, sumando todo lo que cuelga de él.' };
    if (nivel === 'mal') return { ...r, titulo: 'Se pasó: el enchufe se está calentando', texto: `Son ${coma(r.amperes)} A en un enchufe de 10 A. La regleta no reparte la carga: la suma pasa entera por el mismo enchufe. Deja solo uno ahí y lleva ${usados.length > 2 ? 'los demás' : 'el otro'} a otro circuito.` };
    if (nivel === 'ojo') return { ...r, titulo: 'Cabe, pero solo', texto: `Usa ${coma(r.amperes)} A de los 10 A. No enchufes nada más grande en esta regleta. Prueba sumando otro aparato.` };
    return { ...r, titulo: 'Cabe sin problema', texto: `Usa ${coma(r.amperes)} A de los 10 A del enchufe.` };
  }
  const gen = `Con un automático de ${tope.a} A tienes ${tope.w / 1000} kW para toda la casa.`;
  if (p.id === 'cargador') {
    if (nivel === 'mal') return { ...r, titulo: usados.length ? 'No alcanza para todo a la vez' : 'El cargador solo ya se pasa', texto: `${gen} ${usados.length ? 'Puedes cargar cuando lo demás esté apagado, o aumentar el empalme.' : 'Hay que aumentar el empalme o elegir un cargador de menos potencia.'} Se define en la visita, antes de comprar.` };
    if (nivel === 'ojo') return { ...r, titulo: 'Alcanza justo', texto: `${gen} El auto carga por horas, así que queda muy poco para lo demás. Conviene cargar de noche.` };
    return { ...r, titulo: 'Hay espacio para el cargador', texto: `${gen} Falta revisar el tablero y el cable: el cargador va con su propio circuito y se declara en la SEC.` };
  }
  if (!watts) return { ...r, titulo: 'Todo apagado', texto: `${gen} Empieza a prender y mira cuándo se corta.` };
  if (nivel === 'mal') return { ...r, titulo: 'Se cortó la luz de toda la casa', texto: `${gen} Apaga algo antes de subirlo. Si te pasa seguido, se aumenta el empalme: no basta con cambiar el automático, lo hace un instalador autorizado con TE1.` };
  if (nivel === 'ojo') return { ...r, titulo: 'Estás al límite', texto: `${gen} Un aparato grande más y se corta.` };
  return { ...r, titulo: 'Vas bien', texto: `${gen} Todavía te quedan ${coma((tope.w - watts) / 1000)} kW.` };
}

// estado: { activos, limite, quema } | { sintoma } | { valor }
export function responder(id, estado = {}) {
  const p = PUNTOS.find((x) => x.id === id); if (!p) return null;
  if (p.tipo === 'carga') return carga(p, estado);
  if (p.tipo === 'deslizador') {
    const kwh = Math.min(p.max, Math.max(p.min, Number(estado.valor) || p.valor)); const n = Math.ceil(kwh / KWH_POR_PANEL);
    return { nivel: 'bien', paneles: n, kwh, lectura: `${n} ${n === 1 ? 'panel' : 'paneles'} de 550 W`, titulo: `Necesitas ${n} ${n === 1 ? 'panel' : 'paneles'} de 550 W`,
      texto: `Para cubrir ${miles(kwh)} kWh al mes en Santiago, con techo al norte y sin sombra. Cada panel aporta cerca de ${coma(KWH_POR_PANEL)} kWh al mes.${n > 6 ? ' En el dibujo caben 6.' : ''}` };
  }
  const s = p.sintomas.find((x) => x.id === estado.sintoma);
  return s ? { ...s } : { nivel: '', lectura: 'Funcionando normal', titulo: '', texto: p.base };
}
