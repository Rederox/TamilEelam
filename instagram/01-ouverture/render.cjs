const { chromium } = require('playwright'); const path = require('path')
;(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1350 }, deviceScaleFactor: 1 })
  await p.goto('file://' + path.join(__dirname, 'slides.html')); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(300)
  for (const i of [1, 2, 3, 4]) await p.locator('#s' + i).screenshot({ path: path.join(__dirname, `ouverture-${i}.png`) })
  await b.close()
})()
