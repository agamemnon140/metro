# Aba "Obras"

Lista curta de obras de transporte fora da rede de trilhos de São Paulo: o
Rodoanel e grandes obras do país. Cada obra mostra situação, previsão de
entrega, um resumo e os últimos fatos, sempre com data e link da fonte.

- Dados: `src/data/works.json`.
- Tela: `src/components/panels/WorksPanel.tsx` (botão "Obras", ao lado de
  "Linhas").
- Validação: `tests/works.test.mjs` (`npm run test:data`).

## Formato

```json
{
  "updatedAt": "2026-12-13",   // última mudança de conteúdo
  "checkedAt": "2026-12-13",   // última conferência das fontes
  "items": [{
    "id": "rodoanel-norte",
    "name": "Rodoanel Norte",
    "place": "Grande São Paulo (SP)",
    "kind": "rodovia",          // rodovia | ferrovia | ponte | tunel
    "status": "obra",           // projeto | contratada | obra | parada | concluida
    "forecast": "abril de 2027", // ou null
    "summary": "O que é e em que pé está, em uma ou duas frases.",
    "news": [{
      "date": "2026-12-11",     // ou "2026-07", se só der para datar o mês
      "text": "O que mudou, com palavras próprias.",
      "sourceName": "Nome do veículo",
      "sourceUrl": "https://…"
    }]
  }]
}
```

## Regras de atualização

Não há atualização automática: a lista é revista à mão, quando o dono do app
pedir, seguindo estas regras:

1. Para cada obra, procurar o que mudou desde o fato mais recente registrado:
   entrega, novo prazo, contrato, paralisação, decisão judicial, marco de obra.
2. Só registrar o que estiver em uma fonte aberta na própria execução. O link
   é copiado do resultado da busca, nunca escrito de memória.
3. Preferir fonte primária (governo, concessionária, tribunal, agência) ou
   veículo jornalístico. O fórum SkyscraperCity não é fonte: ele não permite
   leitura automática.
4. Escrever com palavras próprias, sem aspas nem trechos copiados; cada fato
   tem no máximo 280 caracteres e o resumo, 320.
5. Fato novo entra no início de `news`; ficam no máximo 4 por obra, os mais
   antigos saem. Se o fato muda a situação ou a previsão, atualizar `status`,
   `forecast` e `summary` junto.
6. Sem novidade, a obra fica como está. Não inventar movimento.
7. `checkedAt` recebe a data da conferência; `updatedAt` só muda quando o
   conteúdo muda.
8. Rodar `npm run test:data`. Se falhar, corrigir; não publicar com teste
   falhando. Só `src/data/works.json` é alterado.

Incluir ou retirar uma obra da lista é decisão do dono do app.

## Obras da primeira edição (13/12/2026)

Rodoanel Norte, Túnel Santos–Guarujá, Nova Serra das Araras, Ferrovia
Transnordestina, Ferrogrão, Ponte Salvador–Itaparica e duplicação da BR-381.
A FIOL ficou de fora: não havia fonte recente e datada sobre a retomada do
trecho 1.
