import type { Lang } from './events'
import { fill } from './fill'
import * as events from './events'
import * as experience from './experience'
import * as historyChapters from './historyChapters'
import * as locations from './locations'
import * as narrative from './narrative'
import * as research from './research'
import * as soundCredits from './soundCredits'
import * as translations from './translations'

/* The page is built in French. The files in /data hold the three languages side by side, but only the French of
   them is in the page's own script (scripts/lang-loader.cjs): English and Tamil are each one chunk, fetched the
   first time a reader asks for that language and laid over the same objects. Nothing that reads `text[lang]`
   knows the difference, as long as `lang` only becomes a language once `loadLang` has resolved for it. */
const french: Record<string, unknown> = { events, experience, historyChapters, locations, narrative, research, soundCredits, translations }
const loaded: Partial<Record<Lang, Promise<void>>> = { fr: Promise.resolve() }

export function loadLang(lang: Lang): Promise<void> {
  return (loaded[lang] ??= (lang === 'ta' ? import('./lang/ta') : import('./lang/en'))
    .then((pack) => fill(french, pack.default, lang as 'en' | 'ta'))
    // a chunk that did not arrive may be asked for again
    .catch((error) => { delete loaded[lang]; throw error }))
}
