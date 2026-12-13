# Revisão do cadastro único de estações

Revisão em 12/12/2026. Motivo: os modos Diagrama e Geográfico se contradiziam,
ligações em obra apareciam em operação e os dados estavam parados em 05/07/2026.

## Diagnóstico

1. **Dois cadastros.** O Diagrama desenhava `stationOrder` (lista curada) e o
   Geográfico desenhava `geoOrder` (lista do OSM). As duas divergiam em cinco linhas:

   | Linha | Diagrama (antes) | Geográfico (antes) | Operação atual |
   |---|---|---|---|
   | 7 | Luz ↔ Jundiaí, 9 estações | Jundiaí ↔ Barra Funda, 17 | Jundiaí ↔ Barra Funda |
   | 8 | Barra Funda ↔ Amador Bueno, 8 | Júlio Prestes ↔ Itapevi, 20 | Júlio Prestes ↔ Itapevi, mais a extensão até Amador Bueno |
   | 9 | Osasco ↔ Grajaú, 15 | Osasco ↔ Varginha, 21 | Osasco ↔ Varginha |
   | 10 | Brás ↔ Rio Grande da Serra, 9 | Rio Grande da Serra ↔ Barra Funda, 15 | Rio Grande da Serra ↔ Barra Funda |
   | 11 | Luz ↔ Estudantes, 10 | Estudantes ↔ Barra Funda, 17 | Estudantes ↔ Barra Funda |

   Seis estações existiam em dois registros, um por cadastro, com nomes
   diferentes e coordenadas até 1,1 km distantes (Liberdade × Japão - Liberdade,
   Patriarca × Patriarca • Vila Ré, Jardim São Paulo, Vila Sônia, Santo André,
   São Caetano). O diagrama também fundia estações distintas: a Lapa da Linha 7
   com a da Linha 8, e Paulista (Linha 4) com Consolação (Linha 2).

2. **Fase por estação, não por linha.** A correção feita na Linha 17
   (`linePhases`) não tinha chegado às outras. A Linha 15 aparecia em operação
   até Ipiranga; Penha mostrava a Linha 2 como conexão ativa; Higienópolis–Mackenzie
   e São Joaquim mostravam a Linha 6. O resumo do painel somava estações em obra
   ("Ipiranga ↔ Hospital Cidade Tiradentes · 18 estações").

3. **Dados parados.** Linha 7 constava como CPTM, linhas 11 a 13 também, a
   Linha 6 como "Outros"; as previsões da Linha 2 diziam "2025–2028".

Os testes novos em `tests/network-data.test.mjs` falham, todos, contra os dados
anteriores.

## O que mudou

- **Um registro por estação.** Os seis pares foram fundidos: fica o id curado,
  com a coordenada do OSM e o nome oficial. Santa Marina (linhas 6 e 20) e
  Campinas (TIC Norte e TIM) também viraram um registro cada.
- **Uma ordem por linha.** `geoOrder` deixou de existir; `stationOrder` é a
  lista completa e vale para os dois modos. Todas as estações têm posição no
  diagrama: 45 ganharam uma (as 42 que só existiam no Geográfico, Paulista e
  as duas novas da Linha 8), quase todas distribuídas por igual entre as
  vizinhas já posicionadas. Outras 18 mudaram de lugar (lista abaixo).
- **Estações distintas voltam a ser distintas.** Lapa (Linha 7) e Lapa
  (Linha 8) são dois registros. Paulista é a estação da Linha 4; a ligação com
  Consolação é uma transferência a pé (`transfers`), desenhada como um conector
  e mostrada nos painéis.
- **Linha 8 completa.** Júlio Prestes entra no diagrama; Santa Rita e Ambuitá
  são estações novas no cadastro, antes de Amador Bueno.
- **Fase por linha.** `linePhases` para Penha (Linha 2), Higienópolis–Mackenzie
  e São Joaquim (Linha 6) e Ipiranga (Linha 15). O traçado, os marcadores, os
  nomes e os painéis usam a fase da estação naquela linha. O painel mostra
  "N em operação · M previstas" e os terminais do trecho em operação.
- **Operadores e marcos.** TIC Trens (7, TIC Norte, TIM), Trivia Trens (11, 12,
  13), LinhaUni (6). Os textos sem fonte das linhas 2 e 6 a 13 deram lugar a
  marcos datados com link. Previsões da Linha 2: 2027 até Vila Formosa, 2028
  até a Penha. Linha 6: Brasilândia e Itaberaba–Hospital Vila Penteado para
  janeiro de 2027, o restante para 2027. Linha 15: Ipiranga em 2028.
