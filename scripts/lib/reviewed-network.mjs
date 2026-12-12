// Revisão documentada em docs/revisao-cadastro-unico.md.
//
// Entrada: a rede gerada (OSM + curado), já com a revisão da Linha 17.
// Saída: um cadastro único de estações e uma única ordem por linha, usados
// pelos dois modos do mapa. Cada passo é idempotente: reaplicar a revisão ao
// arquivo final não muda nada (tests/network-data.test.mjs).

export const DATA_VERSION = '0.5.0'
export const DATA_UPDATED_AT = '2026-12-12'

const PAD = 60
const round1 = (n) => Math.round(n * 10) / 10

// --- 1. Um registro por estação ---------------------------------------------
// [fica, sai, { name?, geo? }]. geo: 'drop' adota a coordenada do registro que
// sai (o do OSM, mais preciso que a coordenada digitada do curado).
const MERGES = [
  ['liberdade', 'japao-liberdade', { name: 'Japão–Liberdade', geo: 'drop' }],
  ['jardim-sao-paulo', 'jardim-sao-paulo-ayrton-senna', { geo: 'drop' }],
  ['patriarca', 'patriarca-vila-re', { name: 'Patriarca–Vila Ré', geo: 'drop' }],
  ['vila-sonia', 'vila-sonia-professora-elizabeth-tenreiro', { name: 'Vila Sônia–Professora Elizabeth Tenreiro', geo: 'drop' }],
  ['santo-andre', 'prefeito-celso-daniel-santo-andre', { name: 'Prefeito Celso Daniel–Santo André', geo: 'drop' }],
  ['sao-caetano', 'sao-caetano-do-sul', { name: 'São Caetano do Sul–Prefeito Walter Braido', geo: 'drop' }],
  // Mesmo nome, mesmo ponto: a futura Linha 20 parte da estação da Linha 6.
  ['l6-santa-marina', 'l20-santa-marina', {}],
  ['ltic-norte-campinas', 'ltim-campinas', {}],
  // Integrações previstas entre linhas: um registro por estação. A fase de
  // cada ligação fica em linePhases (ex.: São Lucas opera na 15 e é só
  // proposta na 21).
  ['l2-analia-franco', 'l16-analia-franco', {}],
  ['l6-bela-vista', 'l19-bela-vista', {}],
  ['l15-cidade-tiradentes-l15', 'l16-cidade-tiradentes', { name: 'Cidade Tiradentes' }],
  ['l16-teodoro-sampaio', 'l20-teodoro-sampaio', {}],
  ['l16-teodoro-sampaio', 'l22-teodoro-sampaio', {}],
  ['l16-jardim-paulista', 'l19-jardim-paulista', {}],
  ['l16-parque-ibirapuera', 'l19-parque-ibirapuera', {}],
  ['l20-helio-pellegrino', 'l19-helio-pellegrino', {}],
  ['l20-taboao-pauliceia', 'l21-taboao-pauliceia', {}],
  ['l16-cipriano-rodrigues', 'l21-cipriano-rodrigues-l21', {}],
  ['sao-lucas', 'l21-sao-lucas-l21', {}],
  ['sao-caetano', 'l21-sao-caetano-do-sul', {}],
]

// Estações distintas que o diagrama fundia numa só.
const RENAMED_IDS = [
  ['paulista-pernambucanas', 'paulista'],
  // Estações de mais de uma linha futura deixam de carregar o prefixo de uma delas.
  ['l15-cidade-tiradentes-l15', 'cidade-tiradentes'],
  ['l16-teodoro-sampaio', 'teodoro-sampaio'],
  ['l16-jardim-paulista', 'jardim-paulista'],
  ['l16-parque-ibirapuera', 'parque-ibirapuera'],
  ['l20-helio-pellegrino', 'helio-pellegrino'],
  ['l20-taboao-pauliceia', 'taboao-pauliceia'],
  ['l16-cipriano-rodrigues', 'cipriano-rodrigues'],
]

// Linha 23: o traçado que o app desenhava (Osasco, Lapa, Barra Funda, Pari)
// não corresponde ao arco divulgado pelo Metrô, que passa por Pirituba,
// Itaberaba e Santana. Sem localização publicada das estações, a linha sai do
// mapa e fica só na lista, com a descrição e as fontes.
const UNDRAWN = ['23']

