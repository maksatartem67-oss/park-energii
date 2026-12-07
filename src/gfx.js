// Рендер: вечернее небо, тёплый основной свет с тенями и холодный контровой.
import * as THREE from 'three'

export function createRenderer(canvas) {
  // сглаживание делает «кинокамера» (post.js); здесь оно нужно только когда эффекты выключены
  const r = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false })
  r.shadowMap.enabled = true
  r.shadowMap.type = THREE.PCFShadowMap
  return r
}

export function createBackdrop() {
  const uniforms = {
    uTop: { value: new THREE.Color() }, uBot: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() },
    uSpot: { value: new THREE.Vector2(0.66, 0.52) }, uAspect: { value: 1.6 }, uTime: { value: 0 }, uPan: { value: 0 },
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
  const mesh = new THREE.Mesh(geo, new THREE.ShaderMaterial({
    uniforms, depthTest: false, depthWrite: false,
    vertexShader: `varying vec2 vUv; void main(){ vUv = position.xy * .5 + .5; gl_Position = vec4(position.xy, 1., 1.); }`,
    fragmentShader: `uniform vec3 uTop, uBot, uGlow; uniform vec2 uSpot; uniform float uAspect, uTime, uPan; varying vec2 vUv;
      float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float noise(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
        return mix(mix(hash(i), hash(i+vec2(1,0)), f.x), mix(hash(i+vec2(0,1)), hash(i+vec2(1,1)), f.x), f.y); }
      float fbm(vec2 p){ return noise(p)*.55 + noise(p*2.1)*.3 + noise(p*4.3)*.15; }
      void main(){
        // вечернее небо: глубокий верх, тихий свет у горизонта
        vec3 mid = mix(uBot, uTop, .62);
        vec3 c = mix(uBot, mid, smoothstep(.06, .52, vUv.y));
        c = mix(c, uTop, smoothstep(.44, .98, vUv.y));
        c = mix(c, uGlow, exp(-pow((vUv.y - .24) * 5.2, 2.)) * .3);

        // мягкое свечение за островом
        vec2 d = (vUv - uSpot) * vec2(uAspect, 1.);
        c = mix(c, uGlow, exp(-dot(d, d) * 3.4) * .26);

        // столбы света сверху, медленно перетекают
        vec2 q = (vUv - vec2(.5 - uPan * .02, 1.35)) * vec2(uAspect, 1.);
        float a = atan(q.x, -q.y);
        float shaft = smoothstep(.42, .9, noise(vec2(a * 11. + uTime * .035, 1.))) * .6 + smoothstep(.5, .95, noise(vec2(a * 23. - uTime * .05, 7.))) * .4;
        c += uGlow * shaft * .085 * smoothstep(.15, .75, vUv.y);

        // крупные размытые круги, как поле зрения микроскопа
        for (int i = 0; i < 7; i++) {
          float k = float(i);
          vec2 at = vec2(fract(hash(vec2(k, 3.)) + uTime * .004 * (1. + hash(vec2(k, 5.))) - uPan * .035 * (.4 + hash(vec2(k, 9.)))), .3 + .6 * hash(vec2(k, 7.)));
          at.y += sin(uTime * .11 + k * 2.) * .025;
          float rad = .035 + .07 * hash(vec2(k, 11.));
          float r = length((vUv - at) * vec2(uAspect, 1.));
          float disc = (1. - smoothstep(rad * .85, rad, r)) * .35 + smoothstep(rad * .72, rad * .94, r) * (1. - smoothstep(rad * .94, rad * 1.04, r));
          c += uGlow * disc * .055;
        }

        // редкие маленькие звёзды
        vec2 g = vUv * vec2(uAspect, 1.) * 62. + vec2(uPan * .6, 0.);
        float h = hash(floor(g));
        float star = step(.976, h) * (1. - smoothstep(0., .13, length(fract(g) - .5)));
        c += vec3(.85, .92, 1.) * star * smoothstep(.42, .95, vUv.y) * (.4 + .35 * sin(uTime * 1.1 + h * 60.));

        // слои тумана внизу
        for (int i = 0; i < 3; i++) {
          float k = float(i);
          float x = vUv.x * uAspect * (1.2 + k * .5) + uPan * (.07 + k * .08) + uTime * (.006 + k * .004) + k * 7.;
          float line = .25 - k * .085 + (fbm(vec2(x, k * 3.)) - .5) * .13;
          float fog = smoothstep(line + .09, line - .05, vUv.y);
          c = mix(c, mix(uBot, uGlow, .14 + k * .08), fog * (.22 + k * .07) * (.55 + .45 * fbm(vec2(x * 2.6, vUv.y * 11.))));
        }
        gl_FragColor = vec4(c, 1.);
        #include <colorspace_fragment>
      }`,
  }))
  mesh.frustumCulled = false
  mesh.renderOrder = -100
  return { mesh, uniforms }
}

export function createLights(scene) {
  const key = new THREE.DirectionalLight('#ffd9ac', 2.5)
  key.castShadow = true
  key.shadow.mapSize.set(4096, 4096)
  const c = key.shadow.camera
  c.left = -17; c.right = 17; c.top = 17; c.bottom = -17; c.near = 1; c.far = 80
  key.shadow.bias = -0.0004
  key.shadow.normalBias = 0.03
  const hemi = new THREE.HemisphereLight('#b9c8f5', '#39325c', 1.1)
  // холодный контровой свет отделяет фигуры от фона
  const back = new THREE.DirectionalLight('#6f9dff', 1.35)
  scene.add(key, key.target, hemi, back, back.target)
  const tmp = new THREE.Color()
  return {
    key, hemi,
    // плавный переход между дневным и ночным светом
    mix(l, k) {
      key.color.lerp(tmp.set(l.key), k)
      key.intensity += (l.ki - key.intensity) * k
      hemi.color.lerp(tmp.set(l.sky), k)
      hemi.groundColor.lerp(tmp.set(l.ground), k)
      hemi.intensity += (l.hi - hemi.intensity) * k
    },
    focus(p, dir) {
      key.target.position.copy(p)
      key.position.copy(p).add(dir)
      back.target.position.copy(p)
      back.position.copy(p).add({ x: 12, y: 6, z: -14 })
    },
  }
}
