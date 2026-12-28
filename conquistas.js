(function(){
  var lb=document.getElementById('lightbox'),img=document.getElementById('lb-img'),
      name=document.getElementById('lb-name'),rule=document.getElementById('lb-rule'),
      lastFocus=null;
  function close(){
    lb.hidden=true;document.body.style.overflow='';
    if(lastFocus&&lastFocus.focus)lastFocus.focus();
  }
  document.querySelectorAll('.brasao.zoom').forEach(function(b){
    b.addEventListener('click',function(){
      var i=b.querySelector('img'); img.src=i.dataset.brasao?('https://motovoz.com.br/'+i.dataset.brasao):i.src; img.alt=i.alt;
      name.textContent=b.dataset.name; rule.textContent=b.dataset.rule;
      lastFocus=b;
      lb.hidden=false; document.body.style.overflow='hidden';
      var closeBtn=lb.querySelector('.lb-close'); if(closeBtn)closeBtn.focus();
    });
  });
  lb.addEventListener('click',function(e){if(e.target===lb||e.target.closest('.lb-close'))close();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!lb.hidden)close();});
})();
