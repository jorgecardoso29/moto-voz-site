// Medalhas leves: a colecao em base64 (379 KB) saiu. Quem ainda carregar
// este arquivo recebe um resolvedor para as miniaturas WebP do aplicativo.
(function(){var nomes=["emblema-cacador-cachoeiras","emblema-cacador-restaurantes","emblema-embaixador","emblema-estrela-cadente","emblema-eu-e-voce","emblema-explorador","emblema-piloto-de-teste","emblema-presenca-confirmada","emblema-rota-biker","emblema-sagaz"];
window.MV_MEDALHAS={};nomes.forEach(function(n){window.MV_MEDALHAS[n+".png"]="https://motovoz.com.br/"+n+"-thumb.webp";});
window.MV_MEDALHA_SRC=function(img){var m=String(img||"").match(/^(emblema-[a-z0-9-]+)(?:-thumb\.webp|\.png)$/);return m?"https://motovoz.com.br/"+m[1]+"-thumb.webp":"";};})();
