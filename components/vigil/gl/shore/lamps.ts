import { LAMPS, SHORE_GLSL, SLOT, toward, type MakeShorePart } from './world'

/* In the order the reader lights them: scattered, each out of reach of the others.
   The first is the one that will be left: right of where the camera looks, and inside
   the frame of every shot it is alone in, on a phone as beside the text. The low shots
   (4, 5, 9) look along z from x = 0: nothing stands in their first metres. */
export const LAMP_AT: [x: number, z: number][] = [
  [1.8, -21], [-5.5, -31.5], [4.6, -30], [4.3, -16], [-2.8, -36.8], [7.5, -26],
  [-4.6, -22.5], [14, -31], [-2.4, -15.5], [10, -35.5], [-0.9, -29.5], [1.5, -36],
]

/* An agal vilakku, in metres: a dish of unglazed clay pinched into a lip, the wick lying in the lip. */
const RIM = 0.043
const WICK_R = 0.043
const WICK_Y = 0.025
const FLAME = 0.036
/** how far the dish has settled into the sand */
const SUNK = 0.003
const f = (n: number) => n.toFixed(4)

const DISH_VERT = /* glsl */ `
attribute vec2 aLamp;
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;
varying vec3 vFlame;
varying float vBurn;
void main() {
  mat4 m = modelMatrix * instanceMatrix;
  vec4 world = m * vec4(position, 1.0);
  vWorld = world.xyz;
  vLocal = position;
  vNormal = normalize(mat3(m) * normal);
  vFlame = (m * vec4(0.0, ${f(WICK_Y + 0.02)}, ${f(-WICK_R)}, 1.0)).xyz;
  vBurn = aLamp.x;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`
const DISH_FRAG = /* glsl */ `
precision highp float;
${SHORE_GLSL}
varying vec3 vWorld;
varying vec3 vNormal;
varying vec3 vLocal;
varying vec3 vFlame;
varying float vBurn;

void main() {
  vec3 n = normalize(vNormal);
  vec3 v = normalize(cameraPosition - vWorld);
  float oil = step(length(vLocal.xz), 0.0343) * step(0.015, vLocal.y);
  float grain = sin(vLocal.x * 610.0) * sin(vLocal.y * 730.0 + vLocal.z * 570.0);
  vec3 albedo = mix(vec3(0.48, 0.29, 0.19) * (0.9 + 0.12 * grain), vec3(0.2, 0.13, 0.05), oil);

  // its own flame, closer than shoreLight's falloff can tell: round the lip, and back up from the lit sand
  vec3 toFlame = vFlame - vWorld;
  float d2 = dot(toFlame, toFlame);
  float wrap = max(dot(n, toFlame) * inversesqrt(d2) * 0.5 + 0.5, 0.0);
  vec3 own = SHORE_LAMP * vBurn * (0.3 * wrap * wrap / (1.0 + d2 * 400.0) + 0.11 * (0.5 - 0.5 * n.y));

  vec3 col = albedo * (shoreLight(vWorld, n) + own);
  // the oil mirrors the sky, and its own flame as a glint
  float nv = abs(dot(n, v));
  vec3 r = reflect(-v, n);
  col = mix(col, shoreDome(r, 0.5), oil * (0.04 + 0.96 * pow(1.0 - nv, 5.0)));
  col += oil * SHORE_LAMP * vBurn * 0.5 * pow(max(dot(r, toFlame * inversesqrt(d2)), 0.0), 40.0);

  // no antialiasing: the silhouette is let go over a pixel or so
  gl_FragColor = vec4(shoreGrade(shoreFog(col, vWorld)), clamp(nv / (fwidth(nv) * 1.5 + 1e-4), 0.0, 1.0));
}
`

/* The flame and the little bloom a flame has at night, on one quad that faces the camera.
   From the dune a flame is a pixel or less: it is never drawn under three pixels high, and
   dimmed instead, so that it stays a point and does not come and go between pixels. */
