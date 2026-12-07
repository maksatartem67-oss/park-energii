// Финал: игра «Выжми 38 АТФ». Одна глюкоза, одна кнопка, четыре аттракциона —
// весь путь §41–46 своими руками. Сколько АТФ спасёшь, столько и твоё.
import * as THREE from 'three'
import { V, C, INK, put, box, ball, cyl, torus, group, limb, tube, sign, label, battery, tweens, sparks, rng, ease, easeOut } from '../kit.js'
import { atom, carbon, crate } from '../parts.js'
import { ferris, basket, carousel } from '../park.js'
import { glow, bake } from '../scenery.js'
import { stage } from '../slide.js'
import { sfx } from '../sound.js'

const NIGHT = {
  top: '#070a22', bot: '#3d3470', glow: '#c98fa8',
  light: { key: '#bdb6ff', ki: 1.7, sky: '#8e9ce8', ground: '#2c2358', hi: 0.95 },
}
const hdr = (color, k = 2) => new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k) })

const ROUNDS = [
  {
    name: 'Расколи сахар', place: 'Гликолиз · цитоплазма · без O₂', btn: 'Режь!',
    bio: 'Глюкоза из 6 атомов углерода делится на две молекулы ПВК по 3 атома.',
    how: 'Жми, когда жёлтая связь окажется под лучом. Три попытки.',
  },
  {
    name: 'Колесо Кребса', place: 'Матрикс митохондрии', btn: 'Хватай!',
    bio: 'С колеса снимают водород и немного АТФ, а CO₂ — это выхлоп.',
    how: 'Жми, когда в нижнем кольце H или АТФ. CO₂ не бери! Два круга — по одному на каждую ПВК.',
  },
  {
    name: 'Горки электронов', place: 'Внутренняя мембрана · дыхательная цепь', btn: 'Качай!',
    bio: 'Электроны катятся по переносчикам, и их энергия перекачивает H⁺ через мембрану.',
    how: 'Жми, когда электрон в кольце насоса.',
  },
  {
    name: 'Карусель АТФ-синтазы', place: 'АТФ-синтаза', btn: 'Крути!',
    bio: 'H⁺ возвращаются через синтазу, крутят её — и она собирает АТФ.',
    how: 'Жми как можно быстрее! Прокололи мембрану — залатай: 3 нажатия.',
  },
]

const rank = (n) => (n >= 38 ? 'Идеальная клетка!' : n >= 30 ? 'Отличная митохондрия' : n >= 18 ? 'Неплохо, но много ушло в тепло' : n >= 5 ? 'Клетка еле дышит' : 'Почти одно брожение')
const readRecord = () => { try { return Number(localStorage.getItem('park-energii-record')) || 0 } catch { return 0 } }
const writeRecord = (n) => { try { localStorage.setItem('park-energii-record', String(n)) } catch { /* без памяти тоже играется */ } }

