import { SHORE_GLSL, SHORE_VERT, toward, type MakeShorePart } from './world'

/* What burns beyond the frame under the shells: its light (uFlash, which the
   sky, the sand and the shelters read), a dull glow low on the left, the smoke
   the wind carries across the picture, ash in the air. The shells that land in
   sight are in shore/shells; their light is added here. */

/** Three places out of sight, along the strip to the left: unit vectors toward each. */
const PLACES = [[-0.86, 0.26, -0.44], [-0.79, 0.22, -0.57], [-0.92, 0.29, -0.27]].map(([x, y, z]) => {
  const l = Math.hypot(x, y, z)
  return [x / l, y / l, z / l]
})

type Swell = { at: number; rise: number; fall: number; peak: number; place: number }

const seeded = (a: number) => () => {
  a = (a + 0x6d2b79f5) | 0
  let t = Math.imul(a ^ (a >>> 15), 1 | a)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
const ease = (x: number) => x * x * (3 - 2 * x)
/** One swell, `u` seconds after it began: up in a breath, down in several. */
const swelling = (u: number, s: Swell) =>
  u <= 0 ? 0 : u < s.rise ? s.peak * ease(u / s.rise) : s.peak * (1 - ease(Math.min(1, (u - s.rise) / s.fall))) ** 2
/** Two swells on top of each other must not add up to a flash. */
const knee = (x: number) => (x < 0.7 ? x : 0.7 + 0.25 * (1 - Math.exp(-(x - 0.7) / 0.25)))

const NOISE = /* glsl */ `
float farHash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}
float farNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(farHash(i), farHash(i + vec2(1.0, 0.0)), f.x), mix(farHash(i + vec2(0.0, 1.0)), farHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
float farFbm(vec2 p) {
  float sum = 0.0, amp = 0.5;
  for (int i = 0; i < 4; i++) { sum += amp * farNoise(p); p = p * 2.03 + vec2(17.1, 9.3); amp *= 0.5; }
  return sum / 0.9375;
}
// how much of the fire's light a thing seen in direction d receives: more toward the fire
float farToward(vec3 d) { return max(dot(normalize(d.xz), normalize(uFlash.xz)), 0.0); }
`

/* The glow itself: a property of the air low over the horizon, brightest
   toward the fire, which is well beyond the left edge of the picture. */
const GLOW_FRAG = /* glsl */ `
precision highp float;
${SHORE_GLSL}
${NOISE}
varying vec3 vWorld;
varying vec2 vUv;
void main() {
  vec3 d = normalize(vWorld - cameraPosition);
  float side = pow(farToward(d), 2.2);
  float haze = farFbm(vec2(vWorld.x / 520.0 - uTime * 0.012, vWorld.y / 130.0));
  // (dimmer on the horizon line itself: the water under it does not mirror this layer, and a bright edge there would show it)
  float low = exp(-max(d.y, 0.0) * (8.0 + 9.0 * haze)) * (0.5 + 0.5 * smoothstep(0.0, 0.035, d.y));
  float edge = smoothstep(0.0, 0.2, vUv.x) * smoothstep(1.0, 0.75, vUv.x) * smoothstep(1.0, 0.6, vUv.y);
  float glow = pow(uFlash.w, 0.6) * side * low * (0.5 + haze) * edge;
  vec3 col = mix(vec3(0.5, 0.21, 0.07), vec3(1.0, 0.52, 0.2), clamp(glow * 1.6, 0.0, 1.0)) * glow * 2.3;
  // it hides some of the sky it lights (added to a blue-grey sky, orange turns pink); on paper light is ink, laid over the wash
  float a = uPaper > 0.5 ? clamp(glow * 2.2, 0.0, 1.0) : clamp(glow * 1.3, 0.0, 0.75);
  gl_FragColor = vec4(uPaper > 0.5 ? shoreGrade(col) * a : col, a);
}
`

/* Smoke: upright sheets across the wind at several depths. Each is a layer of
   the same plume, dense on the fire's side and thinning downwind. */
const SMOKE_FRAG = /* glsl */ `
precision highp float;
${SHORE_GLSL}
${NOISE}
uniform float uFarOn;
uniform vec4 uFarSheet; // seed, density, the size in metres of a billow along the wind and upward
varying vec3 vWorld;
varying vec2 vUv;
void main() {
  vec2 q = vec2((vWorld.x - uTime * 1.3) / uFarSheet.z, vWorld.y / uFarSheet.w + uTime * 0.012) + uFarSheet.x;
  q += 0.7 * vec2(farNoise(q * 0.6 + 3.7), farNoise(q * 0.6 - uTime * 0.02 + 11.3));
  float n = farFbm(q);
  float band = smoothstep(0.0, 0.3, vUv.y) * smoothstep(1.0, 0.5, vUv.y);
  float thin = mix(0.34, 0.6, vUv.x) + (1.0 - band) * 0.6;
  float dens = smoothstep(thin, thin + 0.22, n) * smoothstep(0.0, 0.15, vUv.x) * smoothstep(1.0, 0.8, vUv.x);
  // no hard line where a sheet meets the water
  dens *= smoothstep(0.0, 0.3 * uFarSheet.w, vWorld.y);
  // lit where the smoke is thinner toward the fire, which is to the left and under it
  vec2 l = normalize(vec2(uFlash.x, -0.5)) * 0.3;
  float facing = clamp(0.4 + (n - farFbm(q + l)) * 5.0, 0.0, 1.0);
  vec3 d = normalize(vWorld - cameraPosition);
  float reach = 0.12 + 1.2 * pow(farToward(d), 2.0);
  vec3 col = vec3(0.011, 0.013, 0.017) + vec3(1.0, 0.43, 0.12) * pow(uFlash.w, 0.7) * facing * reach * (1.0 - 0.5 * dens);
  float a = dens * uFarSheet.y * uFarOn;
  gl_FragColor = vec4(shoreGrade(shoreFog(col, mix(cameraPosition, vWorld, 0.3))) * a, a);
}
`

const ASH_VERT = /* glsl */ `
uniform float uTime;
uniform float uFarOn;
uniform float uFarPx;
attribute vec3 aSeed;
varying float vFade;
varying float vWarm;
const vec3 BOX = vec3(22.0, 9.0, 14.0);
void main() {
  vec3 p = position * BOX;
  p.x += uTime * (0.3 + 0.3 * aSeed.x) + 0.3 * sin(uTime * 0.5 + aSeed.y * 40.0);
  p.y -= uTime * (0.1 + 0.12 * aSeed.y) + 0.12 * sin(uTime * 0.8 + aSeed.x * 40.0);
  p.z += 0.25 * sin(uTime * 0.37 + aSeed.z * 40.0);
  p = mod(p, BOX);
  vec3 border = min(p, BOX - p);
  p += vec3(-11.0, 0.3, -17.0);
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float px = (0.01 + 0.016 * aSeed.z) * uFarPx / -mv.z;
  gl_PointSize = max(px, 1.6);
  // a flake smaller than a pixel is drawn fainter, not smaller; one about to wrap or to touch the lens fades
  vFade = uFarOn * min(1.0, px / 1.6) * smoothstep(0.0, 1.0, min(border.x, border.y)) * smoothstep(1.2, 3.0, -mv.z);
  vWarm = step(0.86, aSeed.x) * pow(max(sin(uTime * 0.45 + aSeed.z * 30.0), 0.0), 3.0);
}
`
const ASH_FRAG = /* glsl */ `
precision highp float;
${SHORE_GLSL}
varying float vFade;
varying float vWarm;
void main() {
  float a = smoothstep(0.5, 0.15, length(gl_PointCoord - 0.5)) * vFade * (1.0 - 0.45 * uPaper);
  vec3 col = vec3(0.17, 0.17, 0.175) + SHORE_FLASH * uFlash.w * 0.3 + vec3(0.42, 0.17, 0.05) * vWarm;
  gl_FragColor = vec4(shoreGrade(col) * a, a);
}
`

const far: MakeShorePart = (three, ctx) => {
  const object = new three.Group()
  const on = { value: 0 }
  // light is added to the night and laid as ink on the paper: one blend covers both when alpha says which
  const layer = { transparent: true, premultipliedAlpha: true, depthWrite: false }

  const glow = new three.Mesh(
    new three.PlaneGeometry(3600, 800),
    new three.ShaderMaterial({ ...layer, vertexShader: SHORE_VERT, fragmentShader: GLOW_FRAG, uniforms: { ...ctx.uniforms } }),
  )
  glow.position.set(-900, 400, -3000)
  glow.renderOrder = 1
  object.add(glow)

  // far to near: [x, y, z of the centre, width, height, seed, density, billow along the wind, billow upward]
  const sheets = [
    [40, 22, -320, 560, 104, 0, 0.85, 80, 24],
    [20, 24, -150, 280, 52, 31.7, 0.62, 54, 11],
    ...(ctx.small ? [] : [[5, 9, -48, 110, 14, 63.1, 0.55, 12, 4]]),
  ]
  sheets.forEach(([x, y, z, w, h, seed, density, along, upward], i) => {
    const sheet = new three.Mesh(
      new three.PlaneGeometry(w, h),
      new three.ShaderMaterial({ ...layer, vertexShader: SHORE_VERT, fragmentShader: SMOKE_FRAG, uniforms: { ...ctx.uniforms, uFarOn: on, uFarSheet: { value: new three.Vector4(seed, density, along, upward) } } }),
    )
    sheet.position.set(x, y, z)
    sheet.renderOrder = 2 + i
    object.add(sheet)
  })

  const count = ctx.small ? 24 : 48
  const random = seeded(2009)
  const flakes = new three.BufferGeometry()
  flakes.setAttribute('position', new three.BufferAttribute(Float32Array.from({ length: count * 3 }, random), 3))
  flakes.setAttribute('aSeed', new three.BufferAttribute(Float32Array.from({ length: count * 3 }, random), 3))
  const px = { value: 1 }
  const ash = new three.Points(
    flakes,
    new three.ShaderMaterial({ ...layer, vertexShader: ASH_VERT, fragmentShader: ASH_FRAG, uniforms: { ...ctx.uniforms, uFarOn: on, uFarPx: px } }),
  )
  // the flakes are moved in the shader: their box on the processor's side means nothing
  ash.frustumCulled = false
  // beside the words the picture looks to the right of where the camera points
  ash.position.x = ctx.small ? 0 : 4
  ash.renderOrder = 9
  const size = new three.Vector2()
  ash.onBeforeRender = (renderer, _scene, camera) => { px.value = renderer.getDrawingBufferSize(size).y * camera.projectionMatrix.elements[5] * 0.5 }
  object.add(ash)

  const swells: Swell[] = []
  const chance = seeded(518)
  let next = 2 + chance() * 3
  const weight = [0, 0, 0]
  let shown = 0

  return {
    object,
    update: (state) => {
      const { t } = state
      // scheduled on the clock, not on the frame: after a sleeping tab's long frame the missed swells are already over, not piled up
      while (t >= next) {
        const peak = 0.5 + 0.4 * chance(), rise = 0.35 + 0.25 * chance(), place = Math.floor(chance() * 3)
        swells.push({ at: next, rise, fall: 2.4 + 2 * chance(), peak, place })
        if (chance() < 0.4) swells.push({ at: next + rise + 0.5 + 0.9 * chance(), rise: 0.35 + 0.25 * chance(), fall: 2 + 1.5 * chance(), peak: peak * (0.35 + 0.25 * chance()), place: chance() < 0.7 ? place : (place + 1) % 3 })
        next += 4 + 7 * chance()
      }
      while (swells.length && t > swells[0].at + swells[0].rise + swells[0].fall) swells.shift()

      // embers: each place breathes on its own, 0.03 to 0.1 between the three
      for (let i = 0; i < 3; i++) weight[i] = 0.022 + 0.012 * Math.sin(t * (0.53 + 0.17 * i) + i * 2.1)
      for (const s of swells) weight[s.place] += swelling(t - s.at, s)

      shown = toward(shown, state.shot === 2 ? 1 : 0, state)
      on.value = shown * (1 - ctx.uniforms.uCalm.value)
      const flash = ctx.uniforms.uFlash.value
      flash.set(0, 0, 0, 0)
      PLACES.forEach(([x, y, z], i) => { flash.x += x * weight[i]; flash.y += y * weight[i]; flash.z += z * weight[i] })
      // the shells that land in sight light the place from where they land; the shadows stay the fire's (uShade), and that light fills them
      const { blast } = ctx
      ctx.uniforms.uShade.value.set(flash.x, flash.y, flash.z, 0).normalize().setW(flash.y / (flash.y + blast.y))
      flash.x += blast.x; flash.y += blast.y; flash.z += blast.z
      flash.multiplyScalar(1 / Math.hypot(flash.x, flash.y, flash.z))
      flash.w = on.value * knee(weight[0] + weight[1] + weight[2] + blast.w)
      object.visible = on.value > 0.004
    },
  }
}
export default far
