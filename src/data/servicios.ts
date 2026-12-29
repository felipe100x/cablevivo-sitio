// Páginas propias por servicio (29 dic 2026, auditoría y estudio de
// competencia pedidos por Felipe). Search Console: 637 impresiones y
// ninguna de alguien que busca contratar; la competencia tiene una
// página por servicio. Cada una responde una necesidad distinta y trae
// una herramienta que sirve aunque la persona no escriba. Reglas: sin
// precios fijos de visita, sin plazos de respuesta ni testimonios
// inventados, solo se mira desde afuera (nunca abrir un tablero).
// No hay páginas por comuna: serían copias con el nombre cambiado.
export type Nivel = 'urgente' | 'pronto' | 'planificar' | 'dato';
export interface Opcion { t: string; m?: string; n?: Nivel; nota?: string; href?: string; ancla?: string }
export interface Grupo { p: string; tipo: 'una' | 'varias'; o: Opcion[] }
export interface Servicio {
  slug: string; corto: string; menu: string; escena: string; titulo: string; desc: string; h1: string; bajada: string;
  saludo: string;
  revision: { titulo: string; ayuda: string; vacio: string; bien: string; grupos: Grupo[] };
  secciones: { h: string; p?: string[]; l?: string[]; pasos?: string[] }[];
  faq: [string, string][];
  guias: [string, string][];
  fuentes: { t: string; href: string }[];
}

const SINO = (p: string, corto: string, n: Nivel, nota: string): Grupo => ({
  p, tipo: 'una', o: [
    { t: 'Sí' },
    { t: 'No', m: corto, n, nota },
    { t: 'No sé', m: `${corto} (por confirmar)`, n: 'dato', nota: `Por averiguar: ${corto}.` },
  ],
});

const CHILEATIENDE = 'https://www.chileatiende.gob.cl/fichas/2656-declaracion-de-instalaciones-a-traves-de-e-declarador';
const DS8 = 'https://www.sec.cl/reglamento-de-seguridad-de-las-instalaciones-de-consumo-de-energia-electrica-decreto-08/';