const NAMES = {
  paulista: 'Paulista',
  'lapa-linha-7': 'Lapa',
  'villa-lobos-jaguare': 'Villa-Lobos–Jaguaré',
  'jardim-helena-vila-mara': 'Jardim Helena–Vila Mara',
  'mendes-vila-natal': 'Bruno Covas–Mendes/Vila Natal',
  'l6-itaberaba': 'Itaberaba–Hospital Vila Penteado',
}

const NEW_STATIONS = [
  { id: 'santa-rita', name: 'Santa Rita', geo: { lat: -23.545, lng: -46.9478 }, labelTier: 3 },
  // Coordenada aproximada, entre Santa Rita e Amador Bueno.
  { id: 'ambuita', name: 'Ambuitá', geo: { lat: -23.533, lng: -46.963 }, labelTier: 3 },
]

// --- 2. Uma ordem por linha -------------------------------------------------
// A ordem completa (a do modo geográfico) passa a valer também no diagrama.
const APPEND = { 8: { after: 'itapevi', ids: ['santa-rita', 'ambuita', 'amador-bueno'] } }
// A Lapa da Linha 7 e a da Linha 8 são estações separadas; a futura Linha 20
// fica ligada à da Linha 7 para manter o traçado que o diagrama já tinha.
const REPLACE_IN_LINE = { 20: [['lapa', 'lapa-linha-7']] }

// Transferências a pé entre estações distintas, dentro da área paga.
const TRANSFERS = [{ stationIds: ['consolacao', 'paulista'], note: 'Ligação subterrânea na área paga' }]

// --- 3. Fase por linha ------------------------------------------------------
// Estação que já opera noutra linha, mas cuja ligação com esta ainda é obra.
const LINE_PHASES = [
  ['penha', '2', 'construcao'],
  ['higienopolis-mackenzie', '6', 'construcao'],
  ['sao-joaquim', '6', 'construcao'],
  ['ipiranga', '15', 'construcao'],
]

const ETAS = {
  'l2-orfanato': '2027', 'l2-santa-clara': '2027', 'l2-analia-franco': '2027', 'l2-vila-formosa': '2027',
  'l2-santa-isabel': '2028', 'l2-guilherme-giorgi': '2028', 'l2-aricanduva': '2028',
  'l6-brasilandia': 'janeiro de 2027', 'l6-itaberaba': 'janeiro de 2027', 'l6-maristela': '2027',
  'l6-puc-cardoso-de-almeida': '2º semestre de 2027', 'l6-faap-pacaembu': '2º semestre de 2027',
  'l6-14-bis-saracura': '2º semestre de 2027', 'l6-bela-vista': '2º semestre de 2027',
}

const LABEL_TIERS = { varginha: 1, 'amador-bueno': 1, 'julio-prestes': 1, paulista: 1, consolacao: 1 }

// --- 4. Operadores e marcos datados ----------------------------------------
const OPERATORS = { 6: 'linhauni', 7: 'tic', 11: 'trivia', 12: 'trivia', 13: 'trivia', 'tic-norte': 'tic', tim: 'tic' }

const SUMMARIES = { 8: 'Júlio Prestes ↔ Itapevi · extensão Itapevi ↔ Amador Bueno' }

const TRIVIA_START = {
  date: '2026-07-21',
  text: 'Trivia Trens assume as linhas 11, 12 e 13 e o Expresso Aeroporto. Três dias depois, após uma série de falhas, a CPTM volta a operar os ramais.',
  sourceUrl: 'https://diariodotransporte.com.br/2026/07/20/trivia-trens-assume-operacoes-das-linhas-11-coral-12-safira-13-jade-e-servico-expresso-aeroporto-a-partir-desta-terca-feira-21/',
}
const TRIVIA_BACK_11_12 = {
  date: '2026-11-26',
  text: 'Trivia Trens reassume a operação integral e a gestão das linhas 11-Coral e 12-Safira.',
  sourceUrl: 'https://sbtnews.sbt.com.br/noticia/brasil/trivia-reassume-linhas-11-e-12-da-cptm-4-meses-apos-incendio',
}

