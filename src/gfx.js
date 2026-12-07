// Мультяшный рендер: небо-градиент, одно солнце с тенями и мягкий заполняющий свет.
import * as THREE from 'three'

export function createRenderer(canvas) {
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false })
  r.shadowMap.enabled = true
  r.shadowMap.type = THREE.PCFShadowMap
  return r
}

export function createBackdrop() {
  const uniforms = {
    uTop: { value: new THREE.Color() }, uBot: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() },
    uSpot: { value: new THREE.Vector2(0.66, 0.52) }, uAspect: { value: 1.6 }, uTime: { value: 0 },
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }`,
    // за сценой — мягкое пятно света и еле заметные лучи
    fragmentShader: `uniform vec3 uTop, uBot, uGlow; uniform vec2 uSpot; uniform float uAspect, uTime; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ return noise(p)*.55 + noise(p*2.1)*.3 + noise(p*4.3)*.15; }
      void main(){
        vec3 c = mix(uBot, uTop, smoothstep(.05, .98, vUv.y));
        vec2 d = (vUv - uSpot) * vec2(uAspect, 1.);
        float r = length(d);
        c = mix(c, uGlow, (1. - smoothstep(0., .85, r)) * .85);
        float ray = smoothstep(.1, .9, sin(atan(d.y, d.x) * 18. + uTime * .08));
        c = mix(c, uGlow, ray * .12 * smoothstep(.25, .6, r) * (1. - smoothstep(.6, 1.2, r)));
        // закатные облака внизу и редкие звёздочки наверху
        float cl = fbm(vUv * vec2(uAspect * 3.2, 7.) + vec2(uTime * .012, 0.));
        c = mix(c, uGlow, smoothstep(.46, .74, cl) * (1. - smoothstep(.05, .46, vUv.y)) * .85);
        vec2 g = vUv * vec2(uAspect, 1.) * 38.;
        float h = hash(floor(g));
        float star = step(.965, h) * (1. - smoothstep(.0, .16, length(fract(g) - .5)));
        c += vec3(1.) * star * smoothstep(.62, .95, vUv.y) * (.35 + .35 * sin(uTime * 2. + h * 60.));
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }))
  mesh.frustumCulled = false
  mesh.renderOrder = -100
  return { mesh, uniforms }
}

export function createLights(scene) {
  const key = new THREE.DirectionalLight('#ffdcae', 2.15)
  key.castShadow = true
  key.shadow.mapSize.set(4096, 4096)
  const c = key.shadow.camera
  c.left = -17; c.right = 17; c.top = 17; c.bottom = -17; c.near = 1; c.far = 80
  key.shadow.bias = -0.0004
  key.shadow.normalBias = 0.03
  const hemi = new THREE.HemisphereLight('#eef0ff', '#9a7fd0', 1.45)
  scene.add(key, key.target, hemi)
  return {
    key, hemi,
    focus(p, dir) {
      key.target.position.copy(p)
      key.position.copy(p).add(dir)
    },
  }
}
