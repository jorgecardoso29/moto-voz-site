// Calendário de eventos do site — dados reais do aplicativo (eventos.json,
// atualizado automaticamente de hora em hora a partir do Moto Voz).
(function () {
  var root = document.getElementById('calendario-eventos');
  if (!root) return;
  // 7 temas do Moto Voz (ids antigos preservados no aplicativo).
  var BRANCH = {
    moto: { label: 'Moto', color: '#ffd43b', desc: 'Encontros, aniversários de motoclube e passeios' },
    carros: { label: 'Carro', color: '#2f7bff', desc: 'Carros antigos, clássicos e encontros automotivos' },
    rock: { label: 'Show e Festival', color: '#111111', outline: '#ffffff', desc: 'Música ao vivo, shows e festivais' },
    feiras: { label: 'Feiras e Festa Locais', color: '#9b5cff', desc: 'Feiras, festas da cidade e quermesses' },
    comida: { label: 'Comida de Rua', color: '#35c759', desc: 'Food trucks e festivais gastronômicos' },
    solidario: { label: 'Solidário', color: '#ff2b2b', desc: 'Ações sociais, arrecadações e doações' },
    religiao: { label: 'Religião e Fé', color: '#ffffff', outline: '#111111', desc: 'Festas de padroeiro, procissões e motarias' }
  };
  function branchOf(ev) { return BRANCH[ev.branch] ? ev.branch : 'moto'; }
  function starHtml(b) { var shadow = b.outline ? 'text-shadow:-1px -1px 0 ' + b.outline + ',1px -1px 0 ' + b.outline + ',-1px 1px 0 ' + b.outline + ',1px 1px 0 ' + b.outline + ';' : ''; return '<span style="color:' + b.color + ';' + shadow + '">★</span> '; }
  var TZ = 'America/Sao_Paulo';
  var events = [], branch = 'todos', uf = 'todos', cursor = null, selectedDay = null;

  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function dayKey(ts) {
    var p = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ts));
    return p; // AAAA-MM-DD
  }
  function fmtDate(ts) {
    return new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, weekday: 'short', day: '2-digit', month: 'short' }).format(new Date(ts));
  }
  function fmtTime(ts) {
    return new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit' }).format(new Date(ts));
  }
  function badge(ev) {
    var now = Date.now(), today = dayKey(now), start = dayKey(ev.startAt);
    var tomorrow = dayKey(now + 24 * 3600e3);
    if (now >= ev.startAt && now <= ev.endAt) return '<span class="ev-badge live">ACONTECENDO AGORA</span>';
    if (start === today) return '<span class="ev-badge">É HOJE</span>';
    if (start === tomorrow) return '<span class="ev-badge">É AMANHÃ</span>';
    return '';
  }
  function filtered() {
    return events.filter(function (ev) {
      return (branch === 'todos' || branchOf(ev) === branch) && (uf === 'todos' || ev.uf === uf);
    });
  }
  function eventDays(ev) {
    var days = [], t = ev.startAt, guard = 0;
    while (t <= ev.endAt && guard++ < 62) { days.push(dayKey(t)); t += 24 * 3600e3; }
    if (days.indexOf(dayKey(ev.endAt)) < 0) days.push(dayKey(ev.endAt));
    return days;
  }

  function render() {
    var list = filtered();
    var now = Date.now();
    var upcoming = list.filter(function (ev) { return ev.endAt >= now; });
    if (selectedDay) upcoming = list.filter(function (ev) { return eventDays(ev).indexOf(selectedDay) >= 0; });

    // calendário do mês do cursor
    var y = cursor.getFullYear(), m = cursor.getMonth();
    var first = new Date(y, m, 1), startPad = first.getDay();
    var daysInMonth = new Date(y, m + 1, 0).getDate();
    var byDay = {};
    list.forEach(function (ev) { eventDays(ev).forEach(function (d) { (byDay[d] = byDay[d] || []).push(ev); }); });
    var monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(first);
    var cells = '';
    for (var i = 0; i < startPad; i++) cells += '<span class="cal-cell empty"></span>';
    for (var d = 1; d <= daysInMonth; d++) {
      var key = y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
      var evs = byDay[key] || [];
      var dots = evs.slice(0, 4).map(function (ev) {
        var bb = BRANCH[branchOf(ev)]; return '<i style="background:' + bb.color + (bb.outline ? ';box-shadow:0 0 0 1px ' + bb.outline : '') + '"></i>'; }).join('');
      cells += '<button type="button" class="cal-cell' + (key === dayKey(now) ? ' today' : '')
        + (key === selectedDay ? ' sel' : '') + (evs.length ? ' has' : '') + '" data-day="' + key + '">'
        + '<b>' + d + '</b><span class="cal-dots">' + dots + '</span></button>';
    }

    var ufs = Array.from(new Set(events.map(function (e) { return e.uf; }).filter(Boolean))).sort();
    var chips = ['todos'].concat(Object.keys(BRANCH)).map(function (b) {
      var n = b === 'todos' ? events.length : events.filter(function (e) { return branchOf(e) === b; }).length;
      return '<button type="button" class="ev-chip' + (branch === b ? ' on' : '') + '" data-branch="' + b + '" title="' + esc(b === 'todos' ? 'Todos os temas de evento' : BRANCH[b].label + ' — ' + BRANCH[b].desc) + '">'
        + (b === 'todos' ? 'Todos' : starHtml(BRANCH[b]) + BRANCH[b].label) + ' · ' + n + '</button>';
    }).join('');

    var cards = upcoming.slice(0, 60).map(function (ev) {
      var b = BRANCH[branchOf(ev)];
      return '<article class="ev-card">'
        + (ev.imageUrl ? '<img loading="lazy" src="' + esc(ev.imageUrl) + '" alt="Banner de ' + esc(ev.name) + '" onerror="this.remove()">' : '')
        + '<div class="ev-body"><div class="ev-meta"><span class="ev-branch">' + starHtml(b) + b.label + '</span>'
        + badge(ev) + (ev.uf ? '<span class="ev-uf">' + esc(ev.uf) + '</span>' : '') + '</div>'
        + '<h3>' + esc(ev.name) + '</h3>'
        + '<p class="ev-when">📅 ' + fmtDate(ev.startAt) + ' · ' + fmtTime(ev.startAt)
        + (dayKey(ev.endAt) !== dayKey(ev.startAt) ? ' até ' + fmtDate(ev.endAt) : '') + '</p>'
        + (ev.description ? '<p class="ev-desc">' + esc(ev.description) + '</p>' : '')
        + '<a class="btn small" href="https://motovoz.com.br">Abrir no aplicativo</a>'
        + '</div></article>';
    }).join('');

    root.innerHTML =
      '<div class="ev-filters">' + chips
      + '<p class="sub" style="flex-basis:100%;margin:2px 0 0">' + (branch === 'todos' ? 'Moto, Carro, Show e Festival, Feiras e Festa Locais, Comida de Rua, Solidário e Religião e Fé — toque num tema para filtrar.' : '<b>' + BRANCH[branch].label + ':</b> ' + BRANCH[branch].desc + '.') + '</p>'
      + '<select id="ev-uf" aria-label="Filtrar por estado"><option value="todos">Todos os estados</option>'
      + ufs.map(function (u) { return '<option value="' + u + '"' + (uf === u ? ' selected' : '') + '>' + u + '</option>'; }).join('')
      + '</select></div>'
      + '<div class="cal"><div class="cal-head"><button type="button" id="cal-prev" aria-label="Mês anterior">‹</button>'
      + '<b>' + monthName + '</b><button type="button" id="cal-next" aria-label="Próximo mês">›</button></div>'
      + '<div class="cal-week"><span>D</span><span>S</span><span>T</span><span>Q</span><span>Q</span><span>S</span><span>S</span></div>'
      + '<div class="cal-grid">' + cells + '</div>'
      + (selectedDay ? '<button type="button" class="ev-chip on" id="cal-clear">Mostrar próximos eventos ✕</button>' : '')
      + '</div>'
      + '<h3 class="ev-list-title">' + (selectedDay ? 'Eventos em ' + selectedDay.split('-').reverse().join('/') : 'Próximos eventos')
      + ' (' + upcoming.length + ')</h3>'
      + (cards ? '<div class="ev-grid">' + cards + '</div>'
        : '<p class="sub">Nenhum evento nesse filtro por enquanto. Novos eventos do aplicativo aparecem aqui automaticamente.</p>');

    root.querySelectorAll('[data-branch]').forEach(function (el) {
      el.addEventListener('click', function () { branch = el.dataset.branch; render(); });
    });
    var sel = document.getElementById('ev-uf');
    if (sel) sel.addEventListener('change', function () { uf = sel.value; render(); });
    document.getElementById('cal-prev').addEventListener('click', function () { cursor.setMonth(cursor.getMonth() - 1); render(); });
    document.getElementById('cal-next').addEventListener('click', function () { cursor.setMonth(cursor.getMonth() + 1); render(); });
    root.querySelectorAll('[data-day]').forEach(function (el) {
      el.addEventListener('click', function () {
        selectedDay = selectedDay === el.dataset.day ? null : el.dataset.day; render();
      });
    });
    var clear = document.getElementById('cal-clear');
    if (clear) clear.addEventListener('click', function () { selectedDay = null; render(); });
  }

  root.innerHTML = '<p class="sub">Carregando os eventos do aplicativo…</p>';
  fetch('eventos.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      events = data.events || [];
      var now = new Date();
      cursor = new Date(now.getFullYear(), now.getMonth(), 1);
      render();
    })
    .catch(function () {
      root.innerHTML = '<p class="sub">Não consegui carregar os eventos agora. '
        + '<a href="https://motovoz.com.br" style="color:#ffa200;font-weight:700">Abrir o Moto Voz</a> para ver o calendário no aplicativo.</p>';
    });
})();
