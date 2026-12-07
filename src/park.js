// Аттракционы парка: колесо, горки, карусель и павильон-митохондрия.
import * as THREE from 'three'
import { V, C, INK, put, box, ball, cyl, cone, torus, group, limb, tube, toon, battery, rng } from './kit.js'
import { glow } from './scenery.js'

const PAINT = [C.red, C.yellow, C.teal, C.blue, C.pink, C.orange]

// колесо обозрения: кабинки всегда висят вниз
export function ferris(parent, { R = 3.3, n = 8, y = 4.2, rim = C.violet, size = 1 } = {}) {
  const g = group(parent)
  for (const s of [-1, 1]) {
    limb(g, V(s * R * 0.5, 0.1, -0.75), V(0, y, -0.75), 0.16 * size, C.white)
    put(g, box(0.7, 0.3, 0.7), C.blue, s * R * 0.5, 0.15, -0.75)
  }
  limb(g, V(0, y, -0.8), V(0, y, 0.1), 0.2 * size, C.white)
  const rot = group(g, 0, y, 0)
  const lights = []
  for (const z of [-0.32, 0.32]) put(rot, torus(R, 0.09 * size, 96), rim, 0, 0, z)
  put(rot, torus(R * 0.55, 0.05, 72), rim, 0, 0, -0.32, 0.025)
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * Math.PI * 2
    limb(rot, V(0, 0, -0.32), V(Math.cos(a) * R, Math.sin(a) * R, -0.32), 0.04, C.white, 0.022)
    put(rot, ball(0.12, 12, 8), i % 2 ? C.yellow : C.white, Math.cos(a) * R, Math.sin(a) * R, 0.36, 0.025)
    lights.push(glow(rot, i % 2 ? '#ffcf4d' : '#fff2c8', 0.95, Math.cos(a) * R, Math.sin(a) * R, 0.5, 0))
  }
  put(rot, cyl(0.5, 0.5, 0.3), C.orange, 0, 0, 0.32).rotation.x = Math.PI / 2
  put(rot, ball(0.22), C.yellow, 0, 0, 0.5)

  const cabins = Array.from({ length: n }, (_, i) => {
    const pivot = group(g)
    limb(pivot, V(0, 0, -0.36), V(0, 0, 0.36), 0.07, C.white, 0.025)
    return { pivot, base: -Math.PI / 2 + (i / n) * Math.PI * 2, color: PAINT[i % PAINT.length] }
  })
  // angle растёт — колесо крутится по часовой стрелке
  const set = (angle, t = 0) => {
    rot.rotation.z = -angle
    lights.forEach((l, i) => (l.material.opacity = 0.15 + 0.75 * Math.max(0, Math.sin(t * 4 - i * 0.8))))
    cabins.forEach((c, i) => {
      const a = c.base - angle
      c.pivot.position.set(Math.cos(a) * R, y + Math.sin(a) * R, 0)
      c.pivot.rotation.z = Math.sin(t * 1.4 + i) * 0.04
    })
  }
  set(0)
  return { g, cabins, set, R, y }
}

// корзинка кабинки
export function basket(parent, color, s = 1) {
  const g = group(parent)
  g.scale.setScalar(s)
  for (const x of [-0.62, 0.62]) limb(g, V(x, -0.05, 0), V(x, -0.78, 0), 0.045, C.white, 0.022)
  put(g, box(1.5, 0.5, 0.95, 0.16), color, 0, -0.98, 0)
  put(g, box(1.62, 0.12, 1.05, 0.06), C.white, 0, -0.72, 0)
  return g
}

// горки: замкнутая трасса на опорах и вагончики
export function coaster(parent, points, { color = C.red, cars = 3 } = {}) {
  const g = group(parent)
  const curve = new THREE.CatmullRomCurve3(points, true, 'centripetal')
  const frames = curve.computeFrenetFrames(200, true)
  for (const s of [-0.24, 0.24]) {
    const rail = Array.from({ length: 120 }, (_, i) => {
      const u = i / 120
      const t = curve.getTangentAt(u)
      return curve.getPointAt(u).add(V(-t.z, 0, t.x).normalize().multiplyScalar(s))
    })
    tube(g, rail, 0.075, color, { closed: true, seg: 300 })
  }
  for (let i = 0; i < 70; i++) {
    const u = i / 70
    const p = curve.getPointAt(u), t = curve.getTangentAt(u)
    const tie = put(g, box(0.66, 0.07, 0.14, 0.03), C.white, p.x, p.y - 0.06, p.z, 0.02)
    tie.rotation.y = Math.atan2(t.x, t.z)
    if (i % 4 === 0 && p.y > 0.7) limb(g, V(p.x, 0, p.z), V(p.x, p.y - 0.14, p.z), 0.08, C.white, 0.03)
  }
  const train = Array.from({ length: cars }, (_, i) => {
    const car = group(g)
    put(car, box(0.62, 0.4, 0.82, 0.16), [C.yellow, C.teal, C.blue][i % 3], 0, 0.3, 0)
    put(car, ball(0.2), C.skin, 0, 0.7, 0, 0.03)
    put(car, ball(0.21, 18, 12), '#3a2c55', 0, 0.77, -0.06, 0.025)
    return car
  })
  const len = curve.getLength()
  const set = (dist) => {
    train.forEach((car, i) => {
      const u = ((((dist - i * 0.92) / len) % 1) + 1) % 1
      car.position.copy(curve.getPointAt(u))
      car.lookAt(g.localToWorld(curve.getPointAt(u).add(curve.getTangentAt(u))))
    })
  }
  return { g, curve, set, len }
}

