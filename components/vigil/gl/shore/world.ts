import type * as THREE from 'three'
import type { Three } from '../mount'

/* ————— The shore at Mullivaikkal: one world, drawn by several hands —————
   Metres. x runs along the shore, y is up, the sea is at −z and the lagoon
   behind, at +z. The strip of sand lies between them. Everything in gl/shore
   is placed in this world and lit by the chunk below, so that the ground, the
   camp and the lamps agree on where things are and on what lights them.

   The shots (the chapter's own numbering, see ChMullivaikkal SHOT):
     0  the land closes in: the strip from above, the lagoon coming closer (q)
     2  the camp under the shells: they land on the strip and in the water, something burns, the sea reddens (q)
     3  the lives: the reader's scroll lights twelve lamps on the sand (q)
     4  the bowl of kanji, warm, set on the sand among the lamps
     5  the silence: the same bowl, cold; nothing moves
     6  the count: the lamps go out one after another (q); one is left
     7  naming: the horizon, and the one lamp
     9  remembrance, years later: the bowl again beside the lamp that stayed; first light at the horizon
   (1 and 8 are no longer shown.) */

/** The water's edge on the sea side: the sea is everything with z < SEA_Z. */
export const SEA_Z = -42
/** The lagoon's edge behind the strip (z > …): where it is at first, and once the land has closed in. */
export const LAGOON_Z = 70
export const LAGOON_CLOSED_Z = 22

export const MAX_LIGHTS = 16
export const LAMPS = 12
/** Who writes which of the sixteen lights. */
export const SLOT = { lamps: 0, fires: LAMPS, blaze: 15 } as const

/** What the chapter's scroll says, written by ChMullivaikkal on a scroll frame. */
export type Film = { shot: number; q: number }

export type ShoreState = Film & {
  /** seconds: since the scene started, and since the last frame */
  t: number
  dt: number
  /** the first frame: whatever eases must start where it is going */
  cut: boolean
  /** which lamps are lit, one bit each: a function of where the reader is, nothing else */
  lit: number
}

export type ShoreUniforms = {
  uTime: { value: number }
  uPaper: { value: number }
  uLights: { value: THREE.Vector4[] }
  /** xyz: toward a fire beyond the frame (unit vector); w: how bright it is at this instant */
  uFlash: { value: THREE.Vector4 }
  /** what casts the camp's shadows: xyz toward the fire beyond the frame alone (unit vector), never toward a shell's flash, which would
      swing every shadow round for a second; w: how much of uFlash's light on the sand is that fire's (the rest fills its shadows) */
  uShade: { value: THREE.Vector4 }
  /** 0..1 — the land closing in, wind on the water under the shells, the stillness of the silence, first light at the horizon */
  uNarrow: { value: number }
  uAgitation: { value: number }
  uCalm: { value: number }
  uGlow: { value: number }
  /** 0..1 — blood in the water at the sea's edge and on the sand */
  uBlood: { value: number }
}

export type ShoreContext = {
  /** shared by every material of the scene: spread them into your own `uniforms` */
  uniforms: ShoreUniforms
  /** the sixteen lights (xyz in metres, w: power, 0 = off). Write your own slots (SLOT), read nobody's. */
  lights: THREE.Vector4[]
  /** a phone or a constrained device: 30 frames a second at 1x; budget accordingly */
  small: boolean
  /** the shells that land in sight (shore/shells), as light from far away: xyz the sum of their directions weighted by brightness, w the brightness. Added by shore/far to uFlash. */
  blast: THREE.Vector4
  /** how hard the ground shakes under the camera right now, in metres */
  jolt: { value: number }
}

export type ShorePart = { object: THREE.Object3D; update: (state: ShoreState) => void }
export type MakeShorePart = (three: Three, ctx: ShoreContext) => ShorePart

/** How many of `n` things have happened at `q` of the way through a passage, when the first comes at `from` and the last at `to`. */
const happened = (q: number, n: number, from: number, to: number) => (q < from ? 0 : Math.min(n, 1 + Math.floor(((q - from) / (to - from)) * (n - 1))))
const ALL = (1 << LAMPS) - 1
/* The order they go out in is not the order they came on in, run backwards:
   nothing is being rewound. The first one lit is never in this list. */
