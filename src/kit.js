// Мультяшные материалы, формы с контуром и общие детали парка.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const INK = '#2b2148'
export const C = {
  red: '#ff5a43', coral: '#ff7d5c', orange: '#ff8a3d', yellow: '#ffd23f', green: '#63cf7a', leaf: '#2fa95f',
  teal: '#2fb7a8', blue: '#2f4bd8', sky: '#7fd8ff', violet: '#7b5cff', pink: '#ff5f7e', cream: '#fff3dc',
  white: '#ffffff', soil: '#c98a5b', skin: '#f2b488',
}

export const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2)
export const easeOut = (k) => 1 - (1 - k) ** 3
export const back = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2
export function rng(seed = 1) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}

// ── материалы ──
const GRAD = new THREE.DataTexture(new Uint8Array([126, 132, 168, 196, 226, 240, 255, 255]), 8, 1, THREE.RedFormat)
GRAD.minFilter = GRAD.magFilter = THREE.LinearFilter
GRAD.needsUpdate = true

// тёплый кант по краям и маленький блик делают формы «игрушечными»
function shine(m) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{
        vec3 vd = normalize(vViewPosition);
        float rim = pow(1.0 - clamp(dot(vd, normal), 0.0, 1.0), 3.0);
        outgoingLight += diffuseColor.rgb * rim * 0.4 + vec3(1.0, 0.72, 0.55) * rim * 0.14;
        vec3 hv = normalize(vd + normalize(vec3(-0.5, 0.75, 0.45)));
        outgoingLight += vec3(0.2) * smoothstep(0.978, 0.992, dot(normal, hv));
      }
      #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'shine'
  return m
}

const mats = new Map()
export function toon(color, extra) {
  if (extra) return shine(new THREE.MeshToonMaterial({ color, gradientMap: GRAD, ...extra }))
  if (!mats.has(color)) mats.set(color, shine(new THREE.MeshToonMaterial({ color, gradientMap: GRAD })))
  return mats.get(color)
}

const lines = new Map()
function lineMat(w) {
  if (!lines.has(w)) {
    const m = new THREE.MeshBasicMaterial({ color: INK, side: THREE.BackSide })
    m.onBeforeCompile = (s) => {
      s.vertexShader = s.vertexShader.replace('#include <begin_vertex>',
        `#include <begin_vertex>\ntransformed += normalize(normal) * ${w.toFixed(4)};`)
    }
    m.customProgramCacheKey = () => 'line' + w
    lines.set(w, m)
  }
  return lines.get(w)
}

const hulls = new WeakMap()
function hull(geo) {
  if (!hulls.has(geo)) {
    const g = geo.clone()
    g.deleteAttribute('normal')
    g.deleteAttribute('uv')
    const s = mergeVertices(g, 1e-3)
    s.computeVertexNormals()
    hulls.set(geo, s)
  }
  return hulls.get(geo)
}

// форма с тёмным контуром (w = 0 — без контура)
export function put(parent, geo, color, x = 0, y = 0, z = 0, w = 0.045) {
  const m = new THREE.Mesh(geo, typeof color === 'string' ? toon(color) : color)
  m.castShadow = m.receiveShadow = true
  if (w) m.add(new THREE.Mesh(hull(geo), lineMat(w)))
  m.position.set(x, y, z)
  parent.add(m)
  return m
}

// ── формы (одинаковые переиспользуются) ──
const shapes = new Map()
const shared = (key, make) => shapes.get(key) || shapes.set(key, make()).get(key)
export const box = (w, h, d, r = 0.08) => shared(`b${w},${h},${d},${r}`, () => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2.01, h / 2.01, d / 2.01)))
export const ball = (r, a = 24, b = 18) => shared(`s${r},${a},${b}`, () => new THREE.SphereGeometry(r, a, b))
export const cyl = (rt, rb, h, s = 28) => shared(`c${rt},${rb},${h},${s}`, () => new THREE.CylinderGeometry(rt, rb, h, s))
export const cone = (r, h, s = 24) => shared(`n${r},${h},${s}`, () => new THREE.ConeGeometry(r, h, s))
export const torus = (R, r, a = 56, arc = Math.PI * 2) => shared(`t${R},${r},${a},${arc}`, () => new THREE.TorusGeometry(R, r, 12, a, arc))
export const capsule = (r, len) => shared(`k${r},${len.toFixed(3)}`, () => new THREE.CapsuleGeometry(r, len, 5, 12))

