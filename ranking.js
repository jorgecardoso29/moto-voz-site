// Ranking do site: leitura direta da API pública do aplicativo
// (motovoz.com.br/api/ranking, cache de 60s) — mudou no app, o site
// mostra em até um minuto. Se o app não responder, cai para o
// ranking.json do próprio site (rotina horária, último bom). Mostra o
// top 5 na inicial e a tabela completa na página de ranking.
(function () {
  var logo = 'assets/img/marca-logo.webp';
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
      .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function num(v) { var n = Number(v); return isFinite(n) ? n : 0; }
  function fmt(n) { return num(n).toLocaleString('pt-BR'); }
  // Km rodados com o aplicativo: uma casa decimal, sem ",0" desnecessário;
  // quem ainda não enviou km mostra travessão, nunca zero inventado.
  function km(e) {
    if (e.km === null || e.km === undefined || !isFinite(Number(e.km))) return '—';
    return Number(e.km).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + ' km';
  }
  function photo(e) {
    // Versao 383: a lista leva photoUrl (foto por URL com hash, cache longo);
    // photo em data URL continua aceita p/ a reserva ranking.json antiga.
    var src = (typeof e.photoUrl === 'string' && /^\/api\/ranking\/foto\/[a-f0-9]{20}\.jpg$/.test(e.photoUrl))
      ? 'https://motovoz.com.br' + e.photoUrl
      : (typeof e.photo === 'string' &&
        /^data:image\/(jpeg|png|webp);base64,/.test(e.photo)) ? e.photo : logo;
    return '<img class="rank-photo" alt="" width="46" height="46" loading="lazy" decoding="async" src="' + src + '">';
  }
  function pos(e) {
    var p = num(e.position);
    // Mesmo padrão no computador e no celular: só o número da colocação,
    // premium, sem ícone de medalha.
    return '<span class="rank-pos-num">' + (p ? p + 'º' : '—') + '</span>';
  }
  // Medalhas conquistadas: até 7 brasões de maior
  // pontuação no espaço central; a contagem real total fica no final da
  // linha (rank-ach / coluna Conquistas). Miniaturas moram no próprio site
  // (medalhas.js, carregado só em tela larga).
  function medals(e) {
    var list = Array.isArray(e.medals) ? e.medals.slice(0, 7) : [];
    var imgs = list.map(function (m) {
      var img = String((m && m.img) || '');
      // Miniatura leve servida pelo aplicativo (WebP 128px, cache longo):
      // o site nao baixa mais o medalhas.js de 379 KB com a colecao inteira.
      if (/^emblema-[a-z0-9-]+-thumb\.webp$/.test(img)) img = 'https://motovoz.com.br/' + img;
      else if (/^emblema-[a-z0-9-]+\.png$/.test(img)) img = 'https://motovoz.com.br/' + img.replace(/\.png$/, '-thumb.webp');
      else return '';
      var label = esc(m.name) + (m.points ? ' · ' + num(m.points) + ' pts' : '');
      return '<img class="rank-medal" width="42" height="42" loading="lazy" decoding="async" alt="' + label + '" title="' + label + '" src="' + img + '" onerror="this.remove()">';
    }).join('');
    return '<span class="rank-medals">' + imgs + '</span>';
  }
  function render(d) {
    var entries = (d && Array.isArray(d.entries)) ? d.entries : [];
    var week = (d && typeof d.week === 'string' && d.week)
      ? d.week.split('-').reverse().join('/') : '';
    var top5 = document.getElementById('rankTop5');
    if (top5) {
      top5.innerHTML = entries.length ? entries.slice(0, 5).map(function (e) {
        return '<div class="rank-row"><span class="rank-pos">' + pos(e) + '</span>' + photo(e) +
          '<span class="rank-name">' + esc(e.name) + ' <small>(' + esc(e.uf) + ')</small></span>' + medals(e) +
          '<span class="rank-pts">' + fmt(e.points) + ' pts</span>' +
          '<span class="rank-km">' + km(e) + '</span>' +
          '<span class="rank-ach">🏅 ' + num(e.achievements) + '</span></div>';
      }).join('')
        : '<p class="sub">O ranking está começando — todos participam automaticamente ao preencher nome e estado no Passaporte; para sair, basta desativar no Passaporte.</p>';
    }
    var full = document.getElementById('rankFull');
    if (full) {
      full.innerHTML = entries.length
        ? '<table class="rank-table"><thead><tr><th scope="col">#</th><th scope="col">Piloto</th><th scope="col">UF</th><th scope="col" class="rank-medals-th">Medalhas</th><th scope="col">Pts</th><th scope="col">Km</th><th scope="col" aria-label="Conquistas">🏅</th></tr></thead><tbody>' +
          entries.map(function (e) {
            return '<tr class="' + (num(e.position) <= 3 ? 'podio' : '') + '"><td>' + pos(e) + '</td><td>' +
              '<span class="rank-pilot">' + photo(e) + esc(e.name) + '</span></td><td>' + esc(e.uf) +
              '</td><td class="rank-medals-td">' + medals(e) + '</td><td>' + fmt(e.points) + '</td><td class="rank-km-td">' + km(e) + '</td><td>🏅 ' + num(e.achievements) + '</td></tr>';
          }).join('') + '</tbody></table>'
        : '<p class="sub">Ainda ninguém no ranking. Abra o Moto Voz e preencha nome e estado no Passaporte: a participação é automática — nome, estado, foto do Passaporte (ou a logo), pontuação, km rodados e conquistas. Para sair, basta desativar no Passaporte.</p>';
    }
    var w = document.getElementById('rankWeek');
    if (w && week) w.textContent = 'Semana de ' + week + ' · atualizado direto do aplicativo';
    // Foto que falhar ao carregar cai para a logo, sem quebrar a linha.
    document.querySelectorAll('.rank-photo').forEach(function (img) {
      img.addEventListener('error', function () { if (logo && img.src !== logo) img.src = logo; });
    });
  }
  function falhou() {
    var el = document.getElementById('rankTop5') || document.getElementById('rankFull');
    if (!el || document.getElementById('rankRetry')) return;
    // Reserva datada continua visível: falha de rede nunca vira buraco.
    var alerta = document.createElement('p');
    alerta.className = 'dynamic-alert';
    alerta.innerHTML = 'Não consegui atualizar o ranking agora — mostrando a reserva datada abaixo. ' +
      '<button type="button" class="ev-chip" id="rankRetry">Tentar de novo</button>';
    el.insertBefore(alerta, el.firstChild);
    document.getElementById('rankRetry').addEventListener('click', function () {
      alerta.remove();
      carregar(1);
    });
  }
  function carregar(tentativa) {
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function () { ctrl.abort(); }, 10000) : null;
    function buscar(url) {
      return fetch(url, {
        cache: 'default',
        signal: ctrl ? ctrl.signal : undefined
      }).then(function (r) {
        if (!r.ok) throw new Error('HTTP ' + r.status);
        return r.json();
      }).then(function (d) {
        if (!d || !Array.isArray(d.entries)) throw new Error('sem entries');
        return d;
      });
    }
    buscar('https://motovoz.com.br/api/ranking')
      .catch(function () { return buscar('ranking.json'); })
      .then(function (d) {
        if (timer) clearTimeout(timer);
        render(d);
      }).catch(function () {
      if (timer) clearTimeout(timer);
      if (tentativa < 3) setTimeout(function () { carregar(tentativa + 1); }, tentativa * 1500);
      else falhou();
    });
  }
  carregar(1);
  // Leveza: na inicial le uma vez; na pagina Ranking rele a cada 5 minutos
  // com a aba visivel. Aba oculta nao pede nada; ao voltar, so rele se venceu.
  var INTERVALO = 5 * 60 * 1000, ultimaLeitura = Date.now();
  if (document.getElementById('rankFull')) {
    setInterval(function () {
      if (document.visibilityState !== 'hidden' && Date.now() - ultimaLeitura >= INTERVALO) {
        ultimaLeitura = Date.now(); carregar(1);
      }
    }, 30000);
    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'visible' && Date.now() - ultimaLeitura >= INTERVALO) {
        ultimaLeitura = Date.now(); carregar(1);
      }
    });
  }
})();
