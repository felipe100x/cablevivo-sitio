// botones-calculadora.test.cjs — Tests del plan mejorado de botones y
// calculadora (5 dic 2026). Se corre con: node --test tests/botones-calculadora.test.cjs
// Requiere haber corrido antes `npm run build` (lee dist/ y src/).
// Cubre: A1 (logo), A2 (YouTube), A3 (copiar con coma chilena), F1.1
// (compactación: un solo <details> de ajustes), F1.2 («Ver resultado»),
// F1.3 (fórmula con valores sustituidos), F1.4 (impresión, sin PNG/JPG),
// F1.5/F2.1 (selector país: solo Chile + Otro país; resto inactivo),
// F1.6 (aria-live con debounce), F1.7 (sin enlaces ficticios),
// F2.2 (presupuesto v2: precios de referencia verificados dic 2026,
// protecciones por definir en calibre),
// F2.3 (simulación guiada reducida). El §2 v7 NO se toca (B1).
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');
const calc = require('../public/js/calculadora-caida-tension.js');

const RAIZ = path.join(__dirname, '..');
const DIST = path.join(RAIZ, 'dist');
const leer = (rel) => fs.readFileSync(path.join(DIST, rel), 'utf8');
const leerSrc = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');
// md5 del texto visible del §2 v7. CAMBIO 7 dic 2026 (corrección
// auditoría continua r2, punto 6, extendido por el 2.º agente al artículo
// de caída): la CTA «Calcular mi caída de tensión ↓» → «Ir a la
// calculadora de caída de tensión» (la flecha ↓ se quita por coherencia
// con la solar; CORRECCIÓN 7 dic 2026, revisión GPT: en caída el enlace
// apunta a #calculadora EN LA MISMA PÁGINA, así que la flecha sí indicaba
// un desplazamiento interno y no engañaba. El texto nuevo sigue válido).
// Diff visible verificado: SOLO esa línea cambió; el resto del
// §2 sigue intacto. Precedente r1: el md5 cambia con motivo escrito.
// CAMBIO 7 dic 2026 (corrección total auditoría Espectador Aburrido):
// mismo cambio que en sitio-completitud (D1) y rediseno-v2 (V1):
// respuesta corta en llano, fuera «APORTE APROBADO» y la sección
// «Video», agregados lista de visita y otras causas. Conteo canónico
// 1.999 → 2.129. Nuevo md5 medido con el mismo método.
// CAMBIO 8 dic 2026 (cacería de bugs, B1): ancla #aviso-orientativo
// rota en la guía: se agrega el aviso tras la calculadora. Conteo
// canónico 2.129 → 2.176; nuevo md5 medido con el mismo método.
// CAMBIO 8 dic 2026 (ronda 2 de correcciones, 2.ª auditoría): ítem 13
// (aclaración cos φ 0,85 junto al ejemplo), se quita la referencia
// interna «PLAN §5» del cuerpo y la mínima pasa a decir «solo en
// CAMBIO 8 dic 2026 (frente 2 de diseño, P1-4): la respuesta corta se
// acorta a 2–3 líneas con la cifra clave (121 → 51 palabras) y el
// diagrama de apertura sube antes del TOC (mover el componente no cambia
// el texto visible: es solo un tag). Conteo canónico 2.231 → 2.161
// (sobre el techo de 2.000 del PLAN §4; se anota, no se recorta
// contenido aprobado).
// CAMBIO 11 dic 2026 (auditoría completa, lote fusión): badge 1a
// «Sin registro · 30 segundos» → «Sin registro» (sin promesa de
// tiempo) y enlace B1 «equipo adecuado» a herramientas. Conteo
// canónico 2.161 → 2.158 (scripts/conteo-palabras.mjs). Nuevo md5
// medido con el mismo método.
const MD5_V7 = '421dbc5a6bd88bd37b5a11eafc283db6';
const ARTICULO = 'guias/fallas/caida-de-tension-cable-largo/index.html';
const CALC = 'calculadoras/caida-de-tension/index.html';
const TOL = 1e-9;
function cerca(a, b) { return Math.abs(a - b) <= TOL; }

const textoVisibleV7 = () => {
  let src = leerSrc('src/content/articulos/fallas/caida-de-tension-cable-largo.mdx');
  let body = src.replace(/^---.*?---\n/s, '');
  body = body.replace(/^import .*\n/gm, '');
  body = body.replace(/<(CalculadoraCaidaTension|Toc|DiagramaCircuito|ChannelCard)[^>]*\/>/g, '');
  return body.replace(/<[^>]+>/g, '').replace(/\n{3,}/g, '\n\n').trim();
};

test('B1: el §2 v7 sigue intacto (md5)', () => {
  const md5 = crypto.createHash('md5').update(textoVisibleV7(), 'utf8').digest('hex');
  assert.equal(md5, MD5_V7);
});

// ===== A1 — logo visible en el header =====
test('A1: logo en el enlace de marca (img 40 px) en todas las páginas; CSS 34 px móvil / 40 px escritorio; zona táctil ≥44 px', () => {
  for (const rel of ['index.html', ARTICULO, CALC, 'sobre/index.html', '404.html']) {
    const html = leer(rel);
    assert.match(html, /<a class="brand" href="\/"><img src="\/logo\.svg" alt="" width="40" height="40" ?\/?>CABLE VIVO<\/a>/, rel);
  }
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.brand img \{ width: 34px; height: 34px;/);
  assert.match(css, /@media \(min-width: 720px\) \{ \.brand img \{ width: 40px; height: 40px; \} \}/);
  assert.match(css, /\.brand \{[^}]*min-height: 44px;/);
});

// ===== A2 — YouTube unificado en pestaña nueva =====
test('A2: los 4 enlaces a YouTube abren pestaña nueva con aviso accesible e icono de salida', () => {
  const casos = [
    ['index.html', 'footer'],
    [ARTICULO, 'ChannelCard'],
    ['sobre/index.html', 'Sobre'],
    ['404.html', '404'],
  ];
  for (const [rel, donde] of casos) {
    const html = leer(rel);
    assert.match(html, /href="https:\/\/www\.youtube\.com\/@cablevivo" target="_blank" rel="noopener noreferrer"/, donde);
    assert.match(html, /\(abre en pestaña nueva\)/, donde);
  }
  // Icono de salida (flecha ↗) junto al texto en los 4.
  assert.match(leer('index.html'), /M8 7h9v9/);
  assert.match(leer(ARTICULO), /M8 7h9v9/);
});

// ===== A3 — copiar con coma chilena =====
test('A3: textoParaCopiar — caso por defecto 11,0 V / 5,0% / 209,0 V con norma y veredicto', () => {
  const t = calc.textoParaCopiar({ dU: 11.008, pct: 5.003636363636364, uFinal: 208.992, veredicto: { cumple: false, limite: 3 }, norma: 'Chile — RIC N°03 §5.1.3', sMin: 6 });
  assert.equal(t, 'Caída de tensión: 11,0 V (5,0%), llegan 209,0 V. No cumple el 3% en el tramo. Sección mínima: 6 mm². Norma: Chile — RIC N°03 §5.1.3.');
});

test('A3: textoParaCopiar — redondeo (0,69 V / 0,31%), cero y negativos', () => {
  const t = calc.textoParaCopiar({ dU: 0.688, pct: 0.3127272727272727, uFinal: 219.312, veredicto: { cumple: true, limite: 3 }, norma: 'Chile — RIC N°03 §5.1.3', sMin: 1.5 });
  assert.equal(t, 'Caída de tensión: 0,69 V (0,31%), llegan 219,3 V. Cumple el 3% en el tramo. Sección mínima: 1,5 mm². Norma: Chile — RIC N°03 §5.1.3.');
  const neg = calc.textoParaCopiar({ dU: 230, pct: 104.54545454545455, uFinal: -10, veredicto: { cumple: false, limite: 3 }, norma: 'Otro país (límite ingresado por el usuario)', sMin: null });
  assert.equal(neg, 'Caída de tensión: 230,0 V (104,5%), llegan -10,0 V. No cumple el 3% en el tramo. Sección mínima: ninguna del selector cumple. Norma: Otro país (límite ingresado por el usuario).');
  const sinVeredicto = calc.textoParaCopiar({ dU: 11.008, pct: 5.003636363636364, uFinal: 208.992, veredicto: null, norma: 'Chile — RIC N°03 §5.1.3', sMin: 6 });
  assert.ok(sinVeredicto.includes('Sin veredicto: declara el tramo.'));
});

