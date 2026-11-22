import { SHORE_GLSL, SHORE_VERT, SLOT, toward, type MakeShorePart } from './world'

/* The shelling, in sight (shot 2): shells land in the water and on the far
   edge of the camp, each a burst, what it throws up, and the smoke it leaves;
   something has caught fire and burns for as long as the passage is read. No
   one is drawn. Their light reaches the rest of the scene through ctx.blast
   (shore/far adds it to uFlash) and SLOT.blaze; the ground shakes (ctx.jolt). */

/** Where they land: x, z, and whether that is water. Chosen inside what the camera on the dune sees beside the text. */
const SITES: [x: number, z: number, sea: number][] = [
  [-9, -52, 1], [6, -61, 1], [-20, -80, 1], [15, -72, 1], [-3, -98, 1], [30, -112, 1], [-38, -140, 1],
  [-8.5, -36.5, 0], [4.5, -37.5, 0], [13, -36, 0],
]
/** What burns: beyond the shelters, near the water, left of where the camera looks. */
const BLAZE: [x: number, z: number] = [-5.4, -34.2]
/** How long a burst and what it leaves stay in the air, seconds. */
const LIFE = 11
/** The billboards' size in metres. */
const W = 44, H = 46

const seeded = (a: number) => () => {
  a = (a + 0x6d2b79f5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

const NOISE = /* glsl */ `
float shellFbm(vec2 p) {
  float sum = 0.0, amp = 0.5;
  for (int i = 0; i < 3; i++) { sum += amp * shoreNoise(p); p = p * 2.07 + vec2(13.1, 7.7); amp *= 0.5; }
  return sum / 0.875;
}
`

const BURST_FRAG = /* glsl */ `
precision highp float;
${SHORE_GLSL}
${NOISE}
uniform vec4 uShell; // seconds since it landed, in the water (1) or on the sand (0), seed, how hard
varying vec3 vWorld;
varying vec2 vUv;

void main() {
  float age = uShell.x, sea = uShell.y, seed = uShell.z;
  // metres from where it landed: across the picture, and up
  vec2 p = vec2((vUv.x - 0.5) * ${W.toFixed(1)}, vUv.y * ${H.toFixed(1)});
  // the burst itself: over in a second
  float R = mix(5.6, 3.6, sea) * (1.0 - exp(-age * 8.0));
  float d = length((p - vec2(0.0, R * 0.5)) / vec2(1.3, 1.0)) / max(R, 0.01);
  float top = mix(10.0 * (1.0 - exp(-age * 3.0)), 14.0 * (1.0 - exp(-age * 2.8)), sea) * (1.0 - 0.8 * smoothstep(0.9, mix(3.2, 4.4, sea), age));
  float wide = mix(3.6, 2.4, sea) * (0.5 + 1.1 * smoothstep(0.0, max(top, 0.1), p.y)) * (1.0 + age * 0.22);
  // where the mist (on water) or the smoke (on sand) hangs by now, as a distance from its middle in its own radii
  float hang = mix(length((p - vec2(age * 1.3, 3.5 + age * 1.7)) / vec2(1.35, 1.0)) / (3.6 + age * 1.5), length((p - vec2(age * 1.3, 3.0 + age * 0.5)) / vec2(1.8, 0.8)) / (5.0 + age * 1.6), sea);
  // most of the quad is empty air at any moment: nothing is worked out there (the noise can push an edge out by half a radius, no more)
  if (hang > 1.6 && (d > 1.5 || age > 2.5) && (abs(p.x) > wide * 1.7 || p.y > top * 1.3 + 0.5 || age > 7.0)) discard;
  float n1 = shellFbm(p * 0.21 + vec2(seed, -age * 0.4));
  float n2 = shellFbm(p * 0.55 + vec2(seed * 3.0, -age * 0.7));
  float heat = exp(-age * mix(2.2, 5.0, sea)) * smoothstep(1.0, 0.2, d + (n2 - 0.5) * 0.7) * uShell.w;
  vec3 fire = vec3(1.0, 0.86, 0.62) * smoothstep(0.55, 1.0, heat) + vec3(1.0, 0.42, 0.08) * smoothstep(0.12, 0.7, heat) + vec3(0.45, 0.05, 0.01) * smoothstep(0.0, 0.3, heat);

  // what it throws up: sand in a fan, or a column of water that stands a moment and falls back
  float thrown = smoothstep(wide, wide * 0.3, abs(p.x) + (n1 - 0.5) * wide * 1.3)
    * smoothstep(top * 1.05, top * 0.5, p.y + (n2 - 0.5) * top * 0.45) * smoothstep(-0.3, 0.8, p.y)
    * exp(-age * mix(0.5, 0.42, sea)) * smoothstep(0.0, 0.12, age);
  // on the water, the mist that drifts off it
  float mist = sea * smoothstep(1.0, 0.2, hang + (n1 - 0.5) * 0.9)
    * smoothstep(0.5, 2.0, age) * exp(-age * 0.4) * 0.5;
  // on the sand, the smoke: it rises and the wind takes it across the picture
  float cloud = (1.0 - sea) * smoothstep(1.0, 0.25, hang + (n1 - 0.5) * 1.0)
    * smoothstep(0.15, 1.0, age) * exp(-age * 0.2) * (1.0 - smoothstep(${(LIFE - 3).toFixed(1)}, ${LIFE.toFixed(1)}, age));

  float matter = clamp(max(max(thrown, mist), cloud * 0.92), 0.0, 1.0);
  // (what hangs in the air takes the sky's light and the fires'; no lamp is near enough to count)
  vec3 light = vec3(0.21, 0.24, 0.285) + SHORE_FLASH * uFlash.w * 0.6;
  // spray is pale, sand and smoke are dark; all of it is lit from inside while the burst lasts
  vec3 body = mix(vec3(0.09, 0.075, 0.06), vec3(1.25, 1.32, 1.4), sea * (1.0 - 0.4 * n2)) * light * (0.55 + 0.6 * n2);
  body += vec3(1.0, 0.45, 0.12) * exp(-age * 2.6) * uShell.w * (1.0 - sea * 0.6) * (0.25 + 0.5 * smoothstep(10.0, 0.0, length(p)));

  float a = clamp(matter + heat * 1.4, 0.0, 1.0);
  vec3 col = mix(body, fire, clamp(heat * 1.4, 0.0, 1.0));
  // (nothing of a quad's own edge: all of it has thinned out before the border)
  a *= smoothstep(0.0, 0.08, vUv.x) * smoothstep(1.0, 0.92, vUv.x) * smoothstep(1.0, 0.9, vUv.y);
  gl_FragColor = vec4(shoreGrade(shoreFog(col, vWorld)) * a, a);
}
`

/* What has caught fire: flames, and the smoke that leans away with the wind. */
const BLAZE_FRAG = /* glsl */ `
precision highp float;
${SHORE_GLSL}
${NOISE}
uniform float uBlaze;
varying vec3 vWorld;
varying vec2 vUv;

void main() {
  // metres from its foot
  vec2 p = vec2((vUv.x - 0.25) * 20.0, vUv.y * 30.0);
  float t = uTime;
  // the smoke's middle at this height, and how wide it has spread
  vec2 c = vec2(max(p.y - 1.5, 0.0) * 0.42, 0.0);
  float spread = 1.3 + p.y * 0.2;
  // (most of the quad is clear air beside the column)
  if (abs(p.x - c.x) > spread * 1.8 && (abs(p.x) > 4.5 || p.y > 5.5)) discard;
  // flames: tongues that climb, narrower as they go
  vec2 q = vec2(p.x * 0.55, p.y * 0.3 - t * 1.5);
  float tongues = shellFbm(q + vec2(shellFbm(q * 1.7 + 9.0) * 0.8, 0.0));
  float reach = 3.6 * uBlaze * (0.75 + 0.5 * shoreNoise(vec2(t * 0.7, 3.0)));
  // (torn by the wind more and more toward their tips)
  float torn = (shellFbm(vec2(p.x * 0.9 + 4.0, p.y * 0.55 - t * 2.3)) - 0.5) * 2.2 * smoothstep(0.0, reach, p.y);
  float shape = smoothstep(2.1 * (1.0 - 0.62 * p.y / max(reach, 0.1)), 0.0, abs(p.x + 0.14 * p.y + torn)) * smoothstep(reach, reach * 0.1, p.y) * smoothstep(-0.1, 0.25, p.y);
  float heat = shape * smoothstep(0.3, 0.72, tongues * 0.85 + shape * 0.4) * uBlaze;
  vec3 fire = vec3(1.0, 0.84, 0.55) * smoothstep(0.6, 1.0, heat) + vec3(1.0, 0.4, 0.07) * smoothstep(0.1, 0.7, heat) + vec3(0.4, 0.05, 0.01) * smoothstep(0.0, 0.25, heat);

  // smoke: from the flames' top, climbing and leaning downwind, wider and thinner as it goes
  float n = shellFbm(vec2((p.x - c.x) * 0.3, p.y * 0.2 - t * 0.33) + vec2(shellFbm(p * 0.13 + vec2(-t * 0.1, 0.0)), 0.0));
  float smoke = smoothstep(spread, spread * 0.2, abs(p.x - c.x) + (n - 0.5) * spread * 1.5) * smoothstep(1.2, 3.5, p.y) * smoothstep(29.0, 12.0, p.y) * uBlaze * 0.82;
  vec3 body = vec3(0.05, 0.045, 0.045) * (vec3(0.21, 0.24, 0.285) + SHORE_FLASH * uFlash.w * 0.6) * (0.5 + n) + vec3(1.0, 0.42, 0.1) * 0.5 * uBlaze * exp(-p.y * 0.3) * (1.0 - n * 0.5);

  float a = clamp(smoke + heat * 1.5, 0.0, 1.0);
  vec3 col = mix(body, fire, clamp(heat * 1.5, 0.0, 1.0));
  gl_FragColor = vec4(shoreGrade(shoreFog(col, vWorld)) * a, a);
}
`

type Shell = { at: number; site: number; hard: number }

const shells: MakeShorePart = (three, ctx) => {
  const object = new three.Group()
  const layer = { transparent: true, premultipliedAlpha: true, depthWrite: false }
  // three at once at most: the fourth takes the place of the oldest
  const pool = Array.from({ length: 3 }, (_, i) => {
    const uShell = { value: new three.Vector4(LIFE, 0, 0, 0) }
    const mesh = new three.Mesh(
      new three.PlaneGeometry(W, H),
      new three.ShaderMaterial({ ...layer, vertexShader: SHORE_VERT, fragmentShader: BURST_FRAG, uniforms: { ...ctx.uniforms, uShell } }),
    )
    mesh.renderOrder = 6 + i
    mesh.visible = false
    object.add(mesh)
    return { mesh, uShell, shell: null as Shell | null }
  })
  const uBlaze = { value: 0 }
  const blaze = new three.Mesh(
    new three.PlaneGeometry(20, 30),
    new three.ShaderMaterial({ ...layer, vertexShader: SHORE_VERT, fragmentShader: BLAZE_FRAG, uniforms: { ...ctx.uniforms, uBlaze } }),
  )
  // (its foot at a quarter of its width: the smoke needs the room downwind)
  blaze.position.set(BLAZE[0] + 5, 15, BLAZE[1])
  blaze.renderOrder = 5
  object.add(blaze)

  const chance = seeded(1805)
  let next = 0, slot = 0, shown = 0, burning = 0, began = -1

  return {
    object,
    update: (state) => {
      const { t } = state
      const here = state.shot === 2
      shown = toward(shown, here ? 1 : 0, state, 1.2)
      if (here && began < 0) { began = t; next = t + 1.4 }
      if (!here) began = -1
      // on the clock, not on the frame; none are owed for the time the reader was elsewhere
      if (here && t >= next) {
        const site = Math.floor(chance() * SITES.length)
        const entry = pool[slot]
        slot = (slot + 1) % pool.length
        entry.shell = { at: t, site, hard: 0.7 + 0.3 * chance() }
        const [x, z] = SITES[site]
        entry.mesh.position.set(x, H / 2 - 0.4, z)
        // facing the dune, upright
        entry.mesh.rotation.y = Math.atan2(-x, -z)
        next = t + 1.8 + 3 * chance()
      }

      const { blast } = ctx
      blast.set(0, 0, 0, 0)
      let jolt = 0
      for (const entry of pool) {
        const { shell } = entry
        const age = shell ? t - shell.at : LIFE
        entry.mesh.visible = !!shell && age < LIFE && shown > 0.004
        if (!shell || !entry.mesh.visible) continue
        const [x, z, sea] = SITES[shell.site]
        entry.uShell.value.set(age, sea, shell.site * 7.3 + shell.at, shell.hard * shown)
        // its light on everything else: up in a tenth of a second, gone in one; less from the water, less from far
        const reach = 1 / (1 + Math.hypot(x, z + 22) / 70)
        const bright = shell.hard * shown * (1 - Math.exp(-age * 28)) * Math.exp(-age * 3.2) * (sea ? 0.45 : 1) * reach * 1.2
        const dx = x, dy = 6, dz = z + 22, l = Math.hypot(dx, dy, dz)
        blast.x += (dx / l) * bright; blast.y += (dy / l) * bright; blast.z += (dz / l) * bright; blast.w += bright
        jolt += 0.05 * shell.hard * Math.exp(-age * 5) * (sea ? 0.4 : 1) * reach
      }
      ctx.jolt.value = jolt * shown

      // what burns takes as the passage is read, and is out when the reader has gone on
      burning = toward(burning, here ? Math.min(1, Math.max(0, (state.q - 0.08) / 0.3)) : 0, state, 2.2)
      uBlaze.value = burning * (1 - ctx.uniforms.uCalm.value)
      blaze.visible = uBlaze.value > 0.004
      const flicker = 0.8 + 0.2 * Math.sin(t * 7.3) * Math.sin(t * 3.1 + 1) + 0.1 * Math.sin(t * 13.7)
      ctx.lights[SLOT.blaze].set(BLAZE[0], 1.6, BLAZE[1], 26 * uBlaze.value * flicker)
      object.visible = shown > 0.004 || blaze.visible
    },
  }
}
export default shells