- **Nomes padrão.** "Baldeações e terminais": só contam como baldeação as
  linhas visíveis com as camadas ligadas, e os terminais de cada linha passam a
  ter nome. Antes, estações como Oscar Freire apareciam em destaque por causa
  de linhas futuras ocultas.
- **Data dos dados** aparece no menu Linhas e no fim do painel de cada linha.

### Segunda rodada (12/12/2026)

- **Integrações previstas das linhas futuras** ficam na estação que já existe,
  com a fase de cada linha em `linePhases`: Anália Franco (2 e 16), Bela Vista
  (6 e 19), Cidade Tiradentes (15 e 16), Teodoro Sampaio (16, 20 e 22), Jardim
  Paulista e Parque Ibirapuera (16 e 19), Hélio Pellegrino (19 e 20),
  Taboão–Paulicéia (20 e 21), Cipriano Rodrigues (16 e 21), São Lucas (15 e 21)
  e São Caetano do Sul (10 e 21). Não há mais nome com sufixo "(L23)" ou
  "(Linha 21)". As estações das linhas 16, 19, 20 e 21 foram redistribuídas por
  igual entre essas âncoras. O cadastro ficou com 295 estações, 193 em operação.
- **Linha 23 saiu do mapa.** O traçado publicado é um arco pela zona norte
  (Tatuapé, Santana, Itaberaba, Pirituba, Mutinga, rumo a Osasco; 27 estações,
  32,5 km), diferente do que o app desenhava, e não há posição divulgada das
  estações. A linha continua na lista, com descrição e marcos, sem traçado
  (`drawn: false`).
- **Linhas que dividem um trecho correm lado a lado** (`src/lib/linePaths.ts`):
  a primeira linha na ordem do cadastro fica no eixo e as demais são deslocadas
  pela largura do traço. Vale para 3, 11 e 12 entre Brás e Tatuapé, 3 e 11 até
  Corinthians–Itaquera, 10 e 11 entre Brás, Luz e Barra Funda, 1 e 2 entre
  Paraíso e Ana Rosa, e para os dois modos do mapa.
- **Descrição e marcos.** Toda linha tem uma `description` de uma ou duas
  frases, mostrada no topo do painel. "Atualizações" virou "Marcos" e só lista
  fatos com data e link; linhas sem marco com fonte (1, 3, 4, 5, 24, 25, 26,
  TIM e TIC Oeste) não mostram a seção.
- **Notícias** de cada linha vêm do site Metrô CPTM (ver "Feed de notícias").
  O link da linha passou a abrir a categoria dela no site.

### Posições alteradas no diagrama

O desenho continua ilustrativo. Mudou o mínimo para a topologia ficar certa:

- Linha 7: Água Branca, Lapa e Piqueri entre Barra Funda e Pirituba; Piqueri em
  diante ao norte do Tietê.
- Linha 6: cruza o corredor ferroviário em Água Branca e segue ao sul da
  Linha 3 até Higienópolis–Mackenzie.
- Linha 2: Vila Madalena, Sumaré e Clínicas descem para baixo da Linha 3. Antes
  a ponta oeste cruzava a Linha 3 e o corredor Barra Funda–Luz, o que não
  acontece na cidade.
- Linha 8: Presidente Altino passa a ficar no eixo Barra Funda–Osasco, que as
  linhas 8 e 9 compartilham; as estações a oeste de Carapicuíba foram
  reespaçadas para caber as que faltavam.
- Linha 9: Bruno Covas–Mendes/Vila Natal e Varginha depois de Grajaú (o quadro
  do diagrama ganhou 30 unidades de altura).
- Calmon Viana vai para a Linha 11, entre Suzano e Poá; a Linha 12 termina nela.

## Fontes

