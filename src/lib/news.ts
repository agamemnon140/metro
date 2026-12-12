// Notícias por linha, geradas no build por scripts/fetch-news.mjs a partir do
// site Metrô CPTM. O app só mostra título, data e link para o site de origem.

export interface NewsItem {
  title: string
  /** ISO, ex.: "2026-12-12" */
  date: string
  url: string
}

export interface NewsFeed {
  fetchedAt: string | null
  source: { name: string; url: string }
  lines: Record<string, NewsItem[]>
}

const EMPTY: NewsFeed = { fetchedAt: null, source: { name: 'Metrô CPTM', url: 'https://www.metrocptm.com.br/' }, lines: {} }
const SOURCE_HOSTS = new Set(['www.metrocptm.com.br', 'metrocptm.com.br'])

function isItem(value: unknown): value is NewsItem {
  if (typeof value !== 'object' || value === null) return false
  const { title, date, url } = value as Record<string, unknown>
  if (typeof title !== 'string' || !title || typeof date !== 'string' || typeof url !== 'string') return false
  try {
    const parsed = new URL(url)
    return parsed.protocol === 'https:' && SOURCE_HOSTS.has(parsed.hostname)
  } catch {
    return false
  }
}

function parse(raw: unknown): NewsFeed {
  if (typeof raw !== 'object' || raw === null) return EMPTY
  const { fetchedAt, lines } = raw as { fetchedAt?: unknown; lines?: unknown }
  const clean: Record<string, NewsItem[]> = {}
  if (typeof lines === 'object' && lines !== null) {
    for (const [lineId, items] of Object.entries(lines)) {
      if (Array.isArray(items)) clean[lineId] = items.filter(isItem)
    }
  }
  return { ...EMPTY, fetchedAt: typeof fetchedAt === 'string' ? fetchedAt : null, lines: clean }
}

let pending: Promise<NewsFeed> | undefined

/** Carrega o feed uma vez por sessão. Sem arquivo ou sem rede, o feed fica vazio. */
export function loadNews(): Promise<NewsFeed> {
  pending ??= fetch(`${import.meta.env.BASE_URL}news.json`)
    .then((response) => (response.ok ? response.json() : null))
    .then(parse)
    .catch(() => EMPTY)
  return pending
}
