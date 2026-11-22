// Screenshots of chosen chapters on a matrix of devices and engines, with overflow and error checks and one contact sheet per device.
// Requires Playwright (chromium, webkit, firefox), as scripts/check-loading.cjs does. BASE=http://localhost:3000/ by default.
// node scripts/device-shots.cjs <outDir> <ids,comma> [devices,comma|all] [langs,comma] [ks,comma] [paper|rm|quiet]
// e.g. node scripts/device-shots.cjs out/a feu,promesse iphone,android,ipad,laptop fr,ta 0.1,0.5,0.9
const pw = require('playwright')
const sharp = require('sharp')
const fs = require('fs')
const BASE = process.env.BASE || 'http://localhost:3000/'
const DEVICES = {
  se: ['webkit', 375, 667, true], iphone: ['webkit', 390, 844, true], android: ['chromium', 360, 740, true], pixel: ['chromium', 412, 915, true],
  land: ['webkit', 844, 390, true], ipad: ['webkit', 820, 1180, true], ipadland: ['webkit', 1180, 820, true],
  laptop: ['chromium', 1366, 768, false], desktop: ['chromium', 1440, 900, false], wide: ['chromium', 1920, 1080, false], firefox: ['firefox', 1440, 900, false], safari: ['webkit', 1440, 900, false],
}
;(async () => {
  const [out, idsArg, devArg = 'iphone,desktop', langArg = 'fr', kArg = '0.1,0.5,0.9', mode = ''] = process.argv.slice(2)
  fs.mkdirSync(out, { recursive: true })
  const names = devArg === 'all' ? Object.keys(DEVICES) : devArg.split(',')
  const browsers = {}
  for (const name of names) {
    const [engine, width, height, mobile] = DEVICES[name]
    const browser = (browsers[engine] ??= await pw[engine].launch())
    const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: mobile ? 2 : 1, hasTouch: mobile, ...(engine === 'firefox' ? {} : { isMobile: mobile }), reducedMotion: mode === 'rm' ? 'reduce' : 'no-preference' })
    const page = await context.newPage()
    const errors = []
    page.on('pageerror', (e) => errors.push('pageerror: ' + e.message.slice(0, 200)))
    page.on('console', (m) => { if (m.type() === 'error') errors.push('console: ' + m.text().slice(0, 200)) })
    await page.goto(BASE + (mode === 'paper' ? '?theme=paper' : ''), { waitUntil: 'load' })
    await page.waitForFunction(() => document.documentElement.dataset.loading !== 'true', null, { timeout: 15000 }).catch(() => {})
    await page.waitForTimeout(2500)
    if (mode === 'quiet') await page.evaluate(() => { document.documentElement.dataset.reading = 'quiet'; window.dispatchEvent(new Event('vigil-reading-change')) })
    const problems = []
    for (const lang of langArg.split(',')) {
      await page.evaluate((l) => [...document.querySelectorAll('header [role=group] button')].find((x) => x.textContent.trim() === l.toUpperCase())?.click(), lang)
      await page.waitForTimeout(900)
      const files = []
      for (const id of idsArg.split(',')) for (const k of kArg.split(',').map(Number)) {
        const ok = await page.evaluate(([id, k]) => { const s = document.getElementById(id); if (!s) return false; scrollTo({ top: s.getBoundingClientRect().top + scrollY + Math.max(0, s.offsetHeight - innerHeight) * k, behavior: 'instant' }); return true }, [id, k])
        if (!ok) { problems.push(`no #${id}`); continue }
        await page.waitForTimeout(1500)
        const over = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
        if (over > 0) problems.push(`${lang} ${id}@${k}: horizontal overflow ${over}px`)
        const f = `${out}/${name}-${lang}${mode ? '-' + mode : ''}-${id}-${k}.jpg`
        await page.screenshot({ path: f, type: 'jpeg', quality: 72 }); files.push(f)
      }
      // one sheet per device and language, in the order printed
      const land = width > height
      const t = await Promise.all(files.map((f) => sharp(f).resize(land ? { width: 520 } : { height: 520 }).toBuffer({ resolveWithObject: true })))
      if (t.length) {
        const w = t[0].info.width, h = t[0].info.height, cols = Math.min(t.length, land ? 3 : 6), sheet = `${out}/sheet-${name}-${lang}${mode ? '-' + mode : ''}.jpg`
        await sharp({ create: { width: cols * (w + 6), height: Math.ceil(t.length / cols) * (h + 6), channels: 3, background: '#666' } }).composite(t.map((x, i) => ({ input: x.data, left: (i % cols) * (w + 6), top: Math.floor(i / cols) * (h + 6) }))).jpeg({ quality: 80 }).toFile(sheet)
        console.log(`${sheet}  (${cols} per row: ${files.map((f) => f.split('/').pop().replace('.jpg', '')).join(' | ')})`)
      }
    }
    console.log(name, `${engine} ${width}x${height}`, JSON.stringify({ problems, errors: [...new Set(errors)].slice(0, 6) }))
    await context.close()
  }
  for (const b of Object.values(browsers)) await b.close()
})().catch((e) => { console.error(e); process.exitCode = 1 })
