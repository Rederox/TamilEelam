'use client'

import { useEffect, useRef, type MutableRefObject } from 'react'
import { useTheme } from '@/context/ThemeContext'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { isSmallScreen, mountGL } from './mount'
import camp from './shore/camp'
import far from './shore/far'
import ground from './shore/ground'
import lamps from './shore/lamps'
import offering from './shore/offering'
import shells from './shore/shells'
import { lit, MAX_LIGHTS, toward, type Film, type ShoreContext, type ShoreState } from './shore/world'

type Vec = [number, number, number]
const DUNE: { at: Vec; look: Vec; drift: number } = { at: [0, 4.2, 0], look: [0, 0, -42], drift: 2.4 }
/** Where the camera stands and what it looks at, shot by shot (metres; see shore/world.ts), and how far it walks toward it while the passage is read. */
const CAMERA: Record<number, { at: Vec; look: Vec; drift: number }> = {
  // the strip from above, along its length: the sea on one side, the lagoon on the other
  0: { at: [-170, 44, 4], look: [80, 0, 2], drift: 14 },
  // from the top of the dune: the camp, then the lamps, between the reader and the water
  2: DUNE,
  3: DUNE,
  // down on the sand, an arm's length from the shell of kanji (shore/offering sets it where these look)
  4: { at: [-2.01, 0.26, -14.6], look: [-2.01, 0.022, -16.1], drift: 0.1 },
  5: { at: [-2.01, 0.26, -14.6], look: [-2.01, 0.022, -16.1], drift: 0 },
  6: DUNE,
  // standing: the horizon
  7: { at: [0, 2.2, -6], look: [0, 1.2, -42], drift: 1 },
  // years later: the shell again, beside the lamp that stayed
  9: { at: [1.67, 0.26, -19.95], look: [1.67, 0.022, -21.45], drift: 0.1 },
}
/** How long the camera takes to be most of the way to a new place, seconds. */
const SETTLE = 0.95
/** A critically damped spring, one number at a time (`velocity` is kept in `v[i]`): it starts without a jerk, never overshoots,
    and a change of mind half way bends the move instead of starting it again. */
function damp(from: number, to: number, v: number[], i: number, dt: number) {
  const omega = 2 / SETTLE, x = omega * dt, decay = 1 / (1 + x + 0.48 * x * x + 0.235 * x * x * x)
  const off = from - to, push = (v[i] + omega * off) * dt
  v[i] = (v[i] - omega * push) * decay
  return to + (off + push) * decay
}

/**
 * The shore at Mullivaikkal, as one place: sky, sea, lagoon and sand
 * (shore/ground), the shells (shore/shells) and what burns beyond the frame
 * (shore/far), the shelters (shore/camp), the lamps (shore/lamps), the kanji
 * (shore/offering), seen by one camera that the reader's scroll moves. This
 * file is the camera and the clock; what is seen is in gl/shore. Nothing is
 * drawn in reduced motion or without WebGL: the chapter's own background
 * stands in.
 */
