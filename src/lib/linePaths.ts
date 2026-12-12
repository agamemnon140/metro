import type { Line } from '@/types/network'
import type { Layers } from './network'
import { stationsForLine } from './network'
import { lineSegments } from './lineSegments'
import type { TrackStyle } from './lineSegments'
import { pointFor } from './coords'
import type { ViewMode } from './coords'
import { roundedPath } from './geometry'
import type { Pt } from './geometry'

export interface LineRun {
  d: string
  style: TrackStyle
}

interface Segment {
  a: Pt
  b: Pt
  length: number
  /** quantas linhas anteriores passam por este mesmo trecho */
  slot: number
}

/** Dois trechos contam como sobrepostos quando ficam a menos disto um do outro. */
const TOLERANCE = 0.75
/** Fração do trecho que a outra linha precisa cobrir para as duas correrem lado a lado. */
const MIN_COVER = 0.6

/** Quanto de `s` é coberto por `t`, se `t` corre sobre a mesma reta. */
function overlap(s: Segment, t: Segment): number {
  const ux = (s.b.x - s.a.x) / s.length
  const uy = (s.b.y - s.a.y) / s.length
  const along = (p: Pt) => (p.x - s.a.x) * ux + (p.y - s.a.y) * uy
  const away = (p: Pt) => Math.abs((p.x - s.a.x) * uy - (p.y - s.a.y) * ux)
  if (away(t.a) > TOLERANCE || away(t.b) > TOLERANCE) return 0
  const [from, to] = [along(t.a), along(t.b)].sort((x, y) => x - y)
  return Math.max(0, Math.min(to, s.length) - Math.max(from, 0))
}

/** Normal de um trecho, sempre para o mesmo lado seja qual for o sentido da linha. */
function normal(s: Segment): Pt {
  let ux = (s.b.x - s.a.x) / s.length
  let uy = (s.b.y - s.a.y) / s.length
  if (Math.abs(ux) >= Math.abs(uy) ? ux < 0 : uy < 0) {
    ux = -ux
    uy = -uy
  }
  return { x: -uy, y: ux }
}

/**
 * Caminhos SVG de todas as linhas visíveis. Onde duas ou mais linhas correm
 * sobre o mesmo trecho (Brás–Luz–Barra Funda, por exemplo), a primeira da
 * lista fica no lugar e as seguintes são desenhadas ao lado, em vez de uma
 * cobrir a outra.
 */
export function buildLinePaths(lines: Line[], mode: ViewMode, layers: Layers): Map<string, LineRun[]> {
  const gap = (mode === 'geographic' ? 4 : 4.5) + 0.6
  const radius = mode === 'geographic' ? 5 : 9
  const drawn = lines.map((line) => lineSegments(line, stationsForLine(line), layers).map((run) => {
    const points = run.stations.map((station) => pointFor(station, mode))
    const segments: Segment[] = points.slice(1).map((b, i) => {
      const a = points[i]
      return { a, b, length: Math.hypot(b.x - a.x, b.y - a.y), slot: 0 }
    })
    return { style: run.style, points, segments }
  }))

  drawn.forEach((runs, index) => {
    for (const segment of runs.flatMap((run) => run.segments)) {
      if (segment.length < 1) continue
      segment.slot = drawn.slice(0, index).filter((earlier) => {
        const covered = earlier.flatMap((run) => run.segments).reduce((sum, other) => sum + overlap(segment, other), 0)
        return covered >= segment.length * MIN_COVER
      }).length
    }
  })

  const paths = new Map<string, LineRun[]>()
  drawn.forEach((runs, index) => {
    paths.set(lines[index].id, runs.map(({ style, points, segments }) => {
      const shifted = points.map((point, i) => {
        const before = segments[i - 1]
        const after = segments[i]
        const shift = (segment: Segment) => {
          const n = normal(segment)
          return { x: n.x * segment.slot * gap, y: n.y * segment.slot * gap }
        }
        if (!before?.slot && !after?.slot) return point
        // Entre dois trechos com o mesmo deslocamento, a junção acompanha a curva;
        // onde o deslocamento muda, vale o maior (a linha encosta ao chegar à estação).
        if (before && after && before.slot === after.slot && before.length >= 1 && after.length >= 1) {
          const [n1, n2] = [normal(before), normal(after)]
          const k = 1 + n1.x * n2.x + n1.y * n2.y
          if (k > 0.3) {
            const d = before.slot * gap
            return { x: point.x + ((n1.x + n2.x) / k) * d, y: point.y + ((n1.y + n2.y) / k) * d }
          }
        }
        const lead = !before || (after && after.slot > before.slot) ? after! : before
        const v = shift(lead)
        return { x: point.x + v.x, y: point.y + v.y }
      })
      return { style, d: roundedPath(shifted, radius) }
    }))
  })
  return paths
}
