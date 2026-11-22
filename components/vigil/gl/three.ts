// What the vigil's scenes use of three.js, and nothing else: the bundler leaves the rest of the library out of
// the chunk a reader downloads. A scene that needs one more thing adds it here; until it does, TypeScript says
// that `three.Thing` does not exist (the scenes are handed this module, typed as `Three` in mount.ts).
export {
  AdditiveBlending, BackSide, BoxGeometry, BufferAttribute, BufferGeometry, CircleGeometry, ConeGeometry, CustomBlending, CylinderGeometry,
  DirectionalLight, DoubleSide, DstColorFactor, DynamicDrawUsage, ExtrudeGeometry, Float32BufferAttribute, Group, HemisphereLight,
  InstancedBufferAttribute, InstancedBufferGeometry, InstancedMesh, LatheGeometry, Mesh, MeshBasicMaterial, MeshStandardMaterial,
  NormalBlending, Object3D, OneFactor, OrthographicCamera, Path, PerspectiveCamera, PlaneGeometry, Points, Scene, ShaderMaterial, Shape,
  SphereGeometry, SrcColorFactor, Texture, Timer, TorusGeometry, VSMShadowMap, Vector2, Vector3, Vector4, WebGLRenderer, ZeroFactor,
} from 'three'
