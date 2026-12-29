// Medición de embudo (25 dic 2026, primera tanda Opus): llegada →
// herramienta abierta → completada → compartida → contacto/plantilla.
// Primera parte, sin cookies ni almacenamiento local: cada
// evento se suma agregado por día en /api/embudo y no se guarda quién
// eres ni se puede seguir a una persona entre pasos. Cada evento
// cuenta una sola vez por carga de página (memoria, no almacenamiento).
(function () {
  try {
    var ruta = window.location.pathname;
    var herramienta =
      ruta === '/' ? 'home' :
      ruta.indexOf('/diagnostico') === 0 ? 'diagnostico' :
      ruta.indexOf('/lector-boleta') === 0 ? 'lector-boleta' :
      ruta.indexOf('/precio-kwh-por-comuna') === 0 ? 'precio-kwh' :
      ruta.indexOf('/calculadoras/caida-de-tension') === 0 ? 'calculadora-caida' :
      ruta.indexOf('/calculadoras/cuantos-paneles-solares') === 0 ? 'calculadora-solar' :
      ruta.indexOf('/calculadoras/seccion-de-cable') === 0 ? 'calculadora-seccion' :
      ruta.indexOf('/calculadoras') === 0 ? 'calculadoras' :
      ruta.indexOf('/plantilla-presupuesto-electrico') === 0 ? 'plantilla' :
      ruta.indexOf('/servicios-electricos') === 0 ? 'servicios' :
      ruta.indexOf('/guias') === 0 ? 'guia' : 'otra';
    var esHerramienta = ['diagnostico', 'lector-boleta', 'precio-kwh',
      'calculadora-caida', 'calculadora-solar', 'calculadora-seccion',
      'calculadoras'].indexOf(herramienta) >= 0;
    var prueba = new URLSearchParams(window.location.search).get('embudo_prueba') === '1';
    var enviados = {};

    function enviar(evento, destino) {
      var clave = evento + '|' + (destino || herramienta);
      if (enviados[clave]) return;
      enviados[clave] = true;
      var datos = { evento: evento, herramienta: destino || herramienta };
      if (prueba) datos.prueba = true;
      var cuerpo = JSON.stringify(datos);
      try {
        if (navigator.sendBeacon) {
          navigator.sendBeacon('/api/embudo', new Blob([cuerpo], { type: 'application/json' }));
        } else {
          fetch('/api/embudo', {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: cuerpo,
            keepalive: true,
          }).catch(function () {});
        }
      } catch (e) { /* la medición nunca rompe la página */ }
    }

    enviar('llegada');
    if (esHerramienta) enviar('herramienta-abierta');

    // Completada: diagnóstico y lector entregan un resultado que parte
    // oculto; se observa cuándo aparece. Precio y calculadoras ya
    // muestran un ejemplo al abrir, así que completada = primera
    // interacción real con sus controles.
    var fotoElegida = false;
    function vigilarResultado(selector, alAparecer) {
      var nodo = document.querySelector(selector);
      if (!nodo) return;
      var revisar = function () {
        if (!nodo.hidden && nodo.textContent.trim().length > 0) alAparecer();
      };
      revisar();
      if (window.MutationObserver) {
        new MutationObserver(revisar).observe(nodo, {
          attributes: true, attributeFilter: ['hidden', 'data-lb-ejemplo'], childList: true, subtree: true,
        });
      }
    }
    if (herramienta === 'diagnostico') {
      vigilarResultado('[data-dg-resultado]', function () { enviar('completada'); });
    }
    if (herramienta === 'lector-boleta') {
      vigilarResultado('[data-lb-resultado]', function () {
        var caja = document.querySelector('[data-lb-resultado]');
        if (caja && caja.dataset && caja.dataset.lbEjemplo) {
          enviar('ejemplo-visto');
          return;
        }
        enviar('completada');
        if (fotoElegida) enviar('ocr-exito');
      });
      var foto = document.querySelector('[data-lb-foto]');
      if (foto) foto.addEventListener('change', function () {
        if (foto.files && foto.files[0]) { fotoElegida = true; enviar('ocr-intento'); }
      });
      ['[data-lb-estado]', '[data-lb-estado2]'].forEach(function (selector) {
        var estado = document.querySelector(selector);
        if (!estado || !window.MutationObserver) return;
        new MutationObserver(function () {
          if (estado.textContent.indexOf('No detectamos') >= 0) enviar('ocr-fallo');
        }).observe(estado, { childList: true, subtree: true, characterData: true });
      });
    }
    if (['precio-kwh', 'calculadora-caida', 'calculadora-solar',
      'calculadora-seccion', 'calculadoras'].indexOf(herramienta) >= 0) {
      var interactuar = function (e) {
        if (e.target && e.target.closest && e.target.closest('input, select, textarea')) {
          enviar('completada');
        }
      };
      document.addEventListener('input', interactuar, true);
      document.addEventListener('change', interactuar, true);
    }

    // Compartida / contacto / plantilla: clics, sin leer el contenido.
    document.addEventListener('click', function (e) {
      var t = e.target;
      if (!t || !t.closest) return;
      var enlace = t.closest('a[href]');
      if (enlace) {
        var href = enlace.getAttribute('href') || '';
        if (href.indexOf('https://wa.me/?') === 0) enviar('compartida');
        else if (href.indexOf('https://wa.me/56940338277') === 0) enviar('contacto');
        else if (href.indexOf('https://wa.me/56944069154') === 0) enviar('contacto');
        else if (href.indexOf('tel:') === 0) enviar('contacto');
        else if (href.indexOf('mailto:contacto@cablevivo.cl') === 0) enviar('contacto');
        else if (href.indexOf('/plantilla-presupuesto-electrico') === 0 && herramienta !== 'plantilla') {
          enviar('plantilla', 'plantilla');
        }
        return;
      }
      if (t.closest('#calc-copiar, #calc-copiar-enlace, #solar-copiar, [data-copiar-btn], .dg-compartir-btn')) {
        enviar('compartida');
      }
      if (t.closest('#calc-whatsapp, #solar-whatsapp, #solar-cotizar-whatsapp, #solar-cotizar-correo')) {
        enviar('contacto');
      }
    }, true);

    var formIntencion = document.getElementById('form-intencion');
    if (formIntencion) {
      formIntencion.addEventListener('submit', function () {
        enviar('plantilla', 'plantilla');
        enviar('completada', 'plantilla');
      });
    }
  } catch (e) { /* la medición nunca rompe la página */ }
})();
