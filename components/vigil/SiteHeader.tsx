'use client'

import Image from 'next/image'
import { useLang } from '@/context/LanguageContext'
import { useTheme } from '@/context/ThemeContext'
import type { Lang } from '@/data/events'
import { ambienceCopy, useAmbience } from '@/hooks/useAmbience'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { scrollBehavior } from '@/lib/motion'

const LANGS: Lang[] = ['fr', 'en', 'ta']

const THEME_LABEL: Record<Lang, { toPaper: string; toVigil: string }> = {
  fr: { toPaper: 'Lire sur papier ancien', toVigil: 'Revenir à la veillée' },
  en: { toPaper: 'Read on aged paper', toVigil: 'Return to the vigil' },
  ta: { toPaper: 'பழைய தாளில் வாசிக்க', toVigil: 'விழிப்புக்குத் திரும்ப' },
}

export default function SiteHeader() {
  const { lang, setLang, t } = useLang()
  const { theme, toggle } = useTheme()
  const paper = theme === 'paper'
  const sound = useAmbience()
  // sound is silenced with everything else that moves (quiet reading, reduced motion)
  const still = useReducedMotion()
  const soundLabel = sound.failed ? ambienceCopy[lang].failed : sound.on ? ambienceCopy[lang].mute : ambienceCopy[lang].sound

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-[80] flex items-center justify-between bg-gradient-to-b from-night via-night/85 to-transparent px-4 pb-9 pt-4 sm:px-7">
      <a
        href="#prologue"
        aria-label={t('ui-top')}
        onClick={(e) => {
          e.preventDefault()
          window.scrollTo({ top: 0, behavior: scrollBehavior() })
        }}
        className="pointer-events-auto flex items-baseline gap-1.5 py-2 text-bone no-underline sm:gap-3"
      >
        {/* the homeland and the chenkaanthal, the same drawing as the tab's icon; decorative, the link is already named.
            Not under 375px: the wordmark and the controls already fill that width. */}
        <Image src="/logo.png" alt="" width={36} height={36} className="hidden h-6 w-6 shrink-0 self-center min-[375px]:block min-[414px]:h-7 min-[414px]:w-7 sm:h-9 sm:w-9" />
        <span className="font-tamil text-[17px] font-semibold text-flame min-[380px]:text-[19px]">தமிழீழம்</span>
        <span className="hidden font-mono text-[9px] uppercase tracking-[0.32em] text-ash sm:block">{t('brand-sub')}</span>
      </a>
      {/* One capsule for the three things a reader may change: the sound, the sheet, the language. Each button keeps a
          44px touch target on a phone; what is drawn inside it (the round, the pill) is smaller. */}
      <div className="pointer-events-auto flex items-center rounded-full border border-bone/15 bg-night/80 px-1 shadow-[0_4px_24px_rgb(0_0_0/0.35)]">
        {/* the ambience can be switched from anywhere, not only where it was offered */}
        {!still && (
          <button type="button" onClick={sound.toggle} aria-pressed={sound.on} title={soundLabel} aria-label={soundLabel} className="group grid h-11 w-10 place-items-center sm:h-10">
            <span className={`grid h-8 w-8 place-items-center rounded-full transition-colors group-hover:bg-bone/10 ${sound.failed ? 'text-ember' : sound.on ? 'bg-flame/15 text-flame' : 'text-ash group-hover:text-bone'}`}>
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M11 5 6 9H2.5v6H6l5 4V5Z" />
                {sound.on ? <path d="M15.5 8.5a5 5 0 0 1 0 7M18.8 5.2a9.6 9.6 0 0 1 0 13.6" /> : <path d="m16 9.5 5 5m0-5-5 5" />}
              </svg>
            </span>
          </button>
        )}
        <button
          type="button"
          onClick={toggle}
          aria-pressed={paper}
          title={paper ? THEME_LABEL[lang].toVigil : THEME_LABEL[lang].toPaper}
          aria-label={paper ? THEME_LABEL[lang].toVigil : THEME_LABEL[lang].toPaper}
          className="group grid h-11 w-10 place-items-center sm:h-10"
        >
          <span className="grid h-8 w-8 place-items-center rounded-full text-ash transition-colors group-hover:bg-bone/10 group-hover:text-bone">
            {/* an agal vilakku, the clay lamp of every Tamil threshold: alight for the vigil, at rest on the paper */}
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 13.5h18c0 3.4-3.9 5.5-9 5.5s-9-2.1-9-5.5Z" />
              <path d="M9.5 21h5" />
              {!paper && <path d="M12 3c1.9 2.2 2.8 3.7 2.8 5.2a2.8 2.8 0 0 1-5.6 0C9.2 6.7 10.1 5.2 12 3Z" className="fill-flame stroke-flame" />}
            </svg>
          </span>
        </button>

        <span aria-hidden="true" className="mx-1 h-5 w-px bg-bone/15" />

        <div className="flex" role="group" aria-label={t('ui-language')}>
          {LANGS.map((l) => (
            <button key={l} type="button" onClick={() => setLang(l)} aria-pressed={lang === l} lang={l} className="group grid h-11 place-items-center px-0.5 sm:h-10">
              <span className={`rounded-full px-2.5 py-1.5 font-mono text-[11px] leading-none tracking-[0.1em] transition-colors ${
                lang === l ? (paper ? 'bg-[rgb(var(--flag-yellow))] text-bone' : 'bg-bone text-night') : 'text-ash group-hover:bg-bone/10 group-hover:text-bone'
              }`}>
                {l.toUpperCase()}
              </span>
            </button>
          ))}
        </div>
      </div>
    </header>
  )
}
