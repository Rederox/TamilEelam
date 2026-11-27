import { SHORE_GLSL, SHORE_VERT, type MakeShorePart } from './world'

/* The place itself: the sky, the sea, the lagoon and the sand, on one plane and
   one dome. Nothing is modelled: the waves, the wet sand and the foam are
   worked out per pixel from where the pixel lies in the world, and whatever is
   finer than the pixel is left out (there is no antialiasing to hide it). */
const GROUND_FRAG = /* glsl */ `
precision highp float;
${SHORE_GLSL}
// the sea's own clock: it slows to almost nothing in the silence, and a clock that slows cannot be uTime times a factor
uniform float uSea;
varying vec3 vWorld;

// value noise and its slope (x: the value, yz: the gradient)
vec3 noised(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0), du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  float a = shoreHash(i), b = shoreHash(i + vec2(1.0, 0.0)), c = shoreHash(i + vec2(0.0, 1.0)), d = shoreHash(i + vec2(1.0, 1.0));
  float k1 = b - a, k2 = c - a, k4 = a - b - c + d;
  return vec3(a + k1 * u.x + k2 * u.y + k4 * u.x * u.y, du * vec2(k1 + k4 * u.y, k2 + k4 * u.x));
}

float fresnel(vec3 n, vec3 v, float rough) {
  return 0.02 + 0.98 * pow(1.0 - clamp(dot(n, -v) + rough, 0.0, 1.0), 5.0);
}

// where the sea stops at rest: it wanders by two metres at most
float seaEdge(float x) { return SEA_Z + 0.8 * sin(x * 0.071 + 0.6) + 0.8 * sin(x * 0.23 + 2.1) + 0.4 * sin(x * 0.57 + 4.0); }

// the wave breaking on the sand at x, in turns: it does not arrive everywhere at once
float shoreTurn(float x) { return uSea * 0.12 + 0.4 * sin(x * 0.043 + 1.0) + 0.22 * sin(x * 0.117 + uSea * 0.021); }

// how far up the sand that wave's sheet of water is (1.5 m at most): up fast, back slowly
float runUp(float turn) {
  float s = fract(turn);
  return 1.5 * (0.5 + 0.5 * shoreHash(vec2(floor(turn), 3.0))) * (1.0 - 0.8 * uCalm) * smoothstep(0.0, 0.28, s) * (1.0 - smoothstep(0.28, 1.0, s));
}

// a long swell coming in: peaked crests, flat troughs
void swell(vec2 p, vec2 dir, float k, float speed, float amp, vec3 bend, float foot, inout vec2 g, inout float h, inout float lost) {
  float keep = 1.0 - smoothstep(0.06, 0.25, foot * k / 6.283);
  float phi = dot(dir, p) * k - uSea * speed + bend.x * 2.0;
  float e = amp * exp(sin(phi) - 1.0);
  g += e * cos(phi) * (dir * k + bend.yz * vec2(0.12, 0.026)) * keep;
  h += e * keep;
  lost += amp * amp * k * k * 0.1 * (1.0 - keep * keep);
}

// one scale of wind chop: two fields sliding across each other, so that the surface changes instead of drifting by
void chop(vec2 p, float s, float slope, float foot, inout vec2 g, inout float h, inout float lost) {
  float keep = 1.0 - smoothstep(0.08, 0.3, foot * s);
  if (keep > 0.0) {
    // (short crests: seen this low, anything longer is a ruled line from one edge of the picture to the other)
    vec2 q = vec2(p.x * 1.7, p.y) * s;
    float t = uSea * sqrt(s);
    mat2 turn = mat2(0.9, -0.44, 0.44, 0.9);
    vec3 a = noised(q + vec2(0.31, -1.0) * (t * 0.8));
    vec3 b = noised(turn * q * 1.21 + 17.0 + vec2(-0.45, -1.0) * (t * 0.62));
    g += slope * (a.yz + (b.yz * turn) * 1.21) * vec2(1.7, 1.0) * keep;
    h += slope / s * (a.x + b.x - 1.0) * keep;
  }
  lost += slope * slope * 0.8 * (1.0 - keep * keep);
}

/* The sea at p, seen along v. \`off\`: metres out from the resting edge; \`depth\`: metres out from where the water
   is right now; \`under\`: what lies under the water where it is thin enough to see; \`lace\`: the foam's pattern. */
vec3 seaAt(vec2 p, vec3 v, float foot, float off, float depth, float turn, vec3 under, float lace) {
  float wind = (0.7 + 1.0 * uAgitation) * (1.0 - 0.9 * uCalm);
  float heave = (1.0 + 0.6 * uAgitation) * (1.0 - 0.75 * uCalm);
  // the sheet that runs up the sand carries no waves
  float open = smoothstep(0.0, 6.0, depth);
  vec2 g = vec2(0.0);
  float h = 0.0, lost = 0.0;

  vec3 bend = noised(p * vec2(0.06, 0.013) + vec2(3.0, -uSea * 0.004));
  // (waves come in groups, and no crest runs the length of the shore)
  float deep = smoothstep(4.0, 30.0, off) * heave * (0.3 + 1.4 * bend.x);
  swell(p, vec2(0.22, 0.975), 0.23, 0.66, 0.2 * deep, bend, foot, g, h, lost);
  swell(p, vec2(-0.26, 0.966), 0.33, 0.8, 0.11 * deep, bend, foot, g, h, lost);
  chop(p, 0.085, 0.06 * wind * open, foot, g, h, lost);
  chop(p, 0.21, 0.085 * wind * open, foot, g, h, lost);
  chop(p, 0.52, 0.08 * wind * open, foot, g, h, lost);
#ifndef SMALL
  chop(p, 1.31, 0.065 * wind * open, foot, g, h, lost);
#endif

  // the last waves before the sand, nine metres apart: they steepen, break and feed the sheet (a crest lands when \`turn\` is whole)
  float c = fract(turn + off / 9.0);
  float near = smoothstep(-1.0, 4.0, off) * (1.0 - smoothstep(16.0, 34.0, off)) * heave * (0.35 + 1.1 * shoreNoise(vec2(p.x * 0.07, floor(turn + off / 9.0) * 7.0)));
  float crest = exp(3.0 * (cos(6.283 * c) - 1.0));
  float keep = 1.0 - smoothstep(0.06, 0.25, foot / 9.0);
  g.y += 0.055 * near * crest * 3.0 * sin(6.283 * c) * 0.698 * keep;
  h += 0.055 * near * crest * keep;

  vec3 n = normalize(vec3(-g.x, 1.0, -g.y));
  float rough = sqrt(lost);
  vec3 r = reflect(v, n);
  r.y = abs(r.y) + rough * 0.9;
  vec3 sky = shoreDome(normalize(r), 0.5);
  vec3 body = mix(under * 0.8, vec3(0.013, 0.02, 0.026) + uPaper * vec3(0.01, 0.05, 0.06), smoothstep(0.2, 3.0, depth));
  // (never quite the sky: flat calm, the sea would otherwise have no horizon)
  vec3 col = mix(body, sky, fresnel(n, v, rough * 0.5) * 0.92);
  // the troughs are in their own shadow
  col *= 0.86 + 0.28 * clamp(h * 1.3 + 0.5, 0.0, 1.0);
  // blood in the water: against the sand, in drifts that the swell moves, thinning seaward
  float red = uBlood * (1.0 - smoothstep(4.0, 52.0, off)) * (0.4 + 0.6 * smoothstep(0.3, 0.7, shoreNoise(p * vec2(0.08, 0.15) + vec2(uSea * 0.02, -uSea * 0.035))));
  // (exposed as day, the same red would be a neon line along the shore)
  col = mix(col, col * vec3(1.3, 0.1, 0.11) + vec3(0.05, 0.0, 0.003), red * (1.0 - 0.5 * uPaper));

  // foam: on the breaking crests (a hard front, a trail behind), and where the sheet meets the sand
  float breaking = near * (1.0 - smoothstep(5.0, 15.0, off)) * (smoothstep(0.9, 1.0, c) + (1.0 - smoothstep(0.0, 0.3, c)) * 0.7);
  float lip = (1.0 - smoothstep(0.0, 0.9, depth)) * (0.3 + 0.7 * (1.0 - smoothstep(0.2, 0.6, fract(turn))));
  float foam = clamp(breaking * lace * 1.5 + lip * (0.35 + 0.65 * lace), 0.0, 1.0) * (1.0 - 0.7 * uCalm);
  return mix(col, mix(vec3(0.74, 0.78, 0.82), vec3(0.66, 0.24, 0.24), red) * shoreLight(vec3(p.x, 0.0, p.y), vec3(0.0, 1.0, 0.0)), foam * 0.85);
}

/* The sand at p. \`up\`: metres up the beach from the sea's resting edge; \`mud\`: 0..1 toward the lagoon. */
vec3 sandAt(vec2 p, vec3 v, float foot, float up, float mud) {
  // shallow rises and hollows, metres across
  vec3 d1 = noised(p * 0.11 + 3.0), d2 = noised(p * 0.37 + 11.0);
  // the falling tide leaves a wide damp band, glossy where the sheets still reach; water has smoothed it
  float damp = max(1.0 - smoothstep(1.5, 5.0 + 7.0 * d1.x + 3.0 * d2.x, up), mud);
  float gloss = max(1.0 - smoothstep(1.0, 2.6, up), mud * 0.7);
  // blood on the sand: where the sheets of water leave it, and in pools among the shelters, still wet
  // (a few, in two or three places: not a pattern over the whole beach)
  float pools = uBlood * smoothstep(0.7, 0.77, shoreNoise(p * 0.62 + 21.0) * 0.62 + shoreNoise(p * 2.6 + 3.0) * 0.38) * smoothstep(0.52, 0.7, shoreNoise(p * 0.085 + 5.0)) * smoothstep(0.5, 2.0, up) * (1.0 - smoothstep(22.0, 30.0, up));
  float stain = max(uBlood * (1.0 - smoothstep(0.0, 5.5, up)) * 0.75, pools);
  damp = max(damp, pools * 0.7);
  gloss = max(gloss, pools * 0.55);
  float rugged = 1.0 - 0.85 * damp;
  vec2 slope = d1.yz * 0.036 * (1.0 - 0.7 * mud) + d2.yz * 0.03 * rugged * (1.0 - smoothstep(0.1, 0.4, foot * 0.37));

  // wind ripples a few fingers apart, in patches, on dry sand only, lying across the wind off the sea
  vec3 w = noised(p * 2.3 + 5.0);
  float phi = p.y * 84.0 + p.x * 9.0 + w.x * 16.0 + d2.x * 20.0;
  float rip = (1.0 - smoothstep(0.25, 0.6, foot * 13.4)) * (1.0 - damp) * smoothstep(0.3, 0.7, d2.x * 0.8 + w.x * 0.2);
  float bent = phi + 0.45 * sin(phi);
  slope += normalize(vec2(9.0 + w.y * 36.8, 84.0 + w.z * 36.8)) * 0.075 * cos(bent) * (1.0 + 0.45 * cos(phi)) * rip;

  // what only shows from close by (most of the sand is too far for any of it, and skips it)
  float grain = 0.0, fleck = 0.0, seed = 0.0;
  if (foot < 0.064) {
    // the sand's own unevenness, a hand across
    slope += noised(p * 11.0 + 2.0).yz * 0.055 * rugged * (1.0 - smoothstep(0.25, 0.7, foot * 11.0));
    if (foot < 0.019) {
#ifndef SMALL
      slope += noised(p * 37.0 + 8.0).yz * 0.05 * rugged * (1.0 - smoothstep(0.25, 0.7, foot * 37.0));
#endif
      // what the tide and the wind leave lying about: a fleck of shell or weed every few hands, never a shape
      vec2 cell = floor(p * 23.0);
      seed = shoreHash(cell + 71.0);
      vec2 away = fract(p * 23.0) - 0.25 - 0.5 * vec2(shoreHash(cell + 3.0), shoreHash(cell + 19.0));
      fleck = step(0.88, seed) * (1.0 - smoothstep(0.03, 0.06 + 0.1 * fract(seed * 37.0), length(away))) * (1.0 - smoothstep(0.1, 0.35, foot * 23.0));
      if (foot < 0.0028) {
        grain = (shoreNoise(p * 330.0 + 9.0) - 0.5) * (1.0 - smoothstep(0.3, 0.9, foot * 330.0));
#ifndef SMALL
        grain += (shoreNoise(p * 950.0) - 0.5) * (1.0 - smoothstep(0.3, 0.9, foot * 950.0));
#endif
      }
    }
  }

  vec3 n = normalize(vec3(-slope.x, 1.0, -slope.y));
  vec3 albedo = mix(vec3(0.63, 0.53, 0.385), vec3(0.23, 0.2, 0.165), damp * 0.85);
  albedo = mix(albedo, vec3(0.13, 0.115, 0.09), mud);
  albedo = mix(albedo, vec3(0.21, 0.012, 0.015), stain * 0.88);
  // the hollows hold a little less of the sky's light, and so do the troughs between ripples
  albedo *= (0.74 + 0.2 * d1.x + 0.12 * w.x + 0.2 * shoreNoise(p * 0.027 + 40.0)) * (1.0 + 0.06 * sin(bent) * rip) * (1.0 + 0.45 * grain * (1.0 - 0.5 * damp)) * (1.0 + fleck * (fract(seed * 91.0) - 0.62) * 0.7);
  vec3 at = vec3(p.x, 0.0, p.y);
  vec3 col = albedo * shoreLight(at, n);
  if (damp > 0.01) {
    float wet = max(gloss, 0.55 * damp);
    vec3 r = reflect(v, n);
    r.y = abs(r.y);
    col = mix(col, shoreDome(r, 0.5), fresnel(n, v, 0.0) * wet);
    col += shoreSheen(at, n, v, wet) * wet;
  }
  return col;
}

void main() {
  vec2 p = vWorld.xz;
  vec3 v = normalize(vWorld - cameraPosition);
  // what one pixel covers on the ground, in metres
  float foot = max(length(dFdx(p)), length(dFdy(p)));

  float edge = seaEdge(p.x);
  float off = edge - p.y;
  float bank = mix(LAGOON_Z, LAGOON_CLOSED_Z, uNarrow);
  vec3 col = vec3(0.0);

  if (off < 3.0) {
    // the lagoon's edge: tongues of mud, then still water (never nearer than the bank itself)
    float mud = 0.0, mere = -1.0;
    if (p.y > bank) {
      // (long tongues, lying along the shore: seen along the strip, a short wobble would be a staircase)
      float flat_ = 1.0 + 9.0 * shoreNoise(p * vec2(0.014, 0.04) + 31.0) + 3.0 * shoreNoise(p * vec2(0.045, 0.13) + 7.0);
      mere = p.y - bank - flat_;
      mud = smoothstep(0.0, flat_, p.y - bank);
    }
    col = sandAt(p, v, foot, -off, mud);
    if (mere > 0.0) {
      vec2 lap = noised(p * 0.8 + uTime * vec2(0.03, 0.02)).yz * 0.012 * (1.0 - uCalm) * (1.0 - smoothstep(0.3, 0.8, foot * 0.8));
      vec3 n = normalize(vec3(-lap.x, 1.0, -lap.y));
      vec3 r = reflect(v, n);
      r.y = abs(r.y);
      // shallow and silted: the bed shows, paler over the shoals
      vec3 bed = mix(col * 0.7, vec3(0.03, 0.037, 0.036) * (0.55 + 0.9 * shoreNoise(p * 0.021 + 13.0)) + uPaper * vec3(0.02, 0.045, 0.045), smoothstep(0.0, 7.0, mere));
      // (still water seen from above gives back more of the sky than Schlick allows it: it is what makes it read as a mirror)
      float glass = 0.04 + 0.96 * pow(1.0 - max(dot(n, -v), 0.0), 3.0);
      col = mix(col, mix(bed, shoreDome(r, shoreCloud(r)), glass), smoothstep(0.0, clamp(foot * 1.5, 0.2, 3.0), mere));
    }
  }

  if (off > -1.6) {
    float turn = shoreTurn(p.x);
    float depth = off + runUp(turn);
    float seen = smoothstep(0.0, clamp(foot * 1.5, 0.08, 1.5), depth);
    if (seen > 0.0) {
      float lace = 0.0;
      if (off < 16.0) {
        // (the foam's holes are smaller than a pixel from far off: it is then a grey, not a pattern)
        vec2 q = p * vec2(1.6, 2.6) + vec2(0.0, uSea * 0.25);
        float holes = shoreNoise(q) * 0.6 + shoreNoise(q * 2.7 + 5.0) * 0.4;
        lace = mix(smoothstep(0.4, 0.6, holes), 0.5, smoothstep(0.15, 0.5, foot * 2.6));
      }
      col = mix(col, seaAt(p, v, foot, off, depth, turn, col, lace), seen);
    }
  }

  gl_FragColor = vec4(shoreGrade(shoreFog(col, vWorld)), 1.0);
}
`
const SKY_FRAG = /* glsl */ `
precision highp float;
${SHORE_GLSL}
varying vec3 vWorld;
void main() { gl_FragColor = vec4(shoreGrade(shoreSky(normalize(vWorld - cameraPosition))), 1.0); }
`

const ground: MakeShorePart = (three, ctx) => {
  const object = new three.Group()
  const sky = new three.Mesh(
    new three.SphereGeometry(4000, 24, 12),
    new three.ShaderMaterial({ vertexShader: SHORE_VERT, fragmentShader: SKY_FRAG, uniforms: { ...ctx.uniforms }, side: three.BackSide, depthWrite: false }),
  )
  // after everything solid, so that it is only worked out where nothing hides it
  sky.renderOrder = 1
  const uSea = { value: 0 }
  const land = new three.Mesh(
    new three.PlaneGeometry(8000, 8000),
    new three.ShaderMaterial({
      vertexShader: SHORE_VERT, fragmentShader: GROUND_FRAG, uniforms: { ...ctx.uniforms, uSea },
      defines: ctx.small ? { SMALL: '' } : {},
    }),
  )
  land.rotation.x = -Math.PI / 2
  object.add(sky, land)
  const u = ctx.uniforms
  return {
    object,
    update: (state) => { uSea.value += state.dt * (1 + 0.45 * u.uAgitation.value) * (1 - 0.93 * u.uCalm.value) },
  }
}
export default ground
