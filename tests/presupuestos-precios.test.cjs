// presupuestos-precios.test.cjs — Tests de los presupuestos con precios
// de referencia verificados (auditoría de precios 7 dic 2026, 8 dic 2026).
// Se corre con: node --test tests/presupuestos-precios.test.cjs
// Cubre: totales del caso base (caída $179.588 por metro / $195.092 por
// rollos; solar $1.264.130), edición de precios (usuario / borrado),
// partidas sin precio con su motivo (escalón de inversor distinto de
// 2,5 / 3 kW, estructura de más de 8 paneles, panel distinto de 550 W) y que
// mano de obra, despacho y tramitación TE4 quedan fuera del total solar.
// Los tests de HTML leen dist/: requieren haber corrido `npm run build`.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const caida = require('../public/js/calculadora-caida-tension.js');
const solar = require('../public/js/calculadora-solar.js');

const RAIZ = path.join(__dirname, '..');
const DIST = path.join(RAIZ, 'dist');
const leer = (rel) => fs.readFileSync(path.join(DIST, rel), 'utf8');
const leerSrc = (rel) => fs.readFileSync(path.join(RAIZ, rel), 'utf8');
const SOLAR = 'calculadoras/cuantos-paneles-solares/index.html';
const CALC = 'calculadoras/caida-de-tension/index.html';

// Caso base caída (auditoría §1.4): bomba a 80 m, monofásico 220 V,
// sección 2,5 mm², reserva 10 %, tira de conduit de 3 m.
const CASO_CAIDA = { version: 2, sistema: 'monofasico', L: 80, S: 2.5, material: 'cobre' };
// Caso base solar (auditoría §2.3, corregido 8 dic 2026): 5 paneles de
// 550 W, 2,75 kWp, Santiago. El presupuesto sigue el escalón del motor
// (2,5 kW, MIN 2500TL-X2 $559.800, Enertik): total $1.264.130.
const CASO_SOLAR = { version: 2, paneles: 5, potenciaKWp: 2.75, potenciaW: 550 };

test('P1 — Caída, caso base: total por metro $179.588 y total por rollos $195.092', () => {
  const p = caida.calcularPresupuesto(CASO_CAIDA);
  assert.equal(p.estimate.total, 179588);
  assert.equal(p.estimate.totalTexto, 'Total estimado: $179.588');
  assert.equal(p.estimate.rollos.rollosTotales, 3);
  assert.equal(p.estimate.rollos.costoCablePorRollos, 129552);
  assert.equal(p.estimate.rollos.totalPorRollos, 195092);
  assert.equal(p.estimate.rollos.totalPorRollosTexto, 'Total con compra por rollos: $195.092');
  assert.ok(p.estimate.rollos.nota.includes('rollos de 100 m'));
  // Subtotales partida por partida (auditoría §1.4).
  const porId = {};
  for (const x of p.estimate.partidas) porId[x.id] = x;
  assert.equal(porId.fase.subtotal, 38016);
  assert.equal(porId.neutro.subtotal, 38016);
  assert.equal(porId.tierra.subtotal, 38016);
  assert.equal(porId.conduit.subtotal, 29700);
  assert.equal(porId.accesorios.subtotal, 12060);
  assert.equal(porId.termomagnetico.subtotal, 4390);
  assert.equal(porId.diferencial.subtotal, 19390);
  // Las 7 partidas son de referencia, con fuente y fecha.
  for (const x of p.estimate.partidas) {
    assert.equal(x.precioOrigen, 'referencia', x.id);
    assert.equal(x.fechaPrecio, '2026-12-07', x.id);
    assert.ok(x.fuenteTienda, x.id + ': tienda');
    assert.ok(x.textoReferencia.includes('Precio de referencia, ' + x.fuenteTienda + ', dic 2026; verifícalo al cotizar'), x.id);
  }
});