// ===== F1.3 — fórmula empleada =====
test('F1.3: fórmula monofásica por defecto — sustitución 11,008 V ≈ 11,0 V, numerador 27,52 V·mm²', () => {
  const r = calc.caidaTension({ U: 220, sistema: 'monofasico', I: 10, L: 80, S: 2.5, material: 'cobre', tempC: 20 });
  const f = calc.formulaDetallada({ U: 220, sistema: 'monofasico', I: 10, L: 80, S: 2.5, material: 'cobre', tempC: 20, cosPhi: 0.85, modo: 'corriente', rhoManual: false, rhoEfectiva: 0.0172 }, r, null);
  assert.equal(f.formulaBase, 'ΔU = 2·L·ρ·I/S');
  assert.equal(f.sustitucion, 'ΔU = 2 × 80 m × 0,0172 Ω·mm²/m × 10 A ÷ 2,5 mm² = 11,008 V ≈ 11,0 V');
  assert.equal(f.numerador, '2 × 80 × 0,0172 × 10 = 27,52 V·mm²');
  assert.equal(f.pasos[0], 'Caída % = 11,008 ÷ 220 × 100 ≈ 5,0 %');
  assert.equal(f.pasos[1], 'Tensión final = 220 − 11,008 ≈ 209,0 V');
  assert.equal(f.paso0, null);
  assert.ok(f.rhoNota.includes('ρ de tabla con corrección térmica'));
  assert.ok(f.limitesModelo.includes('Modelo resistivo'));
  assert.ok(f.limitesModelo.includes('omite reactancia'));
});

test('F1.3: fórmula trifásica (B3) y modo potencia con paso 0', () => {
  const r3 = calc.caidaTension({ U: 380, sistema: 'trifasico', I: 10, L: 80, S: 4, material: 'cobre', tempC: 20, cosPhi: 0.85 });
  const f3 = calc.formulaDetallada({ U: 380, sistema: 'trifasico', I: 10, L: 80, S: 4, material: 'cobre', tempC: 20, cosPhi: 0.85, modo: 'corriente', rhoManual: false, rhoEfectiva: 0.0172 }, r3, null);
  assert.equal(f3.formulaBase, 'ΔU = √3·L·ρ·I·cosφ/S');
  assert.equal(f3.sustitucion, 'ΔU = √3 × 80 m × 0,0172 Ω·mm²/m × 10 A × 0,85 ÷ 4 mm² = 5,065 V ≈ 5,1 V');
  assert.equal(f3.numerador, '√3 × 80 × 0,0172 × 10 × 0,85 = 20,26 V·mm²');
  const I = calc.corrienteDesdePotencia(2200, 220, 'monofasico', 0.85);
  const rp = calc.caidaTension({ U: 220, sistema: 'monofasico', I: I, L: 80, S: 2.5, material: 'cobre', tempC: 20 });
  const fp = calc.formulaDetallada({ U: 220, sistema: 'monofasico', I: I, L: 80, S: 2.5, material: 'cobre', tempC: 20, cosPhi: 0.85, modo: 'potencia', P: 2200, rhoManual: false, rhoEfectiva: 0.0172 }, rp, null);
  assert.equal(fp.paso0, 'I = P ÷ (U × cos φ) = 2200 ÷ (220 × 0,85) = 11,765 A ≈ 11,8 A');
  assert.ok(fp.sustitucion.includes('× 11,765 A ÷'));
});

test('F1.3: fórmula con aluminio, ρ manual y otro tramo', () => {
  const rAl = calc.caidaTension({ U: 220, sistema: 'monofasico', I: 10, L: 80, S: 2.5, material: 'aluminio', tempC: 20 });
  const fAl = calc.formulaDetallada({ U: 220, sistema: 'monofasico', I: 10, L: 80, S: 2.5, material: 'aluminio', tempC: 20, cosPhi: 0.85, modo: 'corriente', rhoManual: false, rhoEfectiva: 0.0282 }, rAl, null);
  assert.ok(fAl.sustitucion.includes('0,0282 Ω·mm²/m'));
  assert.ok(fAl.rhoNota.includes('aluminio'));
  const rM = calc.caidaTension({ U: 220, sistema: 'monofasico', I: 10, L: 80, S: 2.5, material: 'cobre', tempC: 20, rho: 0.02 });
  const fM = calc.formulaDetallada({ U: 220, sistema: 'monofasico', I: 10, L: 80, S: 2.5, material: 'cobre', tempC: 20, cosPhi: 0.85, modo: 'corriente', rhoManual: true, rhoEfectiva: 0.02 }, rM, null);
  assert.equal(fM.rhoManual, true);
  assert.ok(fM.rhoNota.includes('ρ personalizada por el usuario (0,02'));
  assert.ok(fM.rhoNota.includes('Se omite la corrección térmica automática'));
  const r = calc.caidaTension({ U: 220, sistema: 'monofasico', I: 10, L: 80, S: 2.5, material: 'cobre', tempC: 20 });
  const vt = calc.veredictoTotal(r.dU, 3.0, 220, 220);
  const fO = calc.formulaDetallada({ U: 220, sistema: 'monofasico', I: 10, L: 80, S: 2.5, material: 'cobre', tempC: 20, cosPhi: 0.85, modo: 'corriente', rhoManual: false, rhoEfectiva: 0.0172, dUOtro: 3.0, UOtro: '220' }, r, vt);
  assert.ok(fO.otroTramo.texto.includes('Otro tramo: 3,0 V a 220 V = 1,4 %.'));
  assert.ok(fO.otroTramo.texto.includes('14,008 V ≈ 14,0 V (6,4 %)'));
  assert.ok(cerca(fO.otroTramo.suma, 14.008));
  const fOD = calc.formulaDetallada({ U: 220, sistema: 'monofasico', I: 10, L: 80, S: 2.5, material: 'cobre', tempC: 20, cosPhi: 0.85, modo: 'corriente', rhoManual: false, rhoEfectiva: 0.0172, dUOtro: 3.0, UOtro: '380' }, r, null);
  assert.ok(fOD.otroTramo.texto.includes('NO se suman'));
  assert.equal(fOD.otroTramo.suma, null);
});

// ===== F1.5 / F2.1 — perfiles normativos =====
test('F1.5/F2.1: solo Chile y Otro país activos; sin Latam; Colombia inactivo y pendiente', () => {
  const activos = calc.perfilesActivos().map((p) => p.id);
  assert.deepEqual(activos, ['chile', 'otro']);
  const ids = calc.PERFILES_NORMA.map((p) => p.id);
  assert.ok(!ids.includes('latam'), 'no existe la opción Latam');
  const col = calc.perfilNorma('colombia');
  assert.equal(col.activo, false);
  assert.equal(col.estado, 'pendiente');
  assert.ok(col.notaEstado.includes('TEXTO OFICIAL PENDIENTE'));
  assert.ok(col.criterios[0].fuente.includes('Res. 40284 de 2026'));
  assert.throws(() => calc.perfilNorma('desconocido'), /Perfil normativo desconocido/);
  assert.throws(() => calc.evaluarNorma('espana', null, 'ramal'), /no activo/);
});

