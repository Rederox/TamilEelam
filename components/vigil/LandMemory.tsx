'use client'

import { useEffect, useId, useRef, useState, type CSSProperties } from 'react'
import { useLang } from '@/context/LanguageContext'
import { researchCopy } from '@/data/research'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { useScrub } from '@/hooks/useScrub'
import s from './LandMemory.module.css'
import { Spoken } from './Voice'

const text = {
  fr: { line: 'Avant les dates, il y avait des vies.', sub: 'Une langue à la maison. Un chemin familier. Une terre que l’on appelait la sienne.' },
  en: { line: 'Before the dates, there were lives.', sub: 'A language at home. A familiar path. A land people called their own.' },
  ta: { line: 'தேதிகளுக்கு முன், வாழ்வுகள் இருந்தன.', sub: 'வீட்டில் ஒரு மொழி. பழகிய ஒரு பாதை. தமதென அழைத்த ஒரு நிலம்.' },
}

// when nothing moves the walk is over: the sun down, the lamp lit. The stylesheet's --p is the same number
const REST = 1
// the stylesheet holds the scene on screen under this condition; anywhere else it passes by
const HOLD = '(scripting: enabled) and (min-height: 600px)'

const n = (v: number, digits = 1) => +v.toFixed(digits)
// a fixed sequence, not Math.random: the server and the browser must draw the same trees
const dice = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
const star = (cx: number, cy: number, tips: number, from: number, to: number, outer: number, inner: number) =>
  Array.from({ length: tips * 2 + 1 }, (_, i) => {
    const a = ((from + ((to - from) * i) / (tips * 2)) * Math.PI) / 180
    const r = i % 2 ? outer : inner
    return `${n(cx + Math.sin(a) * r)} ${n(cy - Math.cos(a) * r)}`
  }).join('L')

// Palmyra (Borassus flabellifer), drawn from the tree and not as a sign for "palm". A leaf is a rigid
// pleated fan as wide as a door on a stalk as long again, cut halfway down into pointed fingers; some
// thirty of them make a head as round as a ball; the oldest hang dead in a skirt under it; the trunk is
// straight, ringed with leaf scars, thicker at the foot.
/** One leaf, stalk foot at the origin, pointing up. `spread`: half its opening in degrees; `cut`: how deep the fingers go (1 = to the tip). */
const leaf = (r: () => number, stalk: number, radius: number, spread: number, fingers: number, cut: number, ragged = 0) => {
  const at = (deg: number, len: number) => `${n(Math.sin((deg * Math.PI) / 180) * len)} ${n(-stalk - Math.cos((deg * Math.PI) / 180) * len)}`
  let blade = '', ribs = ''
  for (let i = 0; i <= fingers; i++) {
    const deg = -spread + (2 * spread * i) / fingers
    // the middle fingers are the longest: the fan is an egg, not a half-wheel
    const len = radius * (0.72 + 0.28 * Math.cos((deg / spread) * 1.25)) * (1 - ragged * r())
    blade += `L${at(deg, len)}`
    // the pleats, drawn only over the outer half of the blade: from the stalk they would make a wheel
    ribs += `M${at(deg, len * 0.5)}L${at(deg, len * 0.93)}`
    if (i < fingers) blade += `L${at(deg + spread / fingers, len * (1 - cut * (0.8 + 0.4 * r())))}`
  }
  return { blade: `M-1.3 0L-1.9 ${-stalk}${blade}L1.9 ${-stalk}L1.3 0Z`, ribs }
}
const cast = dice(41)
// seen flat on, seen from the side (narrower, longer), and dead: folded shut and hanging
const LEAF = [leaf(cast, 40, 30, 100, 20, 0.34), leaf(cast, 42, 34, 52, 12, 0.3), leaf(cast, 14, 46, 22, 7, 0.36, 0.3)]
const FAR_PALM = `M-1.5 0L-1.2 -100H1.2L1.5 0ZM-8 -98L-5 -82L-2 -93L1 -80L4 -92L8 -98ZM${star(0, -102, 13, 0, 360, 22, 13)}Z`
/** A trunk that is not a pole: a flared foot, a slow bend, bark that is not smooth. Returns its outline, its rings, and where its head is. */
const trunk = (r: () => number, h: number, bend: number) => {
  const base = h * 0.024, top = h * 0.015
  const left: string[] = [], right: string[] = []
  let rings = ''
  const steps = Math.max(12, Math.round(h / 9))
  for (let i = 0; i <= steps; i++) {
    const t = i / steps, y = -h * t
    const x = bend * Math.sin(t * Math.PI * 0.5) ** 2
    // thicker again under the head, where the old leaf bases have not fallen yet
    const w = top + (base - top) * (1 - t) ** 1.4 + base * 0.9 * Math.exp(-t * 26) + base * 0.5 * Math.exp(-(1 - t) * 22) + (r() - 0.5) * base * 0.16
    left.push(`${n(x - w)} ${n(y)}`); right.push(`${n(x + w)} ${n(y)}`)
    // a scar where each leaf fell: closer together near the head, never evenly spaced
    if (i && i < steps && r() > 0.25) rings += `M${n(x - w * 0.9)} ${n(y + (r() - 0.5) * 4)}q${n(w * 0.9)} ${n(w * 0.36)} ${n(w * 1.8)} 0`
  }
  return { d: `M${left.join('L')}L${right.reverse().join('L')}Z`, rings, head: n(bend) }
}

