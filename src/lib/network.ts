import rawData from '@/data/network.json'
import type { Line, NetworkData, Station } from '@/types/network'

export const network = rawData as NetworkData

const stationById = new Map<string, Station>(
  network.stations.map((s) => [s.id, s]),
)
const lineById = new Map<string, Line>(network.lines.map((l) => [l.id, l]))

const transferPartnerIds = new Map<string, string[]>()
for (const { stationIds: [a, b] } of network.transfers ?? []) {
  transferPartnerIds.set(a, [...(transferPartnerIds.get(a) ?? []), b])
  transferPartnerIds.set(b, [...(transferPartnerIds.get(b) ?? []), a])
}

export function getStation(id: string): Station | undefined {
  return stationById.get(id)
}

export function getLine(id: string): Line | undefined {
  return lineById.get(id)
}

export interface Layers {
  construction: boolean
  study: boolean
  speculation: boolean
  intercity: boolean
}

export type Phase = NonNullable<Station['phase']>

/** Uma fase é visível segundo as camadas ligadas. */
export function isPhaseShown(phase: Phase, layers: Layers): boolean {
  switch (phase) {
    case 'construcao':
      return layers.construction
    case 'estudo':
      return layers.study
    case 'especulacao':
      return layers.speculation
    default:
      return true
  }
}

/** Uma estação é visível segundo seu bloco e as camadas ligadas. */
export function isPhaseVisible(s: Station, layers: Layers): boolean {
  return isPhaseShown(s.phase ?? 'operando', layers)
}

/** Linhas desenhadas. Intercidades só com a camada `intercity`. */
export function drawnLines(layers: Layers): Line[] {
  return network.lines.filter((l) => l.drawn && (l.intercity ? layers.intercity : true))
}

/** Fase da estação nesta linha: uma estação pode operar numa linha e ser obra noutra. */
export function phaseForLine(station: Station, line: Line): Phase {
  return station.linePhases?.[line.id] ?? station.phase ?? 'operando'
}

export function isOperatingConnection(station: Station, line: Line): boolean {
  return ['operacao', 'expansao'].includes(line.status) && phaseForLine(station, line) === 'operando'
}

export function isStationVisibleOnLine(station: Station, line: Line, layers: Layers): boolean {
  return station.lineIds.includes(line.id) && isPhaseShown(phaseForLine(station, line), layers)
}

/** Estações visíveis conforme as camadas (as mesmas nos dois modos do mapa). */
export function drawnStations(layers: Layers): Station[] {
  const drawnIds = new Set(drawnLines(layers).flatMap((l) => l.stationOrder))
  return network.stations.filter(
    (s) => drawnIds.has(s.id) && isPhaseVisible(s, layers),
  )
}

/** Linhas que servem uma estação, na ordem do dataset. */
export function linesForStation(station: Station): Line[] {
  return station.lineIds
    .map((id) => lineById.get(id))
    .filter((l): l is Line => Boolean(l))
}

/** A linha inteira depende de uma camada? (mesma regra do traçado em lineSegments) */
export function isLineShown(line: Line, layers: Layers): boolean {
  if (!line.drawn) return false
  if (line.intercity) return layers.intercity
  if (line.status === 'construcao') return layers.construction
  if (['contratacao', 'elaboracao', 'estudo'].includes(line.status)) return layers.study || layers.speculation
  return true
}

/** Linhas da estação visíveis com as camadas atuais. */
export function visibleLines(station: Station, layers: Layers): Line[] {
  return linesForStation(station).filter(
    (line) => isLineShown(line, layers) && isStationVisibleOnLine(station, line, layers),
  )
}

/** Estações ligadas a esta por transferência a pé (ex.: Paulista ↔ Consolação). */
export function transferPartners(station: Station): Station[] {
  return (transferPartnerIds.get(station.id) ?? [])
    .map((id) => stationById.get(id))
    .filter((s): s is Station => Boolean(s))
}

/**
 * Baldeação com as camadas atuais: duas ou mais linhas visíveis na estação, ou
 * uma transferência a pé. Uma ligação só prevista não conta enquanto a camada
 * dela estiver desligada.
 */
export function isVisibleInterchange(station: Station, layers: Layers): boolean {
  return visibleLines(station, layers).length > 1 || transferPartners(station).length > 0
}

/**
 * Terminais com as camadas atuais: primeira e última estação visível de cada
 * linha (ou de cada trecho, nas linhas com ramais).
 */
export function visibleTerminalIds(layers: Layers): Set<string> {
  const ids = new Set<string>()
  for (const line of network.lines) {
    if (!isLineShown(line, layers)) continue
    const runs = line.routes
      ? line.routes.filter((route) => isPhaseShown(route.phase, layers)).map((route) => route.stationIds)
      : [line.stationOrder.filter((id) => {
          const station = stationById.get(id)
          return station ? isStationVisibleOnLine(station, line, layers) : false
        })]
    for (const run of runs) {
      if (run.length < 2) continue
      ids.add(run[0])
      ids.add(run[run.length - 1])
    }
  }
  return ids
}

/** Estações de uma linha, na ordem do traçado. */
export function stationsForLine(line: Line): Station[] {
  return line.stationOrder
    .map((id) => stationById.get(id))
    .filter((s): s is Station => Boolean(s))
}
