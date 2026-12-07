// Обложка: весь парк на летающем острове.
import * as THREE from 'three'
import { V, C, put, box, ball, cyl, cone, group, sign, island, tree, pine, flag, cloud, balloon, battery, person, tweens, sparks, rng, ease, easeOut } from '../kit.js'
import { ferris, basket, coaster, carousel, mito } from '../park.js'
import { glow, lamps, bush, flowers, fence, rocks, cloudSea, islet, molecule, waterfall, bake } from '../scenery.js'
import { dress } from '../life.js'
import { pulse } from '../motion.js'
import { sfx } from '../sound.js'

// лоток с полосатым навесом
function stall(parent, x, z, turn, color, goods) {
  const g = group(parent, x, 0, z)
  g.rotation.y = turn
  put(g, box(1.5, 0.8, 0.8, 0.12), color, 0, 0.4, 0, 0.035)
  put(g, box(1.62, 0.1, 0.92, 0.04), C.white, 0, 0.84, 0, 0.03)
  for (const s of [-0.68, 0.68]) put(g, cyl(0.04, 0.04, 1, 8), C.white, s, 1.35, -0.3, 0.022)
  for (let i = 0; i < 6; i++) put(g, box(0.28, 0.1, 0.95, 0.04), i % 2 ? C.white : color, -0.7 + i * 0.28, 1.92 - 0.02, 0.04, 0.025).rotation.x = 0.28
  goods.forEach((c, i) => put(g, ball(0.14, 12, 8), c, -0.45 + i * 0.3, 1.02, 0.1, 0.025))
}

function bench(parent, x, z, turn) {
  const g = group(parent, x, 0, z)
  g.rotation.y = turn
  put(g, box(1.2, 0.1, 0.4, 0.04), '#c98a5b', 0, 0.36, 0, 0.025)
  put(g, box(1.2, 0.36, 0.08, 0.04), '#c98a5b', 0, 0.66, -0.2, 0.025)
  for (const s of [-0.5, 0.5]) put(g, box(0.09, 0.36, 0.34, 0.03), '#4a3a66', s, 0.18, 0, 0.022)
}

