// Aba "Obras" (src/data/works.json): formato e regras de docs/obras.md.
// A atualização semanal só pode publicar se estes testes passarem.
import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

const works = JSON.parse(readFileSync(new URL('../src/data/works.json', import.meta.url), 'utf8'))
const DAY = /^\d{4}-\d{2}-\d{2}$/
const DAY_OR_MONTH = /^\d{4}-\d{2}(-\d{2})?$/
const KINDS = ['rodovia', 'ferrovia', 'ponte', 'tunel']
const STATUSES = ['projeto', 'contratada', 'obra', 'parada', 'concluida']

test('datas do arquivo: conferência não é anterior à última mudança', () => {
  assert.deepEqual(Object.keys(works).sort(), ['checkedAt', 'items', 'updatedAt'])
  assert.match(works.updatedAt, DAY)
  assert.match(works.checkedAt, DAY)
  assert.ok(works.checkedAt >= works.updatedAt)
})

test('cada obra tem identificação, situação e resumo curto', () => {
  assert.ok(works.items.length >= 1 && works.items.length <= 12, 'de 1 a 12 obras')
  const ids = works.items.map((item) => item.id)
  assert.equal(new Set(ids).size, ids.length, 'ids repetidos')
  for (const item of works.items) {
    assert.deepEqual(Object.keys(item).sort(), ['forecast', 'id', 'kind', 'name', 'news', 'place', 'status', 'summary'], item.id)
    assert.match(item.id, /^[a-z0-9]+(-[a-z0-9]+)*$/, item.id)
    assert.ok(item.name.trim() && item.name.length <= 60, `${item.id}: nome`)
    assert.ok(item.place.trim() && item.place.length <= 60, `${item.id}: local`)
    assert.ok(KINDS.includes(item.kind), `${item.id}: tipo ${item.kind}`)
    assert.ok(STATUSES.includes(item.status), `${item.id}: situação ${item.status}`)
    assert.ok(item.forecast === null || (typeof item.forecast === 'string' && item.forecast.trim() && item.forecast.length <= 60), `${item.id}: previsão`)
    assert.ok(item.summary.length >= 40 && item.summary.length <= 320, `${item.id}: resumo com ${item.summary.length} caracteres`)
  }
})

test('cada fato tem data, texto curto e link da fonte; do mais recente ao mais antigo', () => {
  for (const item of works.items) {
    assert.ok(item.news.length >= 1 && item.news.length <= 4, `${item.id}: de 1 a 4 fatos`)
    const dates = item.news.map((news) => news.date)
    assert.deepEqual(dates, [...dates].sort().reverse(), `${item.id}: ordem das datas`)
    const urls = item.news.map((news) => news.sourceUrl)
    assert.equal(new Set(urls).size, urls.length, `${item.id}: fonte repetida`)
    for (const news of item.news) {
      assert.deepEqual(Object.keys(news).sort(), ['date', 'sourceName', 'sourceUrl', 'text'], item.id)
      assert.match(news.date, DAY_OR_MONTH, `${item.id}: data ${news.date}`)
      assert.ok(news.date.slice(0, 7) <= works.checkedAt.slice(0, 7) && (news.date.length === 7 || news.date <= works.checkedAt), `${item.id}: data no futuro`)
      assert.ok(news.text.length >= 20 && news.text.length <= 280, `${item.id}: texto com ${news.text.length} caracteres`)
      assert.ok(!/[“”"]/.test(news.text), `${item.id}: sem citações literais; escreva com as suas palavras`)
      assert.ok(news.sourceName.trim() && news.sourceName.length <= 50, `${item.id}: nome da fonte`)
      const url = new URL(news.sourceUrl)
      assert.equal(url.protocol, 'https:', `${item.id}: ${news.sourceUrl}`)
      assert.ok(!url.hostname.endsWith('skyscrapercity.com'), `${item.id}: o fórum não é fonte`)
    }
  }
})