- Linhas 7 e 10 com terminal em Palmeiras–Barra Funda desde 28/08/2025:
  [Diário do Grande ABC](https://www.dgabc.com.br/Noticia/4253790/linha-10-turquesa-da-cptm-passa-a-ter-a-barra-funda-como-terminal-nesta-quinta-28).
- TIC Trens opera a Linha 7 desde 26/11/2025, com 17 estações:
  [Exame](https://exame.com/brasil/linha-7-rubi-deixa-cptm-e-passa-a-ser-operada-pela-tic-trens-nesta-quarta),
  [Railway Gazette](https://www.railwaygazette.com/suburban-and-commuter-rail/tic-trens-takes-over-sao-paulo-suburban-line-7-as-reconstruction-work-begins/70081.article).
- Linha 11 de Estudantes a Palmeiras–Barra Funda (05/01/2026):
  [Diário do Transporte](https://diariodotransporte.com.br/2026/01/04/linha-11-coral-volta-a-operar-em-toda-extensao-a-partir-desta-segunda-feira-05/).
- Trivia Trens: assume em 21/07/2026, CPTM reassume em 24/07, Trivia retoma a
  Linha 13 em 26/10 e as linhas 11 e 12 em 26/11/2026:
  [Diário do Transporte](https://diariodotransporte.com.br/2026/07/20/trivia-trens-assume-operacoes-das-linhas-11-coral-12-safira-13-jade-e-servico-expresso-aeroporto-a-partir-desta-terca-feira-21/),
  [Diário do Grande ABC](https://www.dgabc.com.br/Noticia/4364879/trivia-trens-reassume-operacao-da-linha-13-e-volta-a-operar-a-11-e-a-12),
  [SBT News](https://sbtnews.sbt.com.br/noticia/brasil/trivia-reassume-linhas-11-e-12-da-cptm-4-meses-apos-incendio).
  Linha 12 com 13 estações e Linha 13 com 3:
  [Diário do Transporte](https://diariodotransporte.com.br/2026/07/21/concessao-da-trivia-trens-preve-ampliacao-das-linhas-11-12-e-13-novas-estacoes-e-r-143-bilhoes-em-investimentos/).
- Varginha em horário integral, com viagens diretas desde Osasco (25/10/2025):
  [Diário do Transporte](https://diariodotransporte.com.br/2025/10/24/estacao-varginha-da-linha-9-esmeralda-inicia-atendimento-integral-neste-sabado-25/amp/).
- Linha 8, extensão Itapevi–Amador Bueno e estação Ambuitá (05/05/2025):
  [Alesp](https://www.al.sp.gov.br/noticia/?id=493263),
  [Wikipedia, Line 8](https://en.wikipedia.org/wiki/Line_8_(CPTM)).
  Coordenada de Santa Rita: [EverybodyWiki](https://en.everybodywiki.com/Santa_Rita_(CPTM)).
- Linha 6: seis estações desde 02/07/2026; Brasilândia e Itaberaba–Hospital
  Vila Penteado adiadas para o fim de 2026; Maristela e o trecho até São Joaquim
  em 2027:
  [Diário do Transporte, 02/11/2026](https://diariodotransporte.com.br/2026/11/02/estacoes-brasilandia-e-itaberaba-hospital-vila-penteado-da-linha-6-laranja-tem-entregas-adiadas-para-fim-de-2026/),
  [Diário do Transporte, 02/07/2026](https://diariodotransporte.com.br/2026/07/02/estacoes-brasilandia-e-itaberaba-hospital-vila-penteado-da-nova-linha-6-laranja-serao-entregues-ainda-em-2026-diz-governador-tarcisio-de-freitas/).
- Linha 2: 14 estações hoje; primeira etapa até Vila Formosa em 2027, segunda
  até a Penha em 2028:
  [Diário do Transporte, 21/08/2026](https://diariodotransporte.com.br/2026/08/21/prefeitura-de-sao-paulo-libera-dois-alvaras-relacionados-as-intervencoes-da-linha-2-verde-do-metro/),
  [Diário do Transporte, 30/05/2025](https://diariodotransporte.com.br/2025/05/30/tatuzao-cora-coralina-conclui-primeira-fase-de-escavacao-na-expansao-da-linha-2-verde-do-metro/amp/).
- Linha 15: 11 estações entre Vila Prudente e Jardim Colonial; estação Ipiranga
  em obra (pilares em implantação), com previsão para 2028:
  [Metrô CPTM, 30/07/2026](https://www.metrocptm.com.br/obras-da-linha-15-prata-ate-ipiranga-segue-com-a-implantacao-de-pilares/).
- Linha 6: em 10/11/2026 o governador admitiu novo adiamento de Brasilândia e
  Itaberaba–Hospital Vila Penteado, para janeiro de 2027:
  [BNews São Paulo](https://www.bnewssaopaulo.com.br/noticias/politica/tarcisio-de-freitas-admite-novo-adiamento-das-estacoes-brasilandia-e-itaberaba-da-linha-6-laranja.html).
  Até 12/12/2026 a categoria da linha no Metrô CPTM não registra a abertura.
- Linhas 16 e 19 a 23: cada marco em `network.json` traz a data e o link da
  notícia (campo `sourceUrl`), quase todos do Metrô CPTM.

## Feed de notícias

O painel de cada linha busca, no navegador, as cinco notícias mais recentes da
categoria da linha no [Metrô CPTM](https://www.metrocptm.com.br/) ("Linha 6",
"Trem Intercidades"), pela API pública do WordPress do site
(`/wp-json/wp/v2/posts?categories=<id>`). O app mostra título, data e link, com
"Fonte: Metrô CPTM"; a leitura é no site.

- **Por que no navegador.** A primeira versão buscava as notícias no build e
  publicava um `news.json`. O site recusa as requisições vindas do GitHub
  Actions (HTTP 403 nos dois endereços, no deploy de 12/12/2026), e o RSS dele
  também responde com erro. A busca no build foi removida em vez de contornar
  o bloqueio.
- **Verificado no site real em 13/12/2026.** No app publicado, aberto em um
  navegador comum, a API respondeu nos dois endereços (HTTP 200, com CORS) com
  as cinco notícias da Linha 6, a mais recente do próprio dia.
- **Se o site não responder**, o app tenta o endereço sem "www" e, falhando,
  mostra só "Ler no Metrô CPTM", que abre a categoria da linha.
- **Categorias**: o id de cada "Linha N" está em `src/lib/newsParse.mjs`
  (linhas 1 a 25 e Trem Intercidades). A Linha 26 não tem categoria no site.
- **SkyscraperCity**: o fórum redireciona leitores automáticos para um
  serviço de cobrança de acesso para IA e não aceita chamada direta do
  navegador, então o app não lê o conteúdo. O painel só traz um link: o tópico
  da linha quando há um conferido (hoje, a Linha 6) ou uma busca restrita ao
  fórum (`skyscraperCityLink` em `src/lib/deeplinks.ts`).
- Só entram links de `metrocptm.com.br`. No PWA, a resposta de cada linha fica
  guardada por até 7 dias para uso offline (rede primeiro).

## Limites e pendências

Resolvido na segunda rodada: Ipiranga (segue em obra, 2028), Linha 6 (não
abriu; janeiro de 2027), duplicidades das linhas futuras, trechos sobrepostos
e textos sem fonte. Continua em aberto:

- **Linha 6**: quando Brasilândia e Itaberaba–Hospital Vila Penteado abrirem,
  mudar a fase das duas em `scripts/lib/reviewed-network.mjs` e reaplicar.
- **Ambuitá**: coordenada aproximada, entre Santa Rita e Amador Bueno. Não há
  fonte com a posição exata (a Wikipedia só dá 23°32′S 46°58′W; o endereço é
  Estrada de Araçariguama, 97, Itapevi).
- **Linhas futuras**: as posições no diagrama e no mapa são indicativas. A
  Linha 23 não é desenhada (ver acima); dá para incluí-la com posições
  aproximadas das 19 estações já divulgadas.
- **Linha 20** segue ligada à Lapa da Linha 7 para manter o traçado do
  diagrama. É uma escolha de desenho: as notícias sobre a linha (a última de
  05/11/2026) não detalham a integração.
- **Gerador**: `scripts/build-network.mjs` foi executado de ponta a ponta com
  um `scratch/osm.json` reconstruído a partir de
  `scripts/data/network.generated.json`. A saída passa nos testes de dados e
  tem os mesmos valores do `network.json` publicado (muda só a ordem dos
  registros). Não foi executado com um download novo do OpenStreetMap.
- **Linhas lado a lado**: o deslocamento é calculado por trecho reto. Em
  trechos com três linhas e curvas fechadas no modo Geográfico pode haver
  pequenos degraus nas junções.

## Validação

- `npm run test:data`: 20 testes (4 da Linha 17, 13 do cadastro, 3 do feed).
- `npm run test:ui`: 45 testes no GitHub Actions (`.github/workflows/test.yml`),
  nos três projetos: desktop (1440 × 900), celular estreito (320 × 640) e
  `iphone` (WebKit). Localmente, 30 no Chrome (os dois primeiros projetos).
- `npm run build`: passou.
- Inspeção visual do diagrama e do mapa geográfico, com e sem camadas, e do
  painel de notícias em tema claro e escuro.
