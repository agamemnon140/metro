// Gera public/news.json (fora do git) com as notícias mais recentes de cada
// linha no site Metrô CPTM. Roda antes de cada build (npm run build) e pode
// ser chamado à parte: npm run news.
//
// Nunca derruba o build: sem rede, ou se o site recusar, valem as notícias do
// build anterior (arquivo local ou a cópia publicada).
import { readFileSync, writeFileSync } from 'node:fs'
import { PER_LINE, categorySlug, mergeFeed, readFeed, toItems } from './lib/news.mjs'

const BASES = ['https://www.metrocptm.com.br/wp-json/wp/v2', 'https://metrocptm.com.br/wp-json/wp/v2']
const HEADERS = { Accept: 'application/json', 'User-Agent': 'metro-sp-app (+https://github.com/agamemnon140/metro)' }
const OUT = new URL('../public/news.json', import.meta.url)
// Cópia que está no ar: se o site de origem falhar num build, as notícias do
// build anterior continuam valendo em vez de o feed sair vazio.
const PUBLISHED = process.env.NEWS_PUBLISHED_URL ?? 'https://agamemnon140.github.io/metro/news.json'
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

async function getJson(base, path) {
  const response = await fetch(base + path, { headers: HEADERS, signal: AbortSignal.timeout(15000) })
  if (!response.ok) throw new Error(`HTTP ${response.status}`)
  return response.json()
}

async function main() {
  const network = JSON.parse(readFileSync(new URL('../src/data/network.json', import.meta.url), 'utf8'))
  let previous = null
  try { previous = readFeed(JSON.parse(readFileSync(OUT, 'utf8'))) } catch { /* primeira execução */ }
  if (!previous) {
    try {
      const response = await fetch(PUBLISHED, { headers: HEADERS, signal: AbortSignal.timeout(10000) })
      if (response.ok) previous = readFeed(await response.json())
    } catch { /* ainda não publicado, ou sem rede */ }
  }

  let base = null
  let categories = null
  for (const candidate of BASES) {
    try {
      categories = await getJson(candidate, '/categories?per_page=100&_fields=id,slug')
      base = candidate
      break
    } catch (error) {
      console.warn(`notícias: ${candidate} indisponível (${error.message})`)
    }
  }
  if (!base || !Array.isArray(categories)) {
    if (previous) writeFileSync(OUT, JSON.stringify(previous, null, 2) + '\n')
    console.warn(`notícias: sem acesso ao site; ${previous ? 'mantidas as do último build' : 'o app fica sem a lista de notícias'}`)
    return
  }
  const idBySlug = new Map(categories.map((category) => [category.slug, category.id]))

  const fetched = {}
  const bySlug = new Map()
  for (const line of network.lines) {
    const slug = categorySlug(line)
    const id = slug ? idBySlug.get(slug) : undefined
    if (!id) continue
    if (!bySlug.has(slug)) {
      try {
        const posts = await getJson(base, `/posts?categories=${id}&per_page=${PER_LINE}&_fields=id,date,link,title`)
        bySlug.set(slug, toItems(posts))
      } catch (error) {
        console.warn(`notícias: ${slug} falhou (${error.message})`)
        bySlug.set(slug, null)
      }
      await sleep(300)
    }
    fetched[line.id] = bySlug.get(slug)
  }

  const feed = mergeFeed(previous, fetched, new Date().toISOString())
  writeFileSync(OUT, JSON.stringify(feed, null, 2) + '\n')
  const counts = Object.entries(feed.lines).map(([id, items]) => `${id}:${items.length}`).join(' ')
  const failed = Object.values(fetched).filter((items) => items === null).length
  console.log(`notícias: ${Object.keys(feed.lines).length} linhas (${counts})${failed ? `; ${failed} sem atualização` : ''}`)
}

main().catch((error) => {
  console.warn('notícias: erro inesperado, arquivo mantido —', error.message)
})
