// §40 · АТФ: из чего собрана, где энергия и куда она уходит (стр. 170–172).
import * as THREE from 'three'
import { V, C, INK, put, box, ball, cyl, cone, torus, group, limb, tube, sign, battery, ease, back } from '../kit.js'
import { slide, prog, span, hop, PAL } from '../slide.js'
import { atom, phos, spring, pad, drop, runners } from '../parts.js'
import { glow, bake } from '../scenery.js'

// аденин — два сросшихся кольца, рибоза — пятиугольник (как на рис. 99)
function adenine(parent, s = 1) {
  const g = group(parent)
  g.scale.setScalar(s)
  const a = put(g, cyl(0.8, 0.8, 0.5, 6), C.sky, -0.35, 0, 0)
  a.rotation.x = Math.PI / 2
  const b = put(g, cyl(0.62, 0.62, 0.52, 5), '#4fb6ee', 0.55, 0, 0.01)
  b.rotation.x = Math.PI / 2
  for (const [x, y] of [[-0.7, 0.2], [-0.2, -0.45], [0.55, 0.35]]) put(g, ball(0.12, 12, 8), C.white, x, y, 0.3, 0.025)
  return g
}
function ribose(parent, s = 1) {
  const g = group(parent)
  g.scale.setScalar(s)
  const m = put(g, cyl(0.92, 0.92, 0.52, 5), C.red, 0, 0, 0)
  m.rotation.x = -Math.PI / 2
  put(g, ball(0.14, 12, 8), C.white, 0, 0.42, 0.3, 0.025)
  return g
}
const bigPhos = (parent, r = 0.78) => atom(parent, 'Ф', C.yellow, r, INK)

// ── 1. из чего собрана ──
function build(ctx) {
  const X = [-6.3, -3.2, 0, 3.2, 6.4]
  return slide(ctx, {
    id: 'atf', tab: 'Состав', pal: PAL.s40,
    title: 'Из чего собрана АТФ',
    lead: 'Это <b>нуклеотид</b> с тремя фосфатами — аккумулятор клетки.',
    btn: 'Прицепить →',
    stage: { seed: 2 },
    cam: { t: V(0, 3, 0), dist: 40, el: 0.18, phoneFit: 2.15 },
    steps: [
      { t: 'Пустые рельсы. Соберём молекулу по вагонам' },
      { t: 'Азотистое основание — <b>аденин</b>', big: 'А', eq: 'аденин' },
      { t: 'Углевод — <b>рибоза</b>', big: 'А + Р', eq: 'аденин и рибоза' },
      { t: 'Первый остаток фосфорной кислоты', big: 'АМФ', eq: '«моно» — один фосфат' },
      { t: 'Второй фосфат', big: 'АДФ', eq: '«ди» — два фосфата' },
      { t: 'Третий фосфат — молекула готова', big: 'АТФ', eq: '«три» — три фосфата' },
    ],
    facts: () => [['0,04', '% массы клетки'], ['0,2–0,5', '% в мышцах']],
    build({ root, fx }) {
      const rails = group(root)
      for (const z of [-0.6, 0.6]) tube(rails, [V(-8.8, 0.3, z), V(0, 0.3, z), V(8.8, 0.3, z)], 0.1, '#8d88a8', { seg: 60 })
      for (let i = 0; i < 22; i++) put(rails, box(0.36, 0.14, 1.8, 0.05), '#b5774a', -8.4 + i * 0.8, 0.14, 0)
      for (const x of [-4.4, 4.4]) limb(rails, V(x, 0, -3.4), V(x, 5.4, -3.4), 0.12, C.white)
      sign(rails, 'СТАНЦИЯ «АТФ»', 7.2, 0.95, { face: C.yellow, frame: C.red, y: 5.9, z: -3.4 })
      bake(rails)

      const cars = X.map((x, i) => {
        const g = group(root)
        put(g, box(2.35, 0.34, 1.5, 0.12), [C.blue, C.red, C.violet, C.teal, C.orange][i], 0, 0.92, 0)
        const wheels = [-0.72, 0.72].flatMap((wx) => [-0.62, 0.62].map((wz) => {
          const w = group(g, wx, 0.67, wz)
          put(w, cyl(0.3, 0.3, 0.18, 22), CAR, 0, 0, 0, 0.035).rotation.x = Math.PI / 2
          put(w, box(0.4, 0.09, 0.2, 0.03), C.white, 0, 0, 0, 0)
          return w
        }))
        const cargo = i === 0 ? adenine(g) : i === 1 ? ribose(g) : bigPhos(g)
        cargo.position.y = i === 1 ? 2 : 1.92
        return { g, x, wheels, cargo }
      })
      const links = [limb(root, V(-5.1, 1.95, 0), V(-4.2, 1.95, 0), 0.13, C.white), limb(root, V(-2.35, 1.95, 0), V(-0.8, 1.95, 0), 0.13, C.white)]
      const springs = [spring(root, V(0.75, 1.95, 0), V(2.45, 1.95, 0)), spring(root, V(3.95, 1.95, 0), V(5.65, 1.95, 0))]

      return {
        pose(n, k, t) {
          cars.forEach((c, i) => {
            const p = prog(n, k, i + 1)
            c.g.visible = p > 0
            c.g.position.x = c.x + (1 - ease(p)) * (16 - c.x)
            c.wheels.forEach((w) => (w.rotation.z = (c.g.position.x / 0.3)))
            c.cargo.position.y = (i === 1 ? 2 : 1.92) + Math.sin(t * 2.2 + i) * 0.04
          })
          links.forEach((l, i) => (l.visible = prog(n, k, i + 2) > 0.95))
          springs.forEach((s, i) => {
            const p = prog(n, k, i + 4)
            s.g.visible = p > 0.9
            s.g.scale.y = 1 + Math.sin(t * 5 + i * 2) * 0.16
            s.halo.material.opacity = 0.45 + Math.sin(t * 4 + i) * 0.25
          })
        },
        done(n) { if (n === 5) { fx.burst(V(0, 3.4, 0.5), 40, 7, 1.5); fx.burst(V(4.8, 3.4, 0.5), 30, 6, 1.4) } },
        tags(n, k) {
          const list = []
          const at = (i) => n > i || (n === i && k > 0.9)
          if (at(1)) list.push({ id: 'a', html: 'Аденин', p: V(X[0], 2.75, 0), dx: 0, dy: -62 })
          if (at(2)) list.push({ id: 'r', html: 'Рибоза', p: V(X[1], 2.85, 0), dx: 0, dy: -62 })
          if (at(3)) list.push({ id: 'f', html: 'Фосфаты', p: X.slice(2, Math.min(5, n + (k > 0.9 ? 0 : -1))).map((x) => V(x, 2.75, 0)), dx: 0, dy: -62 })
          return list
        },
      }
    },
  })
}
const CAR = '#3a2c55'