test('F1.5/F2.1: fichas — Chile 3/5 RIC §5.1.3; Perú 2,5/4; NEC con cita por edición', () => {
  const chile = calc.perfilNorma('chile');
  assert.ok(chile.documento.includes('RIC N°03'));
  assert.ok(chile.edicion.includes('33.877'));
  assert.equal(chile.fuente.apartado, '§5.1.3');
  assert.equal(chile.criterios.find((c) => c.tramo === 'alimentador').limiteTramo, 3);
  assert.equal(chile.criterios.find((c) => c.tramo === 'alimentador').limiteTotal, 5);
  assert.equal(chile.tensionSugerida.valor, 220);
  const peru = calc.perfilNorma('peru');
  assert.equal(peru.criterios.find((c) => c.tramo === 'alimentador').limiteTramo, 2.5);
  assert.equal(peru.criterios.find((c) => c.tramo === 'alimentador').limiteTotal, 4);
  assert.ok(peru.criterios[0].fuente.includes('Regla 050-102'));
  const eeuu = calc.perfilNorma('eeuu');
  assert.ok(eeuu.criterios.find((c) => c.tramo === 'alimentador').fuente.includes('215.2(A)(2)'));
  assert.ok(eeuu.fuente.apartado.includes('215.2(A)(2)'));
  const esp = calc.perfilNorma('espana');
  assert.ok(esp.criterios.some((c) => c.limiteTramo === 4.5), 'España industria 4,5% alumbrado');
  assert.ok(esp.criterios.some((c) => c.limiteTramo === 6.5), 'España industria 6,5% demás usos');
});

test('F1.5: evaluarNorma — Chile cumple/supera/por verificar; Otro país siempre por verificar', () => {
  const vCumple = calc.evaluarNorma('chile', calc.veredictoTramo(2.1, 'alimentador'), 'alimentador');
  assert.equal(vCumple.estado, 'cumple');
  assert.ok(vCumple.fuenteTexto.includes('5.1.3'));
  assert.ok(vCumple.alcance.includes('3% por tramo'));
  assert.ok(vCumple.vigencia.includes('Vigente'));
  const vSupera = calc.evaluarNorma('chile', calc.veredictoTramo(5.0, 'ramal'), 'ramal');
  assert.equal(vSupera.estado, 'supera');
  assert.ok(vSupera.criterio.includes('210.19'));
  const vSinTramo = calc.evaluarNorma('chile', null, 'ramal');
  assert.equal(vSinTramo.estado, 'por verificar');
  const otro = calc.evaluarNorma('otro', calc.veredictoTramo(2.1, 'ramal'), 'ramal');
  assert.equal(otro.estado, 'por verificar');
  assert.ok(otro.criterio.includes('Límite ingresado por el usuario'));
});

// ===== Condición 1 (equipo, 5 dic 2026) — temperatura vacía = error =====
test('F1.3 condición 1: temperatura vacía es error, no 0 °C silencioso; el motor no acepta tempC ausente', () => {
  // Motor: sin temperatura no hay cálculo (rhoTemperatura exige un número
  // entre 0 y 100 °C); nunca se sustituye el vacío por 0 °C en silencio.
  assert.throws(() => calc.caidaTension({ U: 220, sistema: 'monofasico', I: 10, L: 80, S: 2.5, material: 'cobre', tempC: NaN }), /Temperatura no soportada/);
  assert.throws(() => calc.caidaTension({ U: 220, sistema: 'monofasico', I: 10, L: 80, S: 2.5, material: 'cobre' }), /Temperatura no soportada/);
  const sim = calc.revisarSimulacion({ U: 220, sistema: 'monofasico', modo: 'corriente', I: 10, L: 80, S: 2.5, material: 'cobre', tempC: NaN, cosPhi: 0.85, limiteTramo: 3, limiteTotal: 5 });
  assert.equal(sim.checks[0].estado, 'error');
  assert.ok(sim.checks[0].detalle.includes('temperatura'));
  // UI: el validador ya no tiene guarda de vacío (el vacío es inválido con
  // el mensaje existente) y leerCalculo ya no sustituye '' por 0. Nota:
  // quitar solo la guarda no bastaba (Number('') === 0, en rango): el vacío
  // quedó explícito en la condición de inválido.
  const ui = leerSrc('public/js/calculadora-ui.js');
  assert.doesNotMatch(ui, /String\(e\.tempC\)\.trim\(\) !== '' &&/);
  assert.doesNotMatch(ui, /String\(estado\.tempC\)\.trim\(\) === '' \? 0 :/);
  assert.match(ui, /String\(e\.tempC\)\.trim\(\) === '' \|\| !Number\.isFinite\(t\)/);
  assert.match(ui, /La temperatura debe estar entre 0 y 100 °C\./);
});

// ===== Condición 2 (equipo, 5 dic 2026) — tarjeta de norma por tramo =====
test('F1.5 condición 2: criterio de ramal en lenguaje llano primero + origen NEC; fuente por tramo', () => {
  // Criterio llano primero, origen después; mantiene «210.19» y las
  // afirmaciones de T1 (sin 5.1.3, RIC solo para excluirlo, criterio de diseño).
  const vRamal = calc.veredictoTramo(5.0, 'ramal');
  assert.ok(vRamal.criterio.startsWith('3 % en el tramo (ramal)'));
  assert.ok(vRamal.criterio.includes('210.19'));
  assert.ok(vRamal.criterio.includes('Origen: NEC 2023, 210.19'));
  assert.ok(!vRamal.criterio.includes('5.1.3'));
  const vRamal4 = calc.veredictoTramo(2.1, 'ramal', 4);
  assert.ok(vRamal4.criterio.startsWith('4 % en el tramo (ramal)'), 'el criterio refleja el límite editado');
  // Fuente del criterio aplicado por tramo (evaluarNorma).
  const nRamal = calc.evaluarNorma('chile', calc.veredictoTramo(5.0, 'ramal'), 'ramal');
  assert.ok(nRamal.fuenteCorta.includes('NEC 2023, 210.19'));
  assert.ok(nRamal.fuenteUrl.includes('nfpa.org'));
  const nAlim = calc.evaluarNorma('chile', calc.veredictoTramo(2.1, 'alimentador'), 'alimentador');
  assert.ok(nAlim.fuenteCorta.includes('5.1.3'));
  assert.equal(nAlim.fuenteUrl, 'https://www.sec.cl');
  assert.ok(nAlim.criterio.includes('RIC N° 03'));
  assert.ok(nAlim.criterio.includes('5.1.3'));
  // HTML estático (vista por defecto = ramal): criterio llano + fuente NEC.
  for (const rel of [ARTICULO, CALC]) {
    const html = leer(rel);
    assert.match(html, /Criterio aplicado: 3 % en el tramo \(ramal\), por criterio de diseño/, rel);
    assert.match(html, /Fuente: <a href="https:\/\/www\.nfpa\.org\/codes-and-standards\/nfpa-70-standard-development\/70"/, rel);
  }
});

