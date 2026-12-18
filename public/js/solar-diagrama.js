/* Casa solar v3 (dibujos-v3, 5 dic 2026; techo de dos vertientes, decisiones 6–8, D3/D7;
   dibujos v2, consenso 2–0, 5 dic 2026).
   - Retícula de paneles (máx. 5 columnas por fila; límite visual 50:
     «Se muestran M de N paneles» solo cuando se dibujan menos que el
     total; si no, «Se muestran N paneles» — corrección auditoría
     7 dic 2026); techo insuficiente: dibuja como máximo los que caben
     por área + «Faltan N paneles por ubicar», conservando
     «Paneles necesarios: N». Celdas: líneas interpoladas en cada
     paralelogramo (perspectiva 2D), nunca <pattern>.
   - Techo (bug 5 dic 2026, usuario): UNA pendiente frontal apoyada en la
     parte superior del muro — alero (210,310)–(490,310), cumbrera
     (290,200)–(570,200). Las columnas van por el alero (v, horizontal) y
     las filas suben la pendiente (u): los paneles quedan en filas
     horizontales paralelas al alero, nunca en diagonal.
   - Seleccionar un panel abre el POPOVER anclado a él (ronda v4, B2,
     6 dic 2026: antes abría la ficha de abajo y la página hacía scroll
     hasta ella, perdiendo la casa de vista) y despacha
     'solar:panel-seleccionado'. El popover es AHORA el único mecanismo
     por clic (corrección auditoría continua 6 dic 2026, punto 13):
     edita los 4 campos Y muestra la ficha del panel dentro; la
     <details id="solar-ficha"> aparte se eliminó y la UI ya no escucha
     la selección. El popover sigue el modelo de caida-diagrama.js
     (Popover API + fallback, Enter/Aceptar cierran y devuelven el foco
     al panel; el valor ya se aplica al teclear). Las flechas mueven la
     selección sin abrir el popover.
     Roving tabindex (una parada de Tab + flechas).
   - SIN zoom automático al seleccionar un panel (A2, 2–0): la selección
     conserva el encuadre; el zoom manual sigue disponible y «Cerrar
     acercamiento» aparece solo con zoom distinto de 1×.
   - Modos «Vista dibujo» / «Vista números»: en números el SVG se oculta y
     queda fuera del teclado; cambiar de modo cierra el zoom y el popover.
   - Batería: cuando la UI dimensiona un banco (detail.bateria), la fila
     «Mostrar baterías en el esquema» aparece; el rótulo del SVG es
     siempre el corto «Batería» y el texto largo del banco vive en el pie
     HTML #casa-bateria-pie (ronda v4, B3: dentro del SVG desbordaba
     234 px del viewBox).
   Recibe el resultado por 'solar:actualizado' (o null con error). Sin JS,
   los 5 paneles del caso precargado quedan en el HTML estático. */
