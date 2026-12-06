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
      // Baterías: solo se validan con «Quiero agregar baterías» marcado.
      { key: 'autonomia', inputId: 'solar-autonomia', etiqueta: 'Días de autonomía', validar: (e) => { if (!e.incluirBaterias) return null; const a = num(e.autonomia); return (!Number.isFinite(a) || a < 0.5 || a > 5) ? 'La autonomía debe estar entre 0,5 y 5 días.' : null; } },
      { key: 'dod', inputId: 'solar-dod', etiqueta: 'Profundidad de descarga', validar: (e) => { if (!e.incluirBaterias) return null; const d = num(e.dod); return (!Number.isFinite(d) || d < 20 || d > 90) ? 'La profundidad de descarga debe estar entre 20 y 90 %.' : null; } },
      { key: 'bateriaManualVoltaje', inputId: 'solar-bateria-manual-voltaje', etiqueta: 'Tensión manual de la batería', validar: (e) => (e.incluirBaterias && String(e.bateria).trim() === 'OTRA' && !(num(e.bateriaManualVoltaje) > 0)) ? 'La tensión de la batería debe ser mayor que 0 V.' : null },
      { key: 'bateriaManualAh', inputId: 'solar-bateria-manual-ah', etiqueta: 'Capacidad manual de la batería', validar: (e) => (e.incluirBaterias && String(e.bateria).trim() === 'OTRA' && !(num(e.bateriaManualAh) > 0)) ? 'La capacidad de la batería debe ser mayor que 0 Ah.' : null },
      { key: 'voltajeSistema', inputId: 'solar-voltaje-sistema', etiqueta: 'Tensión del sistema', validar: (e) => { if (!e.incluirBaterias) return null; const v = num(e.voltajeSistema); return ([12, 24, 48].indexOf(v) === -1) ? 'La tensión del sistema debe ser 12, 24 o 48 V.' : null; } },
      { key: 'cargaPico', inputId: 'solar-carga-pico', etiqueta: 'Carga máxima simultánea', validar: (e) => (String(e.cargaPico === undefined ? '' : e.cargaPico).trim() !== '' && !(num(e.cargaPico) > 0)) ? 'La carga máxima simultánea debe ser mayor que 0 W.' : null },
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
    let panelSeleccionado = 1;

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
      if (nec) nec.innerHTML = 'Según tu consumo, necesitas <strong>' + d.paneles + ' paneles</strong>.';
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
          aviso.textContent = 'Elegiste ' + elegidosManual + ' paneles, pero con este consumo se necesitan ' + d.paneles + '. El resultado y el dibujo usan los ' + elegidosManual + ' que elegiste.';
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
          cob.textContent = 'Con ' + dVista.paneles + ' paneles, generarías aproximadamente ' + fmt1(dVista.generacionMensual) + ' kWh al mes. Son ' + fmt1(dVista.deficit) + ' kWh menos que tu consumo mensual.';
        } else if (elegidosManual !== null && elegidosManual > d.paneles) {
          cob.hidden = false;
          cob.textContent = 'Con ' + dVista.paneles + ' paneles, generarías aproximadamente ' + fmt1(dVista.generacionMensual) + ' kWh al mes, ' + fmt1(dVista.generacionMensual - d.consumo) + ' kWh más que tu consumo mensual.';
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
        if (dVista && geo.caben < dVista.paneles) {
          var deficit = dVista.paneles - geo.caben;
          linea.textContent = 'Elegiste ' + dVista.paneles + ' paneles. Con estas medidas y los supuestos indicados, estimamos espacio para ' + geo.caben + '. ' + (deficit === 1 ? 'Quedaría 1 panel sin espacio estimado.' : 'Quedarían ' + deficit + ' paneles sin espacio estimado.');
        } else if (dVista) {
          linea.textContent = 'Con estas medidas estimamos espacio para ' + geo.caben + ' paneles; los ' + dVista.paneles + ' que elegiste caben.';
        } else {
          linea.textContent = 'Con estas medidas estimamos espacio para ' + geo.caben + ' paneles.';
        }
        return;
      }
      // Modo área: la cabida por área vive en el motor (d.panelesQueCaben)
      // y su advertencia sale en las advertencias del resultado.
      linea.hidden = true;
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
      html += '<p>Para un consumo de ' + enlaceValor('#solar-consumo', fmtEntero(num(estado.consumo)) + ' kWh al mes', 'cambiar el consumo mensual') + ' en ' + enlaceValor('#solar-comuna', nombreComuna(estado.comuna), 'cambiar la comuna') + ', la estimación es:</p>';
      html += '<ul class="resultado-lista">';
      html += '<li><strong>Paneles:</strong> ' + enlaceValor('#solar-formula-titulo', d.paneles + ' paneles', 'ver el cálculo de paneles') + ' de ' + enlaceValor('#solar-potencia', fmtV(d.potenciaW) + ' W', 'cambiar la potencia del panel') + ', con ' + enlaceValor('#solar-formula-titulo', fmt2(d.potenciaKWp) + ' kWp', 'ver el cálculo de la potencia instalada') + ' de potencia instalada.</li>';
      html += '<li><strong>Techo:</strong> ' + enlaceValor('#solar-formula-titulo', d.techoNecesario + ' m²', 'ver el cálculo del techo') + ' aproximadamente.</li>';
      const inv = d.inversor;
      const invTxt = inv.escalonKw !== null ? 'unos ' + fmtV(inv.escalonKw) + ' kW' : 'unos ' + fmt1(inv.referenciaKw) + ' kW';
      const invTipo = inv.tipo === 'hibrido' ? 'híbrido' : 'on-grid';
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
        html += '<p>Generación por panel: <strong>' + fmt1(d.kwhPorPanelSinMargen) + ' kWh/mes</strong> sin margen; <strong>' + fmt1(d.kwhPorPanelConMargen) + ' kWh/mes</strong> con margen (HSP efectiva ' + fmt1(d.hspEfectiva) + ').</p>';
      } else {
        html += '<p>Generación por panel: <strong>' + fmt1(d.kwhPorPanelSinMargen) + ' kWh/mes</strong> sin margen (con margen serían ' + fmt1(d.kwhPorPanelConMargen) + ' kWh/mes, HSP efectiva ' + fmt1(d.hspEfectiva) + ').</p>';
      }
      html += '<p>Potencia instalada: ' + enlaceValor('#solar-formula-titulo', fmt2(d.potenciaKWp) + ' kWp', 'ver el cálculo de la potencia instalada') + '. Techo necesario: ' + enlaceValor('#solar-formula-titulo', d.techoNecesario + ' m²', 'ver el cálculo del techo') + '.</p>';
      const aclaracion = d.aclaracionGeneracion.charAt(0).toUpperCase() + d.aclaracionGeneracion.slice(1);
      html += '<p>Generación mensual estimada del sistema: ' + enlaceValor('#solar-formula-titulo', fmt1(d.generacionMensual) + ' kWh/mes', 'ver el cálculo de la generación') + '. ' + aclaracion + '.</p>';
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
      // Texto plano para «Copiar resultado» (sin enlaces ni marcas).
      let texto = d.frase + ' Para un consumo de ' + fmtEntero(num(estado.consumo)) + ' kWh al mes en ' + nombreComuna(estado.comuna) + ': paneles: ' + d.paneles + ' de ' + fmtV(d.potenciaW) + ' W (' + fmt2(d.potenciaKWp) + ' kWp); techo: ' + d.techoNecesario + ' m²; inversor: ' + invTxt + ' (' + invTipo + ').';
      if (d.bateria && !d.bateria.error) {
        const b = d.bateria;
        texto += ' Baterías: ' + b.total + ' ' + b.modelo + ' (' + b.voltajeSistema + ' V, ' + b.ahUnidad + ' Ah), en ' + b.enSerie + ' serie × ' + b.ramas + ' en paralelo; aproximadamente ' + fmt2(b.autonomiaRealDias) + ' días de autonomía.';
      }
      texto += ' Generación mensual estimada: ' + fmt1(d.generacionMensual) + ' kWh/mes.';
      ultimoTexto = texto;
      ultimoValido = true;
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
      syncBaterias();
      if (errores.length > 0) {
        renderError(errores);
        ultimoResultado = null;
        renderFicha(null);
        const wrapElegidos = $('solar-elegidos');
        if (wrapElegidos) wrapElegidos.hidden = true;
        renderTecho(null);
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
        const wrapElegidos2 = $('solar-elegidos');
        if (wrapElegidos2) wrapElegidos2.hidden = true;
        renderTecho(null);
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
            frase: 'Elegiste ' + elegidosManual + ' paneles de ' + d.potenciaW + ' W.',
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
      renderMetodo(dVista);
      renderFicha(dVista);
      renderElegidos(dVista, d);
      renderTecho(dVista);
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
        consumoEl.dispatchEvent(new Event('input', { bubbles: true }));
        consumoEl.focus();
      });
    }

    // ---- Editor de la ficha del panel (6 dic 2026, bug del usuario: al
    // apretar el panel no se desplegaba nada ni se podía poner medidas ni
    // wattaje). El editor escribe en los campos canónicos, que siguen siendo
    // la única fuente de verdad: cada cambio dispara input/change en el campo
    // canónico y la calculadora recalcula por el camino normal. El editor
    // vive fuera de #solar-ficha-contenido para que renderFicha no lo borre
    // al reescribir su innerHTML en cada cálculo.
    const fichaDet = $('solar-ficha');
    const edPotencia = $('ficha-potencia');
    const edPotenciaManualWrap = $('ficha-potencia-manual-wrap');
    const edPotenciaManual = $('ficha-potencia-manual');
    const edArea = $('ficha-area');
    const edOrientacion = $('ficha-orientacion');
    const edVoltaje = $('ficha-voltaje-sistema');
    const editorPresente = () => !!(fichaDet && edPotencia && edArea && edOrientacion && edVoltaje);
    function escribirCanonico(id, valor, tipo) {
      const el = $(id);
      if (!el) return;
      if (el.value === String(valor)) return;
      el.value = String(valor);
      el.dispatchEvent(new Event(tipo, { bubbles: true }));
    }
    function syncEditor() {
      if (!editorPresente()) return;
      const activo = document.activeElement;
      const poner = (el, valor) => {
        if (!el || activo === el) return; // no pisar mientras se escribe
        const v = valor === undefined || valor === null ? '' : String(valor);
        if (el.value !== v) el.value = v;
      };
      const pot = $('solar-potencia');
      const potManual = $('solar-potencia-manual');
      poner(edPotencia, pot ? pot.value : '');
      if (edPotenciaManualWrap) edPotenciaManualWrap.hidden = !(edPotencia && edPotencia.value === 'otro');
      poner(edPotenciaManual, potManual ? potManual.value : '');
      const area = $('solar-area');
      poner(edArea, area ? area.value : '');
      const ori = $('solar-orientacion');
      poner(edOrientacion, ori ? ori.value : '');
      const vs = $('solar-voltaje-sistema');
      poner(edVoltaje, vs ? vs.value : '');
    }
    if (editorPresente()) {
      edPotencia.addEventListener('change', () => {
        escribirCanonico('solar-potencia', edPotencia.value, 'change');
        if (edPotenciaManualWrap) edPotenciaManualWrap.hidden = edPotencia.value !== 'otro';
      });
      if (edPotenciaManual) {
        edPotenciaManual.addEventListener('input', () => {
          escribirCanonico('solar-potencia-manual', edPotenciaManual.value, 'input');
        });
      }
      edArea.addEventListener('input', () => {
        escribirCanonico('solar-area', edArea.value, 'input');
      });
      edOrientacion.addEventListener('change', () => {
        escribirCanonico('solar-orientacion', edOrientacion.value, 'change');
      });
      edVoltaje.addEventListener('change', () => {
        escribirCanonico('solar-voltaje-sistema', edVoltaje.value, 'change');
      });
      // Al cambiar un campo canónico fuera del editor, el editor se
      // sincroniza (sin pisar el campo que se está editando). Los eventos
      // que NACEN en el editor no disparan la sincronización: el editor ya
      // escribe en el canónico por su propio camino, y sincronizar aquí
      // pisaría el valor que se está eligiendo (el 'input' del select llega
      // antes que su 'change').
      const fueraDelEditor = (ev) => !(ev.target && ev.target.closest && ev.target.closest('#solar-ficha-editor'));
      form.addEventListener('input', (ev) => { if (fueraDelEditor(ev)) syncEditor(); });
      form.addEventListener('change', (ev) => { if (fueraDelEditor(ev)) syncEditor(); });
      syncEditor();
    }

    // Selección de panel (llega desde la casa isométrica): abre la ficha y
    // actualiza su contenido (6 dic 2026, bug del usuario: antes solo
    // cambiaba el resumen y la ficha quedaba cerrada, sin nada que
    // desplegar; decisión 7 derogada por este arreglo). Solo se abre con
    // selección del USUARIO (origen 'usuario'): el cálculo inicial y cada
    // recálculo re-despachan la selección como 'sistema' (para reiniciar el
    // resumen al panel 1) y NO deben abrir una ficha que el usuario cerró.
    // No roba el foco: el foco queda en el panel. Si la ficha queda fuera
    // del viewport (móvil), se desplaza lo mínimo para verla (block: 'nearest').
    document.addEventListener('solar:panel-seleccionado', (ev) => {
      if (!ev.detail) return;
      panelSeleccionado = ev.detail.panel || 1;
      renderFicha(ultimoResultado);
      if (ev.detail.origen !== 'usuario') { syncEditor(); return; }
      if (fichaDet) fichaDet.open = true;
      syncEditor();
      // La ficha puede quedar con su parte baja fuera del viewport (el
      // editor es alto): se desplaza lo mínimo para que el EDITOR quede
      // entero visible (block: 'nearest'), sin animación para que la
      // medición no pelee con el desplazamiento.
      const editor = $('solar-ficha-editor');
      if (editor) {
        const r = editor.getBoundingClientRect();
        if (r.top < 0 || r.bottom > window.innerHeight) {
          editor.scrollIntoView({ behavior: 'auto', block: 'nearest' });
        }
      }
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
    calcular();
  });
})();