const HALO = 0.3
const GLOW = 0.02
const FLAME_VERT = /* glsl */ `
attribute vec2 aLamp;
uniform float uPx;
varying vec2 vP;
varying vec2 vLamp;
varying vec3 vScale;
varying vec3 vWick;
void main() {
  vec4 wick = modelMatrix * instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  vec4 view = viewMatrix * wick;
  float ppm = projectionMatrix[1][1] * uPx * 0.5 / max(-view.z, 0.2);
  float kf = max(1.0, 3.0 / (${f(FLAME)} * ppm));
  float kg = max(1.0, 1.6 / (${f(GLOW)} * ppm));
  // out: no quad at all
  float size = aLamp.x > 0.0 ? max(${f(HALO)} * kg, ${f(FLAME * 1.5)} * kf) : 0.0;
  vP = position.xy * size;
  vLamp = aLamp;
  vScale = vec3(kf, kg, ppm);
  vWick = wick.xyz;
  view.xy += vP;
  gl_Position = projectionMatrix * view;
}
`
const FLAME_FRAG = /* glsl */ `
precision highp float;
${SHORE_GLSL}
varying vec2 vP;
varying vec2 vLamp;
varying vec3 vScale;
varying vec3 vWick;

void main() {
  float burn = vLamp.x, ph = vLamp.y;
  float live = 1.0 - uCalm;
  float h = ${f(FLAME)} * (0.3 + 0.7 * burn);
  vec2 q = vP / (vScale.x * h);
  float y = q.y;

  // the wind off the sea: a lean that wanders, harder and jerkier under the shells
  float lean = live * (0.1 + 0.06 * sin(uTime * 1.3 + ph) + uAgitation * (0.35 + 0.25 * sin(uTime * 3.1 + ph * 2.0)));
  lean += live * 0.03 * (1.0 + 2.0 * uAgitation) * sin(uTime * 6.0 + ph * 5.0 + y * 4.0);
  // never thinner than a pixel and a half
  float wide = max(0.17, 1.0 / (h * vScale.x * vScale.z));
  float x = (q.x - lean * y * y) / wide;

  float w = 2.5 * pow(clamp(y, 0.0, 1.0), 0.55) * pow(clamp(1.0 - y, 0.0, 1.0), 0.8);
  float d = abs(x) / max(w, 0.03);
  float body = exp(-d * d * 1.3) * smoothstep(0.0, 0.07, y) * smoothstep(1.0, 0.9, y);
  float core = exp(-d * d * 3.5) * smoothstep(0.08, 0.34, y) * smoothstep(0.98, 0.5, y);
  vec3 flame = vec3(1.0, 0.42, 0.09) * body * smoothstep(0.0, 0.3, y)
    + vec3(0.9, 0.78, 0.5) * core * 1.2
    + vec3(0.1, 0.2, 0.6) * body * smoothstep(0.32, 0.0, y) * 0.7;
  flame *= pow(burn, 0.7) / sqrt(vScale.x);

  float r = length(vP - vec2(lean * h * 0.25, h * 0.5) * vScale.x) / vScale.y;
  // far off the bloom is all there is to see of it: it gains what the flame, spread over its pixels, has lost
  float halo = ((0.32 + 0.25 * (1.0 - 1.0 / vScale.y)) * exp(-r / ${f(GLOW)}) + 0.045 / vScale.y * exp(-r / 0.075))
    * smoothstep(${f(HALO)}, ${f(HALO * 0.4)}, r) * burn;

  // graded like everything else, but as light: what the grade makes of it, less what it makes of the dark
  if (uPaper > 0.5) {
    // by day light added to the sand would only whiten it: the flame and a little of its bloom are laid over it, in the flag's yellow
    vec3 light = flame + SHORE_LAMP * halo * 1.4;
    float top = max(light.r, light.g);
    float a = clamp(top * 2.4, 0.0, 1.0);
    gl_FragColor = vec4(mix(clamp(light / max(top, 1e-3), 0.0, 1.0), vec3(1.0, 0.83, 0.0), 0.5) * a, a);
  } else {
    vec3 dark = shoreGrade(vec3(0.0));
    float air = (shoreFog(vec3(1.0), vWick) - shoreFog(vec3(0.0), vWick)).g;
    gl_FragColor = vec4(shoreGrade((flame + SHORE_LAMP * halo) * air) - dark, 0.0);
  }
}
`

