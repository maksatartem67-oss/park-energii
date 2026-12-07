// Красота вокруг: огни, гирлянды, облака, летающие островки, пруд с водопадом, воздушный шар.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { V, C, put, box, ball, cyl, cone, torus, group, limb, tube, toon, cloud, tree, pine, rng } from './kit.js'
import { revealParts } from './motion.js'

// ── свечение ──
let halo
function haloTex() {
  if (halo) return halo
  const c = document.createElement('canvas')
  c.width = c.height = 128
  const k = c.getContext('2d')
  const g = k.createRadialGradient(64, 64, 0, 64, 64, 64)
  g.addColorStop(0, 'rgba(255,255,255,1)')
  g.addColorStop(0.35, 'rgba(255,255,255,.45)')
  g.addColorStop(1, 'rgba(255,255,255,0)')
  k.fillStyle = g
  k.fillRect(0, 0, 128, 128)
  halo = new THREE.CanvasTexture(c)
  return halo
}
export function glow(parent, color, size, x = 0, y = 0, z = 0, opacity = 0.8) {
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: haloTex(), color, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending }))
  s.material.color.multiplyScalar(1.15)
  s.scale.setScalar(size)
  s.position.set(x, y, z)
  parent.add(s)
  return s
}

const sagPoint = (a, b, k, sag) => a.clone().lerp(b, k).add(V(0, -Math.sin(Math.PI * k) * sag, 0))

// гирлянда лампочек; возвращает функцию мигания
export function lamps(parent, a, b, { n = 12, sag = 0.6, colors = ['#ffd08a', '#ffe2b4'] } = {}) {
  tube(parent, Array.from({ length: 12 }, (_, i) => sagPoint(a, b, i / 11, sag)), 0.02, '#1a2038', { seg: 40, w: 0 })
  const bulbs = Array.from({ length: n }, (_, i) => {
    const p = sagPoint(a, b, (i + 0.5) / n, sag)
    const color = colors[i % colors.length]
    const m = new THREE.Mesh(ball(0.075, 10, 8), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(2.4) }))
    m.position.copy(p).y -= 0.08
    parent.add(m)
    return glow(parent, color, 0.7, p.x, p.y - 0.08, p.z)
  })
  // свет медленно перебегает по гирлянде
  return (t) => bulbs.forEach((g, i) => (g.material.opacity = 0.3 + 0.35 * Math.max(0, Math.sin(t * 1.8 - i * 0.55))))
}

// треугольные флажки на верёвке
export function bunting(parent, a, b, { n = 11, sag = 0.5 } = {}) {
  tube(parent, Array.from({ length: 12 }, (_, i) => sagPoint(a, b, i / 11, sag)), 0.025, '#ffffff', { seg: 40, w: 0.015 })
  const s = new THREE.Shape()
  s.moveTo(-0.19, 0); s.lineTo(0.19, 0); s.lineTo(0, -0.46); s.closePath()
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false })
  const cols = [C.red, C.yellow, C.teal, C.violet, C.pink]
  const dir = b.clone().sub(a)
  for (let i = 0; i < n; i++) {
    const p = sagPoint(a, b, (i + 0.5) / n, sag)
    put(parent, geo, cols[i % cols.length], p.x, p.y, p.z, 0.022).rotation.y = Math.atan2(-dir.z, dir.x)
  }
}

export function bush(parent, x, z, s = 1, color = C.leaf) {
  const g = group(parent, x, 0, z)
  g.scale.setScalar(s)
  for (const [dx, dy, dz, r] of [[0, 0.22, 0, 0.36], [0.34, 0.14, 0.05, 0.26], [-0.32, 0.15, -0.02, 0.27]]) put(g, ball(r, 14, 10), color, dx, dy, dz, 0.035)
  return g
}

export function flowers(parent, x, z, seed = 1, n = 9) {
  const r = rng(seed)
  const cols = [C.cream, '#c9c4ee', '#e9cf9a']
  const main = cols[seed % cols.length]
  for (let i = 0; i < n; i++) {
    const a = r() * Math.PI * 2, d = Math.sqrt(r()) * 0.75
    const px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d
    put(parent, cyl(0.016, 0.016, 0.2, 6), C.leaf, px, 0.1, pz, 0)
    put(parent, ball(0.06, 8, 6), main, px, 0.22, pz, 0.016)
  }
}

export function fence(parent, r, from, to, step = 0.11) {
  const pts = []
  for (let a = from; a <= to; a += step) {
    const x = Math.sin(a) * r, z = Math.cos(a) * r
    put(parent, cyl(0.035, 0.045, 0.58, 8), '#c3cbe0', x, 0.29, z, 0.02)
    put(parent, ball(0.055, 10, 8), '#efbe4a', x, 0.6, z, 0.016)
    pts.push(V(x, 0.42, z))
  }
  if (pts.length > 2) tube(parent, pts, 0.025, '#c3cbe0', { seg: pts.length * 3, w: 0.014 })
}

