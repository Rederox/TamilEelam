'use client'

import { useEffect, useRef, type MutableRefObject } from 'react'
import type { BufferGeometry, Material } from 'three'
import { useTheme } from '@/context/ThemeContext'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { mountGL } from './mount'

/** One slip: where it is held before it comes down (slip-widths beside the slot, slip-heights above it), its tilt in degrees, when and for how long along the scroll (ChPromesse SLIPS). */
export type Slip = [x: number, up: number, tilt: number, at: number, span: number]

/* The box, in metres: its body, the thickness of its boards, its lid and the slot cut in it. */
const W = 0.4, H = 0.25, D = 0.3, T = 0.015
const LID = 0.018, OVER = 0.007
const SLOT = [0.17, 0.015] as const
const TOP = H + LID
/** a slip of paper, folded once */
const SW = 0.14, SH = (SW * 2) / 3
/** the three planks of each wall, bottom to top: sawn by hand, no two alike */
const ROWS = [0.086, 0.079, 0.085]

/* Wood as a solid, not a picture laid on a face: each board is cut out of its
   own trunk (aSeed), so the rings that run as lines along a face come out as
   arcs on its end. p is in the board's own frame, metres, x along its length. */
const WOOD = /* glsl */ `
varying vec3 vP;
varying vec3 vSeed;
varying vec3 vHalf;
varying vec3 vSlot;
float woodHash(vec3 p) {
  p = fract(p * 0.3183099 + 0.1);
  p *= 17.0;
  return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
}
float woodNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x);
  f = f * f * (3.0 - 2.0 * f);
  return mix(
    mix(mix(woodHash(i), woodHash(i + vec3(1, 0, 0)), f.x), mix(woodHash(i + vec3(0, 1, 0)), woodHash(i + vec3(1, 1, 0)), f.x), f.y),
    mix(mix(woodHash(i + vec3(0, 0, 1)), woodHash(i + vec3(1, 0, 1)), f.x), mix(woodHash(i + vec3(0, 1, 1)), woodHash(i + vec3(1, 1, 1)), f.x), f.y), f.z);
}
vec3 woodColour(vec3 p, vec3 seed, vec3 half_, vec3 slot, out float rough, out float relief) {
  vec3 s = p + seed * 3.7;
  // the trunk's axis runs along the board, a little askew and never quite straight
  vec2 c = vec2(seed.y * 0.5 - 0.1, -0.05 - 0.09 * seed.z) + p.x * vec2(0.05, 0.2) * (seed.x - 0.5) * 2.0;
  vec2 yz = p.yz - c + 0.007 * vec2(woodNoise(vec3(s.x * 5.0, s.yz * 14.0)), woodNoise(vec3(s.x * 5.0 + 9.0, s.yz * 14.0 + 4.0)));
  // (no two years alike in width)
  float rings = length(yz) * 64.0 + 1.1 * woodNoise(vec3(s.x * 0.9, s.yz * 6.0)) + 0.45 * woodNoise(vec3(s.x * 4.0, s.yz * 31.0));
  // where a branch left the trunk, on about one board in two: the years bend round it
  vec2 k = (p.xy - (seed.xy - 0.5) * half_.xy * vec2(1.4, 1.1)) * vec2(0.5, 1.0);
  float knot = step(0.5, seed.z) * exp(-dot(k, k) / 0.00026);
  rings += 5.0 * knot;
  float f = fract(rings);
  // a year of growth: pale and fast, darker and slower as the summer goes, and it ends on a line
  float late = f * f * f * (1.0 - smoothstep(0.94, 1.0, f));
  // (rings finer than a pixel are their own average, not a moiré)
  late *= 1.0 - smoothstep(0.22, 0.7, fwidth(rings));
  // (on the sawn end of a board the years are there, but faint: it is rough, and it has taken the dirt)
  late *= 1.0 - 0.7 * step(half_.x - 0.0016, abs(p.x));
  float fibre = woodNoise(vec3(s.x * 14.0, s.yz * 520.0)) * 0.6 + woodNoise(vec3(s.x * 30.0, s.yz * 240.0)) * 0.4;
  // (fibres finer than a pixel are their own average too)
  fibre = mix(0.5, fibre, 1.0 - smoothstep(0.35, 1.1, fwidth(s.y * 520.0) + fwidth(s.z * 520.0)));
  float streak = woodNoise(vec3(s.x * 7.0, s.yz * 110.0));
  float cloud = woodNoise(s * vec3(5.0, 19.0, 19.0));
  vec3 col = mix(vec3(0.54, 0.43, 0.31), vec3(0.35, 0.255, 0.17), late * (0.45 + 0.45 * streak));
  col = mix(col, vec3(0.27, 0.18, 0.11), 0.85 * smoothstep(0.35, 0.95, knot));
  col *= (0.76 + 0.18 * fibre + 0.28 * cloud) * (0.88 + 0.24 * seed.x);
  // it has stood in store rooms between elections: the colour has gone out of it in places
  col = mix(col, vec3(dot(col, vec3(0.34))) * vec3(1.03, 1.0, 0.95), 0.18 + 0.3 * woodNoise(s * vec3(3.0, 11.0, 11.0) + 5.0));
  // years of hands and tables: the arrises are rubbed pale
  vec3 d = half_ - abs(p);
  float arris = d.x + d.y + d.z - max(d.x, max(d.y, d.z)) - min(d.x, min(d.y, d.z));
  col = mix(col, col * 1.22 + 0.035, 0.6 * (1.0 - smoothstep(0.0, 0.0035, arris + (woodNoise(s * 70.0) - 0.5) * 0.005)));
  // dust and damp come up from whatever it stands on
  col *= 0.8 + 0.2 * smoothstep(0.0, 0.1, slot.z);
  // no daylight goes down a slot this narrow: its walls are dark from the first millimetre
  if (slot.x > 0.0 && abs(p.x) < slot.x + 0.0002 && abs(p.y) < slot.y + 0.0002) col *= 0.05 + 0.4 * smoothstep(half_.z - 0.004, half_.z, p.z);
  rough = 0.9 - 0.22 * late;
  // the soft wood wears down between the hard bands (metres)
  relief = 0.00012 * (0.5 - 0.5 * cos(6.2832 * f)) * (1.0 - smoothstep(0.1, 0.5, fwidth(rings))) + 0.00016 * fibre;
  return col;
}
`

