// Invariantes do cadastro único (docs/revisao-cadastro-unico.md).
// Rodam sobre src/data/network.json: `npm run test:data`.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { applyReviews } from '../scripts/lib/reviews.mjs'

const read = (path) => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'))
const network = read('../src/data/network.json')
const stations = new Map(network.stations.map((station) => [station.id, station]))
const line = (id) => network.lines.find((candidate) => candidate.id === id)
const phaseOn = (station, lineId) => station.linePhases?.[lineId] ?? station.phase ?? 'operando'
const operatingLines = network.lines.filter((l) => ['operacao', 'expansao'].includes(l.status))
const operatingIds = (l) => l.stationOrder.filter((id) => phaseOn(stations.get(id), l.id) === 'operando')

function meters(a, b) {
  const rad = Math.PI / 180
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 +
    Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2
  return 2 * 6371000 * Math.asin(Math.sqrt(h))
}
const normalized = (name) => name.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()

test('cada linha tem uma única ordem de estações, usada pelos dois modos do mapa', () => {
  for (const l of network.lines) {
    assert.equal(l.geoOrder, undefined, `Linha ${l.id} ainda tem geoOrder`)
    assert.equal(new Set(l.stationOrder).size, l.stationOrder.length, `Linha ${l.id} repete estação`)
    for (const id of l.stationOrder) assert.ok(stations.has(id), `Linha ${l.id}: estação desconhecida ${id}`)
  }
})

test('toda estação está em alguma linha, com lineIds iguais às ordens e posição nos dois modos', () => {
  const served = new Map()
  for (const l of network.lines) for (const id of l.stationOrder) served.set(id, [...(served.get(id) ?? []), l.id])
  for (const station of network.stations) {
    assert.deepEqual([...station.lineIds].sort(), [...(served.get(station.id) ?? [])].sort(), station.id)
    assert.ok(Number.isFinite(station.schematic?.x) && Number.isFinite(station.schematic?.y), `${station.id} sem posição no diagrama`)
    assert.ok(Number.isFinite(station.geo?.lat) && Number.isFinite(station.geo?.lng), `${station.id} sem coordenada`)
    for (const lineId of Object.keys(station.linePhases ?? {})) assert.ok(station.lineIds.includes(lineId), `${station.id}: fase para linha que não a serve`)
  }
})

test('terminais das linhas em operação conferem com a operação atual', () => {
  // Fontes e datas em docs/revisao-cadastro-unico.md.
  const terminals = {
    1: ['tucuruvi', 'jabaquara'],
    2: ['vila-madalena', 'vila-prudente'],
    3: ['corinthians-itaquera', 'palmeiras-barra-funda'],
    4: ['luz', 'vila-sonia'],
    5: ['capao-redondo', 'chacara-klabin'],
    6: ['l6-joao-paulo-i', 'l6-perdizes'],
    7: ['jundiai', 'palmeiras-barra-funda'],
    8: ['julio-prestes', 'amador-bueno'],
    9: ['osasco', 'varginha'],
    10: ['rio-grande-da-serra', 'palmeiras-barra-funda'],
    11: ['estudantes', 'palmeiras-barra-funda'],
    12: ['bras', 'calmon-viana'],
    13: ['engenheiro-goulart', 'aeroporto-guarulhos'],
    15: ['vila-prudente', 'jardim-colonial'],
  }
  for (const [id, expected] of Object.entries(terminals)) {
    const ids = operatingIds(line(id))
    assert.deepEqual([ids[0], ids.at(-1)], expected, `Linha ${id}`)
  }
})

test('número de estações em operação por linha', () => {
  const expected = { 1: 23, 2: 14, 3: 18, 4: 11, 5: 17, 6: 6, 7: 17, 8: 23, 9: 21, 10: 15, 11: 17, 12: 13, 13: 3, 15: 11, 17: 8 }
  for (const [id, count] of Object.entries(expected)) assert.equal(operatingIds(line(id)).length, count, `Linha ${id}`)
  assert.deepEqual(operatingLines.map((l) => l.id).sort(), Object.keys(expected).sort())
})

test('em cada linha, o trecho em operação é contínuo', () => {
  // Uma estação que opera noutra linha não pode aparecer em operação nesta
  // enquanto as vizinhas dela nesta linha são obra: é a fase por linha
  // (linePhases) que diz isso.
  for (const l of operatingLines) {
    if (l.routes) continue
    const flags = l.stationOrder.map((id) => phaseOn(stations.get(id), l.id) === 'operando')
    const first = flags.indexOf(true)
    const last = flags.lastIndexOf(true)
    assert.ok(flags.slice(first, last + 1).every(Boolean), `Linha ${l.id}: trecho em operação interrompido`)
  }
})

test('ligações ainda em obra em estações que já operam noutra linha', () => {
  for (const [stationId, lineId] of [['penha', '2'], ['higienopolis-mackenzie', '6'], ['sao-joaquim', '6'], ['ipiranga', '15']]) {
    const station = stations.get(stationId)
    assert.equal(station.phase, undefined, stationId)
    assert.equal(phaseOn(station, lineId), 'construcao', `${stationId} na Linha ${lineId}`)
  }
})