// ===== F2.2 — presupuesto v2 (precios de referencia, auditoría 7 dic 2026) =====
// ACTUALIZACIÓN JUSTIFICADA (8 dic 2026, auditoría de precios): el
// presupuesto ya no viene con precios vacíos: trae precios de referencia
// verificados en páginas abiertas el 7 dic 2026 (Sodimac, Construfer,
// AguaClima, Galinea) y VERSION_PRESUPUESTO sube de 1 a 2. El caso base
// (mono, 80 m, 2,5 mm²) totaliza $179.588 por metro y $195.092 por
// rollos. Borrar un precio lo deja «sin precio»; editarlo lo marca
// 'usuario'. Las protecciones siguen «por definir» en calibre: el precio
// es de un modelo común de referencia, no una recomendación de calibre.
test('F2.2: presupuesto por defecto v2 (mono 80 m) — 264 m de conductor, 30 tiras, 7 precios de referencia, total $179.588', () => {
  const p = calc.calcularPresupuesto({ version: 2, sistema: 'monofasico', L: 80, S: 2.5, material: 'cobre' });
  assert.equal(p.estimate.partidas.length, 7);
  const fase = p.estimate.partidas.find((x) => x.id === 'fase');
  assert.equal(fase.cantidad, 1);
  assert.equal(fase.metrosPorConductor, 88);
  assert.equal(fase.metrosTotales, 88);
  assert.equal(fase.precioUnitario, 432);
  assert.equal(fase.precioOrigen, 'referencia');
  assert.equal(fase.fuenteTienda, 'Sodimac');
  assert.equal(fase.fechaPrecio, '2026-12-07');
  assert.equal(fase.textoReferencia, 'Precio de referencia, Sodimac, dic 2026; verifícalo al cotizar');
  assert.equal(fase.estado, 'con-precio');
  const totalM = p.estimate.partidas.filter((x) => x.tipo === 'conductor').reduce((a, x) => a + x.metrosTotales, 0);
  assert.equal(totalM, 264);
  const conduit = p.estimate.partidas.find((x) => x.id === 'conduit');
  assert.equal(conduit.cantidad, 30);
  assert.equal(conduit.precioUnitario, 990);
  assert.equal(conduit.precioOrigen, 'referencia');
  assert.equal(conduit.fuenteTienda, 'Construfer');
  const kit = p.estimate.partidas.find((x) => x.id === 'accesorios');
  assert.equal(kit.precioUnitario, 12060);
  assert.equal(kit.fuenteTienda, 'AguaClima y Construfer');
  assert.ok(kit.notaReferencia.includes('29 coplas'));
  const tm = p.estimate.partidas.find((x) => x.id === 'termomagnetico');
  assert.equal(tm.precioUnitario, 4390);
  assert.equal(tm.fuenteTienda, 'Galinea');
  assert.ok(tm.material.includes('por definir'));
  assert.ok(!tm.especificacion.includes('16 A'), 'ningún calibre sugerido en la especificación');
  assert.ok(tm.notaReferencia.includes('2x16 A'), 'la nota de referencia sí nombra el modelo común');
  const dif = p.estimate.partidas.find((x) => x.id === 'diferencial');
  assert.equal(dif.precioUnitario, 19390);
  assert.equal(dif.fuenteTienda, 'Sodimac');
  assert.ok(dif.material.includes('por definir'));
  assert.equal(p.estimate.total, 179588);
  assert.equal(p.estimate.totalTexto, 'Total estimado: $179.588');
  assert.equal(p.estimate.subtotalConPrecio, 179588);
  assert.equal(p.estimate.faltanPrecios, 0);
  // priceCatalog con fuente y fecha reales (antes: null).
  const cat = p.priceCatalog.partidas.find((x) => x.id === 'fase');
  assert.equal(cat.origen, 'referencia');
  assert.equal(cat.fuente, 'Sodimac');
  assert.equal(cat.fecha, '2026-12-07');
  assert.ok(cat.url.includes('sodimac.cl'));
  assert.equal(p.priceCatalog.fecha, '2026-12-07');
  assert.ok(p.estimate.disclaimer.includes('Estimación educativa, no cotización real'));
  // Compra real por rollos: 3 rollos × $43.184 = $129.552 (en vez de
  // $114.048 por metro); total por rollos $195.092.
  assert.equal(p.estimate.rollos.rollosTotales, 3);
  assert.equal(p.estimate.rollos.costoCablePorMetro, 114048);
  assert.equal(p.estimate.rollos.costoCablePorRollos, 129552);
  assert.equal(p.estimate.rollos.totalPorRollos, 195092);
  assert.equal(p.estimate.rollos.totalPorRollosTexto, 'Total con compra por rollos: $195.092');
});

test('F2.2 v2: precio borrado = sin precio (no vuelve a la referencia); precio editado = usuario', () => {
  const borrado = calc.calcularPresupuesto({ version: 2, sistema: 'monofasico', L: 80, S: 2.5, material: 'cobre', precios: { fase: '' } });
  const fase = borrado.estimate.partidas.find((x) => x.id === 'fase');
  assert.equal(fase.precioUnitario, null);
  assert.equal(fase.precioOrigen, null);
  assert.equal(fase.estado, 'sin-precio');
  assert.equal(borrado.estimate.total, null);
  assert.equal(borrado.estimate.faltanPrecios, 1);
  assert.equal(borrado.estimate.totalTexto, 'Total incompleto: falta 1 precio');
  const editado = calc.calcularPresupuesto({ version: 2, sistema: 'monofasico', L: 80, S: 2.5, material: 'cobre', precios: { fase: 500 } });
  const faseEd = editado.estimate.partidas.find((x) => x.id === 'fase');
  assert.equal(faseEd.precioUnitario, 500);
  assert.equal(faseEd.precioOrigen, 'usuario');
  assert.equal(faseEd.fuenteTienda, null);
  assert.equal(faseEd.textoReferencia, null);
  assert.equal(faseEd.notaReferencia, null);
  // 88×500 + 88×432×2 + 30×990 + 12.060 + 4.390 + 19.390 = 185.572
  assert.equal(editado.estimate.total, 185572);
});

test('F2.2 v2: precio de referencia del cable por sección (4 mm² $694/m; 6 mm² $1.012/m); sin referencia en 1,5 mm²', () => {
  const cuatro = calc.calcularPresupuesto({ version: 2, sistema: 'monofasico', L: 80, S: 4, material: 'cobre' });
  const fase4 = cuatro.estimate.partidas.find((x) => x.id === 'fase');
  assert.equal(fase4.precioUnitario, 694);
  assert.equal(fase4.precioOrigen, 'referencia');
  assert.equal(fase4.subtotal, 61072);
  assert.equal(cuatro.estimate.rollos.costoCablePorRollos, 208092);
  // Total por metro 248.756; por rollos 248.756 − 183.216 + 208.092 = 273.632.
  assert.equal(cuatro.estimate.rollos.totalPorRollos, 273632);
  const seis = calc.calcularPresupuesto({ version: 2, sistema: 'monofasico', L: 80, S: 6, material: 'cobre' });
  assert.equal(seis.estimate.partidas.find((x) => x.id === 'fase').precioUnitario, 1012);
  assert.equal(seis.estimate.partidas.find((x) => x.id === 'fase').fuenteTienda, 'Falabella');
  const unoCinco = calc.calcularPresupuesto({ version: 2, sistema: 'monofasico', L: 80, S: 1.5, material: 'cobre' });
  const fase15 = unoCinco.estimate.partidas.find((x) => x.id === 'fase');
  assert.equal(fase15.precioUnitario, null);
  assert.equal(fase15.estado, 'sin-precio');
  assert.equal(unoCinco.estimate.rollos, null);
  assert.equal(unoCinco.estimate.total, null);
});

test('F2.2: presupuesto con todos los precios — suma y redondeo en CLP', () => {
  const p = calc.calcularPresupuesto({ version: 2, sistema: 'monofasico', L: 80, S: 2.5, material: 'cobre', precios: { fase: 480, neutro: 480, tierra: 480, conduit: 771, accesorios: 5000, termomagnetico: 1979, diferencial: 14389 } });
  // 88×480×3 = 126.720; 30×771 = 23.130; +5.000 +1.979 +14.389 = 171.218
  assert.equal(p.estimate.total, 171218);
  assert.equal(p.estimate.totalTexto, 'Total estimado: $171.218');
  const fase = p.estimate.partidas.find((x) => x.id === 'fase');
  assert.equal(fase.subtotal, 42240);
  assert.equal(fase.precioOrigen, 'usuario');
});

test('F2.2: trifásico con y sin neutro; secciones distintas; reserva editable', () => {
  const tri = calc.calcularPresupuesto({ version: 2, sistema: 'trifasico', L: 80, S: 2.5, material: 'cobre' });
  assert.equal(tri.estimate.partidas.find((x) => x.id === 'fase').cantidad, 3);
  assert.equal(tri.estimate.partidas.find((x) => x.id === 'fase').metrosTotales, 264);
  assert.equal(tri.estimate.partidas.find((x) => x.id === 'neutro').cantidad, 1);
  const sinNeutro = calc.calcularPresupuesto({ version: 2, sistema: 'trifasico', neutro: false, L: 80, S: 2.5, material: 'cobre', precios: { fase: 480, tierra: 480, conduit: 771, accesorios: 5000, termomagnetico: 1979, diferencial: 14389 } });
  const n = sinNeutro.estimate.partidas.find((x) => x.id === 'neutro');
  assert.equal(n.cantidad, 0);
  assert.equal(n.estado, 'cantidad-cero');
  assert.equal(n.subtotal, 0);
  assert.ok(sinNeutro.estimate.total !== null, 'el neutro en 0 no bloquea el total');
  const sec = calc.calcularPresupuesto({ version: 2, sistema: 'monofasico', L: 80, S: 2.5, material: 'cobre', secciones: { fase: 4, neutro: 2.5, tierra: 1.5 } });
  assert.ok(sec.estimate.partidas.find((x) => x.id === 'fase').material.includes('4 mm²'));
  assert.ok(sec.estimate.partidas.find((x) => x.id === 'tierra').material.includes('1,5 mm²'));
  const sinReserva = calc.calcularPresupuesto({ version: 2, sistema: 'monofasico', L: 80, S: 2.5, material: 'cobre', reservaPct: 0 });
  assert.equal(sinReserva.estimate.partidas.find((x) => x.id === 'fase').metrosTotales, 80);
  assert.equal(sinReserva.estimate.partidas.find((x) => x.id === 'conduit').cantidad, 27);
  const redondeo = calc.calcularPresupuesto({ version: 2, sistema: 'monofasico', L: 81, S: 2.5, material: 'cobre', reservaPct: 10, precios: { fase: 100 } });
  assert.equal(redondeo.estimate.partidas.find((x) => x.id === 'fase').metrosTotales, 89.1);
  assert.equal(redondeo.estimate.partidas.find((x) => x.id === 'fase').subtotal, 8910);
});

