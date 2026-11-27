'use client'

import { Fragment, useRef, type CSSProperties } from 'react'
import { useLang } from '@/context/LanguageContext'
import { events } from '@/data/events'
import { experience } from '@/data/experience'
import { vigil } from '@/data/narrative'
import { useReveal } from '@/hooks/useReveal'
import { usePresence } from '@/hooks/usePresence'
import { useScrub } from '@/hooks/useScrub'
import { rand, sfx } from '@/lib/sfx'
import Air from './Air'
import ChapterOpen from './ChapterOpen'
import ChapterEnd from './ChapterEnd'
import { GlBallot } from './gl/lazy'
import type { Slip } from './gl/GlBallot'
import { ChBody, Caption, Prose } from './blocks'
import s from './Promesse.module.css'

const vars = (v: Record<string, number>) => v as CSSProperties

// One slip per hand: where it is held before it comes down (in slip-widths
// left or right of the slot, in slip-heights above it), how it is tilted
// (degrees), and when and how long its gesture is along the pinned scroll.
// Uneven on purpose — people do not vote in step — and never two at once.
// No meaning in how many there are: enough to read as "many", few enough for
// each to be seen.
const SLIPS: Slip[] = [
  [-0.9, 3.4, -14, 0.03, 0.085], [0.7, 3.7, 11, 0.125, 0.07], [-0.3, 3.2, 6, 0.2, 0.09],
  [1.0, 3.5, 16, 0.31, 0.07], [-1.1, 3.6, -9, 0.385, 0.1], [0.4, 3.3, -15, 0.5, 0.07],
  [-0.6, 3.7, 12, 0.575, 0.08], [0.9, 3.4, 8, 0.665, 0.075], [-0.2, 3.6, -6, 0.755, 0.1],
]
const RULES = 9

// The ballot box, in a 240 × 300 drawing: a wooden box seen a little from
// above, its lid cut in two along the slot (y = 155) so that a slip goes down
// between the far half and the near one.
const LID_FAR = 'M52 140H188L200.5 155H39.5Z'
const LID_NEAR = 'M39.5 155H200.5L213 170H27Z'
const Wood = ({ d, fill }: { d: string; fill: string }) => <><path d={d} fill={fill} /><path d={d} filter="url(#vote-grain)" /></>