// Descrição fixa de cada linha (sem data) e marcos: só fatos datados e com fonte.
const DESCRIPTIONS = {
  1: 'Liga Tucuruvi, na Zona Norte, ao Jabaquara, na Zona Sul, pelo centro.',
  2: 'Liga Vila Madalena a Vila Prudente pela Avenida Paulista. Extensão até a Penha em obras.',
  3: 'Eixo leste–oeste, de Palmeiras–Barra Funda a Corinthians–Itaquera.',
  4: 'Liga a Luz a Vila Sônia, com trens sem condutor. Extensão até Taboão da Serra em implantação.',
  5: 'Liga Capão Redondo a Chácara Klabin.',
  6: 'Ligará Brasilândia a São Joaquim, com 15 estações. Seis já operam, de João Paulo I a Perdizes.',
  7: 'Liga Palmeiras–Barra Funda a Jundiaí.',
  8: 'Liga Júlio Prestes a Itapevi, com extensão operacional até Amador Bueno.',
  9: 'Liga Osasco a Varginha, ao longo do rio Pinheiros.',
  10: 'Liga Palmeiras–Barra Funda a Rio Grande da Serra, pelo ABC.',
  11: 'Liga Palmeiras–Barra Funda a Estudantes, em Mogi das Cruzes.',
  12: 'Liga o Brás a Calmon Viana, em Poá.',
  13: 'Liga Engenheiro Goulart ao Aeroporto de Guarulhos.',
  15: 'Monotrilho da Zona Leste, de Vila Prudente a Jardim Colonial. Extensões em obras até Ipiranga e Jacu-Pêssego.',
  17: 'Monotrilho da Zona Sul, entre Morumbi, Aeroporto de Congonhas e Washington Luís.',
  19: 'Ligará o Anhangabaú ao Bosque Maia, em Guarulhos. Os contratos de obras ainda não foram assinados.',
  20: 'Prevista entre a Lapa e Santo André. Em projeto; o Metrô fala em iniciar as obras em 2028.',
  22: 'Prevista entre Sumaré e Cotia, com 19 estações. Em projeto básico.',
  16: 'Prevista entre a região de Pinheiros e Cidade Tiradentes. Em estudo, com licenciamento ambiental em análise.',
  24: 'Em estudo preliminar. Traçado e estações ainda não definidos.',
  25: 'Em estudo preliminar. Traçado e estações ainda não definidos.',
  26: 'Em estudo preliminar. Traçado e estações ainda não definidos.',
  21: 'Prevista entre Diadema e a região do Parque do Carmo, com 21 estações. As sete do mapa são indicativas.',
  23: 'Arco previsto do oeste da Grande São Paulo ao Tatuapé, com 27 estações, passando por Pirituba, Itaberaba e Santana. As estações ainda não têm localização publicada; por isso a linha não está desenhada no mapa.',
  'tic-norte': 'Trem expresso previsto entre São Paulo e Campinas, com parada em Jundiaí.',
  tim: 'Trem parador previsto entre Jundiaí e Campinas, parte da concessão do TIC Eixo Norte.',
  'tic-oeste': 'Trem intercidades previsto entre São Paulo e Sorocaba.',
}

const FUTURE_LINES_DETAILS = {
  date: '2026-09-02',
  sourceUrl: 'https://www.metrocptm.com.br/metro-de-sp-traz-mais-detalhes-sobre-as-novas-linhas-21-vinho-22-marrom-e-23-limao/',
}

