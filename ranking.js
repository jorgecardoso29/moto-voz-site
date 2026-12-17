// Ranking do site: lê ranking.json do próprio site (atualizado de hora
// em hora a partir da API pública do aplicativo) e mostra o top 5 na
// inicial e a tabela completa na página de ranking. Mesma origem, sem
// requisição cruzada no navegador do visitante. A busca tenta de novo
// em falha passageira, em vez de desistir na primeira tentativa.
(function () {
  var medal = ['🥇', '🥈', '🥉'];
  var logo = (window.MV_ASSETS && window.MV_ASSETS.logo) || '';
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function fmt(n) { return num(n).toLocaleString('pt-BR'); }
  function photo(e) {
    var src = (typeof e.photo === 'string' &&
      /^data:image\/(jpeg|png|webp);base64,/.test(e.photo)) ? e.photo : logo;
    return '<img class="rank-photo" alt="" loading="lazy" src="' + src + '">';
  }
  function pos(e) {
    var p = num(e.position);
    return medal[p - 1] || (p ? p + 'º' : '—');
  }
  function render(d) {
    var entries = (d && Array.isArray(d.entries)) ? d.entries : [];
    var week = (d && typeof d.week === 'string' && d.week)
      ? d.week.split('-').reverse().join('/') : '';
    var top5 = document.getElementById('rankTop5');
    if (top5) {
      top5.innerHTML = entries.length ? entries.slice(0, 5).map(function (e) {
        return '<div class="rank-row"><span class="rank-pos">' + pos(e) + '</span>' + photo(e) +
          '<span class="rank-name">' + esc(e.name) + ' <small>(' + esc(e.uf) + ')</small></span>' +
          '<span class="rank-pts">' + fmt(e.points) + ' pts</span>' +
          '<span class="rank-ach">🏅 ' + num(e.achievements) + '</span></div>';
      }).join('')
        : '<p class="sub">O ranking está começando — aceite participar na entrada do app ou no Passaporte e seja o primeiro.</p>';
    }
    var full = document.getElementById('rankFull');
    if (full) {
      full.innerHTML = entries.length
        ? '<table class="rank-table"><thead><tr><th>#</th><th>Piloto</th><th>Estado</th><th>Pontuação</th><th>Conquistas</th></tr></thead><tbody>' +
          entries.map(function (e) {
            return '<tr class="' + (num(e.position) <= 3 ? 'podio' : '') + '"><td>' + pos(e) + '</td><td>' +
              '<span class="rank-pilot">' + photo(e) + esc(e.name) + '</span></td><td>' + esc(e.uf) +
              '</td><td>' + fmt(e.points) + '</td><td>🏅 ' + num(e.achievements) + '</td></tr>';
          }).join('') + '</tbody></table>'
        : '<p class="sub">Ainda ninguém no ranking. Abra o Moto Voz, aceite o Ranking na entrada ou no Passaporte, preencha o Passaporte e participe — nome, estado, foto do Passaporte (ou a logo), pontuação e conquistas.</p>';
    }
    var w = document.getElementById('rankWeek');
    if (w && week) w.textContent = 'Semana de ' + week + ' · atualizado toda hora';
    // Foto que falhar ao carregar cai para a logo, sem quebrar a linha.
    document.querySelectorAll('.rank-photo').forEach(function (img) {
      img.addEventListener('error', function () { if (logo && img.src !== logo) img.src = logo; });
    });
  }
  function falhou() {
    var el = document.getElementById('rankTop5') || document.getElementById('rankFull');
    if (!el) return;
    el.innerHTML = '<p class="sub">Não consegui carregar o ranking agora. ' +
      '<button type="button" class="ev-chip" id="rankRetry">Tentar de novo</button></p>';
    var btn = document.getElementById('rankRetry');
    if (btn) btn.addEventListener('click', function () {
      el.innerHTML = '<p class="sub">Carregando ranking…</p>';
      carregar(1);
    });
  }
  function carregar(tentativa) {
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 10000) : null;
    fetch('ranking.json', {
      cache: 'no-store',
      signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) {
      if (timer) clearTimeout(timer);
      if (!r.ok) throw new Error('HTTP ' + r.status);
      return r.json();
    }).then(render).catch(function () {
      if (timer) clearTimeout(timer);
      if (tentativa < 3) setTimeout(function () { carregar(tentativa + 1); }, tentativa * 1500);
      else falhou();
    });
  }
  carregar(1);
})();
