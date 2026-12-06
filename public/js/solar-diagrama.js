/* Casa solar v3 (dibujos-v3, 5 dic 2026; techo de dos vertientes, decisiones 6–8, D3/D7;
   dibujos v2, consenso 2–0, 5 dic 2026).
   - Retícula de paneles (máx. 5 columnas por fila; límite visual 50 +
     «Se muestran 50 de N paneles»); techo insuficiente: dibuja como máximo
     los que caben por área + «Faltan N paneles por ubicar», conservando
     «Paneles necesarios: N». Celdas: líneas interpoladas en cada
     paralelogramo (perspectiva 2D), nunca <pattern>.
   - Techo (bug 5 dic 2026, usuario): UNA pendiente frontal apoyada en la
     parte superior del muro — alero (210,310)–(490,310), cumbrera
     (290,200)–(570,200). Las columnas van por el alero (v, horizontal) y
     las filas suben la pendiente (u): los paneles quedan en filas
     horizontales paralelas al alero, nunca en diagonal.
   - Seleccionar un panel abre la ficha (6 dic 2026, bug del usuario:
     antes solo cambiaba el resumen y la ficha quedaba cerrada) y despacha
     'solar:panel-seleccionado'; la UI actualiza el resumen visible a
     «Ficha del panel seleccionado: panel 3 de 5» y abre el editor de la
     ficha, sin robar el foco. Roving tabindex (una
     parada de Tab + flechas).
   - SIN zoom automático al seleccionar un panel (A2, 2–0): la selección
     conserva el encuadre; el zoom manual sigue disponible y «Cerrar
     acercamiento» aparece solo con zoom distinto de 1×.
   - Modos «Vista dibujo» / «Vista números»: en números el SVG se oculta y
     queda fuera del teclado; cambiar de modo cierra el zoom.
   - Batería: cuando la UI dimensiona un banco (detail.bateria), la fila
     «Mostrar baterías en el esquema» aparece y el esquema muestra el
     banco dimensionado («Banco: 3 × Pylontech US5000 (48 V)»).
   Recibe el resultado por 'solar:actualizado' (o null con error). Sin JS,
   los 5 paneles del caso precargado quedan en el HTML estático. */
