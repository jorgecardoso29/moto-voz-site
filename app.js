document.querySelectorAll('[data-asset]').forEach(function(el){
  var src=window.MV_ASSETS&&window.MV_ASSETS[el.dataset.asset];
  if(!src)return;
  if(el.tagName==='LINK'){el.href=src;}else{el.src=src;}
});
var burger=document.getElementById('burger'),nav=document.getElementById('nav');
if(burger&&nav){
  burger.addEventListener('click',function(){
    var open=nav.classList.toggle('open');
    burger.setAttribute('aria-expanded',open?'true':'false');
    burger.setAttribute('aria-label',open?'Fechar menu':'Abrir menu');
  });
  document.addEventListener('keydown',function(e){
    if(e.key==='Escape'&&nav.classList.contains('open')){
      nav.classList.remove('open');
      burger.setAttribute('aria-expanded','false');
      burger.setAttribute('aria-label','Abrir menu');
      burger.focus();
    }
  });
}
