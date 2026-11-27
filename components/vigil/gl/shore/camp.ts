import type * as THREE from 'three'
import { SHORE_GLSL, SLOT, toward, type MakeShorePart } from './world'

/* The camp on the sand: some twenty shelters of tarpaulin and cloth over
   sticks and rope, and what is left of their fires. Built once from a seeded
   generator (the same camp at every visit) into three meshes: the light the
   shelters keep from the sand (shadows), cloth and small things, sticks and lines. */

type V = [number, number, number]
type Place = (p: V) => V
type Cloth = { col: V; thin: number }

const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (x: number, a: number, b: number) => Math.min(Math.max(x, a), b)
const mix3 = (a: V, b: V, t: number): V => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]
const sub = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]
const unit = (a: V): V => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l] }
const PI = Math.PI

const seeded = (seed: number) => () => {
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}

/* Tarpaulins (thick) and saris or sheets (thin: the light comes through). */
const TARPS: Cloth[] = [
  { col: [0.6, 0.61, 0.6], thin: 0.2 }, { col: [0.33, 0.41, 0.54], thin: 0.16 }, { col: [0.5, 0.55, 0.6], thin: 0.2 },
  { col: [0.3, 0.33, 0.24], thin: 0.07 }, { col: [0.52, 0.35, 0.22], thin: 0.14 }, { col: [0.16, 0.16, 0.17], thin: 0.04 },
  { col: [0.44, 0.42, 0.36], thin: 0.12 },
]
const SARIS: Cloth[] = [
  { col: [0.44, 0.15, 0.14], thin: 0.34 }, { col: [0.58, 0.44, 0.19], thin: 0.36 }, { col: [0.16, 0.34, 0.25], thin: 0.32 },
  { col: [0.2, 0.22, 0.4], thin: 0.32 }, { col: [0.56, 0.36, 0.4], thin: 0.36 }, { col: [0.64, 0.62, 0.56], thin: 0.4 },
]
const WOOD: V = [0.27, 0.21, 0.14]
const ROPE: V = [0.36, 0.33, 0.27]
const STONE: V = [0.5, 0.44, 0.36]
const CHAR: V = [0.035, 0.032, 0.03]

/* Where the shelters stand (x, z) and what each is: t a ridge tent, l a lean-to,
   c a canopy. Placed by hand, in knots with open sand between them, so that the
   dune's way down to the water stays clear and nothing lines up; the generator
   then moves, turns, sizes and builds each one. */
const SPOTS: [number, number][] = [
  [-3.4, -18.2], [-0.2, -20.8], [-4.6, -22.6], [5.2, -15.2], [8.6, -17.6],
  [2.6, -27.5], [6.2, -29.6], [3.2, -32.4], [-1.2, -30.2], [-6.8, -33.2], [-9.6, -29.2],
  [12.4, -22.6], [15.6, -24.8], [13.2, -31.2], [19.5, -29.5], [9.2, -12.4],
  [-10.5, -13.5], [-13.2, -20], [-19.5, -27], [-24, -16.5], [24.5, -33], [26.5, -20.5],
]
const KINDS = 'tlttctlttltctltctlttcl'
const PITS: [number, number][] = [[-1.4, -15.8], [5.8, -20], [0.6, -25], [10.6, -27.4]]

const SHADE_VERT = /* glsl */ `
attribute vec4 aPar;
uniform vec4 uShade;
varying vec3 vWorld;
varying vec4 vPar;
void main() {
  vec3 p = position;
  vPar = aPar;
  if (aPar.z > 0.5) {
    // a caster's face, laid on the sand along the far fire's light (aPar.xy: where in the fire this sample looks)
    vec3 f = uShade.xyz;
    float az = atan(f.z, f.x) + aPar.x;
    float el = max(asin(clamp(f.y, -1.0, 1.0)) + aPar.y, 0.09);
    vec3 l = vec3(cos(el) * cos(az), sin(el), cos(el) * sin(az));
    // only the faces turned to the light: together they cover the shadow exactly once
    if (dot(normal, l) <= 0.0) p = vec3(0.0, -50.0, 0.0);
    else p -= l * (p.y / l.y);
  }
  if (p.y > -1.0) p.y = 0.02;
  vWorld = p;
  gl_Position = p.y < -1.0 ? vec4(0.0, 0.0, 2.0, 1.0) : projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`
/* Shadows do not know the sand's colour: they multiply what is already drawn
   by (the sand as it would look with less light) / (the sand as it looks),
   through the same fog and grade, so that night and paper both come out right. */
const SHADE_FRAG = /* glsl */ `
precision highp float;
${SHORE_GLSL}
uniform float uShow;
uniform vec4 uShade;
varying vec3 vWorld;
varying vec4 vPar;
vec3 seen(vec3 light) { return shoreGrade(shoreFog(vec3(0.47, 0.39, 0.28) * light, vWorld)); }
void main() {
  vec3 up = vec3(0.0, 1.0, 0.0);
  vec3 lit = shoreLight(vWorld, up);
  vec3 ratio;
  if (vPar.z > 0.5) {
    // the same sand facing nothing of the far fire
    vec3 f = normalize(uFlash.xyz);
    // (a shell's flash is not kept out: for its second, it fills the shadow)
    vec3 shaded = mix(lit, min(shoreLight(vWorld, up - f * f.y), lit), uShade.w);
    ratio = pow(seen(shaded) / max(seen(lit), 1e-4), vec3(vPar.w));
  } else {
    vec2 q = abs(vPar.xy);
    float a = 1.0 - smoothstep(0.25, 1.0, pow(q.x * q.x * q.x + q.y * q.y * q.y, 1.0 / 3.0));
    ratio = seen(lit * (1.0 - vPar.w * a)) / max(seen(lit), 1e-4);
  }
  // (drawn with dst * src * 2: a ratio above one, on paper, lightens)
  gl_FragColor = vec4(mix(vec3(1.0), ratio, uShow) * 0.5, 1.0);
}
`

