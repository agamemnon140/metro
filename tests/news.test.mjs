// Feed de notícias (src/lib/newsParse.mjs): consulta e leitura da API do WordPress do Metrô CPTM.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { API_BASES, categoryUrl, newsCategory, plainTitle, postsPath, toItems } from '../src/lib/newsParse.mjs'

const network = JSON.parse(readFileSync(new URL('../src/data/network.json', import.meta.url), 'utf8'))
const line = (id) => network.lines.find((item) => item.id === id)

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
  assert.deepEqual(Object.keys(items[0]), ['title', 'date', 'url'])
  assert.equal(toItems(posts, 1).length, 1)
  // Resposta de erro da API (objeto) ou página HTML de bloqueio: sem itens.
  assert.deepEqual(toItems({ code: 'rest_forbidden' }), [])
  assert.deepEqual(toItems('<html>'), [])
})

test('cada linha aponta para a sua categoria no site; sem categoria, para a capa', () => {
  assert.deepEqual(newsCategory(line('6')), { slug: 'linha-6', id: 7 })
  assert.equal(categoryUrl(line('6')), 'https://www.metrocptm.com.br/category/linha-6/')
  assert.equal(postsPath(line('6')), '/posts?categories=7&per_page=5&_fields=id,date,link,title')
  assert.equal(newsCategory(line('24')).id, 2737)
  for (const id of ['tic-norte', 'tim', 'tic-oeste']) {
    assert.equal(categoryUrl(line(id)), 'https://www.metrocptm.com.br/category/trem-intercidades/')
    assert.equal(postsPath(line(id)), '/posts?categories=481&per_page=5&_fields=id,date,link,title')
  }
  // O site não tem categoria para a Linha 26.
  assert.equal(newsCategory(line('26')), null)
  assert.equal(postsPath(line('26')), null)
  assert.equal(categoryUrl(line('26')), 'https://www.metrocptm.com.br/')
  const without = network.lines.filter((item) => !newsCategory(item)).map((item) => item.id)
  assert.deepEqual(without, ['26'])
  for (const base of API_BASES) assert.match(base, /^https:\/\/(www\.)?metrocptm\.com\.br\/wp-json\/wp\/v2$/)
})