/**
 * The ballot box of 1977 as a thing in a room: boards with their own grain,
 * a slot cut through the lid, a hasp and its padlock, daylight from a window
 * on the left and the shadows it casts. The reader's scroll casts the slips
 * (`progress`, 0..1), exactly as the drawing under it does: that drawing (the
 * SVG in ChPromesse) is what is shown in reduced motion, in quiet reading and
 * without WebGL, and it steps aside only once this is on screen (`data-drawn`
 * on the parent).
 */
export default function GlBallot({ progress, slips, className = '' }: { progress: MutableRefObject<number>; slips: Slip[]; className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const { theme } = useTheme()
  const paper = theme === 'paper'
  const stillness = useReducedMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    const gate = canvas?.parentElement
    if (!canvas || !gate || stillness) return

    const unmount = mountGL(canvas, (three) => {
      const scene = new three.Scene()
      const camera = new three.PerspectiveCamera(30, 1, 0.1, 10)
      camera.position.set(0.64, 0.93, 1.31)
      camera.lookAt(0, 0.26, 0)

      // daylight from a window on the left, and what the room gives back
      const sun = new three.DirectionalLight(0xfff0dc, 3.1)
      sun.position.set(-0.75, 1.25, 0.85)
      sun.target.position.set(0, 0.2, 0)
      sun.castShadow = true
      sun.shadow.mapSize.set(1024, 1024)
      Object.assign(sun.shadow.camera, { left: -0.6, right: 0.6, top: 0.7, bottom: -0.5, near: 0.2, far: 4 })
      sun.shadow.camera.updateProjectionMatrix()
      // (a window is a wide light: its shadows have soft edges)
      sun.shadow.radius = 5
      sun.shadow.blurSamples = 12
      sun.shadow.bias = -0.0004
      sun.shadow.normalBias = 0.0025
      // (by day the room is the sheet: a blue sky lit the shadow on the cream page a cold grey)
      scene.add(sun, sun.target, new three.HemisphereLight(paper ? 0xddd3c3 : 0xc3cedb, 0x3a3128, 1.5))

      const wood = new three.MeshStandardMaterial()
      wood.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nattribute vec3 aSeed;\nattribute vec3 aHalf;\nattribute vec2 aSlot;\nvarying vec3 vP;\nvarying vec3 vSeed;\nvarying vec3 vHalf;\nvarying vec3 vSlot;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvP = position; vSeed = aSeed; vHalf = aHalf; vSlot = vec3(aSlot, (modelMatrix * vec4(position, 1.0)).y);')
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', `#include <common>\n${WOOD}`)
          // (the colours above are as seen; three lights in linear light)
          .replace('#include <color_fragment>', '#include <color_fragment>\nfloat woodRough;\nfloat woodRelief;\ndiffuseColor.rgb = pow(woodColour(vP, vSeed, vHalf, vSlot, woodRough, woodRelief), vec3(2.2));')
          .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = woodRough;')
          // that relief, in the light: the surface's slope from one pixel to the next
          .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
            vec3 woodX = dFdx(-vViewPosition), woodY = dFdy(-vViewPosition);
            vec3 woodR1 = cross(woodY, normal), woodR2 = cross(normal, woodX);
            float woodDet = dot(woodX, woodR1);
            normal = normalize(abs(woodDet) * normal - sign(woodDet) * (dFdx(woodRelief) * woodR1 + dFdy(woodRelief) * woodR2));`)
      }
      const iron = new three.MeshStandardMaterial({ color: 0x6b6660, metalness: 0.35, roughness: 0.55 })
      const brass = new three.MeshStandardMaterial({ color: 0xa8873e, metalness: 0.4, roughness: 0.42 })

      // (the same box every time: the boards' small faults are drawn from a fixed sequence)
      let n = 11
      const chance = () => (n = (n * 16807) % 2147483647) / 2147483647

      /** A board, l long, w wide, t thick, its arrises planed off; `hole` cuts a slot through it. */
      const board = (l: number, w: number, t: number, hole?: readonly [number, number]) => {
        const b = 0.0013, x = l / 2 - b, y = w / 2 - b
        const shape = new three.Shape().moveTo(-x, -y).lineTo(x, -y).lineTo(x, y).lineTo(-x, y).closePath()
        if (hole) shape.holes.push(new three.Path().moveTo(-hole[0] / 2, -hole[1] / 2).lineTo(-hole[0] / 2, hole[1] / 2).lineTo(hole[0] / 2, hole[1] / 2).lineTo(hole[0] / 2, -hole[1] / 2).closePath())
        const geometry = new three.ExtrudeGeometry(shape, { depth: t - 2 * b, bevelEnabled: true, bevelSize: b, bevelThickness: b, bevelSegments: 2, curveSegments: 1 })
        geometry.translate(0, 0, b - t / 2)
        const count = geometry.attributes.position.count
        const fill = (v: number[]) => new three.BufferAttribute(Float32Array.from({ length: count * v.length }, (_, i) => v[i % v.length]), v.length)
        geometry.setAttribute('aSeed', fill([chance(), chance(), chance()]))
        geometry.setAttribute('aHalf', fill([l / 2, w / 2, t / 2]))
        geometry.setAttribute('aSlot', fill(hole ? [hole[0] / 2, hole[1] / 2] : [0, 0]))
        return geometry
      }
      const box = new three.Group()
      scene.add(box)
      const add = (geometry: BufferGeometry, material: Material, x: number, y: number, z: number) => {
        const mesh = new three.Mesh(geometry, material)
        mesh.position.set(x, y, z)
        mesh.castShadow = mesh.receiveShadow = true
        box.add(mesh)
        return mesh
      }
      // nobody builds to a tenth of a millimetre
      const off = () => (chance() - 0.5) * 0.0012

      let y = 0
      for (const h of ROWS) {
        // front and back run the whole width; the sides are held between them, so the front boards show their end grain at the corners
        for (const z of [1, -1]) add(board(W, h - 0.0009, T), wood, off(), y + h / 2, z * (D / 2 - T / 2) + off())
        for (const x of [1, -1]) add(board(D - 2 * T, h - 0.0009, T), wood, x * (W / 2 - T / 2) + off(), y + h / 2, off()).rotation.y = Math.PI / 2
        // two nails at each end of a front plank
        for (const x of [1, -1]) for (const up of [0.27, 0.73]) {
          add(new three.CylinderGeometry(0.0021, 0.0021, 0.0012, 10), iron, x * (W / 2 - T / 2) + off(), y + h * up + off(), D / 2 + 0.0003).rotation.x = Math.PI / 2
        }
        y += h
      }
      add(board(W + 2 * OVER, D + 2 * OVER, LID, SLOT), wood, 0.0012, H + LID / 2 + 0.0004, 0).rotation.x = -Math.PI / 2
      // what is inside is not seen: a slip that has gone through the slot is gone, uncounted
      const dark = add(new three.PlaneGeometry(W - 2 * T, D - 2 * T), new three.MeshBasicMaterial({ color: 0x030201 }), 0, H - 0.035, 0)
      dark.rotation.x = -Math.PI / 2
      dark.castShadow = false

      // the hasp, folded down from the lid over a staple, and the padlock through it
      const front = D / 2 + OVER
      add(new three.BoxGeometry(0.024, 0.02, 0.0022), iron, 0, H + LID / 2, front + 0.0011)
      add(new three.BoxGeometry(0.019, 0.052, 0.002), iron, 0, H - 0.024, front - 0.0015).rotation.x = 0.096
      add(new three.BoxGeometry(0.03, 0.026, 0.0016), iron, 0, H - 0.04, D / 2 + 0.0008)
      add(new three.TorusGeometry(0.008, 0.0016, 8, 14, Math.PI), iron, 0, H - 0.04, D / 2 + 0.0008).rotation.set(0, Math.PI / 2, Math.PI / 2)
      const lock = new three.Group()
      lock.position.set(0, H - 0.0335, D / 2 + 0.0068)
      lock.rotation.set(0.1, 0, -0.07)
      box.add(lock)
      for (const [geometry, material, drop] of [
        [new three.TorusGeometry(0.0105, 0.0024, 8, 18, Math.PI), iron, -0.0105],
        [new three.BoxGeometry(0.034, 0.027, 0.012), brass, -0.024],
      ] as const) {
        const mesh = new three.Mesh(geometry, material)
        mesh.position.y = drop
        mesh.castShadow = mesh.receiveShadow = true
        lock.add(mesh)
      }

      // what it stands on
      const ground = new three.MeshStandardMaterial({ color: paper ? 0xd6cab4 : 0x39332c, roughness: 0.93, transparent: true })
      ground.onBeforeCompile = (shader) => {
        shader.vertexShader = shader.vertexShader
          .replace('#include <common>', '#include <common>\nvarying vec2 vTable;')
          .replace('#include <begin_vertex>', '#include <begin_vertex>\nvTable = (modelMatrix * vec4(position, 1.0)).xz;')
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', '#include <common>\nvarying vec2 vTable;')
          // the little light that gets under a box standing on a table, and the table let go into the page around it
          .replace('#include <color_fragment>', `#include <color_fragment>
            diffuseColor.rgb *= 0.4 + 0.6 * smoothstep(0.0, 0.07, length(max(abs(vTable) - vec2(${W / 2}, ${D / 2}), 0.0)));
            diffuseColor.a *= 1.0 - smoothstep(0.24, 0.47, length(vTable - vec2(0.05, -0.03)));`)
      }
      const table = new three.Mesh(new three.PlaneGeometry(1.4, 1.4), ground)
      table.rotation.x = -Math.PI / 2
      table.receiveShadow = true
      scene.add(table)

      // a slip: paper folded once and sprung half open, never quite flat
      const sheet = new three.PlaneGeometry(SW, SH, 6, 2)
      const at = sheet.attributes.position
      for (let i = 0; i < at.count; i++) at.setZ(i, (1 - Math.abs(at.getY(i)) / (SH / 2)) * 0.0035 + 0.003 * (at.getX(i) / (SW / 2)) ** 2)
      const fold = sheet.toNonIndexed()
      fold.computeVertexNormals()
      sheet.dispose()
      const white = new three.MeshStandardMaterial({ color: 0xefe9dc, roughness: 0.96, side: three.DoubleSide })
      const cast = slips.map(() => {
        const mesh = new three.Mesh(fold, white)
        mesh.castShadow = mesh.receiveShadow = true
        scene.add(mesh)
        return mesh
      })

      const clamp = (v: number) => Math.min(1, Math.max(0, v))
      let p = -1, shown = false, short = false
      return {
        scene,
        camera,
        // a picture, on a small canvas: a phone draws it at its own sharpness
        maxDpr: 2,
        update: (_t, dt) => {
          // on a screen too short to hold the scene there is no track to cross: the box is simply there, voted in
          const wanted = short ? 1 : progress.current
          // (only rounds off a wheel notch; the reader's hand still does the casting)
          p = p < 0 ? wanted : p + (wanted - p) * (1 - Math.exp(-dt / 0.11))
          slips.forEach(([x, up, tilt, start, span], i) => {
            const mesh = cast[i]
            // the same gesture as the drawing's (Promesse.module.css .slip): the hand comes down, holds the slip over the slot, lets it go
            const t = clamp((p - start) / span), u = (1 - clamp(t / 0.5)) ** 2, inside = clamp((t - 0.64) / 0.36), held = 1 - inside
            // the last one stops half way in: that is the picture the scene keeps
            const stop = i === slips.length - 1 ? 0.58 : 0
            mesh.visible = t > 0 && (inside < 1 || stop > 0)
            // (it comes from above the picture: +2 slip-heights on what the drawing, which fades its slips in, starts from)
            mesh.position.set(x * (u * 0.92 + held * 0.08) * SW, TOP - SH / 2 + (stop + (1.12 - stop) * held + (up + 2 - 1.12) * u) * SH, -0.0035)
            mesh.rotation.set(0.3 * u, -0.5 * x * u, (-tilt * (u * 0.82 + held * 0.18) * Math.PI) / 180)
          })
          if (!shown) { shown = true; gate.dataset.drawn = '' }
          return Math.abs(wanted - p) < 0.0004 ? 'rest' : undefined
        },
        resize: () => { short = window.innerHeight < 600 },
      }
    }, undefined, { antialias: true, shadows: true })
    return () => { unmount(); delete gate.dataset.drawn }
  }, [paper, stillness, progress, slips])

  if (stillness) return null
  // a new canvas with each theme: mountGL gives the old one's context back for good when the scene is rebuilt
  return <canvas key={theme} ref={canvasRef} aria-hidden="true" className={`pointer-events-none absolute ${className}`} />
}
