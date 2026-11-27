"use client"

import { useEffect, useId, useRef } from 'react'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import styles from './KarthigaiFlower.module.css'

/* Gloriosa superba — the karthigai flower — drawn from the plant.
   The flower hangs from a crook at the end of its stalk and throws its six
   tepals back and up like a flame: each is narrow, long-pointed, crisped along
   both margins, yellow at the claw and along the rim, scarlet then crimson
   toward the tip. Six stamens stand out sideways under it on long filaments,
   each with a large anther hinged at its middle; the style leaves the green
   ovary and turns at a right angle. The leaves are glossy, folded along the
   midrib, and each ends in a tendril by which the plant climbs. */

type Point = [number, number]
type Course = [Point, Point, Point, Point]
const f = (v: number) => v.toFixed(1)

/** The six tepals, heart of the flower at the origin. Thrown back, each stands almost straight: `lean`
    is its angle from the vertical; only the claw turns, and the point bows out a little. */
const TEPALS: { course: Course; width: number }[] = ([[-55, 84, 12.4, 7], [50, 88, 12, -3], [-31, 99, 13, -4], [28, 93, 12.6, 8], [-9, 106, 12.2, 5], [13, 98, 11.6, -5]] as const).map(([lean, length, width, bow]) => {
  const out = Math.sign(lean)
  const along = (deg: number, share: number): Point => [lean / 12 + Math.sin((deg * Math.PI) / 180) * length * share, -Math.cos((deg * Math.PI) / 180) * length * share]
  const tip = along(lean, 1)
  // no two alike: each bows a little its own way on the way up, and its point leans a little more
  return { course: [[lean / 12, 0], along(lean + out * 16, 0.3), along(lean - bow * 0.5, 0.72), [tip[0] + bow, tip[1] + Math.abs(bow) * 0.4]], width }
})
// forty steps a tepal: six to a wave of its margin, under two pixels each at the size it is shown
const SAMPLES = 40

/** One tepal, as the handful of shapes it is painted with. */
function tepal({ course: [a, b, c, d], width }: (typeof TEPALS)[number], k: number) {
  const at = Array.from({ length: SAMPLES + 1 }, (_, i) => {
    const t = i / SAMPLES, u = 1 - t
    const x = u ** 3 * a[0] + 3 * u * u * t * b[0] + 3 * u * t * t * c[0] + t ** 3 * d[0]
    const y = u ** 3 * a[1] + 3 * u * u * t * b[1] + 3 * u * t * t * c[1] + t ** 3 * d[1]
    const dx = 3 * u * u * (b[0] - a[0]) + 6 * u * t * (c[0] - b[0]) + 3 * t * t * (d[0] - c[0])
    const dy = 3 * u * u * (b[1] - a[1]) + 6 * u * t * (c[1] - b[1]) + 3 * t * t * (d[1] - c[1])
    const len = Math.hypot(dx, dy) || 1
    // a narrow claw, widest two fifths of the way up, then a long point
    const w = width * 2.05 * t ** 0.55 * (1 - t) ** 0.85
    // the crisped margin: no ripple at the claw, strongest in the middle, each margin on its own beat
    const crisp = (0.2 * w + 0.5) * Math.min(1, t * 5) * (1 - 0.4 * t)
    // seven or so slow waves, never two alike: a second, longer swell rides under the first
    const phase = 2 * Math.PI * 6.6 * t ** 0.92 + k * 1.7
    const swell = 0.72 + 0.28 * Math.sin(phase * 0.37 + k)
    return { t, x, y, nx: -dy / len, ny: dx / len, w, l: crisp * swell * Math.sin(phase), r: crisp * (1.44 - swell) * Math.sin(phase + 2.3) }
  })
  const off = (p: (typeof at)[number], o: number) => `${f(p.x + p.nx * o)},${f(p.y + p.ny * o)}`
  const line = (o: (p: (typeof at)[number]) => number, from = 0, to = 1, step = 1) =>
    at.filter((p, i) => p.t >= from && p.t <= to && i % step === 0).map((p) => off(p, o(p))).join(' L')
  const back = (o: (p: (typeof at)[number]) => number, from = 0, to = 1) =>
    at.filter((p) => p.t >= from && p.t <= to).reverse().map((p) => off(p, o(p))).join(' L')
  return {
    // the whole tepal: what shows of it beyond the body is its yellow rim
    outline: `M${line((p) => -(p.w + p.l))} L${back((p) => p.w + p.r)}Z`,
    // the coloured body, set in from both margins and following their ripple at half strength
    body: `M${line((p) => -(0.6 * p.w + 0.5 * p.l), 0.05, 0.98)} L${back((p) => 0.6 * p.w + 0.5 * p.r, 0.05, 0.98)}Z`,
    // the half beyond the midrib, which folds away from the light
    // (coarse, and wider than the tepal: it is clipped to the outline when painted)
    fold: `M${line(() => 0, 0, 1, 3)} L${back((p) => p.w * 2 + 3, 0, 1).split(' L').filter((_, i) => i % 3 === 0).join(' L')}Z`,
    rib: `M${line(() => 0.2, 0.03, 0.97, 2)}`,
    veins: [-0.62, -0.32, 0.34, 0.64].map((v) => `M${line((p) => p.w * v, 0.1, 0.88, 4)}`).join(''),
    // the hollows and the crests of the ruffle, one stroke along each margin
    ruffle: `M${line((p) => -0.82 * p.w, 0.12, 0.95, 2)}M${line((p) => 0.82 * p.w, 0.12, 0.95, 2)}`,
    gloss: `M${line((p) => -0.3 * p.w, 0.22, 0.7, 3)}`,
    from: a, to: d,
  }
}
const PAINTED = TEPALS.map(tepal)
// far ones first: the two that sweep widest, then the two behind, then the pair in front
const ORDER = [0, 1, 2, 3, 4, 5]

