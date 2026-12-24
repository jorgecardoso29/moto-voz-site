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
  var ufTouched = false, autoUf = null;
  var UFS = ['AC','AL','AP','AM','BA','CE','DF','ES','GO','MA','MT','MS','MG','PA','PB','PR','PE','PI','RJ','RN','RS','RO','RR','SC','SP','SE','TO'];
  try { var savedUf = localStorage.getItem('mv-cal-uf'); if (savedUf && (savedUf === 'todos' || UFS.indexOf(savedUf) >= 0)) { uf = savedUf; ufTouched = true; } } catch (e) {}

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
    var t = new Intl.DateTimeFormat('pt-BR', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date(ts));
    // 00:00 é horário não informado no cadastro, não meia-noite de verdade.
    return t === '00:00' ? 'horário a confirmar' : t;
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


  // Feriados nacionais brasileiros (fixos + móveis a partir da Páscoa).
  function easter(y){var a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,mm=Math.floor((a+11*h+22*l)/451),mo=Math.floor((h+l-7*mm+114)/31),da=((h+l-7*mm+114)%31)+1;return new Date(y,mo-1,da);}
  function shiftKey(base,days){var t=new Date(base.getFullYear(),base.getMonth(),base.getDate()+days);return t.getFullYear()+'-'+String(t.getMonth()+1).padStart(2,'0')+'-'+String(t.getDate()).padStart(2,'0');}
  function holidaysOf(y){
    var map={},e=easter(y);
    function put(key,name,short){map[key]={name:name,short:short||name};}
    function fixed(m,d,name,short){put(y+'-'+String(m).padStart(2,'0')+'-'+String(d).padStart(2,'0'),name,short);}
    fixed(1,1,'Confraternização Universal','Confraternização');
    put(shiftKey(e,-47),'Carnaval');
    put(shiftKey(e,-2),'Sexta-feira Santa','Sexta Santa');
    fixed(4,21,'Tiradentes');
    fixed(5,1,'Dia do Trabalho','Trabalho');
    put(shiftKey(e,60),'Corpus Christi');
    fixed(9,7,'Independência do Brasil','Independência');
    fixed(10,12,'Nossa Senhora Aparecida','Aparecida');
    fixed(11,2,'Finados');
    fixed(11,15,'Proclamação da República','República');
    fixed(11,20,'Consciência Negra');
    fixed(12,25,'Natal');
    return map;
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
    var holidays = holidaysOf(y);
    list.forEach(function (ev) { eventDays(ev).forEach(function (d) { (byDay[d] = byDay[d] || []).push(ev); }); });
    var monthName = new Intl.DateTimeFormat('pt-BR', { month: 'long', year: 'numeric' }).format(first);
    monthName = monthName.charAt(0).toUpperCase() + monthName.slice(1);
    var cells = '';
    for (var i = 0; i < startPad; i++) cells += '<span class="cal-cell empty"></span>';
    for (var d = 1; d <= daysInMonth; d++) {
      var key = y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
      var evs = byDay[key] || [];
      var dots = evs.slice(0, 4).map(function (ev) {
        var bb = BRANCH[branchOf(ev)]; return '<i style="background:' + bb.color + (bb.outline ? ';box-shadow:0 0 0 1px ' + bb.outline : '') + '"></i>'; }).join('');
      var hol = holidays[key];
      var dayLabel = new Intl.DateTimeFormat('pt-BR', { day: 'numeric', month: 'long', year: 'numeric' }).format(new Date(y, m, d))
        + (evs.length ? ' — ' + evs.length + (evs.length === 1 ? ' evento' : ' eventos') : ' — nenhum evento')
        + (hol ? ' — feriado de ' + hol.name : '');
      cells += '<button type="button" class="cal-cell' + (key === dayKey(now) ? ' today' : '')
        + (key === selectedDay ? ' sel' : '') + (evs.length ? ' has' : '') + (hol ? ' holiday' : '')
        + '" data-day="' + key + '" aria-pressed="' + (key === selectedDay) + '" aria-label="' + esc(dayLabel) + '"'
        + (hol ? ' title="Feriado: ' + esc(hol.name) + '"' : '') + '>'
        + '<b>' + d + '</b>' + (hol ? '<span class="cal-hol">' + esc(hol.short) + '</span>' : '')
        + '<span class="cal-dots">' + dots + '</span></button>';
    }

    var ufs = Array.from(new Set(events.map(function (e) { return e.uf; }).filter(Boolean))).sort();
    var chips = ['todos'].concat(Object.keys(BRANCH)).map(function (b) {
      var n = b === 'todos' ? events.length : events.filter(function (e) { return branchOf(e) === b; }).length;
      return '<button type="button" class="ev-chip' + (branch === b ? ' on' : '') + '" data-branch="' + b + '" aria-pressed="' + (branch === b) + '" title="' + esc(b === 'todos' ? 'Todos os temas de evento' : BRANCH[b].label + ' — ' + BRANCH[b].desc) + '">'
        + (b === 'todos' ? 'Todos' : starHtml(BRANCH[b]) + BRANCH[b].label) + ' · ' + n + '</button>';
    }).join('');

    var branchOptions = ['todos'].concat(Object.keys(BRANCH)).map(function (b) {
      var n = b === 'todos' ? events.length : events.filter(function (e) { return branchOf(e) === b; }).length;
      return '<option value="' + b + '"' + (branch === b ? ' selected' : '') + '>'
        + (b === 'todos' ? 'Tipo: todos' : '★ ' + BRANCH[b].label) + ' · ' + n + '</option>';
    }).join('');

    var cards = upcoming.slice(0, 60).map(function (ev) {
      var b = BRANCH[branchOf(ev)];
      return '<article class="ev-card">'
        + ((ev.banner || ev.imageUrl) ? '<figure class="ev-photo"><img width="600" height="600" loading="lazy" decoding="async" referrerpolicy="no-referrer" src="' + esc(ev.banner || ev.imageUrl) + '" data-fallback="' + esc(ev.imageUrl || '') + '" alt="Banner oficial de ' + esc(ev.name) + '" onerror="if(this.dataset.fallback&&this.src.indexOf(this.dataset.fallback)<0){this.src=this.dataset.fallback}else{this.closest(\'figure\').remove()}"></figure>' : '')
        + '<div class="ev-body"><div class="ev-meta"><span class="ev-branch">' + starHtml(b) + b.label + '</span>'
        + badge(ev) + (ev.uf ? '<span class="ev-uf">' + esc(ev.uf) + '</span>' : '') + '</div>'
        + '<h3>' + esc(ev.name) + '</h3>'
        + '<p class="ev-when">📅 ' + fmtDate(ev.startAt) + ' · ' + fmtTime(ev.startAt)
        + (dayKey(ev.endAt) !== dayKey(ev.startAt) ? ' até ' + fmtDate(ev.endAt) : '') + '</p>'
        + (ev.description ? '<p class="ev-desc">' + esc(ev.description) + '</p>' : '')
        + '</div></article>';
    }).join('');

    var focoAntes = document.activeElement && root.contains(document.activeElement)
      ? (document.activeElement.id ? '#' + document.activeElement.id
        : document.activeElement.dataset && document.activeElement.dataset.branch ? '[data-branch="' + document.activeElement.dataset.branch + '"]'
        : document.activeElement.dataset && document.activeElement.dataset.day ? '[data-day="' + document.activeElement.dataset.day + '"]' : null)
      : null;
    root.innerHTML =
      '<div class="ev-filters">' + chips
      + '<select id="ev-branch" aria-label="Filtrar por tipo de evento">' + branchOptions + '</select>'
      + '<select id="ev-uf" aria-label="Filtrar por estado"><option value="todos"' + (uf === 'todos' ? ' selected' : '') + '>Todos os estados</option>'
      + ufs.map(function (u) { return '<option value="' + u + '"' + (uf === u ? ' selected' : '') + '>' + u + '</option>'; }).join('')
      + '</select></div>'
      + (autoUf && uf === autoUf ? '<p class="ev-auto-uf">📍 Mostrando os eventos do seu estado (' + autoUf + '). Para ver outro, troque no filtro de estado.</p>' : '')
      + '<div class="cal"><div class="cal-head"><button type="button" id="cal-prev" aria-label="Mês anterior">‹</button>'
      + '<b>' + monthName + '</b><button type="button" id="cal-next" aria-label="Próximo mês">›</button></div>'
      + '<div class="cal-week"><span>Dom</span><span>Seg</span><span>Ter</span><span>Qua</span><span>Qui</span><span>Sex</span><span>Sáb</span></div>'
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
    var selBranch = document.getElementById('ev-branch');
    if (selBranch) selBranch.addEventListener('change', function () { branch = selBranch.value; render(); });
    var sel = document.getElementById('ev-uf');
    if (sel) sel.addEventListener('change', function () {
      uf = sel.value; ufTouched = true; autoUf = null;
      try { localStorage.setItem('mv-cal-uf', uf); } catch (e) {}
      render();
    });
    document.getElementById('cal-prev').addEventListener('click', function () { cursor.setMonth(cursor.getMonth() - 1); render(); });
    document.getElementById('cal-next').addEventListener('click', function () { cursor.setMonth(cursor.getMonth() + 1); render(); });
    root.querySelectorAll('[data-day]').forEach(function (el) {
      el.addEventListener('click', function () {
        selectedDay = selectedDay === el.dataset.day ? null : el.dataset.day; render();
      });
    });
    var clear = document.getElementById('cal-clear');
    if (clear) clear.addEventListener('click', function () { selectedDay = null; render(); });
    if (focoAntes) { var alvo = root.querySelector(focoAntes); if (alvo) alvo.focus(); }
  }

  // Estado do visitante pelo IP (só a UF é usada). Se ele já escolheu um
  // estado antes, a escolha dele manda e nada é detectado de novo.
  function detectUf() {
    if (ufTouched) return;
    function apply(code, country) {
      if (ufTouched || country !== 'BR' || UFS.indexOf(code) < 0) return false;
      if (!events.some(function (e) { return e.uf === code; })) return true;
      uf = code; autoUf = code; render();
      return true;
    }
    function ask(url, pick) {
      var ctrl = ('AbortController' in window) ? new AbortController() : null;
      var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 4500) : null;
      return fetch(url, ctrl ? { signal: ctrl.signal } : {})
        .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
        .then(function (d) { if (timer) clearTimeout(timer); var v = pick(d); return apply(v[0], v[1]); });
    }
    ask('https://ipwho.is/', function (d) { return [d.region_code, d.country_code]; })
      .catch(function () { return ask('https://ipapi.co/json/', function (d) { return [d.region_code, d.country_code]; }); })
      .catch(function () { /* sem detecção: fica Todos os estados */ });
  }

  // Reserva datada já vem no HTML; só troca quando o calendário novo chega.
  fetch('eventos.json', { cache: 'no-cache' })
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (data) {
      events = data.events || [];
      var now = new Date();
      cursor = new Date(now.getFullYear(), now.getMonth(), 1);
      render();
      detectUf();
    })
    .catch(function () {
      var alerta = document.createElement('p');
      alerta.className = 'dynamic-alert';
      alerta.innerHTML = 'Não consegui atualizar o calendário agora — mostrando a reserva datada abaixo. '
        + '<a href="testadores.html" style="color:#ffb25e;font-weight:800;text-decoration:underline">🧪 QUERO SER TESTADOR</a>';
      root.insertBefore(alerta, root.firstChild);
    });
})();
