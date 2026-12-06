// Local browser test: override only the reviews feed and the retry for a synthetic review.
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')
const path = require('node:path')
const origin = 'http://banyubening.tumbass.localhost:5173'
const output = path.resolve(__dirname, '../../dicoding-capstone-ds/docs')
;(async () => {
  const browser = await chromium.launch({ channel: 'msedge' })
  try {
    const page = await browser.newPage()
    await page.goto(origin + '/login')
    await page.locator('input[type=email]').fill(process.env.DEMO_ADMIN_EMAIL)
    await page
      .locator('input[type=password]')
      .fill(process.env.DEMO_ADMIN_PASSWORD)
    await page.locator('button[type=submit]').click()
    await page.waitForURL((u) => !u.pathname.includes('login'))
    const item = {
      id: '11111111-2222-4333-8444-555555555555',
      aiStatus: 'failed',
      rating: 5,
      comment: 'Makanannya enak dan pelayanannya ramah.',
      tags: [],
      tableCode: 'DEMO-DS',
      createdAt: '2026-12-06T02:00:00Z',
      manualSentiment: null,
      effectiveSentiment: null,
      aiSentiment: null,
      aiNeedsReview: false,
    }
    await page.route(/\/api\/v1\/reviews(?:\?|$)/, (r) =>
      r.fulfill({
        json: { data: [item], meta: { page: 1, limit: 20, total: 1 } },
      }),
    )
    await page.route(
      '**/api/v1/reviews/' + item.id + '/retry-sentiment',
      (r) => {
        item.aiStatus = 'scored'
        item.aiSentiment = 'positive'
        item.effectiveSentiment = 'positive'
        item.aiConfidence = 0.95
        return r.fulfill({ json: { data: item } })
      },
    )
    await page.goto(origin + '/reviews')
    const card = page
      .locator('[data-slot="card"]')
      .filter({ hasText: 'DEMO-DS' })
      .last()
    await page.getByText('AI Gagal', { exact: true }).waitFor()
    const region = (await card.count())
      ? card
      : page
          .getByText('DEMO-DS', { exact: true })
          .locator('xpath=../../../../..')
    await region.screenshot({ path: path.join(output, 'sentimen-gagal.png') })
    await page.getByRole('button', { name: 'Ulangi AI' }).click()
    await page.getByText('Positif 95%', { exact: true }).waitFor()
    if (await page.getByRole('button', { name: 'Ulangi AI' }).count())
      throw Error('retry still visible')
    await region.screenshot({ path: path.join(output, 'sentimen-pulih.png') })
    console.log('PASS: AI Gagal -> Ulangi AI -> Positif 95%; retry hidden.')
  } finally {
    await browser.close()
  }
})().catch((e) => {
  console.error(e.message)
  process.exitCode = 1
})
