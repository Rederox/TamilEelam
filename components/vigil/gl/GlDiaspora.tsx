'use client'

import { useEffect, useRef, type MutableRefObject } from 'react'
import { districts } from '@/data/districts'
import { useTheme } from '@/context/ThemeContext'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { isSmallScreen, mountGL } from './mount'

/** The districts the atlas of chapter IX highlights: the homeland as the site itself draws it. */
const HOMELAND = ['jaffna', 'kilinochchi', 'mannar', 'mullaitivu', 'vavuniya', 'trincomalee', 'batticaloa', 'ampara', 'puttalam']

type Ring = { points: number[]; box: [number, number, number, number] }

/** The rings of the homeland, from the atlas paths (M/L/Z only). */
function rings(): Ring[] {
  const out: Ring[] = []
  for (const district of districts) {
    if (!HOMELAND.includes(district.id)) continue
    for (const part of district.path.split('M').slice(1)) {
      const points = part.replace('Z', '').split('L').flatMap((pair) => pair.split(',').map(Number))
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
      for (let i = 0; i < points.length; i += 2) {
        x0 = Math.min(x0, points[i]); x1 = Math.max(x1, points[i])
        y0 = Math.min(y0, points[i + 1]); y1 = Math.max(y1, points[i + 1])
      }
      out.push({ points, box: [x0, y0, x1, y1] })
    }
  }
  return out
}

/** Even-odd, over every ring whose box holds the point: an island inside a lagoon inside a district comes out right. */
function inside(all: Ring[], x: number, y: number) {
  let hit = false
  for (const { points, box } of all) {
    if (x < box[0] || x > box[2] || y < box[1] || y > box[3]) continue
    for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
      const xi = points[i], yi = points[i + 1], xj = points[j], yj = points[j + 1]
      if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) hit = !hit
    }
  }
  return hit
}

// deterministic: the same land of lights at every visit
function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const VERT = /* glsl */ `
attribute vec3 aAway;   // where this light goes: x, y across the screen and beyond, z how near the reader it passes
attribute vec3 aSeed;   // when it leaves, how it flickers, whether it stays
uniform float uTime;
uniform float uProgress;  // the reader's scroll through the opening, 0..1
uniform float uIntro;     // the lamps being lit, 0..1, once
uniform float uAspect;
uniform vec2 uCenter;
uniform float uScale;
uniform float uPix;
uniform vec2 uPointer;
varying float vAlpha;
varying float vNear;

void main() {
  // nearly half of them never leave: the land is still there, dimmer
  float stays = step(0.55, aSeed.z);
  float leave = aSeed.x * 0.5;
  float t = smoothstep(leave, leave + 0.42, uProgress) * (1.0 - stays);

  vec2 home = uCenter + position.xy * uScale;
  float near = aAway.z * t;
  // they do not slide away: they rise first, then go, each on its own curve
  vec2 pos = mix(home, aAway.xy * vec2(uAspect, 1.0), t);
  pos.y += sin(t * 3.14159) * 0.16 * (aSeed.y - 0.35);
  // the ones that come toward the reader pass wide of the frame: the reader is among them
  pos *= 1.0 + near * 1.5 + uProgress * 0.12 * t;
  pos += uPointer * (0.012 + near * 0.05);

  gl_Position = vec4(pos.x / uAspect, pos.y, 0.0, 1.0);

  float lit = smoothstep(aSeed.y * 0.82, aSeed.y * 0.82 + 0.18, uIntro);
  float flicker = 0.78 + 0.22 * sin(uTime * (0.5 + aSeed.y * 1.6) + aSeed.x * 43.0);
  vAlpha = lit * flicker * mix(1.0, 0.62, stays * uProgress) * mix(0.9, 1.0, t);
  vNear = near;
  gl_PointSize = (4.0 + aSeed.y * 3.0 + near * 34.0 + t * 1.6) * uPix;
}
`

const FRAG = /* glsl */ `
precision mediump float;
uniform float uPaper;
varying float vAlpha;
varying float vNear;

void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;   // 0 at the wick, 1 at the edge
  // a lamp: a small bright heart and the glow around it; one that passes close is all glow
  float heart = 1.0 - smoothstep(0.0, mix(0.36, 0.95, vNear), d);
  float glow = pow(max(0.0, 1.0 - d), 2.4) * 0.6;
  // lamplight, never white; the near ones are softer and paler, which reads as depth
  vec3 col = mix(vec3(1.0, 0.62, 0.2), vec3(1.0, 0.82, 0.46), heart * 0.7 + vNear * 0.3);
  float a = (heart * mix(1.0, 0.26, vNear) + glow * mix(1.0, 0.5, vNear)) * vAlpha;
  if (uPaper > 0.5) {
    // on the sheet a lamp is flag yellow laid flat; only the land keeps an amber heart, so it holds on white
    // and no dark speck passes behind the words; the ones that come near are soft washes
    float core = (1.0 - smoothstep(0.0, 0.36, d)) * (1.0 - smoothstep(0.0, 0.08, vNear));
    vec3 ink = mix(vec3(1.0, 0.831, 0.0), vec3(0.541, 0.376, 0.0), core);
    float edge = 1.0 - smoothstep(mix(0.62, 0.0, vNear), 1.0, d);
    gl_FragColor = vec4(ink, edge * mix(1.0, 0.25, sqrt(vNear)) * vAlpha);
  } else {
    gl_FragColor = vec4(col * a, a);
  }
}
`

