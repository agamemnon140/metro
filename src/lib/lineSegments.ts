import type { Line, Station } from '@/types/network'
import type { Layers, Phase } from './network'
import { isLineShown, isPhaseShown, phaseForLine } from './network'

export type TrackStyle = 'operating' | 'construction' | 'project'

export const TRACK_STYLES: Record<TrackStyle, { label: string; dash?: string }> = {
  operating: { label: 'Em operação' },
  construction: { label: 'Em obras', dash: '12 10' },
  project: { label: 'Projeto / proposta', dash: '1 10' },
}

const rank: Record<TrackStyle, number> = { operating: 0, construction: 1, project: 2 }

function styleForPhase(phase: Phase): TrackStyle {
  if (phase === 'construcao') return 'construction'
  if (phase === 'estudo' || phase === 'especulacao') return 'project'
  return 'operating'
}

/**
 * Split at phase changes, keeping the boundary station in both adjoining runs.
 * The phase is the station's phase ON THIS LINE: a station already operating on
 * another line can still be under construction here (e.g. Ipiranga on Line 15).
 */
export function lineSegments(line: Line, stations: Station[], layers: Layers): { style: TrackStyle; stations: Station[] }[] {
  if (line.routes) {
    const byId = new Map(stations.map((station) => [station.id, station]))
    return line.routes.flatMap((route) => {
      const ordered = route.stationIds.map((id) => {
        const station = byId.get(id)
        if (!station) throw new Error(`Estação ausente no trecho ${route.name}: ${id}`)
        return { ...station, phase: route.phase, linePhases: { ...station.linePhases, [line.id]: route.phase } }
      })
      return lineSegments({ ...line, routes: undefined }, ordered, layers)
    })
  }
  const baseline: TrackStyle = line.status === 'construcao' ? 'construction'
    : ['contratacao', 'elaboracao', 'estudo'].includes(line.status) ? 'project' : 'operating'

  // Intercity services have their own visibility toggle. Shared operating
  // stations must not reveal a future urban line while its layer is hidden.
  if (!isLineShown({ ...line, drawn: true }, layers)) return []

  const runs: { style: TrackStyle; stations: Station[] }[] = []
  let current: (typeof runs)[number] | undefined
  for (let i = 1; i < stations.length; i++) {
    const a = stations[i - 1]
    const b = stations[i]
    const phases = [phaseForLine(a, line), phaseForLine(b, line)]
    if (!phases.every((phase) => isPhaseShown(phase, layers))) {
      current = undefined
      continue
    }
    const style = [baseline, ...phases.map(styleForPhase)]
      .reduce((result, candidate) => rank[candidate] > rank[result] ? candidate : result)
    if (current?.style === style) current.stations.push(b)
    else {
      current = { style, stations: [a, b] }
      runs.push(current)
    }
  }
  return runs
}