type Frond = { a: number; s: number; f: number; kind: number; d: number; t: number; front: boolean; wind: boolean }
type Tree = { x: number; y: number; h: number; lean: number; k: number; trunk: ReturnType<typeof trunk>; fronds: Frond[] }
/** A head of leaves, back to front: the skirt of dead ones, the leaves behind, the leaves in front. `full`: 0..1, how many. */
const crown = (r: () => number, full: number): Frond[] => {
  const out: Frond[] = []
  const add = (count: number, from: number, to: number, kind: (a: number) => number, size: number, front: boolean) => {
    for (let i = 0; i < count; i++) {
      const a = from + ((to - from) * (i + 0.5)) / count + (r() - 0.5) * ((to - from) / count) * 0.9
      // every other leaf in front moves in the wind: enough for the eye, half the work for the page
      // a leaf turned away from the eye is narrower: that, and nothing else, is what makes the head a ball
      out.push({ a: n(a), s: n(size * (0.8 + r() * 0.42), 2), f: n(0.5 + r() * 0.5, 2), kind: kind(a), d: n(5.4 + r() * 4.2), t: n(r() * 9), front, wind: front && i % 2 === 0 })
    }
  }
  add(Math.round(4 + full * 4), 146, 214, () => 2, 0.9, false)
  add(Math.round(5 + full * 5), -138, 138, () => 1, 0.78, false)
  add(Math.round(8 + full * 6), -132, 132, (a) => (Math.abs(a) > 104 || r() < 0.18 ? 1 : 0), 1, true)
  // and the ones that point at the reader: short in the eye, they close the middle of the head
  add(Math.round(3 + full * 4), -160, 160, () => 0, 0.56, false)
  return out
}
const grove = (seed: number, spec: [number, number][], top: (x: number) => number, full: number, windy: boolean): Tree[] => {
  const r = dice(seed)
  return spec.map(([x, h]) => ({ x, y: n(top(x) + 4), h, lean: n((r() - 0.5) * 4), k: n(0.5 + h / 520, 2), trunk: trunk(r, h, (r() - 0.5) * h * 0.09), fronds: crown(r, full).map((f) => (windy ? f : { ...f, wind: false })) }))
}

