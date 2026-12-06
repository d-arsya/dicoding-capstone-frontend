const assert = require('node:assert/strict')
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright')

async function check() {
  const origin =
    process.env.FRONTEND_ORIGIN || 'http://banyubening.tumbass.localhost:5173'
  const launchOptions = process.env.BROWSER_CHANNEL
    ? { channel: process.env.BROWSER_CHANNEL }
    : {}
  const browser = await chromium.launch(launchOptions)
  try {
    const page = await browser.newPage()
    await page.goto(origin + '/login')
    await page.locator('input[type=email]').fill(process.env.DEMO_ADMIN_EMAIL)
    await page
      .locator('input[type=password]')
      .fill(process.env.DEMO_ADMIN_PASSWORD)
    await page.locator('button[type=submit]').click()
    await page.waitForURL((url) => !url.pathname.includes('login'))

    const responsePromise = page.waitForResponse((response) => {
      const pathname = new URL(response.url()).pathname
      return (
        pathname === '/api/v1/inventory/forecast' ||
        pathname === '/api/v1/inventory-forecast'
      )
    })

    await page.goto(
      origin + (process.env.FORECAST_PAGE || '/inventory/restock'),
    )
    const response = await responsePromise
    assert.equal(response.status(), 200)
    const { data } = await response.json()
    const displayedItems = data.items.slice(0, 12)
    const item =
      displayedItems.find((row) => row.weeklyTotal > 0) || displayedItems[0]
    assert.ok(item, 'Siapkan bahan aktif pada tenant uji')

    await page
      .getByText('Model ' + data.modelVersion, { exact: false })
      .first()
      .waitFor()

    const ingredientId = item.ingredientId || item.id
    const row = page.locator(`tr[data-ingredient-id="${ingredientId}"]`).first()
    await row.waitFor()

    const displayedPrediction = (
      await row.locator('[data-field="prediction"]').innerText()
    ).trim()
    const displayedSafety = (
      await row.locator('[data-field="safetyStock"]').innerText()
    ).trim()

    assert.equal(Number(displayedPrediction), item.weeklyTotal)
    assert.equal(Number(displayedSafety), item.safetyStock)

    console.log(
      JSON.stringify({
        status: response.status(),
        model: data.modelVersion,
        dates: data.dates,
        ingredientId,
        ingredient: item.name,
        weeklyTotal: item.weeklyTotal,
        safetyStock: item.safetyStock,
        displayedPrediction,
        displayedSafety,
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
