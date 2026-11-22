'use client'

import { useEffect, useRef } from 'react'
import type { BufferGeometry } from 'three'
import { useReducedMotion } from '@/hooks/useReducedMotion'
import { mountGL } from './mount'

const VERT = /* glsl */ `
uniform float uTime;
varying vec2 vUv;
varying float vLight;

// how far the cloth stands off its plane: held at the hoist (u = 0), freer toward the fly
float cloth(vec2 p) {
  float free = p.x * (0.3 + 0.7 * p.x);
  float gust = 0.78 + 0.22 * sin(uTime * 0.41);
  float z = sin(p.x * 6.4 - uTime * 2.1 + p.y * 1.7) * 0.105
          + sin(p.x * 12.5 - uTime * 3.3 - p.y * 3.4) * 0.026
          + sin(p.x * 2.6 - uTime * 0.9 + p.y * 2.3) * 0.06;
  return z * free * gust;
}

void main() {
  vUv = uv;
  vec3 pos = position;
  float z = cloth(uv);
  pos.z = z;
  // cloth that folds toward the reader is no longer: the fly draws in a little, and hangs a little
  pos.x -= uv.x * uv.x * (0.03 + z * 0.14);
  // and its edges are not ruled lines: they ride the same waves
  pos.y += sin(uv.x * 7.5 - uTime * 2.4 + uv.y * 2.0) * 0.02 * uv.x - uv.x * uv.x * 0.04 * (1.0 + 0.6 * sin(uTime * 0.6));

  // the fold's own slope, lit from the upper left
  float e = 0.012;
  vec3 n = normalize(vec3((z - cloth(uv + vec2(e, 0.0))) / (e * 1.5), (z - cloth(uv + vec2(0.0, e))) / e, 1.0));
  vLight = dot(n, normalize(vec3(-0.42, 0.34, 0.84)));

  gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
}
`

const FRAG = /* glsl */ `
precision highp float;
uniform sampler2D uMap;
varying vec2 vUv;
varying float vLight;

void main() {
  vec3 col = texture2D(uMap, vUv).rgb;
  // 0.84 is the cloth lying flat: the picture's own colours
  col *= clamp(1.0 + (vLight - 0.84) * 2.1, 0.42, 1.3);
  // the renderer does not antialias: the edge of the cloth is softened here
  float edge = min(min(vUv.x, 1.0 - vUv.x), min(vUv.y, 1.0 - vUv.y));
  gl_FragColor = vec4(col, smoothstep(0.0, fwidth(edge) * 1.5, edge));
}
`

// the staff, its rings and its finial: turned wood and brass, lit like the cloth
const STAFF_VERT = /* glsl */ `
varying vec3 vN;
void main() {
  vN = normalMatrix * normal;
  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
}
`
const STAFF_FRAG = /* glsl */ `
precision highp float;
uniform vec3 uTint;
varying vec3 vN;

void main() {
  vec3 n = normalize(vN);
  float l = max(dot(n, normalize(vec3(-0.42, 0.34, 0.84))), 0.0);
  // the silhouette softened, as the cloth's edge is
  gl_FragColor = vec4(uTint * (0.22 + 0.9 * l) + pow(l, 26.0) * 0.4, smoothstep(0.0, fwidth(n.z) * 1.5, n.z));
}
`

const ASPECT = 1.5
/** the staff's radius, the flag's height being 1 */
const STAFF = 0.017
const FOV = 26

/**
 * The flag as cloth: the picture already on the page, hung on a staff and
 * moved by the air. It is drawn over the `<img>` beside it and takes the image's
 * own pixels (no second download); the image is hidden only once the cloth
 * is on screen (`data-cloth` on the parent), so without WebGL, in reduced
 * motion and in quiet reading the picture is there, flat and whole.
 */
export default function GlFlag({ className = '' }: { className?: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const stillness = useReducedMotion()

  useEffect(() => {
    const canvas = canvasRef.current
    const gate = canvas?.parentElement
    const img = gate?.querySelector('img')
    if (!canvas || !gate || !img || stillness) return
    let px = 0

    const unmount = mountGL(canvas, (three) => {
      const scene = new three.Scene()
      const camera = new three.PerspectiveCamera(FOV, ASPECT, 0.1, 20)
      const texture = new three.Texture(img)
      texture.anisotropy = 4
      const mat = new three.ShaderMaterial({
        vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false,
        uniforms: { uTime: { value: 0 }, uMap: { value: texture } },
      })
      // everything hangs on the staff, and turns about it
      const flag = new three.Group()
      flag.position.set(-0.745, 0.05, 0)
      scene.add(flag)
      const cloth = new three.PlaneGeometry(ASPECT, 1, 72, 44)
      cloth.translate(ASPECT / 2 + STAFF, 0, 0)
      flag.add(new three.Mesh(cloth, mat))
      const part = (geometry: BufferGeometry, tint: [number, number, number], y: number) => {
        const mesh = new three.Mesh(geometry, new three.ShaderMaterial({
          vertexShader: STAFF_VERT, fragmentShader: STAFF_FRAG, transparent: true, depthTest: false,
          uniforms: { uTint: { value: new three.Vector3(...tint) } },
        }))
        mesh.position.y = y
        mesh.renderOrder = 1
        flag.add(mesh)
      }
      const WOOD: [number, number, number] = [0.5, 0.36, 0.22], BRASS: [number, number, number] = [0.95, 0.7, 0.24]
      // the staff runs out of the bottom of the frame: it stands on ground the picture does not show
      part(new three.CylinderGeometry(STAFF, STAFF, 2.4, 20, 1, true), WOOD, 0.55 - 1.2)
      for (const y of [0.46, -0.46]) part(new three.CylinderGeometry(STAFF * 1.5, STAFF * 1.5, 0.03, 20, 1, true), BRASS, y)
      part(new three.SphereGeometry(STAFF * 2.1, 20, 14), BRASS, 0.55 + STAFF * 1.6)

      let ready = false, shown = false
      const take = () => { texture.needsUpdate = true; ready = true }
      if (img.complete && img.naturalWidth) take()
      else img.addEventListener('load', take, { once: true })

      return {
        scene,
        camera,
        // a picture, on a small canvas: a phone draws it at its own sharpness
        maxDpr: 2,
        update: (t, dt) => {
          if (!ready) return false
          mat.uniforms.uTime.value = t
          // seen a little from the staff; the pointer walks around it
          flag.rotation.y += (0.2 + px * 0.16 - flag.rotation.y) * Math.min(1, dt * 2.2)
          if (!shown) { shown = true; gate.dataset.cloth = '' }
        },
        pointer: (x) => { px = x },
        resize: (w, h) => {
          // the picture's own box (object-contain), with room around it for the cloth to move
          camera.position.z = Math.max(1, ASPECT / (w / h)) / 0.76 / (2 * Math.tan((FOV * Math.PI) / 360))
        },
        dispose: () => { img.removeEventListener('load', take); texture.dispose() },
      }
    })
    return () => { unmount(); delete gate.dataset.cloth }
  }, [stillness])

  if (stillness) return null
  return <canvas ref={canvasRef} aria-hidden="true" className={`pointer-events-none absolute inset-0 h-full w-full ${className}`} />
}