// Every plane is drawn on the same 2400 × 600 strip, horizon at y = 392.
const midTop = (x: number) => 486 + 9 * Math.sin(x / 310 + 0.6) + 4 * Math.sin(x / 120)
const nearTop = (x: number) => 556 + 8 * Math.sin(x / 260) + 5 * Math.sin(x / 97 + 1)
const ground = (top: (x: number) => number) => {
  let d = 'M-20 640'
  for (let x = -20; x <= 2420; x += 40) d += `L${x} ${n(top(x))}`
  return `${d}V640Z`
}
const MID_GROUND = ground(midTop)
const NEAR_GROUND = ground(nearTop)
const MID_PALMS = grove(3, [[380, 150], [470, 172], [700, 150], [1010, 190], [1150, 188], [1600, 242], [1700, 204], [2050, 222]], midTop, 0.25, false)
// both stand right of the centre for the whole walk: the sky behind the words stays empty
const NEAR_PALMS = grove(5, [[1470, 478], [1900, 428]], nearTop, 1, true)
// a young palmyra has no trunk yet, only fans rising from the ground
const SAPLING: Frond[] = [-58, -27, 4, 31, 62].map((a, i) => ({ a, s: [0.8, 1, 1.12, 0.94, 0.76][i], f: [0.6, 0.85, 1, 0.8, 0.55][i], kind: i % 2, d: 6 + i, t: i * 1.7, front: true, wind: true }))
// one house, low under its eaves, a kitchen leaning on its side; nobody is drawn
const HOME = { x: 1250, y: n(midTop(1250) + 2) }
const HOUSE = 'M-23 1V-13H-31L-17 -28H17L31 -13L42 -9V-7H39V1Z'
// worn from where the reader stands, between two palms, to the door
const PATH = 'M1248 477C1236 490 1180 500 1140 525C1100 550 1070 580 1058 640H1120C1126 590 1150 556 1178 532C1206 508 1246 494 1253 477Z'
const FAR_PALMS: [number, number][] = [[60, 38], [135, 30], [160, 46], [300, 34], [420, 28], [455, 44], [470, 33], [610, 40], [760, 31], [790, 48], [905, 29], [1230, 36], [1262, 47], [1390, 30], [1560, 42], [1590, 29], [1612, 37], [1780, 45], [1990, 33], [2015, 41], [2200, 35], [2330, 44]]

// the lagoon: broken lines that lengthen toward the reader
const WATER = (() => {
  const r = dice(7)
  let d = ''
  for (let i = 0; i < 8; i++) {
    const y = n(408 + i * 8.5 + i * i * 0.5)
    for (let x = r() * 200 - 100; x < 2400; ) {
      const len = 60 + r() * 320
      d += `M${Math.round(x)} ${y}h${Math.round(len)}`
      x += len + 40 + r() * 260
    }
  }
  return d
})()
// the sun on the water, one broken stroke per row
const GLINTS = (() => {
  const r = dice(11)
  return Array.from({ length: 8 }, (_, i) => {
    const w = 26 + i * 13 + r() * 18
    return { d: `M${n(100 - w / 2 + (r() - 0.5) * 16)} ${4 + i * 10}h${n(w * 0.55)}m${n(w * 0.12)} 0h${n(w * 0.33)}`, t: n(2.6 + r() * 3), o: n(r() * 4) }
  })
})()

