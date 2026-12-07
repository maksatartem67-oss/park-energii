// §42 · Колесо Кребса внутри митохондрии: одна кабинка за нажатие, всё снятое остаётся на виду.
import * as THREE from 'three'
import { V, C, INK, put, box, ball, cyl, cone, torus, group, limb, tube, sign, island, tree, flag, person, battery, bubble, label, tweens, sparks, rng, ease, back } from '../kit.js'
import { ferris, basket } from '../park.js'
import { glow, bush, flowers, fence, rocks, cloudSea, bake } from '../scenery.js'
import { dress } from '../life.js'
import { pulse } from '../motion.js'
import { sfx } from '../sound.js'

// сумма по кругу: 2 CO₂, 1 АТФ, 4 пары водорода (стр. 177–178, рис. 101)
const STEPS = [
  { c: 4, name: 'щавелевоуксусная кислота', text: 'Ждёт пассажира', h: 0, atp: 0, co2: 0, angle: 0 },
  { c: 6, name: 'лимонная кислота', text: 'Садится ацетил-КоА: 2 + 4 = 6', h: 0, atp: 0, co2: 0, angle: 0 },
  { c: 5, name: 'пять атомов углерода', text: 'Уходит CO₂, водород берёт НАД<sup>+</sup>', h: 1, atp: 0, co2: 1, angle: 60 },
  { c: 4, name: 'четыре атома углерода', text: 'Ещё CO₂ и ещё НАД·Н', h: 2, atp: 0, co2: 2, angle: 120 },
  { c: 4, name: 'четыре атома углерода', text: 'Заряжается 1 АТФ', h: 2, atp: 1, co2: 2, angle: 180 },
  { c: 4, name: 'четыре атома углерода', text: 'Водород берёт ФАД', h: 3, atp: 1, co2: 2, angle: 240 },
  { c: 4, name: 'щавелевоуксусная кислота', text: 'Последний НАД·Н. Круг замкнулся', h: 4, atp: 1, co2: 2, angle: 360 },
]
// что снимают на каждой остановке: поворот кабинки, строки, цвет
const STOPS = [
  { deg: 60, lines: ['CO₂', 'НАД·Н'], color: C.sky },
  { deg: 120, lines: ['CO₂', 'НАД·Н'], color: C.sky },
  { deg: 180, lines: ['АТФ'], color: C.yellow },
  { deg: 240, lines: ['ФАД·Н₂'], color: '#c9b6ff' },
  { deg: 300, lines: ['НАД·Н'], color: '#a9c4ff' },
]
const SLOTS = [[-0.46, 0], [0, 0], [0.46, 0], [-0.23, 0.4], [0.23, 0.4], [0, 0.8]]
const CARBON = '#4a3a66'