// ── 2. макроэргические связи ──
function bonds(ctx) {
  const Y = 4.7
  return slide(ctx, {
    id: 'svyazi', tab: 'Связи', pal: PAL.s40,
    title: 'Где спрятана энергия',
    lead: 'В связях между фосфатами. Они <b>макроэргические</b>.',
    stage: { seed: 3 },
    cam: { t: V(0, 3.2, 0), dist: 40, el: 0.15, phoneFit: 2.15 },
    steps: [
      { t: 'Молекула целая: две богатые энергией связи', big: 'АТФ', eq: 'связь «~» — макроэргическая', btn: 'Отцепить фосфат' },
      { t: 'Присоединяется вода — связь рвётся, выходит энергия', big: 'АДФ', eq: 'АТФ + H₂O → АДФ + H₃PO₄', btn: 'Отцепить ещё один', dur: 2 },
      { t: 'Уходит и второй фосфат', big: 'АМФ', eq: 'АДФ + H₂O → АМФ + H₃PO₄', btn: 'Зарядить обратно', dur: 2 },
      { t: 'Фосфаты вернулись: энергия снова запасена', big: 'АТФ', eq: 'это фосфорилирование', dur: 1.8 },
    ],
    facts: () => [['30,6', 'кДж/моль'], ['~', 'знак Липмана']],
    build({ root, fx }) {
      const stand = group(root)
      put(stand, cyl(1.1, 1.35, 0.5, 40), C.violet, -3.9, 0.25, 0)
      limb(stand, V(-3.9, 0.4, -0.3), V(-3.9, Y - 0.8, -0.3), 0.2, C.white)
      pad(stand, 6.6, 1.2, 1.05)
      pad(stand, 3.5, 2.6, 1.05)
      // лампа-энергия
      put(stand, cyl(0.16, 0.22, 1.5, 16), C.white, -0.4, 0.75, 2.2)
      put(stand, cyl(0.46, 0.4, 0.4, 24), '#8d88a8', -0.4, 1.65, 2.2)
      bake(stand)
      const bulb = put(root, ball(0.72), new THREE.MeshBasicMaterial({ color: '#ffffff' }), -0.4, 2.5, 2.2, 0.05)
      const shine = glow(root, '#ffd23f', 5, -0.4, 2.5, 2.2, 0)

      adenine(root).position.set(-6.1, Y, 0)
      ribose(root, 0.9).position.set(-3.7, Y + 0.05, 0)
      limb(root, V(-5.1, Y, 0), V(-4.45, Y, 0), 0.13, C.white)
      limb(root, V(-2.9, Y, 0), V(-2, Y, 0), 0.13, C.white)
      const p1 = bigPhos(root)
      p1.position.set(-1.3, Y, 0)
      const home = [V(1.4, Y, 0), V(4.1, Y, 0)]
      const away = [V(3.5, 1.05, 2.6), V(6.6, 1.05, 1.2)]
      const ps = [bigPhos(root), bigPhos(root)]
      const springs = [spring(root, V(-0.55, Y, 0), V(0.65, Y, 0)), spring(root, V(2.15, Y, 0), V(3.35, Y, 0))]
      const water = drop(root)
      const bolt = glow(root, '#fff2a8', 1, 0, Y, 0.6, 0)

      return {
        pose(n, k, t) {
          // какие фосфаты оторваны: 2-й (дальний) на шаге 1, 1-й на шаге 2, на шаге 3 вернулись
          const off = [
            n === 2 ? span(k, 0.35, 1) : n === 3 ? 1 - span(k, 0, 0.7) : 0,
            n === 1 ? span(k, 0.35, 1) : n === 2 ? 1 : n === 3 ? 1 - span(k, 0.2, 0.9) : 0,
          ]
          ps.forEach((p, i) => {
            hop(p, home[i], away[i], off[i], 1.2)
            p.position.y += off[i] < 0.01 ? Math.sin(t * 2 + i) * 0.05 : 0
          })
          p1.position.y = Y + Math.sin(t * 2 - 1) * 0.05
          springs.forEach((s, i) => {
            s.g.visible = off[i] < 0.02
            s.g.scale.y = 1 + Math.sin(t * 5 + i * 2) * 0.18
          })
          const w = n === 1 || n === 2 ? span(k, 0, 0.35) : 0
          const cut = n === 2 ? 0.05 : 2.75
          water.visible = w > 0 && w < 1
          hop(water, V(7, 9, 1), V(cut, Y + 0.3, 0.9), w, 0)
          const flash = n === 1 || n === 2 ? span(k, 0.35, 0.75) : 0
          bolt.position.x = cut
          bolt.scale.setScalar(1 + flash * 5)
          bolt.material.opacity = flash > 0 ? 1 - flash : 0
          // лампа горит, пока энергия на свободе
          const lit = n === 1 || n === 2 ? span(k, 0.4, 0.7) : n === 3 ? 1 - k : 0
          bulb.material.color.set('#e8e6f2').lerp(new THREE.Color('#ffd23f'), lit)
          shine.material.opacity = lit * (0.75 + Math.sin(t * 8) * 0.1)
          if (n > 0 && n < 3 && k > 0.35 && k < 0.42) fx.burst(V(cut, Y, 0.6), 4, 6, 1)
        },
        done(n) { if (n === 3) fx.burst(V(1.4, Y + 0.8, 0.5), 36, 6, 1.4) },
        tags(n) {
          const list = []
          if (n === 0) list.push({ id: 'ar', html: 'Аденин и рибоза', p: V(-5, Y - 0.9, 0), dx: -10, dy: 70, wide: true })
          if (n === 0) list.push({ id: 'm', html: 'Макроэргические связи', p: [V(0.05, Y + 0.25, 0), V(2.75, Y + 0.25, 0)], dx: 0, dy: -105 })
          if (n === 1 || n === 2) list.push({ id: 'e', html: 'Энергия вышла<small>около 30,6 кДж/моль</small>', p: V(-0.4, 3.1, 2.2), dx: -150, dy: 20 })
          if (n === 1 || n === 2) list.push({ id: 'h', cls: 'blue', html: 'Остаток H₃PO₄', p: V(6.6, 0.8, 1.4), dx: 20, dy: 78, wide: true })
          return list
        },
      }
    },
  })
}