test('F2.2: cantidad borrada = pendiente (no cero); cantidad 0 = $0; precio $0 explícito; precio inválido', () => {
  const pendiente = calc.calcularPresupuesto({ version: 2, sistema: 'monofasico', L: 80, S: 2.5, material: 'cobre', cantidades: { fase: '' } });
  const fase = pendiente.estimate.partidas.find((x) => x.id === 'fase');
  assert.equal(fase.cantidad, null);
  assert.equal(fase.estado, 'pendiente');
  assert.equal(pendiente.estimate.pendientes, 1);
  assert.ok(pendiente.estimate.totalTexto.includes('con cantidad pendiente'));
  const cero = calc.calcularPresupuesto({ version: 2, sistema: 'monofasico', L: 80, S: 2.5, material: 'cobre', cantidades: { accesorios: 0 }, precios: { fase: 480, neutro: 480, tierra: 480, conduit: 771, termomagnetico: 1979, diferencial: 14389 } });
  assert.equal(cero.estimate.partidas.find((x) => x.id === 'accesorios').subtotal, 0);
  assert.ok(cero.estimate.total !== null, 'cantidad 0 no bloquea el total');
  const precioCero = calc.calcularPresupuesto({ version: 2, sistema: 'monofasico', L: 80, S: 2.5, material: 'cobre', precios: { fase: 0, neutro: 0, tierra: 0, conduit: 0, accesorios: 0, termomagnetico: 0, diferencial: 0 } });
  assert.equal(precioCero.estimate.total, 0);
  assert.equal(precioCero.estimate.totalTexto, 'Total estimado: $0');
  const invalido = calc.calcularPresupuesto({ version: 2, sistema: 'monofasico', L: 80, S: 2.5, material: 'cobre', precios: { fase: -5 } });
  assert.equal(invalido.estimate.partidas.find((x) => x.id === 'fase').estado, 'precio-invalido');
  assert.equal(invalido.estimate.total, null);
  assert.throws(() => calc.calcularPresupuesto({ version: 99, sistema: 'monofasico', L: 80, S: 2.5 }), /version 2/);
});

// ===== F2.3 — simulación guiada reducida =====
// ACTUALIZACIÓN JUSTIFICADA (7 dic 2026, auditoría, ítem 5): el check de
// ampacidad ya no es siempre «advertencia»: con la tabla verificada (RIC
// N° 04, Tabla 4.4, método B1) el caso por defecto (10 A en 2,5 mm² de
// cobre, admisible 21 A) CUMPLE, así que el resumen pasa de
// { errores: 2, cumple: 1, advertencias: 1, porVerificar: 2 } a
// { errores: 2, cumple: 2, advertencias: 0, porVerificar: 2 }.
test('F2.3: simulación por defecto — 2 errores, 2 cumplen, 0 advertencias, 2 por verificar; nunca «tablero correcto»', () => {
  const s = calc.revisarSimulacion({ U: 220, sistema: 'monofasico', modo: 'corriente', I: 10, L: 80, S: 2.5, material: 'cobre', tempC: 20, cosPhi: 0.85, limiteTramo: 3, limiteTotal: 5 });
  assert.deepEqual(s.resumen, { errores: 2, cumple: 2, advertencias: 0, porVerificar: 2 });
  const porId = {};
  for (const c of s.checks) porId[c.id] = c;
  assert.equal(porId['entradas'].estado, 'cumple');
  assert.equal(porId['caida-limite'].estado, 'error');
  assert.ok(porId['caida-limite'].detalle.includes('5,0 % y supera el límite elegido de 3 %'));
  assert.ok(porId['caida-limite'].causa && porId['caida-limite'].riesgo && porId['caida-limite'].solucion);
  assert.equal(porId['seccion'].estado, 'error');
  assert.ok(porId['seccion'].detalle.includes('la mínima por caída de tensión es 6 mm²'));
  assert.equal(porId['caida-total'].estado, 'por verificar');
  assert.equal(porId['ampacidad'].estado, 'cumple');
  assert.ok(porId['ampacidad'].detalle.includes('método de instalación'));
  assert.ok(porId['ampacidad'].detalle.includes('21 A'));
  assert.equal(porId['cortocircuito'].estado, 'por verificar');
  assert.ok(!JSON.stringify(s).includes('tablero correcto'), 'nunca «tablero correcto»');
  assert.ok(!JSON.stringify(s).includes('Tablero'), 'ninguna mención a tableros');
  assert.ok(s.nota.includes('No certifica la instalación'));
});

test('F2.3: simulación con 6 mm² cumple; con otro tramo evalúa el total; entradas inválidas', () => {
  const ok = calc.revisarSimulacion({ U: 220, sistema: 'monofasico', modo: 'corriente', I: 10, L: 80, S: 6, material: 'cobre', tempC: 20, cosPhi: 0.85, limiteTramo: 3, limiteTotal: 5 });
  const porId = {};
  for (const c of ok.checks) porId[c.id] = c;
  assert.equal(porId['caida-limite'].estado, 'cumple');
  assert.ok(porId['caida-limite'].detalle.includes('2,1 %, bajo el límite elegido de 3 %'));
  assert.equal(porId['seccion'].estado, 'cumple');
  const total = calc.revisarSimulacion({ U: 220, sistema: 'monofasico', modo: 'corriente', I: 10, L: 80, S: 6, material: 'cobre', tempC: 20, cosPhi: 0.85, limiteTramo: 3, limiteTotal: 5, dUOtro: 3.0, UOtro: 220 });
  assert.equal(total.checks.find((c) => c.id === 'caida-total').estado, 'cumple');
  const totalMal = calc.revisarSimulacion({ U: 220, sistema: 'monofasico', modo: 'corriente', I: 10, L: 80, S: 2.5, material: 'cobre', tempC: 20, cosPhi: 0.85, limiteTramo: 3, limiteTotal: 5, dUOtro: 3.0, UOtro: 220 });
  assert.equal(totalMal.checks.find((c) => c.id === 'caida-total').estado, 'error');
  const distinta = calc.revisarSimulacion({ U: 220, sistema: 'monofasico', modo: 'corriente', I: 10, L: 80, S: 6, material: 'cobre', tempC: 20, cosPhi: 0.85, limiteTramo: 3, limiteTotal: 5, dUOtro: 3.0, UOtro: 380 });
  assert.equal(distinta.checks.find((c) => c.id === 'caida-total').estado, 'por verificar');
  const invalida = calc.revisarSimulacion({ U: 220, sistema: 'monofasico', modo: 'corriente', I: 10, L: 0, S: 2.5, material: 'cobre', tempC: 20, cosPhi: 0.85, limiteTramo: 3, limiteTotal: 5 });
  assert.equal(invalida.checks.length, 1);
  assert.equal(invalida.checks[0].estado, 'error');
  assert.equal(invalida.checks[0].campo, 'L');
  // Ampacidad (auditoría 7 dic 2026, ítem 5): 30 A en 2,5 mm² de cobre
  // supera la admisible de referencia (21 A, RIC N° 04 Tabla 4.4 B1) →
  // error; en aluminio no hay tabla verificada → advertencia.
  const amp = calc.revisarSimulacion({ U: 220, sistema: 'monofasico', modo: 'corriente', I: 30, L: 80, S: 2.5, material: 'cobre', tempC: 20, cosPhi: 0.85, limiteTramo: 3, limiteTotal: 5 });
  const ampCheck = amp.checks.find((c) => c.id === 'ampacidad');
  assert.equal(ampCheck.estado, 'error');
  assert.ok(ampCheck.detalle.includes('21 A'));
  assert.ok(ampCheck.detalle.includes('RIC N° 04'));
  const alu = calc.revisarSimulacion({ U: 220, sistema: 'monofasico', modo: 'corriente', I: 10, L: 80, S: 2.5, material: 'aluminio', tempC: 20, cosPhi: 0.85, limiteTramo: 3, limiteTotal: 5 });
  assert.equal(alu.checks.find((c) => c.id === 'ampacidad').estado, 'advertencia');
});

