// Notícias de uma linha, buscadas no navegador direto da API pública do site
// Metrô CPTM quando o painel da linha abre. O app mostra título, data e link;
// a leitura é no site de origem. Se o site não responder, o painel fica só
// com o link para a página da linha.
import { API_BASES, postsPath, toItems } from './newsParse.mjs'
import type { NewsItem } from './newsParse.mjs'

export type { NewsItem }

type NewsLine = Parameters<typeof postsPath>[0]

const TIMEOUT_MS = 8000
const cache = new Map<string, Promise<NewsItem[]>>()

async function fetchItems(path: string): Promise<NewsItem[]> {
  for (const base of API_BASES) {
    try {
      const response = await fetch(base + path, {
        headers: { Accept: 'application/json' },
        credentials: 'omit',
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
      if (response.ok) return toItems(await response.json())
    } catch {
      // sem rede, recusado ou fora do ar: tenta o outro endereço
    }
  }
  return []
}

/** Uma busca por categoria por sessão; resultado vazio pode ser tentado de novo. */
export function loadLineNews(line: NewsLine): Promise<NewsItem[]> {
  const path = postsPath(line)
  if (!path) return Promise.resolve([])
  let pending = cache.get(path)
  if (!pending) {
    pending = fetchItems(path)
    cache.set(path, pending)
    void pending.then((items) => { if (items.length === 0) cache.delete(path) })
  }
  return pending
}
