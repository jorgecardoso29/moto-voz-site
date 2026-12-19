// Números vivos do site: vêm do eventos.json, que a rotina automática
// atualiza de hora em hora a partir do endpoint público do aplicativo.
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
  function aplicar(stats){
    itens.forEach(function(item){
      if (item.final !== null) return;
      var valor = null;
      if (stats){
        // Total soma lugares + rotas/desafios fixos (Serra, Via Urbana,
        // Eu e Você), para bater com a soma das categorias exibidas.
        if (item.el.dataset.num === 'total') valor = stats.totalPlaces + itens.reduce(function(soma, outro){
          return soma + (outro.el.hasAttribute('data-count') ? outro.reserva : 0);
        }, 0);
        else if (item.el.dataset.num === 'events') valor = stats.totalEvents;
        else if (item.el.dataset.cat && stats.categories) valor = stats.categories[item.el.dataset.cat];
      }
      item.final = typeof valor === 'number' ? Math.max(valor, item.reserva) : item.reserva;
      if (reduzido) mostrar(item, item.final);
    });
    verificarPosicoes();
    tentarTodos();
  }
  function mostrarDataAtualizacao(iso){
    var el = document.getElementById('siteUpdatedAt');
    if (!el || !iso) return;
    var data = new Date(iso);
    if (isNaN(data.getTime())) return;
    try {
      el.textContent = data.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'America/Sao_Paulo' });
    } catch (e) { /* mantém a data de reserva do HTML */ }
  }
  fetch('eventos.json', { cache: 'no-cache' })
    .then(function(r){ return r.json(); })
    .then(function(d){ mostrarDataAtualizacao(d && d.updatedAt); aplicar(d && d.stats ? d.stats : null); })
    .catch(function(){ aplicar(null); });
  verificarPosicoes();
  tentarTodos();
})();
