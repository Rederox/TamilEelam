'use client'

import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { useLang } from '@/context/LanguageContext'
import { maaveerar } from '@/data/historyChapters'
import { researchCopy } from '@/data/research'
import { useScrub } from '@/hooks/useScrub'
import { rand, sfx } from '@/lib/sfx'
import s from './MaaveerarLamps.module.css'

// the stylesheet holds the scene on screen under this condition; anywhere else it passes by
const HOLD = '(scripting: enabled) and (min-height: 600px)'

const n = (v: number, digits = 3) => +v.toFixed(digits)
// a fixed sequence, not Math.random: the server and the browser must lay out the same ground
const dice = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646

// Each row is drawn at STEP of the one before it. The six nearest are lamps one
// can tell apart; the five beyond are points. HALF is how far the ground runs
// to either side, in gaps of the nearest row; LEAN keeps any column from
// running straight up the middle of the frame.
const STEP = 0.72, ROWS = 6, FAR_ROWS = 5, HALF = 3.4, LEAN = 0.38
// the evening, along the walk. First the three minutes every 27 November keeps: the bell (18:05), the
// silence (18:06, from SILENCE), the flame (18:07, from FLAME). Then the lighting: the reader's lamp, a
// while alone, then the wave, then the far rows rising together between BAND and BAND + 0.25. Once all
// of it burns (NAMED), one line.
const SILENCE = 0.09, FLAME = 0.19, ALONE = 0.21, WAVE = 0.31, REACH = 0.4, BAND = 0.58, NAMED = 0.86
/** which line is on screen at `q`: the three minutes, nothing during the wave, then the last one */
const lineAt = (q: number) => (q < SILENCE ? 0 : q < FLAME ? 1 : q < WAVE ? 2 : q > NAMED ? 3 : -1)

// How late a lamp catches: its distance from the first one, by rows away and by
// width across, and a little of its own. A circle spreading, never a line.
const when = (r: () => number, row: number, x: number, own: number) =>
  n(WAVE + REACH * Math.hypot(row / (ROWS + FAR_ROWS - 1), ((x - LEAN) / HALF) * 0.5) + (r() - 0.5) * own)

type Light = { x: number; s: number; t: number; d: number; o: number }
type Lamp = Light & { row: number; first: boolean }

const LAMPS: Lamp[] = (() => {
  const r = dice(27)
  const out: Lamp[] = []
  // the far rows first, so that a nearer lamp is painted over the ones behind it
  for (let row = ROWS - 1; row >= 0; row--) {
    const depth = STEP ** row
    const reach = Math.ceil(HALF / depth)
    for (let c = -reach; c <= reach; c++) {
      const first = row === 0 && c === 0
      // set down by hand: no two gaps alike, no row quite straight
      const x = (c + LEAN + (first ? 0 : (r() - 0.5) * 0.46)) * depth
      const size = depth * (first ? 1 : 0.88 + r() * 0.24)
      const t = first ? ALONE : when(r, row, x, 0.07)
      const d = n(3.4 + r() * 3.6, 1), o = n(-r() * 6, 1)
      if (Math.abs(x) <= HALF + 0.3) out.push({ x: n(x), s: n(size), t, d, o, row, first })
    }
  }
  return out
})()

// The five rows beyond: one strip of points each, all inside one band.
const FAR = (() => {
  const r = dice(1807)
  return Array.from({ length: FAR_ROWS }, (_, k) => {
    const j = FAR_ROWS - 1 - k
    return { s: n(STEP ** (ROWS + j)), bx: n(r(), 2), by: n(r(), 2), dim: n(0.74 - j * 0.08, 2) }
  })
})()

// A glory lily, simply: six petals swept back like a flame, the stamens
// spread under them, a length of stem. Drawn head up around 0 0.
const turn = (x: number, y: number, deg: number, k = 1) => {
  const a = (deg * Math.PI) / 180
  return `${n((x * Math.cos(a) - y * Math.sin(a)) * k, 1)} ${n((x * Math.sin(a) + y * Math.cos(a)) * k, 1)}`
}
const PETALS: [number, number, number, number][] = [[-58, 44, 7, -5], [-34, 51, 7.5, 4], [-12, 55, 8, -4], [9, 54, 8, 5], [31, 50, 7.5, -4], [55, 45, 7, 5]]
const petals = (k: number) =>
  PETALS.map(([a, len, w, curl]) => {
    const p = (x: number, y: number) => turn(x, y, a, k)
    return `M0 0Q${p(-w, -len * 0.35)} ${p(-w * 0.55, -len * 0.7)}Q${p(-w * 0.15 + curl * 0.5, -len * 0.92)} ${p(curl, -len)}Q${p(w * 0.5 + curl * 0.6, -len * 0.9)} ${p(w * 0.6, -len * 0.68)}Q${p(w, -len * 0.33)} 0 0Z`
  }).join('')
