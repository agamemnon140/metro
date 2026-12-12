// scripts/data/network.generated.json (saída do gerador) -> src/data/network.json
//
// Reaplica as revisões documentadas sem depender do OSM: o arquivo de entrada
// fica no repositório. Uso: npm run data:review
import { readFileSync, writeFileSync } from 'node:fs'
import { applyReviews } from './lib/reviews.mjs'

const generated = JSON.parse(readFileSync(new URL('./data/network.generated.json', import.meta.url), 'utf8'))
const network = applyReviews(generated)
writeFileSync(new URL('../src/data/network.json', import.meta.url), JSON.stringify(network, null, 2) + '\n')

const operating = network.stations.filter((station) => (station.phase ?? 'operando') === 'operando').length
console.log(`Rede ${network.version} (${network.updatedAt}): ${network.stations.length} estações, ${operating} em operação, ${network.lines.length} linhas`)
