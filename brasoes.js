// Brasões na resolução original do aplicativo (420px), um arquivo por brasão,
// carregados só quando aparecem na tela — sem esticar além da resolução e sem
// baixar a coleção inteira de uma vez.
window.MV_BRASOES_DATA=window.MV_BRASOES_DATA||{};
(function(){
  var pending={};
  function load(name){
    if(window.MV_BRASOES_DATA[name]) return Promise.resolve(window.MV_BRASOES_DATA[name]);
    if(pending[name]) return pending[name];
    pending[name]=new Promise(function(resolve){
      var s=document.createElement('script');
      s.src='brasoes/'+name.replace(/\.png$/,'')+'.js';
      s.onload=function(){resolve(window.MV_BRASOES_DATA[name]||'');};
      s.onerror=function(){resolve('');};
      document.head.appendChild(s);
    });
    return pending[name];
  }
  window.MV_BRASAO_LOAD=load;
  function fill(img){ load(img.dataset.brasao).then(function(src){ if(src) img.src=src; }); }
  var imgs=document.querySelectorAll('img[data-brasao]');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(entries){
      entries.forEach(function(e){ if(e.isIntersecting){ fill(e.target); io.unobserve(e.target); } });
    },{rootMargin:'500px 0px'});
    imgs.forEach(function(img){ io.observe(img); });
  }else{ imgs.forEach(fill); }
})();