/**
 * The opening: the homeland drawn in lamps, and the lamps leaving it.
 *
 * Each light stands somewhere inside the districts the atlas highlights. The
 * reader's scroll (`progress`, 0..1) sends them out, one after another, across
 * the dark and past the reader; nearly half stay, dimmer, where the land
 * is. Nothing here is a count or a map of where anyone lives: the lights are
 * placed at random and go nowhere that has a name.
 */
export default function GlDiaspora({ progress }: { progress: MutableRefObject<number> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { theme } = useTheme()
  const paper = theme === 'paper'
  const stillness = useReducedMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || stillness) return
    // a phone held in the hand draws only when the reader moves: nothing flickers on a clock there
    const rests = window.matchMedia('(pointer: coarse)').matches
    let px = 0, py = 0

    return mountGL(canvas, (three) => {
      const scene = new three.Scene()
      const camera = new three.OrthographicCamera(-1, 1, 1, -1, 0, 1)
      const count = isSmallScreen() ? 2200 : 4400
      const land = rings()
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity
      for (const { box } of land) { x0 = Math.min(x0, box[0]); y0 = Math.min(y0, box[1]); x1 = Math.max(x1, box[2]); y1 = Math.max(y1, box[3]) }
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, size = y1 - y0

      const rand = random(1976)
      const home = new Float32Array(count * 3)
      const away = new Float32Array(count * 3)
      const seeds = new Float32Array(count * 3)
      // shortcut: rejection sampling, about four tries a light; a few tens of milliseconds once, after the opening is shown
      for (let i = 0, tries = 0; i < count && tries < count * 40; tries++) {
        const x = x0 + rand() * (x1 - x0), y = y0 + rand() * (y1 - y0)
        if (!inside(land, x, y)) continue
        home[i * 3] = (x - cx) / size
        home[i * 3 + 1] = -(y - cy) / size
        away[i * 3] = (rand() - 0.5) * 2.3
        away[i * 3 + 1] = (rand() - 0.5) * 2.2
        away[i * 3 + 2] = Math.pow(rand(), 2.2)
        seeds[i * 3] = rand(); seeds[i * 3 + 1] = rand(); seeds[i * 3 + 2] = rand()
        i++
      }

      const geo = new three.BufferGeometry()
      geo.setAttribute('position', new three.BufferAttribute(home, 3))
      geo.setAttribute('aAway', new three.BufferAttribute(away, 3))
      geo.setAttribute('aSeed', new three.BufferAttribute(seeds, 3))
      const mat = new three.ShaderMaterial({
        vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, depthTest: false,
        blending: paper ? three.NormalBlending : three.AdditiveBlending,
        uniforms: {
          uTime: { value: 0 }, uProgress: { value: 0 }, uIntro: { value: 0 }, uAspect: { value: 1 },
          uCenter: { value: new three.Vector2(0, 0) }, uScale: { value: 1 }, uPix: { value: 1 },
          uPointer: { value: new three.Vector2(0, 0) }, uPaper: { value: paper ? 1 : 0 },
        },
      })
      const points = new three.Points(geo, mat)
      points.frustumCulled = false
      scene.add(points)

      const u = mat.uniforms
      return {
        scene,
        camera,
        update: (t, dt) => {
          const intro = Math.min(1, u.uIntro.value + dt / 3.2)
          const target = progress.current
          const eased = u.uProgress.value + (target - u.uProgress.value) * Math.min(1, dt * 6)
          const moving = intro < 1 || Math.abs(target - eased) > 0.0004
          u.uIntro.value = intro
          u.uProgress.value = moving ? eased : target
          const pointer = u.uPointer.value as { x: number; y: number }
          pointer.x += (px - pointer.x) * Math.min(1, dt * 2.4)
          pointer.y += (py - pointer.y) * Math.min(1, dt * 2.4)
          // still to be seen, with nothing to change: drawn, then left alone until the reader moves
          if (rests && !moving) return 'rest'
          u.uTime.value = t
        },
        pointer: (x, y) => { px = x; py = -y },
        resize: (w, h, dpr) => {
          const aspect = w / h
          u.uAspect.value = aspect
          // sized on the land, which is sized on the screen: on a tall screen the lamps are larger, not lost
          u.uPix.value = dpr * Math.max(0.85, Math.min(1.9, h / 640))
          // beside the words on a wide screen, above them on an upright one
          const upright = aspect < 0.9
          ;(u.uCenter.value as { set: (x: number, y: number) => void }).set(upright ? 0 : aspect * 0.44, upright ? 0.47 : -0.02)
          u.uScale.value = upright ? Math.min(0.8, aspect * 1.7) : 1.56
        },
      }
    })
  }, [paper, stillness, progress])

  if (stillness) return null
  // a new canvas with each theme: mountGL gives the old one's context back for good when the scene is rebuilt
  return <canvas key={theme} ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
}
