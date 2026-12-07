// Мелкая жизнь на островах: трава на ветру, цветы, камешки, кристаллы и лианы снизу,
// фонари и светящаяся пыльца. Всё массовое — одним вызовом отрисовки.
import * as THREE from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { V, C, GRAD, put, ball, cyl, cone, group, tube, rng } from './kit.js'
import { glow, lamps, bake } from './scenery.js'

// общие для всех «ветряных» материалов: время и высота кадра
export const wind = { value: 0 }
export const pixels = { value: 900 }

function swaying(extra = {}) {
  const m = new THREE.MeshToonMaterial({ gradientMap: GRAD, side: THREE.DoubleSide, ...extra })
  m.onBeforeCompile = (s) => {
    s.uniforms.uWind = wind
    s.vertexShader = 'uniform float uWind;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 at = (instanceMatrix * vec4(0., 0., 0., 1.)).xyz;
      float bend = transformed.y * transformed.y * 3.2;
      transformed.x += (sin(uWind * 1.9 + at.x * .8 + at.z * .6) + .4 * sin(uWind * 3.7 + at.z * 2.)) * bend * .34;
      transformed.z += cos(uWind * 1.4 + at.x * .5) * bend * .16;`)
  }
  m.customProgramCacheKey = () => 'sway'
  return m
}

// пучок из пяти травинок
function tuftGeometry() {
  const pos = [], nor = []
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a)
    const lean = 0.07 + (i % 2) * 0.04, tall = 0.2 + (i % 3) * 0.045
    pos.push(dx * 0.03 - dz * 0.032, 0, dz * 0.03 + dx * 0.032)
    pos.push(dx * 0.03 + dz * 0.032, 0, dz * 0.03 - dx * 0.032)
    pos.push(dx * lean, tall, dz * lean)
    for (let k = 0; k < 3; k++) nor.push(0, 1, 0)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3))
  return g
}

// головка цветка на ножке
function bloomGeometry() {
  const parts = []
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2
    const p = new THREE.CircleGeometry(0.05, 8)
    p.rotateX(-Math.PI / 2 + 0.25)
    p.translate(Math.cos(a) * 0.055, 0.2, Math.sin(a) * 0.055)
    parts.push(p.toNonIndexed())
  }
  const stem = new THREE.CylinderGeometry(0.01, 0.012, 0.2, 4)
  stem.translate(0, 0.1, 0)
  parts.push(stem.toNonIndexed())
  return mergeGeometries(parts)
}

let tuft, bloom, pebble
const dummy = new THREE.Object3D()
const tint = new THREE.Color()

function scatter(parent, geo, material, n, colors, place, rand) {
  const mesh = new THREE.InstancedMesh(geo, material, n)
  mesh.receiveShadow = true
  for (let i = 0; i < n; i++) {
    place(dummy, i)
    dummy.updateMatrix()
    mesh.setMatrixAt(i, dummy.matrix)
    mesh.setColorAt(i, tint.set(colors[Math.floor(rand() * colors.length)]))
  }
  mesh.computeBoundingSphere()
  parent.add(mesh)
  return mesh
}

// луг на острове; skip(x, z) — где ничего не растёт
export function meadow(parent, r, seed = 1, skip = () => false) {
  const rand = rng(seed * 131 + 7)
  tuft ||= tuftGeometry()
  bloom ||= bloomGeometry()
  pebble ||= new THREE.DodecahedronGeometry(0.1, 0)
  const R = r - 0.35
  // гуще у края, в середине — низкая трава, чтобы не прятать предметы
  const spot = (o, outer = 0.75) => {
    let x, z, ring
    for (let tries = 0; tries < 8; tries++) {
      ring = rand() < outer
      const d = ring ? R * (0.76 + rand() * 0.24) : R * Math.sqrt(rand()) * 0.9
      const a = rand() * Math.PI * 2
      x = Math.sin(a) * d
      z = Math.cos(a) * d
      if (!skip(x, z)) break
    }
    o.position.set(x, 0, z)
    o.rotation.set(0, rand() * Math.PI * 2, 0)
    return ring
  }
  scatter(parent, tuft, swaying(), Math.round(r * 120), ['#3f8c68', '#5aa578', '#2f7558', '#6fb184', '#478f70'], (o) => {
    const ring = spot(o)
    o.scale.setScalar((ring ? 0.75 : 0.42) + rand() * (ring ? 0.65 : 0.22))
  }, rand)
  scatter(parent, bloom, swaying(), Math.round(r * 6), ['#e6e9f5', '#e9cf9a', '#b9b3e6'], (o) => {
    const ring = spot(o, 0.9)
    o.scale.setScalar((ring ? 0.7 : 0.5) + rand() * 0.35)
  }, rand)
  scatter(parent, pebble, new THREE.MeshToonMaterial({ gradientMap: GRAD }), Math.round(r * 5), ['#8f93ab', '#777b95', '#a7a3b3'], (o) => {
    spot(o, 0.9)
    const s = 0.4 + rand() * 0.8
    o.scale.set(s, s * 0.6, s)
    o.position.y = 0.01
  }, rand)
}

// кристаллы энергии и лианы под островом
export function underside(parent, r, seed = 1) {
  const rand = rng(seed * 59 + 3)
  const g = group(parent)
  const cols = ['#62d6ff', '#62d6ff', '#ffc268']
  const gem = new THREE.OctahedronGeometry(0.3, 0)
  const halos = []
  for (let i = 0; i < 8; i++) {
    const a = -1.7 + (i / 7) * 3.4 + (rand() - 0.5) * 0.25
    const d = r - 1.05 - rand() * 0.8
    const y = -1.6 - rand() * 1.1
    const color = cols[(i + seed) % cols.length]
    const mat = new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.7) })
    for (const [dx, dy, s, tilt] of [[0, 0, 1, 0], [0.3, 0.14, 0.6, -0.5], [-0.27, 0.1, 0.55, 0.55]]) {
      const m = new THREE.Mesh(gem, mat)
      m.position.set(Math.sin(a) * d + dx, y + dy, Math.cos(a) * d)
      m.scale.set(s * 0.65, s * 1.7, s * 0.65)
      m.rotation.z = tilt
      g.add(m)
    }
    halos.push(glow(g, color, 2.2, Math.sin(a) * d, y, Math.cos(a) * d + 0.3, 0.35))
  }
  const vines = group(parent)
  for (let i = 0; i < 9; i++) {
    const a = -2 + (i / 8) * 4 + (rand() - 0.5) * 0.35
    const x = Math.sin(a) * (r - 0.1), z = Math.cos(a) * (r - 0.1)
    const len = 0.8 + rand() * 1.6
    const pts = [V(x, -0.2, z), V(x * 1.012, -0.2 - len * 0.35, z * 1.012), V(x * 0.995, -0.2 - len * 0.7, z * 0.995), V(x * 1.008, -0.2 - len, z * 1.008)]
    tube(vines, pts, 0.028, '#255f49', { seg: 16, w: 0.016 })
    // листья парами по всей длине
    const curve = new THREE.CatmullRomCurve3(pts)
    const leaves = Math.round(len * 5)
    for (let k = 1; k <= leaves; k++) {
      const p = curve.getPoint(k / leaves)
      const side = k % 2 ? 1 : -1
      const leaf = put(vines, ball(0.09, 8, 6), k % 3 ? C.leaf : C.green, p.x + side * 0.085, p.y, p.z + 0.02, 0.016)
      leaf.scale.set(1.25, 0.55, 0.6)
      leaf.rotation.z = side * -0.5
    }
  }
  bake(vines)
  return (t) => halos.forEach((h, i) => (h.material.opacity = 0.22 + 0.22 * Math.max(0, Math.sin(t * 1.6 + i * 1.3))))
}

// фонарные столбы с тёплым светом; между задними натянута гирлянда
export function lanterns(parent, r) {
  const posts = group(parent)
  const spots = [-2.55, -1.95, 1.95, 2.55].map((a) => V(Math.sin(a) * (r - 0.55), 0, Math.cos(a) * (r - 0.55)))
  const halos = spots.map((p) => {
    put(posts, cyl(0.05, 0.09, 2.3, 10), '#333a58', p.x, 1.15, p.z, 0.03)
    put(posts, cone(0.27, 0.22, 8), '#333a58', p.x, 2.74, p.z, 0.03)
    const bulb = new THREE.Mesh(ball(0.19, 14, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffdf8a').multiplyScalar(2.1) }))
    bulb.position.set(p.x, 2.48, p.z)
    parent.add(bulb)
    return glow(parent, '#ffc861', 2.1, p.x, 2.48, p.z, 0.45)
  })
  bake(posts)
  const top = (p) => V(p.x, 2.35, p.z)
  const blink = [lamps(parent, top(spots[0]), top(spots[1]), { n: 8, sag: 0.45 }), lamps(parent, top(spots[2]), top(spots[3]), { n: 8, sag: 0.45 })]
  return (t) => {
    blink.forEach((f) => f(t))
    halos.forEach((h, i) => (h.material.opacity = 0.4 + 0.08 * Math.sin(t * 2.3 + i)))
  }
}

// светящаяся пыльца, поднимающаяся над парком
export function motes(parent, r, n = 150, seed = 4) {
  const rand = rng(seed * 17 + 1)
  const pos = new Float32Array(n * 3), extra = new Float32Array(n * 2)
  for (let i = 0; i < n; i++) {
    pos.set([(rand() - 0.5) * r * 2.5, rand() * 10, (rand() - 0.5) * r * 2], i * 3)
    extra.set([rand(), rand()], i * 2)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  g.setAttribute('seed', new THREE.BufferAttribute(extra, 2))
  g.boundingSphere = new THREE.Sphere(V(0, 5, 0), r * 2)
  const points = new THREE.Points(g, new THREE.ShaderMaterial({
    uniforms: { uTime: wind, uPixels: pixels }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `uniform float uTime, uPixels; attribute vec2 seed; varying float vA; varying float vS;
      void main(){
        vec3 p = position;
        p.y = mod(p.y + uTime * (.18 + seed.x * .3), 10.);
        p.x += sin(uTime * (.4 + seed.y * .5) + seed.x * 20.) * .7;
        vec4 mv = modelViewMatrix * vec4(p, 1.);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = (.045 + seed.y * .085) * uPixels * 2.2 / -mv.z;
        vA = smoothstep(0., 1.2, p.y) * (1. - smoothstep(7.5, 10., p.y)) * (.45 + .55 * sin(uTime * 2.2 + seed.x * 40.));
        vS = seed.x;
      }`,
    fragmentShader: `varying float vA; varying float vS;
      void main(){
        float d = length(gl_PointCoord - .5) * 2.;
        float a = (1. - smoothstep(.15, 1., d)) * max(vA, 0.);
        vec3 c = mix(vec3(1.9, 1.35, .45), vec3(.7, 1.4, 1.9), step(.72, vS));
        gl_FragColor = vec4(c, a);
        #include <colorspace_fragment>
      }`,
  }))
  parent.add(points)
  return points
}

// всё сразу — одной строкой для любого острова
export function dress(root, r, seed = 1, { skip, lights = true } = {}) {
  meadow(root, r, seed, skip)
  const moving = [underside(root, r, seed)]
  if (lights) moving.push(lanterns(root, r))
  motes(root, r, 130, seed)
  return (t) => moving.forEach((f) => f(t))
}
