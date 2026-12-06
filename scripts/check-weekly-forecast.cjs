const assert = require('node:assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')

async function check() {
  const origin = 'http://banyubening.tumbass.localhost:5173'
  const browser = await chromium.launch({ channel: 'msedge' })
  try {
    const page = await browser.newPage()
    await page.goto(origin + '/login')
    await page.locator('input[type=email]').fill(process.env.DEMO_ADMIN_EMAIL)
    await page
      .locator('input[type=password]')
      .fill(process.env.DEMO_ADMIN_PASSWORD)
    await page.locator('button[type=submit]').click()
    await page.waitForURL((url) => !url.pathname.includes('login'))
    const responsePromise = page.waitForResponse(
      (response) =>
        new URL(response.url()).pathname === '/api/v1/inventory-forecast',
    )
    await page.goto(origin + (process.env.FORECAST_PAGE || '/inventory/restock'))
    const response = await responsePromise
    assert.equal(response.status(), 200)
    const { data } = await response.json()
    const item = data.items.find((row) => row.weeklyTotal !== null)
    assert.ok(item, 'Siapkan riwayat pemakaian pada tenant uji')
    await page
      .getByText('Model ' + data.modelVersion, { exact: false })
      .first()
      .waitFor()
    const cells = page
      .getByRole('row')
      .filter({
        has: page.getByRole('cell', { name: item.name, exact: true }),
      })
      .getByRole('cell')
    const displayed = await cells.nth(1).innerText()
    const value = item.weeklyTotal.toLocaleString('id-ID', {
      maximumFractionDigits: 12,
    })
    assert.equal(displayed.split(' ')[0], value)
    console.log(
      JSON.stringify({
        status: response.status(),
        model: data.modelVersion,
        dates: data.dates,
        ingredient: item.name,
        weeklyTotal: item.weeklyTotal,
        displayed,
      }),
    )
  } finally {
    await browser.close()
  }
}

check().catch((error) => {
  console.error(error.message)
  process.exitCode = 1
})
