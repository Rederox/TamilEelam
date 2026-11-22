/** Lays one language over the French the page was built with: wherever `target` holds a `{ fr }`, the matching
    value of `pack` becomes its `lang`. `pack` is the same module seen through scripts/lang-loader.cjs, so the two
    have the same shape; everything that is not text is left alone. */
export function fill(target: unknown, pack: unknown, lang: 'en' | 'ta'): void {
  if (!target || typeof target !== 'object' || !pack || typeof pack !== 'object') return
  for (const key of Object.keys(target)) {
    const child = (target as Record<string, unknown>)[key]
    if (!child || typeof child !== 'object') continue
    const given = (pack as Record<string, unknown>)[key]
    if ('fr' in child) (child as Record<string, unknown>)[lang] = given
    else fill(child, given, lang)
  }
}
