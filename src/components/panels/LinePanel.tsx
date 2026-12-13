import { ExternalLink } from 'lucide-react'
import type { Line } from '@/types/network'
import { network, stationsForLine, getStation, isOperatingConnection } from '@/lib/network'
import { lineTextColor } from '@/lib/colors'
import { metroCptmLineUrl, googleNewsUrl, skyscraperCityLink } from '@/lib/deeplinks'
import { formatDate } from '@/constants/statusLabels'
import { OPERATOR_META } from '@/constants/operators'
import { useSelection } from '@/hooks/useSelection'
import { useLineNews } from '@/hooks/useLineNews'
import { Panel } from './Panel'
import { StationRoute } from './StationRoute'
import { StatusBadge } from '../StatusBadge'

const INDICATIVE_STATUS = new Set(['contratacao', 'elaboracao', 'estudo'])

export function LinePanel({ line }: { line: Line }) {
  const clear = useSelection((s) => s.clear)
  const headlines = useLineNews(line)
  const forum = skyscraperCityLink(line)
  const stations = stationsForLine(line)
  // Em operação NESTA linha: extensões em obra e ligações previstas ficam de fora.
  const operating = stations.filter((station) => isOperatingConnection(station, line))
  const plannedCount = stations.length - operating.length
  const ends = operating.length >= 2 ? operating : stations

  return (
    <Panel key={line.id} accent={line.color} onClose={clear}
      title={
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 min-w-10 shrink-0 items-center justify-center rounded-xl px-1 text-sm font-bold"
            style={{ backgroundColor: line.color, color: lineTextColor(line) }}>{line.number}</span>
          <div className="min-w-0">
            <h2 className="text-lg font-bold leading-tight">{line.fullName}</h2>
            <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">{OPERATOR_META[line.operator].label}</p>
          </div>
        </div>
      }
      summary={
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={line.status} />
            <span className="text-xs text-gray-500 dark:text-gray-400">{operating.length > 0 && plannedCount > 0 ? `${operating.length} em operação · ${plannedCount} previstas` : `${stations.length} estações`}</span>
          </div>
          {stations.length > 0 && <p className="mt-3 text-sm font-medium leading-relaxed text-gray-700 dark:text-gray-200">{line.serviceSummary ?? `${ends[0].name} ↔ ${ends[ends.length - 1].name}`}</p>}
          {line.description && <p className="mt-2 text-sm leading-relaxed text-gray-600 dark:text-gray-300">{line.description}</p>}
          {INDICATIVE_STATUS.has(line.status) && <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-xs leading-relaxed text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">Linha futura: traçado e estações indicativos, para localização aproximada.</p>}
        </div>
      }>
      {line.routes ? line.routes.map((route) => (
        <div key={route.name} className="mb-6">
          <h3 className="mb-2 text-sm font-semibold">{route.name}</h3>
          <StationRoute line={line} stations={route.stationIds.map((id) => getStation(id)!)} />
        </div>
      )) : <StationRoute line={line} stations={stations} />}
      {line.updates.length > 0 && (
        <section className="mt-6 border-t border-gray-100 pt-5 dark:border-gray-800">
          <h3 className="mb-3 text-sm font-semibold">Marcos</h3>
          <ul className="flex flex-col gap-4">
            {line.updates.map((update, index) => (
              <li key={index} className="border-l-2 pl-3" style={{ borderColor: line.color }}>
                <p className="mb-1 text-xs font-medium text-gray-500 dark:text-gray-400">{formatDate(update.date)}</p>
                <p className="text-sm leading-relaxed text-gray-700 dark:text-gray-300">{update.text}</p>
                {update.sourceUrl && <a href={update.sourceUrl} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-blue-700 dark:text-blue-300">Ver fonte <ExternalLink size={14} aria-hidden="true" /></a>}
              </li>
            ))}
          </ul>
        </section>
      )}
      <section className="mt-5 border-t border-gray-100 pt-5 dark:border-gray-800" aria-label="Notícias da linha">
        <h3 className="mb-3 text-sm font-semibold">Notícias</h3>
        {headlines.length > 0 && (
          <>
            <ul className="mb-2 flex flex-col">
              {headlines.map((item) => (
                <li key={item.url}>
                  <a href={item.url} target="_blank" rel="noopener noreferrer" className="flex min-h-11 flex-col justify-center gap-0.5 rounded-xl px-2 py-2 hover:bg-gray-50 dark:hover:bg-gray-800">
                    <span className="text-sm font-medium leading-snug text-gray-800 dark:text-gray-100">{item.title}</span>
                    <span className="text-xs text-gray-500 dark:text-gray-400">{formatDate(item.date)}</span>
                  </a>
                </li>
              ))}
            </ul>
            <p className="mb-3 px-2 text-xs text-gray-500 dark:text-gray-400">Fonte: Metrô CPTM</p>
          </>
        )}
        <div className="flex flex-col gap-2">
          <a href={metroCptmLineUrl(line)} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center justify-between rounded-xl border border-gray-200 px-3 text-sm font-medium dark:border-gray-700">{headlines.length > 0 ? 'Mais notícias no Metrô CPTM' : 'Ler no Metrô CPTM'} <ExternalLink size={16} aria-hidden="true" /></a>
          <a href={googleNewsUrl(line.newsQuery)} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center justify-between rounded-xl px-3 text-sm text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800">Buscar no Google Notícias <ExternalLink size={16} aria-hidden="true" /></a>
          <a href={forum.url} target="_blank" rel="noopener noreferrer" className="flex min-h-11 items-center justify-between rounded-xl px-3 text-sm text-gray-600 hover:bg-gray-50 dark:text-gray-300 dark:hover:bg-gray-800">{forum.label} <ExternalLink size={16} aria-hidden="true" /></a>
        </div>
      </section>
      <p className="mt-5 text-xs text-gray-500 dark:text-gray-400">Dados da rede revisados em {formatDate(network.updatedAt)}.</p>
    </Panel>
  )
}