(function () {
  'use strict';

  var SVGNS = 'http://www.w3.org/2000/svg';
  var MAX_MOSTRAR = 50;
  var MAX_COLUMNAS = 5;

  // Texto de la línea «Se muestran…» (auditoría 7 dic 2026): el texto
  // viejo decía siempre «Se muestran 50 de N paneles», incluso con 5
  // paneles («Se muestran 50 de 5 paneles»). Solo cuando se dibujan
  // menos que el total (tope visual de 50 o techo insuficiente) se dice
  // «M de N»; si no, se muestran todos los que hay.
  // Función pura para poder probarla: total = paneles del resultado,
  // mostrar = paneles dibujados.
  // B3b (cacería de bugs 8 dic 2026): «Se muestran 1 paneles» →
  // «Se muestra 1 panel» (mismo patrón singular que «Falta 1 panel»).
  function textoLimitePaneles(total, mostrar) {
    if (mostrar === 1) return total === 1 ? 'Se muestra 1 panel' : 'Se muestra 1 de ' + total + ' paneles';
    if (mostrar < total) return 'Se muestran ' + mostrar + ' de ' + total + ' paneles';
    return 'Se muestran ' + mostrar + ' paneles';
  }

  // Plano del techo (redibujo 18 dic 2026, orden de Felipe + estudio GPT:
  // muro más alto, techo menos dominante): pendiente frontal norte,
  // A(130,300) B(175,215) C(465,215) D(400,300).
  // point(u,v) = A + u*(B-A) + v*(D-A): u sube la pendiente, v va por
  // el alero (horizontal). La chimenea vive en la vertiente opuesta.
  function punto(u, v) {
    return [130 + 45 * u + 270 * v, 300 - 85 * u];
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
    var bateriaPie = document.getElementById('casa-bateria-pie');
    var visor = document.getElementById('casa-visor');
    var popover = document.getElementById('casa-popover');
    var popoverTitulo = document.getElementById('casa-popover-titulo');
    var popoverCuerpo = document.getElementById('casa-popover-cuerpo');
    var btnAceptarPopover = document.getElementById('casa-popover-aceptar');
    var btnCerrarPopover = document.getElementById('casa-popover-cerrar');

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
      // (panel 1); el popover abierto re-renderiza su ficha con el
      // resultado nuevo (sincronizarPopover, punto 13).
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
        p.setAttribute('aria-controls', 'casa-popover');
        p.setAttribute('aria-expanded', 'false');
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
        limiteEl.textContent = textoLimitePaneles(total, mostrar);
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

    // Banco dimensionado (ronda v4, B3, 6 dic 2026): la fila «Mostrar
    // baterías en el esquema» solo aparece cuando la UI dimensiona un
    // banco. El rótulo del SVG es SIEMPRE el corto «Batería»: el texto
    // largo («Banco: 3 × Pylontech US5000 (48 V)») medía 389 px en un
    // viewBox de 560 y se cortaba a mitad de palabra. El texto largo vive
    // en el pie HTML #casa-bateria-pie, bajo el dibujo, nunca en el SVG.
    function actualizarBateria(bat) {
      var valido = !!(bat && bat.total);
      if (filaBateria) filaBateria.hidden = !valido;
      if (bateriaPie) {
        bateriaPie.hidden = !valido;
        if (valido) bateriaPie.textContent = 'Banco: ' + bat.total + ' × ' + bat.modelo + ' (' + bat.voltajeSistema + ' V)';
      }
      if (!valido) {
        if (bateria) bateria.hidden = true;
        return;
      }
      if (bateriaTexto) bateriaTexto.textContent = 'Batería';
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
    // recálculos reinician la selección al panel 1 sin abrir el popover).
    // La UI ya no escucha este evento (punto 13): solo el popover usa la
    // selección, y la vista números la muestra en #cnum-seleccionado.
    function despacharSeleccion(origen) {
      document.dispatchEvent(new CustomEvent('solar:panel-seleccionado', {
        detail: { panel: seleccionado, total: total, origen: origen || 'sistema' }
      }));
    }

    /* --- Zoom manual: el campo muestra «1,0×» (ronda v4-opt, D12); se
           lee quitando la × y con coma decimal chilena. --- */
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
      if (devolverFoco) {
        var p = grupo.querySelector('.casa-panel[data-panel="' + seleccionado + '"]');
        if (p) p.focus();
      }
    }

    /* --- Selección: marca el panel y (solo con origen de activación:
           clic o Enter/Espacio) abre el popover anclado a él. Las flechas
           mueven la selección sin abrirlo (ronda v4, B2). --- */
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
      if (opts.abrir) abrirPopover(n);
    }

    /* --- Popover anclado al panel (ronda v4, B2; modelo caida-diagrama.js:
           HTML Popover API + fallback a <div> absoluto; posicionamiento
           por JS con getBoundingClientRect, con clamp al viewport/visor).
           Edita los 4 campos (potencia con «Otro» manual, área,
           orientación, tensión de baterías) y escribe en los campos
           canónicos del formulario, que son la única fuente de verdad:
           cada cambio dispara input/change en el canónico y la
           calculadora recalcula por el camino normal. La ficha del panel
           vive dentro del popover (punto 13). --- */
    var popoverAbierto = false;
    var popoverPanel = null;
    var usaPopoverAPI = false;
    try {
      usaPopoverAPI = !!(popover && typeof popover.showPopover === 'function');
    } catch (e) { usaPopoverAPI = false; }
    if (popover && usaPopoverAPI) {
      popover.classList.add('popover-api');
      popover.removeAttribute('hidden');
    }
    function panelActual(n) {
      return grupo.querySelector('.casa-panel[data-panel="' + n + '"]');
    }
    function valorCanonico(id) {
      var el = document.getElementById(id);
      return el ? el.value : '';
    }
    function escribirCanonico(id, valor, tipo) {
      var el = document.getElementById(id);
      if (!el) return;
      if (el.value === String(valor)) return;
      el.value = String(valor);
      el.dispatchEvent(new Event(tipo, { bubbles: true }));
    }
    function clonarOpciones(origenId, destino) {
      var origen = document.getElementById(origenId);
      if (!origen) return;
      Array.prototype.forEach.call(origen.options, function (o) {
        var opt = document.createElement('option');
        opt.value = o.value;
        opt.textContent = o.textContent;
        destino.appendChild(opt);
      });
      destino.value = origen.value;
    }
    function construirPopover() {
      if (!popoverCuerpo) return;
      popoverCuerpo.innerHTML = '';
      var ayuda = function (txt) {
        var p = document.createElement('p');
        p.className = 'campo-ayuda';
        p.textContent = txt;
        return p;
      };
      // Un campo del popover: su <div class="popover-campo"> lo agrupa.
      // Corrección auditoría continua r2 (6 dic 2026), punto 3: UNA sola
      // columna (el grid de dos columnas partía etiquetas y ayudas en
      // muchas líneas y el contenido medía 1.994 px en una caja de 619).
      // Los campos avanzados van en un <details> plegado (ver abajo).
      var campo = function (lab, control, ayudaEl, padre) {
        var div = document.createElement('div');
        div.className = 'popover-campo';
        div.appendChild(lab);
        div.appendChild(control);
        if (ayudaEl) div.appendChild(ayudaEl);
        (padre || popoverCuerpo).appendChild(div);
        return div;
      };
      // Aviso prominente (ronda v4-opt, D6): el cambio afecta a TODOS los
      // paneles iguales, no solo al clicado; va primero, en negrita.
      // Punto 13: aclara que la selección solo IDENTIFICA este panel.
      var avisoTodos = document.createElement('p');
      avisoTodos.className = 'campo-ayuda popover-ancho';
      var avisoFuerte = document.createElement('strong');
      avisoFuerte.textContent = 'Se aplica a todos los paneles iguales.';
      avisoTodos.appendChild(avisoFuerte);
      avisoTodos.appendChild(document.createTextNode(' La selección solo lo identifica.'));
      popoverCuerpo.appendChild(avisoTodos);
      // Ficha del panel (punto 3, r2, 7 dic 2026, corrección del NO PASA
      // del 2.º agente): la ficha va INMEDIATAMENTE después del aviso,
      // antes de los campos. Antes iba después de los campos y de los
      // ajustes avanzados: en móvil 390×844 solo se veían 18,3 px de
      // ella sobre la barra sticky al abrir. Ahora se ve entera (192 px)
      // al abrir, sin depender del scroll.
      // El contenido se dibuja en renderFichaPopover con el último
      // resultado; aquí solo se crea el contenedor, que ocupa el ancho
      // completo del popover.
      var ficha = document.createElement('section');
      ficha.id = 'casa-popover-ficha';
      ficha.className = 'popover-ancho';
      popoverCuerpo.appendChild(ficha);
      renderFichaPopover();
      // Potencia (select clonado del canónico + manual con «Otro»).
      var labPot = document.createElement('label');
      labPot.setAttribute('for', 'casa-popover-potencia');
      labPot.textContent = 'Potencia nominal del panel (W)';
      var selPot = document.createElement('select');
      selPot.id = 'casa-popover-potencia';
      selPot.setAttribute('data-primer-campo', 'true');
      clonarOpciones('solar-potencia', selPot);
      var wrapManual = document.createElement('div');
      wrapManual.id = 'casa-popover-potencia-manual-wrap';
      wrapManual.hidden = selPot.value !== 'otro';
      var labMan = document.createElement('label');
      labMan.setAttribute('for', 'casa-popover-potencia-manual');
      labMan.textContent = 'Potencia manual (W)';
      var inpMan = document.createElement('input');
      inpMan.id = 'casa-popover-potencia-manual';
      inpMan.type = 'number';
      inpMan.step = '1';
      inpMan.min = '0';
      inpMan.inputMode = 'decimal';
      inpMan.placeholder = 'Ej.: 500';
      inpMan.value = valorCanonico('solar-potencia-manual');
      wrapManual.appendChild(labMan);
      wrapManual.appendChild(inpMan);
      wrapManual.appendChild(ayuda('Valor manual, sin verificar contra estándar.'));
      selPot.addEventListener('change', function () {
        escribirCanonico('solar-potencia', selPot.value, 'change');
        wrapManual.hidden = selPot.value !== 'otro';
      });
      inpMan.addEventListener('input', function () {
        escribirCanonico('solar-potencia-manual', inpMan.value, 'input');
      });
      var campoPot = campo(labPot, selPot);
      campoPot.appendChild(wrapManual);
      // Área (D6): «Vacío = 2,58 m²» no se entendía; la etiqueta dice
      // qué es el valor por defecto y el placeholder es un ejemplo.
      var labArea = document.createElement('label');
      labArea.setAttribute('for', 'casa-popover-area');
      labArea.textContent = 'Área del panel (m²)';
      var inpArea = document.createElement('input');
      inpArea.id = 'casa-popover-area';
      inpArea.type = 'number';
      inpArea.step = '0.01';
      inpArea.min = '0';
      inpArea.inputMode = 'decimal';
      inpArea.placeholder = 'Ej.: 2,58';
      inpArea.value = valorCanonico('solar-area');
      inpArea.addEventListener('input', function () {
        escribirCanonico('solar-area', inpArea.value, 'input');
      });
      campo(labArea, inpArea, ayuda('Vacía = 2,58 m² (panel de referencia).'));
      // Ajustes avanzados (punto 3, r2): orientación y tensión de
      // baterías van en un <details> plegado por defecto, para que al
      // abrir el editor se vean los esenciales (potencia, área) y la
      // ficha sin desplazar. Los valores por defecto (norte, 48 V) ya
      // están puestos; quien los quiera cambiar abre el detalle.
      var detAvanzados = document.createElement('details');
      detAvanzados.className = 'popover-avanzados popover-ancho';
      var sumAvanzados = document.createElement('summary');
      sumAvanzados.textContent = 'Ajustes avanzados (orientación y baterías)';
      detAvanzados.appendChild(sumAvanzados);
      detAvanzados.addEventListener('toggle', actualizarHintScroll);
      popoverCuerpo.appendChild(detAvanzados);
      // Orientación.
      var labOri = document.createElement('label');
      labOri.setAttribute('for', 'casa-popover-orientacion');
      labOri.textContent = 'Orientación del techo';
      var selOri = document.createElement('select');
      selOri.id = 'casa-popover-orientacion';
      clonarOpciones('solar-orientacion', selOri);
      selOri.addEventListener('change', function () {
        escribirCanonico('solar-orientacion', selOri.value, 'change');
      });
      // Por qué Norte (D6): en Chile el sol recorre el norte.
      campo(labOri, selOri, ayuda('Norte: en Chile el sol recorre el norte, así el techo recibe más sol durante el día.'), detAvanzados);
      // Tensión del sistema para baterías.
      var labVol = document.createElement('label');
      labVol.setAttribute('for', 'casa-popover-voltaje');
      labVol.textContent = 'Tensión del sistema para baterías';
      var selVol = document.createElement('select');
      selVol.id = 'casa-popover-voltaje';
      clonarOpciones('solar-voltaje-sistema', selVol);
      selVol.addEventListener('change', function () {
        escribirCanonico('solar-voltaje-sistema', selVol.value, 'change');
      });
      // Por qué 48 V (D6): tensión habitual de los bancos de litio.
      campo(labVol, selVol, ayuda('48 V es la tensión habitual de los bancos con baterías de litio como la Pylontech US5000.'), detAvanzados);
      // Punto 8 (r2): «Cerrar» no revierte — los cambios se aplican al
      // instante — y nada lo decía. La ayuda lo aclara ahora.
      popoverCuerpo.appendChild(ayuda('Edita el valor; el resultado se actualiza al instante. Cerrar mantiene los cambios; Enter o «Aceptar» cierran el editor.'));
    }
    // Ficha del panel dentro del popover (corrección auditoría continua
    // 6 dic 2026, punto 13): un solo mecanismo por clic — el popover
    // edita Y muestra la ficha; la <details id="solar-ficha"> aparte se
    // eliminó. El texto del área ya no dice «panel de referencia de
    // 550 W» a secas tras elegir 450 W (punto 10): aclara que es el área
    // supuesta del panel de referencia, no la de tu panel elegido.
    function textoVoltajes(potenciaW) {
      var M = window.MedidasSolar;
      var fmtV = function (x) { return String(x).replace('.', ','); };
      var sinRango = fmtV(potenciaW) + ' W: Sin rango adoptado; consulta la ficha de tu modelo.';
      if (!M || !M.referenciaVoltajes) return sinRango;
      var ref = M.referenciaVoltajes(potenciaW);
      var fmtV1 = function (o) {
        if (!o) return null;
        if (o.valor !== undefined) return fmtV(o.valor) + ' V';
        if (o.min !== undefined && o.max !== undefined) return fmtV(o.min) + '–' + fmtV(o.max) + ' V';
        return null;
      };
      if (ref.sinRango) {
        var t = fmtV(potenciaW) + ' W: ' + ref.texto + '.';
        if (ref.vmpp && ref.impp) {
          t += ' Solo Vmpp ' + fmtV(ref.vmpp.valor) + ' V / Impp ' + fmtV(ref.impp.valor) + ' A (' + ref.modelo + '), sin Voc.';
        } else if (ref.modelo) {
          t += ' (' + ref.modelo + ', solo wattaje verificado).';
        }
        return t;
      }
      return fmtV(potenciaW) + ' W: Vmp ' + fmtV1(ref.vmp) + ', Voc ' + fmtV1(ref.voc) + ' (' + ref.modelo + ').';
    }
    function renderFichaPopover() {
      var ficha = document.getElementById('casa-popover-ficha');
      if (!ficha) return;
      ficha.innerHTML = '';
      var d = ultimoResultado;
      var total = d ? d.paneles : mostrar;
      var sel = popoverPanel !== null ? Math.min(popoverPanel, total) || 1 : 1;
      var h = document.createElement('h4');
      h.textContent = 'Ficha del panel ' + sel + ' de ' + total;
      ficha.appendChild(h);
      if (!d) {
        var sin = document.createElement('p');
        sin.textContent = 'Aún no hay un cálculo válido: corrige los valores para ver la ficha.';
        ficha.appendChild(sin);
        return;
      }
      // La parte por panel es el TOTAL entre los paneles (347,9 ÷ 5 =
      // 69,6 kWh/mes), no kwhPorPanel dividido otra vez (13,92, falso).
      var parte = d.paneles > 0 ? d.generacionMensual / d.paneles : null;
      var p1 = document.createElement('p');
      // Si el panel elegido ES el de referencia (550 W), la aclaración
      // «no a tu panel de 550 W» se contradice sola: se omite.
      var areaTxt = d.areaEstimada
        ? (d.potenciaW === 550
          ? ' (área supuesta)'
          : ' (área supuesta: corresponde al panel de referencia de 550 W, no a tu panel de ' + fmt(d.potenciaW, 0) + ' W)')
        : ' (de la ficha de tu modelo)';
      p1.textContent = 'Panel ' + sel + ' de ' + total + ', seleccionado. Potencia: ' + fmt(d.potenciaW, 0) + ' W. Área: ' + fmt(d.areaPanel, 2) + ' m²' + areaTxt + '.';
      ficha.appendChild(p1);
      if (parte !== null) {
        var p2 = document.createElement('p');
        // Punto 3 (r2): la ficha medía 655 px y quedaba entera bajo el
        // pliegue del popover. Texto corto: la explicación larga del
        // reparto sale solo si se abre el detalle de voltajes.
        p2.textContent = 'Parte por panel: ' + fmt(parte, 1) + ' kWh/mes (total ÷ ' + total + ' paneles; reparto aritmético).';
        ficha.appendChild(p2);
      }
      // Voltajes de referencia (punto 3, r2): en un <details> plegado
      // por defecto; la ficha visible queda en título + potencia/área +
      // parte por panel.
      var detVol = document.createElement('details');
      detVol.className = 'popover-voltajes';
      var sumVol = document.createElement('summary');
      sumVol.textContent = 'Voltajes de referencia del panel';
      detVol.appendChild(sumVol);
      detVol.addEventListener('toggle', actualizarHintScroll);
      var p3 = document.createElement('p');
      p3.textContent = 'Consulta valores de referencia por modelo; no modifican el voltaje de tu instalación ni este cálculo.';
      detVol.appendChild(p3);
      var p4 = document.createElement('p');
      p4.textContent = textoVoltajes(d.potenciaW);
      detVol.appendChild(p4);
      ficha.appendChild(detVol);
    }
    // El recálculo reescribe los paneles (renderizar) y puede cambiar los
    // canónicos: el popover abierto se sincroniza sin pisar el campo que
    // se está editando, y se re-ancla al mismo número de panel (el
    // polígono original ya no existe tras el re-render).
    function sincronizarPopover() {
      if (!popoverAbierto) return;
      var activo = document.activeElement;
      var poner = function (id, valor) {
        var el = document.getElementById(id);
        if (!el || activo === el) return;
        var v = valor === undefined || valor === null ? '' : String(valor);
        if (el.value !== v) el.value = v;
      };
      poner('casa-popover-potencia', valorCanonico('solar-potencia'));
      var wrap = document.getElementById('casa-popover-potencia-manual-wrap');
      var sel = document.getElementById('casa-popover-potencia');
      if (wrap && sel) wrap.hidden = sel.value !== 'otro';
      poner('casa-popover-potencia-manual', valorCanonico('solar-potencia-manual'));
      poner('casa-popover-area', valorCanonico('solar-area'));
      poner('casa-popover-orientacion', valorCanonico('solar-orientacion'));
      poner('casa-popover-voltaje', valorCanonico('solar-voltaje-sistema'));
      if (popoverPanel !== null) {
        // Si el panel ya no existe porque el cálculo quedó inválido
        // (renderizar vació la matriz: p. ej. «otro» sin manual todavía),
        // el popover se queda abierto SIN re-anclar: el usuario corrige
        // el valor dentro del popover y los paneles vuelven. Si el panel
        // salió por recorte (menos paneles que antes), se re-ancla al
        // último que queda.
        var p = panelActual(popoverPanel);
        if (!p && mostrar > 0) {
          popoverPanel = Math.min(popoverPanel, mostrar);
          p = panelActual(popoverPanel);
          if (popoverTitulo) popoverTitulo.textContent = 'Editar paneles';
        }
        if (p) {
          if (usaPopoverAPI) posicionarPopoverAPI(p);
          else posicionarPopover(p);
        }
      }
      // La ficha del popover también se actualiza con el recálculo
      // (punto 13): potencia, área y parte por panel siguen al resultado.
      renderFichaPopover();
      actualizarHintScroll();
    }
    var focoAlCerrar = false;
    // Pista de scroll (punto 3, r2): si el contenido del popover no cabe
    // en su caja, el indicador «↓ Hay más abajo» aparece en la barra de
    // acciones (sticky al pie) y se esconde al llegar al final. Sin ella,
    // los botones parecían el final del formulario y nada indicaba que
    // hubiera más contenido (orientación, tensión, ficha).
    var hintScroll = document.getElementById('casa-popover-scroll-hint');
    function actualizarHintScroll() {
      if (!hintScroll || !popover) return;
      var hayMas = popover.scrollHeight > popover.clientHeight + 4;
      var alFinal = popover.scrollTop + popover.clientHeight >= popover.scrollHeight - 4;
      hintScroll.hidden = !(popoverAbierto && hayMas && !alFinal);
    }
    if (popover) popover.addEventListener('scroll', actualizarHintScroll);
    function sincronizarEstadoCerrado() {
      // El foco vuelve al panel del popover (no al seleccionado actual:
      // un recálculo mientras se editaba reinicia la selección al panel 1).
      var panelFoco = popoverPanel !== null ? popoverPanel : seleccionado;
      popoverAbierto = false;
      popoverPanel = null;
      paneles().forEach(function (p) { p.setAttribute('aria-expanded', 'false'); });
      // Punto 3 (r2, 7 dic 2026): se quita el panel lateral (el SVG
      // vuelve a ancho completo).
      if (root) root.classList.remove('con-editor');
      window.removeEventListener('resize', reponerPopoverAPI);
      window.removeEventListener('scroll', reponerPopoverAPI, true);
      if (visor) visor.removeEventListener('scroll', reponerPopoverAPI);
      if (focoAlCerrar && panelFoco) {
        var g = panelActual(panelFoco);
        if (g) g.focus({ preventScroll: true });
      }
      focoAlCerrar = false;
    }
    if (popover && usaPopoverAPI) {
      // La API de popover NO dispara 'close' (ese evento es de <dialog>):
      // el cierre (Aceptar, Esc, light-dismiss) se detecta con 'toggle'
      // (newState 'closed'). Con 'close' el estado nunca se limpiaba ni
      // el foco volvía al panel (bug latente, mismo patrón en
      // caida-diagrama.js; verificado en Chromium: hidePopover solo
      // dispara beforetoggle/toggle).
      popover.addEventListener('toggle', function (ev) {
        if (ev.newState === 'closed') sincronizarEstadoCerrado();
      });
    }
    function posicionarPopover(panelEl) {
      if (!popover || !visor) return;
      // Punto 3 (r2, 7 dic 2026): mismo guardar/restaurar scrollTop que
      // en la vía API — cambiar maxHeight recrea el contenedor de scroll.
      var stGuardado = popover.scrollTop;
      var rect = panelEl.getBoundingClientRect();
      var vrect = visor.getBoundingClientRect();
      popover.style.maxHeight = '';
      popover.style.overflowY = '';
      var ph = Math.min(popover.offsetHeight, vrect.height - 16);
      if (ph < popover.offsetHeight) {
        popover.style.maxHeight = ph + 'px';
        popover.style.overflowY = 'auto';
      }
      var pw = popover.offsetWidth;
      // Punto 3 (r2, 7 dic 2026): en escritorio el popover va a la
      // derecha, en el espacio propio que deja el SVG angostado
      // (.casa-solar.con-editor); en móvil sigue centrado en el panel.
      var x;
      if (!esMovil()) {
        x = vrect.width - pw - 8;
      } else {
        x = rect.left - vrect.left + rect.width / 2 - pw / 2;
      }
      x = Math.max(8, Math.min(x, vrect.width - pw - 8));
      var y = rect.top - vrect.top - ph - 8;
      if (y < 8) y = rect.bottom - vrect.top + 8;
      y = Math.max(8, Math.min(y, vrect.height - ph - 8));
      popover.style.left = x + 'px';
      popover.style.top = y + 'px';
      popover.scrollTop = stGuardado;
    }
    // Ronda v4-opt, D2: en móvil (<640 px) es HOJA INFERIOR no modal
    // (max. 60 % de la altura, con scroll interno); en escritorio va A UN
    // LADO del visor (no centrado tapando el techo), más chico (16 rem
    // por CSS) y con flecha de anclaje hacia el panel (clase
    // ancla-izquierda/derecha + --flecha-top).
    function esMovil() { return window.innerWidth < 640; }
    function posicionarPopoverAPI(panelEl) {
      if (!popover) return;
      // Punto 3 (r2, 7 dic 2026, corrección del NO PASA del 2.º agente):
      // cambiar maxHeight recrea el contenedor de scroll y el scrollTop
      // vuelve a 0 (la ficha y los ajustes eran inalcanzables al
      // desplazar en escritorio). Se guarda y se restaura al final.
      var stGuardado = popover.scrollTop;
      var rect = panelEl.getBoundingClientRect();
      if (esMovil()) {
        // Hoja inferior: el CSS manda (left/top inline se limpian para
        // no pelear con él); la casa queda visible arriba, con el panel
        // resaltado (abrirPopover desplaza el visor al inicio).
        popover.classList.add('hoja-inferior');
        popover.classList.remove('ancla-izquierda', 'ancla-derecha');
        popover.style.left = '';
        popover.style.top = '';
        popover.style.maxHeight = '';
        popover.style.overflowY = '';
        popover.scrollTop = stGuardado;
        return;
      }
      popover.classList.remove('hoja-inferior');
      var vrect = visor ? visor.getBoundingClientRect() : { left: 0, right: window.innerWidth, width: window.innerWidth };
      popover.style.maxHeight = '';
      popover.style.overflowY = '';
      // Punto 3 (auditoría continua 6 dic 2026): el popover no tapa la
      // barra de zoom («Acercar / alejar»): empieza bajo ella y su altura
      // máxima se recorta en consecuencia (con scroll interno; los botones
      // Aceptar/Cerrar son sticky y siguen visibles).
      var barraCasa = document.querySelector('#casa-solar .diagrama-barra');
      var yMinCasa = barraCasa ? Math.round(barraCasa.getBoundingClientRect().bottom) + 8 : 8;
      var ph = Math.min(popover.offsetHeight, window.innerHeight - yMinCasa - 8);
      if (ph < popover.offsetHeight) {
        popover.style.maxHeight = ph + 'px';
        popover.style.overflowY = 'auto';
      }
      var pw = popover.offsetWidth;
      // Punto 3 (r2, 7 dic 2026, corrección del NO PASA del 2.º agente):
      // panel lateral con espacio propio (mismo mecanismo que #4 en
      // caída): el popover va SIEMPRE a la derecha, en el espacio que
      // deja el SVG angostado (.casa-solar.con-editor, reserva 23 rem).
      // Antes iba a un lado según el centro del panel y tapaba el
      // inversor y la batería al 100 % (medido por el 2.º agente).
      var x = Math.min(vrect.right - pw - 8, window.innerWidth - pw - 8);
      var flechaClase = 'ancla-izquierda';
      x = Math.max(8, Math.min(x, window.innerWidth - pw - 8));
      var y = Math.max(yMinCasa, Math.min(rect.top, window.innerHeight - ph - 8));
      popover.style.left = x + 'px';
      popover.style.top = y + 'px';
      popover.classList.remove('ancla-izquierda', 'ancla-derecha');
      popover.classList.add(flechaClase);
      var flechaTop = rect.top + rect.height / 2 - y;
      flechaTop = Math.max(14, Math.min(flechaTop, ph - 14));
      popover.style.setProperty('--flecha-top', Math.round(flechaTop) + 'px');
      popover.scrollTop = stGuardado;
    }
    function reponerPopoverAPI(ev) {
      if (!popoverAbierto || !usaPopoverAPI || popoverPanel === null) return;
      // Los desplazamientos DENTRO del popover no lo reposicionan: el
      // reposicionamiento limpia el maxHeight y el scrollTop vuelve a 0,
      // así que el popover no se podía desplazar en escritorio (punto 3,
      // r2: la ficha y los ajustes avanzados eran inalcanzables al
      // desplazar; en móvil no pasaba porque la hoja inferior retorna
      // antes de tocar el maxHeight). El evento de scroll llega en fase
      // de captura a window aunque no burbujee, con target el elemento
      // que desplaza.
      // Robustez (observación del 2.º agente, 7 dic 2026): el target
      // puede no ser un nodo (p. ej. window en un evento sintético) y
      // contains() lanza TypeError; se guarda con instanceof Node.
      // Los scrolls de PÁGINA no se ignoran: el popover es fixed y debe
      // seguir a la parte cuando la página se desplaza (bug 5 dic 2026);
      // lo que evita el reseteo es overscroll-behavior: contain en el CSS
      // (la rueda sobre el popover ya no encadena al scroll de página)
      // más el guardar/restaurar scrollTop de posicionarPopoverAPI.
      if (ev && ev.target instanceof Node && popover.contains(ev.target)) return;
      var g = panelActual(popoverPanel);
      if (g) posicionarPopoverAPI(g);
    }
    function abrirPopover(n) {
      if (!popover) return;
      var g = panelActual(n);
      if (!g) return;
      if (popoverTitulo) popoverTitulo.textContent = 'Editar paneles';
      // popoverPanel ANTES de construir: la ficha del popover dice
      // «Panel N de M» y se dibuja dentro de construirPopover.
      popoverPanel = n;
      construirPopover();
      var yaAbierto = popoverAbierto;
      popoverAbierto = true;
      // Punto 3 (r2, 7 dic 2026, corrección del NO PASA del 2.º agente):
      // panel lateral con espacio propio (mismo mecanismo que #4 en
      // caída): el SVG se angosta y deja 23 rem libres a la derecha para
      // el popover. El CSS solo lo aplica a ≥640 px; en móvil la clase
      // no tiene efecto (hoja inferior). Se quita al cerrar.
      if (root) root.classList.add('con-editor');
      paneles().forEach(function (p) {
        p.setAttribute('aria-expanded', Number(p.getAttribute('data-panel')) === n ? 'true' : 'false');
      });
      if (usaPopoverAPI) {
        // Escritorio (punto 3, r2): la altura del popover es
        // viewport − barra − 8 px; si la barra está a mitad de pantalla
        // el cuadro queda en ~320 px y la ficha no se ve al abrir. Solo
        // cuando la barra está baja (más del 35 % del viewport) se la
        // lleva al inicio ANTES de posicionar: la casa queda visible
        // justo debajo y el popover gana altura. Si ya hay sitio, no se
        // desplaza nada (B2). Los listeners de scroll aún no están
        // puestos, así que este desplazamiento no reposiciona nada.
        if (!yaAbierto && !esMovil()) {
          var barraCasa = document.querySelector('#casa-solar .diagrama-barra');
          if (barraCasa && barraCasa.getBoundingClientRect().bottom > window.innerHeight * 0.35) {
            barraCasa.scrollIntoView({ block: 'start' });
          }
        }
        if (!yaAbierto) {
          try {
            popover.showPopover();
          } catch (e) {
            popover.classList.remove('popover-api');
            usaPopoverAPI = false;
            popover.hidden = false;
            posicionarPopover(g);
          }
        }
        if (usaPopoverAPI) {
          posicionarPopoverAPI(g);
          // Al abrir de nuevo, el popover conserva el scrollTop de la
          // apertura anterior (el elemento persiste): se vuelve arriba
          // para que la ficha, que ahora va primera, se vea al abrir.
          if (!yaAbierto) popover.scrollTop = 0;
          window.addEventListener('resize', reponerPopoverAPI);
          window.addEventListener('scroll', reponerPopoverAPI, true);
          if (visor) visor.addEventListener('scroll', reponerPopoverAPI);
        }
      } else {
        popover.hidden = false;
        posicionarPopover(g);
      }
      // Hoja inferior móvil (D2): la hoja tapa el 60 % inferior; sin
      // desplazar, el panel quedaría debajo de ella. Se lleva el visor al
      // inicio del viewport para que el panel resaltado quede visible en
      // la parte superior. En escritorio solo se desplaza cuando la barra
      // está baja, antes de posicionar (ver arriba, punto 3 r2); si ya
      // hay sitio no se desplaza nada (B2, v4).
      if (usaPopoverAPI && esMovil() && visor && visor.scrollIntoView) {
        visor.scrollIntoView({ block: 'start' });
      }
      var primer = popoverCuerpo ? popoverCuerpo.querySelector('[data-primer-campo="true"]') : null;
      if (primer) primer.focus({ preventScroll: true });
      actualizarHintScroll();
    }
    function cerrarPopover(devolverFoco) {
      if (!popoverAbierto || !popover) return;
      focoAlCerrar = !!devolverFoco;
      if (usaPopoverAPI) {
        popover.hidePopover();
      } else {
        popover.hidden = true;
        sincronizarEstadoCerrado();
      }
    }

    grupo.addEventListener('click', function (ev) {
      var p = ev.target.closest ? ev.target.closest('.casa-panel') : null;
      if (!p) return;
      seleccionar(Number(p.getAttribute('data-panel')), { abrir: true });
    });
    grupo.addEventListener('keydown', function (ev) {
      var p = ev.target.closest ? ev.target.closest('.casa-panel') : null;
      if (!p) return;
      var n = Number(p.getAttribute('data-panel'));
      var cols = Math.min(MAX_COLUMNAS, mostrar);
      if (ev.key === 'Enter' || ev.key === ' ') {
        ev.preventDefault();
        seleccionar(n, { abrir: true });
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

    /* --- Cierre del popover (modelo caida-diagrama.js): Enter en un campo
           o «Aceptar» confirman y devuelven el foco al panel; Esc o
           «Cerrar» también; clic fuera o Tab que sale lo cierran sin
           robar el foco. --- */
    if (popover) {
      popover.addEventListener('keydown', function (ev) {
        if (ev.key === 'Enter' && ev.target && (ev.target.tagName === 'INPUT' || ev.target.tagName === 'SELECT')) {
          ev.preventDefault();
          cerrarPopover(true);
        }
      });
      root.addEventListener('keydown', function (ev) {
        if (ev.key === 'Escape' && popoverAbierto) {
          ev.preventDefault();
          cerrarPopover(true);
        }
      });
      document.addEventListener('click', function (ev) {
        if (!popoverAbierto) return;
        if (popover.contains(ev.target)) return;
        if (ev.target.closest && ev.target.closest('.casa-panel')) return;
        cerrarPopover(false);
      });
      popover.addEventListener('focusout', function (ev) {
        if (!popoverAbierto) return;
        var siguiente = ev.relatedTarget;
        if (siguiente && popover.contains(siguiente)) return;
        if (siguiente && siguiente.closest && siguiente.closest('.casa-panel')) return;
        cerrarPopover(false);
      });
    }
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
        cerrarPopover(false);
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
      // El recálculo reescribe los paneles: si el popover estaba abierto,
      // se re-ancla al mismo panel y se sincronizan sus campos.
      sincronizarPopover();
    });

    // Estado inicial (corrección auditoría continua 6 dic 2026, punto 13):
    // la casa carga diferida (requestIdleCallback) y se pierde el primer
    // 'solar:actualizado' que la UI despacha al calcular: sin esto, la
    // ficha del popover decía «Aún no hay un cálculo válido» al abrirla
    // por primera vez sin haber tocado nada. Al iniciar, se pide el
    // resultado vigente y la UI lo re-despacha.
    document.dispatchEvent(new CustomEvent('solar:pedir-actualizado'));

    // Estado inicial: caso precargado (5 paneles); la UI lo confirma por
    // evento al calcular. Si el evento no llega, el HTML estático queda.
    var inicial = paneles();
    if (inicial.length > 0) {
      total = inicial.length;
      mostrar = inicial.length;
      seleccionado = 1;
    }
    // Bandera para la verificación (ronda v4-opt, D8): la casa se carga
    // diferida; las pruebas esperan a que esté lista.
    window.__casaLista = true;
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
