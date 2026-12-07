// Общие «молекулярные» детали: атомы, фосфаты, ящики-переносчики, батарейки, связи.
import * as THREE from 'three'
import { V, C, INK, put, box, ball, cyl, group, tube, label, textTex } from './kit.js'
import { glow } from './scenery.js'

export const CARBON = '#4a3a66'

export function atom(parent, text, color, r = 0.32, ink = '#ffffff') {
  const g = group(parent)
  put(g, ball(r, 20, 14), color, 0, 0, 0, 0.035)
  if (text) label(g, text, r * 3, ink)
  return g
}
export const carbon = (parent, r = 0.32) => atom(parent, 'C', CARBON, r)
export const phos = (parent, r = 0.34) => atom(parent, 'Ф', C.yellow, r, INK)

// цепочка из n атомов углерода зигзагом
export function chain(parent, n, r = 0.32) {
  const g = group(parent)
  const atoms = Array.from({ length: n }, (_, i) => {
    const a = carbon(g, r)
    a.position.set((i - (n - 1) / 2) * r * 1.75, (i % 2) * r * 0.7, i * 0.004)
    return a
  })
  return { g, atoms }
}

// ящик с надписью (НАД·Н и другие переносчики)
export function crate(parent, text, color = C.blue, w = 1.32, h = 0.82) {
  const g = group(parent)
  put(g, box(w, h, 0.8, 0.14), color)
  const face = new THREE.Mesh(
    new THREE.PlaneGeometry(w * 0.94, h * 0.8),
    new THREE.MeshBasicMaterial({ map: textTex(text, { w: 512, h: Math.round((512 * h * 0.8) / (w * 0.94)), size: Math.round(((512 * h * 0.8) / (w * 0.94)) * 0.62), color: '#ffffff' }), transparent: true }),
  )
  face.position.z = 0.41
  g.add(face)
  return g
}

// пустой аккумулятор — АДФ
export function flat(parent, s = 1) {
  const g = group(parent)
  g.scale.setScalar(s)
  put(g, cyl(0.42, 0.42, 1.2), '#c9c6d8', 0, 0.6, 0)
  put(g, cyl(0.44, 0.44, 0.22), '#8d88a8', 0, 0.12, 0)
  put(g, cyl(0.44, 0.44, 0.22), '#8d88a8', 0, 1.14, 0)
  put(g, cyl(0.16, 0.16, 0.2), '#e9edf5', 0, 1.34, 0)
  return g
}

// макроэргическая связь «~»: упругая волнистая перемычка со свечением
export function spring(parent, a, b, color = C.red) {
  const g = group(parent, (a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
  const d = b.clone().sub(a)
  const len = d.length()
  const pts = Array.from({ length: 21 }, (_, i) => V((i / 20 - 0.5) * len, Math.sin((i / 20) * Math.PI * 3) * 0.28, 0))
  tube(g, pts, 0.11, color, { seg: 60 })
  g.rotation.z = Math.atan2(d.y, d.x)
  const halo = glow(g, '#ffb13d', len * 1.4, 0, 0, -0.1, 0.7)
  return { g, halo }
}

// площадка под деталь
export function pad(parent, x, z, r = 0.9, color = C.white, h = 0.16) {
  return put(parent, cyl(r, r + 0.08, h, 36), color, x, h / 2, z)
}

// светящиеся точки, бегущие по линии
export function runners(parent, points, { n = 6, color = '#ffe27a', size = 0.8, closed = false } = {}) {
  const curve = new THREE.CatmullRomCurve3(points, closed)
  const list = Array.from({ length: n }, () => glow(parent, color, size, 0, 0, 0, 0))
  return (t, on = 1, speed = 0.4) => list.forEach((s, i) => {
    const u = (t * speed + i / n) % 1
    s.position.copy(curve.getPointAt(u))
    s.material.opacity = on * Math.min(1, Math.sin(Math.PI * u) * 2.2)
  })
}

// капля воды
export function drop(parent, text = 'H₂O', r = 0.55) {
  const g = group(parent)
  put(g, ball(r), '#55c4f2', 0, 0, 0, 0.04)
  put(g, new THREE.ConeGeometry(r * 0.82, r * 0.95, 24, 1, true), '#55c4f2', 0, r * 0.95, 0, 0.035)
  label(g, text, r * 2.3, INK)
  return g
}