// ===== F1.1 / F1.2 / F1.3 / F1.4 / F1.6 / F1.7 — HTML compilado =====
test('F1.1: un solo <details> de ajustes con subtítulos Límites/Conductor/Otro tramo; slider junto al valor numérico', () => {
  for (const rel of [ARTICULO, CALC]) {
    const html = leer(rel);
    assert.match(html, /<details class="avanzado" id="calc-ajustes">/, rel);
    assert.match(html, /Límites y ajustes avanzados/, rel);
    assert.match(html, /<h4>Límites<\/h4>/, rel);
    assert.match(html, /<h4>Conductor<\/h4>/, rel);
    assert.match(html, /<h4>Otro tramo<\/h4>/, rel);
    assert.match(html, /Ajustes modificados/, rel);
    assert.match(html, /\[!\] Error en ajustes/, rel);
    assert.match(html, /<div class="campo-fila">/, rel);
    assert.doesNotMatch(html, /Opciones avanzadas: material, temperatura/, rel);
  }
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.campo-fila \{[^}]*display: flex;/);
  assert.match(css, /\.calc-layout \{[^}]*display: grid;[^}]*grid-template-columns: minmax\(0, 1fr\) minmax\(0, 1\.05fr\)/);
});

// ACTUALIZACIÓN JUSTIFICADA (6 dic 2026, auditoría continua, punto 12):
// «Calcular y ver resultado» prometía lo que ya pasó (el resultado se
// actualiza solo); ahora es «Ver resultado ↓» y la ayuda dice que el
// botón solo lleva hasta el resultado.
// CAMBIO 8 dic 2026 (frente 2 de diseño, P1-3): el botón nombra el
// resultado («Calcular mi caída de tensión ↓»); sigue siendo navegación
// y la ayuda de abajo lo dice.
// CAMBIO 9 dic 2026 (decisión de diseño del equipo: F1.2 provisional
// sin prueba con personas antes del 19 dic 2026 → el botón se omite):
// no hay botón con el resultado en ninguna calculadora; el resultado
// se actualiza solo al escribir y la validación ya corre en cada input.
test('F1.2: botón con el resultado OMITIDO (decisión 9 dic 2026); el resultado sigue visible y la validación corre al escribir', () => {
  for (const rel of [ARTICULO, CALC]) {
    const html = leer(rel);
    assert.doesNotMatch(html, /btn-ver-resultado/, rel);
    assert.doesNotMatch(html, /calc-ver-resultado/, rel);
    assert.doesNotMatch(html, /Calcular mi caída de tensión ↓/, rel);
    assert.doesNotMatch(html, /este botón solo te lleva hasta él/, rel);
    assert.match(html, /id="calc-resultado"/, rel);
    assert.match(html, /<button type="button" class="btn-primario" id="calc-copiar">Copiar mi resultado<\/button>/, rel);
  }
  const css = leerSrc('src/styles/global.css');
  assert.doesNotMatch(css, /\.btn-ver-resultado/, 'el CSS del botón omitido no debe quedar');
  const ui = leerSrc('public/js/calculadora-ui.js');
  assert.ok((ui.match(/mostrarErrores\(errores\)/g) || []).length >= 2, 'la validación sigue corriendo sin el botón');
});

test('F1.3: «Fórmula empleada» como <details> junto al resultado (NO <dialog>), con sustitución y límites del modelo', () => {
  for (const rel of [ARTICULO, CALC]) {
    const html = leer(rel);
    assert.match(html, /<details class="formula-detalle" id="calc-formula">/, rel);
    assert.match(html, /ƒx Fórmula empleada/, rel);
    assert.match(html, /11,008 V ≈ 11,0 V/, rel);
    assert.match(html, /27,52 V·mm²/, rel);
    assert.match(html, /Modelo resistivo/, rel);
    assert.doesNotMatch(html, /<dialog/, rel);
  }
});

