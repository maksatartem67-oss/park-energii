// Движение переходов: остров собирается волной света, поток энергии переносит
// на следующий, а на каждом шаге по земле расходится импульс.
import * as THREE from 'three'

const clamp01 = (x) => Math.max(0, Math.min(1, x))
const sine = (k) => 0.5 - Math.cos(Math.PI * k) * 0.5

// ── сборка и разборка островов ──
const OFF = 1e5
// x нового острова и край его волны, x старого и край его волны
const uReveal = { value: new THREE.Vector4(0, OFF, 0, OFF) }

const CUT = `
  float rvEdge = 0.;
  {
    float inX = vRv.x - uReveal.x, outX = vRv.x - uReveal.z;
    float front = 1e5;
    if (abs(inX) < 20.) front = uReveal.y - (length(vec2(inX, vRv.z)) * .55 + max(vRv.y, 0.) * .9);
    else if (abs(outX) < 20.) front = uReveal.w - (length(vec2(outX, vRv.z)) * .55 + max(vRv.y, 0.) * .9);
    if (front < 0.) discard;
    rvEdge = 1. - smoothstep(0., 1.3, front);
  }`

// для своих шейдеров (водопад): та же волна
export const revealParts = { uniform: uReveal, cut: CUT }

const patched = new WeakSet()
function patch(m) {
  if (patched.has(m) || m.isShaderMaterial) return
  patched.add(m)
  const before = m.onBeforeCompile
  const key = Object.prototype.hasOwnProperty.call(m, 'customProgramCacheKey') ? m.customProgramCacheKey() : before.toString()
  m.onBeforeCompile = (s, renderer) => {
    before.call(m, s, renderer)
    s.uniforms.uReveal = uReveal
    s.vertexShader = 'varying vec3 vRv;\n' + s.vertexShader.replace('#include <clipping_planes_vertex>',
      '#include <clipping_planes_vertex>\nvRv = transpose(mat3(viewMatrix)) * (mvPosition.xyz - viewMatrix[3].xyz);')
    s.fragmentShader = 'uniform vec4 uReveal; varying vec3 vRv;\n' + s.fragmentShader
      .replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n${CUT}`)
      .replace('#include <opaque_fragment>', '#include <opaque_fragment>\ngl_FragColor.rgb += vec3(.12, .62, 1.25) * rvEdge * rvEdge;')
  }
  m.customProgramCacheKey = () => `${key}|reveal`
  m.needsUpdate = true
}

// готовит все детали сцены к появлению волной (вместе с тенями)
export function revealable(scene) {
  const depth = new THREE.MeshDepthMaterial()
  patch(depth)
  scene.traverse((o) => {
    if (!o.isMesh && !o.isSprite) return
    patch(o.material)
    if (o.isMesh && o.castShadow) o.customDepthMaterial = depth
  })
}

export function createReveal() {
  let run = null
  const v = uReveal.value
  return {
    start(inX, outX, { delay = 0.7, dur = 1.9 } = {}) {
      run = { t: 0, delay, dur }
      v.set(inX, -1, outX ?? inX + 1000, 24)
    },
    stop() { run = null; v.y = v.w = OFF },
    update(dt) {
      if (!run) return
      run.t += dt
      const k = clamp01((run.t - run.delay) / run.dur)
      v.y = -1 + 25 * sine(k)
      v.w = 24 - 27 * sine(clamp01((run.t - 0.15) / 1.25))
      if (k >= 1) this.stop()
    },
  }
}

// ── поток энергии между островами ──
export function createStream(scene, count = 420) {
  const seed = new Float32Array(count * 3)
  let s = 7
  const rand = () => (s = (s * 16807) % 2147483647) / 2147483647
  for (let i = 0; i < count; i++) seed.set([rand() ** 1.5, rand(), rand()], i * 3)
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(count * 3), 3))
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 3))
  const uniforms = { uFrom: { value: new THREE.Vector3() }, uTo: { value: new THREE.Vector3() }, uHead: { value: 0 }, uTime: { value: 0 }, uPixels: { value: 900 } }
  const points = new THREE.Points(geo, new THREE.ShaderMaterial({
    uniforms, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform vec3 uFrom, uTo; uniform float uHead, uTime, uPixels; attribute vec3 seed; varying float vA, vS;
      void main(){
        float u = uHead - seed.x * .42;
        float on = step(0., u) * step(u, 1.);
        float arc = sin(3.14159 * clamp(u, 0., 1.));
        vec3 p = mix(uFrom, uTo, u);
        p.y += arc * 3.6;
        p.z += arc * 3.;
        // три жгута, закрученные вокруг пути
        float a = floor(seed.z * 3.) * 2.0944 + u * 15. - uTime * 4. + seed.y * .5;
        float rad = (.22 + seed.x * 1.25) * (.4 + .6 * arc) + (seed.y - .5) * .3;
        p += vec3(0., cos(a), sin(a)) * rad;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = on * (.05 + .2 * (1. - seed.x) * (.4 + .6 * seed.y)) * uPixels * 2.2 / -mv.z;
        vA = on * (1. - seed.x * .85) * smoothstep(0., .08, u) * smoothstep(1., .86, u);
        vS = seed.z;
      }`,
    fragmentShader: `varying float vA, vS;
      void main(){
        float d = length(gl_PointCoord - .5) * 2.;
        float a = (1. - smoothstep(.1, 1., d)) * vA;
        vec3 c = mix(vec3(.45, 1.6, 2.8), vec3(2.8, 1.7, .55), step(.74, vS));
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
  }))
  points.frustumCulled = false
  points.visible = false
  points.renderOrder = 5
  scene.add(points)
  return {
    set pixels(v) { uniforms.uPixels.value = v },
    start(from, to) {
      uniforms.uFrom.value.copy(from)
      uniforms.uTo.value.copy(to)
      uniforms.uHead.value = 0
      points.visible = true
    },
    // k — доля перелёта
    update(k, time) {
      uniforms.uTime.value = time
      uniforms.uHead.value = sine(clamp01(k)) * 1.46
    },
    stop() { points.visible = false },
  }
}

// ── импульс по земле ──
export function pulse(parent, radius = 8, color = '#6fd0ff') {
  const rings = [0, 1].map(() => {
    const m = new THREE.Mesh(new THREE.RingGeometry(0.955, 1, 128), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.7), transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }))
    m.rotation.x = -Math.PI / 2
    m.position.y = 0.08
    m.visible = false
    parent.add(m)
    return m
  })
  let t = 9
  return {
    fire() { t = 0 },
    update(dt) {
      if (t > 1.4) return
      t += dt
      rings.forEach((m, i) => {
        const k = clamp01((t - i * 0.16) / 1.1)
        m.visible = k > 0 && k < 1
        m.scale.setScalar(0.4 + (1 - (1 - k) ** 3) * radius)
        m.material.opacity = (1 - k) * (i ? 0.35 : 0.75)
      })
    },
  }
}