// камни под островом
export function rocks(parent, r, seed = 3) {
  const rand = rng(seed)
  const geo = new THREE.DodecahedronGeometry(1, 0)
  for (let i = 0; i < 18; i++) {
    const a = (i / 18) * Math.PI * 2 + rand() * 0.2
    const d = r - 1.4 - rand() * 2.2
    const m = put(parent, geo, i % 3 ? '#6e5560' : '#58455a', Math.sin(a) * d, -1.7 - rand() * 1.4, Math.cos(a) * d, 0.06)
    const s = 0.5 + rand() * 0.7
    m.scale.set(s, s * (1 + rand() * 0.8), s)
    m.rotation.set(rand(), rand() * 3, rand())
  }
}

// море облаков под островом
export function cloudSea(parent, r, y, n = 16, seed = 8) {
  const rand = rng(seed)
  const list = []
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + rand() * 0.3
    const d = r + rand() * 5
    const front = Math.max(0, Math.cos(a))
    const c = cloud(parent, Math.sin(a) * d, y - front * 3 - rand() * 1.5, Math.cos(a) * d, 1.5 + rand() * 1.4)
    list.push({ c, x: c.position.x, y: c.position.y, phase: rand() * 6 })
  }
  return (t) => list.forEach((o) => {
    o.c.position.x = o.x + Math.sin(t * 0.13 + o.phase) * 0.9
    o.c.position.y = o.y + Math.sin(t * 0.4 + o.phase) * 0.18
  })
}

export function islet(parent, x, y, z, s = 1) {
  const g = group(parent, x, y, z)
  g.scale.setScalar(s)
  put(g, cyl(2.1, 1.95, 0.4, 32), '#285c4d', 0, -0.2, 0, 0.09)
  put(g, cone(1.95, 2.4, 9), C.soil, 0, -1.55, 0, 0.09).rotation.x = Math.PI
  pine(g, -0.7, -0.2, 1.1)
  tree(g, 0.6, -0.6, 0.8)
  pine(g, 0.9, 0.5, 0.7)
  return { g, y }
}

// огромная молекула в небе: шестичленное кольцо сахара из тонких светящихся связей
export function molecule(parent, x, y, z, s = 1, color = '#8fcdf5') {
  const g = group(parent, x, y, z)
  g.scale.setScalar(s)
  const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(0.85), transparent: true, opacity: 0.55, depthWrite: false })
  const node = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.7) })
  const ring = Array.from({ length: 6 }, (_, i) => V(Math.cos((i / 6) * Math.PI * 2) * 1.6, (i % 2 ? 0.28 : -0.28), Math.sin((i / 6) * Math.PI * 2) * 1.6))
  const bond = (a, b) => {
    const d = b.clone().sub(a)
    const m = new THREE.Mesh(cyl(0.035, 0.035, 1, 8), mat)
    m.position.copy(a).addScaledVector(d, 0.5)
    m.scale.y = d.length()
    m.quaternion.setFromUnitVectors(V(0, 1, 0), d.normalize())
    g.add(m)
  }
  const dot = (p, r) => {
    const m = new THREE.Mesh(ball(0.19, 14, 10), node)
    m.position.copy(p)
    m.scale.setScalar(r)
    g.add(m)
  }
  ring.forEach((p, i) => {
    bond(p, ring[(i + 1) % 6])
    dot(p, 1)
    if (i % 2 === 0 || i === 3) {
      const out = p.clone().multiplyScalar(1.55).add(V(0, i % 4 ? 0.7 : -0.6, 0))
      bond(p, out)
      dot(out, 0.62)
    }
  })
  return { g, y }
}

export function airBalloon(parent, x, y, z, s = 1) {
  const g = group(parent, x, y, z)
  g.scale.setScalar(s)
  const cols = [C.red, C.yellow, C.violet, C.yellow]
  for (let i = 0; i < 12; i++) {
    const geo = new THREE.SphereGeometry(1.5, 8, 24, (i / 12) * Math.PI * 2, Math.PI / 6)
    const m = new THREE.Mesh(geo, toon(cols[i % 4], { side: THREE.DoubleSide }))
    m.scale.y = 1.15
    g.add(m)
  }
  put(g, cone(0.78, 0.85, 20), C.red, 0, -1.72, 0, 0.04).rotation.x = Math.PI
  for (const dx of [-0.32, 0.32]) limb(g, V(dx * 1.4, -1.8, 0), V(dx, -2.55, 0), 0.025, C.white, 0.015)
  put(g, box(0.8, 0.52, 0.7, 0.1), '#b5774a', 0, -2.78, 0)
  put(g, torus(1.5, 0.06, 48), C.white, 0, 0, 0, 0.025).rotation.x = Math.PI / 2
  return { g, y }
}

