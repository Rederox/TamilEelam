'use client'

/**
 * The lighting of a lamp: a match taken to the wick, and a bell, as at any
 * lighting of a lamp. The bell is a real ghanta, a brass ritual bell, struck
 * once; the match is a real one, struck.
 */

import { playOnce } from '../soundscape'
import { excerpt } from './bed'

/** Silent unless the ambience is on. */
export function lightLamp(): void {
  playOnce((kit, out) => {
    const { audio } = kit
    const t = audio.currentTime + 0.01

    kit.sample('match.mp3').then((buf) => {
      if (buf && kit.alive()) excerpt(kit, out, buf, { from: 0, length: 2.2, gain: 1.6, fadeIn: 0.003, fadeOut: 0.8, when: Math.max(t, audio.currentTime + 0.01) })
    })

    // one strike of the ghanta, left to ring out, a little of it in the room
    const room = audio.createGain()
    room.gain.value = 0.5
    room.connect(kit.room)
    const ring = audio.createGain()
    ring.connect(out)
    ring.connect(room)
    kit.sample('bell.mp3').then((buf) => {
      if (buf && kit.alive()) excerpt(kit, ring, buf, { from: 0.05, length: 3.6, gain: 1.4, fadeIn: 0.005, fadeOut: 1.4, when: Math.max(t + 0.26, audio.currentTime + 0.02) })
    })
  })
}
