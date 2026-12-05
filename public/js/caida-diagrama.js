/* Diagrama isométrico interactivo de la calculadora de caída de tensión.
   Plan orden+3D (5 dic 2026), decisiones 2–4, D3/D7, 11/15.
   - Hover realza la parte (CSS); activarla (clic o Enter/Espacio) acerca
     ~1,4× centrado en ella, muestra su campo en contexto con el valor
     actual y mueve el foco a ese campo (T89/T91). Escape o «Cerrar
     acercamiento» devuelve el foco a la parte.
   - Ficha permanente en flujo con los datos de la parte seleccionada.
   - Estado por el LÍMITE DEL TRAMO ELEGIDO (decisión 4): con 5,0 % y
     límite 3 %, «Caída 5,0 %: supera el límite configurado de 3 %» en la
     carga; el tablero NUNCA se marca como defectuoso. Sin datos válidos:
     «Resultado pendiente: revisa los datos indicados», sin estado eléctrico.
   - Modos «Vista dibujo» / «Vista números» (D7/decisión 8): en números el
     SVG se oculta y queda fuera del teclado; cambiar de modo cierra el zoom.
   - Zoom global con campo numérico en contexto + botones −/+ (D7).
   Lee el estado desde los campos del formulario y calcula con el motor v9
   (sin tocarlo); no depende de la UI. Sin motor, usa el ejemplo precargado.
   Sin dependencias. */