// ── 3. куда уходит энергия ──
function spend(ctx) {
  const SPOTS = [[-7.7, -2.2], [-5.2, 2.2], [-2.5, 5], [2.5, 5], [5.2, 2.2], [7.7, -2.2]]
  const NAMES = ['Мышцы', 'Сердце', 'Нервы', 'Синтез', 'Перенос', 'Тепло']
  const TEXT = [
    'Приводит в действие <b>мышцы</b> и двигает клетки',
    'Заставляет непрерывно биться <b>сердце</b>',
    'Создаёт электрические импульсы в <b>нервных клетках</b>',
    'Идёт на <b>синтез</b> органических веществ',
    '<b>Переносит</b> вещества в клетку и из клетки',
    '<b>Согревает</b> наше тело',
  ]
  return slide(ctx, {
    id: 'trata', tab: 'Куда уходит', pal: PAL.s40,
    title: 'Куда уходит энергия',
    lead: 'Подключайте потребителей к аккумулятору.',
    btn: 'Подключить →',
    choices: NAMES,
    stage: { seed: 4, r: 10, front: false },
    cam: { t: V(0, 2.2, 0.6), dist: 42, el: 0.34, phoneFit: 2.2 },
    steps: [
      { t: 'АТФ — универсальный источник энергии', big: 'АТФ', eq: 'один аккумулятор на всё' },
      ...TEXT.map((t, i) => ({ t, k: NAMES[i], big: 'АТФ → АДФ', eq: NAMES[i].toLowerCase(), dur: 0.9 })),
      { t: 'Запаса хватает ненадолго, поэтому АТФ делают без остановки', k: 'Главное', big: 'АДФ ⇄ АТФ', eq: 'круговорот не прекращается', btn: 'Дальше →' },
    ],
    facts: (n) => (n === 7 ? [['20–30', 'сокращений — весь запас мышцы']] : []),
    build({ root }) {
      const tower = group(root, 0, 0, -1.2)
      pad(tower, 0, 0, 1.8, C.violet, 0.3)
      battery(tower, 0, 0.28, 0, 2.5)
      bake(tower)
      const aura = glow(tower, '#ffd23f', 8, 0, 2.2, -0.6, 0.45)
      const loop = group(root, 0, 2.2, -1.2)
      const arcA = group(loop)
      for (const turn of [0, Math.PI]) {
        const part = group(arcA)
        part.rotation.z = turn
        put(part, torus(2.35, 0.13, 40, 2.4), turn ? C.teal : C.orange)
        const head = put(part, cone(0.34, 0.6, 16), turn ? C.teal : C.orange, Math.cos(2.4) * 2.35, Math.sin(2.4) * 2.35, 0)
        head.rotation.z = 2.4
      }

      const units = SPOTS.map(([x, z], i) => {
        const g = group(root, x, 0, z)
        pad(g, 0, 0, 1.35, C.white, 0.2)
        const path = [V(x * 0.12, 0.35, -1.2 + (z + 1.2) * 0.12), V(x * 0.55, 0.35, -1.2 + (z + 1.2) * 0.55), V(x * 0.86, 0.35, -1.2 + (z + 1.2) * 0.86)]
        const wire = tube(root, path, 0.09, '#5b5278', { seg: 30 })
        const flow = runners(root, path.map((p) => p.clone().add(V(0, 0.12, 0))), { n: 5, size: 0.9 })
        return { g, flow, live: consumer(g, i), wire }
      })
      let clock = units.map(() => 0)
      return {
        pose(n, k, t, dt) {
          units.forEach((u, i) => {
            const on = prog(n, k, i + 1)
            clock[i] += dt * on
            u.flow(t, on, 0.7)
            u.live(clock[i], on)
            u.g.position.y = on > 0 && on < 1 ? Math.sin(on * Math.PI) * 0.5 : 0
          })
          aura.material.opacity = 0.4 + Math.sin(t * 2.5) * 0.15
          const c = prog(n, k, 7)
          loop.visible = c > 0
          loop.scale.setScalar(Math.max(0.001, back(c)))
          arcA.rotation.z = -t * 1.4
        },
        tags(n) {
          const list = []
          SPOTS.forEach(([x, z], i) => {
            if (n === i + 1) list.push({ id: `u${i}`, html: NAMES[i], p: V(x, 0.2, z + 1.3), dx: 0, dy: 34 })
          })
          return list
        },
      }
    },
  })
}