export default function cover(ctx) {
  const root = group({ add() {} })
  // всё неподвижное собирается в одну группу и потом склеивается
  const deco = group(root)
  island(deco, 11)
  rocks(deco, 11)

  // дорожки
  for (let i = 0; i < 9; i++) put(deco, cyl(0.75, 0.75, 0.08, 32), '#a9a4ac', Math.sin(i * 1.1) * 0.3, 0.0, 9.6 - i * 0.95, 0.03)

  // пруд и водопад с края острова
  const pond = V(-5.2, 0, 6.8)
  const fallAngle = Math.atan2(pond.x, pond.z)
  const water = waterfall(root, pond, fallAngle, 11)

  // ограда: разрывы у входа и у водопада
  const turn = Math.PI * 2
  fence(deco, 10.55, 0.3, turn + fallAngle - 0.13)
  fence(deco, 10.55, turn + fallAngle + 0.12, turn - 0.28)

  // колесо обозрения
  const wheelAt = group(root, -5.4, 0, -3.8)
  const wheel = ferris(wheelAt, { R: 3.4, n: 8, y: 4.3 })
  wheel.cabins.forEach((c) => basket(c.pivot, c.color, 0.62))

  // горки
  const ride = coaster(root, [
    V(0.4, 0.7, -5.4), V(2.2, 3.9, -7), V(4.8, 4.7, -6.6), V(7.2, 2.0, -5), V(8.9, 3.0, -2),
    V(8.3, 1.0, 0.6), V(5.8, 0.7, -1.2), V(4.2, 1.9, -3.6), V(2, 0.7, -3.4),
  ])

  // павильон-митохондрия
  const pav = group(root, -0.2, 0.75, -0.4)
  put(pav, cyl(0.2, 0.3, 0.6), C.white, -1.7, -0.7, 0)
  put(pav, cyl(0.2, 0.3, 0.6), C.white, 1.7, -0.7, 0)
  const m = mito(pav, { a: 3, b: 1.75, bend: 0.5, h: 0.8, deep: 0.45 })
  m.rotation.x = 0.2
  bake(m)

  const car = carousel(root, 5.7, 3.8, 1.02)

  // башня АТФ
  const tower = group(root, -6.7, 0, 2.6)
  battery(tower, 0, 0, 0, 2)
  battery(tower, 1.35, 0, 0.9, 0.9)
  battery(tower, -1.1, 0, 1.2, 0.7)
  bake(tower)
  const charge = glow(tower, '#ffd23f', 6.5, 0, 1.8, -0.4, 0.4)

  // ворота
  const gate = group(root, 0, 0, 8.4)
  for (const s of [-2.5, 2.5]) {
    put(gate, cyl(0.24, 0.3, 2.1), C.white, s, 1.05, 0)
    put(gate, ball(0.36), C.red, s, 2.3, 0)
  }
  sign(gate, 'ПАРК ЭНЕРГИИ', 4.4, 0.85, { face: C.yellow, frame: C.red, y: 1.95, z: 0.1 })
  bake(gate)

  // столбы с флажками и гирляндами
  const poles = [[-7.5, 5.4], [-10, 0.6], [6.9, 7.2], [10, 2.2]].map(([x, z]) => {
    put(deco, cyl(0.07, 0.1, 2.7, 10), C.white, x, 1.35, z, 0.03)
    put(deco, ball(0.16, 12, 8), C.red, x, 2.78, z, 0.03)
    return V(x, 2.68, z)
  })
  const blink = [[V(-2.5, 2.55, 8.4), poles[0]], [V(2.5, 2.55, 8.4), poles[2]], [poles[0], poles[1]], [poles[2], poles[3]]].map(([a, b]) => lamps(deco, a, b, { n: 10 }))

  const flags = [[-9, -0.5, 2.2, C.red], [9.4, 3.2, 1.8, C.violet], [-2.9, 6.6, 1.4, C.teal], [3.2, 6.8, 1.4, C.yellow], [0.2, -8.8, 2.8, C.red]]
    .map(([x, z, h, c]) => flag(root, x, z, h, c))
  for (const [x, z, s] of [[-9.5, -2.8, 1.2], [-8.8, 3.6, 0.9], [-8, 6, 0.8], [8.4, 6, 0.9], [4.6, 8.9, 0.8], [9.8, -3.8, 1.1], [-2.4, -8.8, 1.2], [6.8, -7.6, 1.1], [-9.2, -4.8, 0.8], [2.6, -9.4, 0.9], [-6.8, -7.4, 1], [8.4, -5.8, 0.8]]) {
    tree(deco, x, z, s, s > 1 ? '#1f8f6a' : C.leaf)
  }
  for (const [x, z, s] of [[-3.3, 9.2, 0.9], [3.3, 9.3, 0.8], [-6.9, 7.6, 0.8], [7.6, 7.2, 0.9], [-9.7, 2.4, 0.8], [9.9, 0.2, 0.9], [-1.6, -6.8, 1.1], [-3.5, 5.2, 0.6], [-3.9, 8.4, 0.7], [-8.4, -1.9, 0.7]]) bush(deco, x, z, s)
  ;[[-1.7, 7.3], [1.8, 7.4], [-2.7, 2.7], [3, 5.7], [-8.2, 1.1], [8.6, 4.6], [5.7, 8], [-1.9, 9.5], [2, 9.6], [-9, -3.9], [-4, -7.6]].forEach(([x, z], i) => flowers(deco, x, z, i + 2, 8))

  stall(deco, -3.2, 4.3, 0.35, C.red, [C.yellow, C.cream, C.yellow, C.cream])
  stall(deco, 3.1, 5.9, -0.35, C.teal, [C.pink, C.white, '#9ee7ff', C.yellow])
  stall(deco, 3.5, 1.9, -0.5, C.violet, [C.red, C.orange, C.green, C.red])
  bench(deco, -1.8, 3.1, 1.35)
  bench(deco, 1.9, 3.2, -1.35)
  bench(deco, -3.4, 7.7, 0.9)
  for (const [x, z, s] of [[-10, -1.8, 0.9], [10.1, -1.4, 1], [4.4, -8.6, 1.2], [-4.6, -8.8, 1], [9.4, 4.4, 0.7]]) pine(deco, x, z, s)
  bake(deco)

  // огоньки вдоль дорожки: волна света бежит от ворот к павильону
  const lampGlow = []
  const bead = new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffd08a').multiplyScalar(2.2) })
  for (let i = 0; i < 8; i++) {
    for (const s of [-1.05, 1.05]) {
      const m = new THREE.Mesh(ball(0.075, 8, 6), bead)
      m.position.set(s + Math.sin(i * 1.1) * 0.3, 0.09, 9.3 - i * 0.95)
      root.add(m)
      lampGlow.push({ s: glow(root, '#ffbe66', 0.75, m.position.x, 0.14, m.position.z, 0.3), i })
    }
  }

  const meadowLife = dress(root, 11, 3, {
    lights: false,
    skip: (x, z) => Math.hypot(x - pond.x, z - pond.z) < 1.9 || (Math.abs(x) < 1.2 && z > 0.5) || Math.hypot(x - 5.7, z - 3.8) < 2.2,
  })

  // фонтан в пруду
  const spray = new THREE.MeshBasicMaterial({ color: new THREE.Color('#bff0ff').multiplyScalar(1.35) })
  const drops = Array.from({ length: 48 }, (_, i) => {
    const m = new THREE.Mesh(ball(0.07, 8, 6), spray)
    root.add(m)
    return { m, a: (i % 8) / 8 * Math.PI * 2, u: Math.floor(i / 8) / 6 }
  })
  put(root, cyl(0.16, 0.24, 0.42, 16), C.white, pond.x, 0.22, pond.z, 0.03)

  // дирижабль с баннером
  const blimp = group(root)
  put(blimp, ball(1), '#b9c6de', 0, 0, 0, 0.04).scale.set(2.2, 0.95, 0.95)
  for (const x of [-0.7, 0.2, 1.1]) put(blimp, new THREE.TorusGeometry(0.93 * Math.sqrt(1 - (x / 2.2) ** 2), 0.05, 8, 48), C.blue, x, 0, 0, 0).rotation.y = Math.PI / 2
  for (const [y, z, rz] of [[0.75, 0, 0], [-0.75, 0, 0], [0, 0.75, Math.PI / 2], [0, -0.75, Math.PI / 2]]) put(blimp, box(0.6, 0.55, 0.1, 0.05), C.blue, -2, y, z, 0.03).rotation.x = rz
  put(blimp, box(0.8, 0.34, 0.45, 0.14), '#39435f', 0.2, -1.1, 0, 0.03)
  sign(blimp, '38 АТФ', 2.1, 0.62, { face: C.white, frame: C.blue, y: 0, z: 0.98 })
  const tail = group(blimp, -2.5, 0, 0)

  const crowd = [[-2.2, 4.6, C.red], [-1.4, 5, C.yellow], [2, 4.4, C.teal], [-3.9, 3.4, C.violet], [2.9, 2.9, C.pink], [1.3, 6.5, C.blue], [-0.4, 2.8, C.orange], [0.6, 8.6, C.teal], [-6.4, 4.9, C.yellow], [7.6, 1.8, C.red]]
    .map(([x, z, c], i) => ({ g: person(root, x, z, c, 0.92), x, z, phase: i * 1.7 }))

  const balloons = [[-9.3, 5.4, 3, C.sky], [9.2, 6.4, 1, C.pink], [2.6, 7.6, -4, C.yellow], [-1.4, 6.2, -6, C.sky]]
    .map(([x, y, z, c], i) => ({ g: balloon(root, c, x, y, z), home: V(x, y, z), phase: i * 2 }))

  const skies = [[-11, 9.5, -9, 1.3], [13, 10.5, -14, 1], [3, 11.5, -14, 0.8]].map(([x, y, z, s]) => cloud(root, x, y, z, s))
  const sea = cloudSea(root, 13, -4.2, 18)
  const isles = [islet(root, -12, 6.2, -17, 0.8), islet(root, 12.4, 6.8, -16, 0.7)]
  const giants = [molecule(root, 8.4, 8.6, -11, 0.95), molecule(root, -13.5, 9.4, -12, 0.7, '#f0c27a')]

  // светлячки
  const flyR = rng(11)
  const flies = Array.from({ length: 16 }, () => {
    const p = V((flyR() - 0.5) * 20, 0.8 + flyR() * 6, (flyR() - 0.4) * 16)
    return { s: glow(root, flyR() > 0.5 ? '#ffd08a' : '#9fdcff', 0.28 + flyR() * 0.25, p.x, p.y, p.z), p, phase: flyR() * 6 }
  })

  const tw = tweens()
  const fx = sparks(root, 260)

  // «Открыть парк»: над аттракционами встают столбы света, по земле расходятся волны
  const fade = document.createElement('canvas')
  fade.width = 4
  fade.height = 128
  const k2 = fade.getContext('2d')
  const grad = k2.createLinearGradient(0, 128, 0, 0)
  grad.addColorStop(0, 'rgba(255,255,255,.95)')
  grad.addColorStop(0.25, 'rgba(255,255,255,.4)')
  grad.addColorStop(1, 'rgba(255,255,255,0)')
  k2.fillStyle = grad
  k2.fillRect(0, 0, 4, 128)
  const fadeTex = new THREE.CanvasTexture(fade)
  const beams = [[-5.4, -3.8, '#6fd0ff'], [5.7, 3.8, '#ffc268'], [-6.7, 2.6, '#ffc268'], [4.8, -6.4, '#6fd0ff'], [-0.2, -0.4, '#a9b8ff']].map(([x, z, color]) => {
    const m = new THREE.Mesh(
      new THREE.CylinderGeometry(0.75, 0.32, 1, 32, 1, true),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(1.5), map: fadeTex, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }),
    )
    m.position.set(x, 0, z)
    m.visible = false
    root.add(m)
    return m
  })
  const waves = [pulse(root, 10.6), pulse(root, 10.6, '#ffc268')]
  const shine = (m) => tw.add(2.2, (k) => {
    const h = 1 + easeOut(k) * 15
    m.visible = k < 1
    m.scale.y = h
    m.position.y = h / 2
    m.material.opacity = Math.sin(Math.PI * Math.min(1, k)) * 0.75
  })

  let open = false, speed = 0.25, angle = 0, dist = 0, lift = 0

  const st = {
    root,
    sun: V(-11, 14, 13),
    center: V(0, 0, 0),
    pal: { top: '#081038', bot: '#3d5296', glow: '#bd9cc4' },
    update(t, dt) {
      speed += ((open ? 1.9 : 0.35) - speed) * Math.min(1, dt * 2)
      angle += dt * 0.28 * speed
      dist += dt * 3 * speed
      wheel.set(angle, t)
      ride.set(dist)
      car.rot.rotation.y += dt * 0.7 * speed
      pav.position.y = 0.75 + Math.sin(t * 1.3) * 0.08
      flags.forEach((f, i) => (f.cloth.rotation.y = Math.sin(t * 3 + i) * 0.3))
      // посетители гуляют
      crowd.forEach((p) => {
        const u = t * 0.45 + p.phase
        const x = p.x + Math.sin(u) * 0.55, z = p.z + Math.sin(u * 0.63) * 0.4
        p.g.rotation.y = Math.atan2(Math.cos(u) * 0.55, Math.cos(u * 0.63) * 0.25)
        p.g.position.set(x, Math.abs(Math.sin(t * 5 + p.phase)) * 0.05, z)
      })
      meadowLife(t)
      drops.forEach((d) => {
        const u = (t * 0.7 + d.u) % 1
        d.m.position.set(pond.x + Math.cos(d.a) * u * 1.05, 0.42 + Math.sin(u * Math.PI) * 1.25 - u * 0.35, pond.z + Math.sin(d.a) * u * 1.05)
        d.m.scale.setScalar(1.2 - u * 0.8)
      })
      const fly = t * 0.09 + 0.9
      blimp.position.set(3.5 + Math.sin(fly) * 7, 8.4 + Math.sin(t * 0.5) * 0.3, -9 + Math.cos(fly) * 2)
      blimp.scale.setScalar(0.8)
      blimp.rotation.y = Math.cos(fly) < 0 ? 0.22 : -0.22
      tail.rotation.y = Math.sin(t * 3) * 0.3
      balloons.forEach((b) => b.g.position.set(b.home.x + Math.sin(t * 0.5 + b.phase) * 0.25, b.home.y + Math.sin(t * 0.8 + b.phase) * 0.3 + lift, b.home.z))
      skies.forEach((c, i) => (c.position.x += Math.sin(t * 0.2 + i * 2) * dt * 0.15))
      sea(t)
      water(t)
      blink.forEach((f) => f(t))
      isles.forEach((o, i) => (o.g.position.y = o.y + Math.sin(t * 0.6 + i * 2.5) * 0.35))
      giants.forEach((o, i) => {
        o.g.position.y = o.y + Math.sin(t * 0.45 + i * 2) * 0.4
        o.g.rotation.set(0.5 + Math.sin(t * 0.21 + i) * 0.25, t * (i ? -0.18 : 0.22), 0.2)
      })
      lampGlow.forEach((l) => (l.s.material.opacity = 0.18 + 0.5 * Math.max(0, Math.sin(t * 2.2 + l.i * 0.75))))
      charge.material.opacity = 0.3 + Math.sin(t * 2.4) * 0.12
      flies.forEach((f) => {
        f.s.position.set(f.p.x + Math.sin(t * 0.4 + f.phase) * 0.8, f.p.y + Math.sin(t * 0.9 + f.phase * 2) * 0.4, f.p.z)
        f.s.material.opacity = 0.25 + 0.65 * Math.max(0, Math.sin(t * 1.7 + f.phase * 3))
      })
      waves.forEach((w) => w.update(dt))
      tw.update(dt)
      fx.update(dt)
    },
  }

  const launch = () => {
    if (open) return
    open = true
    sfx.open()
    fx.burst(V(-2.5, 2.4, 8.4), 30, 5, 1.4)
    fx.burst(V(2.5, 2.4, 8.4), 30, 5, 1.4)
    waves[0].fire()
    ctx.later(0.45, () => ctx.is('cover') && waves[1].fire())
    beams.forEach((m, i) => ctx.later(0.15 + i * 0.22, () => ctx.is('cover') && shine(m)))
    tw.add(2.4, (k) => (lift = ease(k) * 5))
    ctx.later(2.9, () => ctx.is('cover') && ctx.next())
  }

  const view = {
    id: 'cover', st,
    cam: { t: V(0, 1.1, 0), dist: 50, az: 0, el: 0.4, side: 0.185, phoneFit: 2.2 },
    html: '',
    enter() { open = false; lift = 0; tw.clear(); fx.clear(); beams.forEach((m) => (m.visible = false)) },
    act(name) { if (name === 'start') launch() },
    space() { open ? ctx.next() : launch() },
  }

  return { id: 'cover', nav: '', short: '', num: '', title: 'Вход', views: [view] }
}
