// Contagem anônima de visitas do site (painel ADM).
// O IP nunca é guardado. Um código aleatório deste navegador (localStorage)
// vira hash irreversível no servidor, só para contar visitante único e
// reconhecer aparelho interno marcado no ADM. Sem nome nem localização.
(function () {
  'use strict';
  var API = 'https://motovoz.com.br/api/site/visit';
  var page = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
  if (!/\.html$/.test(page)) page = 'index.html';
  var newSession = false;
  try {
    if (!sessionStorage.getItem('mv-visita')) { sessionStorage.setItem('mv-visita', '1'); newSession = true; }
  } catch (e) { newSession = true; }
  function referrer() {
    var r = document.referrer || '';
    if (!r) return 'direto';
    try {
      var host = new URL(r).hostname.replace(/^www\./, '');
      if (host === location.hostname) return 'site';
      if (/instagram/.test(host)) return 'instagram';
      if (/facebook|fb\.com/.test(host)) return 'facebook';
      if (/google/.test(host)) return 'google';
      if (/whatsapp|wa\.me/.test(host)) return 'whatsapp';
      if (/youtube|youtu\.be/.test(host)) return 'youtube';
      if (/tiktok/.test(host)) return 'tiktok';
      return 'outro';
    } catch (e) { return 'outro'; }
  }
  // v379: origem da sessao (primeiro toque) para a inscricao de testador.
  // Minimo por privacidade: rotulos UTM curtos, referrer classificado +
  // so o host, pagina de entrada. Nunca URL completa nem query.
  try {
    var q = new URLSearchParams(location.search);
    var rot = function (v) { v = String(v || '').trim().toLowerCase(); return /^[a-z0-9][a-z0-9._-]{0,59}$/.test(v) ? v : ''; };
    var hostRef = '';
    try { if (document.referrer) hostRef = new URL(document.referrer).hostname.replace(/^www\./, ''); } catch (e) {}
    if (hostRef === location.hostname) hostRef = '';
    var atual = { fonte: rot(q.get('utm_source')), midia: rot(q.get('utm_medium')), campanha: rot(q.get('utm_campaign')),
      referrer: referrer(), host: hostRef.slice(0, 80), paginaEntrada: page };
    var guardada = null;
    try { guardada = JSON.parse(sessionStorage.getItem('mv-origem') || 'null'); } catch (e) {}
    // Primeiro toque vence; UTM novo na mesma sessao atualiza os rotulos.
    if (!guardada || atual.fonte) sessionStorage.setItem('mv-origem', JSON.stringify(atual));
  } catch (e) {}
  function device() {
    var ua = navigator.userAgent || '';
    if (/iPad|Tablet/i.test(ua)) return 'tablet';
    if (/Mobi|Android|iPhone/i.test(ua)) return 'celular';
    return 'computador';
  }
  var visitorId = '';
  try {
    visitorId = localStorage.getItem('mv-stats-id') || '';
    if (!/^[A-Za-z0-9_-]{32,100}$/.test(visitorId)) {
      visitorId = (window.crypto && crypto.randomUUID ? crypto.randomUUID().replace(/-/g, '') + crypto.randomUUID().replace(/-/g, '')
        : String(Date.now()) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2));
      localStorage.setItem('mv-stats-id', visitorId);
    }
  } catch (e) { visitorId = ''; }
  function send(body) {
    try {
      if (visitorId) body.visitorId = visitorId;
      var payload = JSON.stringify(body);
      if (navigator.sendBeacon && navigator.sendBeacon(API, new Blob([payload], { type: 'text/plain;charset=UTF-8' }))) return;
      fetch(API, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=UTF-8' }, body: payload, keepalive: true }).catch(function () {});
    } catch (e) {}
  }
  function view(uf) {
    send({ type: 'view', page: page, newSession: newSession, referrer: referrer(), device: device(), uf: uf || null });
  }
  var cachedUf = null;
  try { cachedUf = sessionStorage.getItem('mv-uf'); } catch (e) {}
  // A visita é registrada imediatamente. Antes ela esperava a consulta de UF;
  // sair da página, bloquear essa consulta ou demorar nela perdia a contagem.
  view(cachedUf);
  if (newSession && !cachedUf) {
    var done = false;
    var finish = function (uf) {
      if (done || !uf) return; done = true;
      try { sessionStorage.setItem('mv-uf', uf); } catch (e) {}
      send({ type: 'uf', page: page, uf: uf });
    };
    fetch('https://ipwho.is/').then(function (r) { return r.json(); }).then(function (d) {
      finish(d && d.country_code === 'BR' ? d.region_code : null);
    }).catch(function () {
      fetch('https://ipapi.co/json/').then(function (r) { return r.json(); }).then(function (d) {
        finish(d && d.country_code === 'BR' ? d.region_code : null);
      }).catch(function () {});
    });
  }
  var start = Date.now(), sentLeave = false;
  function leave() {
    if (sentLeave) return; sentLeave = true;
    send({ type: 'leave', page: page, seconds: Math.round((Date.now() - start) / 1000) });
  }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') leave(); });
  window.addEventListener('pagehide', leave);
  setInterval(function () { if (document.visibilityState === 'visible') send({ type: 'heartbeat', page: page }); }, 45000);
  document.addEventListener('click', function (ev) {
    var a = ev.target.closest && ev.target.closest('a');
    if (!a || !a.href) return;
    var href = a.href;
    var action = null;
    if (/play\.google\.com/.test(href)) action = 'play-store';
    else if (/motovoz\.com\.br\/?($|[#?])/.test(href)) action = 'abrir-app';
    else if (/parceiro\.html/.test(href)) action = 'parceiro';
    else if (/motoclubes\.html/.test(href)) action = 'sede';
    else if (/testadores\.html/.test(href)) action = 'testador';
    if (action) send({ type: 'action', page: page, action: action });
  }, true);
})();
