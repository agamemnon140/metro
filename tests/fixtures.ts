import { test as base, expect } from '@playwright/test'

// Nenhum teste fala com o site de notícias de verdade. O teste do feed
// registra a própria resposta, que tem precedência sobre este bloqueio.
export const test = base.extend<{ noRealNews: void }>({
  noRealNews: [async ({ page }, use) => {
    await page.route(/\/wp-json\//, (route) => route.abort())
    await use()
  }, { auto: true }],
})

export { expect }
export type { Page } from '@playwright/test'