const OUT = [7, 3, 2, 5, 11, 9, 1, 4, 8, 6, 10]

/** Which lamps are lit at `q` of the way through `shot`. Scrolling back relights them. */
export function lit(shot: number, q: number) {
  if (shot < 3) return 0
  if (shot === 3) return (1 << happened(q, LAMPS, 0.06, 0.8)) - 1
  if (shot < 6) return ALL
  if (shot === 6) return OUT.slice(0, happened(q, OUT.length, 0.12, 0.86)).reduce((mask, i) => mask & ~(1 << i), ALL)
  if (shot < 9) return 1
  return (2 << happened(q, OUT.length, 0.1, 0.8)) - 1
}

/** Eases `from` toward `to` so that most of the way is covered in `seconds`; jumps on a cut. */
export const toward = (from: number, to: number, state: { dt: number; cut: boolean }, seconds = 1.5) =>
  state.cut ? to : from + (to - from) * (1 - Math.exp((-3 * state.dt) / seconds))

/* ————— The light, the air and the sky, for every fragment shader of the scene —————
   Paste `${SHORE_GLSL}` at the top of a fragment shader (after `precision`),
   spread `ctx.uniforms` into the material, and end with
     gl_FragColor = vec4(shoreGrade(shoreFog(colour, worldPosition)), alpha);
   so that the sand, the cloth and the water are lit by the same lamps, fade
   into the same air and are printed on the same paper. `cameraPosition` is
   three's own uniform. Owned by ground.ts' author: others include it as is. */
