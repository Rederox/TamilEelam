'use client'

import { useEffect, useRef, useState } from 'react'
import { useLang } from '@/context/LanguageContext'
import { COASTLINE } from '@/data/coastline'
import { districts } from '@/data/districts'
import styles from './PatrieMap.module.css'
import { locations, type LocationKey } from '@/data/locations'
import { experience } from '@/data/experience'
import { vigil } from '@/data/narrative'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { useReveal } from '@/hooks/useReveal'
import { usePresence } from '@/hooks/usePresence'
import { useScrub } from '@/hooks/useScrub'
import { rand, sfx } from '@/lib/sfx'
import Air from './Air'
import ChapterOpen from './ChapterOpen'
import ChapterEnd from './ChapterEnd'

// ————— Stylised cartography (equirectangular projection) —————
const project = (lon: number, lat: number): [number, number] => [
  (lon - 79.4) * 165,
  (10.05 - lat) * 165,
]

/** Natural Earth shoreline; this is a locator, not a political or military map. */
const ISLAND_PATH = COASTLINE

/** The districts of the North and East, and Puttalam: drawn together as one land. They are not named
    or chosen any more: the atlas is about places. The ground around a place still lights when the road reaches it. */
const HOMELAND = ['jaffna', 'kilinochchi', 'mannar', 'mullaitivu', 'vavuniya', 'trincomalee', 'batticaloa', 'ampara', 'puttalam']
const LAND = districts.filter((district) => HOMELAND.includes(district.id)).map((district) => district.path).join('')
const AREA: Record<string, string> = Object.fromEntries(districts.map((district) => [district.id, district.path]))
const areaOf = (key: LocationKey) => AREA[key === 'mullivaikkal' ? 'mullaitivu' : key === 'amparai' ? 'ampara' : key]
const mapCopy = {
  fr: { source: 'Limites des districts', places: 'Villes et lieux', place: 'Lieu du récit', coordinates: 'Coordonnées du lieu' },
  en: { source: 'District boundaries', places: 'Towns and places', place: 'Story location', coordinates: 'Location coordinates' },
  ta: { source: 'மாவட்ட எல்லைகள்', places: 'நகரங்களும் இடங்களும்', place: 'கதையின் இடம்', coordinates: 'இடத்தின் ஆயத்தொலைவுகள்' },
}

// ————— The journey —————
// Down the peninsula and the east coast in the order the road meets them
// (Mullivaikkal lies north of Mullaitivu), then back across the interior to
// the gate of the North and out to the west coast. A traveller's path between
// named places: not a front, not a border.
const ROUTE: LocationKey[] = ['jaffna', 'kilinochchi', 'mullivaikkal', 'mullaitivu', 'trincomalee', 'batticaloa', 'amparai', 'vavuniya', 'mannar', 'puttalam']
const ROUTE_XY = ROUTE.map(key => project(locations[key].coords[0], locations[key].coords[1]))
const LEGS = ROUTE_XY.slice(1).map(([x, y], i) => Math.round(Math.hypot(x - ROUTE_XY[i][0], y - ROUTE_XY[i][1]) * 10) / 10)
const TRAVELLED = LEGS.reduce((sum, leg) => [...sum, sum[sum.length - 1] + leg], [0])
const ROUTE_LENGTH = TRAVELLED[TRAVELLED.length - 1].toFixed(1)
const ROUTE_PATH = `M${ROUTE_XY.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L')}`
const LAST = ROUTE.length - 1
const smooth = (t: number) => { const c = t < 0 ? 0 : t > 1 ? 1 : t; return c * c * (3 - 2 * c) }

