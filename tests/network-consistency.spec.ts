import { expect, test } from './fixtures'
import type { Page } from './fixtures'

// Cadastro único (docs/revisao-cadastro-unico.md): os dois modos do mapa
// mostram as mesmas estações, e a fase de cada ligação é a da linha.

const stationNames = (page: Page) =>
  page.locator('svg[role="img"] g[role="button"][aria-label^="Estação "]')
    .evaluateAll((nodes) => nodes.map((node) => node.getAttribute('aria-label')).sort())

async function openLine(page: Page, name: RegExp) {
  await page.getByRole('button', { name: 'Linhas', exact: true }).click()
  await page.getByRole('button', { name }).click()
  return page.getByRole('dialog')
}

test('Diagrama e Geográfico mostram exatamente as mesmas estações', async ({ page }) => {
  await page.goto('/')
  const geographic = await stationNames(page)
  await page.getByRole('button', { name: 'Diagrama', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Diagrama', exact: true })).toHaveAttribute('aria-pressed', 'true')
  const diagram = await stationNames(page)
  expect(diagram).toEqual(geographic)
  for (const name of ['Estação Varginha', 'Estação Júlio Prestes', 'Estação Amador Bueno', 'Estação Piqueri', 'Estação Paulista']) {
    expect(diagram).toContain(name)
  }
  // Uma só Liberdade, com o nome oficial.
  expect(diagram.filter((name) => name!.includes('Liberdade'))).toEqual(['Estação Japão–Liberdade'])
})

test('Linha 7 termina na Barra Funda e é da TIC Trens nos dois modos', async ({ page }) => {
  await page.goto('/')
  for (const mode of ['Geográfico', 'Diagrama']) {
    await page.getByRole('button', { name: mode, exact: true }).click()
    const panel = await openLine(page, /^7 Rubi/)
    await expect(panel).toContainText('TIC Trens')
    await expect(panel).toContainText('17 estações')
    await expect(panel).toContainText('Jundiaí ↔ Palmeiras–Barra Funda')
    await page.keyboard.press('Escape')
    await expect(panel).toHaveCount(0)
  }
})

test('Linha 15 só aparece em operação entre Vila Prudente e Jardim Colonial', async ({ page }) => {
  await page.goto('/')
  const silver = page.locator('svg').getByRole('button', { name: 'Linha Linha 15–Prata', exact: true })
  await expect(silver.locator('path[opacity]')).toHaveCount(1)
  await expect(silver.locator('path[stroke-dasharray]')).toHaveCount(0)
  await page.getByRole('button', { name: 'Exibição', exact: true }).click()
  await page.getByRole('checkbox', { name: /Em construção/ }).check()
  await page.keyboard.press('Escape')
  // Ipiranga ↔ Vila Prudente e Jardim Colonial ↔ Jacu-Pêssego, em obras.
  await expect(silver.locator('path[stroke-dasharray="12 10"]')).toHaveCount(2)
  await expect(silver.locator('path[opacity]:not([stroke-dasharray])')).toHaveCount(1)
  const panel = await openLine(page, /^15 Prata/)
  await expect(panel).toContainText('11 em operação · 7 previstas')
  await expect(panel).toContainText('Vila Prudente ↔ Jardim Colonial')
})

test('Paulista e Consolação são estações distintas ligadas por transferência a pé', async ({ page }, testInfo) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Diagrama', exact: true }).click()
  await expect(page.locator('svg [data-transfers] line')).toHaveCount(2)
  const panel = await openLine(page, /^4 Amarela/)
  await expect(panel).toContainText('11 em operação · 2 previstas')
  if (testInfo.project.name !== 'desktop') await page.getByRole('button', { name: 'Ver detalhes', exact: true }).click()
  const paulista = panel.getByRole('button', { name: 'Ver estação Paulista', exact: true })
  await expect(paulista).toContainText('2')
  await expect(panel.getByRole('button', { name: 'Ver estação Consolação', exact: true })).toHaveCount(0)
  await paulista.click()
  await expect(panel.getByRole('heading', { name: 'Paulista', exact: true })).toBeVisible()
  await expect(panel).toContainText('Transferência a pé')
  await panel.getByRole('button', { name: /Estação Consolação/ }).click()
  await expect(panel.getByRole('heading', { name: 'Consolação', exact: true })).toBeVisible()
  await expect(panel.getByRole('button', { name: /2.*Verde/ })).toBeVisible()
  await page.screenshot({ path: testInfo.outputPath('paulista-consolacao.png') })
})

test('nomes padrão: baldeações reais e terminais, sem ligações só previstas', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Diagrama', exact: true }).click()
  const labels = page.locator('[data-station-labels] text')
  await expect(labels.filter({ hasText: /^Tucuruvi$/ })).toHaveCount(1)
  await expect(labels.filter({ hasText: /^Sé$/ })).toHaveCount(1)
  // Oscar Freire só vira baldeação com a futura Linha 16.
  await expect(labels.filter({ hasText: /^Oscar Freire$/ })).toHaveCount(0)
})

test('painel informa a data dos dados', async ({ page }, testInfo) => {
  await page.goto('/')
  const panel = await openLine(page, /^1 Azul/)
  if (testInfo.project.name !== 'desktop') await page.getByRole('button', { name: 'Ver detalhes', exact: true }).click()
  await expect(panel).toContainText(/Dados da rede revisados em \d{2}\/\d{2}\/\d{4}/)
})

