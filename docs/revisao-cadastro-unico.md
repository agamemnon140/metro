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
  até a Penha. Linha 6: Brasilândia e Itaberaba–Hospital Vila Penteado para o
  fim de 2026, o restante para 2027.
- **Nomes padrão.** "Baldeações e terminais": só contam como baldeação as
  linhas visíveis com as camadas ligadas, e os terminais de cada linha passam a
  ter nome. Antes, estações como Oscar Freire apareciam em destaque por causa
  de linhas futuras ocultas.
- **Data dos dados** aparece no menu Linhas e no fim do painel de cada linha.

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
  em obra, com meta de entrega em 2027:
  [Gazeta de S.Paulo](https://www.gazetasp.com.br/cotidiano/metro-veja-fotos-da-futura-estacao-ipiranga-da-linha-15-prata/).

## Limites e pendências

- **Ipiranga na Linha 15**: não encontrei notícia de inauguração; a fonte da
  meta de 2027 é de 2024. Conferir.
- **Linha 6**: a previsão de Brasilândia e Itaberaba é "fim de 2026". Conferir
  se abriram antes de publicar.
- **Ambuitá**: coordenada aproximada, entre Santa Rita e Amador Bueno (a
  Wikipedia só dá 23°32′S 46°58′W).
- **Linhas futuras (16, 19 a 23)** não foram revisadas. Integrações previstas
  entre elas continuam em registros separados, e cópias como "Tatuapé (L23)"
  mantêm o sufixo no nome. Estão listadas uma a uma no teste "não há estação
  cadastrada duas vezes", para que novas duplicidades não passem. Fundir esses
  registros desfaz o traçado projetado dessas linhas no diagrama; é trabalho
  para quando houver traçado oficial.
- **Linha 20** ficou ligada à Lapa da Linha 7 para manter o traçado que o
  diagrama já tinha. É uma escolha de desenho, não um dado do projeto.
- **Trechos compartilhados** continuam sobrepostos: entre Brás, Luz e Barra
  Funda a Linha 10 fica por baixo da 11.
- **Textos das linhas 1, 3, 4 e 5** em "Atualizações" são descrições sem fonte
  e ficaram como estavam.
- **Gerador**: `scripts/build-network.mjs` passou a gravar a saída sem revisão
  em `scripts/data/network.generated.json` e a aplicar as revisões por
  `scripts/lib/reviews.mjs`, mas não foi executado (`scratch/osm.json` não está
  no repositório). O arquivo em `scripts/data/` é o `network.json` anterior,
  que já trazia a revisão da Linha 17; reaplicá-la não muda nada.

## Validação

- `npm run test:data`: 15 testes passaram (4 da Linha 17, 11 novos).
- `npm run test:ui`: 26 testes passaram no Chrome, em desktop (1440 × 900) e
  celular estreito (320 × 640). O projeto `iphone` (WebKit) não foi executado
  nesta revisão.
- `npm run build`: passou.
- Inspeção visual do diagrama e do mapa geográfico, com e sem camadas.
