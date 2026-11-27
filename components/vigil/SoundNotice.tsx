'use client'

import { useEffect, useRef, useState } from 'react'
import { useLang } from '@/context/LanguageContext'
import LangSwitch from './LangSwitch'
import { useAmbience } from '@/hooks/useAmbience'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { isOrdealAudioRunning } from '@/lib/ordealAudio'

const KEY = 'vigil-sound-notice'

const copy = {
  fr: {
    title: 'Avant d’entrer',
    text: 'Ce récit contient des effets sonores. Pour une meilleure immersion, mettez votre casque et réglez le volume à votre convenance.',
    yes: 'Activer le son',
    no: 'Continuer sans le son',
    note: 'Le son se coupe à tout moment, en haut de l’écran.',
  },
  en: {
    title: 'Before you enter',
    text: 'This story contains sound effects. For a deeper immersion, put on your headphones and set the volume to what suits you.',
    yes: 'Turn the sound on',
    no: 'Continue without sound',
    note: 'Sound can be switched off at any time, at the top of the screen.',
  },
  ta: {
    title: 'நுழையும் முன்',
    text: 'இந்தக் கதையில் ஒலி விளைவுகள் உள்ளன. ஆழ்ந்த அனுபவத்திற்கு ஹெட்ஃபோன் அணிந்து, ஒலியளவை உங்களுக்கு ஏற்றவாறு அமைத்துக்கொள்ளுங்கள்.',
    yes: 'ஒலியை இயக்கு',
    no: 'ஒலியின்றித் தொடர',
    note: 'ஒலியை எந்நேரமும் திரையின் மேலே நிறுத்தலாம்.',
  },
}

/**
 * Said once, to a reader who has never been here, before any sound: put your
 * headphones on, set your own volume. It is the reader's click on it that
 * starts the sound (a browser allows nothing else), or their refusal that
 * leaves the page silent. Not shown where sound is not offered at all
 * (reduced motion), nor again once it has been answered.
 */
export default function SoundNotice() {
  const { lang } = useLang()
  const c = copy[lang]
  const still = useReducedMotion()
  const { toggle } = useAmbience()
  const [open, setOpen] = useState(false)
  const yes = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (still) return
    try { if (localStorage.getItem(KEY)) return } catch { return /* no storage: it would come back at every visit */ }
    // after the loading screen, never over it
    const show = () => { if (!isOrdealAudioRunning()) setOpen(true) }
    if (document.documentElement.dataset.loading !== 'true') show()
    else window.addEventListener('vigil-ready', show, { once: true })
    return () => window.removeEventListener('vigil-ready', show)
  }, [still])

  const close = () => {
    setOpen(false)
    try { localStorage.setItem(KEY, '1') } catch { /* it will simply be said again */ }
  }

  useEffect(() => {
    if (!open) return
    yes.current?.focus({ preventScroll: true })
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close() }
    // the reader found the sound by themselves (the opening's own button, the header): nothing left to say
    const onAudio = () => { if (isOrdealAudioRunning()) close() }
    window.addEventListener('keydown', onKey)
    window.addEventListener('vigil-audio-change', onAudio)
    return () => { window.removeEventListener('keydown', onKey); window.removeEventListener('vigil-audio-change', onAudio) }
  }, [open])

  if (!open || still) return null
  return (
    <div className="fixed inset-0 z-[90] grid place-items-center bg-night/75 px-6" onClick={close}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sound-notice-title"
        aria-describedby="sound-notice-text"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[420px] rounded-2xl border border-bone/15 bg-night-2 p-7 text-center shadow-[0_20px_80px_rgb(0_0_0/0.6)] sm:p-9"
      >
        {/* the first thing a reader may need is their own language: the same three as the header's, here before anything is read */}
        <LangSwitch className="mx-auto mb-7 w-fit rounded-full border border-bone/15 p-1" />
        <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className="mx-auto text-flame">
          <path d="M4 14v-2a8 8 0 0 1 16 0v2" />
          <path d="M4 14h2.5a1 1 0 0 1 1 1v4a1 1 0 0 1-1 1H6a2 2 0 0 1-2-2v-4ZM20 14h-2.5a1 1 0 0 0-1 1v4a1 1 0 0 0 1 1h.5a2 2 0 0 0 2-2v-4Z" />
        </svg>
        <p id="sound-notice-title" className="mt-5 font-mono text-[10px] uppercase tracking-[0.22em] text-gold">{c.title}</p>
        {/* Tamil words are long: a little smaller there, so that none has to be cut in two */}
        <p id="sound-notice-text" className={`lang-title mt-4 font-display font-light leading-[1.45] text-bone ${lang === 'ta' ? 'text-[16px] sm:text-[18px]' : 'text-[clamp(19px,2.2vw,23px)]'}`}>{c.text}</p>
        <div className="mt-8 flex flex-col gap-2">
          <button
            ref={yes}
            type="button"
            // the audio is asked of the click itself; the notice closes when it answers (or stays shut if it cannot)
            onClick={() => { close(); if (!isOrdealAudioRunning()) void toggle() }}
            className="min-h-11 rounded-full bg-flame px-6 font-mono text-[11px] uppercase tracking-[0.16em] text-night transition-opacity hover:opacity-90"
          >
            {c.yes}
          </button>
          <button type="button" onClick={close} className="min-h-11 rounded-full px-6 font-mono text-[11px] uppercase tracking-[0.16em] text-ash transition-colors hover:text-bone">
            {c.no}
          </button>
        </div>
        <p className="mt-5 text-[13px] italic leading-relaxed text-ash">{c.note}</p>
      </div>
    </div>
  )
}