/* The twelve lamps on the sand: the dishes, their flames, and the light they give (SLOT.lamps). */
const lamps: MakeShorePart = (three, ctx) => {
  const u = ctx.uniforms
  const object = new three.Group()
  const burning = new three.InstancedBufferAttribute(new Float32Array(LAMPS * 2), 2)
  burning.setUsage(three.DynamicDrawUsage)

  // the profile, from under the foot, up the wall, over the rim and down to the oil
  const profile = [[0, 0], [0.022, 0], [0.034, 0.008], [0.041, 0.019], [RIM, 0.029], [0.0405, 0.0295], [0.034, 0.019], [0, 0.019]]
  const dish = new three.LatheGeometry(profile.map(([r, y]) => new three.Vector2(r, y)), ctx.small ? 12 : 20)
  const at = dish.attributes.position
  for (let i = 0; i < at.count; i++) {
    // pinched into a lip on the −z side
    const x = at.getX(i), z = at.getZ(i)
    const pinch = Math.max(0, at.getY(i) - 0.01) / 0.02 * Math.exp(-((Math.atan2(x, -z) / 0.5) ** 2))
    at.setXYZ(i, x * (1 - 0.25 * pinch), at.getY(i) - 0.003 * pinch, z * (1 + 0.24 * pinch))
  }
  dish.setAttribute('aLamp', burning)
  const flame = new three.PlaneGeometry(2, 2)
  flame.setAttribute('aLamp', burning)

  const uPx = { value: 900 }
  const dishes = new three.InstancedMesh(dish, new three.ShaderMaterial({
    vertexShader: DISH_VERT, fragmentShader: DISH_FRAG, uniforms: { ...u }, transparent: true,
  }), LAMPS)
  const flames = new three.InstancedMesh(flame, new three.ShaderMaterial({
    vertexShader: FLAME_VERT, fragmentShader: FLAME_FRAG, uniforms: { ...u, uPx },
    transparent: true, premultipliedAlpha: true, depthWrite: false, depthTest: false,
  }), LAMPS)
  dishes.renderOrder = 1
  flames.renderOrder = 2
  flames.frustumCulled = false
  const buffer = new three.Vector2()
  flames.onBeforeRender = (renderer) => { uPx.value = renderer.getDrawingBufferSize(buffer).y }

  const wick: [x: number, z: number][] = []
  const place = new three.Object3D()
  for (let i = 0; i < LAMPS; i++) {
    const turn = i * 2.4
    wick.push([LAMP_AT[i][0] - WICK_R * Math.sin(turn), LAMP_AT[i][1] - WICK_R * Math.cos(turn)])
    place.position.set(LAMP_AT[i][0], -SUNK, LAMP_AT[i][1])
    place.rotation.y = turn
    place.updateMatrix()
    dishes.setMatrixAt(i, place.matrix)
    place.position.set(wick[i][0], WICK_Y - SUNK, wick[i][1])
    place.updateMatrix()
    flames.setMatrixAt(i, place.matrix)
    burning.setY(i, turn)
  }
  object.add(dishes, flames)

  const lit = new Array<number>(LAMPS).fill(0)
  let low = 1
  return {
    object,
    update: (state) => {
      // set out for the lives, and still there once they are out; not before
      object.visible = state.shot >= 3
      const live = 1 - u.uCalm.value, t = state.t
      low = toward(low, state.shot === 9 ? 0.8 : 1, state)
      for (let i = 0; i < LAMPS; i++) {
        const on = (state.lit & (1 << i)) !== 0, v = lit[i]
        // it catches: a small flame, a hesitation, then it takes; it goes out by fading and nothing else
        if (state.cut) lit[i] = on ? 1 : 0
        else if (on) lit[i] = Math.min(1, v + state.dt * (v > 0.26 && v < 0.36 ? 0.5 : 4 * (1.05 - v)))
        else lit[i] = v < 0.004 ? 0 : toward(v, 0, state, 0.5)
        const ph = i * 2.4
        const flicker = 1 + live * ((0.05 + 0.1 * u.uAgitation.value) * Math.sin(t * 1.9 + ph) * Math.sin(t * 0.7 + ph * 1.7) + 0.02 * Math.sin(t * 5.3 + ph * 3.1))
        const burn = lit[i] * flicker * (i ? low : 1) * (0.92 + 0.16 * ((i * 0.618) % 1))
        burning.setX(i, burn)
        ctx.lights[SLOT.lamps + i].set(wick[i][0], WICK_Y + 0.04, wick[i][1], burn * 1.4)
      }
      burning.needsUpdate = true
    },
  }
}
export default lamps
