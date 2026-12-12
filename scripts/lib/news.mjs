// Notícias por linha, a partir do site Metrô CPTM (metrocptm.com.br).
// O site publica cada notícia em categorias por linha ("Linha 6", "Linha 15"…)
// e expõe a API pública do WordPress; o feed RSS dele responde com erro.
// Só guardamos título, data e link: a leitura é no site de origem.

export const SOURCE = { name: 'Metrô CPTM', url: 'https://www.metrocptm.com.br/' }
export const PER_LINE = 6

const ALLOWED_HOSTS = new Set(['www.metrocptm.com.br', 'metrocptm.com.br'])
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”' }

/** Categoria do site para cada linha da rede. */
export function categorySlug(line) {
  if (line.intercity) return 'trem-intercidades'
  return /^\d+$/.test(line.number) ? `linha-${line.number}` : null
}

export function categoryUrl(line) {
  const slug = categorySlug(line)
  return slug ? `${SOURCE.url}category/${slug}/` : SOURCE.url
}

/** Título como vem da API (HTML com entidades) -> texto. */
export function plainTitle(html) {
  return String(html ?? '')
    .replace(/<[^>]*>/g, '')
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_, code) => String.fromCodePoint(parseInt(code, 16)))
    .replace(/&([a-z]+);/gi, (match, name) => NAMED[name.toLowerCase()] ?? match)
    .replace(/\s+/g, ' ')
    .trim()
}

function sourceUrl(link) {
  try {
    const url = new URL(link)
    return url.protocol === 'https:' && ALLOWED_HOSTS.has(url.hostname) ? url.href : null
  } catch {
    return null
  }
}

/** Resposta de /wp/v2/posts -> itens do feed. Descarta o que não for do site de origem. */
export function toItems(posts, limit = PER_LINE) {
  if (!Array.isArray(posts)) return []
  const items = []
  for (const post of posts) {
    const title = plainTitle(post?.title?.rendered)
    const date = typeof post?.date === 'string' && /^\d{4}-\d{2}-\d{2}/.test(post.date) ? post.date.slice(0, 10) : null
    const url = sourceUrl(post?.link)
    if (!title || title.length > 240 || !date || !url) continue
    items.push({ title, date, url, at: post.date })
  }
  // Ordena pelo horário completo; o arquivo guarda só o dia.
  return items
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, limit)
    .map(({ title, date, url }) => ({ title, date, url }))
}

/**
 * Junta o que foi buscado agora com o arquivo anterior: uma linha cuja busca
 * falhou mantém as notícias que já tinha.
 */
export function mergeFeed(previous, fetched, fetchedAt) {
  const lines = { ...(previous?.lines ?? {}) }
  for (const [lineId, items] of Object.entries(fetched)) {
    if (Array.isArray(items)) lines[lineId] = items
  }
  const ok = Object.values(fetched).some(Array.isArray)
  return { fetchedAt: ok ? fetchedAt : previous?.fetchedAt ?? null, source: SOURCE, lines }
}

/**
 * Lê um news.json já gravado (o do repositório ou o publicado) aplicando as
 * mesmas regras dos itens novos. Devolve null se não houver nada aproveitável.
 */
export function readFeed(raw) {
  if (typeof raw !== 'object' || raw === null || typeof raw.lines !== 'object' || raw.lines === null) return null
  const lines = {}
  for (const [lineId, items] of Object.entries(raw.lines)) {
    if (!Array.isArray(items)) continue
    lines[lineId] = items
      .map((item) => ({ title: plainTitle(item?.title), date: String(item?.date ?? ''), url: sourceUrl(item?.url) }))
      .filter((item) => item.title && item.title.length <= 240 && /^\d{4}-\d{2}-\d{2}$/.test(item.date) && item.url)
      .slice(0, PER_LINE)
  }
  if (!Object.values(lines).some((items) => items.length > 0)) return null
  return { fetchedAt: typeof raw.fetchedAt === 'string' ? raw.fetchedAt : null, source: SOURCE, lines }
}
