// Índice del buscador (Opus 25 dic 2026): antes viajaba inline en las
// 35 páginas (~8,8 KB c/u); ahora se sirve una vez en /indice-busqueda.json
// y el buscador lo pide recién al enfocar/escribir.
// Sinónimos en lenguaje de casa por slug: lo que la gente escribe, no
// solo el título. Términos reales de cada guía, sin inventar contenido.
import { SERVICIOS } from '../data/servicios';
const CLAVES_SERVICIO: Record<string, string> = {
  condominios: 'mantencion electrica edificio comunidad comite administrador luces emergencia sala bombas informe',
  'certificado-te1': 'te1 certificado sec declarar regularizar ampliacion recepcion municipal instalador autorizado te4 te6',
  'cargador-auto-electrico': 'cargador auto vehiculo electrico te6 wallbox estacionamiento instalar',
  'tableros-electricos': 'tablero cambiar automaticos diferencial rotular caliente fusibles tapones',
  'electricista-a-domicilio': 'electricista domicilio contratar visita cotizar urgencia corte luz falla enchufe santiago',
};
const sinonimos: Record<string, string> = {
  'cuanto-consume-hervidor-estufa-artefactos': 'cuanto consume gasta hervidor estufa calefactor plancha microondas watts artefacto electrodomestico pesos mes',
  'precio-kwh-chile-leer-boleta-luz': 'precio kwh boleta luz cargo fijo cuanto cuesta electricidad cuenta',
  'net-billing-chile': 'vender inyectar excedentes boleta medidor bidireccional cuanto pagan kwh',
  'cuantos-paneles-solares-necesito-para-una-casa': 'cuantos paneles necesito consumo boleta techo kwp',
  'cuanto-cuesta-instalar-paneles-solares-en-chile': 'precio costo cuanto vale presupuesto instalacion',
  'subsidios-paneles-solares-chile': 'subsidio ayuda gobierno postulacion gratis beneficio',
  'caida-de-tension-cable-largo': 'cable largo voltaje llega poca fuerza seccion mm2',
  'diferencial-salta-cuando-llueve': 'salta diferencial lluvia fuga humedad tierra',
  'por-que-salta-el-automatico': 'salta automatico sobrecarga cortocircuito tablero se corta la luz',
  'por-que-zumba-un-contactor': 'zumba contactor ruido vibra bobina motor',
  'bomba-no-arranca-condensador': 'bomba no parte zumba condensador presostato agua',
  'enchufe-se-calienta': 'enchufe calienta caliente quemado derretido olor regleta estufa hervidor',
  'colores-cables-electricos-chile': 'colores cables azul rojo negro blanco verde fase neutro tierra ric codigo',
  'tierra-de-proteccion-puesta-a-tierra': 'tierra proteccion puesta a tierra ohm copperweld barra malla cosquilleo carcasa verde',
  'empalme-electrico-chile': 'empalme electrico monofasico potencia kw automatico medidor aumento potencia te1 distribuidora enel cge',
  'cuanto-consume-refrigerador-watts': 'cuanto consume gasta refrigerador refri watts kwh mes etiqueta eficiencia pesos',
  'neutro-cortado-voltaje-sube-baja': 'neutro cortado suelto voltaje sube baja luces brillan quemaron artefactos sobretension',
};

