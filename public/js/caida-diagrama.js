/* Diagrama isométrico interactivo de la calculadora de caída de tensión.
   Plan orden+3D (5 dic 2026), decisiones 2–4, D3/D7, 11/15; dibujos v2
   (consenso 2–0, 5 dic 2026).
   - Hover realza la parte (CSS: halo #C8752D + badge «Clic para editar»);
     activarla (clic o Enter/Espacio) abre un popover NO modal anclado a
     la parte, con su campo en contexto y el foco en él (focus con
     preventScroll: no desplaza la página ni hace scroll). SIN zoom
     automático al abrir (A2, 2–0); el zoom manual sigue disponible.
     Escape, «Cerrar», clic fuera o Tab cierran el popover y devuelven el
     foco a la parte (solo por teclado/botón; el clic fuera no roba el
     foco). Sin trampa de foco, sin <dialog>. El popover usa la HTML
     Popover API (sondeo §4.1: top layer + light-dismiss + Escape
     nativos, anclado con position-area) con fallback a <div> absoluto
     si el navegador no la soporta.
   - Flujo de corriente animado (sondeo §3 cambio 5, skill
     iart-svg-animation): puntos amarillos recorren el cable; la
     velocidad sigue a la corriente y el color pasa a rojo si la caída
     es excesiva; respeta prefers-reduced-motion.
   - Modo dual (corriente y potencia): el popover de la bomba muestra
     ambos campos + el selector de dato prioritario.
   - Ficha permanente en flujo: solo lectura, sin campo editable.
   - Estado por el LÍMITE DEL TRAMO ELEGIDO (decisión 4): con 5,0 % y
     límite 3 %, la banda dice «✕ No cumple el 3% en el tramo», en la
     carga; el tablero NUNCA se marca como defectuoso. Sin datos
     válidos: «Resultado pendiente: revisa los datos indicados», sin
     estado eléctrico. (Punto 7, auditoría continua 6 dic 2026: la frase
     larga de la línea duplicada —«Caída 5,0 %: supera…»— se eliminó;
     queda una sola frase. Corrección de condiciones del segundo agente,
     6 dic 2026: el badge del SVG «✕ Supera el límite de 3 %» también
     se eliminó — era la segunda frase de veredicto en la misma vista.)
   - Modos «Vista dibujo» / «Vista números» (D7/decisión 8): en números el
     SVG se oculta y queda fuera del teclado; cambiar de modo cierra el
     popover y el zoom.
   - Zoom global con campo numérico en contexto + botones −/+ (D7);
     «Cerrar acercamiento» aparece solo con zoom manual distinto de 1×.
   Lee el estado desde los campos del formulario y calcula con el motor v9
   (sin tocarlo); no depende de la UI. Sin motor, usa el ejemplo precargado.
   Sin dependencias. */
