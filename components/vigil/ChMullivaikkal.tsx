'use client'

import { useEffect, useRef, useState } from 'react'
import { useLang } from '@/context/LanguageContext'
import { mvScenes } from '@/data/narrative'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { useScrub } from '@/hooks/useScrub'
import { clearOrdeal, setOrdeal } from '@/lib/ordeal'
import { clearPresence, setPresence } from '@/lib/presence'
import { proximity } from '@/hooks/usePresence'
import ChapterOpen from './ChapterOpen'
import ChapterEnd from './ChapterEnd'
import styles from './MullivaikkalScenery.module.css'
import { GlShore } from './gl/lazy'
import type { Film } from './gl/shore/world'
import KanjiBowl from './KanjiBowl'
import { Spoken, Weighed } from './Voice'

const labels = {
  fr: ['La terre se referme', 'Le refuge', 'Sous les obus', 'Les vies', 'Le partage', 'Le silence', 'Le bilan inachevé', 'Nommer', 'La trace', 'Le souvenir'],
  en: ['The land closes in', 'The refuge', 'Under the shells', 'The lives', 'Sharing', 'The silence', 'The unfinished count', 'Naming', 'The trace', 'Remembrance'],
  ta: ['சுருங்கும் நிலம்', 'அடைக்கலம்', 'எறிகணைகளின் கீழ்', 'உயிர்கள்', 'பகிர்வு', 'மௌனம்', 'முடிவுறாத கணக்கு', 'பெயரிடல்', 'தடயம்', 'நினைவு'],
}
/** The shot each passage is read against, in the scene's own numbering (gl/shore/world.ts): the refuge
    and the shelling are one passage now, read under the shelling (2), and the footprints (8) are not shown. */
const SHOT = [0, 2, 3, 4, 5, 6, 7, 9]

/** What the reader hears in each scene, 0..1: the sea all the way through, drawn almost to nothing for the silence; the guns only under the shells. */
const seaByScene = [0.5, 0.45, 0.8, 0.4, 0.4, 0.08, 0.4, 0.35, 0.4, 0.55]
const shellsByScene = [0, 0.2, 1, 0.3, 0, 0, 0, 0, 0, 0]
/** Reading height, as a share of the screen: the line the observer below watches. On a phone the film takes the top
    of the screen and the words are read under it: the line sits lower, or a passage is still the present one once it is under the picture. */
const reading = () => (window.innerWidth < 1024 ? 0.72 : 0.55)
const clamp = (n: number, max = 1) => (n < 0 ? 0 : n > max ? max : n)

