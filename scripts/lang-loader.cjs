// A webpack loader for the text modules in /data (see next.config.js). They are written with the three languages
// side by side, which is how they are read and corrected; a reader only needs one. This loader gives the page two
// views of the same file, without the file changing:
//   import './events'           French only: every { fr, en, ta } keeps its `fr`, every tr(fr, en, ta) its first argument
//   import './events?lang=ta'   the same module with each of those replaced by its Tamil value alone
// data/fill.ts lays the second over the first when the reader asks for that language (data/lang.ts).
const ts = require('typescript')

const LANGS = ['fr', 'en', 'ta']
const nameOf = (property) => (property.name && (ts.isIdentifier(property.name) || ts.isStringLiteral(property.name)) ? property.name.text : null)

/** `source` as one language sees it: `lang` null keeps French in place, 'en' or 'ta' picks that value out. */
function view(source, lang, fileName = 'data.ts') {
  const file = ts.createSourceFile(fileName, source, ts.ScriptTarget.Latest, true)
  const edits = []
  const visit = (node) => {
    if (ts.isCallExpression(node) && ts.isIdentifier(node.expression) && node.expression.text === 'tr' && node.arguments.length === 3) {
      const args = node.arguments
      if (lang) edits.push([node.getStart(file), node.end, args[LANGS.indexOf(lang)].getText(file)])
      else edits.push([args[0].end, args[2].end, ''])
      return
    }
    if (ts.isObjectLiteralExpression(node) && node.properties.length === 3 && LANGS.every((l, i) => nameOf(node.properties[i]) === l)) {
      const [fr, , ta] = node.properties
      if (lang) {
        const picked = node.properties[LANGS.indexOf(lang)]
        // (parenthesised: a function or an object picked out of a literal must still be an expression where it lands)
        edits.push([node.getStart(file), node.end, ts.isShorthandPropertyAssignment(picked) ? lang : `(${picked.initializer.getText(file)})`])
      } else {
        edits.push([fr.end, ta.end, ''])
        ts.forEachChild(fr, visit)
      }
      return
    }
    ts.forEachChild(node, visit)
  }
  visit(file)
  let out = source
  for (const [from, to, text] of edits.sort((a, b) => b[0] - a[0])) out = out.slice(0, from) + text + out.slice(to)
  return out
}

module.exports = function langLoader(source) {
  const lang = new URLSearchParams(this.resourceQuery).get('lang')
  return view(source, lang === 'en' || lang === 'ta' ? lang : null, this.resourcePath)
}
module.exports.view = view
/** the modules this loader is set on: /data/<name>.ts */
module.exports.FILES = ['events', 'experience', 'historyChapters', 'locations', 'narrative', 'research', 'soundCredits', 'translations']
