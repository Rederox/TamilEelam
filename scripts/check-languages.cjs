// The texts of /data are split by language when the page is built (scripts/lang-loader.cjs, data/fill.ts).
// This checks that nothing is lost on the way: for each module, the French view with the English and the Tamil
// laid back over it must be exactly the module as it is written. Run before every build (package.json).
const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const ts = require('typescript')
const { view, FILES } = require('./lang-loader.cjs')

const run = (source) => {
  const module = { exports: {} }
  new Function('exports', 'require', 'module', ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 } }).outputText)(module.exports, require, module)
  return module.exports
}
const { fill } = run(fs.readFileSync(path.join(__dirname, '../data/fill.ts'), 'utf8'))
/** how many { fr } there are under `node`, and how many of them still carry another language */
const count = (node, tally = { texts: 0, left: 0 }) => {
  if (!node || typeof node !== 'object') return tally
  if ('fr' in node) { tally.texts++; if ('en' in node || 'ta' in node) tally.left++; return tally }
  for (const child of Object.values(node)) count(child, tally)
  return tally
}
// (functions are compared by their text: each view is its own evaluation of the module)
const plain = (value) => JSON.parse(JSON.stringify(value, (_, v) => (typeof v === 'function' ? String(v) : v)))

let texts = 0, bytes = 0, french = 0
for (const name of FILES) {
  const source = fs.readFileSync(path.join(__dirname, `../data/${name}.ts`), 'utf8')
  const whole = run(source), page = run(view(source, null))
  const { texts: n, left } = count(page)
  assert(n > 0, `${name}: no { fr, en, ta } found`)
  assert.equal(left, 0, `${name}: ${left} text(s) still carry English or Tamil in the page's script`)
  assert.equal(count(whole).texts, n, `${name}: a text is written in a form the loader does not see (fr, en, ta in that order, or tr(fr, en, ta))`)
  for (const lang of ['en', 'ta']) fill(page, run(view(source, lang)), lang)
  assert.deepEqual(plain(page), plain(whole), `${name}: the three languages do not come back as written`)
  texts += n; bytes += Buffer.byteLength(source); french += Buffer.byteLength(view(source, null))
}
console.log(`languages: ${texts} texts in ${FILES.length} modules come back as written; the page's script carries ${Math.round(french / 1024)} of their ${Math.round(bytes / 1024)} KiB`)
