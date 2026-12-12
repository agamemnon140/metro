import type { Station } from '@/types/network'
import { network, getStation } from '@/lib/network'
import { pointFor } from '@/lib/coords'
import { useViewMode } from '@/hooks/useViewMode'
import { useSelection } from '@/hooks/useSelection'

/**
 * Transferências a pé entre estações distintas (ex.: Paulista ↔ Consolação):
 * um conector curto entre os dois marcadores, desenhado abaixo das estações.
 */
export function TransfersLayer({ stations }: { stations: Station[] }) {
  const mode = useViewMode((s) => s.mode)
  const selection = useSelection((s) => s.selection)
  const visible = new Set(stations.map((s) => s.id))
  const focusLine = selection?.kind === 'line' ? selection.id : null
  const width = mode === 'geographic' ? 2.4 : 3.4

  return (
    <g pointerEvents="none" aria-hidden="true" data-transfers>
      {(network.transfers ?? []).map(({ stationIds }) => {
        const [a, b] = stationIds.map((id) => getStation(id))
        if (!a || !b || !visible.has(a.id) || !visible.has(b.id)) return null
        const [pa, pb] = [pointFor(a, mode), pointFor(b, mode)]
        const dimmed = focusLine !== null && ![a, b].some((s) => s.lineIds.includes(focusLine))
        return (
          <g key={stationIds.join('|')} style={{ opacity: dimmed ? 'var(--map-dim-opacity)' : 1 }}>
            <line x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} stroke="var(--map-surface)" strokeWidth={width + 3} strokeLinecap="round" />
            <line x1={pa.x} y1={pa.y} x2={pb.x} y2={pb.y} stroke="var(--map-station-ring)" strokeWidth={width} strokeLinecap="round" />
          </g>
        )
      })}
    </g>
  )
}