// пруд с кругами на воде и водопад с края острова
export function waterfall(parent, pond, angle, r) {
  const w = group(parent)
  put(w, cyl(1.5, 1.55, 0.12, 40), '#55c4f2', pond.x, 0.03, pond.z, 0.05)
  const rings = [0, 1, 2].map(() => {
    const m = new THREE.Mesh(torus(1, 0.025, 48), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true }))
    m.rotation.x = Math.PI / 2
    m.position.set(pond.x, 0.11, pond.z)
    w.add(m)
    return m
  })
  const edge = V(Math.sin(angle) * r, 0.05, Math.cos(angle) * r)
  const out = V(Math.sin(angle), 0, Math.cos(angle))
  const side = V(out.z, 0, -out.x)
  const path = new THREE.CatmullRomCurve3([
    V(pond.x, 0.07, pond.z).addScaledVector(out, 1.2),
    edge.clone().addScaledVector(out, -0.3),
    edge.clone().addScaledVector(out, 0.5).add(V(0, -0.5, 0)),
    edge.clone().addScaledVector(out, 0.9).add(V(0, -2.8, 0)),
    edge.clone().addScaledVector(out, 1.1).add(V(0, -6.5, 0)),
  ])
  const n = 60, pos = [], uv = [], idx = []
  for (let i = 0; i <= n; i++) {
    const u = i / n
    const p = path.getPoint(u)
    for (const s of [-1, 1]) {
      const q = p.clone().addScaledVector(side, s * (0.55 + u * 0.25))
      pos.push(q.x, q.y, q.z)
      uv.push((s + 1) / 2, u)
    }
    if (i < n) idx.push(i * 2, i * 2 + 1, i * 2 + 2, i * 2 + 1, i * 2 + 3, i * 2 + 2)
  }
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  geo.setIndex(idx)
  const mat = new THREE.ShaderMaterial({
    side: THREE.DoubleSide, transparent: true, depthWrite: false, uniforms: { uTime: { value: 0 }, uReveal: revealParts.uniform },
    vertexShader: `varying vec2 vUv; varying vec3 vRv; void main(){ vUv = uv; vRv = (modelMatrix * vec4(position, 1.)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }`,
    fragmentShader: `uniform float uTime; uniform vec4 uReveal; varying vec2 vUv; varying vec3 vRv;
      void main(){
        ${revealParts.cut}
        float lane = floor(vUv.x * 11.);
        float s = fract(vUv.y * 3.5 - uTime * 1.3 + fract(lane * .37));
        vec3 c = mix(vec3(.07,.34,.62), vec3(.55,.78,.95), smoothstep(.45, .92, s));
        c += vec3(.12, .62, 1.25) * rvEdge * rvEdge;
        float e = abs(vUv.x - .5) * 2.;
        gl_FragColor = vec4(c, (1. - smoothstep(.55, 1., vUv.y)) * (1. - smoothstep(.7, 1., e)) * .9);
        #include <colorspace_fragment>
      }`,
  })
  w.add(new THREE.Mesh(geo, mat))
  return (t) => {
    mat.uniforms.uTime.value = t
    rings.forEach((m, i) => {
      const k = (t * 0.35 + i / 3) % 1
      m.scale.set(0.2 + k * 1.15, 0.2 + k * 1.15, 1)
      m.material.opacity = 1 - k
    })
  }
}

// неподвижные детали склеиваются по материалам: сотни мешей превращаются в десяток
export function bake(root) {
  root.updateMatrixWorld(true)
  const inv = root.matrixWorld.clone().invert()
  const groups = new Map()
  const used = []
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || o.material.map || o.material.isShaderMaterial || o.material.transparent) return
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name)
    g.applyMatrix4(inv.clone().multiply(o.matrixWorld))
    const key = `${o.material.uuid}|${o.castShadow}|${o.receiveShadow}`
    if (!groups.has(key)) groups.set(key, { material: o.material, cast: o.castShadow, receive: o.receiveShadow, list: [] })
    groups.get(key).list.push(g)
    used.push(o)
  })
  used.forEach((o) => o.removeFromParent())
  for (const { material, cast, receive, list } of groups.values()) {
    const m = new THREE.Mesh(mergeGeometries(list), material)
    m.castShadow = cast
    m.receiveShadow = receive
    root.add(m)
    list.forEach((g) => g.dispose())
  }
  return root
}