(function () {
  'use strict';

  var EJEMPLO = {
    U: 220, sistema: 'monofasico', tramo: 'ramal', modo: 'corriente',
    I: 10, P: 2200, L: 80, S: 2.5, material: 'cobre', tempC: 20,
    cosPhi: 0.85, limiteTramo: 3, dU: 11.0, dU_pct: 5.0, Ufinal: 209.0,
    rho: 0.0172, valido: true, cumple: false
  };
  var ORIGEN_PARTE = {
    tablero: '18% 51%', cable: '51% 51%', bomba: '83% 56%'
  };

  function fmt(n, dec) {
    if (typeof n !== 'number' || !isFinite(n)) return '—';
    return n.toLocaleString('es-CL', {
      minimumFractionDigits: dec, maximumFractionDigits: dec
    });
  }
  function fmtLimite(n) {
    if (typeof n !== 'number' || !isFinite(n)) return '—';
    return Number.isInteger(n) ? String(n) : fmt(n, 1);
  }
  function num(v) {
    if (v === null || v === undefined) return NaN;
    return Number(String(v).replace(',', '.'));
  }
  function val(id) {
    var el = document.getElementById(id);
    return el ? el.value : '';
  }
  function radioModo() {
    var r = document.querySelector('input[name="modo"]:checked');
    return r ? r.value : 'corriente';
  }

  function estadoActual() {
    var est = Object.assign({}, EJEMPLO);
    est.valido = false;
    try {
      var M = window.CalculadoraCaidaTension;
      if (!M || !M.caidaTension || !M.veredictoTramo) return est;
      var uSel = val('calc-U');
      var U = uSel === 'otro' ? num(val('calc-U-manual')) : num(uSel);
      var sistema = val('calc-sistema') || 'monofasico';
      var tramo = val('calc-tramo') || 'ramal';
      var modo = radioModo();
      var cosPhi = num(val('calc-cosPhi'));
      var I = modo === 'potencia'
        ? M.corrienteDesdePotencia(num(val('calc-P')), U, sistema, cosPhi)
        : num(val('calc-I'));
      var L = num(val('calc-L'));
      var sSel = val('calc-S');
      var S = sSel === 'otro' ? num(val('calc-S-custom')) : num(sSel);
      var material = val('calc-material') || 'cobre';
      var tempC = num(val('calc-tempC'));
      var rhoRaw = String(val('calc-rho') || '').trim();
      var rho = rhoRaw !== '' ? num(rhoRaw) : undefined;
      var limiteTramo = num(val('calc-limite-tramo'));
      var r = M.caidaTension({
        U: U, sistema: sistema, I: I, L: L, S: S, material: material,
        tempC: tempC, cosPhi: cosPhi, rho: rho
      });
      var v = M.veredictoTramo(r.pct, tramo, limiteTramo);
      est.U = U; est.sistema = sistema; est.tramo = tramo; est.modo = modo;
      est.I = I; est.P = num(val('calc-P')); est.L = L; est.S = S;
      est.material = material; est.tempC = tempC; est.cosPhi = cosPhi;
      est.limiteTramo = limiteTramo; est.dU = r.dU; est.dU_pct = r.pct;
      est.Ufinal = r.uFinal;
      est.rho = rho !== undefined ? rho : M.rhoTemperatura(material, tempC);
      est.valido = true;
      est.cumple = v ? !!v.cumple : null;
    } catch (err) {
      est.valido = false;
    }
    return est;
  }

  function textosFicha(parte, est) {
    var sistema = est.sistema === 'trifasico' ? 'trifásico' : 'monofásico';
    if (parte === 'tablero') {
      return {
        titulo: 'Tablero — alimentación',
        cuerpo: 'Tensión de alimentación: ' + fmt(est.U, 0) + ' V. Sistema: ' +
          sistema + '. Edita la tensión en «Datos para calcular».'
      };
    }
    if (parte === 'cable') {
      return {
        titulo: 'Cable — ' + est.material + ' ' + fmt(est.S, 1) + ' mm²',
        cuerpo: 'Longitud: ' + fmt(est.L, 0) + ' m (solo ida). Sección: ' +
          fmt(est.S, 1) + ' mm². Temperatura: ' + fmt(est.tempC, 0) +
          ' °C. Caída: ' + fmt(est.dU, 1) + ' V (' + fmt(est.dU_pct, 1) +
          ' %). Resistividad efectiva: ' + fmt(est.rho, 4) +
          ' Ω·mm²/m. Edita la longitud o la sección en «Datos para calcular».'
      };
    }
    return {
      titulo: 'Bomba — carga',
      cuerpo: 'Corriente: ' + fmt(est.I, 1) + ' A. Tensión que llega: ' +
        fmt(est.Ufinal, 1) + ' V. Caída: ' + fmt(est.dU, 1) + ' V (' +
        fmt(est.dU_pct, 1) + ' %). Edita la corriente o la potencia en «Datos para calcular».'
    };
  }

  function textoEstado(est) {
    if (!est.valido) return 'Resultado pendiente: revisa los datos indicados';
    if (est.cumple === false) {
      return 'Caída ' + fmt(est.dU_pct, 1) + ' %: supera el límite configurado de ' +
        fmtLimite(est.limiteTramo) + ' %';
    }
    return 'Caída ' + fmt(est.dU_pct, 1) + ' %: dentro del límite configurado de ' +
      fmtLimite(est.limiteTramo) + ' %';
  }

  function init() {
    var root = document.getElementById('diagrama-caida');
    if (!root) return;
    var svg = document.getElementById('diagrama-svg');
    var visor = document.getElementById('diagrama-visor');
    var numerosPanel = document.getElementById('diagrama-numeros');
    var estadoEl = document.getElementById('diagrama-estado');
    var fichaTitulo = document.getElementById('diagrama-ficha-titulo');
    var fichaCuerpo = document.getElementById('diagrama-ficha-cuerpo');
    var edicionEl = document.getElementById('diagrama-edicion');
    var btnCerrarZoom = document.getElementById('diagrama-cerrar-zoom');
    var partes = Array.prototype.slice.call(
      root.querySelectorAll('.diagrama-parte'));
    var grupoBomba = null;
    partes.forEach(function (g) {
      if (g.getAttribute('data-parte') === 'bomba') grupoBomba = g;
    });

    var seleccionada = null;
    var zoomParte = false; // zoom ~1,4× centrado en la parte activada
    var modoNumeros = false;

    /* --- Refresco de números, estado y ficha --- */
    function refrescarNumeros(est) {
      var porGrupo = {};
      partes.forEach(function (g) {
        porGrupo[g.getAttribute('data-parte')] =
          Array.prototype.slice.call(g.querySelectorAll('.etiqueta-numero'));
      });
      if (porGrupo.tablero && porGrupo.tablero[0])
        porGrupo.tablero[0].textContent = 'U = ' + fmt(est.U, 0) + ' V';
      if (porGrupo.cable && porGrupo.cable[0])
        porGrupo.cable[0].textContent =
          'L = ' + fmt(est.L, 0) + ' m · S = ' + fmt(est.S, 1) + ' mm²';
      if (porGrupo.cable && porGrupo.cable[1])
        porGrupo.cable[1].textContent =
          'ΔU = ' + fmt(est.dU, 1) + ' V · ρ = ' + fmt(est.rho, 4);
      if (porGrupo.bomba && porGrupo.bomba[0])
        porGrupo.bomba[0].textContent = 'U final = ' + fmt(est.Ufinal, 1) + ' V';
      var superior = svg.querySelector(':scope > text.etiqueta-numero');
      if (superior) superior.textContent = 'U = ' + fmt(est.U, 0) + ' V';
      var set = function (id, txt) {
        var el = document.getElementById(id);
        if (el) el.textContent = txt;
      };
      set('num-U', fmt(est.U, 0) + ' V');
      set('num-sistema', est.sistema === 'trifasico' ? 'Trifásico' : 'Monofásico');
      set('num-L', fmt(est.L, 0) + ' m');
      set('num-S', fmt(est.S, 1) + ' mm²');
      set('num-material', (est.material === 'aluminio' ? 'Aluminio' : 'Cobre') + ', ' + fmt(est.tempC, 0) + ' °C');
      set('num-I', fmt(est.I, 1) + ' A');
      set('num-dU', fmt(est.dU, 1) + ' V (' + fmt(est.dU_pct, 1) + ' %)');
      set('num-Ufinal', fmt(est.Ufinal, 1) + ' V');
      set('num-veredicto', !est.valido
        ? 'Resultado pendiente: revisa los datos indicados'
        : (est.cumple ? 'Cumple el ' + fmtLimite(est.limiteTramo) + ' % en el tramo'
          : 'No cumple el ' + fmtLimite(est.limiteTramo) + ' % en el tramo'));
    }

    function refrescarEstado(est) {
      if (estadoEl) estadoEl.textContent = textoEstado(est);
      var conError = est.valido && est.cumple === false;
      if (grupoBomba) grupoBomba.classList.toggle('diagrama-error', conError);
      svg.classList.toggle('diagrama-con-error', conError);
    }

    function refrescar() {
      var est = estadoActual();
      refrescarNumeros(est);
      refrescarEstado(est);
      if (seleccionada) {
        var t = textosFicha(seleccionada, est);
        fichaTitulo.textContent = t.titulo;
        fichaCuerpo.textContent = t.cuerpo;
        sincronizarEdicion(est);
      }
      return est;
    }

    /* --- Campo en contexto para la parte seleccionada --- */
    function valorCampo(parte, est) {
      if (parte === 'tablero') {
        return { etiqueta: 'Tensión de alimentación (V)', valor: est.U, paso: '1' };
      }
      if (parte === 'cable') {
        return { etiqueta: 'Distancia de ida (m)', valor: est.L, paso: '1' };
      }
      if (est.modo === 'potencia') {
        return { etiqueta: 'Potencia de la carga (W)', valor: est.P, paso: '1' };
      }
      return { etiqueta: 'Corriente de la carga (A)', valor: est.I, paso: '0.1' };
    }

    function aplicarEdicion(parte, valor) {
      var v = num(valor);
      if (!isFinite(v)) return;
      var setVal = function (id, valStr) {
        var el = document.getElementById(id);
        if (el) el.value = valStr;
      };
      var disparar = function (el, tipo) {
        if (!el) return;
        el.dispatchEvent(new Event(tipo, { bubbles: true }));
      };
      if (parte === 'tablero') {
        // Opciones REALES del selector (filtradas por país y sistema,
        // decisión 20): un valor no ofrecido va a manual, no se pierde.
        var sel = document.getElementById('calc-U');
        var selSim = document.getElementById('sim-U');
        var opciones = sel ? Array.prototype.map.call(sel.options, function (o) { return o.value; }) : [];
        if (opciones.indexOf(String(v)) !== -1) {
          setVal('calc-U', String(v)); setVal('sim-U', String(v));
          setVal('calc-U-manual', ''); setVal('sim-U-manual', '');
          disparar(sel, 'change'); disparar(selSim, 'change');
        } else {
          setVal('calc-U', 'otro'); setVal('sim-U', 'otro');
          setVal('calc-U-manual', String(v)); setVal('sim-U-manual', String(v));
          disparar(sel, 'change'); disparar(selSim, 'change');
          disparar(document.getElementById('calc-U-manual'), 'input');
        }
      } else if (parte === 'cable') {
        setVal('calc-L', String(v)); setVal('calc-L-slider', String(v)); setVal('sim-L', String(v));
        disparar(document.getElementById('calc-L'), 'input');
      } else { // bomba: corriente o potencia según el modo activo
        if (radioModo() === 'potencia') {
          setVal('calc-P', String(v)); setVal('sim-P', String(v));
          disparar(document.getElementById('calc-P'), 'input');
        } else {
          setVal('calc-I', String(v)); setVal('calc-I-slider', String(v)); setVal('sim-I', String(v));
          disparar(document.getElementById('calc-I'), 'input');
        }
      }
    }

    function construirEdicion(parte, est) {
      edicionEl.innerHTML = '';
      var cfg = valorCampo(parte, est);
      var label = document.createElement('label');
      label.setAttribute('for', 'diagrama-edicion-campo');
      label.textContent = cfg.etiqueta;
      var input = document.createElement('input');
      input.id = 'diagrama-edicion-campo';
      input.type = 'number';
      input.step = cfg.paso;
      input.min = '0';
      input.inputMode = 'decimal';
      // input type=number: el valor va con punto (la coma lo vaciaría).
      input.value = isFinite(cfg.valor) ? String(cfg.valor) : '';
      input.setAttribute('aria-describedby', 'diagrama-edicion-ayuda');
      var ayuda = document.createElement('p');
      ayuda.className = 'campo-ayuda';
      ayuda.id = 'diagrama-edicion-ayuda';
      var textoAyudaBase = 'Edita el valor; la calculadora se actualiza al instante.';
      // La ayuda del tablero indica en vivo si el valor es manual (no está
      // en la oferta vigente del selector, filtrada por país y sistema,
      // decisión 20). Se actualiza al escribir, no solo al re-seleccionar
      // la parte (observación del revisor delta, 5 dic 2026).
      var actualizarAyudaTablero = function () {
        if (parte !== 'tablero') { ayuda.textContent = textoAyudaBase; return; }
        var selU = document.getElementById('calc-U');
        var opciones = selU ? Array.prototype.map.call(selU.options, function (o) { return o.value; }) : [];
        ayuda.textContent = textoAyudaBase + (opciones.indexOf(input.value) === -1 ? ' Valor manual, sin verificar contra estándar.' : '');
      };
      actualizarAyudaTablero();
      input.addEventListener('input', function () {
        aplicarEdicion(parte, input.value);
        actualizarAyudaTablero();
      });
      edicionEl.appendChild(label);
      edicionEl.appendChild(input);
      edicionEl.appendChild(ayuda);
      return input;
    }

    function sincronizarEdicion(est) {
      var input = document.getElementById('diagrama-edicion-campo');
      if (!input || !seleccionada) return;
      if (document.activeElement === input) return; // no pisar mientras se escribe
      var cfg = valorCampo(seleccionada, est);
      var nuevo = isFinite(cfg.valor) ? String(cfg.valor) : '';
      if (input.value !== nuevo) input.value = nuevo;
      var label = edicionEl.querySelector('label');
      if (label && label.textContent !== cfg.etiqueta) label.textContent = cfg.etiqueta;
    }

    /* --- Zoom --- */
    var campoZoom = document.getElementById('diagrama-zoom-campo');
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
      if (devolverFoco && seleccionada) {
        var g = root.querySelector('.diagrama-parte[data-parte="' + seleccionada + '"]');
        if (g) g.focus();
      }
    }

    /* --- Selección de parte --- */
    function seleccionar(parte, enfocarCampo) {
      seleccionada = parte;
      partes.forEach(function (g) {
        var activa = g.getAttribute('data-parte') === parte;
        g.classList.toggle('seleccionada', activa);
        g.setAttribute('aria-pressed', activa ? 'true' : 'false');
      });
      var est = refrescar();
      var input = construirEdicion(parte, est);
      // Zoom ~1,4× centrado en la parte activada (decisión 3).
      zoomParte = true;
      aplicarZoom(1.4, ORIGEN_PARTE[parte] || 'center center');
      if (btnCerrarZoom) btnCerrarZoom.hidden = false;
      if (enfocarCampo !== false && input) input.focus();
    }
    partes.forEach(function (g) {
      g.addEventListener('click', function () {
        seleccionar(g.getAttribute('data-parte'), true);
      });
      g.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' || ev.key === ' ') {
          ev.preventDefault();
          seleccionar(g.getAttribute('data-parte'), true);
        }
      });
    });

    if (btnCerrarZoom) {
      btnCerrarZoom.addEventListener('click', function () {
        cerrarZoom(true);
      });
    }
    root.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && zoomParte) {
        ev.preventDefault();
        cerrarZoom(true);
      }
    });

    /* --- Modos vista dibujo / números --- */
    var btnDibujo = document.getElementById('diagrama-vista-dibujo');
    var btnNumeros = document.getElementById('diagrama-vista-numeros');
    function setModo(numeros) {
      modoNumeros = numeros;
      root.classList.toggle('modo-numeros', numeros);
      btnDibujo.setAttribute('aria-pressed', numeros ? 'false' : 'true');
      btnNumeros.setAttribute('aria-pressed', numeros ? 'true' : 'false');
      // En Vista números el SVG se oculta y queda fuera del teclado (T90).
      svg.hidden = numeros;
      svg.setAttribute('aria-hidden', numeros ? 'true' : 'false');
      if (numerosPanel) numerosPanel.hidden = !numeros;
      if (numeros) {
        cerrarZoom(false);
        refrescar();
      }
    }
    btnDibujo.addEventListener('click', function () { setModo(false); });
    btnNumeros.addEventListener('click', function () { setModo(true); });

    /* --- Zoom global: campo numérico en contexto + botones −/+ (D7) --- */
    var btnMenos = document.getElementById('diagrama-zoom-menos');
    var btnMas = document.getElementById('diagrama-zoom-mas');
    var btnReset = document.getElementById('diagrama-zoom-reset');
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

    /* --- Refrescar cuando cambia el estado --- */
    var form = document.getElementById('calc-form');
    if (form) {
      form.addEventListener('input', function () { refrescar(); });
      form.addEventListener('change', function () { refrescar(); });
    }
    refrescar();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
