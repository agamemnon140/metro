// Notícias por linha, lidas do site Metrô CPTM (metrocptm.com.br).
// O site publica cada notícia em categorias por linha e expõe a API pública
// do WordPress. Este módulo só monta o endereço e interpreta a resposta; fica
// em JavaScript puro para ser testado com node:test (tests/news.test.mjs).

export const SOURCE = { name: 'Metrô CPTM', url: 'https://www.metrocptm.com.br/' }
export const PER_LINE = 5
/** O endereço com "www" é o dos links das notícias; o outro fica de reserva. */
export const API_BASES = ['https://www.metrocptm.com.br/wp-json/wp/v2', 'https://metrocptm.com.br/wp-json/wp/v2']

// Id de cada categoria "Linha N" no site, conferido em 12/12/2026 em
// /wp-json/wp/v2/categories. Linha sem categoria (a 26) fica sem lista.
const LINE_CATEGORY_IDS = {
  1: 2, 2: 3, 3: 4, 4: 5, 5: 6, 6: 7, 7: 8, 8: 9, 9: 10, 10: 11, 11: 12, 12: 13, 13: 14,
  14: 15, 15: 16, 16: 17, 17: 18, 18: 19, 19: 20, 20: 21, 21: 22, 22: 23, 23: 24, 24: 2737, 25: 3651,
}
const INTERCITY_CATEGORY = { slug: 'trem-intercidades', id: 481 }
const ALLOWED_HOSTS = new Set(['www.metrocptm.com.br', 'metrocptm.com.br'])
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', ndash: '–', mdash: '—', hellip: '…', lsquo: '‘', rsquo: '’', ldquo: '“', rdquo: '”' }

/** Categoria do site para uma linha da rede, ou null se o site não tiver uma. */
export function newsCategory(line) {
  if (line.intercity) return INTERCITY_CATEGORY
  const id = LINE_CATEGORY_IDS[line.number]
  return id ? { slug: `linha-${line.number}`, id } : null
}

/** Página de notícias da linha no site (ou a capa, se não houver categoria). */
export function categoryUrl(line) {
  const category = newsCategory(line)
  return category ? `${SOURCE.url}category/${category.slug}/` : SOURCE.url
}

/** Caminho da consulta na API do WordPress; só título, data e link. */
export function postsPath(line, limit = PER_LINE) {
  const category = newsCategory(line)
  return category ? `/posts?categories=${category.id}&per_page=${limit}&_fields=id,date,link,title` : null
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
  // Ordena pelo horário completo; o app mostra só o dia.
  return items
    .sort((a, b) => b.at.localeCompare(a.at))
    .slice(0, limit)
    .map(({ title, date, url }) => ({ title, date, url }))
}