test('P2 — Caída: editar un precio lo marca usuario y recalcula; borrarlo lo deja sin precio', () => {
  const editado = caida.calcularPresupuesto(Object.assign({}, CASO_CAIDA, { precios: { diferencial: 8500 } }));
  const dif = editado.estimate.partidas.find((x) => x.id === 'diferencial');
  assert.equal(dif.precioUnitario, 8500);
  assert.equal(dif.precioOrigen, 'usuario');
  assert.equal(dif.fuenteTienda, null);
  assert.equal(editado.estimate.total, 179588 - 19390 + 8500);
  const borrado = caida.calcularPresupuesto(Object.assign({}, CASO_CAIDA, { precios: { conduit: '' } }));
  assert.equal(borrado.estimate.partidas.find((x) => x.id === 'conduit').estado, 'sin-precio');
  assert.equal(borrado.estimate.total, null);
  assert.equal(borrado.estimate.totalTexto, 'Total incompleto: faltan 1 precio');
  const invalido = caida.calcularPresupuesto(Object.assign({}, CASO_CAIDA, { precios: { fase: -5 } }));
  assert.equal(invalido.estimate.partidas.find((x) => x.id === 'fase').estado, 'precio-invalido');
  assert.equal(invalido.estimate.total, null);
});

test('P3 — Solar, caso base: 12 partidas, total de materiales $1.264.130', () => {
  const p = solar.calcularPresupuestoSolar(CASO_SOLAR);
  assert.equal(p.estimate.partidas.length, 12);
  assert.equal(p.estimate.total, 1264130);
  assert.equal(p.estimate.totalTexto, 'Total estimado de materiales: $1.264.130');
  assert.equal(p.estimate.faltanPrecios, 0);
  // El escalón del presupuesto es el del motor (estimarInversor: 2,75 ÷
  // 1,2 = 2,29 → 2,5 kW), no el primer escalón ≥ kWp (3 kW).
  assert.equal(p.calculatorResult.escalonKw, 2.5);
  assert.equal(solar.estimarInversor(2.75).escalonKw, p.calculatorResult.escalonKw);
  assert.equal(p.calculatorResult.kitEstructura, 6);
  // Subtotales partida por partida (auditoría §2.3, corregido 8 dic 2026).
  const porId = {};
  for (const x of p.estimate.partidas) porId[x.id] = x;
  assert.equal(porId.paneles.subtotal, 539950);
  assert.equal(porId.paneles.cantidad, 5);
  assert.equal(porId.inversor.subtotal, 559800);
  assert.equal(porId.estructura.subtotal, 86900);
  assert.equal(porId['termomagnetico-ac'].subtotal, 4390);
  assert.equal(porId['diferencial-ac'].subtotal, 19390);
  assert.equal(porId['dps-dc'].subtotal, 16100);
  assert.equal(porId['cable-solar'].subtotal, 34800);
  assert.equal(porId['cable-solar'].cantidad, 30);
  assert.equal(porId['conectores-mc4'].subtotal, 2800);
  assert.equal(porId['conectores-mc4'].cantidad, 2);
  // Las 8 partidas con precio son de referencia, con fuente y fecha.
  // El inversor lleva la fecha de su fuente (copia rastreada 24 oct
  // 2026); el resto, 2026-12-07.
  for (const id of ['paneles', 'inversor', 'estructura', 'termomagnetico-ac', 'diferencial-ac', 'dps-dc', 'cable-solar', 'conectores-mc4']) {
    assert.equal(porId[id].precioOrigen, 'referencia', id);
    assert.ok(porId[id].fuenteTienda, id + ': tienda');
  }
  for (const id of ['paneles', 'estructura', 'termomagnetico-ac', 'diferencial-ac', 'dps-dc', 'cable-solar', 'conectores-mc4']) {
    assert.equal(porId[id].fechaPrecio, '2026-12-07', id);
  }
  assert.equal(porId.inversor.fechaPrecio, '2026-10-24');
  assert.equal(porId.inversor.textoReferencia, 'Precio de referencia, Enertik, oct 2026; verifícalo al cotizar');
  assert.equal(porId.paneles.fuenteTienda, 'SolarBess');
  assert.equal(porId.inversor.fuenteTienda, 'Enertik');
  assert.equal(porId.estructura.fuenteTienda, 'Bramanic');
  assert.equal(porId['termomagnetico-ac'].fuenteTienda, 'Galinea');
  assert.equal(porId['diferencial-ac'].fuenteTienda, 'Sodimac');
  assert.equal(porId['dps-dc'].fuenteTienda, 'Enertik');
  assert.equal(porId['cable-solar'].fuenteTienda, 'Rielec');
  assert.equal(porId['conectores-mc4'].fuenteTienda, 'SolarBess');
  // Notas de IVA: Bramanic sin IVA declarado; DPS neto → IVA calculado;
  // inversor 2,5 kW con IVA y copia de oct 2026 (re-verificar).
  assert.ok(porId.inversor.notaReferencia.includes('Precio con IVA (Enertik)'));
  assert.ok(porId.inversor.notaReferencia.includes('re-verificar el precio al cotizar'));
  assert.ok(porId.inversor.notaReferencia.includes('ratio DC/AC 1,2'));
  assert.ok(porId.estructura.notaReferencia.includes('no declara si el precio incluye IVA'));
  assert.ok(porId['dps-dc'].notaReferencia.includes('precio neto ($13.529); con IVA $16.100'));
  assert.ok(porId['cable-solar'].notaReferencia.includes('no declara el IVA'));
  // Avisos visibles (§4.2.6): baterías, MIC3000TL-X, estructura inclinada.
  assert.equal(p.estimate.avisos.length, 3);
  assert.ok(p.estimate.avisos[0].includes('Sin baterías'));
  assert.ok(p.estimate.avisos[0].includes('$959.990'));
  assert.ok(p.estimate.avisos[1].includes('MIC3000TL-X'));
  assert.ok(p.estimate.avisos[1].includes('vencido') || p.estimate.avisos[1].includes('venció'));
  assert.ok(p.estimate.avisos[2].includes('coplanar'));
  assert.ok(p.estimate.avisos[2].includes('$157.900'));
});