/** Six stamens, standing out under the flower like spokes: those that point at the eye are the short ones. */
const STAMENS: { to: Point; bend: Point }[] = [
  { to: [-72, 6], bend: [-34, -6] },
  { to: [-50, 28], bend: [-22, 6] },
  { to: [-15, 37], bend: [-4, 14] },
  { to: [24, 38], bend: [8, 15] },
  { to: [58, 25], bend: [26, 4] },
  { to: [74, 3], bend: [36, -7] },
]

/** Where each flower hangs: its heart, its size, its turn, and which side its stalk comes down on. */
const BLOOMS = [
  { x: 182, y: 98, scale: 0.78, turn: -12, flip: 1 },
  { x: 78, y: 238, scale: 0.64, turn: -24, flip: 1 },
  { x: 292, y: 214, scale: 0.61, turn: 22, flip: -1 },
]
// the crook the flower hangs from, in the flower's own space: up behind the tepals, over, and down beside it
const CROOK = 'M0 -1C1 -20 18 -33 32 -23C43 -14 46 6 44 24'
/** The foot of that crook on the page: where the plant's stem has to arrive. */
const foot = ({ x, y, scale, turn, flip }: (typeof BLOOMS)[number]): Point => {
  const a = (turn * Math.PI) / 180, px = 44 * flip, py = 24
  return [x + scale * (px * Math.cos(a) - py * Math.sin(a)), y + scale * (px * Math.sin(a) + py * Math.cos(a))]
}
const [F0, F1, F2] = BLOOMS.map(foot)

