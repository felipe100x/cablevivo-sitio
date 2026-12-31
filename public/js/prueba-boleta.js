// prueba-boleta.js — Prototipo pista 4 (copia 7 dic 2026).
// Flujo: archivo (imagen/PDF) -> OCR 100% en cliente (Tesseract.js
// autoalojado, lazy) -> extracción (boleta-extractor.js) -> campos
// editables -> cálculo con el motor solar v7 (calculadora-solar.js) ->
// puerta de email (consentimiento separado) -> informe en pantalla.
// Privacidad: la boleta nunca se sube ni se guarda; en esta prueba el
// Frente B (10 dic 2026): el email se registra en /api/lead-boleta
// (KV LEADS_KV) cuando el backend está configurado; sin él, la función
// responde 503 y el informe solo se muestra en pantalla.
// Cifras: solo chilenas (artículo solar PUBLICADO 6 dic 2026). BT1 T6 Enel
// $204,48/kWh neto consumo, $110,46/kWh neto inyección (pliego Enel de
// diciembre de 2026). Net Billing Ley 21.118. Sin garantía de ahorro, sin
// cifras de España.
'use strict';
(function () {
  var $ = function (id) { return document.getElementById(id); };
  var estado = { empresa: null, consumo: null, monto: null, calculado: null };
  var workerOCR = null;
  var ocrCargando = null;

  function fmtCL(n) { return Math.round(n).toLocaleString('es-CL'); }
  function fmt1(n) { return n.toLocaleString('es-CL', { minimumFractionDigits: 1, maximumFractionDigits: 1 }); }
  function fmt2(n) { return n.toLocaleString('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }

  function cargarScript(src) {
    return new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = src; s.onload = res; s.onerror = function () { rej(new Error('No se pudo cargar ' + src)); };
      document.head.appendChild(s);
    });
  }

  async function obtenerWorkerOCR(progreso) {
    if (workerOCR) return workerOCR;
    if (ocrCargando) return ocrCargando;
    ocrCargando = (async function () {
      if (!window.Tesseract) await cargarScript('/js/vendor/tesseract/tesseract.min.js');
      var w = await window.Tesseract.createWorker('spa', 1, {
        workerPath: '/js/vendor/tesseract/worker.min.js',
        corePath: '/js/vendor/tesseract/core/',
        langPath: '/js/vendor/tesseract/tessdata/',
        cacheMethod: 'none',
        logger: function (m) {
          if (m.status === 'recognizing text' && progreso) progreso(m.progress);
        },
      });
      workerOCR = w;
      return w;
    })();
    return ocrCargando;
  }

  async function ocrImagen(fuente) {
    var t0 = performance.now();
    var estadoEl = $('estado-ocr');
    estadoEl.textContent = 'Leyendo tu boleta en tu navegador… (la primera vez descarga el modelo de lectura, ~1,1 MB, solo en tu equipo)';
    var w = await obtenerWorkerOCR(function (p) {
      estadoEl.textContent = 'Leyendo tu boleta… ' + Math.round(p * 100) + '%';
    });
    var r = await w.recognize(fuente);
    var ms = Math.round(performance.now() - t0);
    return { texto: r.data.text, confianza: r.data.confidence, ms: ms };
  }

  async function pdfAPrimeraPagina(file) {
    var pdfjs = await import('/js/vendor/pdfjs/pdf.min.mjs');
    pdfjs.GlobalWorkerOptions.workerSrc = '/js/vendor/pdfjs/pdf.worker.min.mjs';
    var buf = await file.arrayBuffer();
    var pdf = await pdfjs.getDocument({ data: buf }).promise;
    var page = await pdf.getPage(1);
    var viewport = page.getViewport({ scale: 2 });
    var canvas = document.createElement('canvas');
    canvas.width = viewport.width; canvas.height = viewport.height;
    await page.render({ canvasContext: canvas.getContext('2d'), viewport: viewport }).promise;
    return canvas;
  }

  function mostrarExtraccion(texto, confianza, ms) {
    var ext = window.BoletaExtractor.extraer(texto);
    estado.empresa = ext.comercializadora;
    estado.consumo = ext.consumoKwh;
    estado.monto = ext.montoPesos;
    $('boleta-empresa').value = ext.comercializadora || '';
    $('boleta-consumo').value = ext.consumoKwh || '';
    $('boleta-monto').value = ext.montoPesos || '';
    var faltan = [];
    if (!ext.comercializadora) faltan.push('comercializadora');
    if (!ext.consumoKwh) faltan.push('consumo en kWh');
    if (!ext.montoPesos) faltan.push('monto');
    $('estado-ocr').textContent = 'Lectura lista en ' + (ms / 1000).toFixed(1) + ' s (confianza ' + Math.round(confianza) + '%). '
      + (faltan.length ? 'No se pudo leer: ' + faltan.join(', ') + '. Escríbelo a mano abajo.' : 'Revisa los datos abajo y corrige si algo está mal.');
    var det = $('texto-ocr-detalle');
    det.hidden = false;
    $('texto-ocr').textContent = texto;
    $('peso-ocr').textContent = 'OCR en cliente: motor Tesseract.js (63 KB) + modelo español (1,1 MB, solo al leer). La boleta no se subió a ningún servidor.';
  }

  async function procesarArchivo(file) {
    var estadoEl = $('estado-ocr');
    try {
      var fuente;
      if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
        estadoEl.textContent = 'Convirtiendo la primera página del PDF a imagen, en tu navegador…';
        fuente = await pdfAPrimeraPagina(file);
      } else {
        fuente = file;
      }
      var r = await ocrImagen(fuente);
      mostrarExtraccion(r.texto, r.confianza, r.ms);
    } catch (e) {
      estadoEl.textContent = 'No se pudo leer la boleta en tu navegador (' + e.message + '). Escribe los datos a mano en el paso 2.';
    }
  }

  function calcular() {
    var errEl = $('error-calculo');
    errEl.hidden = true;
    var consumo = Number(String($('boleta-consumo').value).replace(',', '.'));
    var empresa = $('boleta-empresa').value.trim() || null;
    var monto = Number(String($('boleta-monto').value).replace(',', '.'));
    if (!Number.isFinite(consumo) || consumo <= 0) {
      errEl.textContent = 'Ingresa tu consumo mensual en kWh (un número mayor que 0).';
      errEl.hidden = false;
      return;
    }
    estado.empresa = empresa;
    estado.consumo = consumo;
    estado.monto = Number.isFinite(monto) && monto > 0 ? monto : null;
    var api = window.CalculadoraSolar;
    // Santiago, panel 550 W, PR 0,80, margen activado (spec v7 §4).
    var sinMargen = api.generacionPorPanel(550, 5.73, 0.80);
    var conMargen = api.generacionPorPanel(550, 5.73 * 0.92, 0.80);
    var paneles = api.panelesNecesarios(consumo, conMargen);
    var kwp = api.potenciaInstalada(paneles, 550);
    var techo = Math.ceil(paneles * 2.58);
    var genSistema = paneles * conMargen;
    var junio = paneles * api.generacionPorPanel(550, 3.45, 0.80);
    var enero = paneles * api.generacionPorPanel(550, 7.68, 0.80);
    estado.calculado = { consumo: consumo, sinMargen: sinMargen, conMargen: conMargen, paneles: paneles, kwp: kwp, techo: techo, genSistema: genSistema, junio: junio, enero: enero };
    var html = '<p><strong>Con estos datos, necesitas ' + paneles + ' paneles de 550 W.</strong></p>'
      + '<ul>'
      + '<li><strong>Paneles:</strong> ' + paneles + ' paneles de 550 W, con ' + fmt2(kwp) + ' kWp de potencia instalada.</li>'
      + '<li><strong>Techo:</strong> ' + techo + ' m² aproximadamente.</li>'
      + '<li><strong>Generación por panel:</strong> ' + fmt1(sinMargen) + ' kWh/mes sin margen; ' + fmt1(conMargen) + ' kWh/mes con margen (HSP efectiva 5,27).</li>'
      + '<li><strong>Generación mensual estimada del sistema:</strong> ' + fmt1(genSistema) + ' kWh/mes. Es un promedio mensual, no una garantía de generación ni de ahorro en pesos.</li>'
      + '<li><strong>Rango estacional (Santiago):</strong> junio ' + fmt1(junio) + ' kWh; enero ' + fmt1(enero) + ' kWh.</li>'
      + '</ul>'
      + '<p class="campo-ayuda">Caso Santiago, casa de ' + fmtCL(consumo) + ' kWh al mes. Dato oficial: 5,73 horas sol pico de promedio anual, en plano inclinado 28° al norte (Explorador Solar, Ministerio de Energía / Universidad de Chile). El margen (92% del dato oficial = 5,27 HSP) es una decisión de diseño declarada, no un dato medido de tu techo.</p>';
    $('boleta-resultado').innerHTML = html;
    $('boleta-abrir-calculadora').href = '/calculadoras/cuantos-paneles-solares/?consumo=' + Math.round(consumo);
    $('paso-3').hidden = false;
    $('paso-4').hidden = false;
    $('paso-3').scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  function informeHTML() {
    var c = estado.calculado;
    var consumo = estado.consumo;
    // Viene de la foto o de un campo libre: se limpia antes de ir al HTML
    var empresa = estado.empresa ? ' (' + String(estado.empresa).slice(0, 60).replace(/[&<>"']/g, function (c) { return '&#' + c.charCodeAt(0) + ';'; }) + ')' : '';
    var montoLinea = estado.monto
      ? '<li><strong>Tu boleta' + empresa + ':</strong> consumo ' + fmtCL(consumo) + ' kWh/mes, monto $' + fmtCL(estado.monto) + '.</li>'
      : '<li><strong>Tu boleta' + empresa + ':</strong> consumo ' + fmtCL(consumo) + ' kWh/mes.</li>';
    return '<p>Este informe es una estimación educativa, no una cotización ni una promesa de ahorro.</p>'
      + '<h3>Tu sistema estimado</h3>'
      + '<ul>'
      + montoLinea
      + '<li><strong>Paneles:</strong> ' + c.paneles + ' paneles de 550 W (' + fmt2(c.kwp) + ' kWp), techo de ' + c.techo + ' m² aproximadamente.</li>'
      + '<li><strong>Generación estimada:</strong> ' + fmt1(c.genSistema) + ' kWh/mes en promedio anual (' + fmt1(c.conMargen) + ' kWh por panel con margen). En Santiago, junio genera ' + fmt1(c.junio) + ' kWh y enero ' + fmt1(c.enero) + ' kWh: en invierno compras energía y en verano inyectas el excedente.</li>'
      + '</ul>'
      + '<h3>Cómo se paga lo que generas (Chile)</h3>'
      + '<ul>'
      + '<li><strong>Tarifa BT1, tramo T6 (Enel, Santiago, red aérea, pliego Enel de diciembre de 2026):</strong> el kWh que consumes vale $204,48 neto (energía $136,17 + compras de potencia $25,08 + distribución $26,01 + transporte $17,22). El kWh que inyectas vale $110,46 neto: el inyectado vale cerca del 54,0% del consumido. Verifica el pliego vigente al cotizar.</li>'
      + '<li><strong>Net Billing (Ley 21.118):</strong> puedes inyectar tus excedentes a la red, con un tope de 300 kW por inmueble o instalación. Lo inyectado se descuenta de las boletas siguientes, reajustado por IPC. La capacidad permitida puede ser menor por criterios de seguridad de la red.</li>'
      + '<li><strong>Lo que esto significa:</strong> generar ' + fmt1(c.genSistema) + ' kWh al mes no equivale a cubrir el monto de la boleta: importan el horario de consumo, la inyección, los cargos fijos (que se siguen pagando) y el diseño del sistema.</li>'
      + '</ul>'
      + '<h3>Supuestos visibles</h3>'
      + '<ul>'
      + '<li>Mes de 30 días; paneles sin sombras; orientación norte e inclinación óptima; PR 0,80 (suciedad, temperatura, cables e inversor: es un supuesto, no una medición de tu techo).</li>'
      + '<li>Margen de seguridad: 92% del dato oficial (5,27 HSP). El margen atenúa la incertidumbre del dato solar (±10%), no la elimina.</li>'
      + '<li>El resultado es energía promedio mensual. No incluye baterías, inversor, estructura, trámite ni ahorro en pesos.</li>'
      + '<li>La instalación se declara con el formulario TE4 ante la SEC y la hace un instalador autorizado SEC.</li>'
      + '</ul>'
      + '<p><strong>Sin garantía de ahorro:</strong> esta estimación no promete que tu boleta baje en un monto determinado ni en un plazo determinado. Pide 3 cotizaciones con los mismos supuestos y compara.</p>';
  }

  function init() {
    var input = $('boleta-archivo');
    if (!input) return;
    input.addEventListener('change', function () {
      if (input.files && input.files[0]) procesarArchivo(input.files[0]);
    });
    $('boleta-calcular').addEventListener('click', calcular);
    $('boleta-email-form').addEventListener('submit', async function (ev) {
      ev.preventDefault();
      var errEl = $('error-email');
      errEl.hidden = true;
      var email = $('boleta-email').value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        errEl.textContent = 'Ingresa un correo válido.';
        errEl.hidden = false;
        return;
      }
      if (!$('boleta-consentimiento').checked) {
        errEl.textContent = 'Marca el consentimiento para recibir el informe por correo.';
        errEl.hidden = false;
        return;
      }
      if (!estado.calculado) {
        errEl.textContent = 'Primero calcula con tus datos en el paso 2.';
        errEl.hidden = false;
        return;
      }
      // Frente B (10 dic 2026): registra el lead en /api/lead-boleta.
      // Si el backend no está configurado responde 503 honesto: el informe
      // se muestra igual en pantalla y NO se finge un envío por correo.
      var avisoEl = $('aviso-envio');
      try {
        var resp = await fetch('/api/lead-boleta', {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({
            email: email,
            consumoKwh: estado.consumo,
            comercializadora: estado.empresa || undefined,
            montoPesos: estado.monto || undefined,
            consentimientoInforme: true,
            consentimientoComercial: $('boleta-contacto-comercial') ? $('boleta-contacto-comercial').checked : false,
          }),
        });
        if (resp.ok) {
          if (avisoEl) { avisoEl.textContent = 'Tu correo quedó registrado para enviarte el informe.'; avisoEl.hidden = false; }
        } else if (resp.status === 503) {
          if (avisoEl) { avisoEl.textContent = 'El envío por correo aún no está configurado: tu informe está abajo en pantalla y tu correo no quedó guardado.'; avisoEl.hidden = false; }
        } else {
          if (avisoEl) { avisoEl.textContent = 'No se pudo registrar tu correo. Tu informe está abajo en pantalla.'; avisoEl.hidden = false; }
        }
      } catch (e) {
        if (avisoEl) { avisoEl.textContent = 'Sin conexión con el servidor: tu informe está abajo en pantalla.'; avisoEl.hidden = false; }
      }
      $('boleta-informe').innerHTML = informeHTML();
      $('paso-5').hidden = false;
      $('paso-5').scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