test('P4 — Solar: baterías cantidad 0 ($0) y mano de obra, despacho y TE4 fuera del total', () => {
  const p = solar.calcularPresupuestoSolar(CASO_SOLAR);
  const porId = {};
  for (const x of p.estimate.partidas) porId[x.id] = x;
  const bat = porId.baterias;
  assert.equal(bat.cantidad, 0);
  assert.equal(bat.subtotal, 0);
  assert.equal(bat.estado, 'cantidad-cero');
  assert.equal(bat.precioUnitario, 959990);
  assert.equal(bat.fuenteTienda, 'Natura Energy');
  for (const id of ['mano-obra', 'despacho', 'tramitacion-te4']) {
    assert.equal(porId[id].precioUnitario, null, id);
    assert.equal(porId[id].estado, 'sin-precio', id);
    assert.equal(porId[id].incluyeEnTotal, false, id);
    assert.ok(porId[id].motivoSinPrecio, id + ': motivo');
  }
  assert.ok(porId['mano-obra'].motivoSinPrecio.includes('No hay precio fijo publicado'));
  assert.ok(porId.despacho.motivoSinPrecio.includes('se calcula al pagar'));
  assert.ok(porId['tramitacion-te4'].motivoSinPrecio.includes('Pendiente de cotizar'));
  // Aunque esas tres no tengan precio, el total existe: no lo bloquean.
  assert.equal(p.estimate.total, 1264130);
});

test('P4b — Solar: 3,6 kWp → el motor recomienda 3 kW, con su precio verificado ($529.000, Bramanic)', () => {
  const p = solar.calcularPresupuestoSolar({ version: 2, paneles: 7, potenciaKWp: 3.6, potenciaW: 550 });
  assert.equal(solar.estimarInversor(3.6).escalonKw, 3);
  assert.equal(p.calculatorResult.escalonKw, 3);
  const inv = p.estimate.partidas.find((x) => x.id === 'inversor');
  assert.equal(inv.precioUnitario, 529000);
  assert.equal(inv.fuenteTienda, 'Bramanic');
  assert.equal(inv.fechaPrecio, '2026-12-07');
  assert.ok(inv.especificacion.includes('MIN 3000TL-X'));
  assert.ok(inv.notaReferencia.includes('no declara si el precio incluye IVA'));
  assert.equal(p.estimate.total, 1477310);
});

