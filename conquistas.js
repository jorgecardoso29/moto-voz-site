(function(){
  var lb=document.getElementById('lightbox'),img=document.getElementById('lb-img'),
      name=document.getElementById('lb-name'),rule=document.getElementById('lb-rule');
  function close(){lb.hidden=true;document.body.style.overflow='';}
  document.querySelectorAll('.brasao.zoom').forEach(function(b){
    b.addEventListener('click',function(){
      var i=b.querySelector('img'); img.src=i.src; img.alt=i.alt;
      name.textContent=b.dataset.name; rule.textContent=b.dataset.rule;
      lb.hidden=false; document.body.style.overflow='hidden';
    });
  });
  lb.addEventListener('click',function(e){if(e.target===lb||e.target.closest('.lb-close'))close();});
  document.addEventListener('keydown',function(e){if(e.key==='Escape')close();});
})();