// A slender stem that climbs with slow bends, as the plant does on what it finds: not a spiral.
const RUNS: Course[] = [
  [[170, 448], [162, 414], [186, 392], [194, 362]],
  [[194, 362], [202, 332], [180, 308], [176, 278]],
  [[176, 278], [172, 248], [198, 228], [204, 198]],
  [[204, 198], [210, 166], [226, 134], F0],
]
/** A point of the stem and the way it is growing there, in degrees. */
const on = (run: number, t: number) => {
  const [a, b, c, d] = RUNS[run], u = 1 - t
  const at = (i: 0 | 1) => u ** 3 * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t ** 3 * d[i]
  const go = (i: 0 | 1) => 3 * u * u * (b[i] - a[i]) + 6 * u * t * (c[i] - b[i]) + 3 * t * t * (d[i] - c[i])
  return { x: at(0), y: at(1), way: (Math.atan2(go(1), go(0)) * 180) / Math.PI }
}
const STEM = `M${RUNS[0][0].join(' ')}${RUNS.map(([, b, c, d]) => `C${f(b[0])} ${f(b[1])} ${f(c[0])} ${f(c[1])} ${f(d[0])} ${f(d[1])}`).join('')}`
// one leaf to a node, on alternate sides, each held out and up from the stem; smaller toward the top
const LEAVES = ([[0, 0.3, -1, 1.16], [0, 0.78, 1, 1], [1, 0.3, -1, 1.24], [1, 0.74, 1, 0.96], [2, 0.24, -1, 0.9], [2, 0.66, 1, 1], [3, 0.12, -1, 0.88], [3, 0.46, 1, 0.78], [3, 0.76, -1, 0.6]] as const).map(([run, t, side, size]) => {
  const node = on(run, t)
  return { x: f(node.x), y: f(node.y), angle: f(node.way + side * 56), size }
})
// the stalks: two that end in a flower's crook, two that end in a bud
const stalk = (run: number, t: number, via: Point, to: Point) => { const node = on(run, t); return `M${f(node.x)} ${f(node.y)}Q${via[0]} ${via[1]} ${f(to[0])} ${f(to[1])}` }
const BUDS: { at: Point; turn: number; size: number }[] = [{ at: [256, 102], turn: -14, size: 0.9 }, { at: [104, 304], turn: 20, size: 0.66 }]
const BRANCHES = [
  stalk(2, 0.24, [142, 262], F1),
  stalk(2, 0.66, [232, 248], F2),
  stalk(3, 0.46, [244, 146], BUDS[0].at),
  stalk(1, 0.3, [140, 330], BUDS[1].at),
]
const TENDRILS = [
  'M62 -3C74 -5 73 -18 83 -17C94 -15 86 -4 81 -9C76 -15 87 -20 90 -14',
  'M62 -3C76 1 86 -5 85 -14C84 -24 74 -21 77 -14C79 -8 90 -11 90 -18',
  'M62 -3C73 -4 79 -15 78 -24Q77 -32 71 -28',
]