const PETAL = petals(1)
const HEART = petals(0.4)
const STAMENS = [105, 130, 158, 202, 230, 255].map((a) => `M0 0Q${turn(4, -13, a)} ${turn(0, -24, a)}M${turn(-3.2, -24.6, a)}L${turn(3.2, -23.4, a)}`).join('')
// each lies beside a lamp of the nearest rows and is seen by its light
const beside = (row: number, c: number) => LAMPS.find((l) => l.row === row && Math.abs(l.x / STEP ** row - LEAN - c) < 0.2)!
const LILIES = [
  { by: beside(0, 0), dx: -0.36, lean: -66 },
  { by: beside(0, -1), dx: -0.34, lean: 74 },
  { by: beside(1, 1), dx: -0.26, lean: -82 },
].map(({ by, dx, lean }) => ({ x: n(by.x + dx * by.s), s: n(by.s * 1.03), t: by.t + 0.01, lean }))

// Palmyras on the skyline: a straight trunk, a round head of stiff fans.
const TREES = ([[70, 22], [96, 31], [250, 18], [410, 26], [432, 35], [452, 21], [640, 16], [790, 29], [815, 20], [980, 32], [1004, 24], [1130, 19]] as const).map(([x, h]) => {
  const head = Array.from({ length: 16 }, (_, i) => turn(0, i % 2 ? -h * 0.1 : -h * 0.27, i * 22.5).split(' ').map((v, axis) => n(+v + (axis ? 50 - h : x), 1)).join(' ')).join('L')
  return `M${x - 0.7} 50V${50 - h}h1.4V50ZM${head}Z`
}).join('')

const vars = (v: Record<string, string | number>) => v as CSSProperties
const clamp01 = (v: number) => (v < 0 ? 0 : v > 1 ? 1 : v)

// Everything that catches, in the order it is drawn, and the order it catches in.
const WHEN = [...LAMPS, ...LILIES].map((l) => l.t)
const ORDER = WHEN.map((_, i) => i).sort((a, b) => WHEN[a] - WHEN[b])
type Scene = { lights: Element[]; lit: number; lines: Element[]; line: number; q: number; dusk: HTMLElement; glow: HTMLElement; band: HTMLElement; ground: HTMLElement }

/**
 * An evocation of the evening of 27 November: a ground where lamps are being
 * lit. Lamps only — no stone, no portrait, no emblem — and their number says
 * nothing: it is how many the frame holds.
 *
 * The reader's scroll is the evening. The bell, the minute of silence (the
 * rain itself is held back: `onSilence`), then the lamp at their feet, then
 * from hand to hand outward until the far rows are a band at the horizon;
 * then nothing moves but the nearest flames. The markup is the lit ground: without
 * scripting, in quiet reading and in reduced motion, that is what stays.
 *
 * No custom property carries the walk: it would restyle every lamp on every
 * frame. Only the lamps whose moment is crossed are touched, and three washes.
 */
