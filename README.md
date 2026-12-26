# Vereador Jonas da Prestação · Central do Mandato

Árvore de links / página de apresentação do mandato (Paulista/PE). Site estático, sem build: a Vercel publica a pasta como está.

## Estrutura
- `index.html`: a página inteira (HTML + CSS + JS)
- `img/logo.webp`: logo oficial com fundo transparente (extraída da arte original)
- `img/hero/`: topo em camadas (Jonas recortado + fotos), versões desktop e mobile, para a animação de entrada e o parallax
- `img/`: capas 16:9 (1600×900), `jonas-avatar.webp` e e `/og.jpg` na raiz (prévia ao compartilhar, 1200×630)
- `fonts/`: Anton (títulos) e Plus Jakarta Sans (texto), servidas pelo próprio site
- `painel-administrativo/`: painel com login (dados em `/api/painel/*`, banco Neon), relatório em PDF montado página a página (html2canvas + jsPDF em `vendor/`)
- `vercel.json`: cache longo para imagens/fontes e cabeçalhos de segurança

## Links
| Bloco | Destino |
|---|---|
| #TimeDoJonas | Grupo WhatsApp HDXFth7rSMkAzwyWNFKaba |
| Jonas pelos Pets | Grupo WhatsApp GK2IA3czwMJ5vyIa5EkvZs |
| Central do Mandato | beacons.ai/jonasdaprestacao (projetos e prestação de contas) |
| Fale com o gabinete | wa.me/5581995013954 (mensagem pronta) |
| Instagram / TikTok | @jonasdaprestacao |

## Animações
Entrada do topo (portal → Jonas sobe → fotos), parallax no scroll, revelação dos blocos, inclinação 3D nos cards (só com mouse) e barra de leitura. Tudo em CSS/JS puro, sem bibliotecas. Quem usa "reduzir movimento" no celular vê a página estática.

## Trocar uma capa
Exporte em 1920×1080 ou 1600×900 (16:9), salve em `img/` com o mesmo nome e faça commit.

## Rastreamento
Cada link tem `data-track`. O Meta Pixel (ID 3025580221137652, conjunto "Pixel - Jonas da Prestação (site)") está no `<head>` do `index.html`: dispara `PageView` ao abrir e `CliqueLink` a cada clique, com o nome do link. Se o GA4 for adicionado, cada clique também dispara `clique_link`.

## Paleta
Azul elétrico #0909F8 · Azul profundo #001DB0 · Ciano #00BBFF · Amarelo #FFF200 · Branco #FFFFFF · Preto #000000

## Painel administrativo
- Endereço: `/painel-administrativo` (senha em `PAINEL_SENHA` nas variáveis da Vercel)
- Relatório mensal: escolha o mês e baixe o PDF (compara com o mês anterior inteiro)
- Anotações no gráfico, contagem de membros dos grupos, relatório em PDF (4 páginas A4, mais uma de campanhas e uma de seguidores quando há registros) e planilha CSV
- Seguidores do Instagram por dia desde 18/12/2026 (início das campanhas): atualizados sozinhos às 9h, 15h e 21h (Vercel Schedules) ou pelo botão "Atualizar agora". Os números vêm da Meta pelo Origo OS (`/api/metricas/seguidores`), que reconhece este projeto pelo token OIDC da Vercel; nenhuma chave da Meta fica neste site
- Campanhas da Meta desde 18/12/2026: visitas ao site e ao perfil, custo, seguidores e investimento por campanha, por bairro e por dia (`/api/metricas/campanhas` no Origo OS, mesmo agendamento). Cada bairro é um conjunto de anúncios chamado `Praias | <bairro> | ...`; se o nome mudar de formato, o bairro deixa de aparecer separado
- Login limitado a 5 tentativas erradas a cada 15 minutos (IP guardado só como hash)
- Retenção: eventos detalhados com mais de 13 meses são apagados automaticamente
- Página `/privacidade` explica a medição (LGPD)