const UPDATES = {
  1: [], 3: [], 4: [], 5: [], 24: [], 25: [], 26: [], tim: [], 'tic-oeste': [],
  2: [
    {
      date: '2026-08-21',
      text: 'Expansão até a Penha em duas etapas: Orfanato, Santa Clara, Anália Franco e Vila Formosa previstas para 2027; Santa Isabel, Guilherme Giorgi, Aricanduva e Penha, para 2028.',
      sourceUrl: 'https://diariodotransporte.com.br/2026/08/21/prefeitura-de-sao-paulo-libera-dois-alvaras-relacionados-as-intervencoes-da-linha-2-verde-do-metro/',
    },
  ],
  6: [
    {
      date: '2026-11-10',
      text: 'Governo admite novo adiamento: Brasilândia e Itaberaba–Hospital Vila Penteado devem abrir em janeiro de 2027.',
      sourceUrl: 'https://www.bnewssaopaulo.com.br/noticias/politica/tarcisio-de-freitas-admite-novo-adiamento-das-estacoes-brasilandia-e-itaberaba-da-linha-6-laranja.html',
    },
    {
      date: '2026-11-02',
      text: 'Brasilândia e Itaberaba–Hospital Vila Penteado, antes previstas para outubro, são adiadas. Maristela e o trecho Perdizes ↔ São Joaquim seguem previstos para 2027.',
      sourceUrl: 'https://diariodotransporte.com.br/2026/11/02/estacoes-brasilandia-e-itaberaba-hospital-vila-penteado-da-linha-6-laranja-tem-entregas-adiadas-para-fim-de-2026/',
    },
    {
      date: '2026-07-02',
      text: 'Inaugurado o 1º trecho (João Paulo I ↔ Perdizes, 6 estações), com conexão à 7-Rubi na Água Branca. Operação assistida: dias úteis, 10h–15h, gratuita nesta fase.',
      sourceUrl: 'https://www.agenciasp.sp.gov.br/governo-de-sp-entrega-primeiro-trecho-da-linha-6-laranja-de-metro-com-seis-estacoes-concluidas/',
    },
  ],
  7: [
    {
      date: '2025-11-26',
      text: 'TIC Trens assume a operação e a manutenção da linha, que deixa a CPTM.',
      sourceUrl: 'https://exame.com/brasil/linha-7-rubi-deixa-cptm-e-passa-a-ser-operada-pela-tic-trens-nesta-quarta',
    },
    {
      date: '2025-08-28',
      text: 'Fim do Serviço 710: a linha passa a terminar em Palmeiras–Barra Funda, e não mais na Luz.',
      sourceUrl: 'https://www.dgabc.com.br/Noticia/4253790/linha-10-turquesa-da-cptm-passa-a-ter-a-barra-funda-como-terminal-nesta-quinta-28',
    },
  ],
  8: [
    {
      date: '2025-05-05',
      text: 'Entregue a estação Ambuitá, na extensão operacional Itapevi ↔ Amador Bueno.',
      sourceUrl: 'https://www.al.sp.gov.br/noticia/?id=493263',
    },
  ],
  9: [
    {
      date: '2025-10-25',
      text: 'Varginha passa a funcionar em horário integral, com viagens diretas desde Osasco.',
      sourceUrl: 'https://diariodotransporte.com.br/2025/10/24/estacao-varginha-da-linha-9-esmeralda-inicia-atendimento-integral-neste-sabado-25/amp/',
    },
  ],
  10: [
    {
      date: '2025-08-28',
      text: 'Fim do Serviço 710: a linha passa a terminar em Palmeiras–Barra Funda, passando por Brás e Luz. É a única linha ainda operada pela CPTM.',
      sourceUrl: 'https://www.dgabc.com.br/Noticia/4253790/linha-10-turquesa-da-cptm-passa-a-ter-a-barra-funda-como-terminal-nesta-quinta-28',
    },
  ],
  11: [
    TRIVIA_BACK_11_12,
    TRIVIA_START,
    {
      date: '2026-01-05',
      text: 'Linha volta a operar em toda a extensão, de Estudantes a Palmeiras–Barra Funda.',
      sourceUrl: 'https://diariodotransporte.com.br/2026/01/04/linha-11-coral-volta-a-operar-em-toda-extensao-a-partir-desta-segunda-feira-05/',
    },
  ],
  12: [TRIVIA_BACK_11_12, TRIVIA_START],
  13: [
    {
      date: '2026-10-26',
      text: 'Trivia Trens retoma a operação integral da linha e do Expresso Aeroporto.',
      sourceUrl: 'https://www.dgabc.com.br/Noticia/4364879/trivia-trens-reassume-operacao-da-linha-13-e-volta-a-operar-a-11-e-a-12',
    },
    TRIVIA_START,
  ],
  15: [
    {
      date: '2026-07-30',
      text: 'Estação Ipiranga segue em obras, com entrega prevista para 2028. A ligação Vila Prudente ↔ Ipiranga ainda não opera.',
      sourceUrl: 'https://www.metrocptm.com.br/obras-da-linha-15-prata-ate-ipiranga-segue-com-a-implantacao-de-pilares/',
    },
  ],
  19: [
    {
      date: '2026-10-16',
      text: 'Governador diz que os contratos de obras devem ser assinados em breve; o Metrô cita 2027 para o início das obras.',
      sourceUrl: 'https://www.metrocptm.com.br/linha-19-celeste-teve-ter-contratos-de-obras-assinados-logo-diz-tarcisio/',
    },
  ],
  20: [
    {
      date: '2026-11-05',
      text: 'Metrô assume a condução das obras e promete início em 2028.',
      sourceUrl: 'https://www.metrocptm.com.br/metro-de-sp-assume-protagonismo-nas-obras-da-linha-20-rosa-e-promete-inicio-em-2028/',
    },
  ],
  22: [{ ...FUTURE_LINES_DETAILS, text: 'Metrô detalha o projeto: cerca de 29 km e 19 estações, entre Cotia e a estação Sumaré.' }],
  16: [
    {
      date: '2026-11-04',
      text: 'Governo muda a localização da estação Ana Rosa da linha e cancela desapropriações.',
      sourceUrl: 'https://www.metrocptm.com.br/governo-muda-localizacao-da-estacao-ana-rosa-da-linha-16-violeta-e-cancela-desapropriacoes/',
    },
  ],
  21: [
    {
      date: '2026-11-24',
      text: 'Depois de uma licitação fracassada, o Metrô relança a disputa pelo anteprojeto.',
      sourceUrl: 'https://www.metrocptm.com.br/apos-licitacao-fracassar-metro-relanca-disputa-pelo-anteprojeto-da-linha-21-vinho/',
    },
    { ...FUTURE_LINES_DETAILS, text: 'Metrô detalha o projeto: 23,3 km e 21 estações, com cinco conexões com outras linhas.' },
  ],
  23: [
    { ...FUTURE_LINES_DETAILS, text: 'Metrô detalha o projeto: 32,5 km e 27 estações, com conexões com 12 linhas.' },
    {
      date: '2026-04-17',
      text: 'Divulgadas 19 das estações previstas, de Tatuapé a Mutinga, com integrações em Santo Eduardo (19), Santana (1) e Itaberaba (6).',
      sourceUrl: 'https://www.metrocptm.com.br/quais-sao-as-estacoes-previstas-na-linha-23-limao-do-metro/',
    },
  ],
  'tic-norte': [
    {
      date: '2026-10-10',
      text: 'Obras de modernização da Linha 7 e de implantação do TIC Eixo Norte em andamento.',
      sourceUrl: 'https://diariodotransporte.com.br/2026/10/10/linha-7-rubi-tera-operacao-diferenciada-neste-domingo-11/',
    },
  ],
}

