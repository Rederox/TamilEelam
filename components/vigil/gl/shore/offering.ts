import { SHORE_GLSL, SHORE_VERT, toward, type MakeShorePart } from './world'

/* The kanji, in half a coconut shell set in the sand a hand's reach from a
   lamp: the way it was shared out at Mullivaikkal and is served again every
   18 May. Rice boiled soft in a lot of water; it steams while it is warm
   (shot 4), it is cold in the silence (5), and it is there again years later
   (9), beside the lamp that stayed. A thing in the place like the others: lit
   by the lamps, seen by the same camera (GlShore's CAMERA looks at these two spots). */

/** Where it is set: a forearm from lamp 8 for the sharing (the lamp itself just out of the picture), then beside lamp 0 (shore/lamps LAMP_AT). */
const SHARED: [x: number, z: number] = [-2.05, -15.55]
const AGAIN: [x: number, z: number] = [1.59, -20.88]

/* Half a shell, in metres: how wide, how deep, how thick, and how full. */
const R = 0.066, DEEP = 0.064, THICK = 0.004, FULL = 0.047
/** the shell's inner radius at the height the gruel reaches */
const BRIM = (R - THICK) * Math.sqrt(1 - ((DEEP - FULL) / (DEEP - THICK)) ** 2)
const f = (n: number) => n.toFixed(4)