const CLOTH_VERT = /* glsl */ `
attribute vec4 aTint;
attribute vec2 aEdge;
attribute vec2 aFold;
attribute vec4 aMisc;
uniform float uTime;
uniform float uAgitation;
uniform float uCalm;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec4 vTint;
varying vec2 vEdge;
varying vec2 vFold;
varying vec4 vMisc;
varying float vBreath;
void main() {
  float wind = (0.4 + 0.6 * uAgitation) * (1.0 - uCalm);
  float wave = sin(uTime * 1.1 + aMisc.w + position.x * 0.7) * 0.6 + sin(uTime * 2.7 + aMisc.w * 2.3 + position.z * 1.3) * 0.4;
  wave *= 0.55 + 0.45 * sin(uTime * 0.31 + position.x * 0.05 + aMisc.w);
  vBreath = aMisc.x * wind * wave * 0.055;
  vec3 p = position + normal * vBreath;
  vWorld = p;
  vNormal = normal;
  vTint = aTint;
  vEdge = aEdge;
  vFold = aFold;
  vMisc = aMisc;
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`
const CLOTH_FRAG = /* glsl */ `
precision highp float;
${SHORE_GLSL}
uniform float uShow;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec4 vTint;
varying vec2 vEdge;
varying vec2 vFold;
varying vec4 vMisc;
varying float vBreath;

float campHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float campNoise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(campHash(i), campHash(i + vec2(1.0, 0.0)), f.x), mix(campHash(i + vec2(0.0, 1.0)), campHash(i + vec2(1.0, 1.0)), f.x), f.y);
}
// a normal tilted by a height (metres) known only per pixel
vec3 campBump(vec3 n, float h) {
  vec3 dpx = dFdx(vWorld), dpy = dFdy(vWorld);
  vec3 r1 = cross(dpy, n), r2 = cross(n, dpx);
  float det = dot(dpx, r1);
  vec3 g = sign(det) * (dFdx(h) * r1 + dFdy(h) * r2);
  return normalize(abs(det) * n - g);
}

void main() {
  // no multisampling: a sheet's own border is softened over its last pixel
  vec2 e = min(vEdge, 1.0 - vEdge) / max(fwidth(vEdge), vec2(1e-5));
  float alpha = clamp(min(e.x, e.y), 0.0, 1.0) * uShow;
  if (alpha < 0.004) discard;

  vec3 n = normalize(vNormal) * (gl_FrontFacing ? 1.0 : -1.0);
  // folds run down the fall of the cloth (vFold: metres along the support, metres down)
  float fold = campNoise(vFold * vec2(4.0, 0.9)) * 0.75 + campNoise(vFold * vec2(11.0, 2.9) + 7.3) * 0.25;
  // thin cloth drapes, a tarpaulin only buckles; both hang slack between their supports
  n = campBump(n, fold * 0.04 * (0.7 + 2.0 * vTint.a) + campNoise(vFold * vec2(1.1, 0.7) + 3.7) * 0.09 + vBreath);

  // under a shelter little arrives directly; what the cloth lets through does
  float under = gl_FrontFacing ? 0.0 : vMisc.y;
  vec3 light = shoreLight(vWorld, n) * (1.0 - 0.85 * under)
    + shoreLight(vWorld, -n) * vTint.a * (gl_FrontFacing ? 1.0 - vMisc.y : 1.0);
  // the hollow of a fold is darker than its crest whatever lights it
  vec3 col = vTint.rgb * light * (0.72 + 0.5 * fold) * (0.78 + 0.44 * campNoise(vFold * 0.9 + 11.0));

  float pulse = 0.5 + 0.5 * sin(uTime * (0.5 + 0.4 * fract(vMisc.w)) + vMisc.w * 5.0);
  col += vec3(0.7, 0.17, 0.03) * vMisc.z * mix(0.3 + 0.7 * pulse * pulse, 0.6, uCalm);

  gl_FragColor = vec4(shoreGrade(shoreFog(col, vWorld)), alpha);
}
`

/* Sticks and lines are ribbons turned to the camera, never thinner than a
   pixel: a rope thinner than that is drawn fainter, not dotted. */
