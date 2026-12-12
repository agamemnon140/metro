// Feed de notícias (scripts/lib/news.mjs): leitura da API do WordPress do Metrô CPTM.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { categorySlug, categoryUrl, mergeFeed, plainTitle, readFeed, toItems } from '../scripts/lib/news.mjs'

const network = JSON.parse(readFileSync(new URL('../src/data/network.json', import.meta.url), 'utf8'))

// Formato real de /wp-json/wp/v2/posts?_fields=id,date,link,title
const posts = [
  { id: 78947, date: '2026-12-12T10:00:45', link: 'https://www.metrocptm.com.br/como-o-fim-da-escala-6x1-pode-afetar-o-metro-os-trens-e-os-onibus/', title: { rendered: 'Como o fim da escala 6&#215;1 pode afetar o metrô, os trens e os ônibus' } },
  { id: 78970, date: '2026-12-12T14:01:01', link: 'https://www.metrocptm.com.br/imagens-revelam-interior-da-estacao-guilherme-giorgi-da-linha-2-verde/', title: { rendered: 'Imagens revelam interior da estação Guilherme Giorgi da Linha 2-Verde' } },
  { id: 1, date: '2026-12-10T08:00:00', link: 'https://www.metrocptm.com.br/a/', title: { rendered: 'Exemplo com &#8220;aspas&#8221; &amp; <em>marcação</em>' } },
  { id: 2, date: '2026-12-11T08:00:00', link: 'https://exemplo.com/fora-do-site/', title: { rendered: 'Link de outro site' } },
  { id: 3, date: '2026-12-11T08:00:00', link: 'javascript:alert(1)', title: { rendered: 'Link inválido' } },
  { id: 4, date: 'ontem', link: 'https://www.metrocptm.com.br/b/', title: { rendered: 'Sem data' } },
  { id: 5, date: '2026-12-11T08:00:00', link: 'https://www.metrocptm.com.br/c/', title: { rendered: '   ' } },
]

test('títulos viram texto, com entidades decodificadas e sem HTML', () => {
  assert.equal(plainTitle('Escala 6&#215;1 &amp; trens <b>novos</b>&nbsp;&#8211; veja'), 'Escala 6×1 & trens novos – veja')
  assert.equal(plainTitle(undefined), '')
})

test('itens: só links do site de origem, com data, do mais recente ao mais antigo', () => {
  const items = toItems(posts)
  assert.deepEqual(items.map((item) => item.url), [
    'https://www.metrocptm.com.br/imagens-revelam-interior-da-estacao-guilherme-giorgi-da-linha-2-verde/',
    'https://www.metrocptm.com.br/como-o-fim-da-escala-6x1-pode-afetar-o-metro-os-trens-e-os-onibus/',
    'https://www.metrocptm.com.br/a/',
  ])
  assert.equal(items[1].title, 'Como o fim da escala 6×1 pode afetar o metrô, os trens e os ônibus')
  assert.equal(items[2].title, 'Exemplo com “aspas” & marcação')
  assert.equal(items[0].date, '2026-12-12')
  assert.deepEqual(toItems(posts, 1).length, 1)
  assert.deepEqual(toItems({ code: 'rest_error' }), [])
})

test('toda linha numerada e todo trem intercidades tem categoria no site', () => {
  for (const line of network.lines) {
    const slug = categorySlug(line)
    assert.ok(slug, `Linha ${line.id} sem categoria`)
    assert.equal(categoryUrl(line), `https://www.metrocptm.com.br/category/${slug}/`)
  }
  assert.equal(categorySlug(network.lines.find((line) => line.id === '6')), 'linha-6')
  assert.equal(categorySlug(network.lines.find((line) => line.id === 'tic-norte')), 'trem-intercidades')
})

test('linha cuja busca falhou mantém as notícias anteriores', () => {
  const previous = { fetchedAt: '2026-12-11T09:00:00.000Z', lines: { 1: [{ title: 'antiga', date: '2026-12-01', url: 'https://www.metrocptm.com.br/x/' }], 2: [] } }
  const feed = mergeFeed(previous, { 1: null, 2: toItems(posts) }, '2026-12-12T09:00:00.000Z')
  assert.equal(feed.lines[1][0].title, 'antiga')
  assert.equal(feed.lines[2].length, 3)
  assert.equal(feed.fetchedAt, '2026-12-12T09:00:00.000Z')
  assert.equal(mergeFeed(previous, { 1: null }, '2026-12-12T09:00:00.000Z').fetchedAt, previous.fetchedAt)
  assert.equal(feed.source.name, 'Metrô CPTM')
})

test('arquivo já gravado é relido com as mesmas regras; vazio ou inválido não serve de base', () => {
  const stored = {
    fetchedAt: '2026-12-11T09:43:00.000Z',
    lines: {
      6: [
        { title: 'Notícia da Linha 6', date: '2026-12-10', url: 'https://www.metrocptm.com.br/n6/' },
        { title: 'De outro site', date: '2026-12-10', url: 'https://exemplo.com/n/' },
        { title: 'Data ruim', date: '10/12/2026', url: 'https://www.metrocptm.com.br/d/' },
      ],
      7: 'não é lista',
    },
  }
  const feed = readFeed(stored)
  assert.deepEqual(feed.lines, { 6: [{ title: 'Notícia da Linha 6', date: '2026-12-10', url: 'https://www.metrocptm.com.br/n6/' }] })
  assert.equal(feed.fetchedAt, stored.fetchedAt)
  assert.equal(readFeed({ fetchedAt: null, lines: {} }), null)
  assert.equal(readFeed('<html>'), null)
  assert.equal(readFeed(null), null)
})