// A landmark — the homeland: a hand-drawn night atlas of Tamil Eelam.
export default function ChPatrie() {
  const placeRef = usePresence<HTMLElement>('land', 0.6)
  const { lang } = useLang()
  const v = vigil[lang]
  const ref = useReveal()
  const stillness = useReducedMotion()
  const [place, setPlace] = useState<LocationKey>('jaffna')
  // how far the journey has come: -1 at rest (the atlas as an instrument), then the index in ROUTE, then ROUTE.length for the held ending
  const [step, setStep] = useState(-1)
  const journey = useRef({ index: -1, held: false })
  const cameraRef = useRef<HTMLDivElement>(null)
  const lightRef = useRef<HTMLDivElement>(null)
  const trailRef = useRef<SVGPathElement>(null)
  const lineRef = useRef<HTMLDivElement>(null)
  // The reader chooses a place themselves: its line stays fully lit until the road reaches the next one.
  const selectPlace = (key: LocationKey) => {
    if (journey.current.index >= 0) { journey.current.held = true; if (lineRef.current) lineRef.current.style.opacity = '' }
    setPlace(key)
  }
  const coastRef = useRef<SVGPathElement>(null)

  // The scroll is the road. React hears of it ten times in the whole chapter
  // (an arrival); every frame in between moves the light and its trail, nothing
  // else. The map itself does not move: no zoom, no travelling.
  const walk = (p: number) => {
    const track = trackRef.current, camera = cameraRef.current, light = lightRef.current, trail = trailRef.current, line = lineRef.current
    if (!track || !camera || !light || !trail || !line) return
    const j = journey.current
    if (!track.offsetHeight) {
      // not pinned (quiet reading, reduced motion, a short screen): today's atlas, untouched
      if (j.index !== -1) { j.index = -1; setStep(-1); line.style.opacity = '' }
      return
    }
    const u = p * (ROUTE.length + 1)
    const i = Math.min(ROUTE.length, Math.floor(u)), f = u - i
    const at = Math.min(i, LAST)
    if (i !== j.index) {
      // the outline of the place reached is traced: a pencil, going forward only
      if (i > j.index && i <= LAST) sfx('pencil', { from: rand(0.3, 8.5), length: 1.3, gain: 1.3, fadeOut: 0.5 })
      j.index = i; j.held = false; setPlace(ROUTE[at]); setStep(i)
    }
    // each stretch of scroll: stay with the place, then leave for the next
    const t = i < LAST ? smooth((f - 0.4) / 0.6) : 0
    const [ax, ay] = ROUTE_XY[at], [bx, by] = ROUTE_XY[Math.min(at + 1, LAST)]
    const x = ax + (bx - ax) * t, y = ay + (by - ay) * t
    const mw = camera.offsetWidth, mh = camera.offsetHeight
    light.style.transform = `translate3d(${(x / 440 * mw).toFixed(1)}px,${(y / 700 * mh).toFixed(1)}px,0)`
    trail.style.strokeDashoffset = (Number(ROUTE_LENGTH) - TRAVELLED[at] - (LEGS[at] ?? 0) * t).toFixed(1)
    if (!j.held) line.style.opacity = (1 - 0.6 * (i < LAST ? smooth((f - 0.55) / 0.45) : 0)).toFixed(3)
  }
  const trackRef = useScrub<HTMLDivElement>({ pinned: true, variable: false, onChange: walk })

  // the dash length is the path's own length, whatever the coastline becomes
  useEffect(() => {
    const el = coastRef.current
    if (!el) return
    el.style.setProperty('--len', String(Math.ceil(el.getTotalLength())))
  }, [])
  const c = mapCopy[lang]
  const loc = locations[place]
  const [selX, selY] = project(loc.coords[0], loc.coords[1])
  const area = areaOf(place)

  return (
    <section id="patrie" ref={placeRef} className="relative bg-night-2">
      <ChapterOpen id="patrie" lede={v.patrieLede} />
      <div
        ref={ref as React.RefObject<HTMLDivElement>}
        className={`mx-auto grid max-w-[1440px] grid-cols-1 gap-8 px-5 pb-24 sm:px-[9vw] lg:grid-cols-[1.2fr_1fr] lg:gap-[4vw] lg:pb-28 ${styles.journey}`}
      >
        {/* the length of the road: nothing to read, only something to measure */}
        <div ref={trackRef} className={styles.track} aria-hidden="true" />
        {/* ——— the atlas ——— */}
        <div className={`reveal relative border border-bone/20 bg-[rgb(var(--c-night-2))] px-3 py-4 sm:px-6 sm:py-6 ${styles.atlas}`}>
          {/* the frame sticks inside its own track: a sticky grid item is held by the whole grid, not by its row */}
          <div className={styles.mapTrack}>
          <div className={styles.mapFrame}>
          {/* relief under the drawing: a map is a claim about ground */}
          <Air kind="ground" intensity={0.55} warmth={0.35} />
          <div className={`pointer-events-none absolute bottom-4 left-4 z-[3] font-mono text-[9px] uppercase tracking-[0.28em] text-ash-dim sm:bottom-5 sm:left-6 ${styles.extent}`}>
            79°E — 82°E · 6°N — 10°N
          </div>
          {/* the map and what travels over it, in one box: the light and the trail are placed in the map's own measure */}
          <div ref={cameraRef} className={styles.camera}>
          <svg
            viewBox="0 0 440 700"
            className="relative z-[2] mx-auto block h-auto max-h-[74svh] w-full"
            role="group"
            aria-label={experience.map[lang]}
          >
            {/* graticule */}
            <g stroke="rgb(var(--c-bone)/0.05)" strokeWidth="1">
              {[0, 1, 2, 3].map((i) => (
                <line key={`v${i}`} x1={33 + i * 123.75} y1="0" x2={33 + i * 123.75} y2="700" />
              ))}
              {[0, 1, 2, 3, 4].map((i) => (
                <line key={`h${i}`} x1="0" y1={8.25 + i * 165} x2="440" y2={8.25 + i * 165} />
              ))}
            </g>

            {/* island */}
            <defs>
              <clipPath id="island-clip">
                <path d={ISLAND_PATH} />
              </clipPath>
              {/* a drawn edge: the ink refuses to follow a perfect vector */}
              <filter id="ink-bleed" x="-8%" y="-8%" width="116%" height="116%">
                <feTurbulence type="fractalNoise" baseFrequency="0.019" numOctaves="3" seed="4" result="n" />
                <feDisplacementMap in="SourceGraphic" in2="n" scale="2.1" xChannelSelector="R" yChannelSelector="G" />
              </filter>
              <clipPath id="area-clip"><path d={area} fillRule="evenodd" /></clipPath>
              <linearGradient id="area-sweep"><stop stopColor="rgb(var(--c-gold))" stopOpacity="0" /><stop offset=".5" stopColor="rgb(var(--c-gold))" stopOpacity=".3" /><stop offset="1" stopColor="rgb(var(--c-gold))" stopOpacity="0" /></linearGradient>
            </defs>

            {/* the landmass, then the coastline drawing itself in */}
            <path d={ISLAND_PATH} fill="rgb(var(--c-soot))" filter="url(#ink-bleed)" />
            {/* the homeland, in one piece */}
            <path d={LAND} fillRule="evenodd" clipPath="url(#island-clip)" className={styles.land} />
            {/* the ground around the place the road has reached: it lights, its edge is traced, a glint crosses it. Remounted at each arrival. */}
            <g key={`area-${place}`} pointerEvents="none" aria-hidden="true" clipPath="url(#island-clip)">
              <path d={area} fillRule="evenodd" className={styles.lit} data-quiet={stillness} />
              <path d={area} fill="none" className={styles.selectedOutline} pathLength="1" vectorEffect="non-scaling-stroke" data-quiet={stillness} />
              {!stillness && <g clipPath="url(#area-clip)"><rect width="220" height="700" fill="url(#area-sweep)" className={styles.sweep} /></g>}
            </g>
            <path
              ref={coastRef}
              className="coast"
              d={ISLAND_PATH}
              fill="none"
              stroke="rgb(var(--c-bone)/0.42)"
              strokeWidth="1.4"
              strokeLinejoin="round"
              pointerEvents="none"
            />

            {/* city markers */}
            {(Object.keys(locations) as LocationKey[]).map((key) => {
              const l = locations[key]
              const [x, y] = project(l.coords[0], l.coords[1])
              const r = l.type === 'capital' ? 6 : l.type === 'major' ? 4.5 : 3.5
              const active = key === place
              // a place the journey has reached keeps its lamp; at the end they all burn
              const reached = step >= 0 && ROUTE.indexOf(key) <= step
              return (
                <g
                  key={key}
                  /* the map was reachable by mouse only: it is a control, so
                     it answers to the keyboard and says its own name */
                  role="button"
                  tabIndex={0}
                  data-place={key}
                  aria-label={`${c.place} · ${l.name[lang]}`}
                  aria-pressed={active}
                  className="cursor-pointer"
                  onClick={() => selectPlace(key)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault()
                      selectPlace(key)
                    }
                  }}
                >
                  {active && !stillness && <g transform={`translate(${x} ${y})`} pointerEvents="none" aria-hidden="true">
                    <circle r={r + 3} fill="none" stroke="rgb(var(--c-flame-hot))" strokeWidth="1" className={styles.placePulse} />
                  </g>}
                  {/* focus is shown by the global :focus-visible outline, which
                      tracks this group's box — one ring, no bespoke variant */}
                  <circle
                    cx={x} cy={y} r={r}
                    fill={active || step === ROUTE.length ? 'rgb(var(--c-flame-hot))' : reached ? 'rgb(var(--c-gold))' : 'rgb(var(--c-bone))'}
                    stroke={active ? 'rgb(var(--c-flame-hot))' : 'rgb(var(--c-night)/0.85)'}
                    strokeWidth={l.type === 'capital' ? 2.4 : 1}
                    className="transition-[r,stroke] duration-300 ease-vigil"
                  />
                  {/* generous hit area, comfortably past the 44px guidance */}
                  <circle cx={x} cy={y} r="16" fill="transparent" />
                </g>
              )
            })}

            {/* selected label */}
            <g pointerEvents="none" key={`label-${place}`} className={styles.mapLabel} data-quiet={stillness}>
              <line
                x1={selX + 8} y1={selY - 8} x2={selX + 26} y2={selY - 26}
                stroke="rgb(var(--c-flame-hot))" strokeWidth="1"
              />
              <text
                x={selX + 30} y={selY - 30}
                fill="rgb(var(--c-bone))"
                fontSize="15"
                fontStyle="italic"
                fontFamily="Fraunces, serif"
                stroke="rgb(var(--c-night-2))" strokeWidth="3" paintOrder="stroke" strokeLinejoin="round"
                textAnchor={selX > 300 ? 'end' : 'start'}
              >
                {loc.name[lang]}
              </text>
            </g>
          </svg>
          {/* the way already travelled, and the traveller: their own layers */}
          <svg className={styles.trail} viewBox="60 50 335 420" aria-hidden="true">
            <path ref={trailRef} d={ROUTE_PATH} fill="none" strokeDasharray={ROUTE_LENGTH} strokeDashoffset={ROUTE_LENGTH} />
          </svg>
          <div ref={lightRef} className={styles.traveller} aria-hidden="true" />
          </div>
          </div>
          </div>
          <div className={styles.mapSelection}>
            <span>{c.place}</span>
            <strong>{loc.name[lang]}</strong>
          </div>
          <p className="relative z-[2] border-t border-bone/15 px-1 pt-4 text-xs leading-relaxed text-ash">{experience.mapNote[lang]}</p>
          <p className={styles.credit}>{c.source} · <a href="https://www.geoboundaries.org/api/current/gbOpen/LKA/ADM2/" target="_blank" rel="noopener noreferrer">geoBoundaries</a> / <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">© OpenStreetMap</a> · ODbL</p>
        </div>

        {/* ——— side panel ——— */}
        <div className={`flex flex-col gap-5 lg:sticky lg:top-28 lg:self-start ${styles.panel}`}>
          <div className={styles.choices} role="group" aria-label={c.places}>
            {(Object.keys(locations) as LocationKey[]).map(key => (
              <button key={key} type="button" onClick={() => selectPlace(key)} aria-pressed={key === place}>{locations[key].name[lang]}</button>
            ))}
          </div>
          <div className={styles.line} aria-live="polite" aria-atomic="true">
            <div ref={lineRef} className={styles.lineStick}>
            <div key={`${place}-${lang}`} className={styles.detailPanel} data-quiet={stillness}>
              <p className={styles.detailKind}>{c.place}</p>
              <h3 className="lang-title font-display text-[32px] italic leading-tight text-flame">{loc.name[lang]}</h3>
              <p className="mb-3 mt-1 font-tamil text-sm text-ash">{loc.tamil}</p>
              <p className={`mt-5 text-[17px] leading-[1.8] text-bone-dim ${styles.desc}`}>{loc.desc[lang]}</p>
              <p className={`mt-6 font-mono text-[10px] leading-relaxed tracking-wide text-ash ${styles.coords}`}><span className="mb-2 block">{c.coordinates}</span>{loc.coords[1].toFixed(4)}° N · {loc.coords[0].toFixed(4)}° E</p>
            </div>
            </div>
          </div>
        </div>
      </div>
      <ChapterEnd id="patrie" />
    </section>
  )
}