export const SHORE_GLSL = /* glsl */ `
uniform float uTime;
uniform float uPaper;
uniform vec4 uLights[${MAX_LIGHTS}];
uniform vec4 uFlash;
uniform float uNarrow;
uniform float uAgitation;
uniform float uCalm;
uniform float uGlow;
uniform float uBlood;

const float SEA_Z = ${SEA_Z.toFixed(1)};
const float LAGOON_Z = ${LAGOON_Z.toFixed(1)};
const float LAGOON_CLOSED_Z = ${LAGOON_CLOSED_Z.toFixed(1)};
const vec3 SHORE_LAMP = vec3(1.0, 0.7, 0.36);
const vec3 SHORE_FLASH = vec3(1.0, 0.5, 0.26);
const vec3 SHORE_ZENITH = vec3(0.034, 0.043, 0.060);
const vec3 SHORE_BAND = vec3(0.2, 0.225, 0.26);
// on paper the same place by day, in the night's units (shoreGrade exposes them): a blue overhead
const vec3 SHORE_DAY_ZENITH = vec3(0.09, 0.15, 0.27);

float shoreHash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}

float shoreNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return mix(mix(shoreHash(i), shoreHash(i + vec2(1.0, 0.0)), u.x), mix(shoreHash(i + vec2(0.0, 1.0)), shoreHash(i + vec2(1.0, 1.0)), u.x), u.y);
}

// the sky in direction d under a cloud of thickness c (0.5: no structure)
vec3 shoreDome(vec3 d, float c) {
  float up = max(d.y, 0.0);
  vec2 a = d.xz / (length(d.xz) + 1e-4);
  // the last of the dusk is behind the reader, over the lagoon
  vec3 col = mix(SHORE_BAND * (1.0 + 0.16 * a.y), mix(SHORE_ZENITH, SHORE_DAY_ZENITH, uPaper), 1.0 - exp(-up * 3.5));
  col *= 1.0 + (c - 0.5) * 1.15 * smoothstep(0.0, 0.07, d.y);
  // first light, low over the sea
  col += uGlow * (vec3(0.012, 0.017, 0.026) + vec3(0.30, 0.19, 0.11) * exp(-up * 7.0) * (0.3 + 0.7 * smoothstep(-0.3, 1.0, -a.y)));
  // a fire beyond the frame, on the cloud base and in the haze under it
  float near = 0.5 + 0.5 * dot(a, uFlash.xz / max(length(uFlash.xz), 1e-3));
  col += SHORE_FLASH * uFlash.w * 0.24 * exp(-up * 3.2) * near * near * near * (0.8 + 0.4 * c);
  return col;
}

// how thick the cloud is in direction d, 0..1: a low layer, drifting very slowly
float shoreCloud(vec3 d) {
  vec2 q = d.xz / (max(d.y, 0.0) + 0.1) + uTime * vec2(0.004, 0.0015);
  // (the finest structure is left out near the horizon, where it would be finer than a pixel)
  return 0.5 + (shoreNoise(q * 0.55) - 0.5) * 0.55 + (shoreNoise(q * 1.4 + 7.3) - 0.5) * 0.3 + (shoreNoise(q * 3.3 + 2.1) - 0.5) * 0.15 * smoothstep(0.02, 0.12, d.y);
}

// the sky without its clouds: what the haze is made of
vec3 shoreHaze(vec3 d) { return shoreDome(d, 0.5); }

// the night sky in direction d (unit): overcast just after dusk, paler at the horizon
vec3 shoreSky(vec3 d) { return shoreDome(d, shoreCloud(d)); }

// what reaches a surface at p (world) facing n: the sky, the lamps and fires, the fire beyond the frame
vec3 shoreLight(vec3 p, vec3 n) {
  vec3 sum = vec3(0.23, 0.265, 0.315) * (0.6 + 0.4 * n.y + 0.08 * n.z);
  sum += vec3(0.11, 0.08, 0.05) * uGlow * max(dot(n, vec3(0.0, 0.35, -0.94)), 0.0);
  for (int i = 0; i < ${MAX_LIGHTS}; i++) {
    vec4 l = uLights[i];
    if (l.w <= 0.0) continue;
    vec3 v = l.xyz - p;
    float d2 = dot(v, v);
    // (by day a lamp hardly lights the sand around it: its flame is what shows)
    sum += SHORE_LAMP * l.w * (1.0 - 0.85 * uPaper) * max(dot(n, v) * inversesqrt(d2), 0.0) / (1.0 + d2);
  }
  sum += SHORE_FLASH * uFlash.w * max(dot(n, uFlash.xyz), 0.0);
  return sum;
}

// the lamps and fires mirrored in a wet surface at p facing n, seen along v (unit, from the eye); gloss 0..1
vec3 shoreSheen(vec3 p, vec3 n, vec3 v, float gloss) {
  vec3 sum = vec3(0.0);
  float e = mix(40.0, 420.0, gloss);
  for (int i = 0; i < ${MAX_LIGHTS}; i++) {
    vec4 l = uLights[i];
    if (l.w <= 0.0) continue;
    vec3 to = l.xyz - p;
    float d2 = dot(to, to);
    vec3 h = normalize(to * inversesqrt(d2) - v);
    sum += l.w * pow(max(dot(n, h), 0.0), e) / (1.0 + 0.04 * d2);
  }
  return SHORE_LAMP * sum * (0.25 + 0.75 * gloss);
}

// the air between the reader and p
vec3 shoreFog(vec3 col, vec3 p) {
  vec3 v = p - cameraPosition;
  float d = length(v);
  return mix(shoreHaze(normalize(vec3(v.x, 0.001 * d, v.z))), col, exp(-d * 0.0022));
}

// the last word on every pixel: on the paper theme the night is exposed as day
vec3 shoreGrade(vec3 col) {
  // (a dark gradient in eight bits shows its steps: a grain of half a step hides them)
  float grain = (shoreHash(gl_FragCoord.xy) - 0.5) / 255.0;
  if (uPaper < 0.5) return col + grain;
  // the night's blue taken out, brightness exposed and rolled off, hue kept: sand, sea and sky part, a flame stays yellow
  vec3 c = col * vec3(1.15, 1.0, 0.84);
  float l = dot(c, vec3(0.299, 0.587, 0.114));
  c *= (1.0 - exp(-8.3 * l)) / max(l, 1e-4);
  c = mix(vec3(dot(c, vec3(0.299, 0.587, 0.114))), c, 1.1);
  return clamp(c, 0.0, 1.0) + grain;
}
`

/** The vertex shader most parts need: the world position, handed to the fragment shader. */
export const SHORE_VERT = /* glsl */ `
varying vec3 vWorld;
varying vec3 vNormal;
varying vec2 vUv;
void main() {
  vUv = uv;
  vec4 world = modelMatrix * vec4(position, 1.0);
  vWorld = world.xyz;
  vNormal = normalize(mat3(modelMatrix) * normal);
  gl_Position = projectionMatrix * viewMatrix * world;
}
`
