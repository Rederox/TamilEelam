// The card a link to the vigil is shown with (app/opengraph-image.png): the opening screen itself, 1200 × 630,
// without what only a reader can use (the controls, the chapter rail, the two doors).
//   npm run build && npx next start -p 3111 &     then     node scripts/share-card.cjs [http://localhost:3111]
const path = require('path')
const { chromium } = require('playwright')

const url = process.argv[2] || 'http://localhost:3111'
const out = path.join(__dirname, '..', 'app', 'opengraph-image.png')

;(async () => {
  const browser = await chromium.launch()
  const context = await browser.newContext({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 })
  // the first-visit notice would stand in front of the screen
  await context.addInitScript(() => { try { localStorage.setItem('vigil-sound-notice', '1') } catch {} })
  const page = await context.newPage()
  await page.goto(url, { waitUntil: 'load' })
  await page.waitForFunction(() => document.documentElement.dataset.loading !== 'true')
  await page.addStyleTag({ content: `
    header > div, nav, [class*="Prologue_foot"], nextjs-portal { display: none !important; }
    header > a > span:last-child { display: block !important; }
  ` })
  // the lamps of the homeland take a few seconds to come to rest
  await page.waitForTimeout(6000)
  await page.screenshot({ path: out })
  await browser.close()
  console.log(out)
})()
