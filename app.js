// Menu do site: Esc fecha e devolve o foco, clique em link fecha,
// foco/clique fora fecha. data-asset restante: so motoclube-piloto.
document.querySelectorAll('[data-asset]').forEach(function(el){
  var src=window.MV_ASSETS&&window.MV_ASSETS[el.dataset.asset];
  if(!src)return;
  if(el.tagName==='LINK'){el.href=src;}else{el.src=src;}
});
var burger=document.getElementById('burger'),nav=document.getElementById('nav');
if(burger&&nav){
  function fechar(devolverFoco){
    if(!nav.classList.contains('open'))return;
    nav.classList.remove('open');
    burger.setAttribute('aria-expanded','false');
    burger.setAttribute('aria-label','Abrir menu');
    if(devolverFoco)burger.focus();
  }
  burger.addEventListener('click',function(){
    var open=nav.classList.toggle('open');
    burger.setAttribute('aria-expanded',open?'true':'false');
    burger.setAttribute('aria-label',open?'Fechar menu':'Abrir menu');
  });
  nav.addEventListener('click',function(e){ if(e.target.closest('a'))fechar(false); });
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape')fechar(true);
  });
  document.addEventListener('click',function(e){
    if(nav.classList.contains('open')&&!nav.contains(e.target)&&!burger.contains(e.target))fechar(false);
  });
  document.addEventListener('focusin',function(e){
    if(nav.classList.contains('open')&&!nav.contains(e.target)&&e.target!==burger)fechar(false);
  });
}
