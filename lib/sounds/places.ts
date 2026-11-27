'use client'

/**
 * Three places that are a single recording each, heard through `distance`
 * so they open up as the reader comes in.
 *
 * The night, at the threshold and around the portrait: crickets, nothing
 * else. The hall at Vaddukoddai in 1976: a crowd talking low while it waits,
 * filling the room. Maaveerar Naal, the 27th of November: the north-east
 * monsoon, soft rain on a tiled roof.
 */

import type { Layer } from '../soundscape'
import { bed, distance } from './bed'

export const nightLayer: Layer = {
  channel: 'night',
  peak: 0.5,
  start(kit, out) {
    const far = distance(kit, 1500)
    far.node.connect(out)
    bed(kit, far.node, 'crickets.mp3', { crossfade: 4 })
    return far.near
  },
}

export const hallLayer: Layer = {
  channel: 'hall',
  peak: 0.45,
  start(kit, out) {
    const far = distance(kit, 600, 9000)
    far.node.connect(out)
    // a hall: much of what is heard comes back off its walls
    const send = kit.audio.createGain()
    send.gain.value = 0.5
    far.node.connect(send)
    send.connect(kit.room)
    bed(kit, far.node, 'crowd.mp3', { crossfade: 3, span: [10, 18] })
    return far.near
  },
}

export const rainLayer: Layer = {
  channel: 'rain',
  peak: 0.6,
  start(kit, out) {
    const far = distance(kit, 700)
    far.node.connect(out)
    bed(kit, far.node, 'rain.mp3', { crossfade: 4, span: [18, 30] })
    return far.near
  },
}
