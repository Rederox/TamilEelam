'use client'

import { useEffect, useRef, useState, type FocusEvent } from 'react'
import { useLang } from '@/context/LanguageContext'
import { prologue } from '@/data/narrative'
import { ambienceCopy, useAmbience } from '@/hooks/useAmbience'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { usePresence } from '@/hooks/usePresence'
import { useScrub } from '@/hooks/useScrub'
import { prefersReducedMotion, scrollBehavior } from '@/lib/motion'
import { isOrdealAudioRunning } from '@/lib/ordealAudio'
import { GlDiaspora } from './gl/lazy'
import styles from './Prologue.module.css'

const copy = {
  fr: { enter: 'Entrer avec le son', hint: 'Casque conseillé · le son se coupe à tout moment, en haut de l’écran' },
  en: { enter: 'Enter with sound', hint: 'Headphones recommended · sound can be switched off at any time, top of the screen' },
  ta: { enter: 'ஒலியுடன் நுழையுங்கள்', hint: 'ஹெட்ஃபோன் பரிந்துரைக்கப்படுகிறது · ஒலியை எந்நேரமும் திரையின் மேலே நிறுத்தலாம்' },
}

export default function Prologue() {
  const placeRef = usePresence<HTMLElement>('night', 0.6)
  const { lang } = useLang()
  const p = prologue[lang]
  const c = copy[lang]
  const { failed, toggle } = useAmbience()
  // no sound in quiet reading or reduced motion: the door with sound is not offered at all
  const still = useReducedMotion()
  // The walk through the door needs JavaScript and a reader who has not asked
  // for stillness: the server, and the first render, send the plain screen.
  const [walk, setWalk] = useState(false)
  useEffect(() => setWalk(!prefersReducedMotion()), [still])
  const frame = useRef<HTMLDivElement>(null)
  // Measured on a ruler as long as the pin, written on the frame: the frame is
  // taller than the screen on a phone, so its own track would not end with the pin.
  // how far the reader has sent the lights: read by the shader every frame, never a render
  const journey = useRef(0)
  const run = useScrub<HTMLDivElement>({ pinned: true, rest: 0, onChange: (at) => { journey.current = at; frame.current?.style.setProperty('--p', at.toFixed(4)) } })

  // Held at the top of the screen, the frame does not move when the browser
  // scrolls a focused link into view: take the keyboard past the pin instead.
  const reveal = (e: FocusEvent<HTMLDivElement>) => {
    const held = e.currentTarget
    const track = held.parentElement
    const target = e.target.getBoundingClientRect()
    if (!walk || !track || target.bottom <= window.innerHeight || !e.target.matches(':focus-visible')) return
    const pin = track.offsetHeight - held.offsetHeight
    const top = track.getBoundingClientRect().top + window.scrollY + pin + target.bottom - held.getBoundingClientRect().top - window.innerHeight + 24
    window.scrollTo({ top, behavior: scrollBehavior() })
  }

  const enterWithSound = () => {
    // Asked of the audio itself, not of React state: on a double click the state
    // has not caught up yet, and a second toggle() would switch the sound back off.
    if (!isOrdealAudioRunning()) void toggle()
    const terre = document.getElementById('terre')
    terre?.scrollIntoView({ behavior: scrollBehavior() })
    // a link would carry the keyboard with it; a button has to do it by hand
    terre?.focus({ preventScroll: true })
  }

  return (
    <section id="prologue" ref={placeRef} className={styles.opening} data-walk={walk}>
      <div ref={run} aria-hidden="true" className={styles.run} />
      <div ref={frame} onFocus={reveal} className={styles.frame}>
        {/* the homeland, drawn in lamps; the reader's scroll sends them out across the dark */}
        <div aria-hidden="true" className={styles.sky}><GlDiaspora progress={journey} /></div>
        <div className={styles.copy}>
          {/* keyed by language: in another language the opening arrives again */}
          <div key={lang}>
            <p className={`${styles.whisper} ${styles.arrival} flex items-center gap-3 font-mono text-[9px] uppercase leading-relaxed tracking-[0.2em] text-ash sm:text-[10px]`}>
              <span aria-hidden="true" className="h-px w-7 shrink-0 bg-blood" />{p.whisper}
            </p>
            <h1 className={`lang-title font-display font-light ${styles.title} ${styles.arrival}`}>
              <span className={styles.titlePrelude}>{p.line1}</span>
              <em className={styles.absence}>{p.line2}</em>
            </h1>
          </div>
        </div>
        <div className={styles.foot}>
          <div className={styles.way}>
            <div className={styles.entries}>
              {!still && (
                <>
                  <button type="button" onClick={enterWithSound} aria-describedby="prologue-sound-hint" className={`text-left ${styles.enter}`}>
                    <span aria-hidden="true" className={styles.entryArrow}>↓</span>
                    <span className="font-mono text-[10px] uppercase tracking-[0.15em]">{c.enter}</span>
                  </button>
                  <p id="prologue-sound-hint" className={`font-mono text-[10px] uppercase leading-relaxed tracking-[0.14em] text-ash ${styles.soundHint}`}>{c.hint}</p>
                  {/* always in the page, empty until needed, so a screen reader hears it arrive */}
                  <p role="status" className={`text-[13px] text-ember ${styles.soundFailed}`}>{failed ? ambienceCopy[lang].failed : ''}</p>
                </>
              )}
              <a href="#terre" className={`group ${styles.enter} ${still ? '' : styles.enterQuiet}`}>
                <span aria-hidden="true" className={styles.entryArrow}>↓</span>
                <span className="font-mono text-[10px] uppercase tracking-[0.15em]">{p.enter}</span>
              </a>
            </div>
            <div className={styles.story}>
              <p className="text-[15px] leading-[1.8] text-bone-dim">{p.sub}</p>
              <a href="#sources" className="inline-flex min-h-11 items-center text-[13px] italic text-ash underline decoration-bone/20 underline-offset-4 transition-colors hover:text-bone">{p.sources}</a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