const blades = (seed: number, count: number, height: number) => {
  const r = dice(seed)
  let d = ''
  for (let i = 0; i < count; i++) {
    const x = (i - (count - 1) / 2) * 5 + r() * 3
    const lean = (r() - 0.5) * 46
    const h = height * (0.55 + r() * 0.45)
    d += `M${n(x - 1.6)} 0Q${n(x + lean * 0.25)} ${n(-h * 0.6)} ${n(x + lean)} ${n(-h)}Q${n(x + lean * 0.45)} ${n(-h * 0.5)} ${n(x + 1.8)} 0Z`
  }
  return d
}
const TUFTS = [blades(21, 6, 30), blades(22, 5, 36), blades(23, 7, 26)]
type Tuft = { kind: number; x: number; y: number; s: number; d: number; t: number }
const meadow = (seed: number, step: number, y: (x: number) => number, small: number, large: number): Tuft[] => {
  const r = dice(seed)
  const out: Tuft[] = []
  for (let x = 20; x < 2400; x += step * (0.6 + r() * 0.8))
    out.push({ kind: Math.floor(r() * 3), x: Math.round(x), y: n(y(x) + 3), s: n(small + r() * (large - small), 2), d: n(3.8 + r() * 3.4), t: n(r() * 7) })
  return out
}
const NEAR_GRASS = meadow(31, 105, nearTop, 0.8, 1.5)
const FORE_GRASS = meadow(32, 92, () => 604, 2.1, 3.5)

// how far each plane travels sideways and how far it rises, in % of its own strip
const TRAVEL: Record<string, [number, number]> = { far: [2.4, 0], mid: [8, 1.5], hearth: [8, 1.5], near: [16, 3], fore: [24, 6] }
const unit = (v: number) => Math.min(1, Math.max(0, v))
type Scene = { parts: (HTMLElement | SVGElement)[]; q: number; lamp: number }
/**
 * The scene at scroll position p, written on the dozen elements that change
 * and on nothing else: as an inherited --p, every frame restyled all 250 nodes
 * of the drawing (measured: 4 ms of style a frame on a desktop).
 * The stylesheet holds the same formulas on --p for the page without scripting.
 */
function paint(scene: Scene, p: number) {
  // the walk is over at three quarters of the scroll: after that the light is held
  const q = Math.min(1, p / 0.75)
  const lamp = n(unit((p - 0.5) * 3.6), 3)
  for (const el of scene.parts) {
    const part = el.dataset.part as string
    if (part === 'lamp') { if (lamp !== scene.lamp) el.style.opacity = String(lamp) }
    else if (q === scene.q) continue
    else if (TRAVEL[part]) el.style.transform = `translate3d(${n(-50 + (0.5 - q) * TRAVEL[part][0], 3)}%, ${n((1 - q) * TRAVEL[part][1], 3)}%, 0)`
    else if (part === 'sun') el.style.transform = `translate3d(-50%, ${n(q * 300 - 195, 2)}%, 0)`
    else el.style.opacity = String(n(part === 'day' ? 1 - q * 0.55 : part === 'glitter' ? unit(1.3 - q * 1.5) : q, 3))
  }
  scene.q = q
  scene.lamp = lamp
}

function Palm({ tree, id, lit }: { tree: Tree; id: string; lit?: boolean }) {
  return (
    <g transform={`translate(${tree.x} ${tree.y}) rotate(${tree.lean})`}>
      <path d={tree.trunk.d} />
      {/* near enough to be seen: the rings the fallen leaves left, caught by the last light */}
      {lit && <path d={tree.trunk.rings} className={s.bark} />}
      <g transform={`translate(${tree.trunk.head} ${-tree.h}) scale(${tree.k})`}>
        {/* the heart of the head: leaf bases and fruit, too dense to see through */}
        <ellipse rx="11" ry="17" cy="5" />
        <Fans fronds={tree.fronds} id={id} lit={lit} />
      </g>
    </g>
  )
}
function Fans({ fronds, id, lit }: { fronds: Frond[]; id: string; lit?: boolean }) {
  return <>{fronds.map((f, i) => {
    const leaf = <use href={`#${id}-leaf-${f.kind}`} />
    // the pleats of the living leaves in front, a hair lighter than the ink
    const ribs = lit && f.front && <use href={`#${id}-ribs-${f.kind}`} className={s.ribs} />
    // Only a leaf the wind moves needs its place as style, where the animation can reach it. The others,
    // some two hundred of them, are placed by a plain attribute: nothing for the style engine to resolve.
    return f.wind
      ? <g key={i} className={`${s.fan} ${s.frond}`} style={{ '--a': `${f.a}deg`, '--s': f.s, '--f': f.f, animationDuration: `${f.d}s`, animationDelay: `${-f.t}s` } as CSSProperties}>{leaf}{ribs}</g>
      : <g key={i} transform={`rotate(${f.a}) scale(${n(f.s * f.f, 2)} ${f.s})`}>{leaf}{ribs}</g>
  })}</>
}
function Grass({ tufts, id }: { tufts: Tuft[]; id: string }) {
  return <>{tufts.map((g, i) => (
    <use key={i} href={`#${id}-tuft-${g.kind}`} className={s.tuft} style={{ '--x': `${g.x}px`, '--y': `${g.y}px`, '--s': g.s, animationDuration: `${g.d}s`, animationDelay: `${-g.t}s` } as CSSProperties} />
  ))}</>
}