export default function MaaveerarLamps({ onSilence }: { onSilence?: (silent: boolean) => void }) {
  const { lang } = useLang()
  const [held, setHeld] = useState(true)
  const scene = useRef<Scene | null>(null)
  const caught = useRef(0)
  const ref = useScrub<HTMLDivElement>({
    pinned: held,
    rest: 1,
    variable: false,
    onChange: (p) => {
      const node = ref.current
      if (!node) return
      const part = (name: string) => node.getElementsByClassName(name)[0] as HTMLElement
      const sc = (scene.current ??= { lights: Array.from(node.querySelectorAll('[data-l]')), lit: ORDER.length, lines: Array.from(node.querySelectorAll('[data-line]')), line: 3, q: 1, dusk: part(s.dusk), glow: part(s.glow), band: part(s.band), ground: part(s.ground) })
      // passing by (no pin): the nearest row is the last to come into view, so
      // the lighting waits for it and is done before the horizon leaves
      const q = held ? p : clamp01((p - 0.4) * 3.6)
      // the bell, on the reader's first step into the evening; the silence, for as long as its minute is on screen
      if (sc.q <= 0.012 && q > 0.012) sfx('bell', { from: 0.05, length: 6, gain: 1.3, fadeOut: 2.5 })
      sc.q = q
      const line = lineAt(q)
      if (line !== sc.line) {
        if ((line === 1) !== (sc.line === 1)) onSilence?.(line === 1)
        sc.line = line
        sc.lines.forEach((el, i) => el.toggleAttribute('data-on', i === line))
      }
      // the first is struck; the others catch one after another, a breath each, softer as the rows recede.
      // Many lit in one frame (a fast hand) are spread over the next moments, at most six, never two closer than 60ms.
      let at = Math.max(0, (caught.current - performance.now()) / 1000), heard = 0
      while (sc.lit < ORDER.length && WHEN[ORDER[sc.lit]] <= q) {
        if (sc.lit === 0) sfx('match', { length: 2.2, gain: 1.6, fadeOut: 0.8 })
        else if (heard < 6) { heard++; sfx('ignite', { at, gain: rand(0.6, 1.4) / (1 + sc.lit / 25), rate: rand(0.85, 1.15), pan: rand(-0.6, 0.6) }); at += rand(0.06, 0.14) }
        sc.lights[ORDER[sc.lit++]].removeAttribute('data-out')
      }
      if (heard) caught.current = performance.now() + at * 1000
      while (sc.lit > 0 && WHEN[ORDER[sc.lit - 1]] > q) sc.lights[ORDER[--sc.lit]].setAttribute('data-out', '')
      sc.dusk.style.opacity = (1 - q * 0.82).toFixed(3)
      sc.glow.style.opacity = clamp01((q - 0.5) * 2.4).toFixed(3)
      sc.band.style.opacity = clamp01((q - BAND) * 4).toFixed(3)
      // the reader's last steps towards it: everything opens out from the horizon
      sc.ground.style.transform = `scale(${(0.94 + q * 0.06).toFixed(4)})`
    },
  })

  useEffect(() => {
    const node = ref.current
    if (!node) return
    const hold = window.matchMedia(HOLD)
    const fit = () => setHeld(hold.matches)
    fit()
    let visible = false
    const sync = () => { node.dataset.running = String(visible && !document.hidden) }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() })
    observer.observe(node)
    hold.addEventListener('change', fit)
    document.addEventListener('visibilitychange', sync)
    return () => { observer.disconnect(); hold.removeEventListener('change', fit); document.removeEventListener('visibilitychange', sync) }
  }, [ref])

  return (
    <div ref={ref} className={s.track}>
      <figure className={s.stage}>
        <figcaption className={`${s.label} font-mono text-[9px] uppercase tracking-[0.22em] text-gold`}>03 · {researchCopy.illustration[lang]}</figcaption>
        {/* the evening, said: one line at a time over the sky. As written here, the last one, with the ground lit. */}
        <div className={s.lines}>
          {maaveerar.evening.map((e) => (
            <p key={e.at} data-line="" className={s.line}>
              <span className="block font-mono text-[11px] tracking-[0.3em] text-gold">{e.at}</span>
              <span className="lang-title mt-3 block font-display text-[clamp(24px,3.4vw,44px)] font-light leading-tight text-bone">{e.text[lang]}</span>
            </p>
          ))}
          <p data-line="" data-on="" className={`${s.line} lang-title mx-auto max-w-[24ch] font-display text-[clamp(22px,3vw,40px)] font-light italic leading-[1.3] text-bone`}>{maaveerar.named[lang]}</p>
        </div>
        <div className={s.scene} aria-hidden="true">
          <span className={s.dusk} />
          <span className={s.glow} />
          <svg viewBox="0 0 1200 50" preserveAspectRatio="xMidYMax slice" className={s.trees}><path d={TREES} /></svg>
          <div className={s.ground}>
            <div className={s.band}>
              {FAR.map((f, i) => <span key={i} className={s.far} style={vars({ '--s': f.s, '--bx': f.bx, '--by': f.by, opacity: f.dim })} />)}
            </div>
            {LAMPS.map((l, i) => (
              <span
                key={i}
                data-l=""
                className={`${s.lamp}${l.row < 2 ? ` ${s.near}` : l.row > 2 ? ` ${s.small}` : ''}${l.row ? '' : ` ${s.front}`}${l.first ? ` ${s.first}` : ''}${Math.abs(l.x) > 1.9 ? ` ${s.wide}` : ''}`}
                style={vars(l.row < 2 ? { '--x': l.x, '--s': l.s, '--d': `${l.d}s`, '--o': `${l.o}s` } : { '--x': l.x, '--s': l.s })}
              ><span /></span>
            ))}
            {LILIES.map((f, i) => (
              <svg key={i} viewBox="-80 -80 160 160" data-l="" className={s.lily} style={vars({ '--x': f.x, '--s': f.s })}>
                <g transform={`rotate(${f.lean})`}>
                  <path className={s.stem} d="M0 2Q5 34 -8 72" />
                  <path className={s.stamen} d={STAMENS} />
                  <path className={s.petal} d={PETAL} />
                  <path className={s.heart} d={HEART} />
                </g>
              </svg>
            ))}
          </div>
        </div>
      </figure>
    </div>
  )
}