// карусель — АТФ-синтаза: крутится и катает аккумуляторы
export function carousel(parent, x, z, s = 1) {
  const g = group(parent, x, 0, z)
  g.scale.setScalar(s)
  put(g, cyl(1.9, 2.0, 0.35, 48), C.violet, 0, 0.18, 0)
  const rot = group(g, 0, 0.35, 0)
  put(rot, cyl(1.75, 1.75, 0.12, 48), C.white, 0, 0.04, 0)
  put(rot, cyl(0.26, 0.26, 2.2), C.yellow, 0, 1.1, 0)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    const px = Math.cos(a) * 1.35, pz = Math.sin(a) * 1.35
    limb(rot, V(px, 0.1, pz), V(px, 2.15, pz), 0.04, C.white, 0.022)
    battery(rot, px, 0.5, pz, 0.45)
  }
  // полосатая крыша
  for (let i = 0; i < 12; i++) {
    const roof = new THREE.ConeGeometry(2.15, 1.05, 5, 1, true, (i / 12) * Math.PI * 2, Math.PI / 6)
    const m = new THREE.Mesh(roof, toon(i % 2 ? C.white : C.red, { side: THREE.DoubleSide }))
    m.position.y = 2.72
    m.castShadow = true
    rot.add(m)
  }
  put(rot, torus(2.14, 0.11, 64), C.orange, 0, 2.2, 0).rotation.x = Math.PI / 2
  put(rot, ball(0.28), C.yellow, 0, 3.35, 0)
  return { g, rot }
}

// митохондрия в разрезе: лежит в плоскости XZ, a — полудлина
export function mito(parent, { a = 3, b = 1.5, bend = 0.45, h = 1, deep = 0.35, outer = C.orange, inner = C.pink, matrix = '#ffe9a8' } = {}) {
  const g = group(parent)
  const at = (t, k) => V(a * k * Math.cos(t), 0, b * k * Math.sin(t) - bend * (Math.cos(t) ** 2 - 0.5))
  const ring = (k, n = 200) => Array.from({ length: n }, (_, i) => at((i / n) * Math.PI * 2, k))

  const shape = new THREE.Shape(ring(1.0).map((p) => new THREE.Vector2(p.x, -p.z)))
  const floor = new THREE.ExtrudeGeometry(shape, { depth: deep, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 3 })
  floor.rotateX(-Math.PI / 2)
  floor.translate(0, -deep - 0.08, 0)
  put(g, floor, matrix)

  const wall = (pts, r, tall, color) => {
    const c = new THREE.CatmullRomCurve3(pts, true)
    const geo = new THREE.TubeGeometry(c, 500, r, 12, true)
    geo.scale(1, tall, 1)
    put(g, geo, color, 0, r * tall * 0.55, 0, 0.04)
    return c
  }
  wall(ring(1.0), 0.18, (h / 0.36) * 1.05, outer)

  const folds = [[0.07, 1], [0.17, 0.75], [0.31, 0.9], [0.43, 0.8], [0.57, 0.8], [0.69, 0.95], [0.82, 0.75], [0.93, 0.9]]
  const n = 720
  const pts = Array.from({ length: n }, (_, i) => {
    const u = i / n
    let d = 0
    for (const [c, s] of folds) {
      const x = Math.abs(u - c) / 0.027
      if (x < 1) d = Math.max(d, s * (1 - x ** 4))
    }
    return at(u * Math.PI * 2, 0.83).lerp(at(u * Math.PI * 2, 0.04), d * 0.62)
  })
  const curve = wall(pts, 0.1, (h / 0.2) * 0.8, inner)

  for (let i = 0; i < 28; i++) {
    const p = curve.getPointAt((i + 0.5) / 28)
    put(g, cyl(0.035, 0.035, 0.18, 8), C.white, p.x, h * 0.8 + 0.07, p.z, 0.02)
    put(g, ball(0.09, 14, 10), C.violet, p.x, h * 0.8 + 0.2, p.z, 0.025)
  }
  put(g, torus(0.28, 0.05, 40), C.violet, -a * 0.12, 0.12, 0.05, 0.025).rotation.x = -Math.PI / 2
  const r = rng(5)
  for (let i = 0; i < 22; i++) {
    const p = at(r() * Math.PI * 2, 0.1 + r() * 0.3)
    put(g, ball(0.06, 10, 8), r() > 0.5 ? C.teal : C.white, p.x, 0.1, p.z, 0.02)
  }
  return g
}