/** Every scene is real document content. A sticky sea accompanies it; scrolling never hides the text. */
export default function ChMullivaikkal() {
  const { lang, locale } = useLang()
  const s = mvScenes[lang]
  const reduced = useReducedMotion()
  // what the scroll tells the camera: read by gl/GlShore on its own frames, never through React
  const film = useRef<Film>({ shot: 0, q: 0 })
  // where each passage starts in the sequence: read on the first scroll frame and again after a resize, never per frame
  const measured = useRef<{ reach: number; height: number; tops: number[] } | null>(null)
  // The reader's hand on the film. From how far the sequence has travelled and where the passages lie in it:
  // the passage at reading height, and how far through it the reader is.
  const track = useScrub<HTMLDivElement>({
    pinned: true,
    variable: false,
    onChange: (p) => {
      const el = track.current
      if (!el) return
      const m = (measured.current ??= (() => {
        const top = el.getBoundingClientRect().top
        return { reach: reading() * window.innerHeight, height: el.offsetHeight, tops: Array.from(el.querySelectorAll('article[data-scene]'), (a) => a.getBoundingClientRect().top - top) }
      })())
      // reading height can only ever cross this much of the sequence
      const lo = m.reach, hi = Math.max(lo + 1, m.height - window.innerHeight + m.reach)
      const y = lo + p * (hi - lo)
      let i = 0
      while (i < m.tops.length - 1 && m.tops[i + 1] <= y) i++
      const from = Math.max(m.tops[i], lo), to = Math.min(m.tops[i + 1] ?? m.height, hi)
      film.current.shot = SHOT[i]; film.current.q = to > from ? clamp((y - from) / (to - from)) : 1
    },
  })
  const chapterScene = useRef(0)
  const [active, setActive] = useState(0)
  const [visible, setVisible] = useState(false)
  // over the shore the reader's lamp and the gold dust go out (globals.css)
  useEffect(() => {
    document.documentElement.toggleAttribute('data-shore', visible)
    return () => document.documentElement.removeAttribute('data-shore')
  }, [visible])

  useEffect(() => {
    const el = track.current
    if (!el) return
    const key = Symbol('mullivaikkal')
    let raf = 0
    let inView = false
    // the sea and the guns follow the scroll through the whole sequence, and the scene sets how loud they are
    const sync = () => {
      raf = 0
      const near = reduced || !inView ? 0 : proximity(el)
      setPresence('sea', key, near * seaByScene[chapterScene.current])
      setPresence('shells', key, near * shellsByScene[chapterScene.current])
    }
    const onScroll = () => { if (inView && !raf) raf = requestAnimationFrame(sync) }
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        const index = Number((entry.target as HTMLElement).dataset.scene)
        setActive(index)
        chapterScene.current = index
        setOrdeal(key, reduced ? 0 : index === 2 ? 0.85 : index === 6 || index === 7 ? 0.5 : 0.15)
        sync()
      }
    // shortcut: the line is chosen once per mount, not again when a tablet is turned
    }, { rootMargin: `-${Math.round(reading() * 100)}% 0px -${Math.round((1 - reading()) * 100) - 1}% 0px`, threshold: 0 })
    el.querySelectorAll('article[data-scene]').forEach((scene) => observer.observe(scene))
    const bounds = new IntersectionObserver(([entry]) => {
      setVisible(entry.isIntersecting)
      inView = entry.isIntersecting
      if (inView) sync()
      else { clearOrdeal(key); clearPresence('sea', key); clearPresence('shells', key) }
    })
    bounds.observe(el)
    const remeasure = () => { measured.current = null }
    const sized = new ResizeObserver(remeasure)
    sized.observe(el)
    window.addEventListener('resize', remeasure)
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      observer.disconnect(); bounds.disconnect(); sized.disconnect()
      window.removeEventListener('resize', remeasure)
      window.removeEventListener('scroll', onScroll); window.removeEventListener('resize', onScroll)
      if (raf) cancelAnimationFrame(raf)
      clearOrdeal(key); clearPresence('sea', key); clearPresence('shells', key)
    }
  }, [reduced])

  // one line per shot in SHOT. The refuge leads into the shelling as its first sentence; the legal
  // qualification that stood under "Naming" is said once, with the method, above the credits.
  const passages = [s.sand, s.shells, s.namesLine, s.kanji, s.silence, s.countLabel, s.naming, s.dayLine]
  const leading = ['', s.zone, '', '', '', '', '', '']
  const supporting = ['', '', s.namesSub, '', s.silenceSub, s.countSource, '', s.daySub]

  return (
    <section id="mullivaikkal" suppressHydrationWarning className="relative bg-[rgb(var(--ch-void))]">
      <ChapterOpen id="mullivaikkal" lede={s.lede} />
      <div ref={track} className={`mv-sequence relative ${styles.sequence}`} data-quiet={reduced} data-visible={visible} data-chapter-scene={active}>
        <div className="mv-scenery pointer-events-none sticky top-0 h-[100svh] overflow-hidden">
          <div className={styles.seaFallback} aria-hidden="true" />
          <GlShore film={film} />
          <div className={styles.seaShade} aria-hidden="true" />
        </div>
        <div className="mv-passages relative mx-auto max-w-[1440px] px-6 sm:px-[9vw]">
          {passages.map((passage, i) => (
            <article key={i} id={`mv-scene-${i}`} data-scene={SHOT[i]} data-active={SHOT[i] === active} className="mv-passage relative grid min-h-[58svh] content-center py-12 lg:ml-[46%]">
              <p className="mb-6 flex items-center gap-4 font-mono text-[10px] uppercase tracking-[0.2em] text-ash"><span className="text-gold">{String(i + 1).padStart(2, '0')}<span className="text-ash"> / {passages.length}</span></span><span className="h-px w-8 bg-bone/25" />{labels[lang][SHOT[i]]}</p>
              {SHOT[i] === 6 && <Weighed className="mb-6"><span className="reveal fig-n block font-display text-[clamp(62px,8vw,112px)] font-light leading-none tracking-[-0.04em] text-ember">{new Intl.NumberFormat(locale).format(40000)} –<span className="block">{new Intl.NumberFormat(locale).format(70000)}</span></span><p className="reveal fig-l mt-3 text-base italic text-ash">{s.countSuffix}</p></Weighed>}
              {/* the scene behind the text now shows the bowl; this one is for readers who have the scene switched off */}
              {SHOT[i] === 4 && reduced && <div className="mb-8 lg:hidden"><KanjiBowl size={150} /></div>}
              {/* what came just before, said first and smaller: the refuge, before the shells */}
              {leading[i] && <p className="mb-6 max-w-[40ch] text-[clamp(17px,1.5vw,20px)] leading-[1.7] text-bone-dim">{leading[i]}</p>}
              <Spoken as="h3" text={passage} className={`lang-title max-w-[30ch] font-display font-light leading-[1.42] ${SHOT[i] === 7 ? 'text-[clamp(27px,3vw,42px)] text-ember' : 'text-[clamp(25px,2.5vw,35px)] text-bone'}`} />
              {supporting[i] && <p className="mt-7 max-w-[48ch] text-[16px] leading-[1.8] text-bone-dim">{supporting[i]}</p>}
              {SHOT[i] === 9 && <p className="mt-8 font-mono text-[11px] tracking-[0.2em] text-flame">18.05 · முள்ளிவாய்க்கால்</p>}
            </article>
          ))}
        </div>
      </div>
      <div className={styles.chapterEnd}><ChapterEnd id="mullivaikkal" /></div>
    </section>
  )
}