// --- 5. Posições no diagrama ------------------------------------------------
// Posições fixadas à mão. As demais estações novas no diagrama são distribuídas
// por igual entre as vizinhas já posicionadas (AUTO).
const hop = (from, step, k) => ({ x: round1(from.x + step.x * k), y: round1(from.y + step.y * k) })
const BARRA_FUNDA = { x: 607.2, y: 440 }
const CARAPICUIBA = { x: 437.2, y: 510 }
const L7_INNER = { x: -75, y: -100 } // Barra Funda → Pirituba original (532.2, 340)
const L8_OUTER = { x: -10.5, y: 10.5 }
const L7_NORTH = { x: (477.2 - 540.5) / 5, y: (275 - 351) / 5 } // Piqueri → Perus em 5 saltos

const POSITIONS = {
  // Linha 2: a ponta oeste corre abaixo da Linha 3 e do corredor ferroviário,
  // que na prática ela não cruza.
  'vila-madalena': { x: 577.2, y: 486 },
  sumare: { x: 617.2, y: 486 },
  clinicas: { x: 657.2, y: 486 },
  consolacao: { x: 711.2, y: 486 },
  // Linha 4: Paulista é a estação da linha; liga-se a Consolação a pé.
  paulista: { x: 699.2, y: 471.4 },
  // Linha 7: Água Branca e Lapa entre Barra Funda e o rio; Piqueri em diante ao norte dele.
  'agua-branca': hop(BARRA_FUNDA, L7_INNER, 0.24),
  'lapa-linha-7': hop(BARRA_FUNDA, L7_INNER, 0.5),
  piqueri: { x: 540.5, y: 351 },
  pirituba: hop({ x: 540.5, y: 351 }, L7_NORTH, 1),
  'vila-clarice': hop({ x: 540.5, y: 351 }, L7_NORTH, 2),
  jaragua: hop({ x: 540.5, y: 351 }, L7_NORTH, 3),
  'vila-aurora': hop({ x: 540.5, y: 351 }, L7_NORTH, 4),
  // Linha 6: cruza o corredor ferroviário em Água Branca e segue entre as linhas 3 e 2.
  'l6-santa-marina': { x: 604.9, y: 365.7 },
  'l6-sesc-pompeia': { x: 592, y: 464 },
  'l6-perdizes': { x: 622.8, y: 464 },
  'l6-puc-cardoso-de-almeida': { x: 653.6, y: 464 },
  'l6-faap-pacaembu': { x: 684.4, y: 464 },
  // Linha 8: sai de Júlio Prestes, passa por Presidente Altino e vai até Amador Bueno.
  'julio-prestes': { x: 752.2, y: 404 },
  lapa: { x: 572.2, y: 448.4 },
  'domingos-de-moraes': { x: 550.5, y: 453.6 },
  'imperatriz-leopoldina': { x: 528.9, y: 458.8 },
  'presidente-altino': { x: 507.2, y: 464 },
  'santa-terezinha': hop(CARAPICUIBA, L8_OUTER, 1),
  'antonio-joao': hop(CARAPICUIBA, L8_OUTER, 2),
  barueri: hop(CARAPICUIBA, L8_OUTER, 3),
  'jardim-belval': hop(CARAPICUIBA, L8_OUTER, 4),
  'jardim-silveira': hop(CARAPICUIBA, L8_OUTER, 5),
  jandira: hop(CARAPICUIBA, L8_OUTER, 6),
  'sagrado-coracao': hop(CARAPICUIBA, L8_OUTER, 7),
  'engenheiro-cardoso': hop(CARAPICUIBA, L8_OUTER, 8),
  itapevi: hop(CARAPICUIBA, L8_OUTER, 9),
  'santa-rita': hop(CARAPICUIBA, L8_OUTER, 10),
  ambuita: hop(CARAPICUIBA, L8_OUTER, 11),
  'amador-bueno': hop(CARAPICUIBA, L8_OUTER, 12),
  // Linha 9: dois saltos além de Grajaú, no mesmo passo de Jurubatuba → Grajaú.
  'mendes-vila-natal': { x: 652.2, y: 1230 },
  varginha: { x: 657.2, y: 1245 },
  // Calmon Viana fica na Linha 11, entre Suzano e Poá; a Linha 12 termina nela.
  'calmon-viana': { x: 1489.7, y: 512.5 },
  // Linha 6, trecho em obras: Bela Vista fica na reta Brigadeiro–Anhangabaú,
  // onde a futura Linha 19 a cruza.
  'l6-14-bis-saracura': { x: 745.7, y: 474 },
  'l6-bela-vista': { x: 776.2, y: 491.9 },
  // Linhas futuras: só as estações que não ficam entre duas âncoras.
  'l20-vila-romana': { x: 563, y: 420 },
  'l20-cerro-cora': { x: 560, y: 466 },
  'l20-girassol': { x: 566, y: 488 },
  'teodoro-sampaio': { x: 591.6, y: 518 },
  'l21-diadema': { x: 891, y: 977.7 },
  'l21-aricanduva-parque-do-carmo': { x: 1283.4, y: 666.3 },
}