function badgeTex(lines, bg, ink) {
  const c = document.createElement('canvas')
  c.width = c.height = 256
  const k = c.getContext('2d')
  k.beginPath()
  k.arc(128, 128, 116, 0, Math.PI * 2)
  k.fillStyle = bg
  k.fill()
  k.lineWidth = 14
  k.strokeStyle = INK
  k.stroke()
  k.fillStyle = ink
  k.textAlign = 'center'
  k.textBaseline = 'middle'
  const size = lines.length > 1 ? 54 : 62
  k.font = `900 ${size}px 'Nunito Variable'`
  lines.forEach((t, i) => k.fillText(t, 128, 132 + (i - (lines.length - 1) / 2) * size * 1.08, 200))
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

// стена за колесом: митохондрия в разрезе, колесо стоит прямо в матриксе
function chamber(parent, a = 9.2, b = 5.8) {
  const g = group(parent, 0, 4.6, -2.8)
  const at = (u, k) => V(a * k * Math.cos(u * Math.PI * 2), b * k * Math.sin(u * Math.PI * 2), 0)
  const ring = (k, n = 160) => Array.from({ length: n }, (_, i) => at(i / n, k))

  const shape = new THREE.Shape(ring(1).map((p) => new THREE.Vector2(p.x, p.y)))
  put(g, new THREE.ExtrudeGeometry(shape, { depth: 0.4, bevelEnabled: false }), '#5a4466', 0, 0, -0.55, 0)
  tube(g, ring(1.01).map((p) => p.setZ(0.1)), 0.42, C.orange, { closed: true, seg: 320, w: 0.06 })

  const folds = [[0.02, 1], [0.11, 0.8], [0.2, 0.45], [0.3, 0.45], [0.39, 0.8], [0.48, 1], [0.57, 0.85], [0.68, 0.6], [0.82, 0.6], [0.93, 0.85]]
  const n = 720
  const pts = Array.from({ length: n }, (_, i) => {
    const u = i / n
    let d = 0
    for (const [c, s] of folds) {
      const x = Math.abs(u - c) / 0.026
      if (x < 1) d = Math.max(d, s * (1 - x ** 4))
    }
    return at(u, 0.87).lerp(at(u, 0.04), d * 0.28).setZ(0.05)
  })
  const curve = tube(g, pts, 0.22, C.pink, { closed: true, seg: 640, w: 0.045 })

  // АТФ-синтазы «грибочками» на складках
  for (let i = 0; i < 46; i++) {
    const p = curve.getPointAt((i + 0.5) / 46)
    const dir = V(-p.x, -p.y, 0).normalize()
    const head = p.clone().addScaledVector(dir, 0.5).setZ(0.15)
    limb(g, p, head, 0.05, C.white, 0.022)
    put(g, ball(0.15, 14, 10), C.violet, head.x, head.y, head.z, 0.03)
  }
  // кольцевая ДНК и рибосомы
  put(g, torus(0.5, 0.08, 48), C.violet, -5.6, -1.2, 0, 0.03)
  put(g, torus(0.42, 0.07, 48), C.teal, 5.7, 2, 0, 0.03)
  const r = rng(9)
  for (let i = 0; i < 40; i++) {
    const p = at(r(), 0.15 + r() * 0.5)
    put(g, ball(0.07 + r() * 0.05, 10, 8), [C.teal, C.coral, C.white][i % 3], p.x, p.y, -0.08, 0.02)
  }
  return bake(g)
}

export default function krebs(ctx) {
  const { ui } = ctx
  const root = group({ add() {} })
  const deco = group(root)
  island(deco, 9.4)
  rocks(deco, 9.4, 12)
  chamber(root)

  // помост под колесом
  put(deco, cyl(2.6, 2.8, 0.16, 48), '#f4dcae', 0, 0.06, 0.3)
  fence(deco, 9, -1.5, -0.62, 0.13)
  fence(deco, 9, 0.86, 1.5, 0.13)
  for (const [x, z, s] of [[-8.6, 0.2, 1.1], [8.5, -0.4, 1.2], [-7.4, 4.2, 0.8], [7.7, 2.9, 0.8]]) tree(deco, x, z, s, s > 1 ? '#1f8f6a' : C.leaf)
  for (const [x, z, s] of [[-4.6, -1.4, 0.9], [4.4, -1.5, 0.9], [-7.8, 2.2, 0.8], [7.2, 4.4, 0.8], [-2.9, -1.8, 0.7], [2.8, -1.8, 0.7]]) bush(deco, x, z, s)
  ;[[-5.2, 5.2], [-0.6, 5.8], [1.8, 5.4], [4.8, 5.4], [-6.6, 2.9], [6.4, 4], [0.9, 7.2], [-2.8, 7]].forEach(([x, z], i) => flowers(deco, x, z, i + 3, 8))
  bake(deco)

  const sea = cloudSea(root, 12, -4.4, 15, 21)
  const alive = dress(root, 9.4, 12, { skip: (x, z) => Math.hypot(x, z - 0.3) < 2.9 })

  const wheel = ferris(root, { R: 4.2, n: 6, y: 5.5 })
  // кабинки вынесены вперёд, чтобы обод не закрывал пассажира
  wheel.cabins.forEach((c) => {
    limb(c.pivot, V(0, 0, 0.3), V(0, 0, 1), 0.07, C.white, 0.025)
    basket(c.pivot, c.color).position.z = 0.95
  })

  // таблички-остановки внутри колеса
  const badges = STOPS.map((s) => {
    const off = badgeTex(s.lines, '#f4f1fb', '#8a80a8')
    const on = badgeTex(s.lines, s.color, INK)
    const m = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 1.5), new THREE.MeshBasicMaterial({ map: off, transparent: true }))
    const a = -Math.PI / 2 - (s.deg * Math.PI) / 180
    m.position.set(Math.cos(a) * 2.35, wheel.y + Math.sin(a) * 2.35, 0.66)
    root.add(m)
    return { m, off, on, lit: false }
  })
  const light = (n) => badges.forEach((b, i) => {
    b.lit = i < n - 1
    b.m.material.map = b.lit ? b.on : b.off
    b.m.scale.setScalar(1)
  })

  // стрелка по часовой стрелке вокруг оси
  const arrow = group(root, 0, wheel.y, 0.7)
  put(arrow, torus(0.98, 0.09, 48, 4.4), C.teal, 0, 0, 0, 0.035)
  put(arrow, cone(0.25, 0.46, 16), C.teal, 0.98, -0.12, 0, 0.035).rotation.z = Math.PI

  // пассажир — молекула в первой кабинке, вокруг неё светящееся кольцо
  const carbon = (parent, r = 0.3) => {
    const g = group(parent)
    put(g, ball(r, 18, 14), CARBON, 0, 0, 0, 0.035)
    label(g, 'C', r * 3.1, C.white)
    return g
  }
  const ringAt = group(wheel.cabins[0].pivot, 0, -0.62, 0.4)
  put(ringAt, torus(1.22, 0.08, 56), C.yellow, 0, 0, 0, 0.035)
  const halo = glow(ringAt, '#ffd23f', 3.8, 0, 0, -0.1, 0.55)
  const seat = group(wheel.cabins[0].pivot, 0, -0.48, 1.05)
  const atoms = SLOTS.map(([x, y], i) => {
    const a = carbon(seat)
    a.position.set(x * 1.18, y * 1.18, i * 0.004)
    return a
  })

  // касса «Ацетил-КоА»
  const booth = group(root, -6, 0, 1.2)
  booth.rotation.y = 0.25
  put(booth, box(2.1, 1.7, 1.5, 0.14), C.cream, 0, 0.85, 0)
  put(booth, box(1.3, 0.75, 0.1, 0.08), C.blue, 0, 1, 0.76)
  for (let i = 0; i < 6; i++) put(booth, box(0.38, 0.14, 0.8, 0.06), i % 2 ? C.white : C.red, -0.95 + i * 0.38, 1.82, 0.65).rotation.x = 0.4
  put(booth, cone(1.55, 0.8, 4), C.red, 0, 2.18, 0).rotation.y = Math.PI / 4
  sign(booth, 'ВХОД', 1.35, 0.46, { face: C.yellow, frame: C.blue, y: 2.85 })

  const guest = group(root, -4.1, 1.5, 2.2)
  carbon(guest).position.x = -0.29
  carbon(guest).position.x = 0.29
  const coa = bubble(root, 'КоА', -4.1, 2.45, 2.2, 0.44, C.yellow)
  const guestHome = guest.position.clone()
  const coaHome = coa.position.clone()

  // склад добычи
  const store = group(root, 5.7, 0, 2)
  put(store, box(3, 0.18, 1.5, 0.08), C.white, 0, 0.1, 0)
  for (const x of [-1.05, 1.05]) limb(store, V(x, 0.1, -0.9), V(x, 2.5, -0.9), 0.07, C.white, 0.025)
  sign(store, 'ДОБЫЧА', 2.1, 0.55, { face: C.yellow, frame: C.violet, y: 2.55, z: -0.9 })
  const crate = (text, color) => {
    const g = group(root)
    put(g, box(1.32, 0.82, 0.9, 0.14), color)
    const s = label(g, text, 1.2, C.white)
    s.position.z = 0.5
    return g
  }
  const crates = [
    ['НАД·Н', C.blue, V(5.02, 0.62, 2)], ['НАД·Н', C.blue, V(6.44, 0.62, 2)],
    ['ФАД·Н₂', C.violet, V(5.02, 1.49, 2)], ['НАД·Н', C.blue, V(6.44, 1.49, 2)],
  ].map(([text, color, to]) => ({ g: crate(text, color), to }))
  const atp = battery(root, 0, 0, 0, 0.95)
  const atpTo = V(3.6, 0.1, 3.9)
  put(root, cyl(0.62, 0.7, 0.14, 32), C.white, atpTo.x, 0.04, atpTo.z)
  const gas = [V(-5.7, 6.7, 0), V(-5.3, 8.5, -0.5)].map((to) => ({ g: bubble(root, 'CO₂', 0, 0, 0, 0.62, '#dfe6f2'), to }))

  const flags = [flag(root, -7.9, 5, 2.2, C.red), flag(root, 8.2, 4.4, 2.2, C.violet)]
  person(root, -3.2, 4.6, C.red, 0.95).rotation.y = 0.5
  person(root, -2.2, 5.1, C.teal, 0.8).rotation.y = 0.2

  const tw = tweens()
  const fx = sparks(root, 80)
  const wave = pulse(root, 8.6)
  let step = 0, angle = 0

  // светящийся след за летящими деталями
  const trail = Array.from({ length: 48 }, () => glow(root, '#ffe680', 0.7, 0, 0, 0, 0))
  let tail = 0
  const drop = (p) => {
    const s = trail[tail++ % trail.length]
    s.position.copy(p)
    s.scale.setScalar(0.9)
    s.material.opacity = 0.9
  }
  const wipe = () => trail.forEach((s) => (s.material.opacity = 0))

  // пылинки в матриксе
  const dr = rng(31)
  const motes = Array.from({ length: 22 }, () => {
    const p = V((dr() - 0.5) * 14, 1.5 + dr() * 8, -1.9 + dr() * 0.8)
    return { s: glow(root, '#ffffff', 0.3 + dr() * 0.35, p.x, p.y, p.z), p, phase: dr() * 6 }
  })

  // точка кабинки с пассажиром при данном повороте
  const seatAt = (deg) => {
    const a = -Math.PI / 2 - (deg * Math.PI) / 180
    return V(Math.cos(a) * wheel.R, wheel.y + Math.sin(a) * wheel.R - 0.2, 1.2)
  }
  const fly = (obj, from, to, delay = 0, arc = 1.6) => {
    obj.visible = true
    obj.position.copy(from)
    const s = obj.userData.s ?? (obj.userData.s = obj.scale.x)
    obj.scale.setScalar(0.001)
    let mark = 0
    tw.add(0.9, (k) => {
      obj.position.lerpVectors(from, to, ease(k))
      obj.position.y += Math.sin(Math.PI * k) * arc
      obj.scale.setScalar(s * Math.max(0.001, back(Math.min(1, k * 2))))
      if (k - mark > 0.06 && k < 0.92) { mark = k; drop(obj.position) }
    }, { delay })
  }
  const show = (n) => atoms.forEach((a, i) => (a.visible = i < n))

  // всё, что должно лежать на местах после шага n
  function settle(n) {
    const S = STEPS[n]
    angle = S.angle
    show(S.c)
    light(n)
    guest.visible = coa.visible = n === 0
    guest.position.copy(guestHome)
    coa.position.copy(coaHome)
    coa.scale.setScalar(1)
    crates.forEach((c, i) => { c.g.visible = i < S.h; c.g.position.copy(c.to); c.g.scale.setScalar(1) })
    atp.visible = S.atp > 0
    atp.position.copy(atpTo)
    atp.scale.setScalar(0.95)
    gas.forEach((g, i) => { g.g.visible = i < S.co2; g.g.position.copy(g.to); g.g.scale.setScalar(1) })
  }

  function panel(pop) {
    const S = STEPS[step]
    ui.html('#kstep', `<small>${step ? `Кабинка ${step} из 6` : 'Старт'}</small><b>${S.text}</b>`)
    ui.text('#katp', S.atp)
    ui.text('#kh', S.h)
    ui.text('#kco', S.co2)
    ui.html('#knext', step === 6 ? 'Ещё круг ↻' : step ? 'Следующая кабинка →' : 'Посадить →')
    ui.readout(`${S.c} C`, S.name, pop)
  }

  function advance() {
    if (step === 6) { reset(); return }
    tw.clear()
    fx.clear()
    settle(step)
    wave.fire()
    ctx.nudge()
    const prev = STEPS[step]
    step++
    sfx.step('krebs', step)
    const S = STEPS[step]
    const turn = (from, to, dur, done) => tw.add(dur, (k) => (angle = from + (to - from) * ease(k)), { done })

    if (step === 1) {
      const to = seatAt(0)
      guest.visible = true
      let mark = 0
      tw.add(0.8, (k) => {
        guest.position.lerpVectors(guestHome, to, ease(k))
        guest.position.y += Math.sin(Math.PI * k) * 1.4
        if (k - mark > 0.07) { mark = k; drop(guest.position) }
      }, { done: () => { guest.visible = false; show(6); fx.burst(to, 18, 4, 0.9); panel(true) } })
      coa.visible = true
      tw.add(0.9, (k) => {
        coa.position.lerpVectors(coaHome, V(-6, 4.6, 1.2), ease(k))
        coa.scale.setScalar(1 - k * 0.999)
      }, { done: () => (coa.visible = false) })
      return
    }

    const arrive = () => {
      const at = seatAt(S.angle === 360 ? 300 : S.angle)
      show(S.c)
      fx.burst(at, 16, 4, 0.9)
      light(step)
      const badge = badges[step - 2]
      tw.add(0.5, (k) => badge.m.scale.setScalar(1 + Math.sin(Math.PI * k) * 0.35))
      if (S.co2 > prev.co2) {
        const g = gas[S.co2 - 1]
        fly(g.g, at, g.to, 0, 1)
      }
      if (S.h > prev.h) fly(crates[S.h - 1].g, at, crates[S.h - 1].to, 0.12, 2.2)
      if (S.atp > prev.atp) fly(atp, at, atpTo, 0.1, 2.2)
      panel(true)
    }
    if (step === 6) turn(prev.angle, 300, 0.7, () => { arrive(); turn(300, 360, 0.8) })
    else turn(prev.angle, S.angle, 0.8, arrive)
  }

  function reset() {
    tw.clear()
    fx.clear()
    wipe()
    step = 0
    settle(0)
    panel(true)
  }

  const st = {
    root,
    sun: V(-8, 16, 13),
    center: V(0, 2, 0),
    pal: { top: '#10133a', bot: '#47488c', glow: '#bd93c4' },
    update(t, dt) {
      tw.update(dt)
      fx.update(dt)
      wave.update(dt)
      sea(t)
      alive(t)
      wheel.set((angle * Math.PI) / 180, t)
      arrow.rotation.z -= dt * 0.55
      ringAt.scale.setScalar(1 + Math.sin(t * 3) * 0.04)
      halo.material.opacity = 0.45 + Math.sin(t * 3) * 0.15
      flags.forEach((f, i) => (f.cloth.rotation.y = Math.sin(t * 3 + i * 2) * 0.3))
      gas.forEach((g, i) => (g.g.children[0].position.y = Math.sin(t * 1.3 + i * 2) * 0.12))
      trail.forEach((s) => {
        if (s.material.opacity <= 0) return
        s.material.opacity = Math.max(0, s.material.opacity - dt * 1.8)
        s.scale.multiplyScalar(Math.max(0, 1 - dt * 1.4))
      })
      motes.forEach((m) => {
        m.s.position.set(m.p.x + Math.sin(t * 0.35 + m.phase) * 0.7, m.p.y + Math.sin(t * 0.6 + m.phase * 2) * 0.5, m.p.z)
        m.s.material.opacity = 0.3 + 0.4 * Math.max(0, Math.sin(t * 1.2 + m.phase * 3))
      })
    },
  }

  const view = {
    id: 'krebs', st, tab: 'Колесо Кребса',
    cam: { t: V(0, 3.6, 0), dist: 43, az: 0.06, el: 0.13, phoneFit: 2.05 },
    html: `
      <h2>Колесо Кребса</h2>
      <p>Кислородный этап в <b>матриксе</b> митохондрии: пассажира разбирают по кругу.</p>
      <p class="step" id="kstep"></p>
      <div class="actions">
        <button class="btn primary" data-act="next" id="knext"></button>
        <button class="btn" data-act="reset">Сначала</button>
      </div>
      <div class="facts three">
        <div><b id="katp">0</b><span>АТФ</span></div>
        <div><b id="kh">0</b><span>пары H</span></div>
        <div><b id="kco">0</b><span>CO₂</span></div>
      </div>`,
    enter() { step = 0; tw.clear(); fx.clear(); wipe(); settle(0); panel(false) },
    act(name) { name === 'next' ? advance() : reset() },
    space() { step < 6 ? advance() : ctx.next() },
    tags: () => {
      const at = (v) => () => v.clone().add(root.position)
      const list = []
      if (step > 1) list.push({ id: 'store', html: 'Водород<small>пойдёт в дыхательную цепь</small>', pts: [at(V(6.7, 0.5, 2.5))], dx: 20, dy: 74, wide: true })
      if (step === 0) list.push({ id: 'guest', html: 'Ацетил-КоА<small>2 атома углерода</small>', pts: [at(V(-4.1, 1.5, 2.2))], dx: -84, dy: 92 })
      if (step > 1) list.push({ id: 'gas', cls: 'blue', html: 'Выдыхаем<small>углекислый газ</small>', pts: [at(gas[0].to.clone().add(V(0, -0.65, 0)))], dx: 10, dy: 66, wide: true })
      return list
    },
  }

  return { id: 's42', nav: '§42', short: 'кислород', num: '§42 · аэробный этап', title: 'С кислородом', views: [view] }
}
