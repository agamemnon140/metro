export type WorkKind = 'rodovia' | 'ferrovia' | 'ponte' | 'tunel'
export type WorkStatus = 'projeto' | 'contratada' | 'obra' | 'parada' | 'concluida'

export interface WorkNews {
  /** "AAAA-MM-DD", ou "AAAA-MM" quando a fonte só permite datar o mês */
  date: string
  text: string
  sourceName: string
  sourceUrl: string
}

export interface Work {
  id: string
  name: string
  place: string
  kind: WorkKind
  status: WorkStatus
  /** Previsão de entrega divulgada, ou null se não houver */
  forecast: string | null
  summary: string
  /** Do mais recente ao mais antigo, no máximo 4 */
  news: WorkNews[]
}

export interface WorksData {
  /** Última mudança de conteúdo */
  updatedAt: string
  /** Última conferência das fontes */
  checkedAt: string
  items: Work[]
}