const AUTO = new Set([
  'varzea-paulista', 'botujuru', 'baltazar-fidelis', 'caieiras',
  'comandante-sampaio', 'quitauna', 'general-miguel-costa',
  'ceasa', 'villa-lobos-jaguare', 'autodromo', 'primavera-interlagos',
  'guapituba', 'capuava', 'prefeito-saladino', 'utinga',
  'braz-cubas', 'jundiapeba', 'antonio-gianetti-neto', 'jose-bonifacio', 'dom-bosco',
  'usp-leste', 'comendador-ermelino', 'jardim-helena-vila-mara', 'jardim-romano', 'engenheiro-manoel-feio', 'aracare',
  // Linhas futuras: as estações próprias são redistribuídas entre as âncoras
  // (estações da rede atual ou já posicionadas por outra linha futura), para
  // que cada integração prevista seja um único ponto no diagrama.
  'l19-jesuino-maciel', 'l19-alvorada', 'helio-pellegrino', 'l19-itaim-bibi', 'parque-ibirapuera', 'jardim-paulista',
  'l20-tabapua', 'l20-jesuino-cardoso', 'l20-rubem-berta', 'l20-indianopolis',
  'l20-abraao-de-morais', 'l20-cursino', 'l20-jardim-climax', 'l20-liviero', 'taboao-pauliceia',
  'l20-rudge-ramos', 'l20-afonsina', 'l20-principe-de-gales', 'l20-portugal',
  'l16-nove-de-julho', 'l16-dante-pazzanese',
  'l16-parque-aclimacao', 'l16-parque-independencia', 'l16-sao-carlos', 'l16-paes-de-barros', 'l16-vila-bertioga', 'l16-alvaro-ramos', 'l16-regente-feijo',
  'l16-abel-ferreira', 'l16-renata', 'cipriano-rodrigues', 'l16-vila-antonieta', 'l16-rio-das-pedras', 'l16-jardim-brasilia',
  'l16-santa-marcelina', 'l16-colonia', 'l16-fazenda-do-carmo',
  'l21-estrada-das-lagrimas',
])