(function () {
  'use strict';

  var SVGNS = 'http://www.w3.org/2000/svg';
  var MAX_MOSTRAR = 50;
  var MAX_COLUMNAS = 5;

  // Plano del techo v3 (pendiente frontal norte, dos vertientes):
  // A(130,310) B(190,200) C(480,200) D(400,310).
  // point(u,v) = A + u*(B-A) + v*(D-A): u sube la pendiente, v va por
  // el alero (horizontal). La chimenea vive en la vertiente opuesta.
  function punto(u, v) {
    return [130 + 60 * u + 270 * v, 310 - 110 * u];
  }
  function esquinasPanel(indice, mostrar) {
    // Retícula v3: du y dv desacoplados. El min() acoplado de v2 dejaba
    // los paneles como franjas finas (17 unidades de 110 de pendiente).
    // Ahora cada panel usa toda la altura útil de su fila (du) y todo el
    // ancho útil de su columna (dv): con 1 fila son altos (retrato, como
    // un panel real de 1,13 × 2,28 m); con varias filas, cada fila usa
    // su franja completa.
    var cols = Math.min(MAX_COLUMNAS, mostrar);
    var rows = Math.ceil(mostrar / cols);
    var dv = 0.90 / cols;
    var du = 0.80 / rows;
    var v0 = 0.05 + (0.90 - cols * dv) / 2;
    var u0 = 0.10 + (0.80 - rows * du) / 2;
    var c = indice % cols;
    var r = Math.floor(indice / cols);
    var cv = v0 + c * dv;
    var cu = u0 + r * du;
    var iu = 0.08 * du, iv = 0.08 * dv;
    var esquinas = [
      [cu + iu, cv + iv],
      [cu + du - iu, cv + iv],
      [cu + du - iu, cv + dv - iv],
      [cu + iu, cv + dv - iv]
    ];
    return esquinas.map(function (p) { return punto(p[0], p[1]); });
  }
  function poligonoPanel(indice, mostrar) {
    var pts = esquinasPanel(indice, mostrar).map(function (xy) {
      return xy[0].toFixed(1) + ',' + xy[1].toFixed(1);
    });
    return pts.join(' ');
  }
  // Celdas: 2 líneas a lo largo de u (1/3 y 2/3) + 1 a lo largo de v
  // (1/2), interpoladas en el paralelogramo del panel (perspectiva 2D).
  function lineasCelda(indice, mostrar) {
    var p = esquinasPanel(indice, mostrar);
    var lerp = function (a, b, t) {
      return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    };
    return [
      [lerp(p[0], p[1], 1 / 3), lerp(p[3], p[2], 1 / 3)],
      [lerp(p[0], p[1], 2 / 3), lerp(p[3], p[2], 2 / 3)],
      [lerp(p[0], p[3], 0.5), lerp(p[1], p[2], 0.5)],
    ];
  }

  function fmt(n, dec) {
    if (typeof n !== 'number' || !isFinite(n)) return '—';
    return n.toLocaleString('es-CL', {
      minimumFractionDigits: dec, maximumFractionDigits: dec
    });
  }

  function init() {
    var root = document.getElementById('casa-solar');
    if (!root) return;
    var svg = document.getElementById('casa-svg');
    var grupo = document.getElementById('casa-paneles');
    var grupoCeldas = document.getElementById('casa-celdas');
    var numerosPanel = document.getElementById('casa-numeros');
    var contadorEl = document.getElementById('casa-contador');
    var necesariosEl = document.getElementById('casa-necesarios');
    var limiteEl = document.getElementById('casa-limite');
    var faltanEl = document.getElementById('casa-faltan');
    var btnCerrarZoom = document.getElementById('casa-cerrar-zoom');
    var filaBateria = document.getElementById('casa-bateria-fila');
    var btnBateria = document.getElementById('casa-bateria-check');
    var bateria = document.getElementById('casa-bateria');
    var bateriaTexto = document.getElementById('casa-bateria-texto');

    var ultimoResultado = null;
    var mostrar = 5;
    var total = 5;
    var seleccionado = 1;
    var campoZoom = document.getElementById('casa-zoom-campo');

    function paneles() {
      return Array.prototype.slice.call(grupo.querySelectorAll('.casa-panel'));
    }

    function renderizar(d) {
      ultimoResultado = d;
      if (!d) {
        grupo.innerHTML = '';
        if (grupoCeldas) grupoCeldas.innerHTML = '';
        mostrar = 0; total = 0; seleccionado = 1;
        if (contadorEl) contadorEl.textContent = 'Paneles para explorar: resultado pendiente: revisa los datos indicados';
        if (necesariosEl) necesariosEl.textContent = 'Paneles necesarios: —';
        if (limiteEl) limiteEl.hidden = true;
        if (faltanEl) faltanEl.hidden = true;
        actualizarNumeros(null);
        actualizarBateria(null);
        return;
      }
      total = d.paneles;
      // «Necesarios» son los calculados según el consumo, no los elegidos
      // (la UI pasa panelesCalculados en la vista; si falta, total).
      var necesarios = (d.panelesCalculados !== null && d.panelesCalculados !== undefined) ? d.panelesCalculados : total;
      // Cabida: la geometría del techo (ancho × largo) manda cuando está;
      // si no, la de área (motor). Solo se recorta cuando caben menos que
      // el total: el dibujo muestra solo los que caben, sin achicarlos.
      var caben = null;
      if (d.cabenGeometria !== null && d.cabenGeometria !== undefined && d.cabenGeometria < total) {
        caben = d.cabenGeometria;
      } else if (d.techoDisponible !== null && d.techoDisponible !== undefined && d.techoNecesario > d.techoDisponible) {
        caben = d.panelesQueCaben;
      }
      mostrar = Math.min(total, MAX_MOSTRAR);
      if (caben !== null) mostrar = Math.min(mostrar, caben);
      // Al cambiar una entrada válida, la selección vuelve al resultado
      // (panel 1) y se comunica el reinicio por el resumen de la ficha.
      seleccionado = 1;
      grupo.innerHTML = '';
      if (grupoCeldas) grupoCeldas.innerHTML = '';
      for (var i = 0; i < mostrar; i++) {
        var p = document.createElementNS(SVGNS, 'polygon');
        p.setAttribute('class', 'casa-panel' + (i === 0 ? ' seleccionado' : ''));
        p.setAttribute('data-panel', String(i + 1));
        p.setAttribute('tabindex', i === 0 ? '0' : '-1');
        p.setAttribute('role', 'button');
        p.setAttribute('aria-label', 'Panel ' + (i + 1) + ' de ' + total);
        p.setAttribute('aria-pressed', i === 0 ? 'true' : 'false');
        p.setAttribute('points', poligonoPanel(i, mostrar));
        grupo.appendChild(p);
        if (grupoCeldas) {
          lineasCelda(i, mostrar).forEach(function (l) {
            var ln = document.createElementNS(SVGNS, 'line');
            ln.setAttribute('class', 'casa-celda');
            ln.setAttribute('x1', l[0][0].toFixed(1));
            ln.setAttribute('y1', l[0][1].toFixed(1));
            ln.setAttribute('x2', l[1][0].toFixed(1));
            ln.setAttribute('y2', l[1][1].toFixed(1));
            grupoCeldas.appendChild(ln);
          });
        }
      }
      if (contadorEl) contadorEl.textContent = 'Paneles para explorar: ' + mostrar;
      if (necesariosEl) necesariosEl.textContent = 'Paneles necesarios: ' + necesarios;
      if (limiteEl) {
        limiteEl.hidden = total <= MAX_MOSTRAR;
        limiteEl.textContent = 'Se muestran ' + MAX_MOSTRAR + ' de ' + total + ' paneles';
      }
      if (faltanEl) {
        var faltan = caben !== null ? total - caben : 0;
        faltanEl.hidden = faltan <= 0;
        faltanEl.textContent = faltan === 1 ? 'Falta 1 panel por ubicar' : 'Faltan ' + faltan + ' paneles por ubicar';
      }
      var titulo = svg.querySelector('title');
      if (titulo) titulo.textContent = 'Casa con ' + total + ' paneles solares en el techo';
      svg.setAttribute('aria-label', 'Casa con paneles solares en el techo: ' + total + ' paneles');
      actualizarNumeros(d);
      actualizarBateria(d.bateria || null);
      despacharSeleccion();
    }

    // Banco dimensionado en el esquema: la fila «Mostrar baterías en el
    // esquema» solo aparece cuando la UI dimensiona un banco; el símbolo
    // muestra su conteo real («Banco: 3 × Pylontech US5000 (48 V)»).
    function actualizarBateria(bat) {
      var valido = !!(bat && bat.total);
      if (filaBateria) filaBateria.hidden = !valido;
      if (!valido) {
        if (bateria) bateria.hidden = true;
        return;
      }
      if (bateriaTexto) bateriaTexto.textContent = 'Banco: ' + bat.total + ' × ' + bat.modelo + ' (' + bat.voltajeSistema + ' V)';
      if (bateria) bateria.hidden = !(btnBateria && btnBateria.checked);
    }

    function actualizarNumeros(d) {
      var set = function (id, txt) {
        var el = document.getElementById(id);
        if (el) el.textContent = txt;
      };
      if (!d) {
        set('cnum-paneles', '—'); set('cnum-kwp', '—'); set('cnum-techo', '—');
        set('cnum-generacion', '—'); set('cnum-seleccionado', '—');
        return;
      }
      set('cnum-paneles', d.paneles + ' paneles de ' + d.potenciaW + ' W');
      set('cnum-kwp', fmt(d.potenciaKWp, 2) + ' kWp');
      set('cnum-techo', d.techoNecesario + ' m²');
      set('cnum-generacion', fmt(d.generacionMensual, 1) + ' kWh/mes');
      set('cnum-seleccionado', 'Panel ' + seleccionado + ' de ' + total);
    }

    // B3 (6 dic 2026): el evento lleva 'origen': 'usuario' al seleccionar
    // por clic/teclado, 'sistema' al renderizar (el cálculo inicial y los
    // recálculos reinician el resumen al panel 1 sin abrir la ficha).
    function despacharSeleccion(origen) {
      document.dispatchEvent(new CustomEvent('solar:panel-seleccionado', {
        detail: { panel: seleccionado, total: total, origen: origen || 'sistema' }
      }));
    }

    /* --- Zoom manual (sin zoom automático al seleccionar, A2) --- */
    function aplicarZoom(z, origen) {
      z = Math.min(3, Math.max(0.5, Math.round(z * 10) / 10));
      if (campoZoom) campoZoom.value = z.toFixed(1);
      svg.style.transform = 'scale(' + z + ')';
      svg.style.transformOrigin = origen || 'center center';
      if (btnCerrarZoom) btnCerrarZoom.hidden = z === 1;
    }
    function zoomActual() {
      var z = campoZoom ? parseFloat(campoZoom.value) : 1;
      return isFinite(z) ? z : 1;
    }
    function cerrarZoom(devolverFoco) {
      aplicarZoom(1, 'center center');
      if (devolverFoco) {
        var p = grupo.querySelector('.casa-panel[data-panel="' + seleccionado + '"]');
        if (p) p.focus();
      }
    }

    /* --- Selección (sin abrir la ficha ni robar el foco; sin zoom) --- */
    function seleccionar(n, opts) {
      opts = opts || {};
      if (n < 1 || n > mostrar) return;
      seleccionado = n;
      paneles().forEach(function (p) {
        var activa = Number(p.getAttribute('data-panel')) === n;
        p.classList.toggle('seleccionado', activa);
        p.setAttribute('aria-pressed', activa ? 'true' : 'false');
        p.tabIndex = activa ? 0 : -1;
      });
      actualizarNumeros(ultimoResultado);
      despacharSeleccion('usuario');
      if (opts.enfocar) {
        var q = grupo.querySelector('.casa-panel[data-panel="' + n + '"]');
        if (q) q.focus();
      }
    }

    grupo.addEventListener('click', function (ev) {
      var p = ev.target.closest ? ev.target.closest('.casa-panel') : null;
      if (!p) return;
      seleccionar(Number(p.getAttribute('data-panel')));
    });
    grupo.addEventListener('keydown', function (ev) {
      var p = ev.target.closest ? ev.target.closest('.casa-panel') : null;
      if (!p) return;
      var n = Number(p.getAttribute('data-panel'));
      var cols = Math.min(MAX_COLUMNAS, mostrar);
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        seleccionar(n);
      } else if (ev.key === 'ArrowRight') {
        ev.preventDefault();
        seleccionar(Math.min(mostrar, n + 1), { enfocar: true });
      } else if (ev.key === 'ArrowLeft') {
        ev.preventDefault();
        seleccionar(Math.max(1, n - 1), { enfocar: true });
      } else if (ev.key === 'ArrowDown') {
        ev.preventDefault();
        seleccionar(Math.min(mostrar, n + cols), { enfocar: true });
      } else if (ev.key === 'ArrowUp') {
        ev.preventDefault();
        seleccionar(Math.max(1, n - cols), { enfocar: true });
      }
    });
    if (btnCerrarZoom) {
      btnCerrarZoom.addEventListener('click', function () { cerrarZoom(true); });
    }
    root.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && zoomActual() !== 1) {
        ev.preventDefault();
        cerrarZoom(true);
      }
    });

    /* --- Modos vista dibujo / números --- */
    var btnDibujo = document.getElementById('casa-vista-dibujo');
    var btnNumeros = document.getElementById('casa-vista-numeros');
    function setModo(numeros) {
      root.classList.toggle('modo-numeros', numeros);
      btnDibujo.setAttribute('aria-pressed', numeros ? 'false' : 'true');
      btnNumeros.setAttribute('aria-pressed', numeros ? 'true' : 'false');
      svg.hidden = numeros;
      svg.setAttribute('aria-hidden', numeros ? 'true' : 'false');
      if (numerosPanel) numerosPanel.hidden = !numeros;
      if (numeros) {
        cerrarZoom(false);
        actualizarNumeros(ultimoResultado);
      }
    }
    btnDibujo.addEventListener('click', function () { setModo(false); });
    btnNumeros.addEventListener('click', function () { setModo(true); });

    /* --- Zoom global: campo numérico + botones −/+ (D7) --- */
    var btnMenos = document.getElementById('casa-zoom-menos');
    var btnMas = document.getElementById('casa-zoom-mas');
    var btnReset = document.getElementById('casa-zoom-reset');
    if (campoZoom) {
      campoZoom.addEventListener('change', function () {
        if (btnCerrarZoom) btnCerrarZoom.hidden = true;
        aplicarZoom(zoomActual(), 'center center');
      });
    }
    if (btnMenos) btnMenos.addEventListener('click', function () {
      if (btnCerrarZoom) btnCerrarZoom.hidden = true;
      aplicarZoom(zoomActual() - 0.1, 'center center');
    });
    if (btnMas) btnMas.addEventListener('click', function () {
      if (btnCerrarZoom) btnCerrarZoom.hidden = true;
      aplicarZoom(zoomActual() + 0.1, 'center center');
    });
    if (btnReset) btnReset.addEventListener('click', function () { cerrarZoom(false); });

    /* --- Batería decorativa --- */
    if (btnBateria && bateria) {
      btnBateria.addEventListener('change', function () {
        bateria.hidden = !btnBateria.checked;
      });
    }

    document.addEventListener('solar:actualizado', function (ev) {
      renderizar(ev.detail || null);
    });

    // Estado inicial: caso precargado (5 paneles); la UI lo confirma por
    // evento al calcular. Si el evento no llega, el HTML estático queda.
    var inicial = paneles();
    if (inicial.length > 0) {
      total = inicial.length;
      mostrar = inicial.length;
      seleccionado = 1;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
