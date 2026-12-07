// Мультяшные материалы, формы с контуром и общие детали парка.
import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js'

export const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z)
export const INK = '#1a2038'
// приглушённая палитра: цвета различаются, но не «конфетные»
export const C = {
  red: '#df5a4b', coral: '#e47a62', orange: '#e58a47', yellow: '#efbe4a', green: '#4c9a74', leaf: '#2d7a5c',
  teal: '#2a9a96', blue: '#3153bd', sky: '#78bfe6', violet: '#6d5bd0', pink: '#d9607f', cream: '#efe6d4',
  white: '#eef1f8', soil: '#96705a', skin: '#e0ac8a',
}

export const ease = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2)
export const easeOut = (k) => 1 - (1 - k) ** 3
export const back = (k) => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2
export function rng(seed = 1) {
  return () => (seed = (seed * 16807) % 2147483647) / 2147483647
}

// ── материалы ──
// плавная растяжка света вместо резких мультяшных ступеней
export const GRAD = new THREE.DataTexture(new Uint8Array([86, 102, 128, 158, 190, 218, 242, 255]), 8, 1, THREE.RedFormat)
GRAD.minFilter = GRAD.magFilter = THREE.LinearFilter
GRAD.needsUpdate = true

// холодный контровой кант и мягкий блик: объём, как у настоящих макетов
function shine(m) {
  m.onBeforeCompile = (s) => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `{
        vec3 vd = normalize(vViewPosition);
        float rim = pow(1.0 - clamp(dot(vd, normal), 0.0, 1.0), 3.0);
        outgoingLight += diffuseColor.rgb * rim * 0.3 + vec3(0.32, 0.52, 1.0) * rim * 0.2;
        vec3 hv = normalize(vd + normalize(vec3(-0.5, 0.75, 0.45)));
        outgoingLight += vec3(0.9, 0.95, 1.0) * pow(clamp(dot(normal, hv), 0.0, 1.0), 48.0) * 0.2;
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
function lineMat(width) {
  // контур тоньше задуманного в чертежах деталей — только отделяет форму от фона
  const w = width * 0.42
  if (!lines.has(w)) {
    const m = new THREE.MeshBasicMaterial({ color: '#0f1428', side: THREE.BackSide })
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
// лужайка и земля с узором: пятна травы сверху, слои породы по бокам
const grounds = new Map()
function ground(color, kind) {
  const key = color + kind
  if (!grounds.has(key)) {
    const m = new THREE.MeshToonMaterial({ color, gradientMap: GRAD })
    const paint = kind === 'lawn'
      ? `float a = gn(vGround.xz * .5), b = gn(vGround.xz * 1.9), s = gn(vGround.xz * 9.);
         diffuseColor.rgb *= mix(.8, 1.2, a * .65 + b * .35) * (.94 + .12 * s);
         diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.16, 1.05, .86), smoothstep(.62, .85, gn(vGround.xz * .8 + 9.)));`
      : `float w = vGround.y * 5.5 + gn(vec2(atan(vGround.x, vGround.z) * 14., vGround.y * 2.)) * 2.2;
         diffuseColor.rgb *= mix(.78, 1.12, smoothstep(.35, .65, abs(fract(w * .5) - .5) * 2.));
         diffuseColor.rgb *= .9 + .2 * gn(vec2(atan(vGround.x, vGround.z) * 40., vGround.y * 9.));`
    m.onBeforeCompile = (s) => {
      s.vertexShader = 'varying vec3 vGround;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGround = position;')
      s.fragmentShader = `varying vec3 vGround;
        float gh(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float gn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
          return mix(mix(gh(i), gh(i+vec2(1,0)), f.x), mix(gh(i+vec2(0,1)), gh(i+vec2(1,1)), f.x), f.y); }
        ` + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>\n{ ${paint} }`)
    }
    m.customProgramCacheKey = () => 'ground' + kind
    grounds.set(key, m)
  }
  return grounds.get(key)
}

