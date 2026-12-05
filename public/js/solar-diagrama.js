/* Casa solar isométrica (plan orden+3D, 5 dic 2026; decisiones 6–8, D3/D7).
   - Retícula de paneles (máx. 5 columnas por fila; límite visual 50 +
     «Se muestran 50 de N paneles»); techo insuficiente: dibuja como máximo
     los que caben por área + «Faltan N paneles por ubicar», conservando
     «Paneles necesarios: N».
   - Seleccionar un panel NO abre la ficha ni roba el foco; despacha
     'solar:panel-seleccionado' y la UI actualiza el resumen visible a
     «Ficha del panel seleccionado: panel 3 de 5». Roving tabindex (una
     parada de Tab + flechas).
   - Clic en la matriz acerca ~1,4× centrado en el panel; «Cerrar
     acercamiento» o Escape vuelve a la vista completa (T99).
   - Modos «Vista dibujo» / «Vista números»: en números el SVG se oculta y
     queda fuera del teclado; cambiar de modo cierra el zoom.
   - Casilla «Mostrar batería en el esquema»: símbolo decorativo.
   Recibe el resultado por 'solar:actualizado' (o null con error). Sin JS,
   los 5 paneles del caso precargado quedan en el HTML estático. */
(function () {
  'use strict';

  var SVGNS = 'http://www.w3.org/2000/svg';
  var MAX_MOSTRAR = 50;
  var MAX_COLUMNAS = 5;

  // Plano del techo (paralelogramo): A(130,230) B(350,120) C(570,230)
  // D(350,340). point(u,v) = A + u*(B-A) + v*(D-A).
  function punto(u, v) {
    return [130 + 220 * u + 220 * v, 230 - 110 * u + 110 * v];
  }
  function poligonoPanel(indice, mostrar) {
    var cols = Math.min(MAX_COLUMNAS, mostrar);
    var rows = Math.ceil(mostrar / cols);
    var d = Math.min(0.90 / cols, 0.80 / rows);
    var u0 = 0.05 + (0.90 - cols * d) / 2;
    var v0 = 0.10 + (0.80 - rows * d) / 2;
    var c = indice % cols;
    var r = Math.floor(indice / cols);
    var cu = u0 + c * d;
    var cv = v0 + r * d;
    var iu = 0.08, iv = 0.08;
    var esquinas = [
      [cu + iu * d, cv + iv * d],
      [cu + (1 - iu) * d, cv + iv * d],
      [cu + (1 - iu) * d, cv + (1 - iv) * d],
      [cu + iu * d, cv + (1 - iv) * d]
    ];
    var pts = esquinas.map(function (p) {
      var xy = punto(p[0], p[1]);
      return xy[0].toFixed(1) + ',' + xy[1].toFixed(1);
    });
    return pts.join(' ');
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
    var numerosPanel = document.getElementById('casa-numeros');
    var contadorEl = document.getElementById('casa-contador');
    var necesariosEl = document.getElementById('casa-necesarios');
    var limiteEl = document.getElementById('casa-limite');
    var faltanEl = document.getElementById('casa-faltan');
    var btnCerrarZoom = document.getElementById('casa-cerrar-zoom');
    var btnBateria = document.getElementById('casa-bateria-check');
    var bateria = document.getElementById('casa-bateria');

    var ultimoResultado = null;
    var mostrar = 5;
    var total = 5;
    var seleccionado = 1;
    var zoomParte = false;
    var campoZoom = document.getElementById('casa-zoom-campo');

    function paneles() {
      return Array.prototype.slice.call(grupo.querySelectorAll('.casa-panel'));
    }

    function renderizar(d) {
      ultimoResultado = d;
      if (!d) {
        grupo.innerHTML = '';
        mostrar = 0; total = 0; seleccionado = 1;
        if (contadorEl) contadorEl.textContent = 'Paneles para explorar: resultado pendiente: revisa los datos indicados';
        if (necesariosEl) necesariosEl.textContent = 'Paneles necesarios: —';
        if (limiteEl) limiteEl.hidden = true;
        if (faltanEl) faltanEl.hidden = true;
        actualizarNumeros(null);
        return;
      }
      total = d.paneles;
      var caben = (d.techoDisponible !== null && d.techoDisponible !== undefined && d.techoNecesario > d.techoDisponible)
        ? d.panelesQueCaben : null;
      mostrar = Math.min(total, MAX_MOSTRAR);
      if (caben !== null) mostrar = Math.min(caben, MAX_MOSTRAR);
      // Al cambiar una entrada válida, la selección vuelve al resultado
      // (panel 1) y se comunica el reinicio por el resumen de la ficha.
      seleccionado = 1;
      grupo.innerHTML = '';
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
      }
      if (contadorEl) contadorEl.textContent = 'Paneles para explorar: ' + mostrar;
      if (necesariosEl) necesariosEl.textContent = 'Paneles necesarios: ' + total;
      if (limiteEl) {
        limiteEl.hidden = total <= MAX_MOSTRAR;
        limiteEl.textContent = 'Se muestran ' + MAX_MOSTRAR + ' de ' + total + ' paneles';
      }
      if (faltanEl) {
        var faltan = caben !== null ? total - caben : 0;
        faltanEl.hidden = faltan <= 0;
        faltanEl.textContent = 'Faltan ' + faltan + ' paneles por ubicar';
      }
      var titulo = svg.querySelector('title');
      if (titulo) titulo.textContent = 'Casa con ' + total + ' paneles solares en el techo';
      svg.setAttribute('aria-label', 'Casa con paneles solares en el techo: ' + total + ' paneles');
      actualizarNumeros(d);
      despacharSeleccion();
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

    function despacharSeleccion() {
      document.dispatchEvent(new CustomEvent('solar:panel-seleccionado', {
        detail: { panel: seleccionado, total: total }
      }));
    }

    /* --- Zoom --- */
    function aplicarZoom(z, origen) {
      z = Math.min(3, Math.max(0.5, Math.round(z * 10) / 10));
      if (campoZoom) campoZoom.value = z.toFixed(1);
      svg.style.transform = 'scale(' + z + ')';
      svg.style.transformOrigin = origen || 'center center';
    }
    function zoomActual() {
      var z = campoZoom ? parseFloat(campoZoom.value) : 1;
      return isFinite(z) ? z : 1;
    }
    function cerrarZoom(devolverFoco) {
      zoomParte = false;
      aplicarZoom(1, 'center center');
      if (btnCerrarZoom) btnCerrarZoom.hidden = true;
      if (devolverFoco) {
        var p = grupo.querySelector('.casa-panel[data-panel="' + seleccionado + '"]');
        if (p) p.focus();
      }
    }
    function origenPanel(p) {
      var pts = (p.getAttribute('points') || '').split(' ').map(function (s) {
        var xy = s.split(',');
        return [parseFloat(xy[0]), parseFloat(xy[1])];
      });
      if (pts.length === 0) return 'center center';
      var cx = 0, cy = 0;
      pts.forEach(function (q) { cx += q[0]; cy += q[1]; });
      cx /= pts.length; cy /= pts.length;
      return (cx / 640 * 100).toFixed(1) + '% ' + (cy / 460 * 100).toFixed(1) + '%';
    }

    /* --- Selección (sin abrir la ficha ni robar el foco) --- */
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
      despacharSeleccion();
      if (opts.zoom) {
        var p = grupo.querySelector('.casa-panel[data-panel="' + n + '"]');
        zoomParte = true;
        aplicarZoom(1.4, p ? origenPanel(p) : 'center center');
        if (btnCerrarZoom) btnCerrarZoom.hidden = false;
      }
      if (opts.enfocar) {
        var q = grupo.querySelector('.casa-panel[data-panel="' + n + '"]');
        if (q) q.focus();
      }
    }

    grupo.addEventListener('click', function (ev) {
      var p = ev.target.closest ? ev.target.closest('.casa-panel') : null;
      if (!p) return;
      seleccionar(Number(p.getAttribute('data-panel')), { zoom: true });
    });
    grupo.addEventListener('keydown', function (ev) {
      var p = ev.target.closest ? ev.target.closest('.casa-panel') : null;
      if (!p) return;
      var n = Number(p.getAttribute('data-panel'));
      var cols = Math.min(MAX_COLUMNAS, mostrar);
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        seleccionar(n, { zoom: true });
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
      if (ev.key === 'Escape' && zoomParte) {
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
        zoomParte = false;
        if (btnCerrarZoom) btnCerrarZoom.hidden = true;
        aplicarZoom(zoomActual(), 'center center');
      });
    }
    if (btnMenos) btnMenos.addEventListener('click', function () {
      zoomParte = false;
      if (btnCerrarZoom) btnCerrarZoom.hidden = true;
      aplicarZoom(zoomActual() - 0.1, 'center center');
    });
    if (btnMas) btnMas.addEventListener('click', function () {
      zoomParte = false;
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