export function construirIndice(articulos) {
  return [
  ...articulos.map((a) => ({
    titulo: a.data.title,
    descripcion: a.data.description,
    url: `/guias/${a.slug}/`,
    tipo: a.data.category === 'energia-solar' ? 'Guía solar' : a.data.category === 'instalaciones' ? 'Guía de instalaciones' : 'Guía de fallas',
    claves: sinonimos[a.slug.split('/').pop() ?? ''] ?? '',
  })),
  { titulo: 'Servicios eléctricos: cotiza tu visita', descripcion: 'Fallas, tableros, recableado, luces, cargadores, TE1 y mantención.', url: '/servicios-electricos/', tipo: 'Servicio', claves: 'electricista contratar cotizar visita recableado luminarias enchufes precio' },
  ...SERVICIOS.map((s) => ({ titulo: s.h1, descripcion: s.desc, url: `/servicios-electricos/${s.slug}/`, tipo: 'Servicio', claves: CLAVES_SERVICIO[s.slug] ?? '' })),
  { titulo: 'Programa de mantención eléctrica del edificio, 12 meses', descripcion: 'Qué reparar, qué mantener, en qué mes y cuánto cuesta. Con hoja para el comité y avisos para el calendario.', url: '/servicios-electricos/condominios/programa/', tipo: 'Herramienta', claves: 'programa plan calendario mantencion edificio condominio comunidad administrador comite asamblea reglamento copropiedad ley 21442 bombas grupo electrogeno luces emergencia tableros' },
  { titulo: '¿Qué te pasa? Diagnóstico guiado de fallas', descripcion: 'Toca tu síntoma, responde dos o tres preguntas y recibe la causa probable, el peligro y qué hacer sin abrir el tablero.', url: '/diagnostico/', tipo: 'Diagnóstico', claves: 'diagnostico que te pasa falla problema salta diferencial automatico enchufe calienta huele luces suben bajan motor zumba no arranca sin luz parte casa corte total toda casa distribuidora cosquilleo tocar ayuda emergencia' },
  { titulo: 'Precio del kWh por comuna y distribuidora', descripcion: 'Cuánto cuesta el kWh BT1 en tu comuna (Enel, Saesa, Frontel verificados; CGE y Chilquinta sin cifra) y calculadora de boleta según tus kWh.', url: '/precio-kwh-por-comuna/', tipo: 'Precio kWh', claves: 'precio kwh comuna distribuidora enel saesa frontel cge chilquinta cuanto cuesta luz boleta cuenta calcular consumo pesos santiago puerto montt temuco' },
  { titulo: 'Lector de boleta de luz por foto', descripcion: 'Sube una foto de tu boleta: se lee en tu teléfono, detecta tus kWh y tu total, y explica cada cargo y si te conviene solar.', url: '/lector-boleta/', tipo: 'Lector boleta', claves: 'lector boleta foto subir escanear leer cuenta luz kwh total pagar cargos entender explicame mi boleta ocr' },
  { titulo: 'Calculadora de caída de tensión', descripcion: 'Cuántos volts pierdes en un cable largo y qué sección necesitas.', url: '/calculadoras/caida-de-tension/', tipo: 'Calculadora', claves: 'calcular cable seccion mm2 distancia voltaje' },
  { titulo: 'Calculadora de sección de cable', descripcion: 'Qué cable comprar: 1,5, 2,5, 4 o 6 mm² según corriente, largo y norma RIC.', url: '/calculadoras/seccion-de-cable/', tipo: 'Calculadora', claves: 'calcular que cable usar comprar grosor mm2 amperes aguanta enchufe ric' },
  { titulo: 'Calculadora de paneles solares', descripcion: 'Cuántos paneles necesitas según tu consumo y tu comuna.', url: '/calculadoras/cuantos-paneles-solares/', tipo: 'Calculadora', claves: 'calcular paneles consumo comuna kwp techo' },
  { titulo: 'Calculadoras', descripcion: 'Todas las calculadoras del sitio, gratis y sin registro.', url: '/calculadoras/', tipo: 'Sección', claves: 'calcular herramientas ohm awg ley de ohm resistencia calibre conversor mm2' },
  { titulo: 'Energía solar', descripcion: 'Paneles, net billing, costos y subsidios en Chile.', url: '/guias/energia-solar/', tipo: 'Sección', claves: 'solar paneles fotovoltaico' },
  { titulo: 'Instalaciones eléctricas', descripcion: 'Empalme eléctrico y cuánto consume un refrigerador, con norma chilena.', url: '/guias/instalaciones/', tipo: 'Sección', claves: 'instalaciones empalme refrigerador potencia medidor' },
  { titulo: 'Fallas eléctricas', descripcion: 'Diferencial, automático, contactor, bomba y caída de tensión.', url: '/guias/fallas/', tipo: 'Sección', claves: 'falla problema salta zumba no parte' },
  { titulo: 'Plantilla de presupuesto eléctrico', descripcion: 'Presupuesto domiciliario listo para completar: materiales, mano de obra y total.', url: '/plantilla-presupuesto-electrico/', tipo: 'Plantilla', claves: 'plantilla presupuesto electrico cotizacion materiales mano de obra precio instalacion' },
  { titulo: 'Herramientas que recomiendo', descripcion: 'Herramientas probadas para trabajo eléctrico.', url: '/herramientas-que-recomiendo/', tipo: 'Sección', claves: 'herramientas comprar tester alicate' },
];
}