test('painel lista as notícias da linha, buscadas no Metrô CPTM', async ({ page }, testInfo) => {
  const asked: string[] = []
  await page.route(/\/wp-json\/wp\/v2\/posts/, (route) => {
    const url = new URL(route.request().url())
    asked.push(`${url.hostname} ${url.searchParams.get('categories')}`)
    // Formato da API do WordPress; a Linha 6 é a categoria 7 do site.
    if (url.searchParams.get('categories') !== '7') return route.fulfill({ status: 403, body: 'Forbidden' })
    return route.fulfill({
      headers: { 'access-control-allow-origin': '*' },
      json: [
        { id: 1, date: '2026-11-21T09:30:00', link: 'https://www.metrocptm.com.br/noticia-de-exemplo/', title: { rendered: 'Notícia de exemplo da Linha 6 &#8211; teste' } },
        { id: 2, date: '2026-11-20T09:30:00', link: 'https://exemplo.com/x', title: { rendered: 'Link de fora não aparece' } },
      ],
    })
  })
  await page.goto('/')
  const panel = await openLine(page, /^6 Laranja/)
  if (testInfo.project.name !== 'desktop') await page.getByRole('button', { name: 'Ver detalhes', exact: true }).click()
  const news = panel.getByRole('region', { name: 'Notícias da linha' })
  const headline = news.getByRole('link', { name: /Notícia de exemplo da Linha 6 – teste/ })
  await expect(headline).toHaveAttribute('href', 'https://www.metrocptm.com.br/noticia-de-exemplo/')
  await expect(headline).toContainText('21/11/2026')
  await expect(news).toContainText('Fonte: Metrô CPTM')
  await expect(news.getByRole('link', { name: /Link de fora/ })).toHaveCount(0)
  await expect(news.getByRole('link', { name: /Mais notícias no Metrô CPTM/ })).toHaveAttribute('href', 'https://www.metrocptm.com.br/category/linha-6/')
  expect(asked).toEqual(['www.metrocptm.com.br 7'])
  await expect(news.getByRole('link', { name: /Discussão no SkyscraperCity/ })).toHaveAttribute('href', /^https:\/\/www\.skyscrapercity\.com\/threads\/.+\.841116\/$/)
  await page.screenshot({ path: testInfo.outputPath('noticias.png') })

  // Site recusa (ou está fora do ar): tenta o endereço de reserva e fica só com os links.
  await page.keyboard.press('Escape')
  const other = await openLine(page, /^1 Azul/)
  if (testInfo.project.name !== 'desktop') await page.getByRole('button', { name: 'Ver detalhes', exact: true }).click()
  await expect(other.getByRole('link', { name: /Ler no Metrô CPTM/ })).toHaveAttribute('href', 'https://www.metrocptm.com.br/category/linha-1/')
  await expect.poll(() => asked).toEqual(['www.metrocptm.com.br 7', 'www.metrocptm.com.br 2', 'metrocptm.com.br 2'])
  await expect(other.getByRole('region', { name: 'Notícias da linha' }).getByRole('listitem')).toHaveCount(0)
  // Linha sem tópico conferido no fórum: busca restrita ao SkyscraperCity.
  await expect(other.getByRole('link', { name: /Buscar no SkyscraperCity/ })).toHaveAttribute('href', /^https:\/\/www\.google\.com\/search\?q=site%3Askyscrapercity\.com/)
})

test('aba Obras mostra situação, previsão e fonte de cada obra', async ({ page }, testInfo) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Obras', exact: true }).click()
  const panel = page.getByRole('dialog')
  await expect(panel.getByRole('heading', { name: 'Obras', exact: true })).toBeVisible()
  await expect(panel).toContainText(/\d+ obras acompanhadas\. Fontes conferidas em \d{2}\/\d{2}\/\d{4}/)
  if (testInfo.project.name !== 'desktop') await page.getByRole('button', { name: 'Ver detalhes', exact: true }).click()
  const rodoanel = panel.getByRole('article', { name: 'Rodoanel Norte' })
  await expect(rodoanel).toContainText('Rodovia · Grande São Paulo (SP)')
  await expect(rodoanel).toContainText(/Em obra|Concluída|Parada/)
  const sources = rodoanel.getByRole('link', { name: /^Fonte: / })
  await expect(sources.first()).toHaveAttribute('href', /^https:\/\//)
  await expect(sources.first()).toHaveAttribute('target', '_blank')
  expect(await panel.getByRole('article').count()).toBeGreaterThanOrEqual(5)
  await page.screenshot({ path: testInfo.outputPath('obras.png') })
  // Abrir uma linha troca o painel; Esc fecha.
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
})

test('linhas que dividem um trecho são desenhadas lado a lado', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: 'Diagrama', exact: true }).click()
  const path = (name: string) => page.locator('svg').getByRole('button', { name, exact: true }).locator('path[opacity]').first().getAttribute('d')
  const red = await path('Linha Linha 3–Vermelha')
  const coral = await path('Linha Linha 11–Coral')
  // A Linha 3 passa por Corinthians–Itaquera no ponto da estação; a 11 corre ao lado.
  expect(red).toContain('1321.20,440')
  expect(coral).not.toContain('1321.20,440')
  expect(coral).toContain('445.10')
})