// -----------------------------------------------------------------------------

const PHASE_RANK = { operando: 0, construcao: 1, estudo: 2, especulacao: 3 }
const phaseOn = (station, lineId) => station.linePhases?.[lineId] ?? station.phase ?? 'operando'

function orderKeys(line) {
  return ['stationOrder', 'geoOrder'].filter((key) => Array.isArray(line[key]))
}

function replaceId(network, from, to) {
  const swap = (ids) => ids.map((id) => (id === from ? to : id)).filter((id, i, all) => id !== all[i - 1])
  for (const line of network.lines) {
    for (const key of orderKeys(line)) line[key] = swap(line[key])
    for (const route of line.routes ?? []) route.stationIds = swap(route.stationIds)
  }
}

function mergeStations(network, byId, keepId, dropId, { name, geo }) {
  const keep = byId.get(keepId)
  const drop = byId.get(dropId)
  if (!drop) return
  if (!keep) throw new Error('Estação ausente na revisão: ' + keepId)
  // Preserva a fase de cada linha antes de juntar os registros.
  const phases = new Map()
  for (const station of [keep, drop]) for (const lineId of station.lineIds) phases.set(lineId, phaseOn(station, lineId))
  const basePhase = [...phases.values()].reduce((a, b) => (PHASE_RANK[b] < PHASE_RANK[a] ? b : a))
  if (basePhase === 'operando') delete keep.phase
  else keep.phase = basePhase
  for (const [lineId, phase] of phases) {
    if (phase !== basePhase) keep.linePhases = { ...keep.linePhases, [lineId]: phase }
  }
  if (geo === 'drop') keep.geo = drop.geo
  if (name) keep.name = name
  keep.schematic ??= drop.schematic
  keep.labelTier = Math.min(keep.labelTier, drop.labelTier)
  if (drop.eta && !keep.eta && keep.phase) keep.eta = drop.eta
  replaceId(network, dropId, keepId)
  network.stations = network.stations.filter((station) => station.id !== dropId)
  byId.delete(dropId)
}

function placeAuto(network, byId) {
  const done = new Set()
  for (const line of network.lines) {
    const order = line.stationOrder
    for (let i = 0; i < order.length; i++) {
      if (!AUTO.has(order[i]) || done.has(order[i])) continue
      let end = i
      while (end + 1 < order.length && AUTO.has(order[end + 1]) && !done.has(order[end + 1])) end++
      const a = byId.get(order[i - 1])?.schematic
      const b = byId.get(order[end + 1])?.schematic
      if (!a || !b) throw new Error(`Linha ${line.id}: sem âncoras para posicionar ${order[i]}`)
      const hops = end - i + 2
      for (let k = i; k <= end; k++) {
        const t = (k - i + 1) / hops
        byId.get(order[k]).schematic = { x: round1(a.x + (b.x - a.x) * t), y: round1(a.y + (b.y - a.y) * t) }
        done.add(order[k])
      }
      i = end
    }
  }
}

