'use client'

import { useLang } from '@/context/LanguageContext'
import { useTheme } from '@/context/ThemeContext'
import type { Lang } from '@/data/events'

const LANGS: Lang[] = ['fr', 'en', 'ta']
/** what is printed on each (Tamil by its own letter, த) and what it is called aloud */
const SHORT: Record<Lang, string> = { fr: 'FR', en: 'EN', ta: 'த' }
const NAME: Record<Lang, string> = { fr: 'Français', en: 'English', ta: 'தமிழ்' }

/**
 * The three reading languages, as one row of pills: in the header, and on the
 * notice a first visit is given. Each button is as tall as `size` (a phone's
 * 44px in the header); the pill drawn in it is 32px, like the header's rounds.
 */
export default function LangSwitch({ size = 'h-8', className = '' }: { size?: string; className?: string }) {
  const { lang, setLang, t } = useLang()
  const paper = useTheme().theme === 'paper'
  return (
    <div role="group" aria-label={t('ui-language')} className={`flex ${className}`}>
      {LANGS.map((l) => (
        <button key={l} type="button" onClick={() => setLang(l)} aria-pressed={lang === l} aria-label={NAME[l]} lang={l} className={`group grid place-items-center ${size}`}>
          <span className={`grid h-8 min-w-10 place-items-center rounded-full px-2.5 leading-none transition-colors ${
            // the Tamil letter is set a size up from the Latin pairs so that the three stand at the same height,
            // and lifted by its tail's worth: த hangs under the line the capitals sit on
            // (the letter-spacing leaves its space after the last letter: the indent puts the pair back in the middle)
            l === 'ta' ? 'pb-[3px] font-tamil text-[13px] font-medium' : 'indent-[0.1em] font-mono text-[12px] tracking-[0.1em]'
          } ${lang === l ? (paper ? 'bg-[rgb(var(--flag-yellow))] text-bone' : 'bg-bone text-night') : 'text-ash group-hover:bg-bone/10 group-hover:text-bone'}`}>
            {SHORT[l]}
          </span>
        </button>
      ))}
    </div>
  )
}