export default function KarthigaiFlower({ size = 300 }: { size?: number }) {
  const id = useId()
  const ref = useRef<SVGSVGElement>(null)
  const still = useReducedMotion()
  useEffect(() => {
    const node = ref.current
    if (!node) return
    let visible = false
    const sync = () => { node.dataset.running = String(visible && !document.hidden) }
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync() })
    observer.observe(node)
    document.addEventListener('visibilitychange', sync)
    return () => { observer.disconnect(); document.removeEventListener('visibilitychange', sync) }
  }, [])
  const u = (name: string) => `url(#${id}-${name})`

  return (
    <svg ref={ref} viewBox="0 0 360 460" width={size} height={size * 460 / 360} data-karthigai-plant className={styles.flower} data-still={still} aria-hidden="true" focusable="false">
      <defs>
        {/* the grain of living tissue: a fine noise laid softly over everything painted, and nowhere else */}
        <filter id={`${id}-grain`} x="-4%" y="-4%" width="108%" height="108%" colorInterpolationFilters="sRGB">
          <feTurbulence type="fractalNoise" baseFrequency="1.3" numOctaves="2" seed="7" result="n" />
          <feColorMatrix in="n" type="matrix" values="1 0 0 0 0  1 0 0 0 0  1 0 0 0 0  0 0 0 0 0.55" result="g" />
          <feComposite in="g" in2="SourceAlpha" operator="in" result="gi" />
          <feBlend in="gi" in2="SourceGraphic" mode="soft-light" />
        </filter>
        <filter id={`${id}-soft`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="0.9" /></filter>
        <filter id={`${id}-softer`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="1.6" /></filter>

        {PAINTED.map((p, i) => (
          <g key={i}>
            {/* the rim: yellow-green at the claw, yellow, then taken over by the red toward the point */}
            <linearGradient id={`${id}-rim-${i}`} gradientUnits="userSpaceOnUse" x1={f(p.from[0])} y1={f(p.from[1])} x2={f(p.to[0])} y2={f(p.to[1])}>
              <stop offset="0" stopColor="#b9bd4a" /><stop offset="0.2" stopColor="#f1d54c" /><stop offset="0.55" stopColor="#f3b233" />
              <stop offset="0.8" stopColor="#e2582a" /><stop offset="1" stopColor="#a3181d" />
            </linearGradient>
            <linearGradient id={`${id}-body-${i}`} gradientUnits="userSpaceOnUse" x1={f(p.from[0])} y1={f(p.from[1])} x2={f(p.to[0])} y2={f(p.to[1])}>
              <stop offset="0" stopColor="#d9c645" /><stop offset="0.16" stopColor="#f0a12f" /><stop offset="0.32" stopColor="#e04a22" />
              <stop offset="0.62" stopColor={i % 2 ? '#c8231e' : '#d02d1f'} /><stop offset="1" stopColor="#8a1119" />
            </linearGradient>
            <path id={`${id}-tepal-${i}`} d={p.outline} />
            <clipPath id={`${id}-clip-${i}`}><use href={`#${id}-tepal-${i}`} /></clipPath>
          </g>
        ))}
        <linearGradient id={`${id}-stem`} x2="0" y2="1"><stop stopColor="#6f8a45" /><stop offset="1" stopColor="#3a4f29" /></linearGradient>
        <linearGradient id={`${id}-leaf-up`} x2="1" y2="0.4"><stop stopColor="#5c7b39" /><stop offset="0.5" stopColor="#3f6230" /><stop offset="1" stopColor="#7c9a4a" /></linearGradient>
        <linearGradient id={`${id}-leaf-down`} x2="1" y2="0.4"><stop stopColor="#33512a" /><stop offset="0.6" stopColor="#223c20" /><stop offset="1" stopColor="#4d6b35" /></linearGradient>
        <radialGradient id={`${id}-filament`} gradientUnits="userSpaceOnUse" cx="0" cy="4" r="76"><stop stopColor="#7f9a4c" /><stop offset="0.5" stopColor="#b9c36f" /><stop offset="1" stopColor="#dcd591" /></radialGradient>
        <radialGradient id={`${id}-ovary`} cx="0.35" cy="0.3" r="0.8"><stop stopColor="#a9c063" /><stop offset="0.6" stopColor="#5d7f3a" /><stop offset="1" stopColor="#2e4a25" /></radialGradient>
        <linearGradient id={`${id}-anther`} x2="0" y2="1"><stop stopColor="#f6d868" /><stop offset="0.55" stopColor="#e3ad2c" /><stop offset="1" stopColor="#a8731a" /></linearGradient>
        <linearGradient id={`${id}-bud-fill`} x2="0" y2="1"><stop stopColor="#8fa04a" /><stop offset="0.55" stopColor="#c9bb4c" /><stop offset="1" stopColor="#d2662c" /></linearGradient>

        {/* one flower, drawn once and hung three times */}
        <g id={`${id}-bloom`}>
          <path d={CROOK} fill="none" stroke={u('stem')} strokeWidth="2.6" strokeLinecap="round" />
          <path d={CROOK} fill="none" stroke="#a9c06a" strokeOpacity="0.5" strokeWidth="0.7" strokeLinecap="round" transform="translate(-0.5 -0.5)" />
          {ORDER.map((i) => {
            const p = PAINTED[i]
            return (
              <g key={i}>
                <use href={`#${id}-tepal-${i}`} fill={u(`rim-${i}`)} />
                <g clipPath={u(`clip-${i}`)}>
                  <path d={p.body} fill={u(`body-${i}`)} filter={u('soft')} />
                  <path d={p.fold} fill="#3d0a12" opacity="0.26" filter={u('softer')} />
                  {/* the ruffle: a hollow and a crest in turn along each margin */}
                  <path d={p.ruffle} fill="none" stroke="#5e0d14" strokeOpacity="0.34" strokeWidth="3.2" strokeDasharray="5 8.6" strokeLinecap="round" filter={u('soft')} />
                  <path d={p.ruffle} fill="none" stroke="#ffd98a" strokeOpacity="0.3" strokeWidth="2.4" strokeDasharray="4 9.6" strokeDashoffset="6.8" strokeLinecap="round" filter={u('soft')} />
                  <path d={p.veins} fill="none" stroke="#6a0f16" strokeOpacity="0.2" strokeWidth="0.45" />
                  <path d={p.gloss} fill="none" stroke="#fff1cf" strokeOpacity="0.26" strokeWidth="2.6" strokeLinecap="round" filter={u('softer')} />
                  <path d={p.rib} fill="none" stroke="#560b12" strokeOpacity="0.5" strokeWidth="0.8" strokeLinecap="round" />
                  <path d={p.rib} fill="none" stroke="#ffcf8f" strokeOpacity="0.35" strokeWidth="0.4" strokeLinecap="round" transform="translate(-0.7 0)" />
                </g>
              </g>
            )
          })}
          {/* the style leaves the ovary and turns at a right angle, ending in three */}
          <path d="M1 16Q0 24 -10 25L-50 31" fill="none" stroke="#7f9a4c" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M-50 31l-5 -2.4M-50 31l-5.6 0.6M-50 31l-4.6 3" fill="none" stroke="#9fb65e" strokeWidth="0.8" strokeLinecap="round" />
          {STAMENS.map(({ to, bend }, i) => {
            const turn = (Math.atan2(to[1] - bend[1], to[0] - bend[0]) * 180) / Math.PI + 90 + (i % 2 ? 14 : -12)
            return (
              <g key={i}>
                <path d={`M0 4Q${bend[0]} ${bend[1]} ${to[0]} ${to[1]}`} fill="none" stroke={u('filament')} strokeWidth="1.25" strokeLinecap="round" />
                <path d={`M0 4Q${bend[0]} ${bend[1]} ${to[0]} ${to[1]}`} fill="none" stroke="#eef0b4" strokeOpacity="0.35" strokeWidth="0.4" transform="translate(-0.3 -0.4)" />
                {/* hinged at its middle on the tip of the filament */}
                <g transform={`translate(${to[0]} ${to[1]}) rotate(${f(turn)})`}>
                  <rect x="-2.1" y="-6.4" width="4.2" height="12.8" rx="2.1" fill={u('anther')} />
                  <path d="M0 -5.6V5.6" stroke="#7a4f12" strokeOpacity="0.7" strokeWidth="0.55" />
                  <path d="M-1.1 -5V4.6" stroke="#fff3c0" strokeOpacity="0.55" strokeWidth="0.5" strokeLinecap="round" />
                </g>
              </g>
            )
          })}
          {/* the ovary, three-celled, where the tepals are thrown back from */}
          <ellipse cx="0.5" cy="8.5" rx="5.2" ry="8.6" fill={u('ovary')} />
          <path d="M-1.6 1.5Q-2.6 9 -0.6 16M2.6 1.6Q3.8 9 1.8 16" fill="none" stroke="#243d1f" strokeOpacity="0.55" strokeWidth="0.6" />
          <path d="M-2.6 3.5Q-3.4 8 -2.4 12" fill="none" stroke="#e3f0a8" strokeOpacity="0.5" strokeWidth="0.9" strokeLinecap="round" />
        </g>

        {/* one leaf: two halves folded on the midrib, the far one in shadow; veins that run with it; a line of light */}
        <g id={`${id}-leaf`}>
          <path d="M0 0C10 -9 30 -13 46 -8C54 -6 59 -4 62 -3C40 -3 20 -2 0 0Z" fill={u('leaf-up')} />
          <path d="M0 0C20 -2 40 -3 62 -3C55 -1 48 3 38 5C24 8 10 6 0 0Z" fill={u('leaf-down')} />
          <path d="M3 -1.5C16 -8 32 -9.6 50 -5.6M4 -0.8C18 -5 34 -6 54 -4.2M4 1C16 4.6 32 4.6 50 -1M4 0.6C18 2.4 34 1.6 56 -2.4" fill="none" stroke="#a9c476" strokeOpacity="0.22" strokeWidth="0.45" />
          <path d="M8 -4.6C20 -9.4 34 -10 46 -7" fill="none" stroke="#e9f6c2" strokeOpacity="0.3" strokeWidth="1.5" strokeLinecap="round" filter={u('soft')} />
          <path d="M0 0C20 -2 40 -3 62 -3" fill="none" stroke="#b9cf85" strokeOpacity="0.75" strokeWidth="0.7" strokeLinecap="round" />
        </g>
        {/* a bud: hanging, ribbed, still green at the stalk and already turning at the point */}
        <g id={`${id}-bud`}>
          <path d="M0 0C-9 5 -11 22 -4 38C-2 42 2 42 4 38C11 22 9 5 0 0Z" fill={u('bud-fill')} />
          <path d="M0 1Q-5 20 -1 39M0 1Q5 20 1 39" fill="none" stroke="#5f6f2c" strokeOpacity="0.5" strokeWidth="0.6" />
          <path d="M-3.4 6Q-6.4 20 -3.2 32" fill="none" stroke="#f3f0b0" strokeOpacity="0.4" strokeWidth="1.2" strokeLinecap="round" filter={u('soft')} />
        </g>
      </defs>

      <g filter={u('grain')} className={styles.grain}>
        {/* A climbing stem with irregular branching: round, so lit along one side. */}
        <g fill="none" strokeLinecap="round">
          <path d={STEM} stroke={u('stem')} strokeWidth="2.9" />
          {BRANCHES.map((d) => <path key={d} d={d} stroke={u('stem')} strokeWidth="2.2" />)}
          <g stroke="#b5cc78" strokeOpacity="0.45" strokeWidth="0.7" transform="translate(-0.6 -0.5)">
            <path d={STEM} />
            {BRANCHES.map((d) => <path key={d} d={d} />)}
          </g>
        </g>
        {LEAVES.map((leaf, i) => (
          <g key={i} transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.angle}) scale(${leaf.size})`}>
            <use href={`#${id}-leaf`} />
            <path d={TENDRILS[i % TENDRILS.length]} fill="none" stroke="#9fb766" strokeWidth="0.8" strokeLinecap="round" />
          </g>
        ))}
        {/* Unopened buds make the plant's stages of growth legible. */}
        {BUDS.map((bud, i) => <use key={i} href={`#${id}-bud`} transform={`translate(${bud.at[0]} ${bud.at[1]}) rotate(${bud.turn}) scale(${bud.size})`} />)}
        {BLOOMS.map((bloom, i) => (
          <use key={i} href={`#${id}-bloom`} transform={`translate(${bloom.x} ${bloom.y}) scale(${bloom.scale}) rotate(${bloom.turn}) scale(${bloom.flip} 1)`} />
        ))}
      </g>
    </svg>
  )
}