(function () {
  'use strict';

  var EJEMPLO = {
    U: 220, sistema: 'monofasico', tramo: 'ramal', modo: 'corriente',
    prioridad: 'corriente',
    I: 10, P: 2200, L: 80, S: 2.5, material: 'cobre', tempC: 20,
    cosPhi: 0.85, limiteTramo: 3, dU: 11.0, dU_pct: 5.0, Ufinal: 209.0,
    rho: 0.0172, valido: true, cumple: false
  };

  function fmt(n, dec) {
    if (typeof n !== 'number' || !isFinite(n)) return '—';
    return n.toLocaleString('es-CL', {
      minimumFractionDigits: dec, maximumFractionDigits: dec
    });
  }
  // B2 (cacería de bugs 8 dic 2026): la tensión que llega no puede ser
  // negativa. En los textos se usa la explicación del motor; en los
  // rótulos con solo el número se muestra 0 V (el motor da el número
  // crudo, el diagrama no lo inventa: si no hay motor, el ejemplo
  // precargado es positivo y el respaldo no se alcanza).
  function textoUfinal(u) {
    var M = (typeof window !== 'undefined') ? window.CalculadoraCaidaTension : null;
    if (M && M.textoTensionQueLlega) return M.textoTensionQueLlega(u);
    if (typeof u !== 'number' || !isFinite(u) || u <= 0) return '0 V (la caída supera la tensión de alimentación: con estos datos el equipo no arranca)';
    return fmt(u, 1) + ' V';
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
  function radioPrioridad() {
    var r = document.querySelector('input[name="prioridad"]:checked');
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
      var prioridad = radioPrioridad();
      var modoEf = modo === 'ambos' ? prioridad : modo;
      var cosPhi = num(val('calc-cosPhi'));
      var I = modoEf === 'potencia'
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
      est.prioridad = prioridad; est.modoEfectivo = modoEf;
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
          sistema + '. Activa el tablero para editar la tensión junto al dibujo.'
      };
    }
    if (parte === 'cable') {
      return {
        titulo: 'Cable — ' + est.material + ' ' + fmt(est.S, 1) + ' mm²',
        cuerpo: 'Longitud: ' + fmt(est.L, 0) + ' m (solo ida, sin contar el regreso). Grosor del cable (sección): ' +
          fmt(est.S, 1) + ' mm². Temperatura: ' + fmt(est.tempC, 0) +
          ' °C. Caída: ' + fmt(est.dU, 1) + ' V (' + fmt(est.dU_pct, 1) +
          ' %). Resistividad efectiva: ' + fmt(est.rho, 4) +
          ' Ω·mm²/m. Activa el cable para editar la longitud junto al dibujo.'
      };
    }
    var carga = est.modoEfectivo === 'potencia'
      ? 'Potencia: ' + fmt(est.P, 0) + ' W (corriente calculada: ' + fmt(est.I, 1) + ' A)'
      : 'Corriente: ' + fmt(est.I, 1) + ' A';
    return {
      titulo: 'Bomba — carga',
      cuerpo: carga + '. Tensión que llega: ' +
        textoUfinal(est.Ufinal) + '. Caída: ' + fmt(est.dU, 1) + ' V (' +
        fmt(est.dU_pct, 1) + ' %). Activa la bomba para editar la carga junto al dibujo.'
    };
  }

  /* textoEstado ELIMINADO (corrección auditoría continua 6 dic 2026,
     punto 7): alimentaba la línea #diagrama-estado, que duplicaba la
     banda roja del veredicto. El estado vive en la barra de veredicto
     (refrescarEstado) y en la vista números (num-veredicto). El badge
     del SVG (.diagrama-estado-svg) se eliminó en la corrección de
     condiciones del segundo agente, 6 dic 2026, por el mismo motivo. */
  function init() {
    var root = document.getElementById('diagrama-caida');
    if (!root) return;
    var svg = document.getElementById('diagrama-svg');
    var visor = document.getElementById('diagrama-visor');
    var numerosPanel = document.getElementById('diagrama-numeros');
    var fichaTitulo = document.getElementById('diagrama-ficha-titulo');
    var fichaCuerpo = document.getElementById('diagrama-ficha-cuerpo');
    var popover = document.getElementById('diagrama-popover');
    var popoverTitulo = document.getElementById('diagrama-popover-titulo');
    var popoverCuerpo = document.getElementById('diagrama-popover-cuerpo');
    var btnAceptarPopover = document.getElementById('diagrama-popover-aceptar');
    var btnCerrarPopover = document.getElementById('diagrama-popover-cerrar');
    var btnCerrarZoom = document.getElementById('diagrama-cerrar-zoom');
    var partes = Array.prototype.slice.call(
      root.querySelectorAll('.diagrama-parte'));
    var grupoBomba = null;
    partes.forEach(function (g) {
      if (g.getAttribute('data-parte') === 'bomba') grupoBomba = g;
      g.setAttribute('aria-controls', 'diagrama-popover');
      g.setAttribute('aria-expanded', 'false');
    });

    var seleccionada = null;
    var popoverAbierto = false;
    var modoNumeros = false;

    /* --- Refresco de números, estado y ficha --- */
    // Bug 6 dic 2026 (usuario): al cambiar L, S o I el dibujo seguía
    // mostrando los valores estándar. Causa: refrescarNumeros solo
    // actualizaba las .etiqueta-numero, que están ocultas en «Vista
    // dibujo»; las .etiqueta-dibujo visibles eran texto estático del HTML.
    // Ahora ambas vistas se actualizan desde el MISMO estado calculado
    // (una sola fuente de verdad), junto con el <desc> del SVG.
    function refrescarNumeros(est) {
      var porGrupo = {};
      var porGrupoDibujo = {};
      partes.forEach(function (g) {
        var parte = g.getAttribute('data-parte');
        porGrupo[parte] =
          Array.prototype.slice.call(g.querySelectorAll('.etiqueta-numero'));
        porGrupoDibujo[parte] =
          Array.prototype.slice.call(g.querySelectorAll('.etiqueta-dibujo'));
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
        porGrupo.bomba[0].textContent = 'U final = ' + fmt(Math.max(0, est.Ufinal), 1) + ' V';
      var superior = svg.querySelector(':scope > text.etiqueta-numero');
      if (superior) superior.textContent = 'U = ' + fmt(est.U, 0) + ' V';
      // Vista dibujo: las mismas cifras, en el formato corto del dibujo.
      // «Tablero» y «Bomba» no cambian; el cable muestra solo L (consenso
      // GPT+Gemini 6 dic 2026, diseño compacto: el texto largo con S se
      // superponía al tablero; S sigue en vista números, formulario y
      // popover).
      var superiorDibujo = svg.querySelector(':scope > text.etiqueta-dibujo');
      if (superiorDibujo) superiorDibujo.textContent = fmt(est.U, 0) + ' V';
      if (porGrupoDibujo.cable && porGrupoDibujo.cable[0])
        porGrupoDibujo.cable[0].textContent =
          'Cable · ' + fmt(est.L, 0) + ' m';
      if (porGrupoDibujo.cable && porGrupoDibujo.cable[1])
        porGrupoDibujo.cable[1].textContent =
          'ΔU ' + fmt(est.dU, 1) + ' V (' + fmt(est.dU_pct, 1) + ' %)';
      // v3 (6 dic 2026, NOTAS-INTEGRACION): la bomba tiene una segunda
      // línea visible en vista dibujo («U final = … V», y=392); sin esta
      // línea quedaría con el valor inicial para siempre (mismo bug del
      // 6 dic 2026). [0] es «Bomba» (no cambia); [1] es el valor.
      if (porGrupoDibujo.bomba && porGrupoDibujo.bomba[1])
        porGrupoDibujo.bomba[1].textContent =
          'U final = ' + fmt(Math.max(0, est.Ufinal), 1) + ' V';
      // Etiqueta vieja (13 dic 2026): los nombres accesibles (aria-label
      // del SVG y de cada parte) eran texto estático del HTML y quedaban
      // con los valores del ejemplo (80 m, 11,0 V, 209,0 V) aunque el
      // texto visible y el resultado ya mostraran los nuevos. Se
      // actualizan aquí, desde el mismo estado que el resto.
      svg.setAttribute('aria-label', 'Diagrama del circuito: tablero, cable de ' +
        fmt(est.L, 0) + ' metros y bomba');
      partes.forEach(function (g) {
        var parte = g.getAttribute('data-parte');
        if (parte === 'tablero')
          g.setAttribute('aria-label', 'Tablero, U = ' + fmt(est.U, 0) +
            ' V: tensión de alimentación');
        else if (parte === 'cable')
          g.setAttribute('aria-label', 'Cable · ' + fmt(est.L, 0) + ' m, ΔU ' +
            fmt(est.dU, 1) + ' V (' + fmt(est.dU_pct, 1) +
            ' %): longitud, sección y resistividad');
        else if (parte === 'bomba')
          g.setAttribute('aria-label', 'Bomba, U final = ' +
            fmt(Math.max(0, est.Ufinal), 1) + ' V: carga, tensión que llega');
      });
      var desc = svg.querySelector('desc');
      if (desc) desc.textContent = 'El tablero alimenta con ' + fmt(est.U, 0) +
        ' V; el cable de ' + fmt(est.L, 0) + ' metros y ' + fmt(est.S, 1) +
        ' mm² pierde ' + fmt(est.dU, 1) + ' V; a la bomba llegan ' +
        textoUfinal(est.Ufinal) + '. Esquema no a escala.';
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
      set('num-Ufinal', fmt(Math.max(0, est.Ufinal), 1) + ' V');
      set('num-veredicto', !est.valido
        ? 'Resultado pendiente: revisa los datos indicados'
        : (est.cumple ? 'Cumple el ' + fmtLimite(est.limiteTramo) + ' % en el tramo'
          : 'No cumple el ' + fmtLimite(est.limiteTramo) + ' % en el tramo'));
    }

    function refrescarEstado(est) {
      // Barra de veredicto SOBRE el visor (ronda v4-opt, D1 + corrección
      // auditoría continua 6 dic 2026, punto 7): el mismo veredicto que
      // la barra del resultado, visible sin bajar. La línea
      // #diagrama-estado duplicaba esta banda y se quitó.
      var barraVisor = document.getElementById('diagrama-veredicto-barra');
      if (barraVisor) {
        if (!est.valido) {
          barraVisor.className = 'barra-veredicto sin-veredicto';
          barraVisor.textContent = 'Revisa los valores';
        } else if (est.cumple) {
          barraVisor.className = 'barra-veredicto cumple';
          barraVisor.textContent = '✓ Cumple el ' + fmtLimite(est.limiteTramo) + '% en el tramo';
        } else {
          barraVisor.className = 'barra-veredicto no-cumple';
          barraVisor.textContent = '✕ No cumple el ' + fmtLimite(est.limiteTramo) + '% en el tramo';
        }
      }
      var conError = est.valido && est.cumple === false;
      if (grupoBomba) grupoBomba.classList.toggle('diagrama-error', conError);
      // (Corrección de condiciones del segundo agente, 6 dic 2026: el
      // badge del SVG «✕ Supera el límite de 3 %» se eliminó; era la
      // segunda frase de veredicto en la misma vista. La banda sobre el
      // visor es la única frase de veredicto del diagrama.)
      // Flujo de corriente animado (sondeo §3 cambio 5): activo solo con
      // cálculo válido; la duración sigue a la corriente (más corriente,
      // más rápido; entre 0,4 y 2 s) y el color pasa a rojo si la caída
      // es excesiva. El CSS respeta prefers-reduced-motion.
      svg.classList.toggle('flujo-activo', !!est.valido);
      svg.classList.toggle('flujo-excesivo', conError);
      var dur = 2;
      if (est.valido && est.I > 0) dur = Math.max(0.4, Math.min(2, 12 / (est.I + 2)));
      svg.style.setProperty('--flujo-duracion', dur.toFixed(2) + 's');
    }

    function refrescar() {
      var est = estadoActual();
      refrescarNumeros(est);
      refrescarEstado(est);
      if (seleccionada) {
        var t = textosFicha(seleccionada, est);
        fichaTitulo.textContent = t.titulo;
        fichaCuerpo.textContent = t.cuerpo;
        if (popoverAbierto) sincronizarPopover(est);
      } else if (!modoNumeros) {
        // Sin parte seleccionada, el resumen bajo «Selecciona una parte
        // del dibujo» muestra los valores ACTUALES (13 dic 2026): antes
        // era texto genérico y el único resumen con cifras era el
        // nombre accesible viejo, que contradecía al resultado.
        fichaTitulo.textContent = 'Selecciona una parte del dibujo';
        fichaCuerpo.textContent = est.valido
          ? 'Ahora: cable de ' + fmt(est.L, 0) + ' m, caída ' + fmt(est.dU, 1) +
            ' V (' + fmt(est.dU_pct, 1) + ' %); llegan ' +
            textoUfinal(est.Ufinal) + '. Selecciona el tablero, el cable o ' +
            'la bomba para ver sus datos. Al activarla, el campo aparece ' +
            'junto al dibujo, sin desplazar la página.'
          : 'Revisa los valores de la calculadora. Selecciona el tablero, ' +
            'el cable o la bomba para ver sus datos.';
      }
      // Punto 7 (r2): en Vista números no hay dibujo visible; la ficha
      // no puede decir «activa la bomba para editar junto al dibujo».
      // Se pisa aquí (no solo en setModo) porque refrescar() se corre en
      // cada cambio del formulario y reescribiría la ficha.
      if (modoNumeros) {
        fichaTitulo.textContent = 'Datos del circuito';
        fichaCuerpo.textContent = 'Los datos del circuito están en la tabla de arriba. Para editar un valor, usa el formulario de la calculadora.';
      }
      return est;
    }

    /* --- Edición en el popover: escribe en el campo canónico --- */
    function aplicarCampo(campo, valor) {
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
      if (campo === 'U') {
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
      } else if (campo === 'L') {
        setVal('calc-L', String(v)); setVal('calc-L-slider', String(v)); setVal('sim-L', String(v));
        disparar(document.getElementById('calc-L'), 'input');
      } else if (campo === 'P') {
        setVal('calc-P', String(v)); setVal('sim-P', String(v));
        disparar(document.getElementById('calc-P'), 'input');
      } else { // 'I'
        setVal('calc-I', String(v)); setVal('calc-I-slider', String(v)); setVal('sim-I', String(v));
        disparar(document.getElementById('calc-I'), 'input');
      }
    }

    function aplicarPrioridad(valor) {
      var radios = document.querySelectorAll('input[name="prioridad"], input[name="prioridad-sim"]');
      Array.prototype.forEach.call(radios, function (r) {
        r.checked = r.value === valor;
        r.dispatchEvent(new Event('change', { bubbles: true }));
      });
    }

    function camposPopover(parte, est) {
      if (parte === 'tablero') {
        return [{ campo: 'U', etiqueta: 'Tensión de alimentación (V)', valor: est.U, paso: '1' }];
      }
      if (parte === 'cable') {
        return [{ campo: 'L', etiqueta: 'Distancia de ida (m)', valor: est.L, paso: '1' }];
      }
      if (est.modo === 'ambos') {
        return [
          { campo: 'I', etiqueta: 'Corriente de la carga (A)', valor: est.I, paso: '0.1' },
          { campo: 'P', etiqueta: 'Potencia de la carga (W)', valor: est.P, paso: '1' },
        ];
      }
      if (est.modoEfectivo === 'potencia') {
        return [{ campo: 'P', etiqueta: 'Potencia de la carga (W)', valor: est.P, paso: '1' }];
      }
      return [{ campo: 'I', etiqueta: 'Corriente de la carga (A)', valor: est.I, paso: '0.1' }];
    }

    function construirPopover(parte, est) {
      popoverCuerpo.innerHTML = '';
      var campos = camposPopover(parte, est);
      campos.forEach(function (cfg, i) {
        var label = document.createElement('label');
        label.setAttribute('for', 'diagrama-popover-campo-' + cfg.campo);
        label.textContent = cfg.etiqueta;
        var input = document.createElement('input');
        input.id = 'diagrama-popover-campo-' + cfg.campo;
        input.type = 'number';
        input.step = cfg.paso;
        input.min = '0';
        input.inputMode = 'decimal';
        input.setAttribute('data-campo', cfg.campo);
        // input type=number: el valor va con punto (la coma lo vaciaría).
        input.value = isFinite(cfg.valor) ? String(cfg.valor) : '';
        input.setAttribute('aria-describedby', 'diagrama-popover-ayuda');
        input.addEventListener('input', function () {
          aplicarCampo(cfg.campo, input.value);
          actualizarAyudaTablero(parte);
        });
        popoverCuerpo.appendChild(label);
        popoverCuerpo.appendChild(input);
        if (i === 0) input.setAttribute('data-primer-campo', 'true');
      });
      if (parte === 'bomba' && est.modo === 'ambos') {
        var grupo = document.createElement('div');
        grupo.className = 'diagrama-popover-prioridad';
        var leyenda = document.createElement('p');
        leyenda.className = 'campo-ayuda';
        leyenda.textContent = '¿Qué dato quieres usar para calcular?';
        grupo.appendChild(leyenda);
        ['corriente', 'potencia'].forEach(function (valor) {
          var lab = document.createElement('label');
          var radio = document.createElement('input');
          radio.type = 'radio';
          radio.name = 'diagrama-prioridad';
          radio.value = valor;
          radio.checked = est.prioridad === valor;
          radio.addEventListener('change', function () { aplicarPrioridad(valor); });
          lab.appendChild(radio);
          lab.appendChild(document.createTextNode(valor === 'corriente' ? ' Corriente' : ' Potencia'));
          grupo.appendChild(lab);
        });
        popoverCuerpo.appendChild(grupo);
      }
      var ayuda = document.createElement('p');
      ayuda.className = 'campo-ayuda';
      ayuda.id = 'diagrama-popover-ayuda';
      // Punto 8 (r2): «Cerrar» no revierte — los cambios se aplican al
      // instante — y nada lo decía. La ayuda lo aclara ahora.
      ayuda.textContent = 'Edita el valor; el resultado se actualiza al instante. Cerrar mantiene los cambios. Pulsa Enter o «Aceptar» para cerrar el editor.';
      popoverCuerpo.appendChild(ayuda);
      actualizarAyudaTablero(parte);
    }

    // La ayuda del tablero indica en vivo si el valor es manual (no está
    // en la oferta vigente del selector, filtrada por país y sistema,
    // decisión 20). Se actualiza al escribir, no solo al re-seleccionar
    // la parte (observación del revisor delta, 5 dic 2026).
    function actualizarAyudaTablero(parte) {
      var ayuda = document.getElementById('diagrama-popover-ayuda');
      if (!ayuda) return;
      var base = 'Edita el valor; el resultado se actualiza al instante. Cerrar mantiene los cambios. Pulsa Enter o «Aceptar» para cerrar el editor.';
      if (parte !== 'tablero') { ayuda.textContent = base; return; }
      var input = document.getElementById('diagrama-popover-campo-U');
      var selU = document.getElementById('calc-U');
      var opciones = selU ? Array.prototype.map.call(selU.options, function (o) { return o.value; }) : [];
      ayuda.textContent = base + (input && opciones.indexOf(input.value) === -1 ? ' Valor manual, sin verificar contra estándar.' : '');
    }

    function sincronizarPopover(est) {
      if (!popoverAbierto || !seleccionada) return;
      var campos = camposPopover(seleccionada, est);
      campos.forEach(function (cfg) {
        var input = document.getElementById('diagrama-popover-campo-' + cfg.campo);
        if (!input || document.activeElement === input) return; // no pisar mientras se escribe
        var nuevo = isFinite(cfg.valor) ? String(cfg.valor) : '';
        if (input.value !== nuevo) input.value = nuevo;
      });
      if (seleccionada === 'bomba' && est.modo === 'ambos') {
        var radios = popoverCuerpo.querySelectorAll('input[name="diagrama-prioridad"]');
        Array.prototype.forEach.call(radios, function (r) {
          r.checked = r.value === est.prioridad;
        });
      }
    }

    /* --- Popover anclado a la parte (HTML Popover API, sondeo §4.1;
           NO modal, sin zoom automático) --- */
    // La API de popover (top layer + light-dismiss + Escape nativos) con
    // posicionamiento por JS en coordenadas de viewport está en Chrome 114+,
    // Firefox 125+ y Safari 17+. Sin ella, fallback al <div> absoluto
    // posicionado a mano (mismo comportamiento, recortado por el visor).
    // NOTA 5 dic 22:55: el anclaje CSS (position-anchor sobre el <g> SVG)
    // NO funciona: el <g> no tiene caja CSS y el popover caía en la
    // esquina superior izquierda. Por eso el posicionamiento es por JS
    // (getBoundingClientRect), tanto en la vía API como en el fallback.
    var usaPopoverAPI = false;
    try {
      usaPopoverAPI = typeof popover.showPopover === 'function';
    } catch (e) { usaPopoverAPI = false; }
    if (usaPopoverAPI) {
      popover.classList.add('popover-api');
      popover.removeAttribute('hidden');
    }
    var focoAlCerrar = false;
    // Pista de scroll (punto 3, r2, mismo mecanismo que en solar): si el
    // contenido del popover no cabe en su caja, el indicador «↓ Hay más
    // abajo» aparece en la barra de acciones y se esconde al llegar al
    // final. El popover de caída es corto (1–2 campos) y casi nunca lo
    // muestra; queda por simetría y por si un campo crece.
    var hintScroll = document.getElementById('diagrama-popover-scroll-hint');
    function actualizarHintScroll() {
      if (!hintScroll || !popover) return;
      var hayMas = popover.scrollHeight > popover.clientHeight + 4;
      var alFinal = popover.scrollTop + popover.clientHeight >= popover.scrollHeight - 4;
      hintScroll.hidden = !(popoverAbierto && hayMas && !alFinal);
    }
    if (popover) popover.addEventListener('scroll', actualizarHintScroll);
    function sincronizarEstadoCerrado() {
      popoverAbierto = false;
      // Punto 4 (r2): al cerrar, el dibujo vuelve a su ancho completo.
      root.classList.remove('con-editor');
      partes.forEach(function (p) { p.setAttribute('aria-expanded', 'false'); });
      window.removeEventListener('resize', reponerPopoverAPI);
      window.removeEventListener('scroll', reponerPopoverAPI, true);
      visor.removeEventListener('scroll', reponerPopoverAPI);
      if (focoAlCerrar && seleccionada) {
        var g = root.querySelector('.diagrama-parte[data-parte="' + seleccionada + '"]');
        if (g) g.focus({ preventScroll: true });
      }
      focoAlCerrar = false;
    }
    if (usaPopoverAPI) {
      // La API de popover NO dispara 'close' (ese evento es de <dialog>):
      // el cierre (Aceptar, Esc, light-dismiss) se detecta con 'toggle'
      // (newState 'closed'). Con 'close' el estado nunca se limpiaba ni
      // el foco volvía a la parte (bug latente, mismo patrón corregido en
      // solar-diagrama.js en la ronda v4; verificado en Chromium:
      // hidePopover solo dispara beforetoggle/toggle).
      popover.addEventListener('toggle', function (ev) {
        if (ev.newState === 'closed') sincronizarEstadoCerrado();
      });
    }
    function posicionarPopover(parteEl) {
      var rect = parteEl.getBoundingClientRect();
      var vrect = visor.getBoundingClientRect();
      // Bug 5 dic 2026: el popover debe quedar ENTERO dentro del visor (y
      // del viewport en la vía API), con su botón Aceptar visible. Si no
      // cabe arriba ni abajo, se fija al borde con margen de 8 px; si es
      // más alto que el espacio, se limita su altura con scroll interno.
      // Se limpia el tope antes de medir, para no arrastrar un tope viejo.
      popover.style.maxHeight = '';
      popover.style.overflowY = '';
      var ph = Math.min(popover.offsetHeight, vrect.height - 16);
      if (ph < popover.offsetHeight) {
        popover.style.maxHeight = ph + 'px';
        popover.style.overflowY = 'auto';
      }
      var pw = popover.offsetWidth;
      // Punto 4 (auditoría continua 6 dic 2026): a un lado, nunca encima
      // de la parte editada ni de «U final». El tablero va a la derecha;
      // el cable y la bomba, a la izquierda: la bomba y su «U final»
      // quedan a la derecha, despejadas. Antes se centraba sobre la
      // parte y tapaba la voluta, el rótulo «Bomba» y «U final».
      // Punto 4 (r2): con panel lateral (≥640 px, el SVG se angosta y
      // deja 21 rem libres a la derecha del visor), el popover va SIEMPRE
      // a la derecha, en el espacio propio; antes el del cable/bomba iba
      // a la izquierda y tapaba el tablero (medido: 100 %). Bajo 640 px
      // (móvil) es hoja inferior. CORRECCIÓN 7 dic 2026: el umbral bajó
      // de 1024 a 640 px (revisión GPT); en tableta el cable quedaba
      // cubierto al 60 % y el tablero al 100 %.
      var parte = parteEl.getAttribute('data-parte');
      var x = (window.innerWidth >= 640 || parte === 'tablero') ? vrect.width - pw - 8 : 8;
      x = Math.max(8, Math.min(x, vrect.width - pw - 8));
      var y = rect.top - vrect.top + rect.height / 2 - ph / 2;
      y = Math.max(8, Math.min(y, vrect.height - ph - 8));
      popover.style.left = x + 'px';
      popover.style.top = y + 'px';
    }
    // Vía API el popover es position: fixed (top layer): las coordenadas
    // son de viewport, no del visor. Se repone al redimensionar o al
    // desplazar el visor, para que siga pegado a la parte.
    // Ronda v4-opt, D2: en móvil (<640 px) es HOJA INFERIOR no modal
    // (max. 60 % de la altura, con scroll interno); en escritorio va A UN
    // LADO del visor (no centrado tapando el dibujo), más chico (16 rem
    // por CSS) y con flecha de anclaje hacia la parte (clase
    // ancla-izquierda/derecha + --flecha-top).
    function esMovil() { return window.innerWidth < 640; }
    function posicionarPopoverAPI(parteEl) {
      var rect = parteEl.getBoundingClientRect();
      if (esMovil()) {
        // Hoja inferior: el CSS manda (left/top inline se limpian para
        // no pelear con él); el visor queda visible arriba, con la parte
        // resaltada (abrirPopover desplaza el visor al inicio).
        popover.classList.add('hoja-inferior');
        popover.classList.remove('ancla-izquierda', 'ancla-derecha');
        popover.style.left = '';
        popover.style.top = '';
        popover.style.maxHeight = '';
        popover.style.overflowY = '';
        return;
      }
      popover.classList.remove('hoja-inferior');
      var vrect = visor.getBoundingClientRect();
      // Bug 5 dic 2026: igual que en el fallback, el popover entero (con
      // el botón Aceptar) debe quedar dentro del viewport: se fija al
      // borde con 8 px de margen y, si no cabe, se limita su altura.
      // Se limpia el tope antes de medir, para no arrastrar un tope viejo.
      popover.style.maxHeight = '';
      popover.style.overflowY = '';
      // Punto 3/4 (auditoría continua 6 dic 2026): el popover no tapa la
      // barra de zoom («Acercar / alejar»): empieza bajo ella y su altura
      // máxima se recorta en consecuencia (con scroll interno).
      var barraCaida = document.querySelector('#diagrama-caida .diagrama-barra');
      var yMinCaida = barraCaida ? Math.round(barraCaida.getBoundingClientRect().bottom) + 8 : 8;
      var ph = Math.min(popover.offsetHeight, window.innerHeight - yMinCaida - 8);
      if (ph < popover.offsetHeight) {
        popover.style.maxHeight = ph + 'px';
        popover.style.overflowY = 'auto';
      }
      var pw = popover.offsetWidth;
      // Punto 4 (r2): a un lado por PARTE, no por centro del visor. El
      // tablero va a la derecha; el cable y la bomba, a la izquierda:
      // la bomba y su «U final» quedan despejadas. EXCEPCIÓN ≥640 px:
      // con el panel lateral el popover va SIEMPRE a la derecha, en el
      // espacio propio que deja el SVG angostado (el del cable/bomba a
      // la izquierda tapaba el tablero al 100 %; en tableta, al cable
      // al 60 %). Umbral bajado de 1024 a 640 px el 7 dic 2026.
      var parte = parteEl.getAttribute('data-parte');
      var x, flechaClase;
      if (window.innerWidth >= 640 || parte === 'tablero') {
        x = Math.min(vrect.right - pw - 8, window.innerWidth - pw - 8);
        flechaClase = 'ancla-izquierda';
      } else {
        x = Math.max(vrect.left + 8, 8);
        flechaClase = 'ancla-derecha';
      }
      x = Math.max(8, Math.min(x, window.innerWidth - pw - 8));
      // Centrado en vertical a la altura de la parte, con tope en el viewport
      // y sin subir sobre la barra de zoom.
      var y = Math.max(yMinCaida, Math.min(rect.top + rect.height / 2 - ph / 2, window.innerHeight - ph - 8));
      popover.style.left = x + 'px';
      popover.style.top = y + 'px';
      popover.classList.remove('ancla-izquierda', 'ancla-derecha');
      popover.classList.add(flechaClase);
      var flechaTop = rect.top + rect.height / 2 - y;
      flechaTop = Math.max(14, Math.min(flechaTop, ph - 14));
      popover.style.setProperty('--flecha-top', Math.round(flechaTop) + 'px');
    }
    function reponerPopoverAPI(ev) {
      if (!popoverAbierto || !usaPopoverAPI || !seleccionada) return;
      // Los desplazamientos DENTRO del popover no lo reposicionan: el
      // reposicionamiento limpia el maxHeight y el scrollTop vuelve a 0
      // (mismo defecto que en solar, punto 3 r2; el popover de caída es
      // corto y casi nunca desplaza, pero el mecanismo es el mismo).
      if (ev && ev.target && popover.contains(ev.target)) return;
      var g = root.querySelector('.diagrama-parte[data-parte="' + seleccionada + '"]');
      if (g) posicionarPopoverAPI(g);
    }

    function abrirPopover(parte, enfocarCampo) {
      var g = root.querySelector('.diagrama-parte[data-parte="' + parte + '"]');
      var est = estadoActual();
      popoverTitulo.textContent = parte === 'tablero' ? 'Editar tablero'
        : parte === 'cable' ? 'Editar cable' : 'Editar bomba';
      construirPopover(parte, est);
      popoverAbierto = true;
      // Punto 4 (r2): el dibujo se angosta y deja el espacio propio del
      // panel lateral (CSS, ≥1024 px); al cerrar se quita (ver
      // sincronizarEstadoCerrado).
      root.classList.add('con-editor');
      partes.forEach(function (p) {
        p.setAttribute('aria-expanded', p.getAttribute('data-parte') === parte ? 'true' : 'false');
      });
      if (usaPopoverAPI) {
        try {
          popover.showPopover();
          posicionarPopoverAPI(g);
          window.addEventListener('resize', reponerPopoverAPI);
          // Al desplazar la página, la parte se mueve y el popover (fixed)
          // debe seguirla; sin esto quedaba flotando y su botón se perdía
          // de vista (bug 5 dic 2026). Capture: también caza scrolls
          // internos del visor.
          window.addEventListener('scroll', reponerPopoverAPI, true);
          visor.addEventListener('scroll', reponerPopoverAPI);
        } catch (e) {
          // La API falló en este navegador: fallback al <div> absoluto.
          popover.classList.remove('popover-api');
          usaPopoverAPI = false;
          popover.hidden = false;
          posicionarPopover(g);
        }
      } else {
        popover.hidden = false;
        posicionarPopover(g);
      }
      // Hoja inferior móvil (D2): la hoja tapa el 60 % inferior; sin
      // desplazar, la parte quedaría debajo de ella. Se lleva el visor al
      // inicio del viewport para que la parte resaltada quede visible en
      // la parte superior. En escritorio no se desplaza nada (B2, v4).
      if (usaPopoverAPI && esMovil() && visor.scrollIntoView) {
        visor.scrollIntoView({ block: 'start' });
      }
      if (enfocarCampo !== false) {
        var primer = popoverCuerpo.querySelector('[data-primer-campo="true"]');
        if (primer) primer.focus({ preventScroll: true });
      }
      actualizarHintScroll();
    }

    function cerrarPopover(devolverFoco) {
      if (!popoverAbierto) return;
      focoAlCerrar = !!devolverFoco;
      if (usaPopoverAPI) {
        // hidePopover dispara 'toggle' (newState 'closed'), que limpia el
        // estado y devuelve el foco a la parte.
        popover.hidePopover();
      } else {
        popover.hidden = true;
        sincronizarEstadoCerrado();
      }
    }

    /* --- Zoom manual: el campo muestra «1,0×» (ronda v4-opt, D12); se
           lee quitando la × y con coma decimal chilena. --- */
    var campoZoom = document.getElementById('diagrama-zoom-campo');
    function aplicarZoom(z, origen) {
      z = Math.min(3, Math.max(0.5, Math.round(z * 10) / 10));
      if (campoZoom) campoZoom.value = z.toFixed(1).replace('.', ',') + '×';
      svg.style.transform = 'scale(' + z + ')';
      svg.style.transformOrigin = origen || 'center center';
      if (btnCerrarZoom) btnCerrarZoom.hidden = z === 1;
    }
    function zoomActual() {
      var z = campoZoom ? parseFloat(String(campoZoom.value).replace('×', '').replace(',', '.')) : 1;
      return isFinite(z) ? z : 1;
    }
    function cerrarZoom(devolverFoco) {
      aplicarZoom(1, 'center center');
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
      refrescar();
      abrirPopover(parte, enfocarCampo);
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

    // Bug 5 dic 2026 (usuario): Enter en el campo confirma el valor y
    // cierra el popover, devolviendo el foco a la parte. Sin esto, el
    // Enter no hacía nada visible: el valor se aplicaba en vivo, pero el
    // popover quedaba abierto y el usuario no sabía si quedó aceptado.
    popover.addEventListener('keydown', function (ev) {
      if (ev.key === 'Enter' && ev.target && ev.target.tagName === 'INPUT') {
        ev.preventDefault();
        cerrarPopover(true);
      }
    });
    if (btnAceptarPopover) {
      btnAceptarPopover.addEventListener('click', function () {
        cerrarPopover(true);
      });
    }
    if (btnCerrarPopover) {
      btnCerrarPopover.addEventListener('click', function () {
        cerrarPopover(true);
      });
    }
    if (btnCerrarZoom) {
      btnCerrarZoom.addEventListener('click', function () {
        cerrarZoom(true);
      });
    }
    root.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape' && popoverAbierto) {
        ev.preventDefault();
        cerrarPopover(true);
      }
    });
    // Clic fuera del popover (y fuera de las partes) lo cierra sin robar
    // el foco: el foco queda donde el usuario clicó.
    document.addEventListener('click', function (ev) {
      if (!popoverAbierto) return;
      if (popover.contains(ev.target)) return;
      if (ev.target.closest && ev.target.closest('.diagrama-parte')) return;
      cerrarPopover(false);
    });
    // Tab que sale del popover (sin pasar por una parte) lo cierra.
    popover.addEventListener('focusout', function (ev) {
      if (!popoverAbierto) return;
      var siguiente = ev.relatedTarget;
      if (siguiente && popover.contains(siguiente)) return;
      if (siguiente && siguiente.closest && siguiente.closest('.diagrama-parte')) return;
      cerrarPopover(false);
    });

    /* --- Modos vista dibujo / números --- */
    var btnDibujo = document.getElementById('diagrama-vista-dibujo');
    var btnNumeros = document.getElementById('diagrama-vista-numeros');
    var ayudaDiagrama = document.getElementById('diagrama-ayuda');
    // Textos de la ayuda según el modo (punto 7, r2): en Vista números
    // no hay dibujo que tocar; en Vista dibujo vuelve el texto original.
    var AYUDA_DIBUJO = 'Esquema no a escala. Toca o haz clic en una parte para resaltarla; actívala para editar su dato junto al dibujo. El acercamiento va de 0,5× a 3×.';
    var AYUDA_NUMEROS = 'Datos del circuito en texto, sin dibujo. Para editar un valor, usa el formulario de la calculadora.';
    function setModo(numeros) {
      modoNumeros = numeros;
      root.classList.toggle('modo-numeros', numeros);
      btnDibujo.setAttribute('aria-pressed', numeros ? 'false' : 'true');
      btnNumeros.setAttribute('aria-pressed', numeros ? 'true' : 'false');
      // En Vista números el SVG se oculta y queda fuera del teclado (T90).
      svg.hidden = numeros;
      svg.setAttribute('aria-hidden', numeros ? 'true' : 'false');
      if (numerosPanel) numerosPanel.hidden = !numeros;
      if (ayudaDiagrama) ayudaDiagrama.textContent = numeros ? AYUDA_NUMEROS : AYUDA_DIBUJO;
      if (numeros) {
        cerrarPopover(false);
        cerrarZoom(false);
        refrescar();
      } else if (!seleccionada) {
        // Sin parte seleccionada, refrescar() reescribe el resumen con
        // los valores actuales (no el texto inicial del HTML).
        refrescar();
      } else {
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
        aplicarZoom(zoomActual(), 'center center');
      });
    }
    if (btnMenos) btnMenos.addEventListener('click', function () {
      aplicarZoom(zoomActual() - 0.1, 'center center');
    });
    if (btnMas) btnMas.addEventListener('click', function () {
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
    // Bandera para la verificación (ronda v4-opt, D8): el diagrama se
    // carga diferido; las pruebas esperan a que esté listo.
    window.__diagramaListo = true;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
