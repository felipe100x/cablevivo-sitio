/* Modo fácil de las calculadoras (29 dic 2026). Traduce tres preguntas a
   los motores ya probados: SeccionCable (RIC N°04) y CalculadoraSolar. */
(function (raiz) {
  'use strict';
  var V = 220;
  /* Los motores piden más corriente que otros equipos con los mismos watts:
     mismo factor de potencia (0,85) que trae el cálculo completo. */
  var MOTOR = { bomba: 0.85, aire: 0.85, lavadora: 0.85 };
  function n(x, d) { return x.toLocaleString('es-CL', { maximumFractionDigits: d == null ? 1 : d }); }
  /* Cable: evalúa el que hay (si se sabe) y el que conviene. */
  function cable(op, motor) {
    var corriente = op.watts / (V * (MOTOR[op.equipo] || 1));
    var r = motor.evaluar({ corriente: corriente, largo: op.metros, tipo: op.equipo === 'luces' ? 'iluminacion' : 'enchufes', metodo: op.metodo || 'a1', conductores: 3, temperatura: 30, caidaMax: 3 });
    var actual = null;
    r.filas.forEach(function (f) { if (f.seccion === op.cable) actual = f; });
    var nivel = 'bien';
    if (actual) {
      if (!actual.cumpleCorriente) nivel = 'peligro';
      else if (actual.caidaPct > 5) nivel = 'mal';
      else if (!actual.cumpleCaida) nivel = 'justo';
      else if (!actual.cumpleMinimo) nivel = 'norma';
    }
    return { corriente: corriente, conviene: r.elegida, manda: r.manda, actual: actual, nivel: nivel, filas: r.filas };
  }
  function solar(op, motor) {
    return motor.estimarSolar({ consumo: op.kwh * op.cubrir, potenciaW: 550, hsp: op.hsp, margen: true });
  }
  /* Datos que vienen en la dirección (portada o «Copiar enlace»), con las
     mismas claves del cálculo completo. Devuelve null si no hay datos o si
     no se pueden mostrar enteros en las tres preguntas (otra tensión,
     trifásico, aluminio, cables o distancias fuera de la lista). */
  var CABLES = ['1.5', '2.5', '4', '6', '10', '16'];
  var FIJOS = { U: '220', sistema: 'monofasico', material: 'cobre', modo: 'corriente', tempC: '20' };
  function deEnlace(texto) {
    var q = new URLSearchParams(texto);
    if (!q.has('I') && !q.has('L') && !q.has('S')) return null;
    for (var k in FIJOS) if (q.has(k) && q.get(k) !== FIJOS[k]) return null;
    // Un valor inválido se ignora y queda el del ejemplo, igual que en el cálculo completo.
    var dato = function (c, max, ejemplo) { var x = Number(String(q.get(c)).replace(',', '.')); return x > 0 && x <= max ? x : ejemplo; };
    var amperes = dato('I', 1000, 10), equipo = 'otro', watts = Math.round(amperes * V * 1000) / 1000, metros = dato('L', 100000, 80), s = q.get('S');
    // Los 10 A de la portada son de una bomba. La corriente de un motor
    // llega con un decimal: se busca el consumo que la produce.
    var motor = amperes * V * MOTOR.bomba, cerca = Math.round(motor / 110) * 110;
    if (amperes === 10 || (watts % 110 && Math.abs(motor - cerca) < 10)) { equipo = 'bomba'; watts = cerca; }
    if (watts < 110 || watts > 8800 || watts % 110 || metros < 2 || metros > 150 || metros % 1 || s === '25' || s === '35') return null;
    return { equipo: equipo, watts: watts, metros: metros, cable: s === 'desconocida' ? 0 : CABLES.indexOf(s) < 0 ? 2.5 : Number(s) };
  }
  /* Consumo elegido en la portada solar; null si no viene o no cabe. */
  function consumoDeEnlace(texto, min, max, paso) {
    var k = Number(new URLSearchParams(texto).get('consumo'));
    return k >= min && k <= max && (k - min) % paso === 0 ? k : null;
  }
  var api = { cable: cable, solar: solar, deEnlace: deEnlace, consumoDeEnlace: consumoDeEnlace };
  if (typeof module !== 'undefined' && module.exports) { module.exports = api; return; }
  raiz.CalcFacil = api;

  var caja = document.querySelector('[data-calc-facil]');
  if (!caja) return;
  var tipo = caja.getAttribute('data-calc-facil');
  var form = caja.querySelector('[data-cf-form]');
  var $ = function (s) { return caja.querySelector(s); };
  var poner = function (s, t) { var e = $(s); if (e && e.textContent !== t) e.textContent = t; };
  var elegido = function (nombre) { return form.querySelector('input[name="' + nombre + '"]:checked'); };
  var barra = document.querySelector('[data-barra-resultado]');
  var aviso, ultimo = {}, tocado = false;
  var SINTOMA = {
    luces: 'Las luces se ven débiles y pueden parpadear.', enchufes: 'Lo que enchufes al final rinde menos y se puede calentar.',
    cocina: 'La cocina calienta más lento.', termo: 'El agua demora más en calentarse.', lavadora: 'El motor se esfuerza y se puede calentar.',
    aire: 'El equipo parte con esfuerzo y enfría menos.', bomba: 'La bomba puede partir lento, calentarse y durar menos.',
    cargador: 'El auto carga más lento o se corta la carga.', otro: 'El equipo rinde menos y se puede calentar.',
  };
  function veredicto(nivel, sello, antes, numero, despues, texto, hacer) {
    $('[data-cf-veredicto]').setAttribute('data-nivel', nivel);
    poner('[data-cf-sello]', sello); poner('[data-cf-antes]', antes); poner('[data-cf-numero]', numero); poner('[data-cf-despues]', despues);
    poner('[data-cf-texto]', texto); poner('[data-cf-hacer]', hacer);
    if (barra) { barra.hidden = false; barra.setAttribute('data-nivel', nivel); barra.querySelector('strong').textContent = (antes + ' ' + numero + ' ' + despues.replace(' o más grueso', '')).trim(); barra.querySelector('small').textContent = sello; }
    clearTimeout(aviso);
    aviso = setTimeout(function () { poner('[data-cf-aviso]', sello + '. ' + antes + ' ' + numero + ' ' + despues + '. ' + hacer); }, 900);
  }
  function relleno(r) { r.style.setProperty('--p', ((r.value - r.min) / (r.max - r.min)) * 100 + '%'); }

  function pintarCable() {
    if (!raiz.SeccionCable) return;
    var eq = elegido('equipo');
    var op = { equipo: eq.value, watts: Number(form.watts.value), metros: Number(form.metros.value), cable: tipo === 'caida' ? Number(elegido('cable').value) : 0, metodo: tipo === 'seccion' ? elegido('metodo').value : 'a1' };
    var r = cable(op, raiz.SeccionCable), c = r.conviene, nombre = eq.getAttribute('data-nombre');
    ultimo = { op: op, r: r };
    poner('[data-cf-watts]', n(op.watts, 0) + ' watts'); poner('[data-cf-metros]', op.metros + ' metros');
    var usado = r.actual || c || r.filas[r.filas.length - 1], llega = Math.max(0, V - usado.caida);
    var de = c ? n(c.seccion) + ' mm²' : 'más de 25 mm²';
    var conLlega = c ? 'Con estos datos, uno de ' + de + ' perdería menos: llegarían cerca de ' + n(V - c.caida, 0) + ' volts. ' : 'Con estos datos no basta un cable de 25 mm². ';
    var confirma = 'Antes de cambiarlo, un instalador debe confirmar el consumo real, el recorrido y el automático.';
    var parte = MOTOR[op.equipo] ? ' Al partir, el motor pide más corriente por un momento: eso no está sumado aquí.' : '';
    var nivel = r.actual ? r.nivel : 'bien';
    if (tipo === 'caida') {
      if (!r.actual) {
        if (c) veredicto('bien', 'El cable que conviene', 'Usa uno de', n(c.seccion), 'mm²', 'Con ese cable le llegan ' + n(V - c.caida, 0) + ' de 220 volts y aguanta ese consumo.' + parte, 'Si el tuyo es más delgado, pide que lo revisen antes de seguir usándolo.');
        else veredicto('justo', 'Caso especial', 'Necesitas', 'más de 25', 'mm²', 'Es mucho consumo para esa distancia.', 'Este caso lo tiene que calcular un instalador autorizado.');
      } else if (nivel === 'peligro') veredicto('mal', 'Peligro: se recalienta', 'Ese cable', 'no', 'aguanta', 'Con estos datos, ese cable queda bajo lo que pide el consumo y se puede recalentar dentro del muro.', 'No conectes el equipo hasta que un instalador revise el cable y el automático.' + (c ? ' El cálculo da ' + de + '.' : ''));
      else if (nivel === 'mal') veredicto('mal', 'Le falta fuerza', 'Llegan', n(llega, 0), 'de 220 volts', 'El cable es muy delgado para ' + op.metros + ' metros. ' + SINTOMA[op.equipo] + parte, conLlega + confirma);
      else if (nivel === 'justo') veredicto('justo', 'Llega justo', 'Llegan', n(llega, 0), 'de 220 volts', 'Pierde más fuerza de lo recomendado. ' + SINTOMA[op.equipo] + parte, conLlega + confirma);
      else if (nivel === 'norma') veredicto('justo', 'La norma pide más', 'Llegan', n(llega, 0), 'de 220 volts', 'Le llega fuerza, pero en Chile los enchufes y equipos llevan cable de 2,5 mm² como mínimo.', 'Con estos datos corresponde uno de ' + de + '. ' + confirma);
      else veredicto('bien', 'Le llega bien', 'Llegan', n(llega, 0), 'de 220 volts', 'El cable alcanza para ese consumo y esa distancia.' + parte, 'Por la distancia no aparece un motivo para cambiarlo. Esto no revisa el estado del cable, sus conexiones ni el automático.');
    } else {
      if (!c) veredicto('justo', 'Caso especial', 'Necesitas', 'más de 25', 'mm²', 'Es mucho consumo para esa distancia.', 'Este caso lo tiene que calcular un instalador autorizado.');
      else veredicto('bien', 'Tu cable', 'Compra de', n(c.seccion), 'mm² o más grueso',
        r.manda === 'minimo' ? (op.equipo === 'luces' ? 'Para luces' : op.equipo === 'enchufes' ? 'Para enchufes' : 'Para este equipo') + ' la norma chilena no permite menos que esto.'
          : r.manda === 'caida' ? 'Manda la distancia: en ' + op.metros + ' metros, uno más delgado perdería mucha fuerza.'
            : 'Manda el consumo: uno más delgado se calentaría.',
        op.equipo === 'cargador' || op.equipo === 'cocina' ? 'Va en un circuito propio, solo para este equipo, y puede necesitar más holgura.' : 'Pídelo así en la ferretería: «cable de cobre de ' + n(c.seccion) + ' milímetros».');
      caja.querySelectorAll('[data-cf-escala] li').forEach(function (li) {
        var s = Number(li.getAttribute('data-s')), es = c && s === c.seccion, no = !c || s < c.seccion;
        li.className = es ? 'este' : no ? 'no' : '';
        li.querySelector('small').textContent = es ? 'Este' : no ? 'Delgado' : 'Sobra';
      });
    }
    // Dibujo: el grosor y el color del cable son el resultado
    var esc = $('[data-cf-escena]'), pct = usado.caidaPct;
    esc.setAttribute('data-nivel', nivel);
    $('[data-cf-forro]').setAttribute('stroke-width', (7 + Math.sqrt(usado.seccion) * 4.4).toFixed(1));
    $('[data-cf-pulso]').style.setProperty('--ritmo', (0.7 + Math.min(pct, 14) * 0.22).toFixed(2) + 's');
    var u = $('[data-cf-equipo]'); if (u.getAttribute('href') !== '#eq-' + op.equipo) u.setAttribute('href', '#eq-' + op.equipo);
    u.style.setProperty('--luz', pct > 5 ? '#b99a4a' : pct > 3 ? '#e6c25a' : '#ffd34d'); u.style.setProperty('--brillo', pct > 5 ? '.15' : pct > 3 ? '.5' : '1');
    poner('[data-cf-fin]', n(llega, llega % 1 && tipo === 'seccion' ? 1 : 0) + ' V'); poner('[data-cf-largo]', op.metros + ' m');
    $('[data-cf-whatsapp]').href = 'https://wa.me/56944069154?text=' + encodeURIComponent('Hola Felipe, usé la calculadora: ' + nombre.toLowerCase() + ' (' + n(op.watts, 0) + ' watts) a ' + op.metros + ' metros del tablero' + (op.cable ? ', con cable de ' + n(op.cable) + ' mm²' : '') + '. Me recomienda cable de ' + de + '. Quiero cotizar una visita.');
  }

  // Enel Santiago por tramo de consumo (src/lib/tarifa-enel.js)
  function precioEnel(k) { return k <= 200 ? 237.27 : k <= 210 ? 238.48 : k <= 220 ? 239.7 : k <= 230 ? 240.91 : k <= 240 ? 242.12 : 243.33; }
  function pintarSolar() {
    if (!raiz.CalculadoraSolar) return;
    var ciudad = elegido('ciudad'), cubrir = elegido('cubrir'), kwh = Number(form.kwh.value);
    var op = { kwh: kwh, cubrir: Number(cubrir.value), hsp: Number(ciudad.getAttribute('data-hsp')) };
    var r = solar(op, raiz.CalculadoraSolar);
    ultimo = { op: op, r: r, ciudad: ciudad.value };
    poner('[data-cf-kwh]', n(kwh, 0) + ' kWh');
    poner('[data-cf-pesos]', 'unos $' + n(Math.round((kwh * precioEnel(kwh) + 738) / 100) * 100, 0));
    var p = r.paneles;
    veredicto('bien', 'Tu techo', 'Necesitas', String(p), p === 1 ? 'panel' : 'paneles', 'Ocupan unos ' + n(r.techoNecesario, 0) + ' m² de techo y producen cerca de ' + n(r.generacionMensual, 0) + ' kWh al mes.', 'Calculado con paneles de 550 watts, sin sombras y mirando al norte.');
    var g = $('[data-cf-paneles]'), cols = p <= 5 ? 5 : p <= 14 ? 7 : p <= 24 ? 8 : 10, filas = Math.ceil(Math.min(p, 40) / cols);
    var alto = Math.min(62, (134 - (filas - 1) * 5) / filas), ancho = Math.min(alto * 1.05, (350 - (cols - 1) * 5) / cols), s = '';
    var x0 = 320 - (Math.min(p, cols) * (ancho + 5) - 5) / 2, y0 = 146 - (filas * (alto + 5) - 5) / 2;
    for (var i = 0; i < Math.min(p, 40); i++) {
      var x = x0 + (i % cols) * (ancho + 5), y = y0 + Math.floor(i / cols) * (alto + 5);
      s += '<g class="cf-panel" style="--i:' + i + '"><rect x="' + x.toFixed(1) + '" y="' + y.toFixed(1) + '" width="' + ancho.toFixed(1) + '" height="' + alto.toFixed(1) + '" rx="2" fill="#1d3f7a" stroke="#dfe6ee" stroke-width="2.5"/><path d="M' + (x + ancho / 2).toFixed(1) + ' ' + y.toFixed(1) + 'v' + alto.toFixed(1) + 'M' + x.toFixed(1) + ' ' + (y + alto / 2).toFixed(1) + 'h' + ancho.toFixed(1) + '" stroke="#6f93cf" stroke-width="1.5"/></g>';
    }
    if (g.getAttribute('data-n') !== String(p)) { g.setAttribute('data-n', p); g.innerHTML = s; }
    $('[data-cf-whatsapp]').href = 'https://wa.me/56944069154?text=' + encodeURIComponent('Hola Felipe, usé la calculadora solar: gasto ' + n(kwh, 0) + ' kWh al mes, cerca de ' + ciudad.getAttribute('data-nombre') + '. Me dice que necesito ' + p + (p === 1 ? ' panel' : ' paneles') + ' de 550 watts. Quiero cotizar una visita.');
  }
  var pintar = tipo === 'solar' ? pintarSolar : pintarCable, pendiente = 0;
  function pedir() { if (!pendiente) pendiente = requestAnimationFrame(function () { pendiente = 0; pintar(); }); }

  form.addEventListener('submit', function (e) { e.preventDefault(); });
  form.addEventListener('input', function (e) {
    var t = e.target; tocado = true;
    if (t.name === 'equipo') { form.watts.value = t.getAttribute('data-watts'); relleno(form.watts); }
    if (t.name === 'casa') { form.kwh.value = t.value; relleno(form.kwh); }
    if (t.name === 'kwh') form.querySelectorAll('input[name="casa"]').forEach(function (c) { c.checked = c.value === t.value; });
    if (t.type === 'range') relleno(t);
    pedir();
  });
  // Botones − y +: mantener apretado avanza
  caja.querySelectorAll('[data-cf-paso]').forEach(function (b) {
    var d = b.getAttribute('data-cf-paso').split(':'), campo = document.getElementById(d[0]), reloj, espera;
    var paso = function () { campo.value = Number(campo.value) + Number(d[1]); campo.dispatchEvent(new Event('input', { bubbles: true })); };
    var parar = function () { clearTimeout(espera); clearInterval(reloj); };
    b.addEventListener('click', paso);
    b.addEventListener('pointerdown', function () { espera = setTimeout(function () { reloj = setInterval(paso, 70); }, 420); });
    ['pointerup', 'pointerleave', 'pointercancel'].forEach(function (ev) { b.addEventListener(ev, parar); });
  });

  // Cálculo completo: se abre con los mismos datos
  var completo = document.getElementById('calculo-completo');
  function escribir(id, valor) {
    var e = document.getElementById(id); if (!e) return;
    e.value = valor; e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true }));
  }
  function conDatosPropios() {
    if (/[?&](?:I|P|L|S|U)=/.test(location.search)) return true;
    try { return !!localStorage.getItem('cablevivo-calc-caida-v1'); } catch (e) { return false; }
  }
  $('[data-cf-completo]').addEventListener('click', function () {
    if (!completo) return;
    completo.open = true;
    var o = ultimo.op; if (!o) return;
    // El ejemplo no pisa datos guardados ni los que trajo un enlace.
    if (tipo === 'caida' && !tocado && conDatosPropios()) return;
    if (tipo === 'caida') { escribir('calc-I', ultimo.r.corriente.toFixed(1)); escribir('calc-Iarranque', ''); escribir('calc-L', o.metros); if (o.cable) escribir('calc-S', String(o.cable)); }
    if (tipo === 'solar') { escribir('solar-consumo', Math.round(o.kwh * o.cubrir)); escribir('solar-comuna', ultimo.ciudad); }
    if (tipo === 'seccion') {
      var t = document.querySelector('[data-calc-seccion]'), pon = function (s, v) { var e = t && t.querySelector(s); if (e) { e.value = v; e.dispatchEvent(new Event('input', { bubbles: true })); } };
      pon('[data-sc-corriente]', Math.ceil(ultimo.r.corriente)); pon('[data-sc-largo]', o.metros); pon('[data-sc-tipo]', o.equipo === 'luces' ? 'iluminacion' : 'enchufes'); pon('[data-sc-metodo]', o.metodo);
    }
  });
  // Un enlace con datos o a una parte del cálculo lo abre solo
  if (completo) {
    var h = location.hash.slice(1), destino = h && document.getElementById(h);
    if ((destino && completo.contains(destino)) || h === 'calculo-completo' || /[?&](?!utm_|embudo_|v=|x=)[a-zA-Z]+=/.test(location.search)) completo.open = true;
    document.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('a[href^="#"]'), d = a && document.getElementById(a.getAttribute('href').slice(1));
      if (d && completo.contains(d)) completo.open = true;
    });
  }
  // La barra del celular muestra el resultado mientras no se ve arriba
  if (barra) {
    var b = barra.closest('.barra-movil'), aLaVista = false, dentro = true;
    var marcar = function () { b.classList.toggle('con-resultado', dentro && !aLaVista); };
    var io = new IntersectionObserver(function (es) { es.forEach(function (x) { if (x.target === form) dentro = x.isIntersecting; else aLaVista = x.isIntersecting; }); marcar(); }, { rootMargin: '0px 0px -70px 0px', threshold: 0.35 });
    var io2 = new IntersectionObserver(function (es) { dentro = es[es.length - 1].isIntersecting; marcar(); });
    io.observe($('[data-cf-veredicto]')); io2.observe(form);
  }
  // Lo elegido en la portada o en un enlace manda sobre el ejemplo. Se
  // escribe sin disparar eventos: abrir un enlace no es usar la calculadora.
  var inicio = tipo === 'caida' ? deEnlace(location.search) : null;
  if (inicio) {
    form.watts.value = inicio.watts; form.metros.value = inicio.metros;
    form.querySelector('input[name="cable"][value="' + inicio.cable + '"]').checked = true;
    form.querySelector('input[name="equipo"][value="' + inicio.equipo + '"]').checked = true;
  } else if (tipo === 'caida' && /[?&](?:I|P|L|S|U)=/.test(location.search)) {
    // Trifásico, aluminio u otros datos que las tres preguntas no muestran.
    $('[data-cf-enlace]').hidden = false;
  }
  if (tipo === 'solar') {
    var kwhEnlace = consumoDeEnlace(location.search, Number(form.kwh.min), Number(form.kwh.max), Number(form.kwh.step));
    if (kwhEnlace) { form.kwh.value = kwhEnlace; form.querySelectorAll('input[name="casa"]').forEach(function (c) { c.checked = Number(c.value) === kwhEnlace; }); }
  }
  form.querySelectorAll('input[type="range"]').forEach(relleno);
  if (raiz.SeccionCable || raiz.CalculadoraSolar) pintar(); else raiz.addEventListener('load', pintar);
})(typeof window !== 'undefined' ? window : globalThis);