// маленькие модели потребителей; возвращают функцию движения (t — своё время, on — включён ли)
function consumer(g, i) {
  if (i === 0) {
    // рука с бицепсом
    limb(g, V(-0.8, 0.8, 0), V(0.2, 0.8, 0), 0.34, C.skin)
    const biceps = put(g, ball(0.46), C.skin, -0.3, 1.1, 0)
    const fore = group(g, 0.35, 0.8, 0)
    limb(fore, V(0, 0, 0), V(0.25, 1.15, 0), 0.28, C.skin)
    put(fore, ball(0.38), C.skin, 0.29, 1.45, 0)
    put(g, box(0.5, 0.9, 0.8, 0.2), C.red, -1, 0.8, 0)
    return (t) => {
      const s = (Math.sin(t * 5) + 1) / 2
      fore.rotation.z = -0.55 + s * 0.8
      biceps.scale.set(1 + s * 0.15, 0.8 + s * 0.5, 1)
    }
  }
  if (i === 1) {
    const s = new THREE.Shape()
    s.moveTo(0, -0.9)
    s.bezierCurveTo(-1.5, 0.1, -1, 1.2, 0, 0.55)
    s.bezierCurveTo(1, 1.2, 1.5, 0.1, 0, -0.9)
    const geo = new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelSize: 0.16, bevelThickness: 0.16, bevelSegments: 4 })
    const heart = group(g, 0, 1.45, -0.15)
    put(heart, geo, C.red, 0, 0, 0)
    return (t, on) => heart.scale.setScalar(1 + on * Math.max(0, Math.sin(t * 7)) * 0.2)
  }
  if (i === 2) {
    // нейрон: тело, отростки, аксон с бегущим импульсом
    put(g, ball(0.55), C.violet, -0.7, 1.25, 0)
    put(g, ball(0.2), C.pink, -0.7, 1.25, 0.46)
    for (const a of [1.5, 2.4, 3.3, 4.2]) limb(g, V(-0.7, 1.25, 0), V(-0.7 + Math.cos(a) * 0.95, 1.25 + Math.sin(a) * 0.9, 0), 0.09, C.violet)
    const path = [V(-0.2, 1.25, 0), V(0.35, 1.55, 0), V(0.8, 1.15, 0), V(1.25, 1.35, 0)]
    tube(g, path, 0.13, C.violet, { seg: 30 })
    put(g, ball(0.25), C.pink, 1.3, 1.36, 0)
    const spike = runners(g, path.map((p) => p.clone().add(V(0, 0, 0.2))), { n: 2, size: 1.1, color: '#fff2a8' })
    return (t, on) => spike(t, on, 1.1)
  }
  if (i === 3) {
    // цепочка из кирпичиков растёт
    const beads = Array.from({ length: 6 }, (_, j) => put(g, ball(0.3), [C.teal, C.orange, C.pink, C.blue, C.yellow, C.red][j], -1 + j * 0.4, 0.9 + Math.sin(j * 1.4) * 0.45, 0))
    return (t, on) => beads.forEach((b, j) => {
      const m = on ? (t * 2) % 8 : 2
      b.scale.setScalar(Math.max(0.001, Math.min(1, m - j + 1)))
    })
  }
  if (i === 4) {
    // мембрана с насосом
    for (let j = 0; j < 4; j++) {
      const x = j < 2 ? -1.05 + j * 0.4 : 0.65 + (j - 2) * 0.4
      put(g, ball(0.2), C.orange, x, 1.35, 0)
      put(g, ball(0.2), C.orange, x, 0.75, 0)
    }
    for (const x of [-0.32, 0.32]) put(g, box(0.34, 1.35, 0.6, 0.16), C.teal, x, 1.05, 0)
    const cargo = [0, 1].map(() => put(g, ball(0.17), C.yellow))
    return (t, on) => cargo.forEach((c, j) => {
      const u = ((on ? t * 0.7 : 0) + j * 0.5) % 1
      c.position.set(0, 2.3 - u * 1.9, 0.3)
    })
  }
  // термометр
  put(g, cyl(0.3, 0.3, 2, 24), C.white, 0, 1.35, 0)
  put(g, ball(0.52), C.red, 0, 0.62, 0)
  const level = put(g, cyl(0.16, 0.16, 1, 16), C.red, 0, 1, 0.24, 0)
  const warm = glow(g, '#ff8a3d', 3.6, 0, 1.3, -0.4, 0)
  return (t, on) => {
    const h = 0.35 + on * (1 + Math.sin(t * 2) * 0.12)
    level.scale.y = h
    level.position.y = 0.8 + h / 2
    warm.material.opacity = on * (0.45 + Math.sin(t * 5) * 0.2)
  }
}

export default function s40(ctx) {
  return { id: 's40', nav: '§40', short: 'АТФ', num: '§40 · аккумулятор клетки', title: 'АТФ', views: [build(ctx), bonds(ctx), spend(ctx)] }
}