/* ————— where it grows —————
   The plant is a climber of thickets and fences: it is never alone on a black page. Behind it, out of
   focus as a lens would leave them, the leaves of the bush it climbs through, two of its own flowers
   further back, the low light that comes through the leaves; under it, the grass at its foot; beside
   it, the dry branch its tendrils hold. This is a separate drawing, and it does not sway: only the
   plant in front of it moves. */
// a fixed sequence, not Math.random: the server and the browser must paint the same thicket
const dice = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646
const scatter = (seed: number, count: number, box: [number, number, number, number], size: [number, number], lean: [number, number]) => {
  const r = dice(seed)
  return Array.from({ length: count }, () => ({
    x: f(box[0] + r() * (box[2] - box[0])), y: f(box[1] + r() * (box[3] - box[1])),
    turn: f(lean[0] + r() * (lean[1] - lean[0])), size: +(size[0] + r() * (size[1] - size[0])).toFixed(2), tone: r(),
  }))
}
const FAR_LEAVES = scatter(17, 22, [40, 40, 410, 440], [0.9, 1.8], [-170, -10])
const MID_LEAVES = scatter(23, 13, [20, 170, 390, 430], [0.5, 0.95], [-160, -20])
const LIGHTS = scatter(31, 12, [120, 0, 410, 260], [0.6, 2], [0, 0])
const GRASS = (() => {
  const r = dice(43)
  let d = ''
  for (let i = 0; i < 26; i++) {
    const x = 70 + i * 9.5 + r() * 7, h = 26 + r() * 62, lean = (r() - 0.5) * 44
    d += `M${f(x - 1.8)} 462Q${f(x + lean * 0.3)} ${f(462 - h * 0.6)} ${f(x + lean)} ${f(462 - h)}Q${f(x + lean * 0.5)} ${f(462 - h * 0.5)} ${f(x + 2)} 462Z`
  }
  return d
})()