const BOWL_VERT = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;
void main() {
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vLocal = position;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`
const BOWL_FRAG = /* glsl */ `
precision highp float;
${SHORE_GLSL}
uniform float uShow;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;

void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(cameraPosition - vWorld);
  float r = length(vLocal.xz);
  float kanji = step(r, ${f(BRIM + 0.0005)}) * step(${f(FULL - 0.0006)}, vLocal.y);
  float inner = step(dot(n.xz, vLocal.xz), 0.0) * (1.0 - kanji);
  float rim = step(${f(DEEP - 0.0004)}, vLocal.y);

  // the husk scraped off: dark, hard, the fibres still on it, running from the eyes to the rim
  float turn = atan(vLocal.z, vLocal.x);
  float fibre = shoreNoise(vec2(turn * 34.0, vLocal.y * 60.0)) * 0.6 + shoreNoise(vec2(turn * 90.0 + 7.0, vLocal.y * 150.0)) * 0.4;
  float mottle = shoreNoise(vec2(turn * 2.2, vLocal.y * 40.0) + 4.0);
  vec3 shell = vec3(0.2, 0.125, 0.075) * (0.55 + 0.75 * fibre) * (0.8 + 0.4 * mottle);
  // inside it is smooth and a shade darker; where it was split, the shell's own pale wood
  shell = mix(shell, vec3(0.15, 0.095, 0.06) * (0.85 + 0.3 * mottle), inner);
  shell = mix(shell, vec3(0.5, 0.39, 0.27) * (0.8 + 0.3 * fibre), rim);

  // the gruel: pale, wet, the grains just under its surface; a skin forms where it meets the shell
  vec2 g = vLocal.xz * 330.0;
  float grains = shoreNoise(g) * 0.6 + shoreNoise(g * 2.3 + 5.0) * 0.4;
  vec3 gruel = vec3(0.86, 0.84, 0.78) * (0.84 + 0.22 * smoothstep(0.42, 0.7, grains)) * (1.0 - 0.3 * smoothstep(${f(BRIM * 0.78)}, ${f(BRIM)}, r));

  vec3 col = mix(shell, gruel, kanji) * shoreLight(vWorld, n);
  float nv = max(dot(n, v), 0.0);
  col = mix(col, shoreDome(reflect(-v, n), 0.5), kanji * (0.04 + 0.5 * pow(1.0 - nv, 5.0)));
  col += kanji * shoreSheen(vWorld, n, -v, 0.55) * 0.6;

  // no antialiasing: the silhouette is let go over a pixel or so
  gl_FragColor = vec4(shoreGrade(shoreFog(col, vWorld)), uShow * clamp(nv / (fwidth(nv) * 1.5 + 1e-4), 0.0, 1.0));
}
`
/* What it keeps from the sand: the dark under it. */
const UNDER_FRAG = /* glsl */ `
precision highp float;
uniform float uShow;
varying vec2 vUv;
void main() {
  float a = 0.6 * uShow * smoothstep(1.0, 0.2, length(vUv - 0.5) * 2.0);
  gl_FragColor = vec4(0.0, 0.0, 0.0, a);
}
`
const STEAM_FRAG = /* glsl */ `
precision highp float;
${SHORE_GLSL}
uniform float uShow;
uniform float uWarm;
varying vec3 vWorld;
varying vec2 vUv;
void main() {
  vec2 q = vec2(vUv.x * 3.0 + 0.3 * sin(vUv.y * 5.0 + uTime * 0.6), vUv.y * 2.3 - uTime * 0.32);
  float n = shoreNoise(q) * 0.6 + shoreNoise(q * 2.1 + 3.0) * 0.4;
  float wisp = smoothstep(0.5, 0.8, n) * smoothstep(0.0, 0.2, vUv.y) * smoothstep(1.0, 0.25, vUv.y) * smoothstep(0.42, 0.05, abs(vUv.x - 0.5 - 0.12 * vUv.y));
  float a = wisp * 0.16 * uWarm * uShow * (1.0 - uCalm);
  vec3 col = vec3(0.8, 0.82, 0.84) * shoreLight(vWorld, normalize(cameraPosition - vWorld));
  gl_FragColor = vec4(shoreGrade(col) * a, a);
}
`

const offering: MakeShorePart = (three, ctx) => {
  const object = new three.Group()
  const uShow = { value: 0 }, uWarm = { value: 0 }
  const uniforms = { ...ctx.uniforms, uShow, uWarm }

  // the profile: up the outside from the bottom, across the split edge, down the inside, and across the gruel
  const arc = (r: number, deep: number, from: number, to: number, steps: number) =>
    Array.from({ length: steps + 1 }, (_, i) => { const a = from + ((to - from) * i) / steps; return [r * Math.sin(a), DEEP - deep * Math.cos(a)] })
  const inside = Math.acos((DEEP - FULL) / (DEEP - THICK))
  const profile = [...arc(R, DEEP, 0, Math.PI / 2, 12), ...arc(R - THICK, DEEP - THICK, Math.PI / 2, inside, 5), [BRIM, FULL], [BRIM * 0.5, FULL + 0.001], [0, FULL + 0.0012]]
  const bowl = new three.Mesh(
    new three.LatheGeometry(profile.map(([r, y]) => new three.Vector2(r, y)), ctx.small ? 28 : 48),
    new three.ShaderMaterial({ vertexShader: BOWL_VERT, fragmentShader: BOWL_FRAG, uniforms, transparent: true }),
  )
  // (round under: it is bedded a finger deep in the sand)
  bowl.position.y = -0.012
  bowl.renderOrder = 1

  const under = new three.Mesh(
    new three.PlaneGeometry(0.32, 0.32),
    new three.ShaderMaterial({ vertexShader: SHORE_VERT, fragmentShader: UNDER_FRAG, uniforms: { uShow }, transparent: true, premultipliedAlpha: true, depthWrite: false }),
  )
  under.rotation.x = -Math.PI / 2
  under.position.y = 0.004
  under.renderOrder = 0.5

  const steam = new three.Mesh(
    new three.PlaneGeometry(0.15, 0.2),
    new three.ShaderMaterial({ vertexShader: SHORE_VERT, fragmentShader: STEAM_FRAG, uniforms, transparent: true, premultipliedAlpha: true, depthWrite: false }),
  )
  steam.position.y = 0.15
  steam.renderOrder = 3
  object.add(under, bowl, steam)

  let spot = SHARED
  return {
    object,
    update: (state) => {
      const { shot } = state
      const wanted = shot === 9 ? AGAIN : SHARED
      const there = shot === 4 || shot === 5 || shot === 9
      // it is lifted before it is set down somewhere else
      if (wanted !== spot && uShow.value > 0.02 && !state.cut) uShow.value = toward(uShow.value, 0, state, 0.4)
      else {
        spot = wanted
        uShow.value = toward(uShow.value, there ? 1 : 0, state, 0.9)
      }
      object.position.set(spot[0], 0, spot[1])
      // cold in the silence: the steam is simply no longer there
      uWarm.value = toward(uWarm.value, shot === 5 ? 0 : 1, state, 0.5)
      object.visible = uShow.value > 0.004
    },
  }
}
export default offering
