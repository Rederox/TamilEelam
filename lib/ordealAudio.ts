'use client'

/**
 * The ambient sound, which the reader has to ask for.
 *
 * Never starts itself. Every browser refuses to make sound before a user
 * gesture, and a vigil for the dead should refuse to as well. What it plays
 * are the places (lib/soundscape.ts — the fire, the sea, the dawn…), each
 * silent until the reader is there: no music, no instrument.
 */

import { startSoundscape, stopSoundscape, type Layer } from './soundscape'
import { absenceLayer } from './sounds/absence'
import { dawnLayer } from './sounds/dawn'
import { fireLayer } from './sounds/fire'
import { lampLayer } from './sounds/lamp'
import { landLayer } from './sounds/land'
import { hallLayer, nightLayer, rainLayer } from './sounds/places'
import { seaLayer, shellsLayer } from './sounds/sea'
import { SFX_FILES } from './sfx'

/** every place that has a sound, in the order the page reaches them (lib/soundscape.ts starts each one a place ahead) */
const LAYERS: Layer[] = [nightLayer, landLayer, absenceLayer, fireLayer, hallLayer, shellsLayer, seaLayer, rainLayer, dawnLayer, lampLayer]

type LegacyWindow = Window & { webkitAudioContext?: typeof AudioContext }

let ctx: AudioContext | null = null

export function isOrdealAudioAvailable(): boolean {
  if (typeof window === 'undefined') return false
  return !!(window.AudioContext || (window as LegacyWindow).webkitAudioContext)
}

export function isOrdealAudioRunning(): boolean {
  return ctx !== null
}

/** Must be called from inside a user gesture (a click), or the browser refuses it. */
export async function startOrdealAudio(): Promise<void> {
  if (ctx || typeof window === 'undefined') return
  const Ctor = window.AudioContext || (window as LegacyWindow).webkitAudioContext
  if (!Ctor) throw new Error('Audio unavailable')

  // An iPhone whose ringer switch is off silences Web Audio, unless the page says this is playback, like music (Safari 16.4+).
  // shortcut: older iPhones stay silent with the switch off; the fix there is a silent <audio> element started in this same gesture
  const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
  if (session) session.type = 'playback'

  const audio = new Ctor()
  ctx = audio
  try { await audio.resume() } catch (error) { stopOrdealAudio(); throw error }
  if (ctx !== audio) return
  // every control that shows the sound (hooks/useAmbience.ts) follows this
  window.dispatchEvent(new Event('vigil-audio-change'))
  startSoundscape(audio, LAYERS, SFX_FILES)
}

export function stopOrdealAudio(): void {
  if (!ctx) return
  stopSoundscape()
  const audio = ctx
  ctx = null
  window.dispatchEvent(new Event('vigil-audio-change'))
  // the soundscape fades itself out; close the context once it has
  window.setTimeout(() => audio.close().catch(() => {}), 600)
}