// tall grasses gone to seed, behind the plant: a stem, and the head it bends under
const REEDS = (() => {
  const r = dice(57)
  return Array.from({ length: 9 }, (_, i) => {
    const x = 60 + i * 34 + r() * 22, h = 120 + r() * 150, lean = (r() - 0.5) * 70
    const tx = x + lean, ty = 462 - h
    return { stem: `M${f(x)} 462Q${f(x + lean * 0.2)} ${f(462 - h * 0.6)} ${f(tx)} ${f(ty)}`, head: `M${f(tx)} ${f(ty)}q${f(lean * 0.12 + 3)} ${f(-9)} ${f(lean * 0.3 + 5)} ${f(-22)}q${f(-1)} ${f(12)} ${f(-lean * 0.3 - 5)} ${f(22)}Z` }
  })
})()

export function KarthigaiSetting({ className }: { className?: string }) {
  const id = useId()
  const u = (name: string) => `url(#${id}-${name})`
  return (
    <svg viewBox="-110 -30 560 520" className={`${className ?? ''} ${styles.thicket}`} aria-hidden="true" focusable="false">
      <defs>
        <filter id={`${id}-far`} x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="7" /></filter>
        <filter id={`${id}-mid`} x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.6" /></filter>
        <filter id={`${id}-near`} x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="0.7" /></filter>
        {/* everything here dies away toward the edges: a thicket, not a picture with a frame */}
        <radialGradient id={`${id}-fade`} gradientUnits="userSpaceOnUse" cx="222" cy="262" r="262" gradientTransform="translate(222 262) scale(1 0.93) translate(-222 -262)">
          <stop offset="0.35" stopColor="#fff" /><stop offset="0.78" stopColor="#fff" stopOpacity="0.35" /><stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id={`${id}-edge`} maskUnits="userSpaceOnUse" x="-110" y="-30" width="560" height="520"><rect x="-110" y="-30" width="560" height="520" fill={u('fade')} /></mask>
        <radialGradient id={`${id}-sun`}><stop stopColor="#f2b556" stopOpacity="0.3" /><stop offset="0.5" stopColor="#c9792f" stopOpacity="0.1" /><stop offset="1" stopColor="#c9792f" stopOpacity="0" /></radialGradient>
        <linearGradient id={`${id}-earth`} x2="0" y2="1"><stop stopColor="#2a2417" stopOpacity="0" /><stop offset="0.6" stopColor="#2a2417" stopOpacity="0.75" /><stop offset="1" stopColor="#17130c" stopOpacity="0.9" /></linearGradient>
        <linearGradient id={`${id}-bark`}><stop stopColor="#3b2f22" /><stop offset="0.45" stopColor="#7d6a50" /><stop offset="1" stopColor="#2c2319" /></linearGradient>
        <path id={`${id}-bush`} d="M0 0C24 -26 70 -24 104 0C70 20 24 22 0 0Z" />
      </defs>
      <g mask={u('edge')}>
        {/* the low light, coming through from behind and to the right */}
        <ellipse cx="262" cy="150" rx="210" ry="190" fill={u('sun')} />
        {/* the bush, far: no edges left, only masses of leaf */}
        <g filter={u('far')}>
          {FAR_LEAVES.map((l, i) => <use key={i} href={`#${id}-bush`} transform={`translate(${l.x} ${l.y}) rotate(${l.turn}) scale(${l.size})`} fill={l.tone > 0.72 ? '#5f7e3e' : l.tone > 0.35 ? '#35512c' : '#1f3320'} opacity={l.tone > 0.72 ? 0.42 : 0.62} />)}
          {/* two of its own flowers, further into the thicket */}
          <g fill="#d1481f" opacity="0.5"><ellipse cx="318" cy="352" rx="9" ry="30" transform="rotate(-24 318 352)" /><ellipse cx="334" cy="350" rx="9" ry="32" transform="rotate(8 334 350)" /><ellipse cx="350" cy="356" rx="8" ry="28" transform="rotate(34 350 356)" /></g>
          <g fill="#e3a23a" opacity="0.4"><ellipse cx="42" cy="366" rx="7" ry="22" transform="rotate(-30 42 366)" /><ellipse cx="55" cy="362" rx="7" ry="24" transform="rotate(4 55 362)" /><ellipse cx="68" cy="368" rx="6" ry="20" transform="rotate(32 68 368)" /></g>
        </g>
        {/* light through the leaves: soft discs, as a lens draws what it cannot focus */}
        <g filter={u('mid')} fill="#f4c873">
          {LIGHTS.map((l, i) => <circle key={i} cx={l.x} cy={l.y} r={f(5 * l.size)} opacity={(0.08 + l.tone * 0.14).toFixed(2)} />)}
        </g>
        {/* grasses gone to seed, a little way back */}
        <g filter={u('mid')} fill="none" stroke="#6f7f45" strokeOpacity="0.5" strokeWidth="1.3" strokeLinecap="round">
          {REEDS.map((reed, i) => <path key={i} d={reed.stem} />)}
          <g fill="#a39a5c" fillOpacity="0.5" stroke="none">{REEDS.map((reed, i) => <path key={i} d={reed.head} />)}</g>
        </g>
        {/* nearer leaves: shapes, still soft */}
        <g filter={u('mid')}>
          {MID_LEAVES.map((l, i) => <use key={i} href={`#${id}-bush`} transform={`translate(${l.x} ${l.y}) rotate(${l.turn}) scale(${l.size})`} fill={l.tone > 0.6 ? '#4f6f38' : '#2a4326'} opacity={0.55} />)}
        </g>
        {/* the dry branch the tendrils hold: bark, a lit edge, two dead twigs */}
        <g filter={u('near')} fill="none" strokeLinecap="round">
          <path d="M256 470C248 380 272 306 255 240C243 194 266 150 256 96" stroke={u('bark')} strokeWidth="5" />
          <path d="M260 288Q290 264 304 226M254 232Q236 210 232 190M258 164Q274 144 276 122" stroke="#5a4a37" strokeWidth="2.4" />
          <path d="M254 468C246 380 270 306 253 240C241 194 264 150 254 98" stroke="#b9a37c" strokeOpacity="0.35" strokeWidth="1" />
        </g>
        {/* the ground it comes out of, and the grass at its foot */}
        <rect x="-110" y="410" width="560" height="80" fill={u('earth')} />
        <path d={GRASS} fill="#27401f" opacity="0.92" filter={u('near')} />
        <path d={GRASS} fill="#577a3a" opacity="0.32" transform="translate(-1.2 0)" />
      </g>
    </svg>
  )
}
