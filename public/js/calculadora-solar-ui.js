/* UI de la calculadora solar v7 (plan orden+3D, 5 dic 2026; decisiones
   11, 17–19). Motor v7 en window.CalculadoraSolar; datos en
   window.MedidasSolar. Cálculo instantáneo on-input; «Ver resultado» solo
   valida, desplaza y enfoca. El foco NUNCA se mueve mientras se escribe.
   «Otro valor» en potencia abre su campo manual; el valor manual se usa en
   el cálculo y queda marcado como «valor manual, sin verificar contra
   estándar». La comuna con preset llena la HSP; Concepción/Puerto Montt
   son rangos sin preset y «Otra comuna» exige HSP manual. Cada cálculo
   válido despacha 'solar:actualizado' con el resultado (o null con error)
   para la casa isométrica; cada selección de panel llega como
   'solar:panel-seleccionado' y actualiza la ficha. */
'use strict';
(function () {
  window.addEventListener('DOMContentLoaded', () => {
    const api = window.CalculadoraSolar;
    const form = document.getElementById('solar-form');
    if (!api || !form) return;
    const $ = (id) => document.getElementById(id);
    const out = $('solar-resultado-contenido');
    const advEl = $('solar-advertencias');
    const anuncio = $('solar-anuncio');
    if (!out) return;
    const fmt1 = (x) => api.formatearNumero(x);
    const fmt2 = (x) => api.redondear2(x).toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const fmtV = (x) => String(x).replace('.', ',');
    const num = (v) => Number(String(v).replace(',', '.'));
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---- Estado único (fuente de verdad: los valores del formulario) ----
    const estado = {};
    const registrados = Array.from(form.querySelectorAll('[data-estado]'));
    for (const el of registrados) {
      const v = el.type === 'checkbox' ? el.checked : el.value;
      if (estado[el.dataset.estado] === undefined) estado[el.dataset.estado] = v;
    }

    // ---- Comunas y HSP (spec v7 §1; medidas-solar.js cuando existe) ----
    const COMUNAS_FALLBACK = {
      santiago: { nombre: 'Santiago', hsp: 5.73 },
      calama: { nombre: 'Calama', hsp: 7.91 },
      arica: { nombre: 'Arica', hsp: 6.52 },
      antofagasta: { nombre: 'Antofagasta', hsp: 6.2 },
      concepcion: { nombre: 'Concepción', rango: '4,0–4,4' },
      puertomontt: { nombre: 'Puerto Montt', rango: '3,2–3,8' },
      otra: { nombre: 'Otra comuna' },
    };
    function datosComuna(id) {
      const M = window.MedidasSolar;
      if (M && M.hspComunas) {
        const c = M.hspComunas();
        const preset = c.presets.find((p) => p.comuna.toLowerCase() === id || (id === 'santiago' && p.comuna === 'Santiago') || (id === 'calama' && p.comuna === 'Calama') || (id === 'arica' && p.comuna === 'Arica') || (id === 'antofagasta' && p.comuna === 'Antofagasta'));
        if (preset) return { nombre: preset.comuna, hsp: preset.hsp };
        const rango = c.rangosReferenciales.find((p) => (id === 'concepcion' && p.comuna === 'Concepción') || (id === 'puertomontt' && p.comuna === 'Puerto Montt'));
        if (rango) return { nombre: rango.comuna, rango: fmt1(rango.hspMin) + '–' + fmt1(rango.hspMax) };
      }
      return COMUNAS_FALLBACK[id] || { nombre: 'Otra comuna' };
    }
    function nombreComuna(id) {
      return datosComuna(id).nombre;
    }
    function ayudaHsp(id) {
      const d = datosComuna(id);
      if (d.hsp !== undefined) return 'Promedio anual, plano inclinado 28° al norte (Explorador Solar, Ministerio de Energía / Universidad de Chile).';
      if (d.rango) return d.nombre + ': rango referencial ' + d.rango + ' HSP (sin preset); ingresa el valor manual. Consulta tu comuna en el Explorador Solar (exploradorsolar.minenergia.cl).';
      return 'Ingresa las horas sol pico de tu comuna. Consulta tu comuna en el Explorador Solar (exploradorsolar.minenergia.cl).';
    }
    function aplicarComuna(id) {
      const d = datosComuna(id);
      const hspEl = $('solar-hsp');
      const ayudaEl = $('ayuda-solar-hsp');
      if (ayudaEl) ayudaEl.textContent = ayudaHsp(id);
      if (d.hsp !== undefined) {
        // input type=number: el valor va con punto (la coma lo vaciaría).
        if (hspEl) hspEl.value = String(d.hsp);
        estado.hsp = String(d.hsp);
      } else {
        if (hspEl) hspEl.value = '';
        estado.hsp = '';
      }
    }

    // ---- Validación por campo (espejo del motor; mensajes en español) ----
    const CAMPOS = [
      { key: 'consumo', inputId: 'solar-consumo', etiqueta: 'Consumo mensual', validar: (e) => !(num(e.consumo) > 0) ? 'ingresa tu consumo mensual en kWh' : null },
      { key: 'potenciaManual', inputId: 'solar-potencia-manual', etiqueta: 'Potencia manual', validar: (e) => (String(e.potencia).trim() === 'otro' && !(num(e.potenciaManual) > 0)) ? 'La potencia manual debe ser mayor que 0 W.' : null },
      { key: 'area', inputId: 'solar-area', etiqueta: 'Área del panel', validar: (e) => (String(e.area).trim() !== '' && !(num(e.area) > 0)) ? 'El área del panel debe ser mayor que 0 m².' : null },
      { key: 'hsp', inputId: 'solar-hsp', etiqueta: 'Horas sol pico', validar: (e) => !(num(e.hsp) > 0) ? 'ingresa las horas sol pico de tu comuna (Explorador Solar)' : null },
      { key: 'pr', inputId: 'solar-pr', etiqueta: 'Factor de rendimiento', validar: (e) => { const p = num(e.pr); return (!Number.isFinite(p) || p < 0.7 || p > 0.9) ? 'El factor de rendimiento debe estar entre 0,70 y 0,90.' : null; } },
      { key: 'techoDisponible', inputId: 'solar-techo', etiqueta: 'Techo disponible', validar: (e) => (String(e.techoDisponible).trim() !== '' && (!Number.isFinite(num(e.techoDisponible)) || num(e.techoDisponible) < 0)) ? 'El techo disponible debe ser 0 o mayor.' : null },
    ];
    function validar() {
      const errores = [];
      for (const c of CAMPOS) {
        const m = c.validar(estado);
        if (m) errores.push({ key: c.key, inputId: c.inputId, etiqueta: c.etiqueta, mensaje: m });
      }
      return errores;
    }
    const baseDescribedby = {};
    function mostrarErrores(errores) {
      const porId = {};
      for (const e of errores) porId[e.inputId] = e;
      for (const c of CAMPOS) {
        const input = $(c.inputId);
        const errEl = $('err-' + c.inputId);
        if (!input || !errEl) continue;
        if (baseDescribedby[c.inputId] === undefined) baseDescribedby[c.inputId] = input.getAttribute('aria-describedby') || '';
        const e = porId[c.inputId];
        if (e) {
          errEl.textContent = e.mensaje;
          errEl.hidden = false;
          input.setAttribute('aria-invalid', 'true');
          input.setAttribute('aria-describedby', (baseDescribedby[c.inputId] + ' err-' + c.inputId).trim());
        } else {
          errEl.textContent = '';
          errEl.hidden = true;
          input.removeAttribute('aria-invalid');
          if (baseDescribedby[c.inputId]) input.setAttribute('aria-describedby', baseDescribedby[c.inputId]);
          else input.removeAttribute('aria-describedby');
        }
      }
    }

    // ---- Anuncio accesible: solo resultado estabilizado, 600 ms ----
    let timerAnuncio = null;
    function anunciar(texto, inmediato) {
      if (!anuncio) return;
      if (timerAnuncio) { clearTimeout(timerAnuncio); timerAnuncio = null; }
      if (inmediato) { anuncio.textContent = texto; return; }
      timerAnuncio = setTimeout(() => { anuncio.textContent = texto; }, 600);
    }
    function cancelarAnuncio() {
      if (timerAnuncio) { clearTimeout(timerAnuncio); timerAnuncio = null; }
    }

    // ---- Potencia manual («Otro valor») ----
    function syncManuales() {
      const usarManual = String(estado.potencia).trim() === 'otro';
      const w = $('solar-potencia-manual-wrap');
      if (w) w.hidden = !usarManual;
    }
    function potenciaEfectiva() {
      return String(estado.potencia).trim() === 'otro' ? num(estado.potenciaManual) : num(estado.potencia);
    }

    // ---- Render ----
    let ultimoResultado = null;
    let ultimoValido = false;
    let ultimoTexto = '';
    let panelSeleccionado = 1;

    function renderResultado(d) {
      let html = '<p><strong>' + d.frase + '</strong></p>';
      if (d.margen) {
        html += '<p>Generación por panel: <strong>' + fmt1(d.kwhPorPanelSinMargen) + ' kWh/mes</strong> sin margen; <strong>' + fmt1(d.kwhPorPanelConMargen) + ' kWh/mes</strong> con margen (HSP efectiva ' + fmt1(d.hspEfectiva) + ').</p>';
      } else {
        html += '<p>Generación por panel: <strong>' + fmt1(d.kwhPorPanelSinMargen) + ' kWh/mes</strong> sin margen (con margen serían ' + fmt1(d.kwhPorPanelConMargen) + ' kWh/mes, HSP efectiva ' + fmt1(d.hspEfectiva) + ').</p>';
      }
      html += '<p>Potencia instalada: <strong>' + fmt2(d.potenciaKWp) + ' kWp</strong>. Techo necesario: <strong>' + d.techoNecesario + ' m²</strong>.</p>';
      const aclaracion = d.aclaracionGeneracion.charAt(0).toUpperCase() + d.aclaracionGeneracion.slice(1);
      html += '<p>Generación mensual estimada del sistema: <strong>' + fmt1(d.generacionMensual) + ' kWh/mes</strong>. ' + aclaracion + '.</p>';
      if (d.estacional) {
        html += '<p>Rango estacional (Santiago): junio <strong>' + fmt1(d.estacional.junio) + ' kWh</strong>; enero <strong>' + fmt1(d.estacional.enero) + ' kWh</strong>; promedio anual <strong>' + fmt1(d.estacional.promedioAnual) + ' kWh/mes</strong>.</p>';
      } else {
        html += '<p>Para las horas de cada mes, consulta el Explorador Solar.</p>';
      }
      out.innerHTML = html;
      if (advEl) {
        if (d.advertencias.length > 0) {
          advEl.hidden = false;
          advEl.innerHTML = d.advertencias.map((a) => '<li>' + a.charAt(0).toUpperCase() + a.slice(1) + '.</li>').join('');
        } else {
          advEl.innerHTML = '';
          advEl.hidden = true;
        }
      }
      ultimoTexto = d.frase + ' Potencia instalada: ' + fmt2(d.potenciaKWp) + ' kWp. Techo necesario: ' + d.techoNecesario + ' m². Generación mensual estimada: ' + fmt1(d.generacionMensual) + ' kWh/mes.';
      ultimoValido = true;
    }

    function renderError(errores) {
      const primero = errores[0];
      out.innerHTML = '<p><strong>No se pudo calcular:</strong> ' + primero.etiqueta + ': ' + primero.mensaje + '.</p>';
      if (advEl) { advEl.innerHTML = ''; advEl.hidden = true; }
      ultimoTexto = '';
      ultimoValido = false;
    }

    function textoVoltajes(potenciaW) {
      const M = window.MedidasSolar;
      const w = fmtV(potenciaW);
      const sinRango = w + ' W: Sin rango adoptado; consulta la ficha de tu modelo.';
      if (!M || !M.referenciaVoltajes) return sinRango;
      const ref = M.referenciaVoltajes(potenciaW);
      const fmtV1 = (o) => {
        if (!o) return null;
        if (o.valor !== undefined) return fmtV(o.valor) + ' V';
        if (o.min !== undefined && o.max !== undefined) return fmtV(o.min) + '–' + fmtV(o.max) + ' V';
        return null;
      };
      if (ref.sinRango) {
        let t = w + ' W: ' + ref.texto + '.';
        if (ref.vmpp && ref.impp) {
          t += ' Solo Vmpp ' + fmtV(ref.vmpp.valor) + ' V / Impp ' + fmtV(ref.impp.valor) + ' A (' + ref.modelo + '), sin Voc.';
        } else if (ref.modelo) {
          t += ' (' + ref.modelo + ', solo wattaje verificado).';
        }
        return t;
      }
      return w + ' W: Vmp ' + fmtV1(ref.vmp) + ', Voc ' + fmtV1(ref.voc) + ' (' + ref.modelo + ').';
    }

    function renderFicha(d) {
      const resumen = $('solar-ficha-resumen');
      const el = $('solar-ficha-contenido');
      const total = d ? d.paneles : 5;
      const sel = Math.min(panelSeleccionado, total) || 1;
      if (resumen) resumen.textContent = 'Ficha del panel seleccionado: panel ' + sel + ' de ' + total;
      if (!el || !d) return;
      // CORRECCIÓN 5 dic 2026 (revisión del equipo, FALLO 7): kwhPorPanel YA es
      // la generación por panel (69,6 con margen); dividirlo otra vez entre
      // los paneles daba 13,92, falso. La parte por panel es el TOTAL entre
      // los paneles: generacionMensual / paneles = 347,9 ÷ 5 = 69,6.
      const parte = d.paneles > 0 ? d.generacionMensual / d.paneles : null;
      let html = '<p><strong>Panel ' + sel + ' de ' + total + ', seleccionado.</strong> Potencia: ' + fmtV(d.potenciaW) + ' W. Área: ' + fmtV(api.redondear2(d.areaPanel)) + ' m²' + (d.areaEstimada ? ' (panel de referencia de 550 W)' : ' (de la ficha de tu modelo)') + '.</p>';
      if (parte !== null) {
        html += '<p><strong>Parte estimada del total por panel: ' + fmt1(parte) + ' kWh/mes.</strong> Se calcula dividiendo la generación total estimada entre ' + total + ' paneles iguales (' + fmt1(d.generacionMensual) + ' ÷ ' + total + '). Es un reparto aritmético del total, no una medición por panel.</p>';
      }
      html += '<h4>Voltajes de referencia del panel</h4>';
      html += '<p>Consulta valores de referencia por modelo; no modifican el voltaje de tu instalación ni este cálculo.</p>';
      html += '<p>' + textoVoltajes(d.potenciaW) + '</p>';
      el.innerHTML = html;
    }

    function despachar(d) {
      document.dispatchEvent(new CustomEvent('solar:actualizado', { detail: d }));
    }

    // ---- Cálculo principal ----
    function calcular() {
      const errores = validar();
      mostrarErrores(errores);
      syncManuales();
      if (errores.length > 0) {
        renderError(errores);
        ultimoResultado = null;
        renderFicha(null);
        despachar(null);
        anunciar('Revisa los valores: ' + errores[0].etiqueta + ': ' + errores[0].mensaje, false);
        return;
      }
      let d;
      try {
        d = api.estimarSolar({
          consumo: num(estado.consumo),
          potenciaW: potenciaEfectiva(),
          hsp: num(estado.hsp),
          pr: num(estado.pr),
          margen: !!estado.margen,
          orientacion: estado.orientacion,
          areaPanel: String(estado.area === undefined ? '' : estado.area).trim() === '' ? undefined : num(estado.area),
          techoDisponible: String(estado.techoDisponible === undefined ? '' : estado.techoDisponible).trim() === '' ? undefined : num(estado.techoDisponible),
          comuna: nombreComuna(estado.comuna),
        });
      } catch (e) {
        renderError([{ key: '', inputId: '', etiqueta: 'Cálculo', mensaje: e.message }]);
        ultimoResultado = null;
        renderFicha(null);
        despachar(null);
        anunciar('Revisa los valores: ' + e.message, false);
        return;
      }
      ultimoResultado = d;
      renderResultado(d);
      renderFicha(d);
      despachar(d);
      anunciar(d.frase + ' Potencia instalada: ' + fmt2(d.potenciaKWp) + ' kWp. Techo necesario: ' + d.techoNecesario + ' m².', false);
    }

    // ---- Eventos del formulario ----
    form.addEventListener('input', (ev) => {
      const el = ev.target;
      if (!el.dataset || el.dataset.estado === undefined) return;
      if (el.tagName === 'SELECT') return;
      const key = el.dataset.estado;
      estado[key] = el.type === 'checkbox' ? el.checked : el.value;
      calcular();
    });
    form.addEventListener('change', (ev) => {
      const el = ev.target;
      if (!el.dataset || el.dataset.estado === undefined) return;
      const key = el.dataset.estado;
      estado[key] = el.type === 'checkbox' ? el.checked : el.value;
      if (key === 'comuna') aplicarComuna(el.value);
      calcular();
    });
    form.addEventListener('submit', (ev) => { ev.preventDefault(); calcular(); });

    // Selección de panel (llega desde la casa isométrica): actualiza la
    // ficha SIN abrirla ni robar el foco (decisión 7).
    document.addEventListener('solar:panel-seleccionado', (ev) => {
      if (!ev.detail) return;
      panelSeleccionado = ev.detail.panel || 1;
      renderFicha(ultimoResultado);
    });

    // ---- Botones ----
    const btnVer = $('solar-ver-resultado');
    if (btnVer) {
      btnVer.addEventListener('click', () => {
        const errores = validar();
        mostrarErrores(errores);
        if (errores.length > 0) {
          const primero = errores[0];
          const campo = $(primero.inputId);
          if (campo) {
            campo.focus();
            campo.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'center' });
          }
          anunciar('Error en ' + primero.etiqueta + ': ' + primero.mensaje, true);
          return;
        }
        cancelarAnuncio();
        calcular();
        const res = $('solar-resultado-titulo');
        if (res) res.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'start' });
        if (res) res.focus();
      });
    }

    const btnCopiar = $('solar-copiar');
    if (btnCopiar) {
      btnCopiar.addEventListener('click', async () => {
        if (!ultimoValido || !ultimoTexto) {
          btnCopiar.textContent = 'Nada que copiar: revisa los valores';
          setTimeout(() => { btnCopiar.textContent = 'Copiar resultado'; }, 3000);
          return;
        }
        let ok = false;
        try {
          await navigator.clipboard.writeText(ultimoTexto);
          ok = true;
        } catch (e) {
          try {
            const ta = document.createElement('textarea');
            ta.value = ultimoTexto;
            document.body.appendChild(ta);
            ta.select();
            ok = document.execCommand('copy');
            document.body.removeChild(ta);
          } catch (e2) { ok = false; }
        }
        btnCopiar.textContent = ok ? 'Copiado ✓' : 'No se pudo copiar: selecciona el resultado y cópialo a mano';
        setTimeout(() => { btnCopiar.textContent = 'Copiar resultado'; }, ok ? 2000 : 4000);
      });
    }

    aplicarComuna(estado.comuna || 'santiago');
    calcular();
  });
})();