export function group(parent, x = 0, y = 0, z = 0) {
  const g = new THREE.Group()
  g.position.set(x, y, z)
  parent.add(g)
  return g
}

// капсула между двумя точками
export function limb(parent, a, b, r, color, w = 0.035) {
  const d = b.clone().sub(a)
  const m = put(parent, capsule(r, d.length()), color, 0, 0, 0, w)
  m.position.copy(a).addScaledVector(d, 0.5)
  m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize())
  return m
}

export function tube(parent, points, r, color, { closed = false, seg = 120, w = 0.035 } = {}) {
  const curve = new THREE.CatmullRomCurve3(points, closed)
  put(parent, new THREE.TubeGeometry(curve, seg, r, 10, closed), color, 0, 0, 0, w)
  return curve
}

// ── надписи ──
export function textTex(text, { w = 512, h = 128, size = 72, color = INK, bg = null, weight = 900 } = {}) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  const k = c.getContext('2d')
  if (bg) { k.fillStyle = bg; k.fillRect(0, 0, w, h) }
  k.fillStyle = color
  k.font = `${weight} ${size}px 'Nunito Variable'`
  k.textAlign = 'center'
  k.textBaseline = 'middle'
  k.fillText(text, w / 2, h / 2 + size * 0.06, w * 0.94)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

// доска с надписью на передней грани
export function sign(parent, text, w, h, { face = C.white, color = INK, frame = C.orange, x = 0, y = 0, z = 0 } = {}) {
  const g = group(parent, x, y, z)
  put(g, box(w + 0.22, h + 0.22, 0.22, 0.14), frame)
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ map: textTex(text, { w: 1024, h: Math.round((1024 * h) / w), size: Math.round((1024 * h) / w * 0.58), color, bg: face }) }),
  )
  m.position.z = 0.125
  g.add(m)
  return g
}

// надпись, всегда повёрнутая к зрителю
export function label(parent, text, size, color = INK) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: textTex(text, { w: 256, h: 256, size: text.length > 2 ? 84 : 116, color }), depthTest: false }))
  s.scale.setScalar(size)
  parent.add(s)
  return s
}

export function bubble(parent, text, x, y, z, r = 0.4, color = C.sky) {
  const g = group(parent, x, y, z)
  put(g, ball(r), color, 0, 0, 0, 0.035)
  label(g, text, r * 2.2)
  return g
}

// ── детали парка ──
export function island(parent, r, grass = C.green) {
  put(parent, cyl(r, r - 0.15, 0.55, 96), grass, 0, -0.28, 0, 0.07)
  put(parent, cyl(r - 0.2, r - 2.4, 1.7, 96), C.soil, 0, -1.4, 0, 0.07)
  put(parent, cyl(r - 2.6, r - 5.5, 1.3, 64), '#a86d47', 0, -2.9, 0, 0.07)
}

export function tree(parent, x, z, s = 1, color = C.leaf) {
  const g = group(parent, x, 0, z)
  g.scale.setScalar(s)
  put(g, cyl(0.1, 0.14, 0.55, 10), '#9a6446', 0, 0.27, 0, 0.03)
  put(g, ball(0.48, 18, 14), color, 0, 0.82, 0, 0.04)
  put(g, ball(0.34, 16, 12), color, 0.04, 1.3, 0, 0.04)
  return g
}

export function flag(parent, x, z, h = 2, color = C.red) {
  const g = group(parent, x, 0, z)
  put(g, cyl(0.05, 0.05, h, 8), C.white, 0, h / 2, 0, 0.025)
  put(g, ball(0.1, 12, 8), C.yellow, 0, h + 0.06, 0, 0.025)
  const s = new THREE.Shape()
  s.moveTo(0, 0); s.lineTo(0.75, -0.22); s.lineTo(0, -0.46); s.closePath()
  const cloth = put(g, new THREE.ExtrudeGeometry(s, { depth: 0.04, bevelEnabled: false }), color, 0.04, h - 0.04, -0.02, 0.025)
  return { g, cloth }
}

export function cloud(parent, x, y, z, s = 1) {
  const g = group(parent, x, y, z)
  g.scale.setScalar(s)
  const white = toon(C.white, { emissive: '#666a80' })
  for (const [dx, dy, r] of [[0, 0, 0.75], [0.75, -0.15, 0.52], [-0.75, -0.18, 0.5], [0.3, 0.38, 0.5]]) {
    put(g, ball(r, 20, 14), white, dx, dy, 0, 0).castShadow = false
  }
  return g
}