test('P5 — Solar: escalón de inversor sin precio verificado queda sin precio (nunca inventado)', () => {
  // 4 paneles → 2,2 kWp → motor: 2,2 ÷ 1,2 = 1,83 → escalón 2 kW: sin precio verificado.
  const p = solar.calcularPresupuestoSolar({ version: 2, paneles: 4, potenciaKWp: 2.2, potenciaW: 550 });
  const inv = p.estimate.partidas.find((x) => x.id === 'inversor');
  assert.equal(p.calculatorResult.escalonKw, 2);
  assert.equal(inv.precioUnitario, null);
  assert.equal(inv.estado, 'sin-precio');
  assert.ok(inv.motivoSinPrecio.includes('Solo los escalones de 2,5 kW'));
  assert.equal(p.estimate.total, null);
  assert.equal(p.estimate.faltanPrecios, 1);
  assert.equal(p.estimate.totalTexto, 'Total incompleto: faltan 1 precio');
  // 8 paneles → 4,4 kWp → motor: 4,4 ÷ 1,2 = 3,67 → escalón 4 kW: también sin precio.
  const p5 = solar.calcularPresupuestoSolar({ version: 2, paneles: 8, potenciaKWp: 4.4, potenciaW: 550 });
  assert.equal(p5.calculatorResult.escalonKw, 4);
  assert.equal(p5.estimate.partidas.find((x) => x.id === 'inversor').precioUnitario, null);
  assert.equal(p5.calculatorResult.kitEstructura, 8);
  assert.equal(p5.estimate.partidas.find((x) => x.id === 'estructura').precioUnitario, 114900);
});

test('P6 — Solar: más de 8 paneles (estructura sin precio) y panel distinto de 550 W (sin precio)', () => {
  const p = solar.calcularPresupuestoSolar({ version: 2, paneles: 9, potenciaKWp: 4.95, potenciaW: 550 });
  const est = p.estimate.partidas.find((x) => x.id === 'estructura');
  assert.equal(p.calculatorResult.kitEstructura, null);
  assert.equal(est.precioUnitario, null);
  assert.equal(est.estado, 'sin-precio');
  assert.ok(est.motivoSinPrecio.includes('hasta 8 paneles'));
  assert.equal(p.estimate.total, null);
  const p450 = solar.calcularPresupuestoSolar({ version: 2, paneles: 5, potenciaKWp: 2.25, potenciaW: 450 });
  const pan = p450.estimate.partidas.find((x) => x.id === 'paneles');
  assert.equal(pan.precioUnitario, null);
  assert.equal(pan.estado, 'sin-precio');
  assert.ok(pan.motivoSinPrecio.includes('solo para el panel Sunova de 550 W'));
});

test('P7 — Solar: editar precios y cantidades recalcula; borrar un precio deja sin precio', () => {
  const editado = solar.calcularPresupuestoSolar(Object.assign({}, CASO_SOLAR, {
    precios: { paneles: 100000, 'cable-solar': 1000 },
    cantidades: { 'cable-solar': 40, baterias: 1 },
  }));
  const porId = {};
  for (const x of editado.estimate.partidas) porId[x.id] = x;
  assert.equal(porId.paneles.precioOrigen, 'usuario');
  assert.equal(porId.paneles.subtotal, 500000);
  assert.equal(porId['cable-solar'].subtotal, 40000);
  // 1 batería suma su referencia: 1.264.130 − 539.950 + 500.000 − 34.800
  // + 40.000 + 959.990 = 2.189.370.
  assert.equal(porId.baterias.subtotal, 959990);
  assert.equal(editado.estimate.total, 2189370);
  const borrado = solar.calcularPresupuestoSolar(Object.assign({}, CASO_SOLAR, { precios: { 'dps-dc': '' } }));
  assert.equal(borrado.estimate.partidas.find((x) => x.id === 'dps-dc').estado, 'sin-precio');
  assert.equal(borrado.estimate.total, null);
  assert.throws(() => solar.calcularPresupuestoSolar({ version: 99, paneles: 5, potenciaKWp: 2.75 }), /version 2/);
});

