// Números vivos do site: vêm do eventos.json, que a rotina automática
// atualiza de hora em hora a partir do endpoint público do aplicativo.
(function(){
  function fmt(n){return Number(n).toLocaleString('pt-BR');}
  fetch('eventos.json',{cache:'no-cache'}).then(function(r){return r.json();}).then(function(d){
    var st=d&&d.stats; if(!st) return;
    document.querySelectorAll('[data-num="total"]').forEach(function(el){el.textContent=fmt(st.totalPlaces);});
    document.querySelectorAll('[data-cat]').forEach(function(el){
      var v=st.categories&&st.categories[el.dataset.cat];
      if(typeof v==='number') el.textContent=fmt(v);
    });
    document.querySelectorAll('[data-num="events"]').forEach(function(el){el.textContent=fmt(st.totalEvents);});
  }).catch(function(){});
})();
