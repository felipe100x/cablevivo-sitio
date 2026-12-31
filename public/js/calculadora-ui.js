// calculadora-ui.js — UI de la calculadora v9 (plan mejorado, 5 dic 2026;
// orden+3D, 5 dic 2026: la simulación guiada ya NO es pestaña, es
// <details> plegado; «Datos para calcular» y «Resultado» visibles, el
// resto plegado por defecto).
// La lógica vive en window.CalculadoraCaidaTension (motor v9, JS vanilla).
// Un único objeto de estado: el formulario rápido y la simulación guiada
// editan el mismo estado y se sincronizan entre sí; plegar o desplegar una
// sección no reinicia nada. El cálculo es instantáneo al cambiar un valor;
// la validación corre en cada input (sin botón con el resultado: omitido
// el 9 dic 2026, decisión de diseño del equipo, F1.2 provisional sin prueba).
// El foco NUNCA se mueve mientras se escribe. aria-live con debounce de
// 600 ms solo para el resultado estabilizado y para los errores al
// validarlos.
// «Otro valor» en un selector abre su campo manual; el valor manual se usa
// en el cálculo y queda marcado como «valor manual, sin verificar contra
// estándar» (aclaración del usuario, 5 dic 2026).
'use strict';
(function () {
  // Guarda de readyState (punto 6 / B3, auditoría continua 6 dic 2026):
  // inyectado tarde por el cargador diferido del artículo, DOMContentLoaded
  // ya pasó y la inicialización nunca corría. Mismo patrón que
  // caida-diagrama.js (init inmediato si el documento ya está listo).
  function init() {
    const api = window.CalculadoraCaidaTension;
    const form = document.getElementById('calc-form');
    if (!api || !form) return;
    const $ = (id) => document.getElementById(id);
    const out = $('calc-resultado-contenido');
    const barra = $('calc-veredicto-barra');
    const anuncio = $('calc-anuncio');
    if (!out) return;

    // Formato chileno: coma decimal (el texto estático usa coma).
    // fmt: para límites («3», «3,5»). fmtNum: valores calculados (1 decimal;
    // 2 decimales cuando |x| < 1). El motor expone los mismos formateadores
    // (A3: un único formateador para el DOM y el portapapeles).
    const fmt = (x) => String(x).replace('.', ',');
    const fmtNum = (x) => api.formatearNumero(x);
    // Acepta coma o punto al ingresar (teclado chileno).
    const num = (v) => Number(String(v).replace(',', '.'));
    const reducido = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // ---- Estado único (fuente de verdad: los valores del formulario) ----
    // Claves: perfil, U, sistema, tramo, modo, I, P, L, S, limiteTramo,
    // limiteTotal, material, tempC, cosPhi, Scustom, rho, dUOtro, UOtro.
    const estado = {};
    const registrados = Array.from(form.querySelectorAll('[data-estado]'));
    const leerElemento = (el) => {
      if (el.type === 'radio') return el.checked ? el.value : null;
      return el.value;
    };
    for (const el of registrados) {
      const v = leerElemento(el);
      if (v !== null && estado[el.dataset.estado] === undefined) estado[el.dataset.estado] = v;
    }
    if (estado.modo === undefined) estado.modo = 'corriente';
    if (estado.prioridad === undefined) estado.prioridad = 'corriente';

    // Guardado en el dispositivo (lote auditoría 17 dic 2026): solo si el
    // visitante pulsa «Guardar mis valores»; nada se guarda solo ni sale
    // del navegador. Al volver se restauran y se pueden borrar.
    const CLAVE_GUARDADO = 'cablevivo-calc-caida-v1';
    function actualizarGuardadoUI(mensaje) {
      const estadoEl = $('calc-guardado-estado');
      const borrar = $('calc-borrar-guardado');
      let hay = false;
      try { hay = !!window.localStorage.getItem(CLAVE_GUARDADO); } catch (e) { hay = false; }
      if (borrar) borrar.hidden = !hay;
      if (estadoEl && mensaje !== undefined) estadoEl.textContent = mensaje;
    }
    function restaurarGuardado() {
      let datos = null;
      try { datos = JSON.parse(window.localStorage.getItem(CLAVE_GUARDADO) || 'null'); } catch (e) { datos = null; }
      if (!datos || typeof datos !== 'object') { actualizarGuardadoUI(''); return; }
      for (const key of Object.keys(datos)) {
        if (Object.prototype.hasOwnProperty.call(estado, key)) estado[key] = datos[key];
      }
      for (const el of registrados) {
        const key = el.dataset.estado;
        if (!Object.prototype.hasOwnProperty.call(datos, key)) continue;
        if (el.type === 'radio') el.checked = el.value === String(estado[key]);
        else if (el.type === 'checkbox') el.checked = !!estado[key];
        else el.value = estado[key];
      }
      actualizarGuardadoUI('Valores guardados en este dispositivo.');
    }
    const btnGuardar = $('calc-guardar');
    if (btnGuardar) btnGuardar.addEventListener('click', () => {
      try {
        window.localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(estado));
        actualizarGuardadoUI('Guardado en este dispositivo. Al volver, verás estos valores.');
      } catch (e) { actualizarGuardadoUI('No se pudo guardar en este dispositivo.'); }
    });
    const btnBorrarGuardado = $('calc-borrar-guardado');
    if (btnBorrarGuardado) btnBorrarGuardado.addEventListener('click', () => {
      try { window.localStorage.removeItem(CLAVE_GUARDADO); } catch (e) { /* sin almacenamiento */ }
      actualizarGuardadoUI('Valores guardados borrados de este dispositivo.');
    });
    // Enlace compartible con valores (27 dic 2026, Opus item 8): los
    // parametros de la URL mandan sobre lo guardado, con lista cerrada y
    // rangos validados; parametro invalido se ignora y queda el valor
    // de siempre. Sin parametros, nada cambia. Con parametros no se
    // restaura lo guardado (30 dic 2026): mezclarlos cambiaba el
    // resultado del enlace (por ejemplo, con aluminio guardado).
    const CLAVES_ENLACE = ['U','sistema','tramo','modo','prioridad','I','Iarranque','P','L','S','material','tempC','cosPhi','limiteTramo','limiteTotal'];
    const ENUM_ENLACE = {
      U: ['120','127','208','220','230','380','400','480'],
      sistema: ['monofasico','trifasico'],
      tramo: ['ramal','alimentador','subalimentador'],
      modo: ['corriente','potencia','ambos'],
      prioridad: ['corriente','potencia'],
      S: ['1.5','2.5','4','6','10','16','25','35','desconocida'],
      material: ['cobre','aluminio'],
    };
    const RANGO_ENLACE = { I:[0,1000], Iarranque:[0,1000], P:[0,500000], L:[0,100000], tempC:[0,100], cosPhi:[0,1], limiteTramo:[0,100], limiteTotal:[0,100] };
    function valorEnlaceValido(clave, valor) {
      if (ENUM_ENLACE[clave]) return ENUM_ENLACE[clave].includes(valor);
      const r = RANGO_ENLACE[clave];
      if (!r) return false;
      const n = num(valor);
      return Number.isFinite(n) && n > r[0] && n <= r[1] || (clave === 'tempC' && n === 0);
    }
    (function aplicarParametrosUrl() {
      let params;
      try { params = new URLSearchParams(window.location.search); } catch (e) { restaurarGuardado(); return; }
      const aplicados = {};
      for (const clave of CLAVES_ENLACE) {
        const valor = params.get(clave);
        if (valor !== null && valorEnlaceValido(clave, valor)) { estado[clave] = valor; aplicados[clave] = valor; }
      }
      if (!Object.keys(aplicados).length) { restaurarGuardado(); return; }
      let hayGuardado = false;
      try { hayGuardado = !!window.localStorage.getItem(CLAVE_GUARDADO); } catch (e) { hayGuardado = false; }
      actualizarGuardadoUI(hayGuardado ? 'Ves los datos del enlace. Tus valores guardados siguen en este dispositivo.' : '');
      for (const el of registrados) {
        const key = el.dataset.estado;
        if (!Object.prototype.hasOwnProperty.call(aplicados, key)) continue;
        if (el.type === 'radio') el.checked = el.value === String(estado[key]);
        else el.value = estado[key];
      }
    })();
    const btnCopiarEnlace = $('calc-copiar-enlace');
    if (btnCopiarEnlace) {
      btnCopiarEnlace.addEventListener('click', async () => {
        const url = new URL(window.location.pathname, window.location.origin);
        for (const clave of CLAVES_ENLACE) {
          const valor = String(estado[clave] === undefined ? '' : estado[clave]).trim();
          if (valor !== '' && valorEnlaceValido(clave, valor)) url.searchParams.set(clave, valor);
        }
        url.searchParams.set('utm_source', 'compartido');
        url.searchParams.set('utm_medium', 'enlace');
        url.searchParams.set('utm_campaign', 'calc-caida-compartido');
        let ok = false;
        try { await navigator.clipboard.writeText(url.href); ok = true; } catch (e) {
          try {
            const ta = document.createElement('textarea');
            ta.value = url.href; document.body.appendChild(ta); ta.select();
            ok = document.execCommand('copy'); document.body.removeChild(ta);
          } catch (e2) { ok = false; }
        }
        btnCopiarEnlace.textContent = ok ? 'Enlace copiado ✓' : 'No se pudo copiar el enlace';
        setTimeout(() => { btnCopiarEnlace.textContent = 'Copiar enlace con mis valores'; }, ok ? 2000 : 4000);
      });
    }
    // Modo efectivo en dual («ambos»): el dato prioritario decide qué
    // entrada usa el cálculo (por defecto, corriente).
    function modoEfectivo() {
      return estado.modo === 'ambos' ? (estado.prioridad === 'potencia' ? 'potencia' : 'corriente') : estado.modo;
    }

    // Límites personalizados: se guardan aparte de los perfiles normativos.
    let limitesEditados = false;
    let limitesPersonalizados = null; // { tramo, total } cuando el usuario editó
    let programatico = false; // true al fijar valores desde el código (perfil, reset, preset)

    // ---- Presupuesto: cantidades y precios (estado propio, no del motor) ----
    const pres = {
      cantidades: {}, // id partida -> string ('' = pendiente) o undefined (hipótesis)
      precios: {}, // id partida -> string ('' = sin precio)
    };

    // ---- Validación por campo (espejo del motor; mensajes en español) ----
    // entrada: { key, inputId, etiqueta, mensaje, enAjustes }
    const CAMPOS = [
      { key: 'Umanual', inputId: 'calc-U-manual', etiqueta: 'Tensión manual', enAjustes: false, validar: (e) => (String(e.U).trim() === 'otro' && !(num(e.Umanual) > 0)) ? 'La tensión manual debe ser mayor que 0 V.' : (String(e.U).trim() === 'otro' && num(e.Umanual) > 1000) ? 'La tensión manual no puede pasar de 1.000 V en esta calculadora.' : null },
      { key: 'I', inputId: 'calc-I', etiqueta: 'Corriente', enAjustes: false, validar: (e) => ((e.modo === 'corriente' || e.modo === 'ambos') && !(num(e.I) > 0)) ? 'La corriente debe ser mayor que 0 A.' : ((e.modo === 'corriente' || e.modo === 'ambos') && num(e.I) > 1000) ? 'La corriente no puede pasar de 1.000 A en esta calculadora.' : null },
      // Corriente de arranque (auditoría 7 dic 2026): opcional; vacía =
      // solo se calcula la marcha. Si se escribe, debe ser mayor que 0.
      { key: 'Iarranque', inputId: 'calc-Iarranque', etiqueta: 'Corriente de arranque', enAjustes: false, validar: (e) => { const v = String(e.Iarranque === undefined ? '' : e.Iarranque).trim(); return (v !== '' && !(num(v) > 0)) ? 'La corriente de arranque debe ser mayor que 0 A.' : (v !== '' && num(v) > 1000) ? 'La corriente de arranque no puede pasar de 1.000 A en esta calculadora.' : null; } },
      { key: 'P', inputId: 'calc-P', etiqueta: 'Potencia', enAjustes: false, validar: (e) => ((e.modo === 'potencia' || e.modo === 'ambos') && !(num(e.P) > 0)) ? 'La potencia debe ser mayor que 0 W.' : ((e.modo === 'potencia' || e.modo === 'ambos') && num(e.P) > 500000) ? 'La potencia no puede pasar de 500.000 W en esta calculadora.' : null },
      { key: 'L', inputId: 'calc-L', etiqueta: 'Longitud', enAjustes: false, validar: (e) => !(num(e.L) > 0) ? 'La longitud debe ser mayor que 0 m.' : null },
      { key: 'Scustom', inputId: 'calc-S-custom', etiqueta: 'Sección personalizada', enAjustes: true, validar: (e) => (String(e.S).trim() === 'otro' && !(num(e.Scustom) > 0)) ? 'La sección personalizada debe ser mayor que 0 mm².' : (String(e.S).trim() === 'otro' && num(e.Scustom) > 500) ? 'La sección personalizada no puede pasar de 500 mm² en esta calculadora.' : null },
      { key: 'tempC', inputId: 'calc-tempC', etiqueta: 'Temperatura', enAjustes: true, validar: (e) => { const t = num(e.tempC); return (String(e.tempC).trim() === '' || !Number.isFinite(t) || t < 0 || t > 100) ? 'La temperatura debe estar entre 0 y 100 °C.' : null; } },
      { key: 'cosPhi', inputId: 'calc-cosPhi', etiqueta: 'cos φ', enAjustes: true, validar: (e) => { const c = num(e.cosPhi); return (!Number.isFinite(c) || c <= 0 || c > 1) ? 'cos φ debe estar entre 0 (excluido) y 1.' : null; } },
      { key: 'rho', inputId: 'calc-rho', etiqueta: 'Resistividad', enAjustes: true, validar: (e) => (String(e.rho).trim() !== '' && !(num(e.rho) > 0)) ? 'La resistividad debe ser mayor que 0.' : (String(e.rho).trim() !== '' && num(e.rho) > 1) ? 'La resistividad no puede pasar de 1 Ω·mm²/m en esta calculadora.' : null },
      { key: 'limiteTramo', inputId: 'calc-limite-tramo', etiqueta: 'Límite del tramo', enAjustes: true, validar: (e) => { const l = num(e.limiteTramo); return (!Number.isFinite(l) || l <= 0 || l > 100) ? 'El límite del tramo debe estar entre 0 (excluido) y 100 %.' : null; } },
      { key: 'limiteTotal', inputId: 'calc-limite-total', etiqueta: 'Límite total', enAjustes: true, validar: (e) => { const l = num(e.limiteTotal); return (!Number.isFinite(l) || l <= 0 || l > 100) ? 'El límite total debe estar entre 0 (excluido) y 100 %.' : null; } },
      { key: 'dUOtro', inputId: 'calc-dUOtro', etiqueta: 'Caída en el otro tramo', enAjustes: true, validar: (e) => (String(e.dUOtro).trim() !== '' && (!Number.isFinite(num(e.dUOtro)) || num(e.dUOtro) < 0)) ? 'La caída del otro tramo debe ser 0 o mayor.' : null },
    ];
    const AJUSTES_DEFECTO = { limiteTramo: '3', limiteTotal: '5', material: 'cobre', tempC: '20', cosPhi: '0.85', Scustom: '', rho: '', dUOtro: '', UOtro: '' };

    function validar() {
      const errores = [];
      for (const c of CAMPOS) {
        const m = c.validar(estado);
        if (m) errores.push({ key: c.key, inputId: c.inputId, etiqueta: c.etiqueta, mensaje: m, enAjustes: c.enAjustes });
      }
      return errores;
    }

    // Muestra/oculta los mensajes de error junto a cada campo; marca el
    // <summary> de ajustes cuando el error vive en contenido plegado.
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
      const badgeError = $('calc-ajustes-error');
      if (badgeError) badgeError.hidden = !errores.some((e) => e.enAjustes);
      const badgeMod = $('calc-ajustes-modificados');
      if (badgeMod) {
        badgeMod.hidden = !Object.keys(AJUSTES_DEFECTO).some((k) => String(estado[k] === undefined ? '' : estado[k]) !== AJUSTES_DEFECTO[k]);
      }
    }

    // ---- Anuncio accesible (F1.6): solo resultado estabilizado, 600 ms ----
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

    // ---- Sincronización entre paneles ----
    function syncContrapartes(el) {
      const key = el.dataset.estado;
      for (const otro of registrados) {
        if (otro === el || otro.dataset.estado !== key) continue;
        if (otro === document.activeElement) continue;
        if (otro.type === 'radio') otro.checked = (otro.value === estado[key]);
        else if (otro.type === 'range') otro.value = String(Math.min(Math.max(num(estado[key]), Number(otro.min)), Number(otro.max)));
        else otro.value = estado[key];
      }
    }
    function syncModo() {
      const modo = estado.modo;
      for (const id of ['calc-I', 'calc-I-slider', 'sim-I']) { const el = $(id); if (el) el.disabled = modo !== 'corriente' && modo !== 'ambos'; }
      for (const id of ['calc-P', 'sim-P']) { const el = $(id); if (el) el.disabled = modo !== 'potencia' && modo !== 'ambos'; }
      // En modo dual se muestra el selector de dato prioritario (por
      // defecto, corriente); en los otros modos queda oculto.
      for (const id of ['calc-prioridad-wrap', 'sim-prioridad-wrap']) { const el = $(id); if (el) el.hidden = modo !== 'ambos'; }
    }

    // Campos manuales de «Otro valor»: visibles solo cuando el selector
    // correspondiente está en «otro». El valor manual se usa en el cálculo
    // (leerCalculo) y queda marcado como manual junto al campo.
    function syncManuales() {
      const usarUmanual = String(estado.U).trim() === 'otro';
      const w1 = $('calc-U-manual-wrap');
      if (w1) w1.hidden = !usarUmanual;
      const w2 = $('sim-U-manual-wrap');
      if (w2) w2.hidden = !usarUmanual;
    }

    // Tensión efectiva: el selector, o el valor manual cuando es «otro».
    function tensionEfectiva() {
      return String(estado.U).trim() === 'otro' ? num(estado.Umanual) : num(estado.U);
    }
    // Sección efectiva: el selector, o la sección manual cuando es «otro».
    // «No la conozco» devuelve null: leerCalculo usa la sección mínima
    // que cumple como referencia orientativa, por confirmar.
    function seccionEfectiva() {
      if (String(estado.S).trim() === 'otro') return num(estado.Scustom);
      if (String(estado.S).trim() === 'desconocida') return null;
      return num(estado.S);
    }

    // Selector de tensión por país y sistema (decisión 20): solo las
    // tensiones verificadas del país y sistema activos, + «Otro valor».
    // Al cambiar país o sistema, un valor ESTÁNDAR vigente que no está en
    // la nueva oferta pasa al estándar verificado del país nuevo (la
    // primera opción de la oferta, la habitual) en vez de quedar en
    // manual con el valor viejo (corrección de condiciones del segundo
    // agente, 6 dic 2026, condición 5: Chile 220 V → España 230 V).
    // Un valor MANUAL escrito por el usuario se respeta: si no está en
    // la oferta sigue en manual; si SÍ está en la oferta, vuelve a ser
    // estándar. «Otro país» ofrece todos los valores verificados y, sin
    // estándar propio, conserva el viejo manual. Se aplica a ambos
    // selectores (calculadora y simulación), que son contrapartes
    // sincronizadas.
    function reconstruirOpcionesU() {
      const M = window.MedidasCaida;
      if (!M || !M.tensionesPorPais) return;
      let oferta = null;
      let ofertaEspecifica = false;
      try { oferta = M.tensionesPorPais(estado.perfil, estado.sistema); } catch (e) { oferta = null; }
      if (oferta && oferta.length > 0) {
        ofertaEspecifica = true;
      } else {
        oferta = null;
      }
      if (!oferta || oferta.length === 0) {
        const vistos = {};
        oferta = [];
        for (const t of M.TENSIONES) {
          if (!vistos[t.valor]) { vistos[t.valor] = true; oferta.push({ valor: t.valor, etiqueta: t.valor + ' V' }); }
        }
        oferta.sort((a, b) => a.valor - b.valor);
      }
      const valores = oferta.map((o) => o.valor);
      const esManual = String(estado.U).trim() === 'otro';
      const uEf = tensionEfectiva();
      if (!esManual && valores.indexOf(uEf) === -1) {
        if (ofertaEspecifica) {
          // Estándar del país anterior que el país nuevo no ofrece:
          // pasa al estándar verificado del país nuevo (habitual).
          estado.U = String(oferta[0].valor);
          estado.Umanual = '';
          const m1 = $('calc-U-manual'); if (m1) m1.value = '';
          const m2 = $('sim-U-manual'); if (m2) m2.value = '';
        } else {
          // Sin estándar propio («Otro país»): conserva el valor viejo
          // en manual, marcado como manual.
          estado.U = 'otro';
          estado.Umanual = String(uEf);
          const m1 = $('calc-U-manual'); if (m1) m1.value = String(uEf);
          const m2 = $('sim-U-manual'); if (m2) m2.value = String(uEf);
        }
      } else if (esManual) {
        const manual = num(estado.Umanual);
        if (manual > 0 && valores.indexOf(manual) !== -1) {
          estado.U = String(manual);
          estado.Umanual = '';
          const m1 = $('calc-U-manual'); if (m1) m1.value = '';
          const m2 = $('sim-U-manual'); if (m2) m2.value = '';
        }
      }
      for (const id of ['calc-U', 'sim-U']) {
        const sel = $(id);
        if (!sel) continue;
        sel.innerHTML = '';
        for (const o of oferta) {
          const opt = document.createElement('option');
          opt.value = String(o.valor);
          opt.textContent = o.etiqueta;
          sel.appendChild(opt);
        }
        const optOtro = document.createElement('option');
        optOtro.value = 'otro';
        optOtro.textContent = 'Otro valor…';
        sel.appendChild(optOtro);
        sel.value = String(estado.U);
      }
      syncManuales();
    }

    // ---- Cálculo y render ----
    let ultimoTexto = '';
    let ultimoValido = false;

    function leerCalculo() {
      const U = tensionEfectiva();
      const sistema = estado.sistema;
      const tramo = estado.tramo;
      const cosPhi = num(estado.cosPhi);
      const modo = estado.modo;
      const modoEf = modoEfectivo();
      const I = modoEf === 'potencia'
        ? api.corrienteDesdePotencia(num(estado.P), U, sistema, cosPhi)
        : num(estado.I);
      // Verificación cruzada en modo dual (consenso 2–0): |I − Iest| / Iest,
      // tolerancia 5 %. Solo se informa que no cuadran: no se puede saber
      // cuál dato está mal. Si no se puede estimar (U/cos φ inválidos), no
      // hay aviso (los errores de campo ya se muestran).
      let iEstimada = null;
      let discrepancia = null;
      if (modo === 'ambos') {
        try {
          iEstimada = api.corrienteDesdePotencia(num(estado.P), U, sistema, cosPhi);
          if (iEstimada > 0) discrepancia = Math.abs(num(estado.I) - iEstimada) / iEstimada * 100;
        } catch (e) { iEstimada = null; discrepancia = null; }
      }
      const L = num(estado.L);
      let S = seccionEfectiva();
      const material = estado.material;
      const tempC = num(estado.tempC);
      const rhoRaw = String(estado.rho === undefined ? '' : estado.rho).trim();
      const rhoManual = rhoRaw !== '';
      const rho = rhoManual ? num(rhoRaw) : undefined;
      const limiteTramo = num(estado.limiteTramo);
      const limiteTotal = num(estado.limiteTotal);
      // «No la conozco» (auditoría 7 dic 2026): sin sección ingresada no
      // hay caída que calcular con un dato real. Se usa la sección mínima
      // que cumple el límite elegido como referencia orientativa, por
      // confirmar: el resultado lo marca como pendiente de confirmar,
      // nunca como dato del usuario. Si ninguna sección cumple, no hay
      // resultado.
      const sDesc = String(estado.S).trim() === 'desconocida';
      if (sDesc) {
        const sMinPrevio = api.seccionMinima({ U: U, sistema: sistema, I: I, L: L, material: material, tempC: tempC, cosPhi: cosPhi, rho: rho }, limiteTramo);
        if (sMinPrevio === null) {
          throw new Error('Ninguna sección del selector cumple el límite elegido con estos datos; revisa la longitud y la corriente. La sección queda por confirmar.');
        }
        S = sMinPrevio;
      }
      // Marcha vs. arranque (auditoría 7 dic 2026): los dos escenarios
      // juntos, con las corrientes ingresadas por separado.
      const escenarios = api.compararMarchaArranque({ U: U, sistema: sistema, I: I, L: L, S: S, material: material, tempC: tempC, cosPhi: cosPhi, rho: rho, Iarranque: String(estado.Iarranque === undefined ? '' : estado.Iarranque).trim() });
      const r = escenarios.marcha;
      const arranque = escenarios.arranque;
      // Alerta de ampacidad (auditoría 7 dic 2026): solo cuando la
      // sección es un dato real del usuario. Con «No la conozco» la
      // sección es orientativa y no se alerta sobre un cable que no es
      // el del usuario.
      const ampacidad = sDesc ? null : api.alertaAmpacidad({ I: I, S: S, material: material });
      const v = api.veredictoTramo(r.pct, tramo, limiteTramo);
      const sMin = api.seccionMinima({ U: U, sistema: sistema, I: I, L: L, material: material, tempC: tempC, cosPhi: cosPhi, rho: rho }, limiteTramo);
      // Ronda 2 (auditoría 2.ª pasada, ítem 1): el arranque con la
      // sección mínima, para mostrarlo junto a ella: la mínima cumple
      // SOLO en marcha (con 6 mm² al arrancar llegan 197,1 V, no 215,4 V).
      let arranqueMin = null;
      if (sMin !== null && arranque) {
        try {
          arranqueMin = api.compararMarchaArranque({ U: U, sistema: sistema, I: I, L: L, S: sMin, material: material, tempC: tempC, cosPhi: cosPhi, rho: rho, Iarranque: String(estado.Iarranque === undefined ? '' : estado.Iarranque).trim() }).arranque;
        } catch (e) { arranqueMin = null; }
      }
      const dUOtroRaw = String(estado.dUOtro === undefined ? '' : estado.dUOtro).trim();
      let vt = null;
      if (dUOtroRaw !== '') {
        const uOtroRaw = String(estado.UOtro === undefined ? '' : estado.UOtro);
        vt = api.veredictoTotal(r.dU, num(dUOtroRaw), U, uOtroRaw === '' ? undefined : num(uOtroRaw), limiteTotal);
      }
      const rhoEfectiva = rhoManual ? rho : api.rhoTemperatura(material, tempC);
      // Perfiles normativos de otros países: inactivos en el motor hasta
      // leer el texto oficial; solo sugieren la tensión. Se evalúa con
      // «otro» (límites editables por el usuario) y la tarjeta indica el
      // país seleccionado (renderNorma).
      const perfilParaNorma = (estado.perfil === 'chile' || estado.perfil === 'otro') ? estado.perfil : 'otro';
      const norma = api.evaluarNorma(perfilParaNorma, v, tramo);
      const formula = api.formulaDetallada({
        U: U, sistema: sistema, I: I, L: L, S: S, material: material, tempC: tempC,
        cosPhi: cosPhi, modo: modoEf, P: modoEf === 'potencia' ? num(estado.P) : undefined,
        dUOtro: dUOtroRaw === '' ? undefined : num(dUOtroRaw),
        UOtro: String(estado.UOtro === undefined ? '' : estado.UOtro),
        rhoManual: rhoManual, rhoEfectiva: rhoEfectiva,
      }, r, vt);
      return { U: U, sistema: sistema, tramo: tramo, cosPhi: cosPhi, modo: modo, modoEfectivo: modoEf, prioridad: estado.prioridad, I: I, Iingresada: num(estado.I), Pingresada: num(estado.P), iEstimada: iEstimada, discrepancia: discrepancia, L: L, S: S, material: material, tempC: tempC, rhoManual: rhoManual, rhoEfectiva: rhoEfectiva, limiteTramo: limiteTramo, limiteTotal: limiteTotal, r: r, v: v, sMin: sMin, arranqueMin: arranqueMin, vt: vt, norma: norma, formula: formula, perfilSeleccionado: estado.perfil, tensionManual: String(estado.U).trim() === 'otro', seccionManual: String(estado.S).trim() === 'otro', arranque: arranque, ampacidad: ampacidad, seccionDesconocida: sDesc };
    }

    function normaTextoCopia(norma) {
      if (norma.perfil === 'chile') return 'Chile — RIC N°03 §5.1.3';
      return 'Otro país (límite ingresado por el usuario; referencia normativa no verificada)';
    }

    // Enlace de un valor del resultado a su campo de origen (aclaración
    // del usuario, 5 dic 2026): cada dato va en negrita y es cliqueable;
    // al clicar lleva directo al campo donde se puso ese valor, con foco
    // visible. Los valores calculados enlazan a su paso en «Método,
    // fórmula y supuestos»; la sección mínima sugerida enlaza al selector
    // de sección para cambiarla. «Copiar resultado» copia texto plano.
    function enlaceValor(href, texto, destino) {
      return '<a href="' + href + '" class="resultado-enlace" aria-label="' + texto + ': ir a ' + destino + '">' + texto + '</a>';
    }

    function renderResultado(d) {
      // Conclusión primero, en lenguaje llano (modelo del usuario:
      // «distancia del tablero a la casa 500 metros, cable que se necesita
      // 6 mm, caída de tensión tanto»).
      let html = '';
      const seccionTxt = fmt(d.S) + ' mm²';
      // «No la conozco» (auditoría 7 dic 2026): la sección mínima es
      // orientativa y el resultado queda pendiente de confirmar, nunca
      // como dato real del usuario.
      if (d.seccionDesconocida) {
        html += '<p class="aviso" role="status"><strong>Pendiente de confirmar:</strong> no ingresaste la sección de tu cable («No la conozco»); la sección mínima que cumple es orientativa, no el dato de tu instalación.</p>';
      }
      if (d.v) {
        if (d.v.cumple) {
          html += '<p><strong>' + (d.seccionDesconocida ? 'Con la sección orientativa de ' + enlaceValor('#calc-S', seccionTxt, 'cambiar la sección') + ' (por confirmar), la caída está dentro del límite elegido de ' : 'El cable de ' + enlaceValor('#calc-S', seccionTxt, 'cambiar la sección') + ' alcanza para el límite elegido de ') + enlaceValor('#calc-limite-tramo', fmt(d.v.limite) + '%', 'cambiar el límite del tramo') + '.</strong></p>';
        } else {
          html += '<p><strong>El cable de ' + enlaceValor('#calc-S', seccionTxt, 'cambiar la sección') + ' no alcanza para el límite elegido de ' + enlaceValor('#calc-limite-tramo', fmt(d.v.limite) + '%', 'cambiar el límite del tramo') + '. Supera el criterio de diseño elegido; revisa la solución con un profesional.</strong></p>';
        }
      }
      // Alerta de ampacidad (auditoría 7 dic 2026): visible junto al
      // resultado, antes de interpretar el veredicto. Estilo fuerte
      // (8 dic 2026, lote diseño): clase aviso-fuerte (borde de 2 px)
      // y título en negrita; la lógica y el umbral no cambian.
      if (d.ampacidad && d.ampacidad.supera) {
        html += '<p class="aviso aviso-fuerte" role="alert"><strong>⚠ Alerta de ampacidad:</strong> la corriente de marcha (' + fmtNum(d.I) + ' A) supera la corriente admisible de este cable (' + d.ampacidad.admisible + ' A para ' + seccionTxt + ' de cobre, ' + d.ampacidad.fuente + '). El cable se puede calentar aunque la caída cumpla: revisa la solución con un profesional. La admisible real depende del método de instalación.</p>';
      }
      const entradaTxt = d.modoEfectivo === 'potencia'
        ? enlaceValor('#calc-P', fmtNum(d.Pingresada) + ' W', 'cambiar la potencia de la carga')
        : enlaceValor('#calc-I', fmtNum(d.Iingresada) + ' A', 'cambiar la corriente de la carga');
      html += '<p>Para ' + enlaceValor('#calc-L', fmt(d.L) + ' m', 'cambiar la longitud del cable') + ' desde el tablero hasta la carga, con ' + enlaceValor('#calc-U', fmt(d.U) + ' V', 'cambiar la tensión de alimentación') + ' y ' + entradaTxt + ', la caída es de ' + enlaceValor('#calc-formula-titulo', fmtNum(d.r.dU) + ' V (' + fmtNum(d.r.pct) + ' %)', 'ver el cálculo de la caída') + ' y llegan ' + enlaceValor('#calc-formula-titulo', api.textoTensionQueLlega(d.r.uFinal), 'ver el cálculo de la tensión que llega') + ' a la carga.</p>';
      // Marcha vs. arranque (auditoría 7 dic 2026): los dos escenarios
      // juntos, con las corrientes ingresadas por separado. El arranque
      // dura segundos y es cuando más sufre la bomba: si no arranca,
      // este es el momento que falla.
      // Ronda 2, ítem 12: indicador visual cuando el arranque supera el
      // límite del tramo (sin umbral nuevo: se usa el límite elegido).
      if (d.arranque) {
        const alertaArranque = d.arranque.pct > d.limiteTramo;
        html += '<p' + (alertaArranque ? ' class="aviso"' : '') + '>' + (alertaArranque ? '⚠ ' : '') + 'Al arrancar, con ' + enlaceValor('#calc-Iarranque', fmtNum(d.arranque.I) + ' A', 'cambiar la corriente de arranque') + ', la caída es de ' + enlaceValor('#calc-formula-titulo', fmtNum(d.arranque.dU) + ' V (' + fmtNum(d.arranque.pct) + ' %)', 'ver el cálculo del arranque') + ' y llegan ' + enlaceValor('#calc-formula-titulo', api.textoTensionQueLlega(d.arranque.uFinal), 'ver el cálculo de la tensión que llega al arrancar') + ' a la carga.</p>';
      }
      // Ítem 6 (Gemini web, 6 dic 2026): la misma idea en una frase llana,
      // sin «caída de tensión» ni porcentajes sueltos.
      html += '<p class="frase-llana">Pierdes ' + fmtNum(d.r.dU) + ' V de ' + fmt(d.U) + ' V en el camino, un ' + fmtNum(d.r.pct) + ' %. ' + (d.v ? (d.v.cumple ? 'Dentro del límite de ' + fmt(d.v.limite) + ' %: el cable alcanza.' : 'Sobre el ' + fmt(d.v.limite) + ' %: supera el criterio de diseño elegido; revisa la solución con un profesional.') : 'Declara el tramo para ver si el cable alcanza.') + '</p>';
      if (d.modo === 'ambos') {
        html += '<p>Cálculo realizado con: ' + (d.prioridad === 'potencia' ? 'potencia ingresada.' : 'corriente ingresada.') + '</p>';
      }
      // Ronda 2, ítem 1: la sección mínima es SOLO en marcha, y junto a
      // ella va el arranque con esa misma sección (con 6 mm² al arrancar
      // llegan 197,1 V): quien lee solo «mínima que cumple» no debe
      // creer que 6 mm² resuelve también el arranque.
      const arranqueMinTxt = d.arranqueMin
        ? ' Al arrancar, con ' + d.sMin + ' mm² llegan ' + enlaceValor('#calc-formula-titulo', api.textoTensionQueLlega(d.arranqueMin.uFinal), 'ver el cálculo de la tensión que llega al arrancar') + ' (caída ' + fmtNum(d.arranqueMin.dU) + ' V, ' + fmtNum(d.arranqueMin.pct) + '%): revisa el arranque con un profesional.'
        : '';
      if (d.sMin === null) {
        html += '<p>Sección mínima por caída de tensión (≤' + fmt(d.limiteTramo) + '%): <strong>ninguna sección del selector cumple</strong>; la mínima está fuera del rango (mayor a 35 mm²) o los datos deben revisarse (largo, corriente).</p>';
      } else if (d.seccionDesconocida) {
        html += '<p>Sección mínima orientativa (por confirmar, solo en marcha): ' + enlaceValor('#calc-S', d.sMin + ' mm²', 'cambiar la sección') + '. Solo por caída de tensión; no verifica la corriente admisible (ampacidad).' + arranqueMinTxt + '</p>';
      } else {
        html += '<p>Sección mínima que cumple (solo en marcha): ' + enlaceValor('#calc-S', d.sMin + ' mm²', 'cambiar la sección') + '. Solo por caída de tensión; no verifica la corriente admisible (ampacidad).' + arranqueMinTxt + '</p>';
      }
      if (d.v) {
        // Corrección auditoría continua 6 dic 2026, punto 7: la frase de
        // veredicto NO va aquí: duplicaba la banda roja
        // #calc-veredicto-barra, que está justo debajo de la tarjeta y es
        // la única frase de veredicto del resultado. (Ronda v4-opt, D9:
        // el criterio normativo tampoco va en el resumen; ya está en la
        // tarjeta de norma, justo debajo.)
      } else {
        html += '<p>Declara el tramo (ramal, alimentador o subalimentador) para ver el criterio que corresponde.</p>';
      }
      // Ronda 2, ítem 10: el 5% total solo está evaluado si se ingresó
      // la caída del otro tramo; si no, la línea lo dice («sin evaluar»)
      // en vez de sugerir que ya se comprobó.
      html += '<p>Límite aplicado: ' + enlaceValor('#calc-limite-tramo', fmt(d.limiteTramo) + '%', 'cambiar el límite del tramo') + ' en el tramo; ' + enlaceValor('#calc-limite-total', fmt(d.limiteTotal) + '%', 'cambiar el límite total') + ' total' + (d.vt ? '' : ' (sin evaluar: falta la caída del otro tramo)') + '.</p>';
      if (d.vt) {
        if (d.vt.cumple === null) {
          html += '<p>' + fmt(d.limiteTotal) + '% total: ' + d.vt.razon + '</p>';
        } else {
          // Ronda 2, ítem 12: indicador visual cuando la caída total
          // supera el límite total (sin umbral nuevo: el límite elegido).
          const alertaTotal = !d.vt.cumple;
          html += '<p' + (alertaTotal ? ' class="aviso"' : '') + '>' + (alertaTotal ? '⚠ ' : '') + 'Caída total (tramo calculado + otro tramo): ' + enlaceValor('#calc-formula-titulo', fmtNum(d.vt.dUTotal) + ' V (' + fmtNum(d.vt.pctTotal) + '%)', 'ver el cálculo de la caída total') + ' — ' + (d.vt.cumple ? 'cumple' : 'no cumple') + ' el ' + fmt(d.limiteTotal) + '% total. ' + d.vt.criterio + '</p>';
        }
      } else {
        html += '<p>' + fmt(d.limiteTotal) + '% total: el ' + fmt(d.limiteTotal) + '% total requiere sumar alimentador + ramal a la misma tensión nominal; esta calculadora informa solo el tramo calculado.</p>';
      }
      out.innerHTML = html;
      if (barra) {
        // «No la conozco»: el resultado es orientativo y queda pendiente
        // de confirmar; la barra es neutra, no un veredicto.
        if (d.seccionDesconocida) {
          barra.className = 'barra-veredicto sin-veredicto';
          barra.textContent = 'Pendiente de confirmar: la sección es orientativa';
        } else if (d.v) {
          barra.className = 'barra-veredicto ' + (d.v.cumple ? 'cumple' : 'no-cumple');
          barra.textContent = (d.v.cumple ? '✓ Cumple' : '✕ No cumple') + ' el ' + fmt(d.v.limite) + '% en el tramo';
        } else {
          barra.className = 'barra-veredicto sin-veredicto';
          barra.textContent = 'Declara el tramo para ver el veredicto';
        }
      }
      document.querySelectorAll('.comparador tr[data-seccion]').forEach((tr) => {
        const es = Math.abs(Number(tr.dataset.seccion) - d.S) < 1e-9;
        tr.classList.toggle('seleccionada', es);
        const marca = tr.querySelector('.comparador-marca');
        if (marca) marca.textContent = es ? '· Sección seleccionada' : '';
      });
      // Texto plano para «Copiar resultado» (sin enlaces ni marcas).
      // Auditoría 7 dic 2026: «hay que aumentar la sección» → «supera el
      // criterio de diseño elegido; revisa la solución con un
      // profesional», conservando la sección calculada como referencia.
      // El texto también lleva el arranque, la alerta de ampacidad y el
      // estado «por confirmar» cuando aplican.
      let conclusion = d.v
        ? (d.seccionDesconocida
          ? 'Pendiente de confirmar: sección por confirmar. Con la sección orientativa de ' + fmt(d.S) + ' mm² (por confirmar), la caída está dentro del límite elegido de ' + fmt(d.v.limite) + '%. '
          : 'El cable de ' + fmt(d.S) + ' mm² ' + (d.v.cumple ? 'alcanza' : 'no alcanza') + ' para el límite elegido de ' + fmt(d.v.limite) + '%. ' + (d.v.cumple ? '' : 'Supera el criterio de diseño elegido; revisa la solución con un profesional. '))
        : '';
      const entradaPlana = d.modoEfectivo === 'potencia' ? fmtNum(d.Pingresada) + ' W' : fmtNum(d.Iingresada) + ' A';
      let textoPlano = conclusion + 'Para ' + fmt(d.L) + ' m desde el tablero hasta la carga, con ' + fmt(d.U) + ' V y ' + entradaPlana + ', la caída es de ' + fmtNum(d.r.dU) + ' V (' + fmtNum(d.r.pct) + '%) y llegan ' + api.textoTensionQueLlega(d.r.uFinal) + ' a la carga. ';
      if (d.arranque) {
        textoPlano += 'Al arrancar, con ' + fmtNum(d.arranque.I) + ' A, la caída es de ' + fmtNum(d.arranque.dU) + ' V (' + fmtNum(d.arranque.pct) + '%) y llegan ' + api.textoTensionQueLlega(d.arranque.uFinal) + ' a la carga. ';
      }
      if (d.ampacidad && d.ampacidad.supera) {
        textoPlano += 'Alerta: la corriente de marcha (' + fmtNum(d.I) + ' A) supera la corriente admisible de este cable (' + d.ampacidad.admisible + ' A para ' + fmt(d.S) + ' mm² de cobre, ' + d.ampacidad.fuente + '). ';
      }
      textoPlano += (d.sMin === null ? 'Sección mínima: ninguna sección del selector cumple.' : (d.seccionDesconocida ? 'Sección mínima orientativa (por confirmar, solo en marcha): ' + d.sMin + ' mm².' : 'Sección mínima que cumple (solo en marcha): ' + d.sMin + ' mm².')) +
        (d.arranqueMin ? ' Al arrancar, con ' + d.sMin + ' mm² llegan ' + api.textoTensionQueLlega(d.arranqueMin.uFinal) + ' (caída ' + fmtNum(d.arranqueMin.dU) + ' V, ' + fmtNum(d.arranqueMin.pct) + '%).' : '') +
        ' Límite aplicado: ' + fmt(d.limiteTramo) + '% en el tramo; ' + fmt(d.limiteTotal) + '% total' + (d.vt ? '' : ' (sin evaluar: falta la caída del otro tramo)') + '.';
      ultimoTexto = textoPlano;
      ultimoValido = true;
    }

    // Corrección auditoría continua 6 dic 2026, punto 2: renderNorma YA
    // NO reescribe el innerHTML de #calc-norma (eso borraba el <details
    // id="calc-norma-detalle"> en cada cálculo y «Ver criterio y fuente»
    // no existía en el DOM vivo). Actualiza cada campo por textContent
    // sobre sus ids; el desplegable sobrevive y la fuente, el alcance y
    // la verificación quedan dentro de él. Una sola presentación.
    function renderNorma(d) {
      const el = $('calc-norma');
      if (!el) return;
      const n = d.norma;
      const estadoTxt = n.estado === 'cumple' ? 'Cumple el límite' : (n.estado === 'supera' ? 'Supera el límite' : 'Por verificar');
      const perfil = api.perfilNorma(n.perfil);
      let limiteEditado = '';
      if (n.perfil === 'chile' && d.v) {
        const crit = perfil.criterios.find((c) => c.tramo === d.tramo);
        if (crit && Number(d.limiteTramo) !== crit.limiteTramo) {
          limiteEditado = ' (límite editado por el usuario; el perfil Chile indica ' + fmt(crit.limiteTramo) + '%)';
        }
      }
      const setTxt = (id, txt) => { const e = $(id); if (e) e.textContent = txt; };
      setTxt('calc-norma-titulo', 'Norma: ' + n.pais + ' — ' + n.documento);
      setTxt('calc-norma-edicion', '(' + n.edicion + ')');
      // Ronda 2, ítem 10: el bloque normativo se ordena (alcance,
      // excepción, fuente) y no se mezcla: la excepción del ramal sale
      // de la línea de criterio (donde vivía pegada al origen NEC) y
      // pasa a su propia línea en el desplegable. El motor la conserva
      // en el criterio (tests T1/T5 la fijan ahí); aquí solo se
      // presenta separada.
      const criterioVisible = n.criterio.replace(' El RIC N° 03 no se aplica a un ramal (punto 4.1).', '');
      setTxt('calc-norma-criterio', 'Criterio aplicado: ' + criterioVisible + limiteEditado);
      setTxt('calc-norma-estado-valor', estadoTxt);
      setTxt('calc-norma-estado-nota', n.nota);
      // País seleccionado con perfil normativo inactivo: se evalúa con
      // «otro» (límites editables) y se dice expresamente.
      const NOMBRES_PAIS = { espana: 'España', eeuu: 'EE. UU.', mexico: 'México', argentina: 'Argentina', peru: 'Perú' };
      const lineaPais = $('calc-norma-pais');
      if (lineaPais) {
        const nombre = d.perfilSeleccionado && NOMBRES_PAIS[d.perfilSeleccionado];
        lineaPais.hidden = !nombre;
        if (nombre) lineaPais.textContent = 'País seleccionado: ' + nombre + ' — criterio normativo no verificado; se aplican tus límites editables. La calculadora solo sugiere la tensión habitual.';
      }
      // Fuente del CRITERIO aplicado por tramo (condición 2, 5 dic 2026):
      // ramal → NEC 2023 210.19 (NFPA); alimentador/subalimentador → RIC
      // N°03 §5.1.3 (sec.cl). Sin criterio por tramo (Otro país, sin
      // veredicto), cae a la fuente del perfil o al texto sin enlace.
      const enlace = $('calc-norma-fuente');
      const textoSinEnlace = $('calc-norma-fuente-texto');
      const url = n.fuenteUrl || (n.fuente && n.fuente.url) || null;
      const textoEnlace = n.fuenteUrl ? n.fuenteCorta : (n.fuente && n.fuente.url ? n.fuente.apartado : null);
      if (enlace && textoSinEnlace) {
        if (url && textoEnlace) {
          enlace.hidden = false;
          textoSinEnlace.hidden = true;
          enlace.href = url;
          enlace.textContent = textoEnlace;
          const aviso = document.createElement('span');
          aviso.className = 'sr-only';
          aviso.textContent = '(abre en pestaña nueva)';
          enlace.appendChild(document.createTextNode(' '));
          enlace.appendChild(aviso);
        } else {
          enlace.hidden = true;
          textoSinEnlace.hidden = false;
          textoSinEnlace.textContent = n.fuenteTexto || 'Sin fuente normativa.';
        }
      }
      setTxt('calc-norma-alcance', 'Alcance: ' + n.alcance + ' Vigencia: ' + n.vigencia);
      // Excepción en su propia línea, solo cuando aplica (ramal en
      // Chile): no mezclada con el alcance ni con la fuente.
      const excEl = $('calc-norma-excepcion');
      if (excEl) {
        const esRamalChile = n.perfil === 'chile' && d.tramo === 'ramal';
        excEl.hidden = !esRamalChile;
        if (esRamalChile) excEl.textContent = 'Excepción: el RIC N° 03 no se aplica a un ramal (punto 4.1); el circuito se rige por el RIC N° 10.';
      }
      setTxt('calc-norma-verificado', 'Verificado: 5 dic 2026. ' + n.notaEstado);
    }

    function renderFormula(d) {
      const el = $('calc-formula-contenido');
      if (!el) return;
      const f = d.formula;
      let html = '<p><strong>Fórmula base:</strong> ' + f.formulaBase + '</p>';
      if (f.paso0) html += '<p><strong>Paso 0 (desde potencia):</strong> ' + f.paso0 + '</p>';
      html += '<p class="formula-sust"><code>' + f.sustitucion + '</code></p>';
      html += '<p><strong>Numerador:</strong> ' + f.numerador + '</p>';
      html += '<p>' + f.pasos.join('<br />') + '</p>';
      if (f.otroTramo) html += '<p><strong>Otro tramo:</strong> ' + f.otroTramo.texto + '</p>';
      // Marcha vs. arranque (auditoría 7 dic 2026): el arranque usa la
      // misma fórmula, con la corriente de arranque en vez de la de
      // marcha. La tensión que llega al arrancar es la que decide si la
      // bomba arranca.
      if (d.arranque) {
        html += '<p><strong>Al arrancar:</strong> con ' + fmtNum(d.arranque.I) + ' A, la caída es de ' + fmtNum(d.arranque.dU) + ' V (' + fmtNum(d.arranque.pct) + ' %) y llegan ' + api.textoTensionQueLlega(d.arranque.uFinal) + '. Misma fórmula, con la corriente de arranque en vez de la de marcha.</p>';
      }
      html += '<ul class="formula-terminos">';
      for (const t of f.terminos) html += '<li><var>' + t.s + '</var> — ' + t.d + '</li>';
      html += '</ul>';
      html += '<p>Si la placa indica potencia mecánica, divide por el rendimiento antes de ingresarla, o usa la corriente de placa directamente.</p>';
      html += '<p><strong>Resistividad (ρ):</strong> ' + f.rhoNota;
      if (f.rhoManual) html += ' <button type="button" class="btn-secundario" id="calc-rho-auto">Volver al cálculo automático</button>';
      html += '</p>';
      html += '<p><strong>Límites del modelo:</strong> ' + f.limitesModelo + '</p>';
      el.innerHTML = html;
    }

    function renderImpresion(d) {
      const el = $('calc-impresion');
      if (!el) return;
      const fechaEl = $('calc-impresion-fecha');
      const fecha = new Date().toLocaleDateString('es-CL', { day: 'numeric', month: 'long', year: 'numeric' });
      if (fechaEl) fechaEl.textContent = fecha;
      const cuerpo = $('calc-impresion-cuerpo');
      if (!cuerpo) return;
      if (!d) {
        cuerpo.innerHTML = '<p><strong>Ficha no disponible:</strong> revisa los valores indicados en la calculadora. No se imprime una ficha con resultados obsoletos.</p>';
        return;
      }
      const entradas = d.U + ' V' + (d.tensionManual ? ' (valor manual, sin verificar contra estándar)' : '') + ', ' + (d.sistema === 'monofasico' ? 'monofásico' : 'trifásico') + ', ' + d.tramo + ', ' + fmtNum(d.I) + ' A' + (d.arranque ? ', arranque ' + fmtNum(d.arranque.I) + ' A' : ', arranque no ingresado') + ', ' + fmt(d.L) + ' m, ' + d.material + ' ' + fmt(d.S) + ' mm²' + (d.seccionDesconocida ? ' (por confirmar)' : '') + (d.seccionManual ? ' (valor manual, sin verificar contra estándar)' : '') + ', ' + fmt(d.tempC) + ' °C, cos φ ' + fmt(d.cosPhi) + '. ρ efectiva ' + api.formatearRho(d.rhoEfectiva) + ' Ω·mm²/m (' + (d.rhoManual ? 'personalizada por el usuario' : 'de tabla, con corrección térmica') + ').';
      cuerpo.innerHTML =
        '<p><strong>Resultado:</strong> Caída ' + fmtNum(d.r.dU) + ' V (' + fmtNum(d.r.pct) + '%); llegan ' + api.textoTensionQueLlega(d.r.uFinal) + '. ' + (d.v ? (d.v.cumple ? 'Cumple' : 'No cumple') + ' el ' + fmt(d.v.limite) + '% en el tramo.' : 'Sin veredicto: declara el tramo.') + ' ' + (d.seccionDesconocida ? 'Pendiente de confirmar: la sección mínima es orientativa (por confirmar, solo en marcha). ' : '') + (d.v && !d.v.cumple ? 'Supera el criterio de diseño elegido; revisa la solución con un profesional. ' : '') + 'Límite aplicado: ' + fmt(d.limiteTramo) + '% en el tramo; ' + fmt(d.limiteTotal) + '% total' + (d.vt ? '' : ' (sin evaluar: falta la caída del otro tramo)') + '.</p>' +
        (d.arranque ? '<p><strong>Al arrancar:</strong> con ' + fmtNum(d.arranque.I) + ' A, caída ' + fmtNum(d.arranque.dU) + ' V (' + fmtNum(d.arranque.pct) + '%); llegan ' + api.textoTensionQueLlega(d.arranque.uFinal) + '.</p>' : '') +
        (d.ampacidad && d.ampacidad.supera ? '<p><strong>Alerta de ampacidad:</strong> la corriente de marcha (' + fmtNum(d.I) + ' A) supera la corriente admisible de referencia (' + d.ampacidad.admisible + ' A para ' + fmt(d.S) + ' mm² de cobre, ' + d.ampacidad.fuente + ').</p>' : '') +
        '<p><strong>Entradas:</strong> ' + entradas + '</p>' +
        '<p><strong>Norma:</strong> ' + d.norma.pais + ' — ' + d.norma.documento + ' (' + d.norma.edicion + '). ' + d.norma.criterio + '</p>' +
        '<p><strong>Fórmula:</strong> ' + d.formula.sustitucion + ' ' + d.formula.pasos.join(' ') + '</p>' +
        '<p>Resultado educativo. La selección final de conductores y protecciones requiere verificar las condiciones de instalación y la normativa aplicable.</p>';
    }

    function renderErrorCalc(errores) {
      const primero = errores[0];
      out.innerHTML = '<p><strong>No se pudo calcular:</strong> ' + primero.etiqueta + ': ' + primero.mensaje + ' Revisa los valores (todos deben ser mayores que 0; cos φ entre 0 y 1; temperatura entre 0 y 100 °C; límites entre 0 y 100 %).</p>';
      if (barra) {
        barra.className = 'barra-veredicto sin-veredicto';
        barra.textContent = 'Revisa los valores';
      }
      document.querySelectorAll('.comparador tr[data-seccion]').forEach((tr) => {
        tr.classList.remove('seleccionada');
        const marca = tr.querySelector('.comparador-marca');
        if (marca) marca.textContent = '';
      });
      const fEl = $('calc-formula-contenido');
      if (fEl) fEl.innerHTML = '<p><strong>Falta corregir:</strong> ' + primero.etiqueta + ': ' + primero.mensaje + ' La fórmula se muestra cuando los valores sean válidos; no se presenta una explicación anterior como actual.</p>';
      ultimoTexto = '';
      ultimoValido = false;
      renderImpresion(null);
    }

    // ---- Presupuesto (F2.2) ----
    function leerPresupuestoBase() {
      const reservaEl = $('pres-reserva');
      const tiraEl = $('pres-largo-tira');
      const neutroEl = $('pres-neutro');
      const reserva = reservaEl ? num(reservaEl.value) : 10;
      const largoTira = tiraEl ? num(tiraEl.value) : 3;
      const neutro = neutroEl ? neutroEl.value !== 'sin' : true;
      return { reservaPct: Number.isFinite(reserva) ? reserva : 10, largoTiraM: (Number.isFinite(largoTira) && largoTira > 0) ? largoTira : 3, neutro: neutro };
    }
    function entradasPresupuesto(d) {
      const base = leerPresupuestoBase();
      const cantidades = {};
      for (const id of ['fase', 'neutro', 'tierra', 'accesorios', 'termomagnetico', 'diferencial']) {
        if (pres.cantidades[id] !== undefined) cantidades[id] = pres.cantidades[id];
      }
      const precios = {};
      for (const id of ['fase', 'neutro', 'tierra', 'conduit', 'accesorios', 'termomagnetico', 'diferencial']) {
        if (pres.precios[id] !== undefined) precios[id] = pres.precios[id];
      }
      return {
        version: api.VERSION_PRESUPUESTO, U: d.U, sistema: d.sistema, L: d.L, S: d.S,
        material: d.material, neutro: base.neutro, reservaPct: base.reservaPct,
        largoTiraM: base.largoTiraM, cantidades: cantidades, precios: precios,
      };
    }
    function celdaSubtotal(p) {
      if (p.estado === 'pendiente') return 'Pendiente';
      if (p.estado === 'cantidad-cero') return '$0';
      if (p.estado === 'precio-invalido') return 'Precio no válido';
      if (p.estado === 'sin-precio') return 'Sin precio';
      return '$' + p.subtotal.toLocaleString('es-CL');
    }
    function renderPresupuesto(d, completo) {
      const cuerpo = $('pres-cuerpo');
      const totalEl = $('pres-total');
      const subEl = $('pres-subtotal');
      if (!cuerpo || !totalEl || !subEl) return;
      let est;
      try {
        est = api.calcularPresupuesto(entradasPresupuesto(d));
      } catch (e) {
        totalEl.textContent = 'Presupuesto no disponible: ' + e.message;
        subEl.textContent = '';
        const rollosEl = $('pres-rollos');
        if (rollosEl) rollosEl.textContent = '';
        const avisoCeroEl = $('pres-aviso-cero');
        if (avisoCeroEl) { avisoCeroEl.hidden = true; avisoCeroEl.textContent = ''; }
        return;
      }
      if (completo) {
        let html = '';
        for (const p of est.estimate.partidas) {
          const cantInput = (p.tipo === 'canalizacion')
            ? fmt(p.cantidad) + ' ' + p.unidad
            : '<input type="number" min="0" step="1" inputmode="numeric" data-pres-cantidad="' + p.id + '" value="' + (p.cantidad === null ? '' : p.cantidad) + '" aria-label="Cantidad de ' + p.material + '" />';
          const precioInput = '<input type="number" min="0" step="1" inputmode="numeric" data-pres-precio="' + p.id + '" value="' + (p.precioUnitario === null ? '' : p.precioUnitario) + '" aria-label="Precio unitario de ' + p.material + ' en pesos chilenos" />';
          const metros = p.metrosTotales !== null
            ? '<br /><span class="meta">' + fmtNum(p.metrosPorConductor) + ' m por conductor; ' + fmtNum(p.metrosTotales) + ' m en total</span>'
            : '';
          const hipotesis = p.hipotesisTexto ? '<br /><span class="meta">' + p.hipotesisTexto + '</span>' : '';
          const notaRef = p.notaReferencia ? '<br /><span class="meta pres-nota-ref">' + p.notaReferencia + '</span>' : '';
          const etiquetaPrecio = p.precioOrigen === 'referencia' && p.textoReferencia
            ? ' <span class="pres-referencia">' + p.textoReferencia + '</span>'
            : (p.precioOrigen === 'usuario' ? ' <span class="pres-editado">Editado por el usuario</span>' : '');
          html += '<tr data-partida="' + p.id + '"><td>' + p.material + '</td><td>' + p.especificacion + metros + hipotesis + notaRef + '</td><td>' + cantInput + '</td><td>' + precioInput + etiquetaPrecio + '</td><td data-pres-subtotal="' + p.id + '">' + celdaSubtotal(p) + '</td></tr>';
        }
        cuerpo.innerHTML = html;
      } else {
        for (const p of est.estimate.partidas) {
          const celda = cuerpo.querySelector('[data-pres-subtotal="' + p.id + '"]');
          if (celda) celda.textContent = celdaSubtotal(p);
          const fila = cuerpo.querySelector('tr[data-partida="' + p.id + '"]');
          if (fila) {
            // Etiqueta del precio: referencia (con su texto de origen),
            // editado por el usuario, o ninguna (sin precio). Al cambiar
            // de origen se quita la etiqueta vieja y se pone la nueva.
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
            // Nota de referencia (kit, protecciones): aparece solo con
            // precio de referencia; al editar el precio se quita.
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
      // Compra real por rollos: el total por metro y el total por rollos
      // se muestran juntos, sin confundirlos.
      const rollosEl = $('pres-rollos');
      if (rollosEl) {
        rollosEl.textContent = est.estimate.rollos && est.estimate.rollos.totalPorRollosTexto
          ? est.estimate.rollos.nota + ' ' + est.estimate.rollos.totalPorRollosTexto + '.'
          : '';
      }
      // Ronda 2, ítem 12: la línea del presupuesto ya NO vive dentro
      // del resultado: va después de él como «¿Cuánto costaría? Ver
      // presupuesto», sin el total (el total vive en el detalle).
      const resumenEl = $('calc-presupuesto-resumen');
      if (resumenEl) {
        resumenEl.innerHTML = '¿Cuánto costaría? <a href="#calc-presupuesto-detalle">Ver presupuesto</a>.';
      }
      // Ronda 2, ítem 12: aviso de precio $0 editado por el usuario
      // (el total NO cambia; solo se advierte junto al total).
      const avisoCeroEl = $('pres-aviso-cero');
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
      subEl.textContent = 'Subtotal de partidas con precio: $' + est.estimate.subtotalConPrecio.toLocaleString('es-CL');
    }

    // ---- Simulación guiada (F2.3) ----
    const CAMPO_IDS = {
      U: ['calc-U', 'sim-U'], I: ['calc-I', 'sim-I'], P: ['calc-P', 'sim-P'],
      L: ['calc-L', 'sim-L'], S: ['calc-S', 'sim-S'], tempC: ['calc-tempC', 'sim-tempC'],
      cosPhi: ['calc-cosPhi'], limiteTramo: ['calc-limite-tramo', 'sim-limite'],
      dUOtro: ['calc-dUOtro', 'sim-dUOtro'],
    };
    // «Ir al campo» (simulación): abre el <details> que contiene el campo
    // (ajustes o simulación guiada) y enfoca sin cambiar de sección.
    function enfocarCampo(clave) {
      const ids = CAMPO_IDS[clave] || [];
      if (!ids.length) return;
      const detSim = $('calc-simulacion-detalle');
      const simAbierto = !!(detSim && detSim.open);
      let id = ids[0];
      if (simAbierto && ids[1]) id = ids[1];
      const el = $(id);
      if (!el) return;
      if (id.indexOf('calc-') === 0) {
        if (['calc-tempC', 'calc-cosPhi', 'calc-limite-tramo', 'calc-limite-total', 'calc-dUOtro'].indexOf(id) !== -1) {
          const det = $('calc-ajustes');
          if (det) det.open = true;
        }
      } else if (id.indexOf('sim-') === 0) {
        if (detSim) detSim.open = true;
      }
      el.focus();
      if (typeof el.scrollIntoView === 'function') el.scrollIntoView({ behavior: reducido ? 'auto' : 'smooth', block: 'center' });
    }
    function renderSim(d) {
      const lista = $('sim-chequeos');
      const resumenEl = $('sim-resumen');
      if (!lista || !resumenEl) return;
      let res;
      try {
        res = api.revisarSimulacion({
          U: d.U, sistema: d.sistema, modo: d.modoEfectivo || d.modo,
          I: (d.modoEfectivo || d.modo) === 'potencia' ? undefined : num(estado.I),
          P: (d.modoEfectivo || d.modo) === 'potencia' ? num(estado.P) : undefined,
          L: d.L, S: d.S, material: d.material, tempC: d.tempC,
          cosPhi: d.cosPhi, rho: d.rhoManual ? d.rhoEfectiva : undefined,
          limiteTramo: d.limiteTramo, limiteTotal: d.limiteTotal,
          dUOtro: String(estado.dUOtro === undefined ? '' : estado.dUOtro).trim(),
          UOtro: String(estado.UOtro === undefined ? '' : estado.UOtro),
        });
      } catch (e) {
        res = { checks: [{ id: 'entradas', estado: 'error', titulo: 'Faltan datos o hay valores fuera de rango', detalle: e.message, causa: '', riesgo: '', solucion: 'Corrige los valores indicados.', campo: null }], resumen: { errores: 1, cumple: 0, advertencias: 0, porVerificar: 0 }, nota: 'No certifica la instalación.' };
      }
      const iconos = { error: '✕', cumple: '✓', advertencia: '⚠', 'por verificar': '○' };
      let html = '';
      for (const c of res.checks) {
        html += '<li class="sim-check ' + c.estado + '">';
        html += '<p><strong>' + iconos[c.estado] + ' ' + c.titulo + '</strong></p>';
        html += '<p>' + c.detalle + '</p>';
        if (c.causa) html += '<p>Causa: ' + c.causa + '</p>';
        if (c.riesgo) html += '<p>Riesgo: ' + c.riesgo + '</p>';
        if (c.solucion) html += '<p>Solución: ' + c.solucion + '</p>';
        if (c.campo) html += '<p><button type="button" class="btn-secundario" data-ir-campo="' + c.campo + '">Ir al campo</button></p>';
        html += '</li>';
      }
      lista.innerHTML = html;
      const r = res.resumen;
      resumenEl.textContent = 'Revisión: ' + r.errores + ' ' + (r.errores === 1 ? 'error' : 'errores') + ', ' + r.cumple + ' ' + (r.cumple === 1 ? 'cumple' : 'cumplen') + ', ' + r.advertencias + ' ' + (r.advertencias === 1 ? 'advertencia' : 'advertencias') + ', ' + r.porVerificar + ' por verificar. ' + res.nota;
    }

    // ---- Cálculo principal ----
    let ultimoDatos = null;
    // En la ruta de error, la simulación y el presupuesto no muestran
    // resultados viejos como actuales: la simulación informa la entrada
    // inválida y el presupuesto queda no disponible.
    function datosParaSimError() {
      // Temperatura vacía = NaN (no 0): la simulación debe marcar la entrada
      // inválida, no calcular con 0 °C en silencio (condición 1, 5 dic 2026).
      const tempVacia = String(estado.tempC === undefined ? '' : estado.tempC).trim() === '';
      return {
        U: tensionEfectiva(), sistema: estado.sistema, modo: estado.modo,
        modoEfectivo: modoEfectivo(),
        L: num(estado.L), S: seccionEfectiva(),
        material: estado.material, tempC: tempVacia ? NaN : num(estado.tempC), cosPhi: num(estado.cosPhi),
        rhoManual: String(estado.rho === undefined ? '' : estado.rho).trim() !== '',
        rhoEfectiva: NaN, limiteTramo: num(estado.limiteTramo), limiteTotal: num(estado.limiteTotal),
      };
    }
    function renderPresupuestoError(mensaje) {
      const cuerpo = $('pres-cuerpo');
      const totalEl = $('pres-total');
      const subEl = $('pres-subtotal');
      if (cuerpo) cuerpo.innerHTML = '';
      if (totalEl) totalEl.textContent = mensaje;
      if (subEl) subEl.textContent = '';
      const avisoCeroEl = $('pres-aviso-cero');
      if (avisoCeroEl) { avisoCeroEl.hidden = true; avisoCeroEl.textContent = ''; }
    }
    // Valor que aplica el botón «Aplicar … V» de la sugerencia de tensión
    // (220 V por defecto, Chile; cambia con el país y el sistema).
    let sugerenciaAplicar = 220;

    // Distancia máxima (pregunta inversa, sondeo §3 cambio 8): se despeja
    // L de la fórmula del motor v9 (sin tocarlo): monofásico
    // ΔU = 2·L·ρ·I/S → L = ΔUmax·S/(2·ρ·I); trifásico
    // ΔU = √3·L·ρ·I·cosφ/S → L = ΔUmax·S/(√3·ρ·I·cosφ).
    function distanciaMaxima(d) {
      const dUmax = d.U * d.limiteTramo / 100;
      const factor = d.sistema === 'trifasico'
        ? Math.sqrt(3) * d.I * d.rhoEfectiva * d.cosPhi
        : 2 * d.I * d.rhoEfectiva;
      if (!(factor > 0) || !(dUmax > 0)) return null;
      return { dUmax: dUmax, Lmax: dUmax * d.S / factor };
    }
    function renderDistanciaMaxima(d) {
      const dmEl = $('calc-distancia-maxima');
      if (!dmEl) return;
      if (!d) {
        dmEl.textContent = 'Revisa los valores de la calculadora para ver la distancia máxima.';
        return;
      }
      const dm = distanciaMaxima(d);
      dmEl.textContent = dm
        ? 'Con ' + fmt(d.S) + ' mm², ' + fmt(d.U) + ' V y ' + fmtNum(d.I) + ' A, la distancia máxima con el límite de ' + fmt(d.limiteTramo) + ' % (' + fmtNum(dm.dUmax) + ' V) es ' + fmtNum(dm.Lmax) + ' m.'
        : 'Revisa los valores de la calculadora para ver la distancia máxima.';
    }
    function calcular() {
      const errores = validar();
      mostrarErrores(errores);
      syncManuales();
      // Aviso de longitud larga (consenso 2–0): L>500 m no bloquea, solo
      // avisa. Aviso de discrepancia en modo dual (posición GPT del
      // sondeo §2: avisar y preguntar cuál manda, sin recálculo
      // instantáneo silencioso; el selector de prioridad es la pregunta):
      // si no cuadran, se avisa con los valores y se dice cuál se usó;
      // si cuadran, se muestra el derivado como confirmación.
      const avisoLarga = $('aviso-calc-L-larga');
      if (avisoLarga) avisoLarga.hidden = !(num(estado.L) > 500);
      const avisoDisc = $('calc-aviso-discrepancia');
      function ocultarDiscrepancia() { if (avisoDisc) { avisoDisc.hidden = true; avisoDisc.textContent = ''; } }
      // Sugerencia de tensión (F1.5): solo sugiere la tensión habitual del
      // país seleccionado cuando la efectiva difiere; nunca cambia nada por
      // sí sola. Chile: 220/380 V (verificado); resto: medidas-caida.js.
      const sug = $('calc-sugerencia-tension');
      if (sug) {
        const uEf = tensionEfectiva();
        let mostrar = false;
        let texto = null;
        let valorAplicar = 220;
        const M = window.MedidasCaida;
        if (M && M.tensionSugerida && M.tensionesPorPais) {
          try {
            const mono = M.tensionesPorPais(estado.perfil, 'monofasico');
            const tri = M.tensionesPorPais(estado.perfil, 'trifasico');
            const valores = mono.concat(tri).map((t) => t.valor);
            if (valores.length > 0 && valores.indexOf(uEf) === -1) {
              mostrar = true;
              const nombre = (mono[0] || tri[0]).paisNombre;
              const etiquetas = mono.concat(tri).map((t) => t.etiqueta).join(' / ');
              texto = 'La tensión habitual en ' + nombre + ' es ' + etiquetas + '.';
              const sugSistema = M.tensionSugerida(estado.perfil, estado.sistema);
              valorAplicar = sugSistema ? sugSistema.valor : valores[0];
            }
          } catch (e) { mostrar = false; }
        } else {
          const perfil = estado.perfil === 'chile' ? api.perfilNorma('chile') : null;
          mostrar = !!(perfil && perfil.tensionSugerida && [220, 380].indexOf(uEf) === -1);
          if (mostrar) texto = perfil.tensionSugerida.texto;
        }
        sug.hidden = !mostrar;
        if (mostrar) {
          const textoEl = $('calc-sugerencia-texto');
          if (textoEl && texto) textoEl.textContent = texto;
          const btn = $('calc-aplicar-tension');
          if (btn) btn.textContent = 'Aplicar ' + valorAplicar + ' V';
          sugerenciaAplicar = valorAplicar;
        }
      }
      const neutroWrap = $('pres-neutro-wrap');
      if (neutroWrap) neutroWrap.hidden = estado.sistema !== 'trifasico';
      if (errores.length > 0) {
        renderErrorCalc(errores);
        ultimoDatos = null;
        renderSim(datosParaSimError());
        renderPresupuestoError('Presupuesto no disponible: revisa los valores de la calculadora.');
        renderDistanciaMaxima(null);
        ocultarDiscrepancia();
        anunciar('Revisa los valores: ' + errores[0].etiqueta + ': ' + errores[0].mensaje, false);
        return;
      }
      let d;
      try {
        d = leerCalculo();
      } catch (e) {
        renderErrorCalc([{ key: '', inputId: '', etiqueta: 'Cálculo', mensaje: e.message, enAjustes: false }]);
        ultimoDatos = null;
        renderSim(datosParaSimError());
        renderPresupuestoError('Presupuesto no disponible: revisa los valores de la calculadora.');
        renderDistanciaMaxima(null);
        ocultarDiscrepancia();
        anunciar('Revisa los valores: ' + e.message, false);
        return;
      }
      ultimoDatos = d;
      // Discrepancia dual: si no cuadran, se avisa cuál sería la corriente
      // estimada y que el cálculo usó el dato prioritario; si cuadran, se
      // muestra el derivado como confirmación. Nada se sustituye.
      if (d.modo === 'ambos' && d.discrepancia !== null && d.discrepancia > 5) {
        avisoDisc.className = 'aviso-discrepancia';
        avisoDisc.textContent = 'La corriente y la potencia no cuadran: con ' + fmtNum(d.Pingresada) + ' W a ' + fmt(d.U) + ' V (cos φ ' + fmt(d.cosPhi) + ') la corriente sería ' + fmtNum(d.iEstimada) + ' A, no ' + fmtNum(d.Iingresada) + ' A (discrepancia ' + fmtNum(d.discrepancia) + ' %). El cálculo usa la ' + (d.prioridad === 'potencia' ? 'potencia' : 'corriente') + '. Revisa cuál dato está mal: no se puede saber cuál de los dos es.';
        avisoDisc.hidden = false;
      } else if (d.modo === 'ambos' && d.discrepancia !== null) {
        avisoDisc.className = 'aviso-ok';
        avisoDisc.textContent = 'La corriente y la potencia cuadran: con ' + fmtNum(d.Pingresada) + ' W a ' + fmt(d.U) + ' V (cos φ ' + fmt(d.cosPhi) + ') la corriente sería ' + fmtNum(d.iEstimada) + ' A (discrepancia ' + fmtNum(d.discrepancia) + ' %). El cálculo usa la ' + (d.prioridad === 'potencia' ? 'potencia' : 'corriente') + '.';
        avisoDisc.hidden = false;
      } else {
        ocultarDiscrepancia();
      }
      renderResultado(d);
      renderNorma(d);
      // Ronda v4-opt, D8: lo plegado se renderiza BAJO DEMANDA (al abrir
      // su <details>), no en la carga: fórmula, distancia máxima y
      // simulación. El presupuesto actualiza siempre su resumen visible;
      // la tabla completa solo se construye con el detalle abierto
      // (renderPresupuesto con completo=false actualiza totales y
      // resumen sin tocar la tabla).
      if (estaAbierto('calc-formula')) renderFormula(d);
      if (estaAbierto('calc-distancia-maxima-detalle')) renderDistanciaMaxima(d);
      renderImpresion(d);
      renderPresupuesto(d, estaAbierto('calc-presupuesto-detalle'));
      if (estaAbierto('calc-simulacion-detalle')) renderSim(d);
      anunciar('Caída ' + fmtNum(d.r.dU) + ' V (' + fmtNum(d.r.pct) + '%), llegan ' + api.textoTensionQueLlega(d.r.uFinal) + '. ' + (d.v ? (d.v.cumple ? 'Cumple' : 'No cumple') + ' el ' + fmt(d.v.limite) + '% en el tramo.' : 'Sin veredicto.'), false);
    }


    // ---- Eventos del formulario ----
    form.addEventListener('input', (ev) => {
      const el = ev.target;
      // Controles del presupuesto: no recalculan lo eléctrico.
      if (el.closest && el.closest('#calc-presupuesto')) {
        if (el.id === 'pres-reserva' || el.id === 'pres-largo-tira') {
          if (ultimoDatos) renderPresupuesto(ultimoDatos, true);
        }
        return;
      }
      // Selects y radios se atienden en 'change' (en Chrome disparan
      // también 'input': atenderlos aquí duplicaría el cálculo).
      if (el.tagName === 'SELECT' || el.type === 'radio') return;
      if (!el.dataset || el.dataset.estado === undefined) return;
      const key = el.dataset.estado;
      estado[key] = el.value;
      if (!programatico && (key === 'limiteTramo' || key === 'limiteTotal')) {
        limitesEditados = true;
        limitesPersonalizados = { tramo: estado.limiteTramo, total: estado.limiteTotal };
      }
      syncContrapartes(el);
      calcular();
    });
    form.addEventListener('change', (ev) => {
      const el = ev.target;
      if (el.closest && el.closest('#calc-presupuesto')) {
        if (el.id === 'pres-neutro') {
          // La hipótesis de conductores cambia: se resetean sus cantidades.
          delete pres.cantidades.fase; delete pres.cantidades.neutro; delete pres.cantidades.tierra;
          if (ultimoDatos) renderPresupuesto(ultimoDatos, true);
        }
        return;
      }
      if (!el.dataset || el.dataset.estado === undefined) return;
      const key = el.dataset.estado;
      if (el.type === 'radio') {
        if (!el.checked) return;
        estado[key] = el.value;
      } else {
        estado[key] = el.value;
      }
      syncContrapartes(el);
      if (key === 'modo') syncModo();
      if (key === 'perfil') {
        estado.perfil = el.value;
        if (el.value === 'chile' && limitesEditados && limitesPersonalizados) {
          const actual = { tramo: estado.limiteTramo, total: estado.limiteTotal };
          if (actual.tramo !== '3' || actual.total !== '5') {
            programatico = true;
            estado.limiteTramo = '3';
            estado.limiteTotal = '5';
            const lt = $('calc-limite-tramo');
            const lto = $('calc-limite-total');
            if (lt) lt.value = '3';
            if (lto) lto.value = '5';
            const slt = $('sim-limite');
            if (slt) slt.value = '3';
            programatico = false;
            const aviso = $('calc-aviso-limite');
            if (aviso) aviso.hidden = false;
          }
        } else {
          const aviso = $('calc-aviso-limite');
          if (aviso) aviso.hidden = true;
        }
        reconstruirOpcionesU();
        calcular();
        return;
      }
      if (key === 'sistema') {
        // La hipótesis de conductores cambia con el sistema.
        delete pres.cantidades.fase; delete pres.cantidades.neutro; delete pres.cantidades.tierra;
        reconstruirOpcionesU();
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

    // Presupuesto: cantidades y precios (delegación; solo totales, sin
    // re-render completo para no perder el foco mientras se escribe).
    const presCuerpo = $('pres-cuerpo');
    if (presCuerpo) {
      presCuerpo.addEventListener('input', (ev) => {
        const el = ev.target;
        const idCant = el.getAttribute('data-pres-cantidad');
        const idPrecio = el.getAttribute('data-pres-precio');
        if (idCant) pres.cantidades[idCant] = el.value;
        if (idPrecio) pres.precios[idPrecio] = el.value;
        if (ultimoDatos) renderPresupuesto(ultimoDatos, false);
      });
    }

    // «Ir al campo» en la simulación (delegación).
    const simLista = $('sim-chequeos');
    if (simLista) {
      simLista.addEventListener('click', (ev) => {
        const btn = ev.target.closest ? ev.target.closest('[data-ir-campo]') : null;
        if (btn) enfocarCampo(btn.getAttribute('data-ir-campo'));
      });
    }

    // Enlaces de los valores del resultado (delegación): cada dato del
    // resultado enlaza a su campo de origen (o a su paso del método, si
    // es calculado). Con JS se abre el <details> que contiene el destino
    // y se enfoca el campo con foco visible; sin JS, el ancla nativa
    // desplaza la página. Nunca se pierde el estado del cálculo.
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

    // Fórmula: «Volver al cálculo automático» (delegación; el contenido se
    // re-renderiza en cada cálculo).
    const formulaEl = $('calc-formula-contenido');
    if (formulaEl) {
      formulaEl.addEventListener('click', (ev) => {
        if (ev.target && ev.target.id === 'calc-rho-auto') {
          programatico = true;
          estado.rho = '';
          const rhoEl = $('calc-rho');
          if (rhoEl) rhoEl.value = '';
          programatico = false;
          calcular();
        }
      });
    }

    // ---- Botones ----
    // Botón con el resultado («Ver resultado» / «Calcular mi caída de
    // tensión ↓») OMITIDO el 9 dic 2026 (decisión de diseño del equipo;
    // F1.2 provisional, sin prueba con personas antes del 19 dic 2026).
    // La validación no se pierde: calcular() —que corre en cada input—
    // ya llama a validar() + mostrarErrores(), así que los errores se
    // ven junto al campo al escribir, sin botón que los dispare.

    const btnReset = $('calc-reset-limites');
    if (btnReset) {
      btnReset.addEventListener('click', () => {
        programatico = true;
        estado.limiteTramo = '3';
        estado.limiteTotal = '5';
        const lt = $('calc-limite-tramo');
        const lto = $('calc-limite-total');
        if (lt) lt.value = '3';
        if (lto) lto.value = '5';
        const slt = $('sim-limite');
        if (slt) slt.value = '3';
        programatico = false;
        limitesEditados = false;
        limitesPersonalizados = null;
        const aviso = $('calc-aviso-limite');
        if (aviso) aviso.hidden = true;
        calcular();
      });
    }

    const btnPreset = $('calc-preset');
    if (btnPreset) {
      btnPreset.addEventListener('click', () => {
        const c = api.CASO_PRECARGADO_CIDES;
        programatico = true;
        estado.U = String(c.U);
        estado.Umanual = '';
        estado.sistema = c.sistema;
        estado.tramo = c.tramo;
        estado.I = String(c.I);
        // Auditoría 7 dic 2026: el caso precargado incluye la corriente de
        // arranque supuesta de la C2s (50 A, explícita como supuesta).
        estado.Iarranque = '50';
        estado.L = String(c.L);
        estado.S = String(c.S);
        estado.Scustom = '';
        estado.material = c.material;
        estado.tempC = String(c.tempC);
        estado.rho = '';
        estado.modo = 'corriente';
        const set = (id, v) => { const el = $(id); if (el) el.value = v; };
        set('calc-U', String(c.U)); set('sim-U', String(c.U));
        set('calc-U-manual', ''); set('sim-U-manual', '');
        set('calc-sistema', c.sistema); set('sim-sistema', c.sistema);
        set('calc-tramo', c.tramo);
        set('calc-I', String(c.I)); set('calc-I-slider', String(c.I)); set('sim-I', String(c.I));
        set('calc-Iarranque', '50');
        set('calc-L', String(c.L)); set('calc-L-slider', String(c.L)); set('sim-L', String(c.L));
        set('calc-S', String(c.S)); set('sim-S', String(c.S));
        set('calc-S-custom', '');
        set('calc-material', c.material); set('sim-material', c.material);
        set('calc-tempC', String(c.tempC)); set('sim-tempC', String(c.tempC));
        set('calc-rho', '');
        estado.prioridad = 'corriente';
        form.querySelectorAll('input[name="modo"], input[name="modo-sim"]').forEach((r) => { r.checked = r.value === 'corriente'; });
        form.querySelectorAll('input[name="prioridad"], input[name="prioridad-sim"]').forEach((r) => { r.checked = r.value === 'corriente'; });
        programatico = false;
        reconstruirOpcionesU();
        syncModo();
        calcular();
      });
    }

    const btnRestaurar = $('calc-restaurar-limite');
    if (btnRestaurar) {
      btnRestaurar.addEventListener('click', () => {
        if (!limitesPersonalizados) return;
        programatico = true;
        estado.limiteTramo = String(limitesPersonalizados.tramo);
        estado.limiteTotal = String(limitesPersonalizados.total);
        const lt = $('calc-limite-tramo');
        const lto = $('calc-limite-total');
        if (lt) lt.value = String(limitesPersonalizados.tramo);
        if (lto) lto.value = String(limitesPersonalizados.total);
        const slt = $('sim-limite');
        if (slt) slt.value = String(limitesPersonalizados.tramo);
        programatico = false;
        const aviso = $('calc-aviso-limite');
        if (aviso) aviso.hidden = true;
        calcular();
      });
    }

    const btnAplicarTension = $('calc-aplicar-tension');
    if (btnAplicarTension) {
      btnAplicarTension.addEventListener('click', () => {
        programatico = true;
        estado.U = String(sugerenciaAplicar);
        estado.Umanual = '';
        const u1 = $('calc-U');
        const u2 = $('sim-U');
        if (u1) u1.value = String(sugerenciaAplicar);
        if (u2) u2.value = String(sugerenciaAplicar);
        const m1 = $('calc-U-manual');
        const m2 = $('sim-U-manual');
        if (m1) m1.value = '';
        if (m2) m2.value = '';
        programatico = false;
        const sug = $('calc-sugerencia-tension');
        if (sug) sug.hidden = true;
        calcular();
      });
    }

    const btnCopiar = $('calc-copiar');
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

    // Mensaje para enviar el resultado al instalador (correo y
    // WhatsApp comparten el mismo texto: resultado, datos pendientes y
    // síntoma). Ronda 2, ítem 12: el WhatsApp usa wa.me/56944069154 con
    // el texto prellenado; el correo ya existía (auditoría 7 dic 2026).
    function lineasMensajeCaida(d) {
      const pendientes = [];
      if (!d.arranque) pendientes.push('corriente de arranque (no ingresada)');
      if (d.seccionDesconocida) pendientes.push('sección del cable (por confirmar)');
      if (!d.vt) pendientes.push('caída del otro tramo (no ingresada)');
      const lineas = [
        'Consulta desde CABLE VIVO — Calculadora de caída de tensión',
        '',
        'Resultado: caída ' + fmtNum(d.r.dU) + ' V (' + fmtNum(d.r.pct) + '%); llegan ' + api.textoTensionQueLlega(d.r.uFinal) + '. ' + (d.v ? (d.v.cumple ? 'Cumple' : 'No cumple') + ' el ' + fmt(d.v.limite) + '% en el tramo.' : 'Sin veredicto: declara el tramo.'),
      ];
      if (d.arranque) lineas.push('Al arrancar: con ' + fmtNum(d.arranque.I) + ' A, caída ' + fmtNum(d.arranque.dU) + ' V (' + fmtNum(d.arranque.pct) + '%); llegan ' + api.textoTensionQueLlega(d.arranque.uFinal) + '.');
      if (d.sMin !== null) lineas.push('Sección mínima que cumple (solo en marcha): ' + d.sMin + ' mm².' + (d.arranqueMin ? ' Al arrancar, con ' + d.sMin + ' mm² llegan ' + api.textoTensionQueLlega(d.arranqueMin.uFinal) + '.' : ''));
      if (d.ampacidad && d.ampacidad.supera) lineas.push('Alerta: la corriente de marcha (' + fmtNum(d.I) + ' A) supera la corriente admisible de este cable (' + d.ampacidad.admisible + ' A para ' + fmt(d.S) + ' mm² de cobre, ' + d.ampacidad.fuente + ').');
      lineas.push(
        '',
        'Datos ingresados:',
        '- Tensión: ' + fmt(d.U) + ' V, ' + (d.sistema === 'monofasico' ? 'monofásico' : 'trifásico') + ', ' + d.tramo,
        '- Corriente de marcha: ' + fmtNum(d.I) + ' A' + (d.modoEfectivo === 'potencia' ? ' (desde ' + fmtNum(d.Pingresada) + ' W)' : ''),
        '- Corriente de arranque: ' + (d.arranque ? fmtNum(d.arranque.I) + ' A' : 'no ingresada'),
        '- Longitud: ' + fmt(d.L) + ' m',
        '- Sección: ' + (d.seccionDesconocida ? 'por confirmar («No la conozco»); mínima orientativa ' + d.sMin + ' mm²' : fmt(d.S) + ' mm²'),
        '- Material: ' + d.material + ', ' + fmt(d.tempC) + ' °C, cos φ ' + fmt(d.cosPhi),
        '- Límite elegido: ' + fmt(d.limiteTramo) + '% en el tramo; ' + fmt(d.limiteTotal) + '% total',
        '',
        'Datos pendientes: ' + (pendientes.length > 0 ? pendientes.join('; ') : 'ninguno'),
        '',
        'Síntoma: [escribe aquí qué le pasa a tu equipo: por ejemplo, la bomba a veces no arranca, salta el automático o se calienta]',
      );
      return lineas;
    }

    // Botón «Enviar por correo» (auditoría 7 dic 2026): prepara un correo
    // a contacto@cablevivo.cl con el resultado, los datos pendientes y
    // el síntoma (el visitante escribe su síntoma en el cuerpo, que
    // trae el espacio marcado entre corchetes). mailto con asunto y
    // cuerpo prellenados, con los valores reales del cálculo.
    const btnCorreo = $('calc-correo');
    if (btnCorreo) {
      btnCorreo.addEventListener('click', () => {
        if (!ultimoValido || !ultimoDatos) {
          btnCorreo.textContent = 'Nada que enviar: revisa los valores';
          setTimeout(() => { btnCorreo.textContent = 'Enviar por correo a contacto@cablevivo.cl'; }, 3000);
          return;
        }
        const d = ultimoDatos;
        const lineas = lineasMensajeCaida(d);
        const asunto = 'Consulta por caída de tensión — CABLE VIVO';
        window.location.href = 'mailto:contacto@cablevivo.cl?subject=' + encodeURIComponent(asunto) + '&body=' + encodeURIComponent(lineas.join('\n'));
      });
    }

    // Botón «Enviar por WhatsApp» (ronda 2, ítem 12): mismo mensaje que
    // el correo, al WhatsApp del instalador (+56 9 4406 9154).
    const btnWhatsapp = $('calc-whatsapp');
    if (btnWhatsapp) {
      btnWhatsapp.addEventListener('click', () => {
        if (!ultimoValido || !ultimoDatos) {
          btnWhatsapp.textContent = 'Nada que enviar: revisa los valores';
          setTimeout(() => { btnWhatsapp.textContent = 'Enviar por WhatsApp'; }, 3000);
          return;
        }
        const d = ultimoDatos;
        const texto = lineasMensajeCaida(d).join('\n');
        window.open('https://wa.me/56944069154?text=' + encodeURIComponent(texto), '_blank', 'noopener');
      });
    }

    const btnImprimir = $('calc-imprimir');
    const avisoImprimir = $('calc-imprimir-aviso');
    if (btnImprimir) {
      btnImprimir.addEventListener('click', () => {
        const errores = validar();
        mostrarErrores(errores);
        if (errores.length > 0 || !ultimoValido) {
          if (avisoImprimir) {
            avisoImprimir.textContent = 'Corrige los valores indicados antes de imprimir: ' + (errores[0] ? errores[0].etiqueta + ': ' + errores[0].mensaje : 'revisa los valores.');
            avisoImprimir.hidden = false;
          }
          if (errores[0]) {
            if (errores[0].enAjustes) {
              const det = $('calc-ajustes');
              if (det) det.open = true;
            }
            const campo = $(errores[0].inputId);
            if (campo) campo.focus();
          }
          return;
        }
        if (avisoImprimir) avisoImprimir.hidden = true;
        window.print();
      });
    }

    syncModo();
    reconstruirOpcionesU();
    // Ronda v4-opt, D8: render bajo demanda de lo plegado. Al abrir el
    // <details>, su contenido se genera con los últimos datos calculados
    // (ultimoDatos); si aún no hay cálculo válido, queda el contenido
    // estático inicial.
    function estaAbierto(id) {
      const el = $(id);
      return !!(el && el.open);
    }
    function alAbrir(id, fn) {
      const el = $(id);
      if (!el) return;
      el.addEventListener('toggle', () => {
        if (el.open && ultimoDatos) fn(ultimoDatos);
      });
    }
    alAbrir('calc-formula', (d) => renderFormula(d));
    alAbrir('calc-distancia-maxima-detalle', (d) => renderDistanciaMaxima(d));
    alAbrir('calc-simulacion-detalle', (d) => renderSim(d));
    alAbrir('calc-presupuesto-detalle', (d) => renderPresupuesto(d, true));
    calcular();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