test('P8 — Solar: estructura por kit (2 / 4 / 6 / 8 paneles) con precios Bramanic', () => {
  const casos = [
    [2, 2, 33900], [3, 4, 58900], [5, 6, 86900], [7, 8, 114900], [8, 8, 114900],
  ];
  for (const [paneles, kit, precio] of casos) {
    const p = solar.calcularPresupuestoSolar({ version: 2, paneles: paneles, potenciaKWp: paneles * 0.55, potenciaW: 550 });
    assert.equal(p.calculatorResult.kitEstructura, kit, paneles + ' paneles → kit ' + kit);
    assert.equal(p.estimate.partidas.find((x) => x.id === 'estructura').precioUnitario, precio, paneles + ' paneles → $' + precio);
  }
});

test('P9 — UI caída: etiqueta de referencia y nota de rollos; UI solar: render de presupuesto cableado', () => {
  const uiCaida = leerSrc('public/js/calculadora-ui.js');
  assert.match(uiCaida, /pres-referencia/);
  assert.match(uiCaida, /textoReferencia/);
  assert.match(uiCaida, /pres-rollos/);
  assert.match(uiCaida, /totalPorRollosTexto/);
  const uiSolar = leerSrc('public/js/calculadora-solar-ui.js');
  assert.match(uiSolar, /function renderPresupuestoSolar\(dVista, completo\)/);
  assert.match(uiSolar, /function entradasPresupuestoSolar\(dVista\)/);
  assert.match(uiSolar, /api\.calcularPresupuestoSolar\(entradasPresupuestoSolar\(dVista\)\)/);
  assert.match(uiSolar, /alAbrir\('solar-presupuesto', \(d\) => renderPresupuestoSolar\(d, true\)\)/);
  assert.match(uiSolar, /renderPresupuestoSolar\(dVista, estaAbierto\('solar-presupuesto'\)\)/);
  assert.match(uiSolar, /solar-pres-cuerpo/);
  assert.match(uiSolar, /solar-presupuesto-resumen/);
  assert.match(uiSolar, /pres-referencia/);
  const css = leerSrc('src/styles/global.css');
  assert.match(css, /\.pres-referencia \{/);
});

test('P10 — HTML solar: tabla de presupuesto, totales y avisos visibles; caída: rollos visibles', () => {
  const htmlSolar = leer(SOLAR);
  assert.match(htmlSolar, /id="solar-pres-cuerpo"/);
  assert.match(htmlSolar, /id="solar-pres-total" class="pres-total">Total estimado de materiales: \$1\.264\.130<\/p>/);
  assert.match(htmlSolar, /No incluye mano de obra, despacho ni tramitación TE4\/SEC/);
  assert.match(htmlSolar, /Sin baterías: para bajar la boleta no hacen falta/);
  assert.match(htmlSolar, /El inversor Growatt MIC3000TL-X \(\$469\.990\) es más barato pero su certificación SEC venció el 31 dic 2025/);
  assert.match(htmlSolar, /La estructura es coplanar \(sigue el techo\)/);
  assert.match(htmlSolar, /Bramanic inclinada 15–30° 8 paneles \$157\.900/);
  const htmlCaida = leer(CALC);
  assert.match(htmlCaida, /id="pres-rollos" class="meta">El cable se vende en rollos de 100 m: se compran 3 rollos \(\$129\.552\) en vez de \$114\.048 por metro\. Total con compra por rollos: \$195\.092\.<\/p>/);
});