// Chapter IV — the promise: Vaddukoddai 1976, a text written down, then a vote.
export default function ChPromesse() {
  const placeRef = usePresence<HTMLElement>('hall', 1)
  const { lang, t } = useLang()
  const v = vigil[lang]
  const ref = useReveal()
  const vaddukoddai = events[6] // 14 May 1976 — Vaddukoddai Resolution

  // What is written stays written: the sheet follows the furthest point the
  // reader has reached (--w), not where they are now (--p), which CSS alone
  // cannot remember.
  const written = useRef(0)
  const sheet = useScrub<HTMLDivElement>({
    onChange: (p) => {
      if (p <= written.current) return
      written.current = p
      sheet.current?.style.setProperty('--w', p.toFixed(3))
    },
  })
  // the same scroll, for the box as a thing in the room (gl/GlBallot), which CSS cannot move
  const cast = useRef(1)
  const vote = useScrub<HTMLDivElement>({
    pinned: true,
    onChange: (p) => {
      // a slip is let go at three quarters of its own stretch (Promesse.module.css, --in): heard going in, never coming back out
      const was = cast.current
      if (p > was) SLIPS.forEach(([x, , , at, span]) => { const drop = at + span * 0.75; if (was < drop && p >= drop) sfx('page', { gain: 1.3, rate: rand(0.8, 1), pan: x * 0.3 }) })
      cast.current = p
    },
  })

  return (
    <section id="promesse" ref={placeRef} suppressHydrationWarning className={`relative bg-night ${s.room}`}>
      {/* the same grains as the archive, by day: dust in the light of a window */}
      <Air kind="motes" intensity={0.62} warmth={0.35} />
      <div className="relative z-[2]">
        <ChapterOpen id="promesse" lede={v.promesseLede} />
        <div ref={ref as React.RefObject<HTMLDivElement>}>
          <ChBody>
          <div className="mx-auto grid max-w-[1200px] items-start gap-12 lg:grid-cols-[1.05fr_1fr] lg:gap-x-20 lg:gap-y-16">
            <div ref={sheet} className={`reveal resolution-sheet ${s.sheet} px-7 py-12 sm:px-12 sm:py-16`}>
              <span aria-hidden="true" className={s.daylight} />
              <p className="font-mono text-[10px] uppercase tracking-[0.23em] text-gold">TULF · Vaddukoddai</p>
              <p className={`${s.date} mt-10 font-display text-[clamp(32px,4vw,58px)] font-light leading-none text-bone`}>
                {'14.05.1976'.split('').map((c, i) => <span key={i} className={s.ink} style={vars({ '--i': i })}>{c}</span>)}
              </p>
              <div className={`${s.rule} my-9 h-px w-16 bg-gold/50`} />
              <div className={s.ruled}>
                <span aria-hidden="true" className={s.lines}>
                  {Array.from({ length: RULES }, (_, i) => <span key={i} style={vars({ '--i': i })} />)}
                </span>
                <h3 className={`lang-title ${s.sentence} max-w-[16ch] font-display text-[clamp(27px,3vw,40px)] italic`}>
                  {experience.resolution[lang].split(' ').map((w, i) => (
                    <Fragment key={i}>{i ? ' ' : null}<span className={s.ink} style={vars({ '--i': i })}>{w}</span></Fragment>
                  ))}
                </h3>
              </div>
              <div aria-hidden="true" className={s.signature} />
              <p className="mt-8 font-mono text-[9px] uppercase tracking-[0.15em] text-ash">{experience.resolutionLabel[lang]}</p>
            </div>
            <div className="reveal d1 lg:pt-12">
              <Caption>{vaddukoddai.title[lang]}</Caption>
              <Prose><p className="drop-cap">{vaddukoddai.detail[lang]}</p></Prose>
            </div>
            {/* the vote of 1977, as a gesture: no count, no colour, no emblem */}
            <div ref={vote} aria-hidden="true" data-poll className={s.poll}>
            <div className={s.vote}>
              {/* the drawing: what stands in for the box (below) in reduced motion, in quiet reading and without WebGL */}
              {/* behind the slips: the ground's shadow, the far half of the lid and the dark of the slot */}
              <svg className={s.box} viewBox="0 0 240 300">
                <defs>
                  <linearGradient id="vote-top" x2="1" y2="0"><stop stopColor="#a48a64" /><stop offset="1" stopColor="#7c6748" /></linearGradient>
                  <linearGradient id="vote-edge" x2="1" y2="0"><stop stopColor="#8b7353" /><stop offset="1" stopColor="#5d4b35" /></linearGradient>
                  <linearGradient id="vote-front" x2="1" y2="1"><stop stopColor="#735d40" /><stop offset="1" stopColor="#3c2e1f" /></linearGradient>
                  <linearGradient id="vote-under" x2="0" y2="1"><stop stopOpacity=".55" /><stop offset="1" stopOpacity="0" /></linearGradient>
                  <linearGradient id="vote-iron" x2="1" y2="1"><stop stopColor="#a39f97" /><stop offset="1" stopColor="#4a4844" /></linearGradient>
                  <linearGradient id="vote-brass" x2="1" y2="1"><stop stopColor="#b09a5c" /><stop offset="1" stopColor="#5a4b27" /></linearGradient>
                  <radialGradient id="vote-shade"><stop stopOpacity=".85" /><stop offset=".6" stopOpacity=".6" /><stop offset="1" stopOpacity="0" /></radialGradient>
                  <radialGradient id="vote-table"><stop stopColor="#fff" stopOpacity=".13" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient>
                  {/* the grain of sawn planks: noise drawn out along the board, kept inside the shape it is laid on */}
                  <filter id="vote-grain" x="0" y="0" width="1" height="1" colorInterpolationFilters="sRGB">
                    <feTurbulence type="fractalNoise" baseFrequency="0.02 0.8" numOctaves="3" seed="7" />
                    <feColorMatrix values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1.25 0 0 0 -0.46" />
                    <feComposite in2="SourceGraphic" operator="in" />
                  </filter>
                </defs>
                {/* what it stands on: daylight on a table top, and the box's own shadow in it */}
                <ellipse cx="112" cy="282" rx="170" ry="22" fill="url(#vote-table)" />
                <ellipse cx="128" cy="281.5" rx="112" ry="8" fill="url(#vote-shade)" />
                <Wood d={LID_FAR} fill="url(#vote-top)" />
                <path d="M85.5 151H154.5L156 155H84Z" fill="#080604" />
                <path d="M85.5 151H154.5L154.9 152.3H85.1Z" fill="#3a2c1d" />
              </svg>
              {SLIPS.map(([x, up, tilt, at, span], i) => (
                <span key={i} className={s.slip} style={vars({ '--x': x, '--s': up, '--r': tilt, '--a': at, '--d': span })} />
              ))}
              {/* in front of them: the near half of the lid, its edge, three planks, the hasp and its padlock */}
              <svg className={s.box} viewBox="0 0 240 300">
                <Wood d={LID_NEAR} fill="url(#vote-top)" />
                <path d="M84 155H156" stroke="#c9b089" strokeWidth=".7" />
                <path d="M30 179H210V280H30Z" fill="url(#vote-front)" />
                {/* three planks, each from its own board: the grain does not run on from one to the next */}
                {[179, 213.5, 247.5].map((y, i) => (
                  <rect key={y} x={30 + i * 61} y={y} width="180" height={i < 2 ? 34.5 : 32.5} transform={`translate(${-i * 61})`} filter="url(#vote-grain)" />
                ))}
                <path d="M30 213.5H210V247.5H30Z" fillOpacity=".1" />
                <path d="M30 179H210V189H30Z" fill="url(#vote-under)" />
                <path d="M30 213.5H210M30 247.5H210" stroke="#000" strokeOpacity=".8" strokeWidth="1.1" />
                <path d="M30 214.4H210M30 248.4H210" stroke="#c4aa80" strokeOpacity=".4" strokeWidth=".6" />
                <Wood d="M27 170H213V179H27Z" fill="url(#vote-edge)" />
                <path d="M27 170.3H213" stroke="#d8c19a" strokeOpacity=".55" strokeWidth=".6" />
                {[196, 230.5, 264].map((y) => [36, 204].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.1" fill="#17110b" />))}
                <path d="M114 171.5h12v24a1.5 1.5 0 0 1-1.5 1.5h-9a1.5 1.5 0 0 1-1.5-1.5Z" fill="url(#vote-iron)" />
                <path d="M114 179H126" stroke="#000" strokeOpacity=".5" strokeWidth=".7" />
                <circle cx="120" cy="175" r=".9" fill="#2b2926" /><circle cx="120" cy="184" r=".9" fill="#2b2926" />
                <path d="M117.4 189.5h5.2v4.4h-5.2Z" fill="#0d0c0b" />
                <path d="M115.6 203V195.5a4.4 4.4 0 0 1 8.8 0V203" fill="none" stroke="url(#vote-iron)" strokeWidth="1.9" />
                <rect x="111.5" y="201" width="17" height="13" rx="1.8" fill="url(#vote-brass)" />
                <path d="M120 205.6a1.3 1.3 0 0 1 .6 2.45V210.6h-1.2V208.05a1.3 1.3 0 0 1 .6-2.45Z" fill="#1c160a" />
              </svg>
              <GlBallot progress={cast} slips={SLIPS} className={s.stage} />
            </div>
            {/* without scripts nothing is cast one by one: no track to cross */}
            <noscript><style>{'[data-poll]{height:auto!important}'}</style></noscript>
            </div>
            <div className={`reveal ${s.aside}`}>
              <p className="border-l border-gold/40 pl-6 text-xl italic leading-relaxed text-bone">{t('t3-quote')}</p>
              <p className="mt-4 pl-6 font-mono text-[9px] uppercase tracking-[0.13em] text-ash">{t('t3-author')} · {t('t3-role')}</p>
            </div>
          </div>
          </ChBody>
        </div>
      </div>
      <ChapterEnd id="promesse" />
    </section>
  )
}
