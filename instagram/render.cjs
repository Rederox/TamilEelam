// Renders every <section data-out> of an HTML file to its PNG: node instagram/render.cjs [posts.html|ouvertures.html]
const page = process.argv[2] || 'posts.html'
const fs = require('fs'); const path = require('path'); const { chromium } = require('playwright')
;(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 2000 }, deviceScaleFactor: 1 })
  await p.goto('file://' + path.join(__dirname, page)); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400)
  const outs = await p.$$eval('section[data-out]', (s) => s.map((e) => e.dataset.out))
  for (const out of outs) {
    const file = path.join(__dirname, out); fs.mkdirSync(path.dirname(file), { recursive: true })
    await p.locator(`section[data-out="${out}"]`).screenshot({ path: file })
  }
  // the shared last slide closes every carousel
  if (page === 'ouvertures.html') for (const dir of ['a-refuse', 'b-dates', 'c-loin', 'd-langues']) {
    const n = outs.filter((o) => o.startsWith(`ouvertures/${dir}/`) && /-\d\.png$/.test(o)).length
    fs.copyFileSync(path.join(__dirname, 'assets/cta.png'), path.join(__dirname, 'ouvertures', dir, `${dir[0]}-${n + 1}.png`))
  }
  if (page === 'posts.html') for (const dir of ['02-terre', '03-feu', '04-juillet', '05-mullivaikkal', '06-diaspora']) {
    const n = outs.filter((o) => o.startsWith(`${dir}/`) && /-\d\.png$/.test(o)).length
    fs.copyFileSync(path.join(__dirname, 'assets/cta.png'), path.join(__dirname, dir, `${dir.slice(3)}-${n + 1}.png`))
  }
  await b.close(); console.log(outs.length, 'images')
})()