const LINE_VERT = /* glsl */ `
attribute vec3 aOther;
attribute vec3 aRib;
attribute vec3 aTint;
uniform float uPx;
varying vec3 vWorld;
varying vec3 vSide;
varying vec3 vTint;
varying vec2 vAcross;
void main() {
  vec3 toCam = cameraPosition - position;
  float px = uPx * length(toCam);
  vec3 side = normalize(cross(aOther - position, toCam)) * aRib.x;
  vec3 p = position + side * (max(aRib.z, 0.6 * px) + 0.5 * px);
  vWorld = p;
  vSide = side * aRib.y;
  vTint = aTint;
  vAcross = vec2(aRib.y, clamp(aRib.z / (0.5 * px), 0.0, 1.0));
  gl_Position = projectionMatrix * viewMatrix * vec4(p, 1.0);
}
`
const LINE_FRAG = /* glsl */ `
precision highp float;
${SHORE_GLSL}
uniform float uShow;
varying vec3 vWorld;
varying vec3 vSide;
varying vec3 vTint;
varying vec2 vAcross;
void main() {
  float x = vAcross.x;
  float alpha = clamp((1.0 - abs(x)) / max(fwidth(x), 1e-5), 0.0, 1.0) * vAcross.y * uShow;
  if (alpha < 0.004) discard;
  vec3 n = normalize(normalize(vSide) * x * 0.85 + normalize(cameraPosition - vWorld) * sqrt(1.0 - 0.72 * x * x));
  gl_FragColor = vec4(shoreGrade(shoreFog(vTint * shoreLight(vWorld, n), vWorld)), alpha);
}
`

