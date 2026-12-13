# Rede Metroferroviária de São Paulo

PWA para visualizar a rede de metrô e trens de São Paulo como um diagrama
esquemático ilustrativo, mostrando os cruzamentos entre as linhas.

## Funcionalidades

- **Diagrama esquemático** (SVG) com o código de cores oficial de cada linha.
- **Pan + zoom**: por padrão aparecem os nomes das baldeações e dos terminais;
  o menu Exibição mostra todos.
- **Clique numa estação** → abre o ponto no **Google Maps** ou **Apple Maps**.
- **Clique numa linha** → status (operação / construção / expansão / planejamento),
  descrição, marcos com fonte e as **últimas notícias** daquela linha, do site
  [Metrô CPTM](https://www.metrocptm.com.br/).
- **Obras** → Rodoanel e grandes obras de transporte do país, com situação,
  previsão e os últimos fatos com fonte. Atualizada sob demanda; formato e regras em
  [docs/obras.md](./docs/obras.md).
- **PWA**: instalável e funciona offline.

## Escopo

Rede integrada completa: Metrô (1, 2, 3, 4, 5, 15), CPTM (7–13), monotrilhos e
linhas futuras (16, 19 a 23), além dos trens intercidades.

## Stack

React + TypeScript + Vite + Tailwind, diagrama em SVG, pan/zoom com
`react-zoom-pan-pinch`, estado com `zustand`, PWA via `vite-plugin-pwa`.

## Desenvolvimento

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # build de produção (dist/)
npm run preview    # serve o build
```

As notícias de cada linha são buscadas pelo navegador na API pública do Metrô
CPTM quando o painel abre; sem resposta, ficam só os links. Detalhes em
[docs/revisao-cadastro-unico.md](./docs/revisao-cadastro-unico.md#feed-de-notícias).

## Melhorias visuais e verificação

O plano e o andamento estão em [PLANO-VISUAL.md](./PLANO-VISUAL.md).

```bash
npx playwright install chromium webkit  # primeira execução dos testes
npm run test:ui                         # desktop, celular estreito e iPhone
```

Os mesmos testes rodam no GitHub Actions a cada push (`.github/workflows/test.yml`).

Os testes iniciam o servidor de desenvolvimento automaticamente. As capturas
ficam em `test-results/`.

## Dados

O modelo da rede vive em `src/data/network.json` (estático, sem backend). É um
cadastro único: cada estação é um registro, com posição no diagrama
(`schematic`) e coordenada real (`geo`), e cada linha tem uma única ordem de
estações. Os modos Diagrama e Geográfico desenham os mesmos registros.

Esse arquivo é gerado. Para mudar os dados, edite as revisões em
`scripts/lib/` e reaplique:

```bash
npm run data:review   # scripts/data/network.generated.json + revisões -> src/data/network.json
npm run test:data     # invariantes do cadastro
```

Cada revisão tem um documento com diagnóstico, fontes datadas e limites:
[Linha 17](./docs/revisao-linha-17.md) e
[cadastro único](./docs/revisao-cadastro-unico.md).