/**
 * An illustration of remembered landscape, explicitly distinguished from
 * documentary images: no identified place, no monument.
 *
 * The scroll is the reader's walk along a lagoon at the end of a day. Five
 * planes drift past at their own speed while the sun goes down behind the far
 * shore, and stops before the scroll does: the last quarter is the lamp, held.
 */
export default function LandMemory() {
  const { lang } = useLang()
  const c = text[lang]
  const id = useId()
  const still = useReducedMotion()
  const [held, setHeld] = useState(true)
  const scene = useRef<Scene | null>(null)
  const walking = useRef(0)
  const ref = useScrub<HTMLDivElement>({
    pinned: held,
    rest: REST,
    variable: false,
    onChange: (p) => {
      const root = ref.current
      if (!root) return
      paint((scene.current ??= { parts: Array.from(root.querySelectorAll<HTMLElement | SVGElement>('[data-part]')), q: -1, lamp: -1 }), p)
      // The wind waits while the reader walks and picks up where it was when
      // they stop: the step is theirs, and a frond turning inside a strip that
      // is travelling repaints the strip on every frame. Written twice a
      // gesture, not once a frame.
      if (!root.dataset.walking) root.dataset.walking = 'true'
      window.clearTimeout(walking.current)
      walking.current = window.setTimeout(() => { delete root.dataset.walking }, 200)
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
    return () => { observer.disconnect(); hold.removeEventListener('change', fit); document.removeEventListener('visibilitychange', sync); window.clearTimeout(walking.current) }
  }, [ref])

  return (
    <div ref={ref} className={`reveal ${s.track}`} data-still={still}>
      <figure className={s.stage}>
        <figcaption className={s.caption}>
          <span className="font-mono text-[9px] uppercase tracking-[0.22em] text-gold">01 · {researchCopy.illustration[lang]}</span>
          <Spoken text={c.line} className="lang-title mt-8 max-w-[17ch] font-display text-[clamp(30px,4.4vw,54px)] font-light leading-[1.15]" />
          <p className="mt-6 max-w-[34ch] text-lg italic leading-relaxed text-bone-dim">{c.sub}</p>
        </figcaption>

        <div className={s.land} aria-hidden="true">
          <span className={s.day} data-part="day" />
          <span className={s.dusk} data-part="dusk" />
          {/* the well ends at the horizon, so the sun sets behind the water */}
          <span className={s.well}><span className={s.sun} data-part="sun"><span className={s.glow} /><span className={s.blush} data-part="blush" /></span></span>
          {[s.flock, s.loner].map((flight, k) => (
            <svg key={flight} viewBox="0 0 90 40" className={flight} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
              {([[20, 27], [49, 12], [72, 25]] as const).slice(0, k ? 1 : 3).map(([x, y], i) => (
                <g key={i} transform={`translate(${x} ${y})`}><path className={s.wing} style={{ animationDelay: `${-i * 0.37}s` }} d="M-8 0Q-4 -5 0 0Q4 -5 8 0" /></g>
              ))}
            </svg>
          ))}

          <svg viewBox="0 0 2400 600" className={`${s.plane} ${s.far}`} data-part="far">
            <defs>
              {LEAF.map((l, i) => <path key={i} id={`${id}-leaf-${i}`} d={l.blade} />)}
              {LEAF.map((l, i) => <path key={i} id={`${id}-ribs-${i}`} d={l.ribs} />)}
              <path id={`${id}-far`} d={FAR_PALM} />
              {TUFTS.map((d, i) => <path key={i} id={`${id}-tuft-${i}`} d={d} />)}
            </defs>
            <path d={WATER} className={s.water} />
            <path d="M-20 403V397Q200 387 420 393T800 395Q900 396 990 401V403ZM1170 403Q1300 392 1500 394T1900 390T2420 394V403Z" />
            {FAR_PALMS.map(([x, h]) => <use key={x} href={`#${id}-far`} transform={`translate(${x} 397) scale(${h / 100})`} />)}
          </svg>
          <svg viewBox="0 0 200 84" preserveAspectRatio="none" className={s.glitter} data-part="glitter" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
            {GLINTS.map((g, i) => <path key={i} d={g.d} className={s.glint} vectorEffect="non-scaling-stroke" style={{ animationDuration: `${g.t}s`, animationDelay: `${-g.o}s` }} />)}
          </svg>
          <svg viewBox="0 0 2400 600" className={`${s.plane} ${s.mid}`} data-part="mid">
            <path d={MID_GROUND} />
            <path d={PATH} className={s.path} />
            <path d={HOUSE} transform={`translate(${HOME.x} ${HOME.y})`} />
            {MID_PALMS.map((tree) => <Palm key={tree.x} tree={tree} id={id} />)}
          </svg>
          <span className={s.mist} />
          {/* its own strip, travelling with the house: the land's ink must not dim the lamp */}
          <svg viewBox="0 0 2400 600" className={`${s.plane} ${s.hearth}`} data-part="hearth">
            <defs>
              <radialGradient id={`${id}-halo`}>
                <stop offset="0" style={{ stopColor: 'rgb(var(--sun))', stopOpacity: 0.36 }} />
                <stop offset="1" style={{ stopColor: 'rgb(var(--sun))', stopOpacity: 0 }} />
              </radialGradient>
            </defs>
            <g transform={`translate(${HOME.x} ${HOME.y})`}>
              <g transform="translate(36 -9)">
                <g className={s.smoke}>
                  <path d="M-1.2 0C-5 -14 5 -26 0 -40C-4 -52 6 -62 3 -74C8 -62 0 -52 3 -40C8 -26 -1 -14 1.5 0Z" />
                  <path d="M3 -74C-3 -88 10 -100 6 -116C2 -130 15 -140 13 -154C21 -138 8 -130 13 -116C18 -100 5 -88 7 -74Z" opacity="0.5" />
                </g>
              </g>
              <g className={s.lamp} data-part="lamp">
                <circle cy="-6" r="34" fill={`url(#${id}-halo)`} />
                <ellipse cx="-2" cy="4" rx="9" ry="2.4" opacity="0.3" />
                <path className={s.flame} d="M-3 0V-11H3V0ZM11 -5.5V-10H15.5V-5.5Z" />
              </g>
            </g>
          </svg>
          <svg viewBox="0 0 2400 600" className={`${s.plane} ${s.near}`} data-part="near">
            <path d={NEAR_GROUND} />
            {NEAR_PALMS.map((tree) => <Palm key={tree.x} tree={tree} id={id} lit />)}
            <g transform={`translate(900 ${n(nearTop(900) + 6)})`}><Fans fronds={SAPLING} id={id} /></g>
            <Grass tufts={NEAR_GRASS} id={id} />
          </svg>
          <svg viewBox="0 0 2400 600" className={`${s.plane} ${s.fore}`} data-part="fore">
            <Grass tufts={FORE_GRASS} id={id} />
          </svg>
        </div>
      </figure>
    </div>
  )
}