export function island(parent, r, grass = C.green) {
  put(parent, cyl(r, r - 0.15, 0.55, 96), ground(grass, 'lawn'), 0, -0.28, 0, 0.07)
  put(parent, cyl(r - 0.2, r - 2.4, 1.7, 96), ground(C.soil, 'earth'), 0, -1.4, 0, 0.07)
  put(parent, cyl(r - 2.6, r - 5.5, 1.3, 64), ground('#6b5056', 'earth'), 0, -2.9, 0, 0.07)
  // трава свешивается через край неровными языками
  const rand = rng(Math.round(r * 100))
  const n = Math.round(r * 17)
  for (let i = 0; i < n; i++) {
    const a = ((i + rand() * 0.6) / n) * Math.PI * 2
    const long = rand() > 0.82 ? 1.5 : 0.55 + rand() * 0.5
    put(parent, ball(0.2, 10, 8), grass, Math.sin(a) * (r - 0.12), -0.3 - long * 0.12, Math.cos(a) * (r - 0.12), 0).scale.set(0.8 + rand() * 0.4, long * 1.3, 0.8)
  }
}

export function tree(parent, x, z, s = 1, color = C.leaf) {
  const g = group(parent, x, 0, z)
  g.scale.setScalar(s)
  put(g, cyl(0.1, 0.14, 0.55, 10), '#9a6446', 0, 0.27, 0, 0.03)
  put(g, ball(0.48, 18, 14), color, 0, 0.82, 0, 0.04)
  put(g, ball(0.34, 16, 12), color, 0.04, 1.3, 0, 0.04)
  put(g, ball(0.24, 12, 10), color, -0.34, 0.95, 0.1, 0.035)
  put(g, ball(0.22, 12, 10), color, 0.33, 0.72, 0.18, 0.035)
  return g
}

export function pine(parent, x, z, s = 1, color = '#1d6655') {
  const g = group(parent, x, 0, z)
  g.scale.setScalar(s)
  put(g, cyl(0.1, 0.13, 0.4, 10), '#6f4f40', 0, 0.2, 0, 0.03)
  for (const [r, h, y] of [[0.55, 0.75, 0.68], [0.43, 0.66, 1.1], [0.3, 0.56, 1.5]]) put(g, cone(r, h, 12), color, 0, y, 0, 0.038)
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

// туман: мягкие пятна вместо «ватных» облаков
let puff
function puffTex() {
  if (puff) return puff
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const k = c.getContext('2d')
  const r = rng(12)
  for (let i = 0; i < 26; i++) {
    const x = 128 + (r() - 0.5) * 130, y = 128 + (r() - 0.5) * 46, d = 26 + r() * 40
    const g = k.createRadialGradient(x, y, 0, x, y, d)
    g.addColorStop(0, 'rgba(255,255,255,.2)')
    g.addColorStop(1, 'rgba(255,255,255,0)')
    k.fillStyle = g
    k.fillRect(0, 0, 256, 256)
  }
  puff = new THREE.CanvasTexture(c)
  puff.colorSpace = THREE.SRGBColorSpace
  return puff
}
export function cloud(parent, x, y, z, s = 1) {
  const g = group(parent, x, y, z)
  g.scale.setScalar(s)
  const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex(), color: '#9fb4dc', transparent: true, opacity: 0.5, depthWrite: false }))
  m.scale.set(5.2, 4.2, 1)
  g.add(m)
  return g
}

// парящая капля газа с орбитой
export function balloon(parent, color, x, y, z, text = 'O₂') {
  const g = group(parent, x, y, z)
  put(g, ball(0.5), color, 0, 0, 0, 0.03)
  const orbit = put(g, torus(0.76, 0.018, 64), C.white, 0, 0, 0, 0)
  orbit.rotation.set(1.25, 0.35, 0)
  orbit.castShadow = false
  label(g, text, 1.05, '#ffffff')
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
  put(g, ball(0.25, 18, 12), '#2c2a42', 0, 1.34, -0.07, 0.025)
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
  // искры энергии: тёплые и голубые огоньки ярче белого — поэтому светятся
  const cols = ['#ffc65a', '#ffe3a6', '#6fd6ff', '#bfeaff'].map((c) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(2.4) }))
  const pool = Array.from({ length: count }, (_, i) => {
    const m = new THREE.Mesh(ball(i % 3 ? 0.055 : 0.085, 8, 6), cols[i % cols.length])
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
        // разлетаются, тормозят и оседают
        s.v.multiplyScalar(Math.exp(-dt * 2.2))
        s.v.y -= 3.2 * dt
        s.m.position.addScaledVector(s.v, dt)
        s.m.scale.setScalar(Math.min(1, s.life * 2))
        if (s.life <= 0) s.m.visible = false
      }
    },
  }
}