export function applyReviewedNetwork(network) {
  const byId = new Map(network.stations.map((station) => [station.id, station]))
  const need = (id) => {
    const station = byId.get(id)
    if (!station) throw new Error('Estação ausente na revisão: ' + id)
    return station
  }
  const line = (id) => {
    const found = network.lines.find((candidate) => candidate.id === String(id))
    if (!found) throw new Error('Linha ausente na revisão: ' + id)
    return found
  }

  // 1. Um registro por estação.
  for (const [keepId, dropId, options] of MERGES) mergeStations(network, byId, keepId, dropId, options)
  for (const [from, to] of RENAMED_IDS) {
    const station = byId.get(from)
    if (!station) continue
    station.id = to
    byId.delete(from)
    byId.set(to, station)
    replaceId(network, from, to)
  }
  for (const added of NEW_STATIONS) {
    if (byId.has(added.id)) continue
    const station = { id: added.id, name: added.name, lineIds: [], interchange: false, geo: added.geo, labelTier: added.labelTier }
    network.stations.push(station)
    byId.set(station.id, station)
  }
  for (const [id, name] of Object.entries(NAMES)) need(id).name = name

  // 2. Uma ordem por linha: a completa.
  for (const current of network.lines) {
    if (current.routes) current.stationOrder = [...new Set(current.routes.flatMap((route) => route.stationIds))]
    else if (current.geoOrder) current.stationOrder = current.geoOrder
    delete current.geoOrder
  }
  for (const lineId of UNDRAWN) {
    line(lineId).stationOrder = []
    line(lineId).drawn = false
  }
  for (const [lineId, { after, ids }] of Object.entries(APPEND)) {
    const order = line(lineId).stationOrder.filter((id) => !ids.includes(id))
    const at = order.indexOf(after)
    if (at < 0) throw new Error(`Linha ${lineId}: ${after} ausente`)
    order.splice(at + 1, 0, ...ids)
    line(lineId).stationOrder = order
  }
  for (const [lineId, pairs] of Object.entries(REPLACE_IN_LINE)) {
    for (const [from, to] of pairs) line(lineId).stationOrder = line(lineId).stationOrder.map((id) => (id === from ? to : id))
  }

  // lineIds e baldeações derivam das ordens; a ordem já gravada é mantida.
  const transferIds = new Set(TRANSFERS.flatMap((transfer) => transfer.stationIds))
  const served = new Map()
  for (const current of network.lines) {
    for (const id of current.stationOrder) {
      need(id)
      if (!served.has(id)) served.set(id, new Set())
      served.get(id).add(current.id)
    }
  }
  network.stations = network.stations.filter((station) => served.has(station.id))
  for (const station of network.stations) {
    const lineIds = served.get(station.id)
    const kept = station.lineIds.filter((id) => lineIds.has(id))
    const added = [...lineIds].filter((id) => !kept.includes(id)).sort((a, b) => a.localeCompare(b))
    if (kept.length !== station.lineIds.length || added.length) station.lineIds = [...kept, ...added]
    for (const lineId of Object.keys(station.linePhases ?? {})) {
      if (!lineIds.has(lineId)) delete station.linePhases[lineId]
    }
    if (station.linePhases && !Object.keys(station.linePhases).length) delete station.linePhases
    station.interchange = station.lineIds.length > 1 || transferIds.has(station.id)
  }
  network.transfers = TRANSFERS.map((transfer) => ({ ...transfer, stationIds: [...transfer.stationIds] }))
  for (const id of transferIds) need(id)

  // 3. Fase por linha.
  for (const [stationId, lineId, phase] of LINE_PHASES) {
    const station = need(stationId)
    if (!station.lineIds.includes(lineId)) throw new Error(`${stationId} não está na Linha ${lineId}`)
    station.linePhases = { ...station.linePhases, [lineId]: phase }
  }
  for (const [id, eta] of Object.entries(ETAS)) need(id).eta = eta
  for (const [id, tier] of Object.entries(LABEL_TIERS)) need(id).labelTier = tier

  // 4. Operadores e marcos.
  for (const [lineId, operator] of Object.entries(OPERATORS)) line(lineId).operator = operator
  for (const [lineId, summary] of Object.entries(SUMMARIES)) line(lineId).serviceSummary = summary
  for (const [lineId, description] of Object.entries(DESCRIPTIONS)) line(lineId).description = description
  for (const [lineId, updates] of Object.entries(UPDATES)) line(lineId).updates = updates.map((update) => ({ ...update }))

  // 5. Diagrama: toda estação tem posição.
  for (const [id, point] of Object.entries(POSITIONS)) need(id).schematic = { ...point }
  placeAuto(network, byId)
  const intercity = new Set(network.lines.filter((current) => current.intercity).map((current) => current.id))
  let maxX = 0
  let maxY = 0
  for (const station of network.stations) {
    if (!station.schematic) throw new Error('Estação sem posição no diagrama: ' + station.id)
    if (station.lineIds.every((id) => intercity.has(id))) continue
    maxX = Math.max(maxX, station.schematic.x)
    maxY = Math.max(maxY, station.schematic.y)
  }
  network.viewBox = { width: Math.ceil(maxX + PAD), height: Math.ceil(maxY + PAD) }

  network.version = DATA_VERSION
  network.updatedAt = DATA_UPDATED_AT
  return network
}
