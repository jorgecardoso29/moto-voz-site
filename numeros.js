// Números vivos do site: leitura direta do aplicativo
// (motovoz.com.br/api/public-stats, cache de 15s) — importou marcação
// no app, o site mostra em segundos. Se o app não responder, cai para
// o eventos.json do próprio site (rotina horária) e, por último, para
// os valores de reserva do HTML.
// Na página inicial, cada número anima de 0 até a quantidade atual
// quando entra na tela; se a busca falhar, anima até o valor do HTML.
(function(){
  var reduzido = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var DURACAO = 1600;
  function fmt(n){ return Math.round(n).toLocaleString('pt-BR'); }
  function parseValor(el){
    var digitos = (el.textContent || '').replace(/[^\d]/g, '');
    return digitos ? parseInt(digitos, 10) : 0;
  }
  var itens = [];
  document.querySelectorAll('[data-num],[data-cat],[data-count]').forEach(function(el){
    var fixo = el.hasAttribute('data-count');
    var item = {
      el: el,
      sufixo: el.getAttribute('data-suffix') || '',
      reserva: fixo ? parseInt(el.getAttribute('data-count'), 10) || 0 : parseValor(el),
      final: fixo ? parseInt(el.getAttribute('data-count'), 10) || 0 : null,
      visivel: false,
      feito: false
    };
    itens.push(item);
    if (!reduzido) el.textContent = '0' + item.sufixo;
  });
  function mostrar(item, valor){ item.el.textContent = fmt(valor) + item.sufixo; }
  function animar(item){
    if (item.feito || item.final === null || !item.visivel) return;
    item.feito = true;
    if (reduzido || item.final === 0){ mostrar(item, item.final); return; }
    var inicio = null;
    function passo(agora){
      if (inicio === null) inicio = agora;
      var t = Math.min((agora - inicio) / DURACAO, 1);
      var suave = 1 - Math.pow(1 - t, 3);
      mostrar(item, item.final * suave);
      if (t < 1) requestAnimationFrame(passo);
      else mostrar(item, item.final);
    }
    requestAnimationFrame(passo);
  }
  function tentarTodos(){ itens.forEach(animar); }
  // Rolagem rápida pode pular um número sem o observador disparar:
  // quem já passou pela tela também conta como visto.
  function verificarPosicoes(){
    itens.forEach(function(item){
      if (item.feito || item.visivel) return;
      if (item.el.getBoundingClientRect().top <= window.innerHeight * 0.92){
        item.visivel = true; animar(item);
      }
    });
  }
  window.addEventListener('scroll', verificarPosicoes, { passive: true });
  window.addEventListener('resize', verificarPosicoes);
  if ('IntersectionObserver' in window){
    var observador = new IntersectionObserver(function(entradas){
      entradas.forEach(function(entrada){
        if (!entrada.isIntersecting) return;
        observador.unobserve(entrada.target);
        itens.forEach(function(item){
          if (item.el === entrada.target){ item.visivel = true; animar(item); }
        });
      });
    }, { threshold: 0.35 });
    itens.forEach(function(item){ observador.observe(item.el); });
  } else {
    itens.forEach(function(item){ item.visivel = true; });
  }
  function aplicar(stats, reserva){
    itens.forEach(function(item){
      if (item.el.hasAttribute('data-count')) return;
      var valor = null;
      if (stats){
        var cats = stats.canonicalCategories || stats.categories || {};
        if (item.el.dataset.num === 'total'){
          var somaCats = 0, temCat = false;
          itens.forEach(function(outro){
            if (outro.el.dataset && outro.el.dataset.cat){
              temCat = true;
              // Evento: contagem canonica (duplicado fora). A API publica de
              // 28/12/2026 ainda soma o bruto (457); a reserva canonica do
              // HTML (452) vale ate a API expor canonicalCategories.
              somaCats += (outro.el.dataset.cat === 'Evento' && !stats.canonicalCategories)
                ? outro.reserva : (Number(cats[outro.el.dataset.cat]) || outro.reserva);
            }
          });
          valor = (temCat ? somaCats : (stats.canonicalTotal || stats.totalPlaces)) + itens.reduce(function(soma, outro){
            return soma + (outro.el.hasAttribute('data-count') ? outro.reserva : 0);
          }, 0);
          if (!temCat && stats.canonicalTotal) valor = stats.canonicalTotal + itens.reduce(function(soma, outro){
            return soma + (outro.el.hasAttribute('data-count') ? outro.reserva : 0);
          }, 0);
        }
        else if (item.el.dataset.num === 'events') valor = stats.canonicalEvents || item.reserva;
        else if (item.el.dataset.cat){
          valor = (item.el.dataset.cat === 'Evento' && !stats.canonicalCategories)
            ? item.reserva : cats[item.el.dataset.cat];
        }
      }
      // Reserva datada: sem dado vivo canonico, mantem a reserva do HTML.
      if (reserva && typeof valor === 'number' && valor < item.reserva) valor = item.reserva;
      if (typeof valor === 'number'){
        // Atualização periódica: se o número mudou no aplicativo, a
        // página aberta acompanha sem precisar recarregar.
        if (item.final !== valor){
          item.final = valor;
          if (item.feito || reduzido) mostrar(item, item.final);
        }
      } else if (item.final === null){
        item.final = item.reserva;
        if (reduzido) mostrar(item, item.final);
      }
    });
    verificarPosicoes();
    tentarTodos();
  }
  function mostrarDataAtualizacao(iso){
    var el = document.getElementById('siteUpdatedAt');
    if (!el || !iso) return;
    // Aceita ISO ou milissegundos (lastChangeAt do aplicativo): a data
    // exibida é a da última mudança real nas marcações, não a da visita.
    var data = new Date(iso);
    if (isNaN(data.getTime())) return;
    try {
      el.textContent = data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/Sao_Paulo' });
    } catch (e) { /* mantém a data de reserva do HTML */ }
  }
  function buscarJson(url, ms){
    var ctrl = ('AbortController' in window) ? new AbortController() : null;
    var timer = ctrl ? setTimeout(function(){ ctrl.abort(); }, ms) : null;
    return fetch(url, { cache: 'no-cache', signal: ctrl ? ctrl.signal : undefined })
      .then(function(r){ if (timer) clearTimeout(timer); if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .catch(function(e){ if (timer) clearTimeout(timer); throw e; });
  }
  function carregarNumeros(){
    return buscarJson('https://motovoz.com.br/api/public-stats', 6000)
      .then(function(d){
        if (!d || !d.stats) throw new Error('sem stats');
        mostrarDataAtualizacao(d.lastChangeAt || d.updatedAt); aplicar(d.stats);
      })
      .catch(function(){
        return buscarJson('eventos.json', 6000).then(function(d){
          aplicar(d && d.stats ? d.stats : null, true);
        });
      })
      .catch(function(){ aplicar(null); });
  }
  carregarNumeros();
  // Regra do Jorge (21/12/2026): atualizar tudo junto — aplicativo,
  // site, página inicial e ranking. Página aberta relê os números do
  // aplicativo a cada minuto e ao voltar para a aba.
  setInterval(function(){
    if (document.visibilityState !== 'hidden') carregarNumeros();
  }, 5 * 60 * 1000);
  document.addEventListener('visibilitychange', function(){
    if (document.visibilityState === 'visible') carregarNumeros();
  });
  verificarPosicoes();
  tentarTodos();
})();
