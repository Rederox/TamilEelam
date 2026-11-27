'use client'

/**
 * What the page does, heard: a shot when a bullet strikes the wall, a stamp
 * when it comes down on an act, a slip falling into the ballot box, a year
 * ticking past in a life.
 *
 * Each sound is a short recording (public/audio, credited in
 * data/soundCredits.ts), played on the ambience's own context and bus, so
 * it is silent while the ambience is off. It is also silent when the motion
 * it belongs to is not shown (reduced motion, quiet reading): no sound for a
 * stamp that does not fall.
 */

import { prefersReducedMotion } from './motion'
import { playOnce } from './soundscape'
import { excerpt } from './sounds/bed'

export type Sfx = 'shot' | 'stamp' | 'typewriter' | 'match' | 'paper' | 'pencil' | 'flag' | 'ignite' | 'page' | 'clock' | 'bell'

const FILES: Sfx[] = ['shot', 'stamp', 'typewriter', 'match', 'paper', 'pencil', 'flag', 'ignite', 'page', 'clock', 'bell']

/** one tick of clock.mp3 */
export const TICK = { from: 1.505, length: 0.12 }

interface Options {
  /** seconds from now */
  at?: number
  gain?: number
  rate?: number
  /** -1..1 */
  pan?: number
  /** where in the recording to start, and for how long (default: all of it) */
  from?: number
  length?: number
  fadeOut?: number
  /** play even when motion is reduced: the sound of a gesture, not of an animation */
  always?: boolean
}

/** Fetched as soon as the ambience starts (they are small), so a sound is there when it is first needed. */
export const SFX_FILES = FILES.map((name) => `${name}.mp3`)

export function sfx(name: Sfx, { at = 0, gain = 1, rate = 1, pan = 0, from = 0, length, fadeOut = 0.15, always = false }: Options = {}): void {
  if (!always && prefersReducedMotion()) return
  playOnce((kit, out) => {
    const when = kit.audio.currentTime + 0.01 + at
    kit.sample(`${name}.mp3`).then((buf) => {
      // still decoding when its moment came: a late sound is worse than none
      if (!buf || !kit.alive() || when < kit.audio.currentTime - 0.08) return
      const p = kit.pan(pan)
      p.connect(out)
      excerpt(kit, p, buf, { from, length: length ?? buf.duration - from, gain, rate, fadeIn: 0.003, fadeOut, when: Math.max(when, kit.audio.currentTime + 0.005) })
    })
  })
}

/** Calls `fn` once, the first time `el` is given the class `in` (useReveal's mark that it has been seen). */
export function whenRevealed(el: Element, fn: () => void): () => void {
  if (el.classList.contains('in')) return () => {}
  const mo = new MutationObserver(() => {
    if (!el.classList.contains('in')) return
    mo.disconnect()
    fn()
  })
  mo.observe(el, { attributes: true, attributeFilter: ['class'] })
  return () => mo.disconnect()
}

/** A random point in [a, b). */
export const rand = (a: number, b: number) => a + Math.random() * (b - a)