export function balloon(parent, color, x, y, z, text = 'O₂') {
  const g = group(parent, x, y, z)
  const b = put(g, ball(0.52), color)
  b.scale.y = 1.15
  put(g, cone(0.12, 0.16, 10), color, 0, -0.66, 0, 0.025)
  tube(g, [V(0, -0.7, 0), V(0.1, -1.1, 0), V(-0.06, -1.5, 0), V(0, -1.9, 0)], 0.015, C.white, { seg: 24, w: 0.015 })
  label(g, text, 1.05)
  return g
}

export function battery(parent, x = 0, y = 0, z = 0, s = 1) {
  const g = group(parent, x, y, z)
  g.scale.setScalar(s)
  put(g, cyl(0.42, 0.42, 1.2), C.yellow, 0, 0.6, 0)
  put(g, cyl(0.44, 0.44, 0.22), C.blue, 0, 0.12, 0)
  put(g, cyl(0.44, 0.44, 0.22), C.blue, 0, 1.14, 0)
  put(g, cyl(0.16, 0.16, 0.2), '#e9edf5', 0, 1.34, 0)
  const bolt = shared('bolt', () => {
    const s = new THREE.Shape()
    s.moveTo(0.05, 0.28); s.lineTo(-0.17, -0.03); s.lineTo(-0.01, -0.03); s.lineTo(-0.07, -0.3); s.lineTo(0.18, 0.04); s.lineTo(0.02, 0.04); s.closePath()
    return new THREE.ExtrudeGeometry(s, { depth: 0.06, bevelEnabled: false })
  })
  put(g, bolt, C.red, 0, 0.63, 0.41, 0.02)
  return g
}

// посетитель парка
export function person(parent, x, z, shirt, s = 1) {
  const g = group(parent, x, 0, z)
  g.scale.setScalar(s)
  for (const dx of [-0.12, 0.12]) limb(g, V(dx, 0.08, 0), V(dx * 0.8, 0.42, 0), 0.085, C.blue, 0.03)
  limb(g, V(0, 0.55, 0), V(0, 0.82, 0), 0.22, shirt, 0.03)
  for (const dx of [-1, 1]) limb(g, V(dx * 0.22, 0.82, 0), V(dx * 0.4, 0.55, 0), 0.07, C.skin, 0.025)
  put(g, ball(0.24), C.skin, 0, 1.24, 0, 0.03)
  put(g, ball(0.25, 18, 12), '#3a2c55', 0, 1.34, -0.07, 0.025)
  for (const dx of [-0.08, 0.08]) put(g, ball(0.035, 8, 6), INK, dx, 1.24, 0.23, 0)
  return g
}

// ── анимации и искры ──
export function tweens() {
  let list = []
  return {
    add(dur, fn, { delay = 0, done } = {}) { list.push({ t: -delay, dur, fn, done }) },
    clear() { list = [] },
    update(dt) {
      for (const a of [...list]) {
        if (!list.includes(a)) continue
        a.t += dt
        if (a.t < 0) continue
        const k = Math.min(1, a.t / a.dur)
        a.fn(k)
        if (k >= 1) { list = list.filter((x) => x !== a); a.done?.() }
      }
    },
  }
}

export function sparks(parent, count = 90) {
  const cols = [C.yellow, C.red, C.violet, C.teal, C.white]
  const pool = Array.from({ length: count }, (_, i) => {
    const m = new THREE.Mesh(box(0.14, 0.14, 0.05, 0.02), toon(cols[i % cols.length]))
    m.visible = false
    parent.add(m)
    return { m, v: V(), life: 0 }
  })
  const r = rng(7)
  let next = 0
  return {
    burst(p, n = 24, speed = 5, life = 1.2) {
      for (let i = 0; i < n; i++) {
        const s = pool[next++ % pool.length]
        s.m.position.copy(p)
        s.v.set(r() - 0.5, r() * 0.9, r() - 0.5).normalize().multiplyScalar(speed * (0.5 + r()))
        s.life = life * (0.7 + r() * 0.6)
        s.m.visible = true
      }
    },
    clear() { for (const s of pool) { s.life = 0; s.m.visible = false } },
    update(dt) {
      for (const s of pool) {
        if (s.life <= 0) continue
        s.life -= dt
        s.v.y -= 9 * dt
        s.m.position.addScaledVector(s.v, dt)
        s.m.rotation.x += dt * 9
        s.m.rotation.y += dt * 7
        s.m.scale.setScalar(Math.min(1, s.life * 2))
        if (s.life <= 0) s.m.visible = false
      }
    },
  }
}