export default function GlShore({ film }: { film: MutableRefObject<Film> }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { theme } = useTheme()
  const paper = theme === 'paper'
  const stillness = useReducedMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas || stillness) return

    return mountGL(canvas, (three) => {
      const scene = new three.Scene()
      const camera = new three.PerspectiveCamera(36, 1, 0.1, 9000)
      const lights = Array.from({ length: MAX_LIGHTS }, () => new three.Vector4())
      const ctx: ShoreContext = {
        uniforms: {
          uTime: { value: 0 }, uPaper: { value: paper ? 1 : 0 }, uLights: { value: lights }, uFlash: { value: new three.Vector4(-1, 0, 0, 0) }, uShade: { value: new three.Vector4(-1, 0.26, 0, 1) },
          uNarrow: { value: 0 }, uAgitation: { value: 0 }, uCalm: { value: 0 }, uGlow: { value: 0 }, uBlood: { value: 0 },
        },
        lights,
        small: isSmallScreen(),
        blast: new three.Vector4(),
        jolt: { value: 0 },
      }
      // (the shells before what adds their light to the sky's)
      const parts = [ground, shells, far, camp, lamps, offering].map((make) => make(three, ctx))
      for (const part of parts) scene.add(part.object)

      const u = ctx.uniforms
      const state: ShoreState = { t: 0, dt: 0, shot: -1, q: 0, cut: true, lit: 0 }
      // the camera never jumps: it is drawn to where each shot stands (see damp)
      const at = new three.Vector3(), look = new three.Vector3(), ahead = new three.Vector3()
      const speed = [0, 0, 0, 0, 0, 0]
      let drift = 0, warmed = 0

      return {
        scene,
        camera,
        // a wide screen at full sharpness is four million pixels of water, smoke and fire sixty times a second: it is a night scene, drawn a little softer
        maxDpr: ctx.small ? 1 : 1.5,
        update: (t, dt) => {
          const { shot: wanted, q } = film.current
          const shot = CAMERA[wanted] ? wanted : 2
          const first = state.shot < 0
          Object.assign(state, { t, dt, shot, q, cut: first, lit: lit(shot, q) })
          const { at: a, look: l } = CAMERA[shot]
          if (first) { at.set(...a); look.set(...l); drift = q - 0.5 }
          else {
            at.set(damp(at.x, a[0], speed, 0, dt), damp(at.y, a[1], speed, 1, dt), damp(at.z, a[2], speed, 2, dt))
            look.set(damp(look.x, l[0], speed, 3, dt), damp(look.y, l[1], speed, 4, dt), damp(look.z, l[2], speed, 5, dt))
          }
          // the reader's scroll walks the camera a little way in; eased, or each notch of a wheel would be a step
          drift = toward(drift, q - 0.5, state, 0.9)
          camera.position.copy(at).addScaledVector(ahead.copy(look).sub(at).normalize(), CAMERA[shot].drift * drift)
          const jolt = ctx.jolt.value
          if (jolt > 0.0005) { camera.position.x += jolt * Math.sin(t * 61 + 1); camera.position.y += jolt * Math.sin(t * 47) }
          camera.lookAt(look)

          u.uTime.value = t
          u.uNarrow.value = toward(u.uNarrow.value, shot === 0 ? q * q * (3 - 2 * q) : 1, state, 0.5)
          u.uAgitation.value = toward(u.uAgitation.value, shot === 2 ? 1 : 0, state, 3)
          u.uCalm.value = toward(u.uCalm.value, shot === 5 ? 1 : 0, state, 2.5)
          u.uGlow.value = toward(u.uGlow.value, shot === 9 ? 1 : shot === 7 ? 0.45 : 0, state, 4)
          // it comes with the shells, stays through the count, and the years wash it out
          u.uBlood.value = toward(u.uBlood.value, shot === 2 ? 0.25 + 0.75 * q : shot === 9 || shot === 0 ? 0 : shot === 7 ? 0.4 : 0.7, state, 3)
          for (const part of parts) part.update(state)
          // Every shader is built in the first frames, one part a frame, while the scene is still coming up the page:
          // a thing drawn for the first time in the middle of the film would stall it for as long as its shader takes.
          if (warmed < parts.length) parts[warmed++].object.traverse((thing) => { thing.visible = true })
        },
        resize: (w, h) => {
          // beside the words on a wide screen: what the camera looks at sits at a quarter of the width, not at its middle
          if (w >= 1024) camera.setViewOffset(w * 1.48, h, w * 0.48, 0, w, h)
          else camera.clearViewOffset()
        },
      }
    })
  }, [paper, stillness, film])

  if (stillness) return null
  // a new canvas with each theme: mountGL gives the old one's context back for good when the scene is rebuilt
  return <canvas key={theme} ref={canvasRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
}