export default function game(ctx) {
  const { ui } = ctx
  const root = group({ add() {} })
  const world = stage(root, { seed: 27, r: 10.6, front: false })
  const fx = sparks(root, 260)
  const tw = tweens()
  const rand = rng(31)

  // ── копилка: 38 гнёзд под аккумуляторы ──
  const sockets = group(root)
  const bank = Array.from({ length: 38 }, (_, i) => {
    const home = V(-5.58 + (i % 19) * 0.62, 0.06, 4.9 + Math.floor(i / 19) * 0.95)
    put(sockets, cyl(0.2, 0.24, 0.07, 14), '#4a3a78', home.x, 0.04, home.z, 0.02)
    const g = battery(root, home.x, home.y, home.z, 0.34)
    g.visible = false
    return { g, home }
  })
  bake(sockets)

  // ── заставка: два больших аккумулятора по бокам от карточки ──
  const g0 = group(root)
  const heroes = [-6.9, 6.9].map((x) => {
    const g = group(g0, x, 1, 0)
    battery(g, 0, 0, 0, 2.1)
    return { g, x, halo: glow(g0, '#ffd23f', 7, x, 2.8, -0.8, 0.4) }
  })
  const orbit = Array.from({ length: 14 }, () => glow(g0, '#7ff0ff', 0.8, 0, 0, 0, 0.9))

  // ── раунд 1: лазер и сахар ──
  const g1 = group(root)
  for (const x of [-1.25, 1.25]) put(g1, cyl(0.17, 0.22, 6, 14), C.white, x, 3, -1.1)
  put(g1, box(3.3, 0.5, 0.7, 0.18), C.violet, 0, 6.15, -1.1)
  put(g1, box(0.5, 0.45, 1.6, 0.12), C.teal, 0, 5.8, -0.4)
  put(g1, cyl(1.9, 2.1, 0.22, 40), '#4a3a78', 0, 0.11, 0)
  sign(g1, 'ГЛИКОЛИЗ', 2.9, 0.7, { face: C.white, frame: C.violet, y: 6.95, z: -1.1 })
  const guide = new THREE.Mesh(cyl(0.025, 0.025, 4.2, 8), new THREE.MeshBasicMaterial({ color: '#bff6ff', transparent: true, opacity: 0.45 }))
  guide.position.set(0, 3.5, -0.2)
  g1.add(guide)
  const blade = new THREE.Mesh(cyl(0.1, 0.1, 4.4, 10), hdr('#7ff0ff', 3))
  blade.position.set(0, 3.5, 0.45)
  blade.visible = false
  g1.add(blade)
  const flashCut = glow(g1, '#9ff4ff', 5, 0, 3.6, 0.8, 0)
  const sugar = group(g1, 0, 3.6, 0.2)
  const halves = [-1, 1].map((s) => {
    const g = group(sugar)
    const at = [0, 1, 2].map((i) => V(s * (0.41 + i * 0.82), (i % 2 ? 1 : -1) * 0.17, 0))
    for (let i = 0; i < 2; i++) limb(g, at[i], at[i + 1], 0.09, C.white, 0.025)
    at.forEach((p) => carbon(g, 0.4).position.copy(p))
    const name = label(g, 'ПВК', 2, '#ffffff')
    name.position.set(s * 1.25, 0.95, 0)
    return { g, s, name }
  })
  const bond = group(sugar)
  limb(bond, V(-0.41, -0.17, 0), V(0.41, -0.17, 0), 0.12, C.yellow, 0.03)
  const bondGlow = glow(bond, '#ffd23f', 1.9, 0, -0.17, 0.3, 0.8)

  // ── раунд 2: колесо Кребса ──
  const LAYOUT = ['H', 'H', 'CO', 'H', 'ATP', 'H', 'CO', 'H']
  const g2 = group(root)
  const wheelAt = group(g2, 0, 0, -0.5)
  const wheel = ferris(wheelAt, { R: 2.85, n: 8, y: 5, size: 0.9 })
  const items = wheel.cabins.map((c, i) => {
    limb(c.pivot, V(0, 0, 0.2), V(0, 0, 0.75), 0.06, C.white, 0.022)
    basket(c.pivot, c.color, 0.52).position.z = 0.75
    const item = group(c.pivot, 0, -0.55, 1.12)
    if (LAYOUT[i] === 'H') atom(item, 'H', '#2f8dff', 0.52)
    else if (LAYOUT[i] === 'CO') atom(item, 'CO₂', '#a29dba', 0.52, INK)
    else { battery(item, 0, -0.5, 0, 0.72); glow(item, '#ffd23f', 2, 0, 0, -0.3, 0.5) }
    return item
  })
  const gateAt = V(0, 5 - 2.85 - 0.55, 0.72)
  const gate = new THREE.Mesh(torus(0.66, 0.09, 48), hdr('#ffd23f', 1.35))
  gate.position.set(gateAt.x, gateAt.y, gateAt.z + 0.5)
  g2.add(gate)
  const gateGlow = glow(g2, '#ffd23f', 2.4, gateAt.x, gateAt.y, gateAt.z - 0.8, 0.2)
  sign(g2, 'КОЛЕСО КРЕБСА', 4.1, 0.68, { face: C.white, frame: C.orange, y: 8.75, z: -0.5 })

  // ── поднос с водородом (раунды 1–3) ──
  const tray = group(root, 6.6, 0, 0.6)
  put(tray, box(2.3, 0.18, 1.1, 0.07), '#4a3a78', 0.5, 0.09, 0)
  sign(tray, 'ВОДОРОД', 1.9, 0.46, { face: C.white, frame: C.blue, x: 0.5, y: 4.25 })
  const trayAt = (i) => V((i % 2) * 1, 0.5 + Math.floor(i / 2) * 0.57, 0)
  const crates = Array.from({ length: 12 }, (_, i) => {
    const g = crate(tray, 'H', C.blue, 0.92, 0.5)
    g.position.copy(trayAt(i))
    g.visible = false
    return g
  })

  // ── раунд 3: горки электронов ──
  const g3 = group(root)
  const railY = (x) => (x < 0 ? 3.4 + (-x / 9) * 1.3 : 3.4 - (x / 6.2) * 1)
  const membrane = group(g3)
  for (const z of [-0.34, 0.34]) tube(membrane, [V(-9, railY(-9), z), V(-4.5, railY(-4.5), z), V(0, 3.4, z), V(3.1, railY(3.1), z), V(6.2, railY(6.2), z)], 0.085, C.red, { seg: 90 })
  for (let x = -8.6; x < 6; x += 0.44) {
    for (const [dy, z] of [[-0.42, 0.28], [-1.12, 0.28]]) put(membrane, ball(0.19, 12, 8), C.coral, x, railY(x) + dy, z, 0.025)
    limb(membrane, V(x, railY(x) - 0.55, 0.28), V(x, railY(x) - 0.98, 0.28), 0.045, C.cream, 0.018)
  }
  for (const x of [-6.5, -3.2, 3, 5.4]) limb(membrane, V(x, 0, -0.2), V(x, railY(x) - 1.1, -0.2), 0.12, C.white, 0.03)
  bake(membrane)
  put(g3, box(1.5, 2.1, 1.35, 0.3), C.violet, 0, 2.55, 0.2)
  sign(g3, 'НАСОС', 1.3, 0.46, { face: C.yellow, frame: C.violet, y: 1.2, z: 1 })
  const ring = new THREE.Mesh(torus(0.56, 0.085, 48), hdr('#ffd23f', 2))
  ring.position.set(0, 3.9, 0.85)
  g3.add(ring)
  const ringGlow = glow(g3, '#ffd23f', 2.8, 0, 3.9, 0.6, 0.3)
  atom(g3, 'O₂', C.sky, 0.55, INK).position.set(6.9, railY(6.2) + 0.5, 0)
  const electrons = Array.from({ length: 12 }, () => {
    const g = group(g3)
    const lit = new THREE.MeshBasicMaterial({ color: '#1f8fe8' }), dull = new THREE.MeshBasicMaterial({ color: '#77708f' })
    const body = new THREE.Mesh(ball(0.42, 20, 16), lit)
    g.add(body)
    const halo = glow(g, '#46c8ff', 1.9, 0, 0, -0.5, 0.55)
    label(g, 'e⁻', 1.35, '#ffffff')
    g.visible = false
    return { g, body, halo, lit, dull, at: 0, done: false, state: '' }
  })

  // ── бак с протонами (раунды 3–4) ──
  const tank = group(root)
  put(tank, cyl(1.05, 1.15, 0.3, 36), C.violet, 0, 0.15, 0)
  const juice = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 1, 32), new THREE.MeshBasicMaterial({ color: new THREE.Color('#2fc4ff').multiplyScalar(1.35), transparent: true, opacity: 0.82 }))
  tank.add(juice)
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 4.6, 36, 1, true), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.2, depthWrite: false }))
  glass.position.y = 2.6
  tank.add(glass)
  for (const y of [0.35, 2.6, 4.9]) put(tank, torus(0.95, 0.07, 48), C.white, 0, y, 0, 0.025).rotation.x = Math.PI / 2
  sign(tank, 'ЗАПАС H⁺', 1.9, 0.48, { face: C.white, frame: C.teal, y: 5.55 })
  let level = 0, levelShown = 0

  // ── раунд 4: карусель ──
  const g4 = group(root)
  const merry = carousel(g4, 1.3, -0.2, 1.4)
  sign(g4, 'АТФ-СИНТАЗА', 3.5, 0.68, { face: C.white, frame: C.violet, x: 1.3, y: 5.85 })
  const pipe = new THREE.CatmullRomCurve3([V(-4.2, 0.55, 0.6), V(-3, 0.5, 1.9), V(-1.5, 0.5, 2.2), V(0, 0.75, 2.3), V(0.9, 1.1, 1.7)])
  tube(g4, pipe.getPoints(30), 0.2, C.white, { seg: 80 })
  const stream = Array.from({ length: 22 }, () => {
    const m = new THREE.Mesh(ball(0.16, 12, 8), hdr('#62dcff', 2.2))
    m.visible = false
    g4.add(m)
    return { m, u: 1 }
  })
  let streamNext = 0
  const hole = group(g4, -4.6, 2.2, 1.05)
  const holeRing = new THREE.Mesh(torus(0.4, 0.09, 32), hdr('#ff3b30', 2.6))
  hole.add(holeRing)
  put(hole, ball(0.3, 16, 12), INK, 0, 0, -0.12, 0)
  const holeGlow = glow(hole, '#ff5a43', 3, 0, 0, 0.1, 0.8)
  const steam = Array.from({ length: 9 }, (_, i) => {
    const m = new THREE.Mesh(ball(0.2, 10, 8), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }))
    hole.add(m)
    return { m, u: i / 9, x: (rand() - 0.5) * 1.6 }
  })
  const flashes = ['#ffd23f', '#ff5f7e', '#5ff0ff', '#a98bff'].map((c) => glow(root, c, 1, 0, 6, 0, 0))

  // ── состояние ──
  let mode = 'intro', r = 0, lock = 0, finish = 0, clock = 0
  let atp = 0, shown = 0, got = [0, 0, 0], hydrogen = 0
  let record = readRecord()
  let party = 0, fresh = false
  let s = {} // всё, что живёт один раунд
  let hud = null

  const $ = (sel) => hud?.querySelector(sel)
  function pop(text, cls = '') {
    if (!hud) return
    hud.querySelectorAll('.gpop').forEach((old) => old.remove()) // одно слово за раз
    const el = document.createElement('div')
    el.className = `gpop ${cls}`
    el.textContent = text
    hud.append(el)
    setTimeout(() => el.remove(), 1100)
  }
  function score() {
    ui.readout(String(shown), 'АТФ из 38', true)
    facts()
  }
  function facts() {
    ui.html('#gfacts', [[got[0], 2, 'гликолиз'], [got[1], 2, 'Кребс'], [got[2], 34, 'цепь + синтаза']].map(([v, max, name]) => `<div><b>${v}<i>/${max}</i></b><span>${name}</span></div>`).join(''))
  }

  // аккумуляторы летят из аттракциона в копилку
  function gain(n, from, gap = 0.08) {
    for (let i = 0; i < n && atp < 38; i++) {
      const slot = bank[atp++]
      tw.add(0.7, (k) => {
        slot.g.visible = true
        slot.g.position.lerpVectors(from, slot.home, ease(k))
        slot.g.position.y += Math.sin(Math.PI * k) * 2
        slot.g.rotation.y = k * 7
        slot.g.scale.setScalar(0.34 + Math.sin(Math.PI * k) * 0.3)
      }, {
        delay: i * gap,
        done: () => {
          slot.g.rotation.y = 0
          slot.g.scale.setScalar(0.34)
          shown++
          sfx.coin(shown)
          fx.burst(V(slot.home.x, 0.8, slot.home.z), 4, 2.2, 0.55)
          score()
        },
      })
    }
  }
  function addHydrogen(n, from) {
    for (let i = 0; i < n && hydrogen < 12; i++) {
      const j = hydrogen++
      const box_ = crates[j]
      const start = from.clone().sub(tray.position)
      tw.add(0.55, (k) => {
        box_.visible = j < hydrogen
        box_.position.lerpVectors(start, trayAt(j), ease(k))
        box_.position.y += Math.sin(Math.PI * k) * 1.4
      }, { delay: i * 0.12 })
    }
  }
  function loseHydrogen() {
    if (hydrogen > 0) crates[--hydrogen].visible = false
  }

  // ── экраны игры ──
  function scenery() {
    const playing = mode !== 'intro' && mode !== 'end'
    g0.visible = !playing
    g1.visible = playing && r === 0
    g2.visible = playing && r === 1
    g3.visible = playing && r === 2
    g4.visible = playing && r === 3
    tray.visible = playing && r < 3
    tray.position.x = r === 2 ? 7.1 : 5.4
    tray.position.z = r === 2 ? -2.2 : 0.6
    tank.visible = playing && r >= 2
    tank.position.set(r === 2 ? 3.4 : -4.6, 0, r === 2 ? -2.4 : 0)
  }

  function card() {
    if (!hud) return
    const el = $('.gcard')
    const button = (text) => `<button class="btn primary" data-act="press" data-down>${text}</button>`
    if (mode === 'intro') {
      el.innerHTML = `<small>Игра · одна кнопка</small><h3>Выжми 38 АТФ из одной глюкозы</h3>
        <p>Четыре аттракциона — это четыре этапа дыхания. Каждая ошибка стоит энергии.</p>
        <ol>${ROUNDS.map((x) => `<li>${x.name}</li>`).join('')}</ol>${button('Играть')}
        <p class="tip">Пробел, кликер или касание экрана${record ? ` · рекорд: ${record}` : ''}</p>`
    } else if (mode === 'card') {
      const x = ROUNDS[r]
      el.innerHTML = `<small>Раунд ${r + 1} из 4 · ${x.place}</small><h3>${x.name}</h3><p>${x.bio}</p><p class="how">${x.how}</p>${button('Старт')}`
    } else if (mode === 'after') {
      el.innerHTML = `<small>Раунд ${r + 1} пройден</small><h3>${s.title}</h3><p>${s.text}</p>${button('Дальше →')}`
    } else if (mode === 'end') {
      const total = got[0] + got[1] + got[2]
      el.innerHTML = `<small>Твой результат</small><div class="total">${total}<i>/38</i></div><h3>${rank(total)}</h3>
        <p>Гликолиз ${got[0]} · Кребс ${got[1]} · цепь и синтаза ${got[2]}. Без кислорода было бы всего 2.</p>
        ${button('Ещё раз')}<p class="tip">Рекорд: ${record} · Спасибо за внимание! Вопросы?</p>`
    }
    el.hidden = mode === 'play'
    el.className = `gcard ${mode}`
  }

  function top() {
    if (!hud) return
    const x = ROUNDS[r]
    $('.gtop').hidden = mode !== 'play'
    if (mode === 'play') {
      $('.gtop b').textContent = x.name
      $('.gtop span').textContent = x.how
    }
    ui.html('#gbtn', mode === 'play' ? x.btn : mode === 'intro' ? 'Играть' : mode === 'card' ? 'Старт' : mode === 'end' ? 'Ещё раз' : 'Дальше →')
    ui.html('#gstep', mode === 'play' || mode === 'card'
      ? `<small>Раунд ${r + 1} из 4</small><b>${x.name}</b>`
      : mode === 'after' ? `<small>Раунд ${r + 1} из 4</small><b>${s.title}</b>`
      : mode === 'end' ? `<small>Финиш</small><b>${rank(got[0] + got[1] + got[2])}</b>`
      : '<small>Старт</small><b>Жми «Играть»</b>')
  }

  function show(next) {
    mode = next
    scenery()
    card()
    top()
  }

  function reset() {
    tw.clear()
    fx.clear()
    r = 0
    atp = shown = hydrogen = 0
    got = [0, 0, 0]
    level = levelShown = 0
    party = 0
    finish = 0
    fresh = false
    s = {}
    bank.forEach((b) => (b.g.visible = false))
    crates.forEach((c) => (c.visible = false))
    flashes.forEach((f) => (f.material.opacity = 0))
    lock = 0.25
    show('intro')
    score()
  }

  function begin() {
    s = { t: 0 }
    finish = 0
    if (r === 0) {
      s = { t: 0, phase: -1.4, speed: 2.1, tries: 3, cut: -1 }
      halves.forEach((h) => { h.g.position.set(0, 0, 0); h.g.rotation.z = 0; h.name.visible = false })
      bond.visible = true
    } else if (r === 1) {
      s = { t: 0, p: -1.6, taken: new Set() }
    } else if (r === 2) {
      const n = hydrogen
      let at = 0.7
      electrons.forEach((e, i) => {
        e.state = i < n ? 'wait' : ''
        e.at = at
        at += 0.72 + rand() * 0.55
        e.g.visible = false
        e.body.material = e.lit
        e.halo.visible = true
      })
      s = { t: 0, n, sum: 0, hits: 0 }
      level = levelShown = 0
    } else {
      s = { t: 0, left: level, used: 0, given: 0, spin: 0, holeAt: level > 0.3 ? 2.4 : 99, hole: false, patch: 0, holeAge: 0, lost: 0 }
      stream.forEach((p) => { p.u = 1; p.m.visible = false })
    }
    sfx.start()
    lock = 0.2
    show('play')
  }

  function wrap(title, text, wait = 1.1) {
    s.title = title
    s.text = text
    finish = wait
  }

  function end() {
    const total = got[0] + got[1] + got[2]
    fresh = total > record
    if (fresh) { record = total; writeRecord(total) }
    party = total >= 18 ? 9 : 3
    lock = 1.2
    show('end')
    sfx.win()
    if (fresh) pop('Новый рекорд!', 'great')
  }

  // ── нажатия ──
  const hit = [
    // разрез
    () => {
      if (s.cut >= 0) return
      const off = sugar.position.x
      blade.visible = true
      s.flash = 1
      sfx.cut()
      ctx.shake(0.3)
      if (Math.abs(off) < 0.42) {
        s.cut = 0
        bond.visible = false
        halves.forEach((h) => (h.name.visible = true))
        const perfect = Math.abs(off) < 0.15
        pop(perfect ? 'Идеально! 3 + 3' : 'Есть! 3 + 3', 'great')
        perfect ? sfx.perfect() : sfx.good()
        fx.burst(V(0, 3.6, 0.8), 40, 7, 1.1)
        got[0] = 2
        // получено 4, два вернули за старт
        const from = V(0, 3.8, 0.8)
        gain(2, from, 0.2)
        setTimeout(() => mode === 'play' && pop('+4 АТФ − 2 на старт'), 450)
        addHydrogen(2, from)
        lock = 2
        wrap('Две ПВК по 3 атома', 'Получено 4 АТФ, 2 из них вернули за старт: чистыми <b>+2 АТФ</b>. И ещё две порции водорода на поднос.', 1.9)
      } else {
        s.tries--
        s.speed *= 0.86
        lock = 0.55
        sfx.bad()
        pop(s.tries ? 'Мимо! Нужно ровно 3 + 3' : 'Сахар уцелел', 'bad')
        if (!s.tries) wrap('Гликолиз сорвался', 'Эти 2 АТФ и водород потеряны. Дальше клетка берёт ПВК из запаса.', 1.2)
      }
    },
    // колесо
    () => {
      const k = Math.round(s.p)
      const off = s.p - k
      if (k < 0 || k > 15 || Math.abs(off) > 0.36 || s.taken.has(k)) {
        pop(off > 0 ? 'Поздно!' : 'Рано!', 'soft')
        sfx.tick()
        lock = 0.18
        return
      }
      s.taken.add(k)
      const type = LAYOUT[k % 8]
      const from = V(gateAt.x, gateAt.y, gateAt.z)
      if (type === 'CO') {
        loseHydrogen()
        pop('CO₂ — выхлоп! −1 водород', 'bad')
        sfx.bad()
        ctx.shake(0.35)
      } else if (type === 'H') {
        addHydrogen(1, from)
        pop('+ водород', 'great')
        sfx.good()
        fx.burst(from, 12, 4, 0.7)
      } else {
        got[1] = Math.min(2, got[1] + 1)
        gain(1, from)
        pop('+1 АТФ', 'great')
        sfx.perfect()
        fx.burst(from, 20, 5, 0.8)
      }
      lock = 0.15
    },
    // насос
    () => {
      let best = null
      for (const e of electrons) if (e.state === 'run' && (!best || Math.abs(e.g.position.x) < Math.abs(best.g.position.x))) best = e
      if (!best || Math.abs(best.g.position.x) > 0.95) {
        pop('Рано!', 'soft')
        sfx.tick()
        lock = 0.22
        return
      }
      const perfect = Math.abs(best.g.position.x) < 0.42
      best.state = 'used'
      best.halo.scale.setScalar(1.1)
      s.sum += perfect ? 1 : 0.75
      s.hits++
      level = Math.min(1, s.sum / 12)
      s.kick = 1
      pop(perfect ? 'Точно в насос!' : 'Есть', perfect ? 'great' : '')
      perfect ? sfx.perfect() : sfx.good()
      fx.burst(V(0, 3.9, 1), perfect ? 16 : 8, 4, 0.7)
      // протоны перелетают в бак
      for (let i = 0; i < 3; i++) {
        const orb = glow(g3, '#62dcff', 1.1, 0, 3, 0.8, 1)
        const to = V(3.4, 1 + level * 3.6, -2.4)
        tw.add(0.6, (k) => {
          orb.position.lerpVectors(V(0, 3, 0.8), to, ease(k))
          orb.position.y += Math.sin(Math.PI * k) * (1.6 + i * 0.5)
        }, { delay: i * 0.07, done: () => { orb.removeFromParent(); orb.material.dispose() } })
      }
    },
    // синтаза
    () => {
      if (s.hole) {
        s.patch++
        sfx.tick()
        ctx.shake(0.12)
        if (s.patch >= 3) {
          s.hole = false
          pop('Залатано!', 'great')
          sfx.good()
          fx.burst(V(-4.6, 2.2, 1.3), 22, 5, 0.8)
        } else pop(`Латаем ${s.patch}/3`, 'soft')
        return
      }
      if (s.left <= 0) return
      const portion = Math.min(s.left, 1 / 26)
      s.left -= portion
      s.used += portion
      s.spin = Math.min(13, s.spin + 1.7)
      level = s.left
      const p = stream[streamNext++ % stream.length]
      p.u = 0
      sfx.zap(s.used)
      const due = Math.round(s.used * 34)
      if (due > s.given) {
        gain(due - s.given, V(1.3, 4.8, 0.6), 0.05)
        s.given = due
        got[2] = due
        facts()
      }
    },
  ]

  function press() {
    if (lock > 0) return
    if (mode === 'intro') { r = 0; lock = 0.3; sfx.start(); show('card') }
    else if (mode === 'card') begin()
    else if (mode === 'play') { if (!finish) hit[r]() }
    else if (mode === 'after') {
      if (r === 3) end()
      else { r++; lock = 0.35; show('card') }
    } else reset()
  }

  // ── ход раундов ──
  const run = [
    (dt) => {
      if (s.cut < 0) {
        if (!finish) s.phase += dt * s.speed
        sugar.position.x = Math.sin(s.phase) * 3.1
      } else {
        s.cut = Math.min(1, s.cut + dt * 1.2)
        const k = easeOut(s.cut)
        sugar.position.x *= Math.exp(-dt * 4)
        halves.forEach((h) => { h.g.position.set(h.s * k * 1.3, k * 0.4, 0); h.g.rotation.z = -h.s * k * 0.2 })
      }
      return `Попытки: ${'●'.repeat(s.tries)}${'○'.repeat(3 - s.tries)}`
    },
    (dt) => {
      if (!finish) {
        s.p += dt * (s.p < 7.5 ? 1.2 : 1.5)
        if (s.p > 15.55) {
          const h = hydrogen
          wrap('Колесо отработало', `Водорода на подносе: <b>${h} из 12</b>. АТФ с колеса: <b>${got[1]} из 2</b>. Водород — это топливо для следующего раунда.`, 0.9)
        }
      }
      return `Круг ${s.p < 7.5 ? 1 : 2} из 2 · водород ${hydrogen}`
    },
    (dt) => {
      if (!s.n) {
        if (!finish) wrap('Нет топлива', 'Без водорода дыхательная цепь стоит. Протоны не накоплены.', 1)
        return 'Водорода нет'
      }
      let left = 0
      electrons.forEach((e, i) => {
        if (!e.state || e.state === 'gone') return
        left++
        if (s.t < e.at) return
        if (e.state === 'wait') {
          e.state = 'run'
          e.g.visible = true
          e.halo.scale.setScalar(1.9)
          loseHydrogen()
        }
        const x = -9 + (s.t - e.at) * 4.3
        e.g.position.set(x, railY(x) + 0.5, 0.75)
        if (e.state === 'run' && x > 0.95) {
          e.state = 'miss'
          e.body.material = e.dull
          e.halo.visible = false
          pop('Электрон проскочил!', 'bad')
          sfx.bad()
        }
        if (x > 6.6) {
          e.state = 'gone'
          e.g.visible = false
          fx.burst(V(6.9, railY(6.2) + 0.2, 0.6), 7, 3, 0.7)
        }
      })
      if (!left && !finish) wrap('Протоны накоплены', `Бак заполнен на <b>${Math.round(level * 100)} %</b>. В конце цепи электроны забирает кислород — получается вода.`, 0.7)
      return `Электронов осталось: ${electrons.filter((e) => e.state === 'wait' || e.state === 'run').length}`
    },
    (dt) => {
      if (!finish) {
        if (s.t > s.holeAt && !s.hole) {
          s.hole = true
          s.holeAt = 99
          pop('Мембрану прокололи!', 'bad')
          sfx.alarm()
          ctx.shake(0.5)
        }
        if (s.hole) {
          s.holeAge += dt
          // секунда на реакцию, потом протоны уходят в тепло
          if (s.holeAge > 0.9) {
            const leak = Math.min(s.left, dt * 0.11)
            s.left -= leak
            s.lost += leak
            level = s.left
          }
        }
        if (s.left <= 0.0001 || s.t > 10) {
          s.hole = false
          const lost = Math.round(s.lost * 34)
          wrap('Карусель остановилась', `Синтаза собрала <b>${got[2]} из 34 АТФ</b>.${lost ? ` Через прокол в тепло ушло ${lost}.` : ''} Нет целой мембраны — нет АТФ.`, 1.4)
        }
      }
      return `Время: ${Math.max(0, 10 - s.t).toFixed(1)} с`
    },
  ]

  const view = {
    id: 'igra', tab: 'Игра', noRepeat: true,
    cam: { t: V(0, 3.75, 0), dist: 35.5, az: 0, el: 0.15, phoneFit: 2.35, lift: 0.12 },
    html: `
      <h2>Выжми 38 АТФ</h2>
      <p>Ты — клетка. У тебя одна глюкоза и одна кнопка.</p>
      <p class="step" id="gstep"></p>
      <div class="actions">
        <button class="btn primary" data-act="press" data-down id="gbtn"></button>
        <button class="btn" data-act="reset">Сначала</button>
      </div>
      <div class="facts three gscore" id="gfacts"></div>`,
    enter() {
      hud?.remove()
      hud = document.createElement('div')
      hud.className = 'game'
      hud.innerHTML = '<div class="gtop" hidden><b></b><span></span><em></em></div><div class="gcard"></div>'
      document.body.append(hud)
      reset()
    },
    leave() {
      hud?.remove()
      hud = null
      mode = 'intro'
      tw.clear()
      scenery()
    },
    act(name) {
      if (name === 'press') press()
      else if (name === 'reset') reset()
    },
    space: press,
    tap: press,
    // для проверки: что сейчас происходит
    debug: () => ({ mode, r, atp, shown, got: [...got], hydrogen, level, finish, lock, x: sugar.position.x, p: s.p, e: electrons.filter((e) => e.state === 'run').map((e) => e.g.position.x), hole: s.hole, record }),
  }

  const st = {
    root,
    sun: V(-9, 15, 13),
    center: V(0, 1, 0),
    pal: NIGHT,
    update(t, dt) {
      world(t)
      tw.update(dt)
      fx.update(dt)
      lock = Math.max(0, lock - dt)

      if (g0.visible) {
        heroes.forEach((h, i) => {
          h.g.rotation.y = t * (i ? -0.8 : 0.8)
          h.g.position.y = 1 + Math.sin(t * 1.6 + i * 3) * 0.3
          h.halo.material.opacity = 0.32 + Math.sin(t * 2.4 + i * 2) * 0.14
        })
        orbit.forEach((o, i) => {
          const a = t * 1.3 + (i / orbit.length) * Math.PI * 4
          const h = heroes[i % 2]
          o.position.set(h.x + Math.cos(a) * 1.9, 3 + Math.sin(a * 2 + i) * 1.1, Math.sin(a) * 1.9)
        })
      }

      if (mode === 'play') {
        s.t += dt
        const status = run[r](dt)
        const em = $('.gtop em')
        if (em && em.textContent !== status) em.textContent = status
        if (finish) {
          finish -= dt
          if (finish <= 0) { finish = 0; lock = 0.7; show('after'); sfx.good() }
        }
      }

      // лезвие, колесо, насос, дыра — живут и после нажатия
      if (g1.visible) {
        s.flash = Math.max(0, (s.flash || 0) - dt * 4)
        blade.visible = s.flash > 0
        blade.scale.x = blade.scale.z = Math.max(0.001, s.flash)
        flashCut.material.opacity = s.flash * 0.9
        bondGlow.material.opacity = 0.5 + Math.sin(t * 8) * 0.3
        sugar.position.y = 3.6 + Math.sin(t * 3) * 0.08
      }
      if (g2.visible) {
        const p = s.p ?? -1.6
        wheel.set((p * Math.PI) / 4, t)
        items.forEach((item, i) => {
          const k = Math.ceil((p - 4 - i) / 8) * 8 + i
          item.visible = mode !== 'play' || (k >= 0 && k < 16 && !s.taken?.has(k))
          item.rotation.z = -wheel.cabins[i].pivot.rotation.z
        })
        const near = Math.abs(p - Math.round(p)) < 0.36
        gate.scale.setScalar(near && mode === 'play' ? 1.18 : 1)
        gateGlow.material.opacity = near && mode === 'play' ? 0.38 : 0.12
      }
      if (g3.visible) {
        s.kick = Math.max(0, (s.kick || 0) - dt * 4)
        ring.scale.setScalar(1 + s.kick * 0.5)
        ringGlow.material.opacity = 0.25 + s.kick * 0.75
      }
      if (g4.visible) {
        s.spin = Math.max(0, (s.spin || 0) - dt * 4.5)
        merry.rot.rotation.y += dt * (0.25 + s.spin)
        stream.forEach((p) => {
          if (p.u >= 1) { p.m.visible = false; return }
          p.u += dt * 1.9
          p.m.visible = p.u < 1
          p.m.position.copy(pipe.getPointAt(Math.min(1, p.u)))
        })
        hole.visible = Boolean(s.hole)
        if (s.hole) {
          holeRing.scale.setScalar(1 + Math.sin(t * 14) * 0.15)
          holeGlow.material.opacity = 0.55 + Math.sin(t * 14) * 0.35
          steam.forEach((p) => {
            const u = (t * 0.9 + p.u) % 1
            p.m.position.set(p.x * u, u * 2.6, 0.3 + u * 0.4)
            p.m.scale.setScalar(0.4 + u * 1.5)
            p.m.material.opacity = (1 - u) * 0.75
          })
        }
      }
      if (tank.visible) {
        levelShown += (level - levelShown) * Math.min(1, dt * 7)
        const h = Math.max(0.02, levelShown * 4.4)
        juice.scale.y = h
        juice.position.y = 0.32 + h / 2
      }

      // салют в конце
      if (party > 0) {
        party -= dt
        s.boom = (s.boom || 0) - dt
        if (s.boom <= 0) {
          s.boom = 0.32
          const f = flashes[Math.floor(Math.random() * flashes.length)]
          const p = V((Math.random() - 0.5) * 17, 5 + Math.random() * 4.5, -1 + Math.random() * 3)
          f.position.copy(p)
          fx.burst(p, 30, 6, 1.3)
          tw.add(0.7, (k) => { f.scale.setScalar(1 + easeOut(k) * 6); f.material.opacity = (1 - k) * 0.9 })
          bank.forEach((b, i) => { if (i < atp) tw.add(0.5, (k) => (b.g.position.y = b.home.y + Math.sin(Math.PI * k) * 0.5), { delay: (i % 19) * 0.03 }) })
        }
      }
    },
  }
  view.st = st

  scenery()
  return view
}
