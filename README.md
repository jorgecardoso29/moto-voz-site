# Moto Voz — site institucional

Site oficial do Moto Voz (voz em grupo e localização ao vivo para passeios de moto, sem login).

- Aplicativo: https://motovoz.com.br
- Site: https://site.motovoz.com.br

## Regra de atualização (Jorge, 21/12/2026)

Sempre atualizar tudo junto: aplicativo, site, página inicial e ranking.
Nenhuma atualização do aplicativo sai sem conferir o site inteiro no mesmo
envio — página inicial (totais, categorias e data de atualização), página
O Aplicativo, Ranking (página e top 5 da inicial) e os valores de reserva
do HTML, que nunca podem ficar defasados dos números ao vivo do aplicativo.

Os números da inicial e o ranking são lidos direto do aplicativo
(`/api/public-stats` e `/api/ranking`) ao abrir a página, a cada minuto com
a página aberta e ao voltar para a aba; `eventos.json` e `ranking.json`
são a reserva sincronizada de hora em hora pela rotina do GitHub Actions.
