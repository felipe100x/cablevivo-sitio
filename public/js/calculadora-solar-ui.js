/* UI de la calculadora solar v7 (plan orden+3D, 5 dic 2026; decisiones
   11, 17–19). Motor v7 en window.CalculadoraSolar; datos en
   window.MedidasSolar. Cálculo instantáneo on-input; la validación
   corre en cada input (sin botón con el resultado: omitido el 9 dic
   2026, decisión de diseño del equipo, F1.2 provisional sin prueba).
   El foco NUNCA se mueve mientras se escribe.
   «Otro valor» en potencia abre su campo manual; el valor manual se usa en
   el cálculo y queda marcado como «valor manual, sin verificar contra
   estándar». La comuna con preset llena la HSP; Concepción/Puerto Montt
   son rangos sin preset y «Otra comuna» exige HSP manual. Cada cálculo
   válido despacha 'solar:actualizado' con el resultado (o null con error)
   para la casa isométrica. La ficha del panel vive en el popover de la
   casa (solar-diagrama.js, punto 13, auditoría continua 6 dic 2026):
   esta UI ya no escucha 'solar:panel-seleccionado' ni tiene editor de
   ficha; el popover edita los campos canónicos por su propio camino. */
'use strict';
(function () {
  // Guarda de readyState (preventiva, mismo defecto que calculadora-ui.js:
  // B3, auditoría continua 6 dic 2026). Si el script se inyecta tarde,
  // DOMContentLoaded ya pasó; inicializar de inmediato en ese caso.
  function init() {
    const api = window.CalculadoraSolar;
    const form = document.getElementById('solar-form');
    if (!api || !form) return;
    const $ = (id) => document.getElementById(id);
    const out = $('solar-resultado-contenido');
    const advEl = $('solar-advertencias');
    const anuncio = $('solar-anuncio');
    if (!out) return;
    const fmt1 = (x) => api.formatearNumero(x);
    const fmtEntero = (x) => Math.round(x).toLocaleString('es-CL');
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

    // Procedencia del consumo (auditoría 7 dic 2026): de dónde sale el
    // consumo que se usó, cuando no se escribió a mano: null (manual) o
    // { tipo: 'boletas', meses } | { tipo: 'estacional' } |
    // { tipo: 'artefactos' }. Se muestra en el resultado.
    let consumoProcedencia = null;

    // Guardado en el dispositivo (lote auditoría 17 dic 2026): solo si el
    // visitante pulsa «Guardar mis valores»; nada se guarda solo ni sale
    // del navegador. Al volver se restauran y se pueden borrar. Un
    // ?consumo= en la URL manda sobre lo guardado.
    const CLAVE_GUARDADO = 'cablevivo-calc-solar-v1';
    function actualizarGuardadoUI(mensaje) {
      const estadoEl = $('solar-guardado-estado');
      const borrar = $('solar-borrar-guardado');
      let hay = false;
      try { hay = !!window.localStorage.getItem(CLAVE_GUARDADO); } catch (e) { hay = false; }
      if (borrar) borrar.hidden = !hay;
      if (estadoEl && mensaje !== undefined) estadoEl.textContent = mensaje;
    }
    function restaurarGuardado() {
      let datos = null;
      try { datos = JSON.parse(window.localStorage.getItem(CLAVE_GUARDADO) || 'null'); } catch (e) { datos = null; }
      if (datos && typeof datos === 'object') {
        for (const key of Object.keys(datos)) {
          if (Object.prototype.hasOwnProperty.call(estado, key)) estado[key] = datos[key];
        }
        for (const el of registrados) {
          const key = el.dataset.estado;
          if (!Object.prototype.hasOwnProperty.call(datos, key)) continue;
          if (el.type === 'checkbox') el.checked = !!estado[key];
          else if (el.type === 'radio') el.checked = el.value === String(estado[key]);
          else el.value = estado[key];
        }
        actualizarGuardadoUI('Valores guardados en este dispositivo.');
      } else {
        actualizarGuardadoUI('');
      }
      try {
        const c = Number(new URLSearchParams(window.location.search).get('consumo'));
        if (Number.isFinite(c) && c > 0) {
          estado.consumo = String(Math.round(c));
          const consumoEl = $('solar-consumo');
          if (consumoEl) consumoEl.value = estado.consumo;
        }
      } catch (e) { /* sin URL, queda lo guardado o el precargado */ }
    }
    const btnGuardar = $('solar-guardar');
    if (btnGuardar) btnGuardar.addEventListener('click', () => {
      try {
        window.localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(estado));
        actualizarGuardadoUI('Guardado en este dispositivo. Al volver, verás estos valores.');
      } catch (e) { actualizarGuardadoUI('No se pudo guardar en este dispositivo.'); }
    });
    const btnBorrarGuardado = $('solar-borrar-guardado');
    if (btnBorrarGuardado) btnBorrarGuardado.addEventListener('click', () => {
      try { window.localStorage.removeItem(CLAVE_GUARDADO); } catch (e) { /* sin almacenamiento */ }
      actualizarGuardadoUI('Valores guardados borrados de este dispositivo.');
    });

    // Prefill por URL (frente B, 10 dic 2026; portado de pista 4, copia 7 dic):
    // ?consumo=300 prellena el consumo desde la página de prueba de boleta.
    // Solo se acepta un número mayor que 0; cualquier otro valor se ignora
    // y queda el precargado (300 kWh, Santiago).
    try {
      const q = new URLSearchParams(window.location.search);
      const c = Number(q.get('consumo'));
      if (Number.isFinite(c) && c > 0) {
        const consumoEl = $('solar-consumo');
        if (consumoEl) {
          consumoEl.value = String(Math.round(c));
          consumoEl.dispatchEvent(new Event('input', { bubbles: true }));
        }
      }
    } catch (e) { /* prefill opcional: sin él, queda el precargado */ }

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
      if (d.rango) return d.nombre + ': rango referencial ' + d.rango + ' HSP (sin preset); ingresa el valor manual. Consulta tu comuna en el Explorador Solar (solar.minenergia.cl).';
      return 'Ingresa las horas sol pico de tu comuna. Consulta tu comuna en el Explorador Solar (solar.minenergia.cl)';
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
      { key: 'consumo', inputId: 'solar-consumo', etiqueta: 'Consumo mensual', validar: (e) => !(num(e.consumo) > 0) ? 'ingresa tu consumo mensual en kWh' : num(e.consumo) > 10000 ? 'Ese consumo ya no es de una casa (máximo 10.000 kWh/mes aquí): revisa la boleta o pide un estudio para tu empresa.' : null },
      { key: 'potenciaManual', inputId: 'solar-potencia-manual', etiqueta: 'Potencia manual', validar: (e) => (String(e.potencia).trim() === 'otro' && !(num(e.potenciaManual) > 0)) ? 'La potencia manual debe ser mayor que 0 W.' : (String(e.potencia).trim() === 'otro' && num(e.potenciaManual) > 2000) ? 'La potencia manual no puede pasar de 2.000 W por panel.' : null },
      { key: 'area', inputId: 'solar-area', etiqueta: 'Área del panel', validar: (e) => (String(e.area).trim() !== '' && !(num(e.area) > 0)) ? 'El área del panel debe ser mayor que 0 m².' : (String(e.area).trim() !== '' && num(e.area) > 10) ? 'El área del panel no puede pasar de 10 m².' : null },
      { key: 'hsp', inputId: 'solar-hsp', etiqueta: 'Horas sol pico', validar: (e) => !(num(e.hsp) > 0) ? 'ingresa las horas sol pico de tu comuna (Explorador Solar)' : num(e.hsp) > 12 ? 'Las horas sol pico no pueden pasar de 12 al día: revisa el valor (en Chile el máximo ronda 8)' : null },
      { key: 'pr', inputId: 'solar-pr', etiqueta: 'Factor de rendimiento', validar: (e) => { const p = num(e.pr); return (!Number.isFinite(p) || p < 0.7 || p > 0.9) ? 'El factor de rendimiento debe estar entre 0,70 y 0,90.' : null; } },
      { key: 'techoDisponible', inputId: 'solar-techo', etiqueta: 'Techo disponible', validar: (e) => (String(e.techoDisponible).trim() !== '' && (!Number.isFinite(num(e.techoDisponible)) || num(e.techoDisponible) < 0)) ? 'El techo disponible debe ser 0 o mayor.' : (String(e.techoDisponible).trim() !== '' && num(e.techoDisponible) > 10000) ? 'El techo disponible no puede pasar de 10.000 m² en esta calculadora.' : null },
      // Baterías: solo se validan con «Quiero agregar baterías» marcado.
      { key: 'autonomia', inputId: 'solar-autonomia', etiqueta: 'Días de autonomía', validar: (e) => { if (!e.incluirBaterias) return null; const a = num(e.autonomia); return (!Number.isFinite(a) || a < 0.5 || a > 5) ? 'La autonomía debe estar entre 0,5 y 5 días.' : null; } },
      { key: 'dod', inputId: 'solar-dod', etiqueta: 'Profundidad de descarga', validar: (e) => { if (!e.incluirBaterias) return null; const d = num(e.dod); return (!Number.isFinite(d) || d < 20 || d > 90) ? 'La profundidad de descarga debe estar entre 20 y 90 %.' : null; } },
      { key: 'bateriaManualVoltaje', inputId: 'solar-bateria-manual-voltaje', etiqueta: 'Tensión manual de la batería', validar: (e) => (e.incluirBaterias && String(e.bateria).trim() === 'OTRA' && !(num(e.bateriaManualVoltaje) > 0)) ? 'La tensión de la batería debe ser mayor que 0 V.' : (e.incluirBaterias && String(e.bateria).trim() === 'OTRA' && num(e.bateriaManualVoltaje) > 100) ? 'La tensión de la batería no puede pasar de 100 V.' : null },
      { key: 'bateriaManualAh', inputId: 'solar-bateria-manual-ah', etiqueta: 'Capacidad manual de la batería', validar: (e) => (e.incluirBaterias && String(e.bateria).trim() === 'OTRA' && !(num(e.bateriaManualAh) > 0)) ? 'La capacidad de la batería debe ser mayor que 0 Ah.' : (e.incluirBaterias && String(e.bateria).trim() === 'OTRA' && num(e.bateriaManualAh) > 10000) ? 'La capacidad de la batería no puede pasar de 10.000 Ah.' : null },
      { key: 'voltajeSistema', inputId: 'solar-voltaje-sistema', etiqueta: 'Tensión del sistema', validar: (e) => { if (!e.incluirBaterias) return null; const v = num(e.voltajeSistema); return ([12, 24, 48].indexOf(v) === -1) ? 'La tensión del sistema debe ser 12, 24 o 48 V.' : null; } },
      { key: 'cargaPico', inputId: 'solar-carga-pico', etiqueta: 'Carga máxima simultánea', validar: (e) => (String(e.cargaPico === undefined ? '' : e.cargaPico).trim() !== '' && !(num(e.cargaPico) > 0)) ? 'La carga máxima simultánea debe ser mayor que 0 W.' : (String(e.cargaPico === undefined ? '' : e.cargaPico).trim() !== '' && num(e.cargaPico) > 100000) ? 'La carga máxima simultánea no puede pasar de 100.000 W en esta calculadora.' : null },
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

    // ---- Baterías (ronda dibujos v2, consenso 2–0) ----
    // El DoD se propone según la química al cambiar de modelo, salvo que
    // el usuario ya lo haya editado a mano (precedente: comuna → HSP).
    let dodEditado = false;
    function datosBateriaElegida() {
      const M = window.MedidasSolar;
      if (!M || !M.bateriasEstandar) throw new Error('Catálogo de baterías no disponible.');
      const id = String(estado.bateria).trim();
      if (id === 'OTRA') {
        const marca = String(estado.bateriaManualMarca || '').trim();
        return {
          id: 'OTRA',
          modelo: marca === '' ? 'Batería manual' : marca,
          quimica: estado.bateriaManualQuimica || 'litio',
          voltaje: num(estado.bateriaManualVoltaje),
          clase: num(estado.bateriaManualClase),
          ah: num(estado.bateriaManualAh),
          energiaWh: num(estado.bateriaManualVoltaje) * num(estado.bateriaManualAh),
          manual: true,
        };
      }
      const lista = M.bateriasEstandar();
      const b = lista.find((x) => x.id === id);
      if (!b) throw new Error('Modelo de batería no reconocido.');
      return {
        id: b.id, modelo: b.modelo, quimica: b.quimica,
        voltaje: b.voltaje, clase: b.clase, ah: b.ah,
        energiaWh: b.energiaWh, manual: false,
      };
    }
    function syncBaterias() {
      const activa = !!estado.incluirBaterias;
      const det = $('solar-baterias');
      if (det) det.hidden = !activa;
      const manual = $('solar-bateria-manual-wrap');
      if (manual) manual.hidden = String(estado.bateria).trim() !== 'OTRA';
    }
    function proponerBateria() {
      // Al cambiar de modelo: DoD según química (si no se editó a mano) y
      // tensión del sistema propuesta (clase; 12 V → 48 V por defecto).
      try {
        const b = datosBateriaElegida();
        const M = window.MedidasSolar;
        if (!dodEditado && M && M.dodPorQuimica) {
          const dod = M.dodPorQuimica(b.quimica);
          estado.dod = String(dod);
          const dodEl = $('solar-dod');
          if (dodEl) dodEl.value = String(dod);
        }
        if (!b.manual) {
          const propuesto = b.clase === 12 ? 48 : b.clase;
          estado.voltajeSistema = String(propuesto);
          const vsEl = $('solar-voltaje-sistema');
          if (vsEl) vsEl.value = String(propuesto);
        }
      } catch (e) { /* modelo manual incompleto: no se propone nada */ }
    }
    function calcularBateria(d) {
      if (!estado.incluirBaterias) return null;
      const b = datosBateriaElegida();
      const r = api.dimensionarBaterias({
        consumoMensualKwh: num(estado.consumo),
        diasAutonomia: num(estado.autonomia),
        dod: num(estado.dod) / 100,
        eficiencia: api.EFICIENCIA_INVERSOR,
        voltajeSistema: num(estado.voltajeSistema),
        voltajeUnidad: b.voltaje,
        voltajeClase: b.clase,
        ahUnidad: b.ah,
        energiaNominalUnidadWh: b.energiaWh,
      });
      return {
        modelo: b.modelo, quimica: b.quimica, manual: b.manual,
        voltajeUnidad: b.voltaje, voltajeSistema: r.voltajeSistema,
        ahUnidad: b.ah, total: r.total, configuracion: r.configuracion,
        enSerie: r.enSerie, ramas: r.ramas,
        bancoNominalWh: r.bancoNominalWh, ahRequeridos: r.ahRequeridos,
        energiaNominalInstaladaWh: r.energiaNominalInstaladaWh,
        energiaUtilWh: r.energiaUtilWh,
        autonomiaRealDias: r.autonomiaRealDias,
        diasAutonomia: r.diasAutonomia, dod: r.dod,
        energiaDiariaWh: r.energiaDiariaWh,
      };
    }
    function calcularInversor(d) {
      const picoRaw = String(estado.cargaPico === undefined ? '' : estado.cargaPico).trim();
      const picoKw = picoRaw === '' ? null : num(estado.cargaPico) / 1000;
      return api.estimarInversor(d.potenciaKWp, {
        cargaPicoKw: picoKw,
        conBaterias: !!estado.incluirBaterias,
      });
    }

    // ---- Render ----
    let ultimoResultado = null;
    let ultimoValido = false;
    let ultimoTexto = '';

    // ---- Cantidad elegida (ronda v3, 6 dic 2026; metodo §7) ----
    // elegidosManual = null → la elegida sigue a la calculada; con valor,
    // la elección manual se conserva aunque cambie el consumo (con aviso).
    // El stepper NO lleva data-estado: no alimenta el motor directamente.
    const MAX_ELEGIDOS = 200;
    let elegidosManual = null;
    let ultimoRecorte = null;
    function elegidosActual() {
      if (elegidosManual !== null) return elegidosManual;
      return ultimoResultado && ultimoResultado.panelesCalculados ? ultimoResultado.panelesCalculados : 5;
    }
    function renderElegidos(dVista, d) {
      const wrap = $('solar-elegidos');
      if (!wrap || !dVista) return;
      wrap.hidden = false;
      const nec = $('solar-elegidos-necesarios');
      if (nec) nec.innerHTML = 'Según tu consumo, necesitas <strong>' + api.textoPaneles(d.paneles) + '</strong>.';
      const campo = $('solar-elegidos-campo');
      if (campo && document.activeElement !== campo) campo.value = String(dVista.paneles);
      const reset = $('solar-elegidos-reset');
      if (reset) reset.hidden = !(elegidosManual !== null && elegidosManual !== d.paneles);
      const aviso = $('solar-elegidos-aviso');
      if (aviso) {
        if (ultimoRecorte) {
          aviso.hidden = false;
          aviso.textContent = ultimoRecorte;
          ultimoRecorte = null;
        } else if (elegidosManual !== null && elegidosManual !== d.paneles) {
          aviso.hidden = false;
          // Frente 2 (8 dic 2026, residual «se necesitan 1.»): singular
          // y plural. «Se necesitan 1 panel» y «usan los 1 que elegiste»
          // eran incorrectos. Se usa api.textoPaneles (que ya resuelve
          // «1 panel» / «N paneles», B3b) y el verbo concuerda.
          aviso.textContent = 'Elegiste ' + api.textoPaneles(elegidosManual) + ', pero con este consumo ' + (d.paneles === 1 ? 'se necesita ' + api.textoPaneles(d.paneles) : 'se necesitan ' + api.textoPaneles(d.paneles)) + '. El resultado y el dibujo ' + (elegidosManual === 1 ? 'usa el panel que elegiste.' : 'usan los ' + elegidosManual + ' que elegiste.');
        } else {
          aviso.hidden = true;
          aviso.textContent = '';
        }
      }
      const cob = $('solar-elegidos-cobertura');
      if (cob) {
        // Menos paneles que lo necesario NO es un error: mensaje de
        // cobertura en tono neutro (nunca rojo).
        if (dVista.deficit > 0) {
          cob.hidden = false;
          cob.textContent = 'Con ' + api.textoPaneles(dVista.paneles) + ', generarías aproximadamente ' + fmt1(dVista.generacionMensual) + ' kWh al mes. Son ' + fmt1(dVista.deficit) + ' kWh menos que tu consumo mensual.';
        } else if (elegidosManual !== null && elegidosManual > d.paneles) {
          cob.hidden = false;
          cob.textContent = 'Con ' + api.textoPaneles(dVista.paneles) + ', generarías aproximadamente ' + fmt1(dVista.generacionMensual) + ' kWh al mes, ' + fmt1(dVista.generacionMensual - d.consumo) + ' kWh más que tu consumo mensual.';
        } else {
          cob.hidden = true;
          cob.textContent = '';
        }
      }
    }

    // ---- Medidas del techo y cabida (ronda v3, 6 dic 2026; metodo §8) ----
    function modoTecho() {
      const r = document.querySelector('input[name="solar-techo-modo"]:checked');
      return r ? r.value : 'dimensiones';
    }
    function cabidaGeometria() {
      if (modoTecho() !== 'dimensiones') return null;
      const anchoEl = $('solar-techo-ancho');
      const largoEl = $('solar-techo-largo');
      const ancho = anchoEl ? num(anchoEl.value) : NaN;
      const largo = largoEl ? num(largoEl.value) : NaN;
      if (!(ancho > 0) || !(largo > 0)) return null;
      const g = api.panelesQueCabenGeometria(ancho, largo);
      return g ? { ancho: ancho, largo: largo, caben: g.caben } : null;
    }
    function renderTecho(dVista) {
      const linea = $('solar-techo-cabida');
      if (!linea) return;
      const geo = cabidaGeometria();
      if (geo) {
        linea.hidden = false;
        // Ronda 2, ítem 12: indicador visual cuando la cabida por
        // geometría es menor que los paneles elegidos (sin umbral nuevo:
        // la comparación es caben < elegidos).
        linea.classList.toggle('cabida-insuficiente', !!(dVista && geo.caben < dVista.paneles));
        if (dVista && geo.caben < dVista.paneles) {
          var deficit = dVista.paneles - geo.caben;
          linea.textContent = 'Elegiste ' + api.textoPaneles(dVista.paneles) + '. Con estas medidas y los supuestos indicados, estimamos espacio para ' + api.textoPaneles(geo.caben) + '. ' + (deficit === 1 ? 'Quedaría 1 panel sin espacio estimado.' : 'Quedarían ' + deficit + ' paneles sin espacio estimado.');
        } else if (dVista) {
          linea.textContent = 'Con estas medidas estimamos espacio para ' + api.textoPaneles(geo.caben) + '; ' + (dVista.paneles === 1 ? 'el panel que elegiste cabe.' : 'los ' + dVista.paneles + ' que elegiste caben.');
        } else {
          linea.textContent = 'Con estas medidas estimamos espacio para ' + api.textoPaneles(geo.caben) + '.';
        }
        return;
      }
      // Modo área: la cabida por área vive en el motor (d.panelesQueCaben)
      // y su advertencia sale en las advertencias del resultado.
      linea.hidden = true;
      linea.classList.remove('cabida-insuficiente');
      linea.textContent = '';
    }

    // Enlace de un valor del resultado a su campo de origen (aclaración
    // del usuario, 5 dic 2026): cada dato va en negrita y es cliqueable;
    // al clicar lleva directo al campo donde se puso ese valor, con foco
    // visible. Los valores calculados enlazan a su paso en «Método,
    // fórmula y supuestos». «Copiar resultado» copia texto plano.
    function enlaceValor(href, texto, destino) {
      return '<a href="' + href + '" class="resultado-enlace" aria-label="' + texto + ': ir a ' + destino + '">' + texto + '</a>';
    }

    function renderResultado(d) {
      let html = '<p><strong>' + d.frase + '</strong></p>';
      // Punto 5 (auditoría continua r2, 6 dic 2026): el resultado principal
      // dice visiblemente con qué supuesto se calculó (margen activado o
      // no) y cuántos paneles serían con el otro supuesto. La frase del
      // motor no se toca (tests S1–S10 la fijan exacta); esta línea es
      // solo presentación en la UI.
      // Corrección 10 dic 2026 (auditoría S8): el motor devuelve
      // hspEfectiva y kwhPorPanelConMargen «aplicados»: con el margen
      // desactivado valen lo mismo que sin margen (HSP 5,73 y 75,6
      // kWh/mes), así que la comparación «con margen» mostraba los
      // valores sin margen (4 paneles). La comparación se calcula
      // siempre con el margen aplicado, en ambas ramas, con la
      // constante y la fórmula del motor (no se toca el motor, ni
      // ninguna cifra ni fórmula de la casa).
      const hspConMargen = d.hsp * api.MARGEN_HSP;
      const kwhConMargen = api.generacionPorPanel(d.potenciaW, hspConMargen, d.pr);
      const sinMargen = Math.ceil(d.consumo / d.kwhPorPanelSinMargen);
      const conMargen = Math.ceil(d.consumo / kwhConMargen);
      // Frente 2 (8 dic 2026, residual «se necesitan 1.»): singular y
      // plural en los dos supuestos. «Se necesitan 1 panel», «sin margen
      // serían 1» y «con margen serían 1 panel» eran incorrectos. Se usa
      // api.textoPaneles (B3b) y el verbo concuerda.
      html += d.margen
        ? '<p class="campo-ayuda">Supuesto aplicado: margen de seguridad activado (HSP × 0,92: ' + fmt1(d.hsp) + ' → ' + fmt1(hspConMargen) + '). Con este supuesto ' + (conMargen === 1 ? 'se necesita ' + api.textoPaneles(conMargen) : 'se necesitan ' + api.textoPaneles(conMargen)) + '; sin margen ' + (sinMargen === 1 ? 'sería ' + api.textoPaneles(sinMargen) : 'serían ' + api.textoPaneles(sinMargen)) + '.</p>'
        : '<p class="campo-ayuda">Supuesto aplicado: sin margen de seguridad (HSP ' + fmt1(d.hsp) + '). Con margen ' + (conMargen === 1 ? 'sería ' + api.textoPaneles(conMargen) : 'serían ' + api.textoPaneles(conMargen)) + '.</p>';
      html += '<p>Para un consumo de ' + enlaceValor('#solar-consumo', fmtEntero(num(estado.consumo)) + ' kWh al mes', 'cambiar el consumo mensual') + ' en ' + enlaceValor('#solar-comuna', nombreComuna(estado.comuna), 'cambiar la comuna') + ', la estimación es:</p>';
      html += '<ul class="resultado-lista">';
      // Punto 10 (auditoría continua 6 dic 2026): «kWp» y «on-grid» se
      // explican en su primera aparición (la lista del resultado).
      html += '<li><strong>Paneles:</strong> ' + enlaceValor('#solar-formula-titulo', api.textoPaneles(d.paneles), 'ver el cálculo de paneles') + ' de ' + enlaceValor('#solar-potencia', fmtV(d.potenciaW) + ' W', 'cambiar la potencia del panel') + ', con ' + enlaceValor('#solar-formula-titulo', fmt2(d.potenciaKWp) + ' kWp', 'ver el cálculo de la potencia instalada') + ' (kilovatios pico: la potencia máxima del conjunto) de potencia instalada.</li>';
      html += '<li><strong>Techo:</strong> ' + enlaceValor('#solar-formula-titulo', d.techoNecesario + ' m²', 'ver el cálculo del techo') + ' aproximadamente.</li>';
      const inv = d.inversor;
      const invTxt = inv.escalonKw !== null ? 'unos ' + fmtV(inv.escalonKw) + ' kW' : 'unos ' + fmt1(inv.referenciaKw) + ' kW';
      const invTipo = inv.tipo === 'hibrido' ? 'híbrido' : 'on-grid: conectado a la red, sin baterías';
      html += '<li><strong>Inversor:</strong> ' + enlaceValor('#solar-formula-inversor', invTxt, 'ver el cálculo del inversor') + ' (' + enlaceValor('#solar-formula-inversor', invTipo, 'ver el tipo de inversor') + ') como referencia inicial.</li>';
      if (d.bateria && !d.bateria.error) {
        const b = d.bateria;
        html += '<li><strong>Baterías:</strong> ' + enlaceValor('#solar-formula-baterias', b.total + ' baterías', 'ver el cálculo de baterías') + ' ' + enlaceValor('#solar-bateria', b.modelo, 'cambiar el modelo de batería') + ' (' + enlaceValor('#solar-voltaje-sistema', b.voltajeSistema + ' V', 'cambiar la tensión del sistema') + ', ' + enlaceValor('#solar-bateria', b.ahUnidad + ' Ah', 'cambiar el modelo de batería') + '), en ' + enlaceValor('#solar-formula-baterias', b.enSerie + ' serie × ' + b.ramas + ' en paralelo', 'ver la configuración serie-paralelo') + '; aproximadamente ' + enlaceValor('#solar-formula-baterias', fmt2(b.autonomiaRealDias) + ' días', 'ver la autonomía estimada') + ' de autonomía.</li>';
      } else if (d.bateria && d.bateria.error) {
        html += '<li><strong>Baterías:</strong> ' + d.bateria.error + '</li>';
      }
      html += '</ul>';
      html += '<p class="campo-ayuda">Cada valor en negrita es un enlace a su campo: toca uno para corregirlo.</p>';
      if (d.margen) {
        html += '<p>Generación por panel: <strong>' + fmt1(d.kwhPorPanelSinMargen) + ' kWh/mes</strong> sin margen; <strong>' + fmt1(kwhConMargen) + ' kWh/mes</strong> con margen (HSP efectiva ' + fmt1(hspConMargen) + ').</p>';
      } else {
        html += '<p>Generación por panel: <strong>' + fmt1(d.kwhPorPanelSinMargen) + ' kWh/mes</strong> sin margen (con margen serían ' + fmt1(kwhConMargen) + ' kWh/mes, HSP efectiva ' + fmt1(hspConMargen) + ').</p>';
      }
      html += '<p>Potencia instalada: ' + enlaceValor('#solar-formula-titulo', fmt2(d.potenciaKWp) + ' kWp', 'ver el cálculo de la potencia instalada') + '. Techo necesario: ' + enlaceValor('#solar-formula-titulo', d.techoNecesario + ' m²', 'ver el cálculo del techo') + '.</p>';
      const aclaracion = d.aclaracionGeneracion.charAt(0).toUpperCase() + d.aclaracionGeneracion.slice(1);
      // Ronda 2, ítem 11b: la advertencia de orientación acompaña al
      // número (347,9 kWh/mes): si el techo no es norte o no se sabe, el
      // valor no se corrige solo. Se filtra de la lista de advertencias
      // para no decirlo dos veces.
      let notaOrientacion = '';
      if (d.orientacion === 'no lo sé') {
        notaOrientacion = ' No indicaste la orientación del techo: si no mira al norte, la generación real será menor que este número; el valor no se corrige solo.';
      } else if (d.orientacion !== 'norte') {
        notaOrientacion = ' Tu techo mira al ' + d.orientacion + ': la generación real será menor que este número; el valor no se corrige solo.';
      }
      html += '<p>Generación mensual estimada del sistema: ' + enlaceValor('#solar-formula-titulo', fmt1(d.generacionMensual) + ' kWh/mes', 'ver el cálculo de la generación') + '. ' + aclaracion + '.' + notaOrientacion + '</p>';
      if (d.estacional) {
        html += '<p>Rango estacional (Santiago): junio <strong>' + fmt1(d.estacional.junio) + ' kWh</strong>; enero <strong>' + fmt1(d.estacional.enero) + ' kWh</strong>; promedio anual <strong>' + fmt1(d.estacional.promedioAnual) + ' kWh/mes</strong>.</p>';
      } else {
        html += '<p>Para las horas de cada mes, consulta el Explorador Solar.</p>';
      }
      // Procedencia del consumo (auditoría 7 dic 2026): de dónde sale
      // el consumo que se usó, cuando no se escribió a mano.
      if (consumoProcedencia && consumoProcedencia.tipo === 'boletas') {
        html += '<p class="campo-ayuda">Consumo usado: promedio de ' + consumoProcedencia.meses + ' boleta' + (consumoProcedencia.meses === 1 ? '' : 's') + '.</p>';
      } else if (consumoProcedencia && consumoProcedencia.tipo === 'estacional') {
        html += '<p class="campo-ayuda">Consumo usado: promedio estacional (verano e invierno).</p>';
      } else if (consumoProcedencia && consumoProcedencia.tipo === 'artefactos') {
        html += '<p class="campo-ayuda">Consumo usado: estimado por artefactos.</p>';
      }
      // 347,9 vs 378,2 (auditoría 7 dic 2026): las dos cifras juntas, con
      // el supuesto de cada una. Con margen, la generación mensual es
      // menor (HSP × 0,92, supuesto prudente para dimensionar); el
      // promedio anual estacional no lleva ese margen (HSP oficial
      // completa). Sin margen, las dos cifras usan la misma HSP.
      if (d.estacional) {
        if (d.margen) {
          html += '<p>Dos cifras juntas, para no confundirlas: la generación mensual estimada de <strong>' + fmt1(d.generacionMensual) + ' kWh/mes</strong> lleva el margen (HSP × 0,92, un supuesto prudente para dimensionar: con menos sol del esperado, los paneles alcanzan igual); el promedio anual de <strong>' + fmt1(d.estacional.promedioAnual) + ' kWh/mes</strong> no lleva margen (HSP oficial completa, mes a mes). Por eso el promedio anual es mayor.</p>';
        } else {
          html += '<p>La generación mensual estimada de <strong>' + fmt1(d.generacionMensual) + ' kWh/mes</strong> y el promedio anual de <strong>' + fmt1(d.estacional.promedioAnual) + ' kWh/mes</strong> usan la misma HSP sin margen: la primera es el mes promedio, la segunda promedia enero y junio.</p>';
        }
      }
      out.innerHTML = html;
      if (advEl) {
        // La advertencia de orientación ya se muestra junto al número de
        // generación (arriba): se filtra de esta lista para no repetirla.
        // La de techo insuficiente lleva clase propia (ítem 12: indicador
        // visual, sin umbral nuevo: es la misma advertencia del motor).
        const visibles = d.advertencias.filter((a) => a !== api.TEXTO_ORIENTACION || notaOrientacion === '');
        if (visibles.length > 0) {
          advEl.hidden = false;
          advEl.innerHTML = visibles.map((a) => '<li' + (a.indexOf(api.TEXTO_TECHO_INSUFICIENTE) === 0 ? ' class="advertencia-alerta"' : '') + '>' + a.charAt(0).toUpperCase() + a.slice(1) + '.</li>').join('');
        } else {
          advEl.innerHTML = '';
          advEl.hidden = true;
        }
      }
      // Texto plano para «Copiar resultado» (sin enlaces ni marcas).
      let texto = d.frase + ' Para un consumo de ' + fmtEntero(num(estado.consumo)) + ' kWh al mes en ' + nombreComuna(estado.comuna) + ': paneles: ' + d.paneles + ' de ' + fmtV(d.potenciaW) + ' W (' + fmt2(d.potenciaKWp) + ' kWp); techo: ' + d.techoNecesario + ' m²; inversor: ' + invTxt + ' (' + invTipo + ').';
      if (d.bateria && !d.bateria.error) {
        const b = d.bateria;
        texto += ' Baterías: ' + b.total + ' ' + b.modelo + ' (' + b.voltajeSistema + ' V, ' + b.ahUnidad + ' Ah), en ' + b.enSerie + ' serie × ' + b.ramas + ' en paralelo; aproximadamente ' + fmt2(b.autonomiaRealDias) + ' días de autonomía.';
      }
      if (consumoProcedencia && consumoProcedencia.tipo === 'boletas') texto += ' Consumo usado: promedio de ' + consumoProcedencia.meses + ' boletas.';
      else if (consumoProcedencia && consumoProcedencia.tipo === 'estacional') texto += ' Consumo usado: promedio estacional (verano e invierno).';
      else if (consumoProcedencia && consumoProcedencia.tipo === 'artefactos') texto += ' Consumo usado: estimado por artefactos.';
      texto += ' Generación mensual estimada: ' + fmt1(d.generacionMensual) + ' kWh/mes.' + notaOrientacion;
      ultimoTexto = texto;
      ultimoValido = true;
      const impCuerpo = $('solar-impresion-cuerpo');
      if (impCuerpo) impCuerpo.textContent = texto;
      const impFecha = $('solar-impresion-fecha');
      if (impFecha) impFecha.textContent = new Date().toLocaleDateString('es-CL');
    }

    function renderMetodo(d) {
      const batEl = $('solar-formula-baterias');
      const invEl = $('solar-formula-inversor');
      if (batEl) {
        if (d.bateria && !d.bateria.error) {
          const b = d.bateria;
          batEl.innerHTML = '<strong>Baterías:</strong> consumo diario: ' + fmtEntero(num(estado.consumo)) + ' kWh/mes ÷ 30 = ' + fmt1(b.energiaDiariaWh / 1000) + ' kWh/día. Banco nominal necesario: ' + fmt1(b.energiaDiariaWh) + ' Wh/día × ' + fmtV(b.diasAutonomia) + ' día' + (b.diasAutonomia === 1 ? '' : 's') + ' ÷ (' + fmtV(Math.round(b.dod * 100)) + ' % × 0,90) = ' + fmt1(b.bancoNominalWh) + ' Wh. Capacidad necesaria: ' + fmt1(b.bancoNominalWh) + ' Wh ÷ ' + b.voltajeSistema + ' V = ' + fmt1(b.ahRequeridos) + ' Ah. Cada rama tiene ' + b.enSerie + ' batería' + (b.enSerie === 1 ? '' : 's') + ' de ' + b.ahUnidad + ' Ah. Se necesitan ' + b.ramas + ' ramas: ' + b.configuracion + ', ' + b.total + ' baterías en total. El banco suma ' + fmt1(b.energiaNominalInstaladaWh / 1000) + ' kWh nominales. Con ' + fmtV(Math.round(b.dod * 100)) + ' % de descarga y 90 % de eficiencia, entrega aproximadamente ' + fmt1(b.energiaUtilWh / 1000) + ' kWh: ' + fmt2(b.autonomiaRealDias) + ' días para este consumo. Esta es una estimación educativa; no comprueba corrientes máximas, BMS, compatibilidad, cableado, protecciones ni temperatura. La instalación debe realizarla un instalador autorizado SEC, con declaración TE4.';
        } else if (d.bateria && d.bateria.error) {
          batEl.innerHTML = '<strong>Baterías:</strong> ' + d.bateria.error;
        } else {
          batEl.innerHTML = '<strong>Baterías:</strong> sin dimensionar. Marca «Quiero agregar baterías» para estimar el banco.';
        }
      }
      if (invEl && d.inversor) {
        const inv = d.inversor;
        let t = '<strong>Inversor:</strong> ' + fmt2(inv.kwp) + ' kWp ÷ 1,2 = ' + fmt2(inv.porArregloKw) + ' kW, aproximadamente ' + fmt1(inv.porArregloKw) + ' kW';
        if (inv.porRespaldoKw !== null) {
          t += '; con carga máxima simultánea de ' + fmt1(num(estado.cargaPico)) + ' W, el respaldo necesitaría ' + fmt1(inv.porRespaldoKw) + ' kW';
        }
        if (inv.escalonKw !== null) {
          t += '; se toma el siguiente escalón comercial: ' + fmtV(inv.escalonKw) + ' kW (' + (inv.tipo === 'hibrido' ? 'híbrido, opción a estudiar con baterías' : 'on-grid') + ')';
        } else {
          t += '. ' + inv.notaEscalon;
        }
        t += '. Es una referencia educativa, no una selección de equipo.';
        invEl.innerHTML = t;
      }
      const presBat = $('solar-pres-baterias');
      if (presBat) presBat.hidden = !(d.bateria && !d.bateria.error);
    }

    // ---- Presupuesto solar (auditoría de precios 7 dic 2026) ----
    // Misma forma que el presupuesto de caída: cantidades y precios
    // editables, precios de referencia con su origen, total de materiales.
    // Mano de obra, despacho y tramitación TE4/SEC quedan fuera del total.
    const presSolar = { cantidades: {}, precios: {} };
    function entradasPresupuestoSolar(dVista) {
      const cantidades = {};
      for (const id of ['cable-solar', 'conectores-mc4', 'baterias']) {
        if (presSolar.cantidades[id] !== undefined) cantidades[id] = presSolar.cantidades[id];
      }
      const precios = {};
      for (const id of ['paneles', 'inversor', 'estructura', 'termomagnetico-ac', 'diferencial-ac', 'dps-dc', 'cable-solar', 'conectores-mc4', 'baterias', 'mano-obra', 'despacho', 'tramitacion-te4']) {
        if (presSolar.precios[id] !== undefined) precios[id] = presSolar.precios[id];
      }
      return {
        version: api.VERSION_PRESUPUESTO_SOLAR,
        paneles: dVista.paneles, potenciaKWp: dVista.potenciaKWp, potenciaW: dVista.potenciaW,
        precios: precios, cantidades: cantidades,
      };
    }
    function celdaSubtotalSolar(p) {
      if (p.estado === 'pendiente') return 'Pendiente';
      if (p.estado === 'cantidad-cero') return '$0';
      if (p.estado === 'precio-invalido') return 'Precio no válido';
      if (p.estado === 'sin-precio') return 'Sin precio';
      return '$' + p.subtotal.toLocaleString('es-CL');
    }
    function renderPresupuestoSolar(dVista, completo) {
      const cuerpo = $('solar-pres-cuerpo');
      const totalEl = $('solar-pres-total');
      const subEl = $('solar-pres-subtotal');
      const avisosEl = $('solar-pres-avisos');
      const resumenEl = $('solar-presupuesto-resumen');
      if (!cuerpo || !totalEl || !subEl) return;
      let est;
      try {
        est = api.calcularPresupuestoSolar(entradasPresupuestoSolar(dVista));
      } catch (e) {
        totalEl.textContent = 'Presupuesto no disponible: ' + e.message;
        subEl.textContent = '';
        const avisoCeroEl = $('solar-pres-aviso-cero');
        if (avisoCeroEl) { avisoCeroEl.hidden = true; avisoCeroEl.textContent = ''; }
        return;
      }
      if (completo) {
        let html = '';
        for (const p of est.estimate.partidas) {
          const editable = p.id === 'cable-solar' || p.id === 'conectores-mc4' || p.id === 'baterias';
          const cantInput = editable
            ? '<input type="number" min="0" step="1" inputmode="numeric" data-pres-cantidad="' + p.id + '" value="' + (p.cantidad === null ? '' : p.cantidad) + '" aria-label="Cantidad de ' + p.material + '" />'
            : (p.cantidad === null ? 'Pendiente' : fmtEntero(p.cantidad) + ' ' + p.unidad);
          const precioInput = '<input type="number" min="0" step="1" inputmode="numeric" data-pres-precio="' + p.id + '" value="' + (p.precioUnitario === null ? '' : p.precioUnitario) + '" aria-label="Precio unitario de ' + p.material + ' en pesos chilenos" />';
          const motivo = p.motivoSinPrecio ? '<br /><span class="meta">' + p.motivoSinPrecio + '</span>' : '';
          const notaRef = p.notaReferencia ? '<br /><span class="meta pres-nota-ref">' + p.notaReferencia + '</span>' : '';
          const fuera = !p.incluyeEnTotal ? '<br /><span class="meta">Fuera del total de materiales: se cotiza aparte.</span>' : '';
          const etiquetaPrecio = p.precioOrigen === 'referencia' && p.textoReferencia
            ? ' <span class="pres-referencia">' + p.textoReferencia + '</span>'
            : (p.precioOrigen === 'usuario' ? ' <span class="pres-editado">Editado por el usuario</span>' : '');
          html += '<tr data-partida="' + p.id + '"><td>' + p.material + '</td><td>' + p.especificacion + motivo + notaRef + fuera + '</td><td>' + cantInput + '</td><td>' + precioInput + etiquetaPrecio + '</td><td data-pres-subtotal="' + p.id + '">' + celdaSubtotalSolar(p) + '</td></tr>';
        }
        cuerpo.innerHTML = html;
      } else {
        for (const p of est.estimate.partidas) {
          const celda = cuerpo.querySelector('[data-pres-subtotal="' + p.id + '"]');
          if (celda) celda.textContent = celdaSubtotalSolar(p);
          const fila = cuerpo.querySelector('tr[data-partida="' + p.id + '"]');
          if (fila) {
            const precioCelda = fila.querySelector('[data-pres-precio]');
            const tagRef = fila.querySelector('.pres-referencia');
            const tagEd = fila.querySelector('.pres-editado');
            const ponerTag = (clase, texto) => {
              if (!precioCelda || !precioCelda.parentElement) return;
              const span = document.createElement('span');
              span.className = clase;
              span.textContent = texto;
              precioCelda.parentElement.appendChild(document.createTextNode(' '));
              precioCelda.parentElement.appendChild(span);
            };
            if (p.precioOrigen === 'referencia' && p.textoReferencia) {
              if (tagEd) tagEd.remove();
              if (tagRef) { if (tagRef.textContent !== p.textoReferencia) tagRef.textContent = p.textoReferencia; }
              else ponerTag('pres-referencia', p.textoReferencia);
            } else if (p.precioOrigen === 'usuario') {
              if (tagRef) tagRef.remove();
              if (!tagEd) ponerTag('pres-editado', 'Editado por el usuario');
            } else {
              if (tagRef) tagRef.remove();
              if (tagEd) tagEd.remove();
            }
            const notaEl = fila.querySelector('.pres-nota-ref');
            if (p.notaReferencia) {
              if (notaEl) { if (notaEl.textContent !== p.notaReferencia) notaEl.textContent = p.notaReferencia; }
              else {
                const celdas = fila.querySelectorAll('td');
                if (celdas.length > 1) {
                  celdas[1].appendChild(document.createElement('br'));
                  const span = document.createElement('span');
                  span.className = 'meta pres-nota-ref';
                  span.textContent = p.notaReferencia;
                  celdas[1].appendChild(span);
                }
              }
            } else if (notaEl) notaEl.remove();
          }
        }
      }
      totalEl.textContent = est.estimate.totalTexto;
      subEl.textContent = 'Subtotal de partidas con precio: $' + est.estimate.subtotalConPrecio.toLocaleString('es-CL') + '. No incluye mano de obra, despacho ni tramitación TE4/SEC.';
      // Ronda 2, ítem 12: aviso de precio $0 editado por el usuario (el
      // total NO cambia; solo se advierte junto al total).
      const avisoCeroEl = $('solar-pres-aviso-cero');
      if (avisoCeroEl) {
        const ceros = est.estimate.preciosEnCero || [];
        if (ceros.length > 0) {
          avisoCeroEl.hidden = false;
          avisoCeroEl.textContent = '$0 en ' + ceros.map((c) => c.material).join(', ') + ': si ya tienes el material, déjalo; si no, pon su precio.';
        } else {
          avisoCeroEl.hidden = true;
          avisoCeroEl.textContent = '';
        }
      }
      if (avisosEl) avisosEl.innerHTML = est.estimate.avisos.map((a) => '<p>' + a + '</p>').join('');
      if (resumenEl) {
        resumenEl.innerHTML = 'Presupuesto estimado: <strong>' + est.estimate.totalTexto + '</strong>. <a href="#solar-presupuesto">Ver el detalle de las partidas</a>.';
      }
    }
    function renderPresupuestoSolarError(mensaje) {
      const cuerpo = $('solar-pres-cuerpo');
      const totalEl = $('solar-pres-total');
      const subEl = $('solar-pres-subtotal');
      const resumenEl = $('solar-presupuesto-resumen');
      if (cuerpo) cuerpo.innerHTML = '';
      if (totalEl) totalEl.textContent = mensaje;
      if (subEl) subEl.textContent = '';
      const avisoCeroEl = $('solar-pres-aviso-cero');
      if (avisoCeroEl) { avisoCeroEl.hidden = true; avisoCeroEl.textContent = ''; }
      if (resumenEl) resumenEl.innerHTML = 'Presupuesto estimado: <strong>no disponible</strong>. <a href="#solar-presupuesto">Ver el detalle de las partidas</a>.';
    }

    function renderError(errores) {
      const primero = errores[0];
      // B3c (cacería de bugs, 8 dic 2026): varios mensajes ya terminan en
      // punto («…entre 0,70 y 0,90.») y el «.» de acá lo duplicaba
      // («0,90..»). Se quita el punto del mensaje antes de poner el final.
      out.innerHTML = '<p><strong>No se pudo calcular:</strong> ' + primero.etiqueta + ': ' + primero.mensaje.replace(/\.$/, '') + '.</p>';
      if (advEl) { advEl.innerHTML = ''; advEl.hidden = true; }
      ultimoTexto = '';
      ultimoValido = false;
    }

    // textoVoltajes ELIMINADO junto con renderFicha (punto 13): la misma
    // lógica vive ahora en solar-diagrama.js, que dibuja la ficha dentro
    // del popover.
    // renderFicha ELIMINADA (corrección auditoría continua 6 dic 2026,
    // punto 13): la ficha del panel vive ahora DENTRO del popover de la
    // casa (solar-diagrama.js, con el mismo cálculo de la parte por panel
    // —TOTAL entre paneles, 347,9 ÷ 5 = 69,6— y los voltajes de referencia).
    // El texto del área ya no dice «panel de referencia de 550 W» a secas
    // tras elegir 450 W (punto 10): dice que es el área supuesta del panel
    // de referencia, no la de tu panel elegido.
    function despachar(d) {
      document.dispatchEvent(new CustomEvent('solar:actualizado', { detail: d }));
    }

    // ---- Cálculo principal ----
    function calcular() {
      const errores = validar();
      mostrarErrores(errores);
      syncManuales();
      syncBaterias();
      if (errores.length > 0) {
        renderError(errores);
        ultimoResultado = null;
        const wrapElegidos = $('solar-elegidos');
        if (wrapElegidos) wrapElegidos.hidden = true;
        renderTecho(null);
        renderPresupuestoSolarError('Presupuesto no disponible: revisa los valores.');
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
        const wrapElegidos2 = $('solar-elegidos');
        if (wrapElegidos2) wrapElegidos2.hidden = true;
        renderTecho(null);
        renderPresupuestoSolarError('Presupuesto no disponible: revisa los valores.');
        despachar(null);
        anunciar('Revisa los valores: ' + e.message, false);
        return;
      }
      // Cantidad elegida (ronda v3, metodo §7): la vista usa la elegida;
      // el motor siempre trae los calculados. La elegida recalcula kWp,
      // techo, generación, estacional e inversor; NO cambia consumo,
      // cantidad calculada ni baterías.
      let dVista = d;
      if (elegidosManual !== null && elegidosManual !== d.paneles) {
        try {
          const der = api.derivarElegidos(d, elegidosManual);
          dVista = Object.assign({}, d, der, {
            frase: 'Elegiste ' + api.textoPaneles(elegidosManual) + ' de ' + d.potenciaW + ' W.',
          });
        } catch (e) { /* elegidos inválidos: se sigue lo calculado */ }
      } else {
        dVista = Object.assign({}, d, { panelesCalculados: d.paneles, deficit: 0 });
      }
      // Baterías e inversor (estimación educativa, aditiva; no tocan S1–S10).
      // Si el dimensionamiento de baterías falla (serie no entera, datos
      // manuales incompletos), los paneles y el inversor se muestran igual
      // y la línea de baterías informa el error (no se pierde el cálculo).
      try {
        dVista.bateria = calcularBateria(dVista);
      } catch (e) {
        dVista.bateria = { error: e.message };
      }
      try {
        dVista.inversor = calcularInversor(dVista);
      } catch (e) {
        dVista.inversor = { kwp: dVista.potenciaKWp, porArregloKw: dVista.potenciaKWp / 1.2, porRespaldoKw: null, referenciaKw: dVista.potenciaKWp / 1.2, escalonKw: null, tipo: estado.incluirBaterias ? 'hibrido' : 'on-grid', notaEscalon: 'No se pudo estimar el escalón comercial: ' + e.message };
      }
      // Cabida por geometría del techo (metodo §8): el dibujo dibuja solo
      // los que caben, sin achicarlos, y avisa cuántos quedan sin espacio.
      const geo = cabidaGeometria();
      dVista.cabenGeometria = geo ? geo.caben : null;
      ultimoResultado = dVista;
      renderResultado(dVista);
      // Ronda v4-opt, D8: el método vive en <details> plegado; se
      // renderiza BAJO DEMANDA al abrirlo, no en la carga. La ficha ya no
      // se renderiza aquí: vive en el popover (punto 13) y se alimenta
      // del 'solar:actualizado' que se despacha abajo.
      if (estaAbierto('solar-metodo')) renderMetodo(dVista);
      renderElegidos(dVista, d);
      renderTecho(dVista);
      renderPresupuestoSolar(dVista, estaAbierto('solar-presupuesto'));
      despachar(dVista);
      anunciar(dVista.frase + ' Potencia instalada: ' + fmt2(dVista.potenciaKWp) + ' kWp. Techo necesario: ' + dVista.techoNecesario + ' m².', false);
    }

    // ---- Eventos del formulario ----
    form.addEventListener('input', (ev) => {
      const el = ev.target;
      if (!el.dataset || el.dataset.estado === undefined) return;
      if (el.tagName === 'SELECT') return;
      const key = el.dataset.estado;
      estado[key] = el.type === 'checkbox' ? el.checked : el.value;
      if (key === 'dod') dodEditado = true;
      // Editar el consumo a mano limpia las boletas y lo estacional
      // (auditoría 7 dic 2026): el consumo manual ya no viene de ahí.
      if (key === 'consumo') {
        limpiarBoletas();
        limpiarEstacional();
        consumoProcedencia = null;
      }
      calcular();
    });
    form.addEventListener('change', (ev) => {
      const el = ev.target;
      if (!el.dataset || el.dataset.estado === undefined) return;
      const key = el.dataset.estado;
      estado[key] = el.type === 'checkbox' ? el.checked : el.value;
      if (key === 'comuna') aplicarComuna(el.value);
      if (key === 'bateria' || key === 'bateriaManualQuimica') proponerBateria();
      // Al marcar la casilla se despliegan los ajustes del banco (solo en
      // la transición; syncBaterias no toca 'open' para no reabrirlo en
      // cada cálculo si el usuario lo plegó a mano).
      if (key === 'incluirBaterias' && el.checked) {
        const det = $('solar-baterias');
        if (det) det.open = true;
      }
      calcular();
    });
    form.addEventListener('submit', (ev) => { ev.preventDefault(); calcular(); });
    // Rueda del mouse sobre un campo numérico enfocado (14 dic 2026):
    // Chrome cambia el valor al desplazar la página con el cursor sobre
    // el campo (verificado: consumo 300→284 con 16 pasos de rueda, sin
    // aviso). Se suelta el foco para que la página se desplace y el
    // valor escrito no se mueva solo.
    form.addEventListener('wheel', (ev) => {
      const el = ev.target;
      if (el && el.matches && el.matches('input[type="number"]') && document.activeElement === el) el.blur();
    }, { passive: true });


    // Enlaces de los valores del resultado (delegación): cada dato enlaza
    // a su campo de origen (o a su paso del método, si es calculado). Con
    // JS se abre el <details> que contiene el destino y se enfoca el campo
    // con foco visible; sin JS, el ancla nativa desplaza la página.
    const resultadoSec = $('resultado');
    if (resultadoSec) {
      resultadoSec.addEventListener('click', (ev) => {
        const a = ev.target.closest ? ev.target.closest('a.resultado-enlace') : null;
        if (!a) return;
        const href = a.getAttribute('href') || '';
        if (!href.startsWith('#')) return;
        const destino = document.getElementById(href.slice(1));
        if (!destino) return;
        ev.preventDefault();
        const det = destino.closest ? destino.closest('details') : null;
        if (det) det.open = true;
        destino.focus({ preventScroll: false });
        if (typeof destino.scrollIntoView === 'function') destino.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'center' });
      });
    }

    // Estimación por artefactos (sondeo §3 cambio 9): cada fila calcula
    // su kWh/mes (potencia × horas × días ÷ 1000); el total solo se usa al
    // pulsar «Usar este consumo» (nada se sustituye en silencio).
    const artCuerpo = $('solar-artefactos-cuerpo');
    const artTotal = $('solar-artefactos-total');
    function recalcularArtefactos() {
      if (!artCuerpo) return 0;
      let total = 0;
      for (const fila of artCuerpo.querySelectorAll('tr')) {
        const nums = fila.querySelectorAll('input[type="number"]');
        const celda = fila.querySelector('.art-kwh');
        if (nums.length < 3 || !celda) continue;
        const w = num(nums[0].value);
        const h = num(nums[1].value);
        const dias = num(nums[2].value);
        const kwh = (Number.isFinite(w) && Number.isFinite(h) && Number.isFinite(dias)) ? (w * h * dias / 1000) : 0;
        celda.textContent = fmt1(kwh);
        total += kwh;
      }
      if (artTotal) artTotal.textContent = fmt1(total) + ' kWh/mes';
      return total;
    }
    if (artCuerpo) {
      artCuerpo.addEventListener('input', () => { recalcularArtefactos(); });
    }
    const btnArtUsar = $('solar-artefactos-usar');
    if (btnArtUsar) {
      btnArtUsar.addEventListener('click', () => {
        const total = recalcularArtefactos();
        if (!(total > 0)) return;
        const consumoEl = $('solar-consumo');
        if (!consumoEl) return;
        consumoEl.value = String(Math.round(total * 10) / 10);
        estado.consumo = consumoEl.value;
        // El consumo ya no viene de boletas ni de lo estacional.
        limpiarBoletas();
        limpiarEstacional();
        consumoProcedencia = { tipo: 'artefactos' };
        calcular();
        consumoEl.focus();
      });
    }

    // Promedio de boletas y consumo estacional (auditoría 7 dic 2026).
    // Los dos campos NO llevan data-estado: alimentan el consumo, no el
    // motor. Al aplicar uno se limpia el otro, para que el consumo tenga
    // una sola procedencia visible en el resultado.
    function limpiarBoletas() {
      const b = $('solar-boletas'); if (b) b.value = '';
      const n = $('solar-boletas-promedio'); if (n) n.textContent = '';
    }
    function limpiarEstacional() {
      const v = $('solar-consumo-verano'); if (v) v.value = '';
      const i = $('solar-consumo-invierno'); if (i) i.value = '';
      const n = $('solar-estacional-promedio'); if (n) n.textContent = '';
    }
    // Promedio de boletas: varios consumos mensuales separados por punto
    // y coma o salto de línea; la coma es SOLO decimal (312,5 = 312,5).
    // Ronda 2, ítem 11a: «300, 280» ya NO se lee como dos boletas
    // (antes la coma separaba y 300,280 se leía como 300,28).
    // El promedio alimenta el consumo y la nota dice cuántos meses se
    // usaron. Un valor no válido solo se informa en la nota, sin tocar
    // el consumo.
    const boletasEl = $('solar-boletas');
    const boletasNota = $('solar-boletas-promedio');
    function aplicarBoletas() {
      if (!boletasEl) return;
      const texto = boletasEl.value;
      if (String(texto).trim() === '') {
        if (boletasNota) boletasNota.textContent = '';
        if (consumoProcedencia && consumoProcedencia.tipo === 'boletas') consumoProcedencia = null;
        return;
      }
      let prom = null;
      try {
        prom = api.promedioBoletas(texto);
      } catch (e) {
        if (boletasNota) boletasNota.textContent = e.message;
        return;
      }
      if (!prom) {
        if (boletasNota) boletasNota.textContent = '';
        if (consumoProcedencia && consumoProcedencia.tipo === 'boletas') consumoProcedencia = null;
        return;
      }
      const consumoEl = $('solar-consumo');
      const valor = String(prom.promedio);
      if (consumoEl) consumoEl.value = valor;
      estado.consumo = valor;
      consumoProcedencia = { tipo: 'boletas', meses: prom.meses };
      if (boletasNota) boletasNota.textContent = 'Promedio de ' + prom.meses + ' boleta' + (prom.meses === 1 ? '' : 's') + ': ' + fmt1(prom.promedio) + ' kWh/mes.';
      limpiarEstacional();
      calcular();
    }
    if (boletasEl) boletasEl.addEventListener('input', aplicarBoletas);
    // Consumo estacional opcional: un mes de verano y uno de invierno
    // que promedian en el consumo mensual. Con uno solo no hay promedio:
    // la nota lo dice y no se aplica nada.
    function aplicarEstacional() {
      const vEl = $('solar-consumo-verano');
      const iEl = $('solar-consumo-invierno');
      const nota = $('solar-estacional-promedio');
      if (!vEl || !iEl) return;
      const v = vEl.value;
      const i = iEl.value;
      if (String(v).trim() === '' && String(i).trim() === '') {
        if (nota) nota.textContent = '';
        if (consumoProcedencia && consumoProcedencia.tipo === 'estacional') consumoProcedencia = null;
        return;
      }
      if (String(v).trim() === '' || String(i).trim() === '') {
        if (nota) nota.textContent = 'Escribe los dos valores (verano e invierno) para promediarlos.';
        return;
      }
      let prom = null;
      try {
        prom = api.promedioEstacional(v, i);
      } catch (e) {
        if (nota) nota.textContent = e.message;
        return;
      }
      const consumoEl = $('solar-consumo');
      const valor = String(prom.promedio);
      if (consumoEl) consumoEl.value = valor;
      estado.consumo = valor;
      consumoProcedencia = { tipo: 'estacional' };
      if (nota) nota.textContent = 'Promedio estacional: (' + fmt1(prom.verano) + ' + ' + fmt1(prom.invierno) + ') ÷ 2 = ' + fmt1(prom.promedio) + ' kWh/mes.';
      limpiarBoletas();
      calcular();
    }
    const veranoEl = $('solar-consumo-verano');
    if (veranoEl) veranoEl.addEventListener('input', aplicarEstacional);
    const inviernoEl = $('solar-consumo-invierno');
    if (inviernoEl) inviernoEl.addEventListener('input', aplicarEstacional);

    // Editor de la ficha + escucha de 'solar:panel-seleccionado'
    // ELIMINADOS (corrección auditoría continua 6 dic 2026, punto 13):
    // la ficha y su editor vivían en el <details id="solar-ficha">, que
    // se quitó del HTML. El único editor de paneles es ahora el popover
    // de la casa (solar-diagrama.js), que escribe en los mismos campos
    // canónicos por su propio camino y dibuja la ficha dentro del
    // popover con el último 'solar:actualizado'.

    // ---- Botones ----
    // Botón con el resultado («Ver resultado» / «Calcular mis paneles
    // solares ↓») OMITIDO el 9 dic 2026 (decisión de diseño del equipo;
    // F1.2 provisional, sin prueba con personas antes del 19 dic 2026).
    // La validación no se pierde: calcular() —que corre en cada input—
    // ya llama a validar() + mostrarErrores(), así que los errores se
    // ven junto al campo al escribir, sin botón que los dispare.

    const btnCopiar = $('solar-copiar');
    if (btnCopiar) {
      btnCopiar.addEventListener('click', async () => {
        if (!ultimoValido || !ultimoTexto) {
          btnCopiar.textContent = 'Nada que copiar: revisa los valores';
          setTimeout(() => { btnCopiar.textContent = 'Copiar mi resultado'; }, 3000);
          return;
        }
        let ok = false;
        try {
          await navigator.clipboard.writeText(ultimoTexto + '\n\nCalculado en CABLE VIVO: ' + window.location.href.split('#')[0]);
          ok = true;
        } catch (e) {
          try {
            const ta = document.createElement('textarea');
            ta.value = ultimoTexto + '\n\nCalculado en CABLE VIVO: ' + window.location.href.split('#')[0];
            document.body.appendChild(ta);
            ta.select();
            ok = document.execCommand('copy');
            document.body.removeChild(ta);
          } catch (e2) { ok = false; }
        }
        btnCopiar.textContent = ok ? 'Copiado ✓' : 'No se pudo copiar: selecciona el resultado y cópialo a mano';
        setTimeout(() => { btnCopiar.textContent = 'Copiar mi resultado'; }, ok ? 2000 : 4000);
      });
    }

    const btnImprimirSolar = $('solar-imprimir');
    const avisoImprimirSolar = $('solar-imprimir-aviso');
    if (btnImprimirSolar) {
      btnImprimirSolar.addEventListener('click', () => {
        const errores = validar();
        mostrarErrores(errores);
        if (errores.length > 0 || !ultimoValido) {
          if (avisoImprimirSolar) {
            avisoImprimirSolar.textContent = 'Corrige los valores indicados antes de imprimir: ' + (errores[0] ? errores[0].etiqueta + ': ' + errores[0].mensaje : 'revisa los valores.');
            avisoImprimirSolar.hidden = false;
          }
          if (errores[0]) { const campo = $(errores[0].inputId); if (campo) campo.focus(); }
          return;
        }
        if (avisoImprimirSolar) avisoImprimirSolar.hidden = true;
        const impFecha = $('solar-impresion-fecha');
        if (impFecha) impFecha.textContent = new Date().toLocaleDateString('es-CL');
        window.print();
      });
    }

    // Mensaje para enviar el resultado al instalador (ronda 2, ítem
    // 11e): el texto plano del resultado, los datos ingresados y el
    // espacio para el síntoma. El correo va a contacto@cablevivo.cl y
    // el WhatsApp al +56 9 4033 8277 (wa.me/56940338277), espejo del
    // botón de correo de la calculadora de caída.
    function lineasMensajeSolar(d) {
      const lineas = [
        'Consulta desde CABLE VIVO — Calculadora solar',
        '',
        ultimoTexto,
        '',
        'Datos ingresados:',
        '- Consumo: ' + fmtEntero(num(estado.consumo)) + ' kWh/mes' + (consumoProcedencia && consumoProcedencia.tipo === 'boletas' ? ' (promedio de ' + consumoProcedencia.meses + ' boletas)' : ''),
        '- Comuna: ' + nombreComuna(estado.comuna),
        '- Orientación del techo: ' + (d.orientacion || estado.orientacion),
        '- Paneles: ' + d.paneles + ' de ' + fmtV(d.potenciaW) + ' W (' + fmt2(d.potenciaKWp) + ' kWp)',
        '',
        'Síntoma: [escribe aquí qué quieres lograr: por ejemplo, bajar la boleta, tener respaldo ante cortes, o qué te pasa con tu instalación actual]',
      ];
      return lineas;
    }

    const btnCorreoSolar = $('solar-correo');
    if (btnCorreoSolar) {
      btnCorreoSolar.addEventListener('click', () => {
        if (!ultimoValido || !ultimoTexto || !ultimoResultado) {
          btnCorreoSolar.textContent = 'Nada que enviar: revisa los valores';
          setTimeout(() => { btnCorreoSolar.textContent = 'Enviar por correo a contacto@cablevivo.cl'; }, 3000);
          return;
        }
        const lineas = lineasMensajeSolar(ultimoResultado);
        const asunto = 'Consulta por energía solar — CABLE VIVO';
        window.location.href = 'mailto:contacto@cablevivo.cl?subject=' + encodeURIComponent(asunto) + '&body=' + encodeURIComponent(lineas.join('\n'));
      });
    }

    const btnWhatsappSolar = $('solar-whatsapp');
    if (btnWhatsappSolar) {
      btnWhatsappSolar.addEventListener('click', () => {
        if (!ultimoValido || !ultimoTexto || !ultimoResultado) {
          btnWhatsappSolar.textContent = 'Nada que enviar: revisa los valores';
          setTimeout(() => { btnWhatsappSolar.textContent = 'Enviar por WhatsApp'; }, 3000);
          return;
        }
        const texto = lineasMensajeSolar(ultimoResultado).join('\n');
        window.open('https://wa.me/56940338277?text=' + encodeURIComponent(texto), '_blank', 'noopener');
      });
    }

    // Camino de cotización (auditoría monetización, 10 dic 2026): mismo
    // mensaje que los botones de arriba, con una primera línea que dice
    // que es una cotización. Reusa lineasMensajeSolar: resultado, datos
    // y síntoma; sin precios inventados y sin bloquear el resultado.
    // Embudo de leads (15 dic 2026): consentimiento explícito antes de
    // enviar y código de atribución CV-XXXXXX generado en el navegador
    // (uno por visita, para que WhatsApp y correo lleven el mismo).
    let codigoCotizacion = null;
    function obtenerCodigoCotizacion() {
      if (!codigoCotizacion) {
        const chars = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
        let sufijo = '';
        const buf = new Uint8Array(6);
        if (window.crypto && window.crypto.getRandomValues) {
          window.crypto.getRandomValues(buf);
          for (let i = 0; i < 6; i++) sufijo += chars[buf[i] % chars.length];
        } else {
          for (let i = 0; i < 6; i++) sufijo += chars[Math.floor(Math.random() * chars.length)];
        }
        codigoCotizacion = 'CV-' + sufijo;
      }
      return codigoCotizacion;
    }

    function consentimientoCotizacionOk() {
      const casilla = $('solar-cotizar-consentimiento');
      const aviso = $('solar-cotizar-aviso');
      if (casilla && !casilla.checked) {
        if (aviso) {
          aviso.textContent = 'Marca la casilla de consentimiento para enviar tu cotización: así autorizas que compartamos tu comuna, consumo y resultado con un instalador de tu zona.';
          aviso.hidden = false;
        }
        casilla.focus();
        return false;
      }
      if (aviso) aviso.hidden = true;
      return true;
    }

    function lineasMensajeCotizacion(d) {
      return [
        'Quiero pedir una cotización para instalar paneles solares en mi casa.',
        'Código de cotización: ' + obtenerCodigoCotizacion(),
        'Acepto que CABLE VIVO comparta mi comuna, consumo y resultado con un instalador de mi zona para cotizarme.',
        '',
      ].concat(lineasMensajeSolar(d));
    }

    const btnCotizarWhatsapp = $('solar-cotizar-whatsapp');
    if (btnCotizarWhatsapp) {
      btnCotizarWhatsapp.addEventListener('click', () => {
        if (!consentimientoCotizacionOk()) return;
        if (!ultimoValido || !ultimoTexto || !ultimoResultado) {
          btnCotizarWhatsapp.textContent = 'Nada que enviar: revisa los valores';
          setTimeout(() => { btnCotizarWhatsapp.textContent = 'Pedir cotización por WhatsApp'; }, 3000);
          return;
        }
        const texto = lineasMensajeCotizacion(ultimoResultado).join('\n');
        window.open('https://wa.me/56940338277?text=' + encodeURIComponent(texto), '_blank', 'noopener');
      });
    }

    const btnCotizarCorreo = $('solar-cotizar-correo');
    if (btnCotizarCorreo) {
      btnCotizarCorreo.addEventListener('click', () => {
        if (!consentimientoCotizacionOk()) return;
        if (!ultimoValido || !ultimoTexto || !ultimoResultado) {
          btnCotizarCorreo.textContent = 'Nada que enviar: revisa los valores';
          setTimeout(() => { btnCotizarCorreo.textContent = 'Pedir cotización por correo'; }, 3000);
          return;
        }
        const lineas = lineasMensajeCotizacion(ultimoResultado);
        const asunto = 'Cotización de instalación solar — CABLE VIVO';
        window.location.href = 'mailto:contacto@cablevivo.cl?subject=' + encodeURIComponent(asunto) + '&body=' + encodeURIComponent(lineas.join('\n'));
      });
    }

    // ---- Stepper de cantidad elegida (ronda v3, metodo §7) ----
    function fijarElegidos(n) {
      let recortado = null;
      if (!Number.isFinite(n)) n = elegidosActual();
      n = Math.trunc(n);
      if (n < 1) { n = 1; recortado = 'La cantidad mínima es 1 panel.'; }
      if (n > MAX_ELEGIDOS) { n = MAX_ELEGIDOS; recortado = 'La cantidad máxima es ' + MAX_ELEGIDOS + ' paneles.'; }
      elegidosManual = n;
      if (recortado) ultimoRecorte = recortado;
      calcular();
    }
    const btnElegidosMenos = $('solar-elegidos-menos');
    if (btnElegidosMenos) btnElegidosMenos.addEventListener('click', () => fijarElegidos(elegidosActual() - 1));
    const btnElegidosMas = $('solar-elegidos-mas');
    if (btnElegidosMas) btnElegidosMas.addEventListener('click', () => fijarElegidos(elegidosActual() + 1));
    const campoElegidos = $('solar-elegidos-campo');
    if (campoElegidos) campoElegidos.addEventListener('change', () => {
      const v = Math.trunc(num(campoElegidos.value));
      if (!Number.isFinite(v)) { campoElegidos.value = String(elegidosActual()); return; }
      fijarElegidos(v);
    });
    const btnElegidosReset = $('solar-elegidos-reset');
    if (btnElegidosReset) btnElegidosReset.addEventListener('click', () => { elegidosManual = null; calcular(); });

    // ---- Medidas del techo: modo y campos (ronda v3, metodo §8) ----
    // Los campos de ancho/largo NO llevan data-estado: alimentan solo la
    // cabida por geometría, no el motor. Al cambiar de modo se vacía el
    // dato del otro modo para que quede claro cuál se usa.
    const radiosTecho = document.querySelectorAll('input[name="solar-techo-modo"]');
    radiosTecho.forEach((r) => r.addEventListener('change', () => {
      const dims = $('solar-techo-dimensiones');
      const area = $('solar-techo-area');
      if (dims) dims.hidden = modoTecho() !== 'dimensiones';
      if (area) area.hidden = modoTecho() !== 'area';
      if (modoTecho() === 'dimensiones') {
        const techoEl = $('solar-techo');
        if (techoEl && techoEl.value !== '') {
          techoEl.value = '';
          techoEl.dispatchEvent(new Event('input', { bubbles: true }));
        }
      } else {
        const a = $('solar-techo-ancho'); if (a) a.value = '';
        const l = $('solar-techo-largo'); if (l) l.value = '';
      }
      calcular();
    }));
    const anchoEl = $('solar-techo-ancho');
    if (anchoEl) anchoEl.addEventListener('input', () => calcular());
    const largoEl = $('solar-techo-largo');
    if (largoEl) largoEl.addEventListener('input', () => calcular());

    aplicarComuna(estado.comuna || 'santiago');
    restaurarGuardado();
    // Ronda v4-opt, D8: render bajo demanda de lo plegado (método y ficha).
    function estaAbierto(id) {
      const el = $(id);
      return !!(el && el.open);
    }
    function alAbrir(id, fn) {
      const el = $(id);
      if (!el) return;
      el.addEventListener('toggle', () => {
        if (el.open && ultimoResultado) fn(ultimoResultado);
      });
    }
    alAbrir('solar-metodo', (d) => renderMetodo(d));
    alAbrir('solar-presupuesto', (d) => renderPresupuestoSolar(d, true));

    // Edición de cantidades y precios del presupuesto (delegación): no
    // recalcula lo solar, solo el presupuesto; sin saltos (las filas
    // mantienen su lugar, solo cambian el texto y el total).
    const presCuerpoSolar = $('solar-pres-cuerpo');
    if (presCuerpoSolar) {
      presCuerpoSolar.addEventListener('input', (ev) => {
        const el = ev.target;
        const idCant = el.getAttribute ? el.getAttribute('data-pres-cantidad') : null;
        const idPrecio = el.getAttribute ? el.getAttribute('data-pres-precio') : null;
        if (idCant) presSolar.cantidades[idCant] = el.value;
        if (idPrecio) presSolar.precios[idPrecio] = el.value;
        if ((idCant || idPrecio) && ultimoResultado) renderPresupuestoSolar(ultimoResultado, false);
      });
    }
    // La casa carga diferida y se pierde el primer 'solar:actualizado'
    // (corrección auditoría continua 6 dic 2026, punto 13): al pedirlo,
    // se re-despacha el último resultado vigente. Si aún no hay cálculo,
    // despachar(null) es inofensivo: el calcular() posterior despacha el
    // resultado real.
    document.addEventListener('solar:pedir-actualizado', () => despachar(ultimoResultado));
    calcular();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
