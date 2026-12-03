# Vereador Jonas da Prestação · Central do Mandato

Árvore de links / página de apresentação do mandato (Paulista/PE). Site estático, sem build: a Vercel publica a pasta como está.

## Estrutura
- `index.html`: a página inteira (HTML + CSS + JS)
- `img/logo.svg` (branco) e `img/logo-azul.svg` (para fundo claro): logo vetorizado, recriado do original
- `img/`: topo desktop (2246×1226), topo mobile (800×1326), capas 16:9 (1600×900) e `og.jpg` (prévia ao compartilhar)
- `fonts/`: Anton (títulos) e Plus Jakarta Sans (texto), servidas pelo próprio site
- `vercel.json`: cache longo para imagens/fontes e cabeçalhos de segurança

## Links
| Bloco | Destino |
|---|---|
| #TimeDoJonas | Grupo WhatsApp HDXFth7rSMkAzwyWNFKaba |
| Jonas pelos Pets | Grupo WhatsApp GK2IA3czwMJ5vyIa5EkvZs |
| Central do Mandato | beacons.ai/jonasdaprestacao (projetos e prestação de contas) |
| Fale com o gabinete | wa.me/5581995013954 (mensagem pronta) |
| Instagram / TikTok | @jonasdaprestacao |

## Trocar uma capa
Exporte em 1920×1080 ou 1600×900 (16:9), salve em `img/` com o mesmo nome e faça commit.

## Rastreamento
Cada link tem `data-track`. Se o Meta Pixel ou o GA4 estiverem no `<head>`, cada clique dispara `CliqueLink` (Pixel) e `clique_link` (GA4) com o nome do link.

## Paleta
Azul elétrico #0909F8 · Azul profundo #001DB0 · Ciano #00BBFF · Amarelo #FFF200 · Branco #FFFFFF · Preto #000000