test('F1.4: botón de impresión/PDF y ficha oculta en pantalla; sin PNG por canvas ni JPG', () => {
  for (const rel of [ARTICULO, CALC]) {
    const html = leer(rel);
    assert.match(html, /<button type="button" class="btn-secundario" id="calc-imprimir">Imprimir o guardar como PDF<\/button>/, rel);
    assert.match(html, /id="calc-impresion"/, rel);
    assert.match(html, /Fecha de generación:/, rel);
    assert.match(html, /Resultado educativo\. La selección final de conductores/, rel);
    assert.doesNotMatch(html, /Descargar como imagen PNG/, rel);
    assert.doesNotMatch(html, /image\/jpeg/, rel);
    assert.doesNotMatch(html, /html2pdf|jsPDF|toDataURL/, rel);
  }
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /#calc-impresion, #solar-impresion \{ display: none; \}/);
  assert.match(css, /@media print \{/);
  // En impresión el resto colapsa (display:none) y solo la ficha se re-muestra:
  // visibility:hidden dejaba las páginas en blanco del artículo (PDF de 15 págs).
  assert.match(css, /:where\(body:has\(#calc-impresion, #solar-impresion\)\) \* \{ display: none !important; \}/);
  assert.match(css, /#calc-impresion, #calc-impresion \*, #solar-impresion, #solar-impresion \* \{ display: block !important; \}/);
  assert.doesNotMatch(css, /body \* \{ visibility: hidden; \}/);
});

test('F1.5: selector país con Chile + Otro país (sin Latam); ficha de norma junto al resultado; disclaimer', () => {
  for (const rel of [ARTICULO, CALC]) {
    const html = leer(rel);
    assert.match(html, /<label for="calc-pais">País o norma de referencia<\/label>/, rel);
    assert.match(html, /<option value="chile" selected>Chile — RIC \/ SEC<\/option>/, rel);
    assert.match(html, /<option value="otro">Otro país — límites editables<\/option>/, rel);
    assert.doesNotMatch(html, /Latam/, rel);
    assert.match(html, /id="calc-norma" class="norma-card"/, rel);
    assert.match(html, /Pliego Técnico Normativo RIC N°03/, rel);
    assert.match(html, /Vigencia: vigente; confirmar en sec\.cl/, rel);
    assert.match(html, /Comprueba la normativa vigente y las condiciones reales con un\s+profesional competente/, rel);
    assert.match(html, /Restaurar mi valor personalizado/, rel);
    assert.match(html, /Aplicar 220 V/, rel);
  }
});

test('F1.6: aria-live solo en el anunciador con debounce (no en #calc-resultado); errores con aria-describedby', () => {
  for (const rel of [ARTICULO, CALC]) {
    const html = leer(rel);
    assert.match(html, /<p id="calc-anuncio" class="sr-only" aria-live="polite"><\/p>/, rel);
    assert.doesNotMatch(html, /id="calc-resultado" class="resultado" aria-live/, rel);
    assert.match(html, /id="err-calc-L" hidden/, rel);
    assert.match(html, /aria-describedby="ayuda-calc-L"/, rel);
  }
  const ui = leerSrc('public/js/calculadora-ui.js');
  assert.match(ui, /setTimeout\(\(\) => \{ anuncio\.textContent = texto; \}, 600\)/);
});

test('F1.7: 0 enlaces ficticios en el build; sin javascript:void(0); sin cifras de precios no verificadas', () => {
  const paginas = ['index.html', 'guias/index.html', 'guias/fallas/index.html', 'guias/energia-solar/index.html', 'calculadoras/index.html', 'sobre/index.html', '404.html', ARTICULO, CALC];
  for (const rel of paginas) {
    const html = leer(rel);
    assert.doesNotMatch(html, /href="#"/, rel);
    assert.doesNotMatch(html, /href="javascript:void\(0\)"/, rel);
    assert.doesNotMatch(html, /\$4\.500|\$14\.900|\$1\.850|\$590\/m/, rel);
  }
  for (const rel of [ARTICULO, CALC]) {
    const html = leer(rel);
    // ACTUALIZACIÓN JUSTIFICADA (8 dic 2026, auditoría de precios): el
    // presupuesto trae precios de referencia verificados (dic 2026) y el
    // HTML estático muestra el total del caso base ($179.588 por metro,
    // $195.092 por rollos). Los inputs de precio los renderiza el JS
    // desde el motor: en el HTML estático no hay inputs con cifra.
    assert.match(html, /Total estimado: \$179\.588/, rel);
    assert.match(html, /Total con compra por rollos: \$195\.092/, rel);
    assert.match(html, /precios de referencia verificados en dic 2026/, rel);
    assert.doesNotMatch(html, /data-pres-precio="[^"]*" value="[0-9]/, rel);
  }
});

// ACTUALIZACIÓN JUSTIFICADA (5 dic 2026, plan orden+3D, decisión 10,
// consenso cerrado 2–0): la simulación guiada YA NO es pestaña; es un
// <details> plegado («Simulación guiada») y el presupuesto es un <details>
// propio al final («Presupuesto estimado (educativo)»). Las pestañas
// (role="tablist"/tabpanel) se retiran; el contenido (disclaimer,
// hipótesis, pasos) se conserva íntegro.
test('F2.2/F2.3 en HTML: presupuesto en sección propia al final y simulación guiada como <details> plegado', () => {
  for (const rel of [ARTICULO, CALC]) {
    const html = leer(rel);
    assert.match(html, /id="calc-presupuesto"/, rel);
    assert.match(html, /Presupuesto estimado \(educativo\)/, rel);
    assert.match(html, /Estimación educativa, no cotización real/, rel);
    assert.match(html, /hipótesis — edítala según tu instalación/, rel);
    assert.match(html, /<details class="simulacion-detalle" id="calc-simulacion-detalle">/, rel);
    assert.match(html, /<details class="presupuesto-detalle" id="calc-presupuesto-detalle">/, rel);
    assert.ok(html.indexOf('<details class="simulacion-detalle"') < html.indexOf('<details class="presupuesto-detalle"'), 'el presupuesto va al final, después de la simulación: ' + rel);
    assert.match(html, /Simulación guiada: caída de tensión paso a paso/, rel);
    assert.match(html, /no evalúa tableros ni diferenciales en esta fase/, rel);
    assert.doesNotMatch(html, /role="tablist"/, rel);
    assert.doesNotMatch(html, /role="tabpanel"/, rel);
  }
  // ACTUALIZACIÓN JUSTIFICADA (6 dic 2026, auditoría continua, punto 6):
  // en el ARTÍCULO el JS de la calculadora carga diferido al acercarse
  // (IntersectionObserver, 600 px): ya no hay <script src="...defer"> de
  // la calculadora en su HTML, sino el cargador en línea con la lista de
  // fuentes en orden. La página DEDICADA sigue con defer al cargar.
  assert.doesNotMatch(leer(ARTICULO), /<script src="\/js\/calculadora-ui\.js" defer><\/script>/, ARTICULO);
  assert.match(leer(ARTICULO), /IntersectionObserver/, ARTICULO);
  assert.match(leer(ARTICULO), /calculadora-caida-tension\.js/, ARTICULO);
  assert.match(leer(CALC), /<script src="\/js\/calculadora-ui\.js" defer><\/script>/, CALC);
});

// ACTUALIZACIÓN JUSTIFICADA (5 dic 2026, plan orden+3D, decisión 15,
// consenso cerrado 2–0): la P1 (diagrama isométrico interactivo) YA está
// construida: tablero → cable → bomba con hover, clic, zoom ~1,4× y modos
// «Vista dibujo»/«Vista números». El test anterior («P1 no construido»)
// queda sustituido por su contrario; el esquema descriptivo
// (DiagramaCircuito.astro) sigue en el artículo sin tocarse.
test('P1 construido: diagrama isométrico interactivo con zoom y modos Vista dibujo/números', () => {
  for (const rel of [ARTICULO, CALC]) {
    const html = leer(rel);
    assert.match(html, /Vista dibujo/, rel);
    assert.match(html, /Vista números/, rel);
    assert.match(html, /Cerrar acercamiento/, rel);
    assert.match(html, /Esquema no a escala/, rel);
    assert.match(html, /id="explorar-dibujo"/, rel);
    assert.doesNotMatch(html, /<script src="\/js\/caida-diagrama\.js" defer><\/script>/, rel);
    // El cargador en línea del artículo (is:inline) conserva espacios
    // (d.src = "..."), el de la dedicada va minificado (a.src="...").
    assert.match(html, /\.src\s*=\s*"\/js\/caida-diagrama\.js"/, rel);
  }
  // Ronda v4-opt, D8: en la página DEDICADA el diagrama lo carga un
  // loader inline con requestIdleCallback (tope 1.200 ms, fallback
  // setTimeout 50 ms) para no sumarse al TBT inicial; el motor + UI
  // siguen con defer y el formulario esencial queda listo al cargar.
  // ACTUALIZACIÓN JUSTIFICADA (6 dic 2026, auditoría continua, punto 6):
  // en el ARTÍCULO todo el JS (motor + UI + diagrama) carga diferido al
  // acercarse (IntersectionObserver, 600 px): ya no hay requestIdleCallback
  // ahí; el cargador en línea lista las fuentes en orden y el diagrama
  // tras la UI.
  assert.match(leer(CALC), /requestIdleCallback/, CALC);
  assert.match(leer(CALC), /timeout:1200/, CALC);
  assert.match(leer(ARTICULO), /IntersectionObserver/, ARTICULO);
  assert.match(leer(ARTICULO), /rootMargin: '600px'/, ARTICULO);
  assert.doesNotMatch(leer(ARTICULO), /requestIdleCallback/, ARTICULO);
  const diag = leerSrc('src/components/DiagramaCaida.astro');
  assert.match(diag, /Esquema no a escala/);
  const calc = leerSrc('src/components/CalculadoraCaidaTension.astro');
  assert.match(calc, /s\.src = '\/js\/caida-diagrama\.js'/);
  assert.match(calc, /requestIdleCallback\(cargar, \{ timeout: 1200 \}\)/);
  assert.match(calc, /setTimeout\(cargar, 50\)/);
});

// ===== Auditoría 7 dic 2026 — corrección de calculadoras (caída) =====
// Marcha vs. arranque, «No la conozco», veredicto matizado, alerta de
// ampacidad, orden (normativa tras el resultado), frase normativa y
// botón de correo. HTML compilado (dist/) + fuente de la UI.
test('Auditoría 7 dic (caída 1): marcha vs. arranque — dos escenarios juntos, corrientes por separado, valores desconocidos identificados', () => {
  for (const rel of [ARTICULO, CALC]) {
    const html = leer(rel);
    // Campo de arranque con valor precargado 50 A (valor supuesto).
    assert.match(html, /<label for="calc-Iarranque">Corriente de arranque \(A, opcional\)<\/label>/, rel);
    assert.match(html, /id="calc-Iarranque"[^>]*value="50"/, rel);
    assert.match(html, /data-estado="Iarranque"/, rel);
    assert.match(html, /El ejemplo usa 50 A, un valor supuesto, no medido/, rel);
    // Resultado estático: marcha 10 A → 209 V; arranque 50 A → 165 V.
    assert.match(html, /Al arrancar, con 50 A \(valor supuesto\), la caída es de/, rel);
    assert.match(html, /<strong>55,0 V \(25,0%\)<\/strong> y llegan/, rel);
    assert.match(html, /<strong>165,0 V<\/strong> a la carga/, rel);
    // Ayuda de la corriente: placa, nominal vs. arranque, derivación.
    assert.match(html, /Está en la placa del equipo, junto a la tensión y la potencia: busca «A» o «corriente nominal»/, rel);
    assert.match(html, /Si la placa no indica la corriente de arranque, consúltala en la documentación del equipo o con un profesional/, rel);
    // Fórmula estática: el arranque usa la misma fórmula.
    assert.match(html, /<strong>Al arrancar:<\/strong> con 50 A \(valor supuesto\), la caída es de 55,0 V \(25,0 %\) y llegan 165,0 V/, rel);
  }
  const ui = leerSrc('public/js/calculadora-ui.js');
  assert.match(ui, /compararMarchaArranque/, ui);
  assert.match(ui, /Al arrancar, con ' \+ fmtNum\(d\.arranque\.I\)/, ui);
  const motor = leerSrc('public/js/calculadora-caida-tension.js');
  assert.match(motor, /function compararMarchaArranque/, motor);
});

test('Auditoría 7 dic (caída 2): «No la conozco» en los dos selectores de sección; ayuda con «por confirmar»', () => {
  for (const rel of [ARTICULO, CALC]) {
    const html = leer(rel);
    assert.match(html, /<option value="desconocida">No la conozco<\/option>/, rel);
    assert.match(html, /«No la conozco» usa la sección mínima que cumple como referencia orientativa, por confirmar/, rel);
  }
  // En el selector principal y en el de la simulación guiada.
  const comp = leerSrc('src/components/CalculadoraCaidaTension.astro');
  const ocurrencias = (comp.match(/<option value="desconocida">No la conozco<\/option>/g) || []).length;
  assert.equal(ocurrencias, 2, 'la opción debe estar en #calc-S y en #sim-S');
  const ui = leerSrc('public/js/calculadora-ui.js');
  assert.match(ui, /Pendiente de confirmar/, ui);
  // Ronda 2, ítem 1: la mínima orientativa es SOLO en marcha.
  assert.match(ui, /Sección mínima orientativa \(por confirmar, solo en marcha\)/, ui);
});

test('Auditoría 7 dic (caída 3): veredicto matizado — sin «hay que aumentar la sección» ni «hay que agrandar el cable»', () => {
  for (const rel of [ARTICULO, CALC]) {
    const html = leer(rel);
    assert.match(html, /Supera el criterio de diseño elegido; revisa la solución con un profesional/, rel);
    assert.doesNotMatch(html, /Hay que aumentar la sección/, rel);
    assert.doesNotMatch(html, /hay que agrandar el cable/, rel);
    assert.match(html, /Sobre el 3 %: supera el criterio de diseño elegido; revisa la solución con un profesional/, rel);
  }
  const ui = leerSrc('public/js/calculadora-ui.js');
  assert.doesNotMatch(ui, /Hay que aumentar la sección/, ui);
  assert.doesNotMatch(ui, /hay que agrandar el cable/, ui);
  assert.match(ui, /Supera el criterio de diseño elegido; revisa la solución con un profesional/, ui);
});

test('Auditoría 7 dic (caída 4): alerta de ampacidad visible en el resultado (UI) con la tabla RIC N° 04 B1 (motor)', () => {
  const ui = leerSrc('public/js/calculadora-ui.js');
  assert.match(ui, /role="alert"/, ui);
  assert.match(ui, /supera la corriente admisible de este cable/, ui);
  assert.match(ui, /alertaAmpacidad/, ui);
  const motor = leerSrc('public/js/calculadora-caida-tension.js');
  assert.match(motor, /RIC N° 04, Tabla 4\.4/, motor);
  assert.match(motor, /function alertaAmpacidad/, motor);
  // Tabla B1 completa (1,5→16 · 2,5→21 · 4→28 · 6→36 · 10→50 · 16→68 · 25→89 · 35→110).
  assert.match(motor, /1\.5: 16, 2\.5: 21, 4: 28, 6: 36, 10: 50, 16: 68, 25: 89, 35: 110/, motor);
});

test('Auditoría 7 dic (caída 5): normativa tras el resultado — bloque-norma y aviso de distancia larga fuera del camino', () => {
  for (const rel of [ARTICULO, CALC]) {
    const html = leer(rel);
    const iResultado = html.indexOf('<section id="resultado"');
    const iNorma = html.indexOf('class="bloque-norma"');
    const iAvisoLarga = html.indexOf('id="aviso-calc-L-larga"');
    const iFormula = html.indexOf('<details class="formula-detalle" id="calc-formula">');
    const iTramo = html.indexOf('id="calc-tramo"');
    const iAjustes = html.indexOf('id="calc-ajustes"');
    assert.ok(iResultado > 0 && iNorma > 0 && iAvisoLarga > 0 && iFormula > 0, 'faltan las secciones en ' + rel);
    assert.ok(iNorma > iResultado, 'el bloque-norma va después del resultado en ' + rel);
    assert.ok(iAvisoLarga > iResultado, 'el aviso de distancia larga va después del resultado en ' + rel);
    assert.ok(iNorma < iFormula, 'el bloque-norma va antes del método en ' + rel);
    assert.ok(iNorma > iTramo, 'el bloque-norma ya no está entre la tensión y el tramo en ' + rel);
    assert.ok(iNorma > iAjustes, 'el bloque-norma ya no está antes de los ajustes en ' + rel);
    // Presencia (F1.5): el disclaimer y los botones de tensión siguen.
    assert.match(html, /Comprueba la normativa vigente/, rel);
    assert.match(html, /Restaurar mi valor personalizado/, rel);
    assert.match(html, /Aplicar 220 V/, rel);
  }
});

test('Auditoría 7 dic (caída 6): frase normativa armonizada — NEC 2023 210.19 en texto primario; sin «fuentes secundarias»', () => {
  for (const rel of [ARTICULO, CALC]) {
    const html = leer(rel);
    assert.match(html, /NEC 2023, 210\.19 verificado en el texto primario \(NFPA LiNK, 5 dic 2026\)\. El RIC N° 03 §4\.1 excluye los conductores de circuito/, rel);
    assert.doesNotMatch(html, /fuentes secundarias/, rel);
    assert.doesNotMatch(html, /texto oficial pendiente de lectura/, rel);
  }
  const motor = leerSrc('public/js/calculadora-caida-tension.js');
  assert.match(motor, /NEC 2023, 210\.19 verificado en el texto primario \(NFPA LiNK, 5 dic 2026\)\. El RIC N° 03 §4\.1 excluye los conductores de circuito/, motor);
  // El perfil de España conserva su propia nota («fuentes secundarias»):
  // su criterio no está verificado en texto primario. Solo el perfil
  // Chile cambia (su notaEstado se comprueba por valor en
  // calculadora-caida-tension.test.cjs).
});

test('Auditoría 7 dic (caída 7): botón de correo junto a «Copiar resultado» (mailto a contacto@cablevivo.cl)', () => {
  for (const rel of [ARTICULO, CALC]) {
    const html = leer(rel);
    assert.match(html, /<button type="button" class="btn-secundario" id="calc-correo">Enviar por correo a contacto@cablevivo\.cl<\/button>/, rel);
    const iCopiar = html.indexOf('id="calc-copiar"');
    const iCorreo = html.indexOf('id="calc-correo"');
    const iImprimir = html.indexOf('id="calc-imprimir"');
    assert.ok(iCopiar > 0 && iCorreo > 0 && iImprimir > 0, 'faltan los botones en ' + rel);
    assert.ok(iCorreo > iCopiar && iCorreo < iImprimir, 'el botón de correo va junto a Copiar, antes de Imprimir, en ' + rel);
  }
  const ui = leerSrc('public/js/calculadora-ui.js');
  assert.match(ui, /mailto:contacto@cablevivo\.cl\?subject=/, ui);
  assert.match(ui, /Datos pendientes:/, ui);
  assert.match(ui, /Síntoma: \[escribe aquí qué le pasa a tu equipo/, ui);
  assert.match(ui, /Nada que enviar: revisa los valores/, ui);
});