test('não há estação cadastrada duas vezes', () => {
  // Mesmo nome só com justificativa, par a par.
  const homonyms = new Set([
    'lapa|lapa-linha-7', // duas estações Lapa (linhas 7 e 8), sem integração entre si
  ])
  const isFuture = (station) => station.phase === 'estudo' || station.phase === 'especulacao'
  const all = network.stations
  const seen = new Set()
  for (let i = 0; i < all.length; i++) {
    for (let j = i + 1; j < all.length; j++) {
      const [a, b] = [all[i], all[j]]
      const pair = [a.id, b.id].sort().join('|')
      if (normalized(a.name) === normalized(b.name)) {
        assert.ok(homonyms.has(pair), `mesmo nome em dois registros: ${pair}`)
        seen.add(pair)
      }
      // Estações que existem hoje (operação ou obra) não ficam a menos de 150 m uma da outra.
      if (!isFuture(a) && !isFuture(b)) assert.ok(meters(a.geo, b.geo) > 150, `a menos de 150 m: ${pair}`)
    }
  }
  assert.deepEqual([...homonyms].filter((pair) => !seen.has(pair)), [], 'par homônimo listado que não existe mais')
  for (const station of all) {
    assert.doesNotMatch(station.name, / - | • /, `${station.id}: separador fora do padrão`)
    // Cópias de uma estação para outra linha levavam o sufixo "(L23)", "(Linha 7)".
    assert.doesNotMatch(station.name, /\((L|Linha) ?\d+\)$/, `${station.id}: sufixo de linha no nome`)
  }
})

test('integrações previstas ficam na estação existente, com a fase de cada linha', () => {
  const cases = [
    ['sao-lucas', '21', 'especulacao'], ['sao-caetano', '21', 'especulacao'], ['l2-analia-franco', '16', 'estudo'],
    ['l6-bela-vista', '19', 'especulacao'], ['l6-santa-marina', '20', 'estudo'], ['jardim-paulista', '19', 'especulacao'],
  ]
  for (const [stationId, lineId, phase] of cases) {
    const station = stations.get(stationId)
    assert.ok(station.lineIds.includes(lineId), `${stationId} na Linha ${lineId}`)
    assert.equal(phaseOn(station, lineId), phase, `${stationId} na Linha ${lineId}`)
  }
  assert.deepEqual(stations.get('teodoro-sampaio').lineIds.slice().sort(), ['16', '20', '22'])
  // Linha 23: traçado divulgado não é o que estava desenhado; fica fora do mapa até haver estações localizadas.
  assert.equal(line('23').drawn, false)
  assert.deepEqual(line('23').stationOrder, [])
})

test('cada linha tem descrição, e os marcos são datados e têm fonte', () => {
  for (const l of network.lines) {
    assert.ok(l.description?.length > 20, `Linha ${l.id} sem descrição`)
    for (const update of l.updates) {
      assert.match(update.date, /^\d{4}-\d{2}-\d{2}$/, `Linha ${l.id}`)
      assert.match(update.sourceUrl ?? '', /^https:\/\//, `Linha ${l.id}: marco sem fonte`)
    }
  }
})

test('transferências a pé ligam estações distintas e próximas', () => {
  assert.ok(network.transfers.length > 0)
  for (const transfer of network.transfers) {
    const [a, b] = transfer.stationIds.map((id) => stations.get(id))
    assert.ok(a && b && a !== b)
    assert.ok(a.interchange && b.interchange)
    assert.ok(meters(a.geo, b.geo) < 600)
    assert.equal(a.lineIds.filter((id) => b.lineIds.includes(id)).length, 0)
  }
})

test('diagrama: estações vizinhas não se sobrepõem e cabem no quadro', () => {
  const intercity = new Set(network.lines.filter((l) => l.intercity).map((l) => l.id))
  // Linhas futuras mantêm a posição projetada pelo gerador e ficam fora desta checagem.
  for (const l of operatingLines) {
    const pairs = l.routes ? l.routes.flatMap((route) => route.stationIds.slice(1).map((id, i) => [route.stationIds[i], id]))
      : l.stationOrder.slice(1).map((id, i) => [l.stationOrder[i], id])
    for (const [from, to] of pairs) {
      const [a, b] = [stations.get(from).schematic, stations.get(to).schematic]
      assert.ok(Math.hypot(a.x - b.x, a.y - b.y) >= 12, `Linha ${l.id}: ${from} e ${to} coladas no diagrama`)
    }
  }
  for (const station of network.stations) {
    if (station.lineIds.every((id) => intercity.has(id))) continue
    assert.ok(station.schematic.x >= 60 && station.schematic.x <= network.viewBox.width - 60, station.id)
    assert.ok(station.schematic.y >= 60 && station.schematic.y <= network.viewBox.height - 60, station.id)
  }
})

test('a rede publicada é a saída do gerador com as revisões aplicadas, e reaplicá-las não muda nada', () => {
  assert.deepEqual(applyReviews(read('../scripts/data/network.generated.json')), network)
  assert.deepEqual(applyReviews(structuredClone(network)), network)
})

test('operadores e data dos dados', () => {
  const operators = Object.fromEntries(network.lines.map((l) => [l.id, l.operator]))
  assert.equal(operators['6'], 'linhauni')
  assert.equal(operators['7'], 'tic')
  assert.equal(operators['10'], 'cptm')
  for (const id of ['11', '12', '13']) assert.equal(operators[id], 'trivia')
  assert.match(network.updatedAt, /^\d{4}-\d{2}-\d{2}$/)
  for (const l of network.lines) {
    for (const update of l.updates) assert.ok(update.date <= network.updatedAt, `Linha ${l.id}: marco posterior à data dos dados`)
  }
})