const camp: MakeShorePart = (three, ctx) => {
  let rnd = seeded(20090518)
  const R = (a: number, b: number) => a + (b - a) * rnd()
  const pick = <T,>(list: T[]) => list[Math.floor(rnd() * list.length) % list.length]
  const chance = (p: number) => rnd() < p
  // (its own sequence: how many vertices a stone has must not change what comes after it)
  const rough = seeded(7)
  // fewer triangles on a phone
  const fine = ctx.small ? 0 : 1

  const cloth = { pos: [] as number[], nor: [] as number[], tint: [] as number[], edge: [] as number[], fold: [] as number[], misc: [] as number[], idx: [] as number[] }
  const line = { pos: [] as number[], other: [] as number[], rib: [] as number[], tint: [] as number[], idx: [] as number[] }
  const shade = { pos: [] as number[], nor: [] as number[], par: [] as number[] }

  /* A sheet of cloth: f(s, t) in the world, s down the fall and t along the support.
     `core` is a point inside the shelter: the face away from it is the outside. */
  const sheet = (f: (s: number, t: number) => V, ns: number, nt: number, core: V, c: Cloth, under: (s: number, t: number) => number, sway: (s: number, t: number) => number, size: [number, number]) => {
    const normalAt = (s: number, t: number): V => {
      const sc = clamp(s, 0.03, 0.97), tc = clamp(t, 0.03, 0.97), e = 0.02
      return unit(cross(sub(f(sc + e, tc), f(sc - e, tc)), sub(f(sc, tc + e), f(sc, tc - e))))
    }
    const flip = dot(normalAt(0.5, 0.5), sub(f(0.5, 0.5), core)) < 0
    const base = cloth.pos.length / 3, phase = R(0, 6.28), fx = R(0, 30), fy = R(0, 30), dirt = R(0.8, 1)
    for (let i = 0; i <= ns; i++) for (let j = 0; j <= nt; j++) {
      const s = i / ns, t = j / nt, p = f(s, t), n = normalAt(s, t)
      // sand and damp climb the bottom of every cloth
      const grime = dirt * (0.72 + 0.28 * Math.min(1, p[1] / 0.7))
      cloth.pos.push(...p)
      cloth.nor.push(...(flip ? ([-n[0], -n[1], -n[2]] as V) : n))
      cloth.tint.push(c.col[0] * grime, c.col[1] * grime, c.col[2] * grime, c.thin)
      cloth.edge.push(s, t)
      cloth.fold.push(t * size[0] + fx, s * size[1] + fy)
      cloth.misc.push(sway(s, t), under(s, t), 0, phase)
    }
    for (let i = 0; i < ns; i++) for (let j = 0; j < nt; j++) {
      const a = base + i * (nt + 1) + j, b = a + nt + 1, c2 = a + 1, d = b + 1
      if (flip) cloth.idx.push(a, c2, b, c2, d, b)
      else cloth.idx.push(a, b, c2, c2, b, d)
    }
  }

  /* Anything turned on an axis (a pot, a stone, a bundle): rings of [radius, height] around `c`, squeezed by `sx`, `sz`. */
  const turned = (c: V, rings: [number, number][], seg: number, col: V, o: { sx?: number; sz?: number; rough?: number; glow?: number; under?: number } = {}) => {
    const base = cloth.pos.length / 3, yaw = R(0, 6.28), phase = R(0, 6.28), sx = o.sx ?? 1, sz = o.sz ?? 1
    rings.forEach(([r, y], i) => {
      const [rp, yp] = rings[Math.max(i - 1, 0)], [rn, yn] = rings[Math.min(i + 1, rings.length - 1)]
      for (let j = 0; j < seg; j++) {
        const a = yaw + (j / seg) * PI * 2, k = 1 + (o.rough ?? 0) * (rough() - 0.5)
        cloth.pos.push(c[0] + Math.cos(a) * r * k * sx, c[1] + y * (1 + (o.rough ?? 0) * 0.5 * (rough() - 0.5)), c[2] + Math.sin(a) * r * k * sz)
        cloth.nor.push(...unit([Math.cos(a) * (yn - yp), rp - rn, Math.sin(a) * (yn - yp)]))
        cloth.tint.push(col[0], col[1], col[2], 0)
        cloth.edge.push(0.5, 0.5)
        cloth.fold.push(0, 0)
        cloth.misc.push(0, o.under ?? 0, o.glow ?? 0, phase)
      }
    })
    for (let i = 0; i < rings.length - 1; i++) for (let j = 0; j < seg; j++) {
      const a = base + i * seg + j, b = base + i * seg + ((j + 1) % seg), c2 = a + seg, d = b + seg
      cloth.idx.push(a, c2, b, b, c2, d)
    }
  }
  const stone = (c: V, r: number, col: V = STONE, glow = 0) => {
    const k = R(0.55, 0.9)
    turned(c, [[r * 0.95, -r * k * 0.5], [r * 0.8, r * k * 0.45], [0.001, r * k]], glow || ctx.small ? 4 : 5, col, { sx: R(0.8, 1.2), sz: R(0.8, 1.2), rough: 0.3, glow })
  }

  /** A stone on the edge of a cloth that lies on the sand (`inner`: a point of the cloth a little way up from `edge`). */
  const weigh = (inner: V, edge: V) => stone([edge[0] + (edge[0] - inner[0]) * 0.3, 0.035, edge[2] + (edge[2] - inner[2]) * 0.3], R(0.06, 0.1))

  const stick = (a: V, b: V, r: number, col: V) => {
    const base = line.pos.length / 3
    line.pos.push(...a, ...a, ...b, ...b)
    line.other.push(...b, ...b, ...a, ...a)
    line.rib.push(1, 1, r, -1, -1, r, -1, 1, r, 1, -1, r)
    for (let i = 0; i < 4; i++) line.tint.push(...col)
    line.idx.push(base, base + 1, base + 2, base + 1, base + 3, base + 2)
  }
  /** A line from `a` to a peg in the sand at `b`. */
  const guy = (a: V, b: V) => {
    stick(a, b, 0.005, ROPE)
    const lean = unit(sub(b, a))
    stick([b[0] - lean[0] * 0.05, 0.16, b[2] - lean[2] * 0.05], [b[0] + lean[0] * 0.04, -0.05, b[2] + lean[2] * 0.04], 0.014, WOOD)
  }

  /* What a shelter keeps from the sand. A soft patch under it: */
  const patch = (at: Place, cx: number, cz: number, hx: number, hz: number, strength: number) => {
    const corner = (u: number, v: number) => { shade.pos.push(...at([cx + u * hx, 0, cz + v * hz])); shade.nor.push(0, 1, 0); shade.par.push(u, v, 0, strength) }
    corner(-1, -1); corner(1, -1); corner(1, 1); corner(-1, -1); corner(1, 1); corner(-1, 1)
  }
  /* …and, for the far fire, its closed outline (two end polygons standing on the sand),
     laid down by the vertex shader once per sample of the fire: the samples overlap into a penumbra. */
  const SAMPLES: [number, number][] = ctx.small ? [[-0.05, 0.02], [0.012, -0.03], [0.055, 0.012]] : [[-0.06, 0.02], [-0.018, -0.03], [0.022, 0.03], [0.06, -0.012]]
  const caster = (p0: V[], p1: V[]) => {
    const all = [...p0, ...p1], n = p0.length
    const mid = all.reduce<V>((m, p) => [m[0] + p[0] / all.length, m[1] + p[1] / all.length, m[2] + p[2] / all.length], [0, 0, 0])
    const tris: [V, V, V][] = []
    for (let k = 0; k < n - 1; k++) tris.push([p0[k], p0[k + 1], p1[k + 1]], [p0[k], p1[k + 1], p1[k]])
    for (let k = 1; k < n - 1; k++) tris.push([p0[0], p0[k], p0[k + 1]], [p1[0], p1[k], p1[k + 1]])
    for (const [jx, jy] of SAMPLES) for (const [a, b, c] of tris) {
      let nn = unit(cross(sub(b, a), sub(c, a)))
      if (dot(nn, sub(a, mid)) < 0) nn = [-nn[0], -nn[1], -nn[2]]
      for (const p of [a, b, c]) { shade.pos.push(...p); shade.nor.push(...nn); shade.par.push(jx, jy, 1, 1 / SAMPLES.length) }
    }
  }

  /* ————— The three ways of making a roof ————— */

  /** A tarpaulin over a ridge (a rope or a pole between two supports), pegged or weighted on both sides. */
  const tent = (at: Place, a: number, len: number) => {
    const wedge = chance(0.22)
    const h0 = R(1.15, 1.65), h1 = wedge ? R(0.2, 0.4) : h0 + R(-0.14, 0.14), taper = wedge ? R(0.4, 0.6) : R(0.92, 1.05)
    const off = R(-0.25, 0.25) * a, rope = wedge || chance(0.6), dip = rope ? R(0.06, 0.15) : 0.015
    const main = pick(TARPS), core = at([off * 0.5, 0.3, wedge ? -len * 0.2 : 0])
    const ridge = (t: number): V => [off, lerp(h0, h1, t) - 4 * dip * t * (1 - t), (t - 0.5) * len]
    const half = (t: number) => a * lerp(1, taper, t)
    const ns = 4 + fine, nt = 3 + fine
    const dark = (_s: number, t: number) => 0.92 - 0.3 * (2 * t - 1) ** 2

    for (const side of [-1, 1]) {
      const hem = wedge || chance(0.6) ? 0 : R(0.15, 0.4), wob = R(0, 6.28), sag = R(0.07, 0.17)
      const out = unit([side * h0, a, 0])
      const f = (s: number, t: number): V => {
        const edge: V = [side * half(t) * (1 + 0.06 * Math.sin(t * 5 + wob)), hem * (1 + 1.4 * t * (1 - t)), (t - 0.5) * len * 1.05]
        const p = mix3(ridge(t), edge, s)
        // a free edge is drawn in between its two ends
        p[2] *= 1 - 0.06 * Math.sin(PI * s)
        const k = sag * Math.sin(PI * s) * (0.55 + 0.45 * Math.sin(PI * t)) + 0.03 * Math.sin(3 * PI * s + wob) * Math.sin(2 * PI * t + wob)
        return at([p[0] - out[0] * k, Math.max(p[1] - out[1] * k, 0), p[2]])
      }
      // one side is sometimes another cloth altogether
      sheet(f, ns, nt, core, side > 0 && chance(0.25) ? pick(TARPS) : main, dark, (s, t) => Math.sin(PI * s * (hem ? 0.8 : 1)) * (0.45 + 0.55 * Math.abs(2 * t - 1)), [len, Math.hypot(a, h0)])
      if (hem) for (const t of len > 2.6 ? [0, 0.5, 1] : [0, 1]) guy(f(1, t), at([side * (half(t) + R(0.5, 0.9)), 0, (t - 0.5) * len * 1.25]))
      else for (const t of [R(0.1, 0.3), R(0.7, 0.9)]) if (chance(0.6)) weigh(f(0.9, t), f(1, t))
    }

    // one end closed by another cloth, sometimes half a door at the other
    const end = (t: number, from: number, to: number, c: Cloth, loose: number) => {
      const z = (t - 0.5) * len * 0.96, top = ridge(t), dir = t < 0.5 ? -1 : 1, w = half(t) * 0.97
      sheet((s, u) => {
        const x = lerp(-w, w, lerp(from, to, u)), k = Math.sin(PI * s) * Math.sin(PI * u)
        return at([lerp(top[0], x, s), lerp(top[1] - 0.02, loose * 0.3, s), z + dir * (0.07 * k + loose * 0.12 * s)])
      }, 3, 2 + fine, core, c, () => 0.9, (s, u) => (loose ? s : Math.sin(PI * s) * Math.sin(PI * u)) * 0.8, [2 * w, h0])
    }
    const back = chance(0.5) ? 0 : 1
    if (!wedge && chance(0.7)) end(back, 0, 1, chance(0.5) ? pick(SARIS) : pick(TARPS), 0)
    if (chance(0.35)) { const from = chance(0.5) ? 0 : 0.5; end(wedge ? 0 : 1 - back, from, from + 0.5, pick(SARIS), 1) }

    // supports: an upright, or two sticks crossed, at each end; the rope runs on to a peg
    for (const t of wedge ? [0] : [0, 1]) {
      const dir = t ? 1 : -1, z = dir * (len / 2 - 0.1), top = ridge(t ? 0.96 : 0.04)
      if (chance(0.35)) for (const s of [-1, 1]) {
        const foot: V = [top[0] + s * R(0.35, 0.55), -0.05, z + R(-0.05, 0.05)]
        stick(at(foot), at(mix3(foot, [top[0], top[1], z], 1.14)), 0.02, WOOD)
      } else stick(at([top[0] + R(-0.08, 0.08), -0.05, z + R(-0.06, 0.06)]), at([top[0], top[1] + R(0.06, 0.2), z]), R(0.02, 0.028), WOOD)
      if (rope) guy(at([top[0], top[1] + 0.02, z]), at([top[0] + R(-0.3, 0.3), 0, z + dir * R(1.1, 1.9)]))
    }
    if (wedge) guy(at(ridge(1)), at([off, 0, len / 2 + 0.3]))
    if (!rope) stick(at(mix3(ridge(0), ridge(1), -0.08)), at(mix3(ridge(0), ridge(1), 1.07)), 0.022, WOOD)

    caster([at([-a, 0, -len / 2]), at([off, h0, -len / 2]), at([a, 0, -len / 2])], [at([-a * taper, 0, len / 2]), at([off, h1, len / 2]), at([a * taper, 0, len / 2])])
    patch(at, 0, 0, a + 0.45, len / 2 + 0.45, 0.75)
  }

  /** A sheet from a rail down to the sand: open on its high side. */
  const leanTo = (at: Place, a: number, len: number) => {
    const h = R(1.3, 1.7), xr = a * R(0.45, 0.65), rope = chance(0.5), dip = rope ? R(0.06, 0.14) : 0.02, tilt = R(-0.08, 0.08)
    const flap = R(0.1, 0.28), sag = R(0.1, 0.22), wob = R(0, 6.28), ns = 5 + fine, main = chance(0.75) ? pick(TARPS) : pick(SARIS)
    const core = at([xr * 0.4, 0.2, 0])
    const rail = (t: number): V => [xr, h - 4 * dip * t * (1 - t) + lerp(-tilt, tilt, t), (t - 0.5) * len]
    const out = unit([-h, a + xr, 0])
    const f = (s: number, t: number): V => {
      const top = rail(t), first = 1 / ns
      // the cloth is thrown over the rail: the first row hangs in front of it
      if (s <= first) { const u = s / first; return at([xr + 0.05 + 0.03 * (1 - u), lerp(top[1] - flap * (1 + 0.25 * Math.sin(t * 9 + wob)), top[1] + 0.015, u), top[2] * 1.03]) }
      const u = (s - first) / (1 - first)
      const p = mix3(top, [-a * (1 + 0.07 * Math.sin(t * 4 + wob)), 0, (t - 0.5) * len * (1.06 - 0.08 * Math.sin(PI * u))], u)
      const k = sag * Math.sin(PI * u) * (0.6 + 0.4 * Math.sin(PI * t)) + 0.03 * Math.sin(3 * PI * u + wob) * Math.sin(2 * PI * t)
      return at([p[0] - out[0] * k, Math.max(p[1] - out[1] * k, 0), p[2]])
    }
    sheet(f, ns, 3 + fine, core, main, (s) => 0.25 + 0.65 * s, (s, t) => Math.sin(PI * Math.min(s * 1.1, 1)) * (0.5 + 0.5 * Math.abs(2 * t - 1)), [len, Math.hypot(a + xr, h)])
    for (const t of [R(0.1, 0.3), R(0.7, 0.9)]) if (chance(0.6)) weigh(f(0.9, t), f(1, t))

    // a cloth down one side, or both
    for (const t of [0, 1]) if (chance(0.5)) {
      const top = rail(t), z = (t - 0.5) * len * 0.98, dir = t ? 1 : -1, c = chance(0.6) ? pick(SARIS) : pick(TARPS)
      sheet((s, u) => at([lerp(top[0], lerp(-a * 0.95, xr, u), s), lerp(top[1] - 0.03, 0.02, s), z + dir * 0.06 * Math.sin(PI * s) * Math.sin(PI * u)]),
        3, 2 + fine, core, c, () => 0.6, (s, u) => Math.sin(PI * s) * Math.sin(PI * u) * 0.8, [a + xr, h])
    }

    const posts = len > 2.7 ? [0.04, 0.5, 0.96] : [0.04, 0.96]
    for (const t of posts) {
      const top = rail(t), z = top[2], dir = t < 0.5 ? -1 : 1
      stick(at([xr + R(-0.06, 0.06), -0.05, z + R(-0.05, 0.05)]), at([xr, top[1] + R(0.05, 0.18), z]), R(0.02, 0.028), WOOD)
      if (t !== 0.5) guy(at([xr, top[1], z]), at([xr + R(0.9, 1.4), 0, z + dir * R(0.2, 0.7)]))
    }
    if (!rope) stick(at(mix3(rail(0), rail(1), -0.07)), at(mix3(rail(0), rail(1), 1.08)), 0.022, WOOD)

    caster([at([-a, 0, -len / 2]), at([xr, h, -len / 2]), at([xr, 0, -len / 2])], [at([-a, 0, len / 2]), at([xr, h, len / 2]), at([xr, 0, len / 2])])
    patch(at, (xr - a) / 2, 0, (a + xr) / 2 + 0.45, len / 2 + 0.45, 0.6)
  }

  /** Four posts, none where a set square would put it, a tarpaulin over them, cloths hung on some sides. */
  const canopy = (at: Place, a: number, b: number) => {
    const hi = R(1.45, 1.7), lo = hi - R(0.2, 0.45), j = () => R(-0.16, 0.16)
    // the high side (−z) is the way in
    const C: V[] = [[-a + j(), hi + R(-0.07, 0.07), -b + j()], [a + j(), hi + R(-0.07, 0.07), -b + j()], [-a + j(), lo + R(-0.07, 0.07), b + j()], [a + j(), lo + R(-0.07, 0.07), b + j()]]
    const over = R(0.15, 0.35), sag = R(0.14, 0.28), droop = R(0.05, 0.12), core = at([0, 0.5, 0]), n = 4 + fine
    const bil = (u: number, v: number) => mix3(mix3(C[0], C[1], u), mix3(C[2], C[3], u), v)
    // the first and last rows are the part that hangs beyond the posts
    const spread = (s: number, o: number) => (s <= 1 / n ? lerp(-o, 0, s * n) : s >= 1 - 1 / n ? lerp(1, 1 + o, (s - 1 + 1 / n) * n) : (s - 1 / n) / (1 - 2 / n))
    sheet((s, t) => {
      const u = spread(s, over / (2 * a)), v = spread(t, over / (2 * b)), uc = clamp(u, 0, 1), vc = clamp(v, 0, 1)
      const su = Math.sin(PI * uc), sv = Math.sin(PI * vc), p = bil(u, v)
      const beyond = Math.abs(u - uc) * 2 * a + Math.abs(v - vc) * 2 * b
      return at([p[0], bil(uc, vc)[1] - sag * su * sv - droop * (su * (1 - sv) + sv * (1 - su)) - beyond * 0.85, p[2]])
    }, n, n, core, pick(TARPS), (s, t) => 0.85 - 0.35 * Math.max(Math.abs(2 * s - 1), Math.abs(2 * t - 1)) ** 2,
    (s, t) => 0.45 * Math.sin(PI * s) * Math.sin(PI * t) + 0.7 * Math.max(Math.abs(2 * s - 1), Math.abs(2 * t - 1)) ** 5, [2 * a, 2 * b])

    // the low side is nearly always closed
    const sides: [number, number, number][] = [[2, 3, 0.85], [0, 2, 0.5], [1, 3, 0.5], [0, 1, 0.1]]
    for (const [i, k, p] of sides) if (chance(p)) {
      const A = C[i], B = C[k], from = chance(0.4) ? R(0.2, 0.45) : 0, to = from ? 1 : chance(0.4) ? R(0.55, 0.8) : 1
      const foot = R(0.03, 0.4), slant = R(-0.25, 0.25), wob = R(0, 6.28), belly = R(-0.1, 0.12)
      const away = unit([(A[0] + B[0]) / 2, 0, (A[2] + B[2]) / 2])
      sheet((s, w) => {
        const t = lerp(from, to, w), q = mix3(A, B, t), m = belly * Math.sin(PI * s) * Math.sin(PI * w) + 0.04 * s * Math.sin(t * 11 + wob)
        const y = lerp(q[1] - 0.03 - droop * Math.sin(PI * t) - 0.06 * Math.sin(PI * w), Math.max(foot + slant * (t - 0.5), 0.02) + 0.05 * Math.sin(t * 9 + wob), s)
        return at([q[0] + away[0] * (0.03 + m), y, q[2] + away[2] * (0.03 + m)])
      }, 3 + fine, 3, core, chance(0.65) ? pick(SARIS) : pick(TARPS), () => 0.75, (s, w) => s * (0.5 + 0.5 * Math.sin(PI * w)), [Math.hypot(B[0] - A[0], B[2] - A[2]), hi])
    }
    for (const c of C) {
      stick(at([c[0] + R(-0.07, 0.07), -0.05, c[2] + R(-0.07, 0.07)]), at([c[0], c[1] - 0.02, c[2]]), R(0.022, 0.03), WOOD)
      if (chance(0.45)) guy(at([c[0], c[1] - 0.04, c[2]]), at([c[0] * (1 + R(0.5, 0.8)), 0, c[2] * (1 + R(0.5, 0.8))]))
    }
    const foot = (c: V): V => [c[0], 0, c[2]]
    caster([at(foot(C[0])), at(C[0]), at(C[1]), at(foot(C[1]))], [at(foot(C[2])), at(C[2]), at(C[3]), at(foot(C[3]))])
    patch(at, 0, 0, a + 0.5, b + 0.5, 0.7)
  }

  /* ————— The small things ————— */
  const POT: [number, number][] = [[0.03, 0], [0.13, 0.02], [0.165, 0.1], [0.15, 0.19], [0.125, 0.22], [0.14, 0.235]]
  const KUDAM: [number, number][] = [[0.05, 0], [0.15, 0.06], [0.165, 0.16], [0.13, 0.26], [0.06, 0.31], [0.085, 0.35]]
  const CAN: [number, number][] = [[0.2, 0], [0.22, 0.03], [0.22, 0.32], [0.13, 0.38], [0.04, 0.39], [0.04, 0.43]]
  const seg = ctx.small ? 6 : 8
  const pot = (x: number, y: number, z: number) => turned([x, y, z], POT, seg, [0.2, 0.2, 0.2], { under: 1 })
  const kudam = (x: number, z: number) => turned([x, 0, z], KUDAM, seg, chance(0.5) ? [0.4, 0.25, 0.13] : [0.38, 0.39, 0.4], { under: 1 })
  const can = (x: number, z: number) => turned([x, 0, z], CAN, 4, chance(0.5) ? [0.36, 0.31, 0.14] : [0.17, 0.23, 0.33], { sz: 0.55 })
  const bundle = (x: number, z: number) => {
    const r = R(0.2, 0.3), c = pick(SARIS).col
    turned([x, 0, z], [[r * 0.6, 0], [r, r * 0.35], [r * 0.85, r * 0.85], [r * 0.3, r * 1.15], [r * 0.12, r * 1.3]], 6, [c[0] * 0.8, c[1] * 0.8, c[2] * 0.8], { sx: R(0.9, 1.3), rough: 0.25 })
  }

  /* ————— Laying the camp out ————— */
  // each shelter draws from its own sequence: a phone's coarser cloth is the same camp
  const spots = SPOTS.map(([x, z], i) => {
    rnd = seeded(977 + i * 131)
    return { x: x + R(-0.5, 0.5), z: z + R(-0.5, 0.5), yaw: R(0, PI * 2), a: R(1.0, 1.75), len: R(2.0, 3.2), r: 0, kind: KINDS[i], seed: 31 + i * 57 }
  })
  // neighbours in a knot nearly touch and never overlap: the later one is made smaller
  spots.forEach((s, i) => {
    for (let k = 0; k < 12; k++) {
      s.r = Math.hypot(s.a, s.len / 2) * 0.9 + 0.2
      if (spots.slice(0, i).every((o) => Math.hypot(o.x - s.x, o.z - s.z) > o.r + s.r)) break
      s.a = Math.max(s.a * 0.93, 0.95); s.len = Math.max(s.len * 0.93, 1.9)
    }
  })
  const placed = (s: { x: number; z: number; yaw: number }): Place => {
    const c = Math.cos(s.yaw), n = Math.sin(s.yaw)
    return (p) => [s.x + p[0] * c + p[2] * n, p[1], s.z - p[0] * n + p[2] * c]
  }
  const free = (x: number, z: number, r: number) => spots.every((s) => Math.hypot(s.x - x, s.z - z) > s.r + r) && PITS.every((p) => Math.hypot(p[0] - x, p[1] - z) > 0.9 + r)

  // the fires first, then the small things, then the shelters from the far ones to the near:
  // the softened border of a cloth is blended over what is already drawn
  rnd = seeded(4242)
  PITS.forEach(([x, z], i) => {
    patch(placed({ x, z, yaw: 0 }), 0, 0, 0.75, 0.75, 0.55)
    const turn = R(0, 6.28)
    for (let k = 0; k < 3; k++) { const b = turn + (k / 3) * PI * 2 + R(-0.2, 0.2); stone([x + Math.cos(b) * 0.24, 0.05, z + Math.sin(b) * 0.24], R(0.1, 0.13), [0.16, 0.15, 0.14]) }
    for (let k = 0; k < 4; k++) { const b = R(0, 6.28), l = R(0.25, 0.5); stick([x + Math.cos(b) * 0.05, 0.03, z + Math.sin(b) * 0.05], [x + Math.cos(b) * l, 0.02, z + Math.sin(b) * l], R(0.012, 0.022), CHAR) }
    // the last one is cold
    if (i < 3) for (let k = 0; k < 5; k++) stone([x + R(-0.11, 0.11), 0.02, z + R(-0.11, 0.11)], R(0.025, 0.045), CHAR, R(0.45, 1))
    if (i % 2 === 0) pot(x, 0.15, z)
  })

  const things = [kudam, can, bundle, kudam, bundle, can, kudam]
  for (const s of spots) {
    if (!chance(0.5)) continue
    const a = R(0, PI * 2), d = s.r + R(0.15, 0.5), x = s.x + Math.cos(a) * d, z = s.z + Math.sin(a) * d
    if (!free(x, z, 0.4)) continue
    const thing = things.pop()
    if (!thing) break
    thing(x, z)
    if (chance(0.4)) (chance(0.5) ? bundle : kudam)(x + R(0.35, 0.5), z + R(-0.3, 0.3))
  }

  for (const s of [...spots].sort((p, q) => Math.hypot(q.x, q.z) - Math.hypot(p.x, p.z))) {
    rnd = seeded(s.seed)
    const at = placed(s)
    if (s.kind === 't') tent(at, s.a, s.len)
    else if (s.kind === 'l') leanTo(at, s.a * 0.9, s.len)
    else canopy(at, s.a * 0.85, s.len * 0.5)
  }

  /* ————— Three meshes ————— */
  const uShow = { value: 0 }, uPx = { value: 0.001 }
  const uniforms = { ...ctx.uniforms, uShow }
  const attr = (g: THREE.BufferGeometry, name: string, data: number[], size: number) => g.setAttribute(name, new three.Float32BufferAttribute(data, size))

  const shadeGeo = new three.BufferGeometry()
  attr(shadeGeo, 'position', shade.pos, 3); attr(shadeGeo, 'normal', shade.nor, 3); attr(shadeGeo, 'aPar', shade.par, 4)
  const shadows = new three.Mesh(shadeGeo, new three.ShaderMaterial({
    vertexShader: SHADE_VERT, fragmentShader: SHADE_FRAG, uniforms, side: three.DoubleSide, transparent: true, depthWrite: false,
    blending: three.CustomBlending, blendSrc: three.DstColorFactor, blendDst: three.SrcColorFactor, blendSrcAlpha: three.ZeroFactor, blendDstAlpha: three.OneFactor,
  }))

  const clothGeo = new three.BufferGeometry()
  attr(clothGeo, 'position', cloth.pos, 3); attr(clothGeo, 'normal', cloth.nor, 3); attr(clothGeo, 'aTint', cloth.tint, 4)
  attr(clothGeo, 'aEdge', cloth.edge, 2); attr(clothGeo, 'aFold', cloth.fold, 2); attr(clothGeo, 'aMisc', cloth.misc, 4)
  clothGeo.setIndex(cloth.idx)
  const cloths = new three.Mesh(clothGeo, new three.ShaderMaterial({ vertexShader: CLOTH_VERT, fragmentShader: CLOTH_FRAG, uniforms, side: three.DoubleSide, transparent: true }))

  const lineGeo = new three.BufferGeometry()
  attr(lineGeo, 'position', line.pos, 3); attr(lineGeo, 'aOther', line.other, 3); attr(lineGeo, 'aRib', line.rib, 3); attr(lineGeo, 'aTint', line.tint, 3)
  lineGeo.setIndex(line.idx)
  const lines = new three.Mesh(lineGeo, new three.ShaderMaterial({ vertexShader: LINE_VERT, fragmentShader: LINE_FRAG, uniforms: { ...uniforms, uPx }, side: three.DoubleSide, transparent: true, depthWrite: false }))
  // a pixel's size at one metre, for the ribbons: only the renderer knows the canvas
  const buffer = new three.Vector2()
  lines.onBeforeRender = (renderer, _scene, camera) => { uPx.value = 2 / (camera.projectionMatrix.elements[5] * renderer.getDrawingBufferSize(buffer).y) }

  const object = new three.Group()
  // after the sand, before the smoke and the ash (far.ts, render orders 1 and up), which then pass in front
  ;[shadows, cloths, lines].forEach((mesh, i) => { mesh.renderOrder = 0.1 * (i + 1); mesh.frustumCulled = false; object.add(mesh) })

  let show = 0
  return {
    object,
    update: (state) => {
      show = toward(show, state.shot === 0 || state.shot === 2 ? 1 : 0, state, 1.4)
      uShow.value = show
      object.visible = show > 0.004
      const still = ctx.uniforms.uCalm.value
      for (let i = 0; i < 3; i++) {
        const p = PITS[i]
        ctx.lights[SLOT.fires + i].set(p[0], 0.1, p[1], show * 0.1 * lerp(0.75 + 0.25 * Math.sin(state.t * 0.6 + i * 2.1), 0.8, still))
      }
    },
  }
}
export default camp
