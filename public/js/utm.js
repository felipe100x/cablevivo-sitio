// Conteo de aterrizajes con UTM (23 dic 2026): Cloudflare Web
// Analytics no registra query strings, así que el utm_campaign del
// comentario fijado se cuenta aquí, primera parte y sin cookies.
// Solo corre si la URL trae utm_campaign; sin UTM no hace nada.
// Tras contar limpia los utm_* de la barra de direcciones para que
// una recarga no vuelva a contar y el enlace compartido quede limpio.
(function () {
  try {
    var params = new URLSearchParams(window.location.search);
    var campaign = params.get('utm_campaign');
    if (!campaign) return;
    var datos = {
      source: params.get('utm_source') || '',
      medium: params.get('utm_medium') || '',
      campaign: campaign,
      path: window.location.pathname,
    };
    if (params.get('utm_prueba') === '1') datos.prueba = true;
    var cuerpo = JSON.stringify(datos);
    if (navigator.sendBeacon) {
      navigator.sendBeacon('/api/utm', new Blob([cuerpo], { type: 'application/json' }));
    } else {
      fetch('/api/utm', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: cuerpo,
        keepalive: true,
      }).catch(function () {});
    }
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'utm_prueba']
      .forEach(function (k) { params.delete(k); });
    var resto = params.toString();
    window.history.replaceState(null, '',
      window.location.pathname + (resto ? '?' + resto : '') + window.location.hash);
  } catch (e) { /* la medición nunca rompe la página */ }
})();
