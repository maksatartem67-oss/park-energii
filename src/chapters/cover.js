// Обложка: весь парк на летающем острове.
import * as THREE from 'three'
import { V, C, put, box, ball, cyl, group, sign, island, tree, flag, cloud, balloon, battery, person, tweens, sparks, rng, ease, easeOut, back } from '../kit.js'
import { ferris, basket, coaster, carousel, mito } from '../park.js'
import { glow, lamps, bunting, bush, flowers, fence, rocks, cloudSea, islet, airBalloon, waterfall, bake } from '../scenery.js'

export default function cover(ctx) {
  const root = group({ add() {} })
  // всё неподвижное собирается в одну группу и потом склеивается
  const deco = group(root)
  island(deco, 11)
  rocks(deco, 11)

  // дорожки
  for (let i = 0; i < 9; i++) put(deco, cyl(0.75, 0.75, 0.08, 32), '#f4dcae', Math.sin(i * 1.1) * 0.3, 0.0, 9.6 - i * 0.95, 0.03)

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
  bunting(deco, V(-2.5, 2.55, 8.4), poles[0], { n: 10 })
  bunting(deco, V(2.5, 2.55, 8.4), poles[2], { n: 9 })
  const blink = [lamps(deco, poles[0], poles[1], { n: 10 }), lamps(deco, poles[2], poles[3], { n: 10 })]

  const flags = [[-9, -0.5, 2.2, C.red], [9.4, 3.2, 1.8, C.violet], [-2.9, 6.6, 1.4, C.teal], [3.2, 6.8, 1.4, C.yellow], [0.2, -8.8, 2.8, C.red]]
    .map(([x, z, h, c]) => flag(root, x, z, h, c))
  for (const [x, z, s] of [[-9.5, -2.8, 1.2], [-8.8, 3.6, 0.9], [-8, 6, 0.8], [8.4, 6, 0.9], [4.6, 8.9, 0.8], [9.8, -3.8, 1.1], [-2.4, -8.8, 1.2], [6.8, -7.6, 1.1], [-9.2, -4.8, 0.8], [2.6, -9.4, 0.9], [-6.8, -7.4, 1], [8.4, -5.8, 0.8]]) {
    tree(deco, x, z, s, s > 1 ? '#1f8f6a' : C.leaf)
  }
  for (const [x, z, s] of [[-3.3, 9.2, 0.9], [3.3, 9.3, 0.8], [-6.9, 7.6, 0.8], [7.6, 7.2, 0.9], [-9.7, 2.4, 0.8], [9.9, 0.2, 0.9], [-1.6, -6.8, 1.1], [-3.5, 5.2, 0.6], [-3.9, 8.4, 0.7], [-8.4, -1.9, 0.7]]) bush(deco, x, z, s)
  ;[[-1.7, 7.3], [1.8, 7.4], [-2.7, 2.7], [3, 5.7], [-8.2, 1.1], [8.6, 4.6], [5.7, 8], [-1.9, 9.5], [2, 9.6], [-9, -3.9], [-4, -7.6]].forEach(([x, z], i) => flowers(deco, x, z, i + 2, 8))

  const r = rng(4)
  for (let i = 0; i < 46; i++) {
    const a = r() * Math.PI * 2, d = 6.5 + r() * 3.4
    put(deco, ball(0.08, 8, 6), [C.yellow, C.white, C.pink][i % 3], Math.sin(a) * d, 0.04, Math.cos(a) * d, 0.025)
  }
  bake(deco)

  const crowd = [[-2.2, 4.6, C.red], [-1.4, 5, C.yellow], [2, 4.4, C.teal], [-3.9, 3.4, C.violet], [2.9, 2.3, C.pink], [1.3, 6.5, C.blue]]
    .map(([x, z, c], i) => ({ g: person(root, x, z, c, 0.92), phase: i * 1.7 }))

  const balloons = [[-9.3, 5.4, 3, C.sky], [9.2, 6.4, 1, C.pink], [2.6, 7.6, -4, C.yellow], [-1.4, 6.2, -6, C.sky]]
    .map(([x, y, z, c], i) => ({ g: balloon(root, c, x, y, z), home: V(x, y, z), phase: i * 2 }))

  const skies = [[-11, 9.5, -9, 1.3], [13, 10.5, -14, 1], [3, 11.5, -14, 0.8]].map(([x, y, z, s]) => cloud(root, x, y, z, s))
  const sea = cloudSea(root, 13, -4.2, 18)
  const isles = [islet(root, -12, 6.2, -17, 0.8), islet(root, 12.4, 6.8, -16, 0.7)]
  const air = airBalloon(root, 7.2, 7.4, -10, 0.9)

  // светлячки
  const flyR = rng(11)
  const flies = Array.from({ length: 26 }, () => {
    const p = V((flyR() - 0.5) * 20, 0.8 + flyR() * 6, (flyR() - 0.4) * 16)
    return { s: glow(root, flyR() > 0.5 ? '#ffe27a' : '#ffffff', 0.35 + flyR() * 0.3, p.x, p.y, p.z), p, phase: flyR() * 6 }
  })

  const tw = tweens()
  const fx = sparks(root, 260)

  // аттракционы «вырастают» один за другим
  const intro = tweens()
  ;[pav, wheelAt, ride.g, car.g, tower, gate].forEach((o, i) => {
    const size = o.scale.x
    o.scale.setScalar(0.001)
    intro.add(0.8, (k) => o.scale.setScalar(size * Math.max(0.001, back(k))), { delay: 0.15 + i * 0.16 })
  })

  const rockets = [[-6.5, 7.4, -3, '#ffd23f'], [5.5, 7.8, -3, '#ff4f78'], [0, 8.2, -6, '#35c8ff'], [-2.5, 6.4, 4, '#8f6bff'], [7.5, 5.8, 3, '#ff8a3d']]
  // звёздочки салюта разлетаются кругом
  const stars = rockets.map(([, , , color]) => {
    const mat = new THREE.MeshBasicMaterial({ color })
    return Array.from({ length: 24 }, () => {
      const s = new THREE.Mesh(ball(0.17, 8, 6), mat)
      s.visible = false
      root.add(s)
      return s
    })
  })
  const flashes = rockets.map(([x, y, z, c]) => glow(root, c, 1, x, y, z, 0))
  const firework = (i) => {
    const [x, y, z] = rockets[i]
    fx.burst(V(x, y, z), 34, 5, 1.2)
    tw.add(0.9, (k) => {
      flashes[i].scale.setScalar(1 + ease(k) * 7)
      flashes[i].material.opacity = (1 - k) * 0.95
    })
    tw.add(1.2, (k) => stars[i].forEach((s, j) => {
      const a = (j / 24) * Math.PI * 2
      const d = (j % 2 ? 2.7 : 1.7) * easeOut(k)
      s.visible = k < 1
      s.position.set(x + Math.cos(a) * d, y + Math.sin(a) * d - k * k * 0.9, z)
      s.scale.setScalar(Math.max(0.001, (1 - k * k) * 1.25))
    }))
  }

  let open = false, speed = 0.25, angle = 0, dist = 0, lift = 0

  const st = {
    root,
    sun: V(-11, 14, 13),
    center: V(0, 0, 0),
    pal: { top: '#5b74dc', bot: '#ffc4a4', glow: '#fff0c8' },
    update(t, dt) {
      speed += ((open ? 1.9 : 0.35) - speed) * Math.min(1, dt * 2)
      angle += dt * 0.28 * speed
      dist += dt * 3 * speed
      wheel.set(angle, t)
      ride.set(dist)
      car.rot.rotation.y += dt * 0.7 * speed
      pav.position.y = 0.75 + Math.sin(t * 1.3) * 0.08
      flags.forEach((f, i) => (f.cloth.rotation.y = Math.sin(t * 3 + i) * 0.3))
      crowd.forEach((p) => {
        p.g.position.y = open ? Math.abs(Math.sin(t * 7 + p.phase)) * 0.35 : Math.abs(Math.sin(t * 1.6 + p.phase)) * 0.04
      })
      balloons.forEach((b) => b.g.position.set(b.home.x + Math.sin(t * 0.5 + b.phase) * 0.25, b.home.y + Math.sin(t * 0.8 + b.phase) * 0.3 + lift, b.home.z))
      skies.forEach((c, i) => (c.position.x += Math.sin(t * 0.2 + i * 2) * dt * 0.15))
      sea(t)
      water(t)
      blink.forEach((f) => f(t))
      isles.forEach((o, i) => (o.g.position.y = o.y + Math.sin(t * 0.6 + i * 2.5) * 0.35))
      air.g.position.y = air.y + Math.sin(t * 0.45) * 0.4 + lift * 0.35
      charge.material.opacity = 0.3 + Math.sin(t * 2.4) * 0.12
      flies.forEach((f) => {
        f.s.position.set(f.p.x + Math.sin(t * 0.4 + f.phase) * 0.8, f.p.y + Math.sin(t * 0.9 + f.phase * 2) * 0.4, f.p.z)
        f.s.material.opacity = 0.25 + 0.65 * Math.max(0, Math.sin(t * 1.7 + f.phase * 3))
      })
      intro.update(dt)
      tw.update(dt)
      fx.update(dt)
    },
  }

  const launch = () => {
    if (open) return
    open = true
    fx.burst(V(-2.5, 2.4, 8.4), 40, 6, 1.5)
    fx.burst(V(2.5, 2.4, 8.4), 40, 6, 1.5)
    rockets.forEach((_, i) => ctx.later(0.25 + i * 0.32, () => ctx.is('cover') && firework(i)))
    tw.add(2.4, (k) => (lift = ease(k) * 5))
    ctx.later(2.9, () => ctx.is('cover') && ctx.next())
  }

  const view = {
    id: 'cover', st,
    cam: { t: V(0, 1.1, 0), dist: 50, az: 0, el: 0.4, side: 0.185, phoneFit: 2.2 },
    html: '',
    enter() { open = false; lift = 0; tw.clear(); fx.clear(); flashes.forEach((f) => (f.material.opacity = 0)); stars.flat().forEach((s) => (s.visible = false)) },
    act(name) { if (name === 'start') launch() },
    space() { open ? ctx.next() : launch() },
  }

  return { id: 'cover', nav: '', short: '', num: '', title: 'Вход', views: [view] }
}