export const SERVICIOS: Servicio[] = [
  {
    slug: 'condominios', corto: 'Condominios y edificios', menu: 'Mantención e informe para el comité', escena: 'mantencion',
    titulo: 'Mantención eléctrica para condominios y edificios | Santiago',
    desc: 'Revisamos tableros, luces de emergencia, bombas y estacionamientos. Informe con fotos y prioridades para el comité. Instalador SEC clase A.',
    h1: 'Mantención eléctrica para condominios y edificios',
    bajada: 'Revisamos los espacios comunes y te entregamos un informe con fotos que dice qué es urgente, qué puede esperar y qué se propone. Listo para llevarlo al comité.',
    saludo: 'Hola Felipe, administro un condominio y quiero cotizar una revisión eléctrica.',
    revision: {
      titulo: 'Revisa tu edificio en 2 minutos',
      ayuda: 'Responde mirando desde afuera. No abras tableros ni toques nada.',
      vacio: 'Responde y aquí se arma tu lista de pendientes, ordenada por urgencia.',
      bien: 'Con lo que respondiste no aparece nada pendiente. Aun así, una revisión con mediciones encuentra lo que no se ve desde afuera.',
      grupos: [
        SINO('¿La sala eléctrica está con llave y sin cosas guardadas?', 'la sala eléctrica no está con llave o tiene cosas guardadas', 'urgente', 'Despeja la sala eléctrica y ciérrala con llave. Guardar cosas ahí es riesgo de incendio y estorba en una emergencia.'),
        SINO('¿Los tableros están sin olor a quemado, sin zumbido y sin marcas oscuras?', 'hay olor a quemado, zumbido o marcas oscuras en un tablero', 'urgente', 'Olor, zumbido o marcas oscuras indican calor en una conexión. Que nadie lo toque y pide una revisión cuanto antes.'),
        SINO('¿Las luces de emergencia encienden cuando se corta la luz?', 'hay luces de emergencia que no encienden', 'urgente', 'Las luces de emergencia tienen que encender solas. Anota piso y ubicación de las que fallan.'),
        SINO('¿Pasan meses sin que salte un automático de los espacios comunes?', 'salta seguido un automático de los espacios comunes', 'pronto', 'Un automático que salta seguido está avisando de una sobrecarga o una falla. No se arregla poniendo uno más grande.'),
        SINO('¿Las bombas de agua parten sin cortes ni alarmas?', 'las bombas de agua tienen cortes o alarmas', 'pronto', 'Conviene revisar el tablero de las bombas antes de que el edificio quede sin agua.'),
        SINO('¿Cada automático tiene escrito qué corta?', 'hay tableros sin rotular', 'planificar', 'Rotular los tableros es rápido y evita cortar el circuito equivocado en una emergencia.'),
        SINO('¿Tienen un informe eléctrico de este año?', 'no hay informe eléctrico de este año', 'planificar', 'Sin informe no hay con qué comparar. Es el punto de partida de la mantención.'),
        SINO('¿Guardan los planos eléctricos del edificio?', 'no están los planos eléctricos', 'planificar', 'Busca los planos con la inmobiliaria o en el archivo del condominio. Acortan cualquier reparación.'),
      ],
    },
    secciones: [
      { h: 'Qué revisamos', l: ['Tableros generales y de cada piso: conexiones, protecciones, limpieza y rotulado.', 'Luces de emergencia, pasillos, escaleras y accesos.', 'Tablero y control de la sala de bombas.', 'Estacionamientos: iluminación, enchufes y capacidad para cargadores de autos.'] },
      { h: 'Qué recibe el comité', p: ['Un informe donde cada punto lleva foto, ubicación, urgencia y propuesta, escrito para alguien que no sabe de electricidad. Aparte va la cotización separada por partidas, para que puedan aprobar todo o partir por lo urgente.'] },
      { h: 'Qué le toca al administrador', p: ['La Ley de Copropiedad (21.442, artículo 20) incluye entre las funciones del administrador hacer lo necesario para que las instalaciones que lo requieran tengan sus mantenciones, inspecciones y certificaciones. Un informe con fecha y fotos deja por escrito qué se revisó y qué se propuso.'] },
      { h: 'Cómo partimos', pasos: ['Nos mandas la comuna, cuántos pisos o casas son y qué te preocupa.', 'Te decimos el valor de la visita antes de agendar.', 'Revisamos con quien tú designes y avisamos antes si hay que cortar la luz.', 'Entregas el informe y la cotización al comité. Si deciden seguir, acordamos cada cuánto volver.'] },
    ],
    faq: [
      ['¿Cada cuánto conviene hacer mantención eléctrica en un edificio?', 'Depende de la antigüedad, los equipos y el uso. Primero se revisa y con ese resultado se propone un calendario: lo que trabaja todos los días, como las bombas, se mira más seguido que lo demás.'],
      ['¿Tienen que cortar la luz a los departamentos?', 'Buena parte se revisa sin cortar a los departamentos. Si un trabajo lo exige por seguridad, acordamos antes el día, la hora y la duración, para que avises a los residentes.'],
      ['¿Pueden trabajar junto a nuestro electricista o conserje?', 'Sí. Quien conoce el edificio ayuda mucho en la primera visita, sobre todo si no hay planos.'],
      ['¿Emiten factura?', 'Sí, a nombre de Globalservices SpA. También mandamos los datos que necesites para ingresarnos como proveedor.'],
    ],
    guias: [['/guias/fallas/bomba-no-arranca-condensador/', 'La bomba no arranca'], ['/guias/fallas/por-que-zumba-un-contactor/', 'Por qué zumba un contactor'], ['/servicios-electricos/cargador-auto-electrico/', 'Cargadores de autos en el edificio']],
    fuentes: [{ t: 'Ley 21.442 de Copropiedad Inmobiliaria, artículo 20 (Biblioteca del Congreso)', href: 'https://www.bcn.cl/leychile/navegar?idNorma=1174663' }],
  },
  {
    slug: 'certificado-te1', corto: 'Certificado TE1', menu: 'Obra nueva, ampliación o regularizar', escena: 'te1',
    titulo: 'Certificado TE1 en Santiago: qué es y cómo se obtiene',
    desc: 'Qué es el TE1, cuándo te lo piden y qué necesitas. Lo declara un instalador autorizado SEC clase A después de revisar tu instalación.',
    h1: 'Certificado TE1: qué es, cuándo te lo piden y cómo lo hacemos',
    bajada: 'El TE1 es la declaración de una instalación eléctrica interior ante la SEC. La presenta un instalador autorizado, que responde por lo que firma. Por eso primero revisamos y después declaramos.',
    saludo: 'Hola Felipe, necesito un certificado TE1.',
    revision: {
      titulo: '¿Qué trámite te sirve?',
      ayuda: 'Elige tu caso. A veces te piden un TE1 y en realidad es otro.',
      vacio: 'Elige tu caso y te decimos qué trámite corresponde y qué juntar.',
      bien: '',
      grupos: [
        { p: '¿Cuál es tu caso?', tipo: 'una', o: [
          { t: 'Construcción nueva', m: 'es una construcción nueva', n: 'dato', nota: 'Corresponde un TE1. Lo ideal es que el instalador entre antes de cerrar los muros, porque después hay partes que ya no se ven.' },
          { t: 'Amplié o remodelé', m: 'hice una ampliación o remodelación', n: 'dato', nota: 'Una instalación ampliada o modificada también se declara con TE1. Si tienes el certificado anterior, sirve de punto de partida.' },
          { t: 'Me lo pide la distribuidora', m: 'me lo pide la distribuidora por un medidor o por más potencia', n: 'dato', nota: 'Para un medidor nuevo o más potencia, la distribuidora suele pedir el TE1. Guarda la carta o el correo donde te lo piden: dice exactamente qué necesitan.', href: '/guias/instalaciones/empalme-electrico-chile/', ancla: 'Cómo funciona el empalme' },
          { t: 'Me lo pide la municipalidad', m: 'me lo pide la municipalidad', n: 'dato', nota: 'Se usa para la recepción de la obra o para una patente. Pide por escrito qué dirección y qué destino debe decir.' },
          { t: 'La casa nunca tuvo', m: 'la instalación nunca se declaró', n: 'dato', nota: 'Se puede regularizar. Hay que revisar todo y corregir lo que no cumpla antes de declarar.' },
          { t: 'Puse paneles solares', m: 'instalé paneles solares', n: 'dato', nota: 'Para paneles que se conectan a la red el trámite es otro: el TE4.', href: '/guias/energia-solar/net-billing-chile/', ancla: 'Cómo funciona Net Billing' },
          { t: 'Es por un cargador de auto', m: 'es por un cargador de auto eléctrico', n: 'dato', nota: 'El cargador se declara con otro trámite: el TE6.', href: '/servicios-electricos/cargador-auto-electrico/', ancla: 'Ver instalación de cargadores' },
        ] },
        { p: '¿Qué tienes a mano?', tipo: 'varias', o: [{ t: 'Foto del tablero', m: 'tengo foto del tablero' }, { t: 'Boleta de luz', m: 'tengo la boleta de luz' }, { t: 'Planos eléctricos', m: 'tengo planos eléctricos' }, { t: 'Un TE1 anterior', m: 'tengo un TE1 anterior' }] },
      ],
    },
    secciones: [
      { h: 'Tres cosas que casi nadie te dice', l: ['El trámite en la SEC no tiene costo. Lo que pagas es el trabajo del instalador: revisar, medir, corregir, dibujar los planos y responder por la firma.', 'El TE1 no vence. Pero si después cambias o amplías la instalación, esa parte se declara de nuevo.', 'El TE1 no es una visita de la SEC. El instalador declara que la instalación cumple y asume la responsabilidad; la SEC puede fiscalizar después. Si alguien te ofrece el certificado sin ir a ver, desconfía.'] },
      { h: 'Cómo lo hacemos', pasos: ['Revisamos la instalación completa y medimos: aislación, protecciones y puesta a tierra, entre otras pruebas.', 'Te entregamos por escrito lo que no cumple y cuánto cuesta corregirlo.', 'Se corrige. Si ya cumple, pasamos directo al paso siguiente.', 'Preparamos los documentos y declaramos en el sistema de la SEC.', 'Cuando queda inscrita, te mandamos el certificado.'] },
      { h: 'Cuánto demora', p: ['La SEC informa un plazo de respuesta de 10 días hábiles para esta declaración. El tiempo total depende de cuánto haya que corregir antes, y eso se sabe después de la visita.'] },
    ],
    faq: [
      ['¿Cuánto cuesta un certificado TE1?', 'Depende del tamaño de la instalación y de lo que haya que corregir. Cotizamos la visita según la distancia y, después de revisar, te damos el valor del trabajo por escrito. Así no pagas por un certificado que después te rechacen.'],
      ['¿Me lo pueden hacer sin visita?', 'No. Quien firma responde ante la SEC por una instalación que tiene que haber revisado.'],
      ['¿Puedo hacer el TE1 yo mismo si soy el dueño?', 'No. Lo presenta un instalador con licencia de la SEC, de la clase que corresponda al tamaño de la instalación. La clase A no tiene límite de potencia.'],
      ['¿Cómo compruebo que el instalador está autorizado?', 'Busca su nombre en el registro oficial de instaladores de la SEC. Hazlo siempre, también con nosotros.'],
    ],
    guias: [['/guias/instalaciones/empalme-electrico-chile/', 'El empalme eléctrico, explicado'], ['/guias/fallas/tierra-de-proteccion-puesta-a-tierra/', 'Para qué sirve la puesta a tierra'], ['/servicios-electricos/tableros-electricos/', 'Tableros eléctricos']],
    fuentes: [{ t: 'Declaración de instalaciones por e-Declarador: costo, vigencia y plazos (ChileAtiende)', href: CHILEATIENDE }, { t: 'Reglamento de instalaciones de consumo, DS 8, y pliego RIC N° 19 de puesta en servicio (SEC)', href: DS8 }],
  },
  {
    slug: 'cargador-auto-electrico', corto: 'Cargadores de autos', menu: 'En casa, empresa o edificio', escena: 'cargador',
    titulo: 'Instalación de cargador para auto eléctrico en Santiago',
    desc: 'Instalamos tu cargador en casa, empresa o edificio: vemos si tu instalación lo resiste, hacemos un circuito propio y lo declaramos con TE6.',
    h1: 'Instalación de cargador para auto eléctrico',
    bajada: 'Primero vemos si tu instalación lo resiste. Después hacemos un circuito solo para el cargador y lo declaramos en la SEC con el trámite TE6.',
    saludo: 'Hola Felipe, quiero instalar un cargador para auto eléctrico.',
    revision: {
      titulo: 'Arma tu pedido en tres toques',
      ayuda: 'Con esto y dos fotos podemos orientarte antes de la visita.',
      vacio: 'Responde y te decimos qué cambia en tu caso.',
      bien: 'Es un caso sencillo de partida. Mándanos dos fotos: el tablero cerrado y el lugar donde quieres el cargador.',
      grupos: [
        { p: '¿Dónde lo quieres?', tipo: 'una', o: [
          { t: 'Casa', m: 'es en una casa' },
          { t: 'Edificio o condominio', m: 'es en un edificio', n: 'pronto', nota: 'Habla con la administración antes de comprar el cargador. Normalmente se pasa por espacios comunes, así que hay que ver el reglamento o un acuerdo de la asamblea, y si el edificio tiene capacidad.' },
          { t: 'Empresa', m: 'es en una empresa', n: 'dato', nota: 'Dinos cuántos autos cargarían a la vez: eso define la potencia y si conviene repartirla entre cargadores.' },
        ] },
        { p: '¿A qué distancia está del tablero?', tipo: 'una', o: [
          { t: 'Menos de 5 m', m: 'está a menos de 5 metros del tablero' },
          { t: 'De 5 a 20 m', m: 'está entre 5 y 20 metros del tablero', n: 'dato', nota: 'Mide por donde iría el cable, no en línea recta. Así la cotización sale más exacta.' },
          { t: 'Más de 20 m', m: 'está a más de 20 metros del tablero', n: 'dato', nota: 'En un recorrido largo se pierde tensión y puede hacer falta un cable más grueso.', href: '/calculadoras/caida-de-tension/', ancla: 'Calcula cuánto se pierde' },
          { t: 'No sé', m: 'no sé la distancia al tablero' },
        ] },
        { p: '¿Ya tienes el cargador?', tipo: 'una', o: [
          { t: 'Sí', m: 'ya tengo el cargador', n: 'dato', nota: 'Mándanos una foto de la etiqueta del cargador: ahí sale la potencia.' },
          { t: 'Todavía no', m: 'todavía no tengo cargador', n: 'dato', nota: 'Espera a la revisión antes de comprar. El cargador tiene que calzar con tu auto y con la potencia que tienes contratada.' },
        ] },
      ],
    },
    secciones: [
      { h: 'Por qué no conviene un enchufe común', p: ['Un auto carga muchas horas seguidas. Un enchufe de casa no está pensado para trabajar así todas las noches: si está gastado o el cable es delgado, se calienta. El cargador va con su propio circuito y sus propias protecciones.'] },
      { h: 'Qué vemos antes de instalar', l: ['Qué potencia tienes contratada y cuánta usas en tu casa.', 'Si el tablero tiene espacio y está en buen estado.', 'El recorrido del cable y si hay que perforar.', 'La puesta a tierra.'] },
      { h: 'Qué queda por escrito en la cotización', l: ['El circuito completo: cable, canalización, protecciones y mano de obra.', 'La declaración TE6 en la SEC.', 'Lo que no incluye. Por ejemplo, subir la potencia del empalme se tramita con la distribuidora y se cotiza aparte.'] },
      { h: 'En un edificio', p: ['Un cargador suelto es fácil. El problema aparece cuando ya son varios. Por eso conviene que la comunidad revise una vez cuánta capacidad queda y decida cómo se va a medir el consumo de cada uno, antes de que cada vecino lo resuelva por su lado.'] },
    ],
    faq: [
      ['¿Qué es el TE6?', 'Es el trámite con que un instalador autorizado declara ante la SEC la instalación de un cargador de vehículos eléctricos.'],
      ['¿Tengo que aumentar la potencia de mi casa?', 'No siempre. Depende de lo que tienes contratado, de lo que usas y del cargador. Muchas veces se puede cargar de noche, cuando el resto de la casa consume poco. Se calcula en la visita.'],
      ['¿Venden el cargador?', 'Te ayudamos a elegir uno que calce con tu auto y tu instalación. Si ya lo tienes, instalamos el tuyo después de revisarlo.'],
      ['¿Cuánto cuesta instalarlo?', 'Cambia con la distancia al tablero, la potencia y el estado de la instalación. Con dos fotos y los metros te orientamos, y la cotización final va por escrito.'],
    ],
    guias: [['/calculadoras/seccion-de-cable/', 'Qué cable se necesita'], ['/guias/fallas/enchufe-se-calienta/', 'Por qué se calienta un enchufe'], ['/precio-kwh-por-comuna/', 'Cuánto cuesta el kWh en tu comuna']],
    fuentes: [{ t: 'Normativa de sistemas de carga y trámite TE6 (Ministerio de Energía)', href: 'https://energia.gob.cl/electromovilidad/reglamentacion/normativa-sistemas-de-carga' }],
  },
  {
    slug: 'tableros-electricos', corto: 'Tableros eléctricos', menu: 'Cambio, orden y protecciones', escena: 'automatico',
    titulo: 'Cambio y reparación de tableros eléctricos en Santiago',
    desc: 'Cambiamos y ordenamos tableros eléctricos: diferencial, automáticos correctos y cada circuito rotulado. Instalador autorizado SEC clase A.',
    h1: 'Cambio y reparación de tableros eléctricos',
    bajada: 'El tablero corta la luz cuando algo anda mal. Si está viejo, caliente o le falta el diferencial, no te está cuidando. Lo revisamos, lo ordenamos y dejamos escrito qué corta cada automático.',
    saludo: 'Hola Felipe, quiero cotizar la revisión o el cambio de un tablero eléctrico.',
    revision: {
      titulo: '¿Tu tablero necesita revisión?',
      ayuda: 'Marca lo que veas con la tapa cerrada. Nunca la abras.',
      vacio: 'Marca lo que ves y te decimos qué tan urgente es.',
      bien: '',
      grupos: [{ p: '¿Qué le pasa?', tipo: 'varias', o: [
        { t: 'Está caliente o huele a quemado', m: 'está caliente o huele a quemado', n: 'urgente', nota: 'Deja de usar los equipos grandes y no lo toques. Si hay humo o llama, sal y llama a Bomberos al 132.' },
        { t: 'Zumba o chisporrotea', m: 'zumba o chisporrotea', n: 'urgente', nota: 'Ese ruido viene de una conexión suelta o una pieza dañada. No esperes a que falle.' },
        { t: 'Tiene agua u óxido', m: 'tiene humedad u óxido', n: 'urgente', nota: 'No lo toques, y menos con las manos o el piso mojados. Hay que encontrar por dónde entra el agua antes de cambiar piezas.' },
        { t: 'No tiene botón de prueba', m: 'no veo un diferencial con botón de prueba', n: 'pronto', nota: 'El botón marcado T o TEST es del diferencial, el que protege a las personas de una descarga. Si no lo ves, puede que falte.' },
        { t: 'Salta seguido', m: 'salta seguido', n: 'pronto', nota: 'Puede ser una sobrecarga o un equipo malo. Cambiar el automático por uno más grande es peligroso: el cable se quema antes de que corte.', href: '/guias/fallas/por-que-salta-el-automatico/', ancla: 'Por qué salta el automático' },
        { t: 'Nadie sabe qué corta cada uno', m: 'no está rotulado', n: 'planificar', nota: 'Rotular es rápido y sirve en cualquier emergencia.' },
        { t: 'No queda espacio', m: 'no queda espacio para más circuitos', n: 'planificar', nota: 'Si vas a poner aire acondicionado, horno o un cargador de auto, conviene pensar el tablero completo de una vez.' },
        { t: 'Es muy antiguo o tiene tapones', m: 'es muy antiguo', n: 'pronto', nota: 'Un tablero con tapones o fusibles viejos no tiene las protecciones de uno actual.' },
      ] }],
    },
    secciones: [
      { h: 'Qué hacemos', l: ['Medimos y revisamos cada circuito antes de cambiar piezas.', 'Ponemos el diferencial y los automáticos que le corresponden a cada cable.', 'Ordenamos el cableado y apretamos las conexiones.', 'Dejamos rotulado qué corta cada automático.', 'Probamos contigo el botón del diferencial antes de irnos.'] },
      { h: 'Qué pide hoy el reglamento', p: ['Para una instalación nueva en Chile, los circuitos de alumbrado llevan diferencial de 30 mA como máximo (RIC N° 10), y el tablero va rotulado y con un 25 % de espacio libre para crecer (RIC N° 02). Un tablero antiguo puede no tenerlo, y es buena referencia para decidir qué mejorar primero.'] },
      { h: '¿Reparar o cambiar?', p: ['Si la caja está sana y los automáticos son buenos, muchas veces basta con ordenar y agregar lo que falta. Si hay calor, óxido o no caben las protecciones, conviene cambiarlo. Te mostramos las fotos y las dos opciones, con su valor por separado cuando ambas sirven.'] },
    ],
    faq: [
      ['¿Cuánto rato me quedo sin luz?', 'Depende del tamaño del tablero. Te decimos la duración antes de agendar, para que prepares el refrigerador y lo que no pueda quedar sin energía.'],
      ['¿Hay que declarar el cambio en la SEC?', 'Si la instalación se amplía o se modifica, sí corresponde declararla con un TE1. En la visita te decimos si es tu caso.'],
      ['¿Puedo cambiar el automático por uno más grande para que no salte?', 'No. El automático cuida al cable. Si pones uno más grande, el cable puede quemarse sin que nada corte la luz.'],
      ['¿Cuánto cuesta cambiar un tablero?', 'Depende de cuántos circuitos tiene y del estado del cableado. Con una foto del tablero cerrado te orientamos, y el valor final va por escrito.'],
    ],
    guias: [['/guias/fallas/por-que-salta-el-automatico/', 'Por qué salta el automático'], ['/guias/fallas/diferencial-salta-cuando-llueve/', 'El diferencial salta cuando llueve'], ['/servicios-electricos/certificado-te1/', 'Certificado TE1']],
    fuentes: [{ t: 'Pliegos técnicos RIC N° 02 (tableros, puntos 5.3.6, 5.3.7 y 6.1.16.3) y RIC N° 10 (uso general, punto 5.1.3.5), SEC', href: DS8 }],
  },
  {
    slug: 'electricista-a-domicilio', corto: 'Electricista a domicilio', menu: 'Fallas, cortes y enchufes', escena: 'falla',
    titulo: 'Electricista a domicilio en Santiago: fallas y cortes de luz',
    desc: '¿Se corta la luz, salta el automático o se calienta un enchufe? Dinos qué pasa y tu comuna. Buscamos la causa y la reparamos. SEC clase A.',
    h1: 'Electricista a domicilio para fallas y cortes de luz',
    bajada: 'Vamos, buscamos la causa con instrumentos y la reparamos. Antes de agendar te decimos cuánto vale la visita hasta tu comuna.',
    saludo: 'Hola Felipe, necesito un electricista a domicilio.',
    revision: {
      titulo: '¿Qué está pasando ahora?',
      ayuda: 'Elige lo más parecido y te decimos qué hacer mientras tanto.',
      vacio: 'Elige lo que pasa y te decimos qué hacer ahora, sin abrir nada.',
      bien: '',
      grupos: [{ p: '¿Qué pasa?', tipo: 'una', o: [
        { t: 'Hay humo, chispas u olor a quemado', m: 'hay chispas u olor a quemado', n: 'urgente', nota: 'Aléjate. Si hay humo o llama, sal con todos y llama a Bomberos al 132. Baja el automático general solo si puedes hacerlo sin acercarte al peligro.' },
        { t: 'Me da la corriente al tocar algo', m: 'da la corriente al tocar un artefacto o una llave', n: 'urgente', nota: 'No lo toques más. Baja el automático de ese circuito, sin tocar el artefacto, y que nadie lo use.', href: '/guias/fallas/tierra-de-proteccion-puesta-a-tierra/', ancla: 'Por qué da la corriente' },
        { t: 'Las luces suben y bajan solas', m: 'las luces suben y bajan solas', n: 'urgente', nota: 'Puede ser el neutro cortado, y eso quema artefactos. Baja el automático general y desenchufa los artefactos antes de volver a subirlo.', href: '/guias/fallas/neutro-cortado-voltaje-sube-baja/', ancla: 'Qué es el neutro cortado' },
        { t: 'Un enchufe se calienta', m: 'un enchufe se calienta', n: 'pronto', nota: 'Baja el automático de ese circuito, desenchufa y no lo uses más hasta que lo revisen.', href: '/guias/fallas/enchufe-se-calienta/', ancla: 'Por qué se calienta' },
        { t: 'Salta el automático o el diferencial', m: 'salta el automático o el diferencial', n: 'pronto', nota: 'Desenchufa todo lo de ese circuito y súbelo una sola vez. Si vuelve a saltar, déjalo abajo.', href: '/diagnostico/', ancla: 'Hacer el diagnóstico guiado' },
        { t: 'Se fue la luz en parte de la casa', m: 'se fue la luz en una parte de la casa', n: 'pronto', nota: 'Mira el tablero sin abrirlo. Si hay un automático abajo, súbelo una sola vez. Si están todos arriba, no insistas: hay que revisar.' },
        { t: 'Se fue la luz en toda la casa', m: 'se fue la luz en toda la casa', n: 'dato', nota: 'Pregunta a un vecino. Si también está sin luz, es la red: avisa a tu distribuidora, el número está en la boleta. Si es solo tu casa, escríbenos.' },
        { t: 'Quiero agregar o cambiar luces y enchufes', m: 'quiero agregar o cambiar luces y enchufes', n: 'dato', nota: 'Junta todos los arreglos en una sola lista: así se aprovecha una visita.' },
      ] }],
    },
    secciones: [
      { h: 'Qué incluye la visita', l: ['Escuchar qué pasa y desde cuándo.', 'Revisar el tablero y el circuito con instrumentos.', 'Explicarte la causa en palabras simples.', 'Una cotización por escrito, con lo que incluye y lo que no.'] },
      { h: 'Qué no hacemos', l: ['No reemplazamos piezas para probar suerte: primero se mide.', 'No tocamos el medidor ni el empalme, que son de la distribuidora.', 'No dejamos funcionando algo que sabemos que es peligroso.'] },
      { h: 'Ayúdanos a llegar preparados', pasos: ['Manda tu comuna y qué pasa.', 'Suma una foto del tablero cerrado y del enchufe o equipo que falla, sin tocarlos.', 'Cuéntanos si pasa siempre o solo con lluvia, con la lavadora o a cierta hora. Ese detalle ahorra tiempo.'] },
    ],
    faq: [
      ['¿Cuánto cuesta la visita?', 'Depende de la distancia y del trabajo. Con tu comuna y una foto te decimos el valor antes de agendar.'],
      ['¿A qué comunas van?', 'A toda la Región Metropolitana, incluidos Buin, Paine, Calera de Tango y Melipilla. También a Rancagua y Los Andes.'],
      ['¿Por qué contratar a alguien autorizado por la SEC?', 'Porque tiene licencia, aparece en un registro público y puede declarar la instalación. Si después necesitas un certificado, no tienes que empezar de nuevo con otra persona.'],
      ['¿Atienden por teléfono?', 'Atendemos por WhatsApp y por correo. Así queda todo por escrito, con las fotos incluidas.'],
    ],
    guias: [['/diagnostico/', 'Diagnóstico guiado de fallas'], ['/guias/fallas/', 'Todas las guías de fallas'], ['/servicios-electricos/tableros-electricos/', 'Tableros eléctricos']],
    fuentes: [],
  },
];

/** Qué servicio ofrecer al final de cada guía o herramienta. */
export function servicioPara(ruta: string): Servicio | undefined {
  const r: [RegExp, string][] = [
    [/contactor/, 'condominios'], [/empalme/, 'certificado-te1'],
    [/automatico|diferencial/, 'tableros-electricos'], [/\/fallas\/|diagnostico/, 'electricista-a-domicilio'],
  ];
  const s = r.find(([re]) => re.test(ruta))?.[1];
  return SERVICIOS.find((x) => x.slug === s);
}
