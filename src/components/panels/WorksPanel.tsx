import { ExternalLink } from 'lucide-react'
import { Panel } from './Panel'
import { useSelection } from '@/hooks/useSelection'
import { WORK_KIND, WORK_STATUS, formatWhen, works } from '@/lib/works'

/** Rodoanel e grandes obras de transporte: situação, previsão e últimos fatos com fonte. */
export function WorksPanel() {
  const clear = useSelection((s) => s.clear)
  return (
    <Panel onClose={clear} accent="#b45309"
      title={<>
        <h2 className="text-lg font-bold leading-tight">Obras</h2>
        <p className="text-sm text-gray-500 dark:text-gray-400">Rodoanel e grandes obras de transporte</p>
      </>}
      summary={
        <p className="text-sm text-gray-600 dark:text-gray-300">
          {works.items.length} obras acompanhadas. Fontes conferidas em {formatWhen(works.checkedAt)}.
        </p>
      }>
      <ul className="flex flex-col gap-6">
        {works.items.map((work) => (
          <li key={work.id}>
            <article aria-label={work.name}>
              <h3 className="text-base font-semibold leading-snug">{work.name}</h3>
              <p className="mt-0.5 text-xs text-gray-500 dark:text-gray-400">{WORK_KIND[work.kind]} · {work.place}</p>
              <p className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                <span className={'rounded-full px-2 py-1 font-semibold ' + WORK_STATUS[work.status].className}>{WORK_STATUS[work.status].label}</span>
                {work.forecast && <span className="text-gray-600 dark:text-gray-300">Previsão: {work.forecast}</span>}
              </p>
              <p className="mt-2 text-sm leading-relaxed text-gray-700 dark:text-gray-200">{work.summary}</p>
              <ul className="mt-3 flex flex-col gap-3 border-l-2 border-gray-200 pl-3 dark:border-gray-700">
                {work.news.map((news) => (
                  <li key={news.sourceUrl}>
                    <p className="text-xs font-medium text-gray-500 dark:text-gray-400">{formatWhen(news.date)}</p>
                    <p className="text-sm leading-relaxed text-gray-800 dark:text-gray-100">{news.text}</p>
                    <a href={news.sourceUrl} target="_blank" rel="noopener noreferrer"
                      className="inline-flex min-h-11 items-center gap-1 text-sm font-medium text-blue-700 dark:text-blue-300">
                      Fonte: {news.sourceName} <ExternalLink size={14} aria-hidden="true" />
                    </a>
                  </li>
                ))}
              </ul>
            </article>
          </li>
        ))}
      </ul>
      <p className="mt-6 text-xs text-gray-500 dark:text-gray-400">
        Resumo curado a partir das fontes indicadas, revisto semanalmente. Última mudança em {formatWhen(works.updatedAt)}.
      </p>
    </Panel>
  )
}
