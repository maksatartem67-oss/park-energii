// §46 · строение митохондрии и дыхание (стр. 190–192, рис. 105; стр. 176 и 178).
import * as THREE from 'three'
import { V, C, INK, put, box, ball, cyl, cone, torus, capsule, group, limb, tube, sign, label, battery, ease, back } from '../kit.js'
import { slide, prog, span, PAL } from '../slide.js'
import { atom, crate, flat, drop, phos } from '../parts.js'
import { glow, bake } from '../scenery.js'

const damp = (dt, s = 4) => 1 - Math.exp(-dt * s)
const lerp = THREE.MathUtils.lerp
// точка на ломаной: каждый отрезок занимает равную долю времени
function along(points, p, out) {
  const n = points.length - 1
  const i = Math.min(n - 1, Math.floor(p * n))
  return out.lerpVectors(points[i], points[i + 1], ease(Math.min(1, p * n - i)))
}

// двойной слой мембраны: шарики-головки и хвостики внутрь
function bilayer(parent, { from, to, at, upright = false, gaps = [], head = C.pink, h = 1.2, depth = [0, -0.55] }) {
  const g = group(parent)
  for (let s = from; s <= to + 0.001; s += 0.42) {
    if (gaps.some(([a, b]) => s > a && s < b)) continue
    for (const z of depth) {
      for (const side of [-1, 1]) {
        const a = at + side * h / 2, b = at + side * h * 0.2
        put(g, ball(0.21, 14, 10), head, upright ? a : s, upright ? s : a, z, 0.03)
        const tail = put(g, capsule(0.055, h * 0.22), '#ffe7c2', upright ? b : s, upright ? s : b, z, 0.02)
        if (upright) tail.rotation.z = Math.PI / 2
      }
    }
  }
  return bake(g)
}

// табличка с буквами на передней грани белка
function face(parent, text, size, x, y, z) {
  const s = sign(parent, text, size, size * 0.62, { face: C.white, frame: INK, x, y, z })
  s.scale.z = 0.4
  return s
}

// АТФ-синтаза: основание и ножка крутятся, головка смотрит в матрикс
function synthase(parent, x, y, z) {
  const rotor = group(parent, x, y, z)
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2
    put(rotor, capsule(0.2, 0.95), i % 2 ? C.violet : '#a58bff', Math.cos(a) * 0.62, 0, Math.sin(a) * 0.62, 0.03)
  }
  put(rotor, cyl(0.24, 0.24, 2.1, 20), C.yellow, 0, -1.4, 0)
  put(rotor, box(0.42, 0.34, 0.3, 0.1), C.red, 0.34, -1.35, 0, 0.03)
  const head = group(parent, x, y - 2.55, z)
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3
    put(head, ball(0.55), i % 2 ? C.orange : C.pink, Math.cos(a) * 0.6, 0, Math.sin(a) * 0.6)
  }
  put(head, ball(0.36), C.cream, 0, -0.35, 0)
  tube(head, [V(-0.7, 2.4, -0.55), V(-1.45, 1.5, -0.2), V(-1.4, 0.5, 0), V(-0.9, 0.05, 0.1)], 0.1, C.teal, { seg: 40 })
  return { rotor, head, home: head.position.clone() }
}

const proton = (parent, r = 0.27) => atom(parent, 'H⁺', C.sky, r, INK)

// ── митохондрии там, где нужны ──
function places(ctx) {
  const N = 14
  return slide(ctx, {
    id: 'mesta', tab: 'Где стоят', pal: PAL.s46,
    title: 'Где нужно — там и стоят',
    lead: 'Митохондрия — подвижный органоид.',
    btn: 'Дальше →',
    choices: ['Деление', 'Мышца', 'Эпителий', 'Жир'],
    stage: { seed: 20, front: false, far: false },
    cam: { t: V(0, 3.3, 0), dist: 38, el: 0.15, phoneFit: 2.15 },
    steps: [
      { t: 'Они не приклеены: в клетке печени свободно <b>плавают</b>', big: '↔', eq: 'подвижны' },
      { t: 'При делении собираются у ядра, в метафазе <b>окружают хромосомы</b>', k: 'Деление', big: 'митоз', eq: 'после деления — к центру клетки' },
      { t: 'В мышце лежат <b>вдоль миофибрилл</b> — прямо у места работы', k: 'Мышца', big: 'мышца', eq: 'АТФ под рукой' },
      { t: 'В эпителии стоят <b>по пути секрета</b>: на него нужна АТФ', k: 'Эпителий', big: 'секрет', eq: 'клетка вырабатывает вещество' },
      { t: 'Скапливаются <b>у капель жира</b> — это их топливо', k: 'Жир', big: 'жир', eq: '«метаболическое топливо»' },
      { t: 'Митохондрия там, где <b>нужна АТФ</b> или есть топливо', k: 'Вывод', big: 'АТФ', eq: 'ближе к делу' },
    ],
    build({ root, fx }) {
      const stand = group(root)
      put(stand, cyl(2.2, 2.7, 0.55, 48), C.violet, 0, 0.27, -0.6)
      bake(stand)
      const cell = group(root, 0, 3.7, 0)
      const skin = new THREE.Mesh(new THREE.SphereGeometry(3.35, 48, 36), new THREE.MeshBasicMaterial({ color: '#cfe9ff', transparent: true, opacity: 0.3, depthWrite: false }))
      skin.scale.set(1.5, 1, 0.5)
      cell.add(skin)
      put(cell, torus(3.35, 0.14, 120), C.sky, 0, 0, 0, 0.04).scale.set(1.5, 1, 1)

      const nucleus = group(cell, 0, 0, -0.3)
      put(nucleus, ball(1), C.violet)
      put(nucleus, ball(0.34), C.pink, 0.25, 0.2, 0.9, 0.03)
      const chromosomes = group(cell)
      for (let i = 0; i < 4; i++) {
        const x = group(chromosomes, 0, -1.35 + i * 0.9, 0.4)
        for (const a of [-0.6, 0.6]) put(x, capsule(0.12, 0.62), C.blue, 0, 0, 0, 0.03).rotation.z = Math.PI / 2 + a
      }
      const muscle = group(cell)
      for (const y of [-1.3, 0, 1.3]) {
        put(muscle, capsule(0.2, 6.6), C.red, 0, y, 0.3).rotation.z = Math.PI / 2
        for (let i = 0; i < 9; i++) put(muscle, torus(0.2, 0.05, 24), C.cream, -3.2 + i * 0.8, y, 0.3, 0.02).rotation.y = Math.PI / 2
      }
      bake(muscle)
      const secret = group(cell)
      const drops = Array.from({ length: 7 }, () => put(secret, ball(0.27, 16, 12), C.teal, 0, 0, 0.5, 0.03))
      const fat = group(cell, 1.5, 0, 0.1)
      put(fat, ball(1.35), '#ffd23f')
      put(fat, ball(0.26), C.cream, -0.55, 0.65, 1.1, 0)

      const spread = (j) => {
        const a = j * 2.399, d = 0.46 + 0.54 * Math.sqrt((j + 0.5) / N)
        return [Math.cos(a) * d * 4.2, Math.sin(a) * d * 2.55, a]
      }
      const rows = [[-3, 0.65], [-1, 0.65], [1, 0.65], [3, 0.65], [-3, -0.65], [-1, -0.65], [1, -0.65], [3, -0.65], [-2, 1.95], [0, 1.95], [2, 1.95], [-2, -1.95], [0, -1.95], [2, -1.95]]
      const spot = (n, j) => {
        const a = (j / N) * Math.PI * 2
        if (n === 1) return [Math.cos(a) * 2.2, Math.sin(a) * 2.45, a + Math.PI / 2]
        if (n === 2) return [rows[j][0], rows[j][1], 0]
        if (n === 3) return [j < 7 ? -1.15 : 1.15, -2.1 + (j % 7) * 0.7, Math.PI / 2 + (j % 2 ? 0.15 : -0.15)]
        if (n === 4) return [1.5 + Math.cos(a) * 2.05, Math.sin(a) * 2.05, a + Math.PI / 2]
        return spread(j)
      }
      const mitos = Array.from({ length: N }, (_, j) => {
        const g = group(cell, ...spread(j).slice(0, 2), 0.7)
        put(g, capsule(0.22, 0.4), C.orange, 0, 0, 0, 0.03).rotation.z = Math.PI / 2
        put(g, capsule(0.08, 0.34), C.yellow, 0, 0, 0.19, 0).rotation.z = Math.PI / 2
        return g
      })

      const size = { chrom: 0, muscle: 0, secret: 0, fat: 0, nucleus: 1 }
      const grow = (obj, key, to, a) => {
        size[key] = lerp(size[key], to, a)
        obj.visible = size[key] > 0.02
        obj.scale.setScalar(Math.max(0.001, size[key]))
      }
      return {
        pose(n, k, t, dt) {
          const a = damp(dt, 3.5)
          grow(chromosomes, 'chrom', n === 1 ? 1 : 0, a)
          grow(muscle, 'muscle', n === 2 ? 1 : 0, a)
          grow(secret, 'secret', n === 3 ? 1 : 0, a)
          grow(fat, 'fat', n === 4 ? 1 : 0, a)
          grow(nucleus, 'nucleus', n === 1 || n === 2 ? 0 : n === 3 ? 0.72 : 1, a)
          const home = n === 3 ? V(0, -2.35, -0.3) : n === 4 ? V(-2.7, 0, -0.3) : V(0, 0, -0.3)
          nucleus.position.lerp(home, a)
          drops.forEach((d, i) => {
            const u = (t * 0.22 + i / drops.length) % 1
            d.position.set(Math.sin(u * 12 + i) * 0.12, -1.6 + u * 4.4, 0.5)
            d.scale.setScalar(Math.max(0.001, Math.min(1, Math.sin(Math.PI * u) * 3)))
          })
          mitos.forEach((m, j) => {
            const [x, y, rot] = spot(n, j)
            const loose = n === 0 || n === 5 ? 1 : 0.15
            m.position.lerp(V(x + Math.sin(t * 0.7 + j * 2) * 0.22 * loose, y + Math.cos(t * 0.9 + j) * 0.18 * loose, 0.75), a)
            const turn = rot + Math.sin(t * 0.8 + j) * 0.25 * loose
            m.rotation.z += Math.atan2(Math.sin(turn - m.rotation.z), Math.cos(turn - m.rotation.z)) * a
          })
          cell.position.y = 3.7 + Math.sin(t * 1.1) * 0.06
        },
        done(n) { if (n === 5) fx.burst(V(0, 5.5, 1), 32, 6, 1.3) },
        tags(n, k) {
          if (k < 0.7) return []
          const one = {
            0: ['Клетка печени', V(-3.6, 5.9, 0.6), -60, -40],
            1: ['Хромосомы', V(0.3, 4.6, 0.8), 190, -100],
            2: ['Миофибриллы', V(3, 5, 0.6), 60, -100],
            3: ['Путь секрета', V(0, 6.2, 0.8), 170, -50],
            4: ['Капля жира', V(1.5, 3.7, 1.5), -190, 0],
          }[n]
          return one ? [{ id: `t${n}`, html: one[0], p: one[1], dx: one[2], dy: one[3] }] : []
        },
      }
    },
  })
}

// ── кого пускают мембраны ──
function gate(ctx) {
  const OUT = -1.5, IN = 2.5, Y = 3.4, Z = 0.7
  return slide(ctx, {
    id: 'propusk', tab: 'Пропуск', pal: PAL.s46,
    title: 'Строгий вход',
    lead: 'Кто пройдёт через <b>две мембраны</b> митохондрии?',
    btn: 'Следующий гость →',
    choices: ['Сахароза', 'Ионы', 'АТФ', 'НАД·Н'],
    stage: { seed: 21, front: false },
    cam: { t: V(-0.3, 3.1, 0), dist: 35, el: 0.16, phoneFit: 2.25 },
    steps: [
      { t: 'Четыре гостя хотят внутрь. Кого пустят?', btn: 'Первый гость →', big: '2', eq: 'наружная и внутренняя' },
      { t: '<b>Наружную</b> легко проходят вода, сахароза, электролиты — через <b>порины</b>', k: 'Сахароза', big: '2–3 нм', eq: 'поры в наружной мембране', dur: 1.8 },
      { t: '<b>Внутреннюю</b> ионы H⁺, Na⁺, K⁺, Cl⁻, Mg²⁺ не проходят', k: 'Ионы', big: 'стоп', eq: 'готовых отверстий нет', dur: 2.2 },
      { t: '<b>АТФ и АДФ</b> проносит белок-переносчик, на это нужна энергия', k: 'АТФ', big: 'пропуск', eq: 'активный перенос', dur: 2.4 },
      { t: '<b>НАД·Н</b> внутрь не проходит: электроны передаёт <b>«челнок»</b>', k: 'НАД·Н', big: 'e⁻', eq: 'у митохондрии свой запас НАД', dur: 2.8 },
      { t: 'Внутренняя мембрана пускает не всех — значит, по две её стороны можно накопить <b>разные заряды</b>', k: 'Вывод', big: '!', eq: 'это пригодится дальше' },
    ],
    build({ root, fx }) {
      bilayer(root, { from: 0.35, to: 5.8, at: OUT, upright: true, head: C.orange, h: 1, gaps: [[2.7, 4.1]] })
      bilayer(root, { from: 0.35, to: 5.8, at: IN, upright: true, head: C.pink, h: 1, gaps: [[2.6, 4.2], [0.9, 1.95]] })
      const fixed = group(root)
      for (const x of [OUT - 0.45, OUT + 0.45]) put(fixed, torus(0.58, 0.19, 40), C.sky, x, Y, -0.1).rotation.y = Math.PI / 2
      for (const x of [OUT, IN]) put(fixed, box(1.8, 0.3, 1.2, 0.1), C.violet, x, 0.15, -0.28)
      bake(fixed)
      const lips = [-1, 1].map((side) => {
        const g = group(root, IN, Y, -0.1)
        put(g, capsule(0.36, 0.7), C.violet).rotation.z = Math.PI / 2
        return { g, side }
      })
      const shuttle = group(root, IN, 1.42, -0.1)
      put(shuttle, box(1.35, 0.85, 0.9, 0.3), C.teal)
      put(shuttle, torus(0.24, 0.07, 32, Math.PI * 1.5), C.white, 0, 0, 0.5, 0.02)

      const guest = [group(root), group(root), group(root), group(root)]
      for (const [x, y] of [[-0.34, 0], [0.34, 0.14]]) put(guest[0], cyl(0.38, 0.38, 0.3, 6), C.pink, x, y, 0).rotation.x = Math.PI / 2
      for (const [x, y] of [[-0.34, -0.1], [0.28, 0.16], [0.1, -0.36]]) proton(guest[1], 0.3).position.set(x, y, x * 0.1)
      battery(guest[2], 0, -0.46, 0, 0.62)
      crate(guest[3], 'НАД·Н', C.blue, 1.55, 0.72)

      const P = (x, y) => V(x, y, Z)
      const paths = [
        [P(-6, 5.4), P(OUT, Y), P(0.5, 5)],
        [P(-6, 3.9), P(OUT, Y), P(1.35, Y), P(0.4, 2.7)],
        [P(-6, 2.4), P(OUT, Y), P(IN, Y), P(5.3, 4.2)],
        [P(-6, 0.95), P(OUT, Y), P(0.5, 1.4)],
      ]
      const stop = label(root, '✕', 2.2, '#ff3d2e')
      stop.position.set(IN, Y, 1.3)
      const electrons = [0, 1].map(() => atom(root, 'e⁻', C.yellow, 0.23, INK))
      const empty = crate(root, 'НАД⁺', '#9d98bb', 1.5, 0.7)
      const full = crate(root, 'НАД·Н', C.blue, 1.5, 0.7)
      empty.position.set(5, 1.25, 0.3)
      full.position.copy(empty.position)
      const at = V()

      return {
        pose(n, k, t) {
          guest.forEach((g, i) => {
            const p = n === 5 ? 1 : prog(n, k, i + 1)
            along(paths[i], p, at)
            g.position.copy(at)
            g.position.y += Math.sin(t * 2.2 + i * 1.7) * 0.09
            g.rotation.z = Math.sin(t * 1.6 + i) * 0.08
          })
          const p3 = prog(n, k, 3)
          const open = n === 3 ? Math.max(0, 1 - Math.abs(p3 - 0.66) / 0.3) : 0
          lips.forEach(({ g, side }) => (g.position.y = Y + side * (0.38 + open * 0.55)))
          stop.visible = n === 2 && k > 0.6
          stop.scale.setScalar(2.2 * (1 + Math.sin(t * 6) * 0.08))
          const p4 = n === 5 ? 1 : prog(n, k, 4)
          const move = span(p4, 0.55, 1)
          electrons.forEach((e, i) => {
            const q = span(move, i * 0.15, 0.85 + i * 0.15)
            e.visible = q > 0 && q < 1
            along([P(0.7, 1.45), P(IN, 1.42 + (i ? -0.25 : 0.25)), P(4.8, 1.3)], q, e.position)
            e.position.z = 1
          })
          full.visible = move >= 1
          empty.visible = move < 1
          shuttle.rotation.z = Math.sin(move * Math.PI * 4) * 0.12
        },
        done(n) {
          if (n === 3) fx.burst(V(5.3, 4.4, 1), 20, 4, 1)
          if (n === 4) fx.burst(V(5, 1.8, 1), 20, 4, 1)
        },
        tags(n, k) {
          const list = [
            { id: 'out', html: 'Наружная', p: V(OUT, 0.35, 0.6), dx: -20, dy: 48 },
            { id: 'in', cls: 'blue', html: 'Внутренняя', p: V(IN, 0.35, 0.6), dx: 40, dy: 48 },
          ]
          if (n === 0) list.push(
            { id: 'a', wide: true, html: 'Сахароза', p: V(-6.5, 5.4, Z), dx: -90, dy: -30 },
            { id: 'b', wide: true, html: 'АТФ', p: V(-6.4, 2.5, Z), dx: -90, dy: 0 },
          )
          if (n === 1 && k > 0.8) list.push({ id: 'p', html: 'Порин', p: V(OUT, Y + 0.7, 0), dx: -110, dy: -90 })
          if (n === 3 && k > 0.3) list.push({ id: 'c', html: 'Переносчик', p: V(IN, Y + 1, 0), dx: 90, dy: -90 })
          if (n === 4 && k > 0.3) list.push({ id: 's', html: 'Челнок', p: V(IN + 0.5, 1.7, 0.4), dx: 100, dy: -70 })
          return list
        },
      }
    },
  })
}

// ── дыхательная цепь ──
function chain(ctx) {
  const X = [-4.2, -0.4, 4]
  return slide(ctx, {
    id: 'cep', tab: 'Горки', pal: PAL.s46,
    title: 'Горки для электронов',
    lead: '<b>Дыхательная цепь</b> — переносчики на внутренней мембране.',
    stage: { seed: 22, front: false, far: false },
    cam: { t: V(0, 3.05, 0), dist: 35.5, el: 0.15, phoneFit: 2.2 },
    facts: (n) => (n === 6 ? [['15 000', 'ансамблей в митохондрии печени'], ['100 000', 'в мышце крыла насекомого']] : []),
    steps: [
      { t: 'Водород из цикла Кребса привозят переносчики. Что дальше?', btn: 'Пустить электроны' },
      { t: '<b>НАД·Н</b> отдаёт электроны первому комплексу: <b>FMN</b> и <b>FeS</b>', big: 'I', eq: 'порция энергии: H⁺ наружу', dur: 2.4 },
      { t: 'Дальше <b>цитохромы</b> b и c₁, затем маленький цитохром c', big: 'III', eq: 'ещё порция: H⁺ наружу', dur: 2.4 },
      { t: 'Последний комплекс (цитохромы a и медь) отдаёт электроны <b>кислороду</b>', big: 'IV', eq: 'получается вода', dur: 2.4 },
      { t: 'Энергия выходит не взрывом, а <b>порциями</b>. Это <b>клеточное дыхание</b>', big: '30,6', eq: 'кДж: три порции, по одной на АТФ' },
      { t: 'H⁺ — снаружи, электроны — внутри: на мембране <b>разность потенциалов</b>', big: '+ | −', eq: 'энергия запасена, как вода за плотиной' },
      { t: 'Переносчики собраны в <b>ансамбли</b>. Это 30–40 % всего белка мембраны', big: '≤ 20 нм', eq: 'между ансамблями' },
    ],
    build({ root, fx }) {
      bilayer(root, { from: -6.9, to: 6.9, at: 3, h: 1.25, depth: [-1.2, -1.75], gaps: [[-5.2, -3.2], [-1.5, 0.7], [3.1, 4.9]] })
      const proteins = group(root)
      put(proteins, box(1.85, 2.2, 1.4, 0.7), C.yellow, X[0], 3, -1.45)
      put(proteins, box(2, 2.2, 1.4, 0.7), C.orange, X[1], 3, -1.45)
      put(proteins, box(1.65, 2.35, 1.4, 0.7), C.pink, X[2], 3, -1.45)
      put(proteins, ball(0.55), C.coral, 1.95, 3.85, -0.9)
      face(proteins, 'I', 1, X[0], 2.65, -0.72)
      face(proteins, 'III', 1, X[1], 2.35, -0.72)
      face(proteins, 'IV', 1, X[2], 3.5, -0.72)
      label(group(proteins, 1.95, 3.85, -0.3), 'c', 1.5, INK)

      // горка: чем ниже, тем меньше энергии у электрона
      const pts = [[-7, 5.55], [-5.6, 5.3], [-4.2, 4.5], [-2.8, 4.2], [-1.6, 4], [-0.4, 3.2], [0.8, 2.9], [2.6, 2.75], [4, 1.95], [5.1, 1.5], [6.1, 1.42]].map(([x, y]) => V(x, y, 0.45))
      const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal')
      const rail = group(root)
      for (const dz of [-0.24, 0.24]) tube(rail, curve.getPoints(80).map((p) => p.clone().add(V(0, 0, dz))), 0.075, C.red, { seg: 160 })
      for (let i = 0; i <= 38; i++) {
        const p = curve.getPointAt(i / 38), d = curve.getTangentAt(i / 38)
        put(rail, box(0.13, 0.07, 0.66, 0.03), C.white, p.x, p.y - 0.07, p.z, 0.02).rotation.z = Math.atan2(d.y, d.x)
      }
      for (const [x, y] of [[-6.6, 5.4], [-2.5, 4], [1.9, 2.75], [5.9, 1.36]]) limb(rail, V(x, 0, 0.45), V(x, y, 0.45), 0.08, C.white, 0.03)
      bake(rail)
      const uAt = (x) => {
        let best = 0, gap = 99
        for (let u = 0; u <= 1; u += 0.004) {
          const d = Math.abs(curve.getPointAt(u).x - x)
          if (d < gap) { gap = d; best = u }
        }
        return best
      }
      const stops = [0.03, uAt(X[0]), uAt(X[1]), uAt(5.7)]

      const carts = [0, 1, 2].map(() => {
        const g = group(root)
        put(g, box(0.95, 0.34, 0.6, 0.14), C.violet, 0, 0.18, 0)
        for (const x of [-0.24, 0.24]) atom(g, 'e⁻', C.yellow, 0.26, INK).position.set(x, 0.56, 0)
        return g
      })
      const place = (g, u) => {
        const p = curve.getPointAt(u), d = curve.getTangentAt(u)
        g.position.copy(p)
        g.rotation.z = Math.atan2(d.y, d.x)
      }

      // протоны качаются из матрикса наружу
      const protons = X.flatMap((x, i) => [0, 1, 2, 3].map((j) => {
        const g = proton(root, 0.25)
        return { g, i, j, from: V(x - 0.2 + j * 0.13, 1.35, -0.7), mid: V(x, 3, -0.55), to: V(x - 1.05 + j * 0.7, 5.05 + (j % 2) * 0.75, -1.4) }
      }))
      const portions = X.map((x) => sign(root, '30,6 кДж', 1.75, 0.5, { face: C.yellow, frame: C.red, x, y: 0.75, z: 1.5 }))
      const glows = X.map((x) => glow(root, '#ffe27a', 4.5, x, 3.2, 0.2, 0))
      const oxygen = group(root, 6.95, 2.25, 0.6)
      put(oxygen, ball(0.6), C.sky)
      label(oxygen, 'O₂', 1.3)
      const water = drop(root, 'H₂O', 0.55)
      water.position.set(6.9, 1, 1)
      const charges = [
        ...[-6, -2.3, 1.5, 5.7].map((x) => { const g = atom(root, '+', C.red, 0.3); g.position.set(x, 4.75, -0.4); return g }),
        ...[-6, -2.4, 1.6].map((x) => { const g = atom(root, '−', C.blue, 0.3); g.position.set(x, 1.55, -0.4); return g }),
      ]

      return {
        pose(n, k, t) {
          // тележка проезжает по комплексам
          let u = stops[0]
          for (let i = 1; i <= 3; i++) u = lerp(u, stops[i], ease(span(prog(n, k, i), 0, 0.65)))
          const loop = n >= 4
          carts.forEach((c, i) => {
            c.visible = loop || i === 0
            place(c, loop ? (t * 0.13 + i / 3) % 1 : u)
          })
          protons.forEach(({ g, i, j, from, mid, to }) => {
            const q = span(prog(n, k, i + 1), 0.5 + j * 0.07, 0.79 + j * 0.07)
            along([from, mid, to], q, g.position)
            if (q === 1) g.position.y += Math.sin(t * 2 + i * 3 + j) * 0.12
            g.visible = q > 0
          })
          glows.forEach((s, i) => {
            const q = prog(n, k, i + 1)
            const flash = n === i + 1 ? Math.max(0, 1 - Math.abs(q - 0.68) / 0.3) : 0
            s.material.opacity = flash + (n === 4 ? 0.35 + Math.sin(t * 4 - i * 1.6) * 0.3 : 0)
          })
          portions.forEach((s, i) => {
            const q = span(prog(n, k, 4), i * 0.22, 0.55 + i * 0.22)
            s.visible = n === 4 && q > 0
            s.scale.setScalar(Math.max(0.001, back(q)))
          })
          const done = span(prog(n, k, 3), 0.65, 0.85)
          oxygen.visible = done < 1
          oxygen.scale.setScalar(Math.max(0.001, 1 - done))
          oxygen.position.y = 2.25 + Math.sin(t * 2) * 0.12
          water.visible = done > 0
          water.scale.setScalar(Math.max(0.001, back(done)))
          charges.forEach((c, i) => {
            const q = span(prog(n, k, 5), i * 0.07, 0.45 + i * 0.07)
            c.visible = q > 0
            c.scale.setScalar(Math.max(0.001, back(q) * (1 + Math.sin(t * 3 + i) * 0.06)))
          })
        },
        done(n) { if (n === 3) fx.burst(V(6.9, 1.8, 1), 24, 4, 1.1) },
        tags(n, k) {
          if (n === 0) return [
            { id: 'h', html: 'Вход: НАД·Н', p: V(-6.8, 6.2, 0.45), dx: -40, dy: -52 },
            { id: 'm', cls: 'blue', html: 'Внутренняя мембрана', p: V(2.4, 3.6, -1.2), dx: 70, dy: -120 },
          ]
          if (k < 0.65) return []
          if (n === 1) return [{ id: 'a', html: 'FMN → FeS', p: V(X[0], 1.95, -0.7), dx: 0, dy: 84 }]
          if (n === 2) return [{ id: 'b', html: 'b → c₁ → c', p: V(X[1], 1.95, -0.7), dx: 0, dy: 90 }]
          if (n === 3) return [{ id: 'c', html: 'Цитохромы a, Cu', p: V(X[2], 4.1, -0.7), dx: 40, dy: -100 }]
          if (n === 5) return [
            { id: 'o', html: 'Между мембранами', p: V(-2.4, 5.4, -1.4), dx: -30, dy: -70 },
            { id: 'i', cls: 'blue', html: 'Матрикс', p: V(1.6, 1.2, -0.4), dx: 40, dy: 76 },
          ]
          return []
        },
      }
    },
  })
}

// термометр или столбик напряжения
function gauge(parent, x, z, color) {
  const g = group(parent, x, 0, z)
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 2.5, 24, 1, true), new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.38, depthWrite: false }))
  glass.position.y = 1.65
  g.add(glass)
  put(g, torus(0.31, 0.06, 32), C.white, 0, 2.9, 0, 0.025).rotation.x = Math.PI / 2
  put(g, ball(0.48), color, 0, 0.45, 0)
  const fill = put(g, cyl(0.2, 0.2, 1, 16), color, 0, 1, 0, 0)
  return { g, set(v) { fill.scale.y = Math.max(0.01, v * 2.2); fill.position.y = 0.65 + (v * 2.2) / 2 } }
}

// ── АТФ-синтаза ──
function turbine(ctx) {
  return slide(ctx, {
    id: 'sintaza', tab: 'Карусель', pal: PAL.s46,
    title: 'Карусель, делающая АТФ',
    lead: '<b>АТФ-синтаза</b> прошивает внутреннюю мембрану насквозь.',
    stage: { seed: 23, front: false },
    cam: { t: V(0, 3.3, 0), dist: 38, el: 0.15, phoneFit: 2.05 },
    steps: [
      { t: 'Три части: <b>основание</b> в мембране, <b>ножка</b> и <b>головка</b>', big: '284 000', eq: 'молекулярная масса', btn: 'Накопить H⁺' },
      { t: 'H⁺ копятся снаружи, пока разность не дойдёт до <b>200 мВ</b>', big: '200 мВ', eq: 'пора!', btn: 'Открыть канал', dur: 2.2 },
      { t: 'H⁺ протискиваются через канал — и «карусель» крутится', big: 'H⁺ ↓', eq: 'из межмембранного пространства в матрикс' },
      { t: 'В головке из <b>АДФ и фосфата</b> собирается <b>АТФ</b>', big: 'АТФ', eq: 'АДФ + Ф → АТФ', btn: 'Снять головку' },
      { t: 'Опыт: без головок дыхание идёт, а <b>АТФ не образуется</b>', k: 'Опыт', big: '0', eq: 'дыхание и синтез разобщены', btn: 'Вернуть головку' },
      { t: 'Головку вернули на место — синтез <b>восстановился</b>', k: 'Опыт', big: 'АТФ', eq: 'дыхание и синтез снова вместе' },
    ],
    build({ root, fx }) {
      bilayer(root, { from: -6.7, to: 6.7, at: 4.3, h: 1.2, depth: [-0.25, -0.8], gaps: [[-1, 1]] })
      const s = synthase(root, 0, 4.3, -0.15)
      const volt = gauge(root, -5.7, 0.8, C.red)
      sign(root, '200 мВ', 1.5, 0.45, { face: C.yellow, frame: C.red, x: -5.7, y: 3.3, z: 0.8 })

      const pool = Array.from({ length: 22 }, (_, i) => {
        const g = proton(root, 0.24)
        const x = -5.9 + ((i * 7) % 22) * 0.56
        g.userData.home = V(x, 5.35 + ((i * 5) % 7) * 0.2, -0.9 + (i % 4) * 0.35)
        return g
      })
      const stream = Array.from({ length: 7 }, () => proton(root, 0.23))
      const road = [V(1.9, 6.1, 0.3), V(0.7, 5.15, 0.65), V(0.75, 4.2, 0.7), V(0.8, 3.45, 0.7), V(2.3, 2.9, 0.8)]
      const adp = group(root)
      flat(adp, 0.65).position.set(-0.3, -0.45, 0)
      phos(adp, 0.3).position.set(0.5, 0.05, 0.1)
      const atp = group(root)
      battery(atp, 0, -0.5, 0, 0.72)
      const stock = [0, 1, 2].map((i) => battery(root, 3.7 + i * 0.95, 0, 1.7, 0.7))
      let angle = 0
      const at = V()

      return {
        pose(n, k, t, dt) {
          const full = prog(n, k, 1)
          volt.set(n === 0 ? 0.18 : n === 1 ? lerp(0.18, 1, ease(k)) : 0.78 + Math.sin(t * 3) * 0.06)
          pool.forEach((g, i) => {
            const q = i < 5 ? 1 : span(full, ((i - 5) / 17) * 0.8, ((i - 5) / 17) * 0.8 + 0.2)
            g.visible = q > 0
            g.scale.setScalar(Math.max(0.001, back(q)))
            g.position.copy(g.userData.home)
            g.position.x += Math.sin(t * 1.3 + i) * 0.14
            g.position.y += Math.cos(t * 1.7 + i * 2) * 0.1
          })
          const flow = prog(n, k, 2)
          stream.forEach((g, i) => {
            const u = (t * 0.45 + i / stream.length) % 1
            g.visible = flow > 0.15
            along(road, u, g.position)
            g.scale.setScalar(Math.max(0.001, Math.min(1, Math.sin(Math.PI * u) * 3)))
          })
          angle += dt * 3.4 * flow
          s.rotor.rotation.y = angle
          const off = n === 4
          s.head.position.lerp(off ? V(-2.7, 1.15, 2) : s.home, damp(dt, 4))
          s.head.rotation.z = lerp(s.head.rotation.z, off ? 0.35 : 0, damp(dt, 4))
          const making = n === 3 || n === 5
          const u = (t * 0.5) % 1
          adp.visible = (making && u < 0.5 && k > 0.3) || off
          if (off) adp.position.set(2.5, 1.3 + Math.sin(t * 2) * 0.12, 1)
          else adp.position.copy(at.lerpVectors(V(-3.6, 1.1, 1.3), V(-0.8, 1.75, 0.8), ease(u / 0.5)))
          atp.visible = making && u > 0.55 && k > 0.3
          atp.position.lerpVectors(V(1, 1.75, 0.8), V(3.4, 1.1, 1.6), ease(span(u, 0.55, 1)))
          stock.forEach((b, i) => {
            const q = n >= 3 ? span(prog(n, k, 3), 0.35 + i * 0.2, 0.55 + i * 0.2) : 0
            b.visible = q > 0
            b.scale.setScalar(Math.max(0.001, 0.7 * back(q)))
          })
        },
        done(n) { if (n === 3) fx.burst(V(1.4, 2, 1), 22, 4, 1) },
        tags(n, k) {
          if (n === 0) return [
            { id: 'base', html: 'Основание', p: V(-0.8, 4.3, 0.5), dx: -190, dy: -34 },
            { id: 'leg', html: 'Ножка', p: V(-0.2, 3, 0.1), dx: -170, dy: 6 },
            { id: 'head', html: 'Головка', p: V(-0.9, 1.7, 0.4), dx: -170, dy: 30 },
          ]
          if (k < 0.5) return []
          if (n === 1) return [{ id: 'h', html: 'Здесь копятся H⁺', p: V(2.6, 6.3, 0), dx: 120, dy: -50 }]
          if (n === 2) return [{ id: 'mx', cls: 'blue', html: 'Матрикс', p: V(3.4, 2.2, 0), dx: 110, dy: 30 }]
          if (n === 3 || n === 5) return [
            { id: 'adp', html: 'АДФ + Ф', p: V(-2.8, 2, 1), dx: -80, dy: -40 },
            { id: 'atp', cls: 'blue', html: 'Готовая АТФ', p: V(4.6, 1.2, 1.7), dx: 100, dy: -60 },
          ]
          return [{ id: 'off', html: 'Головка снята', p: V(-2.7, 0.8, 2.6), dx: 10, dy: 74 }]
        },
      }
    },
  })
}

// спящий медведь с бурым жиром
function bear(parent) {
  const g = group(parent)
  const FUR = '#9a6446'
  const body = put(g, ball(1.05), FUR, 0, 0.85, 0)
  body.scale.set(1.45, 0.85, 1)
  put(g, ball(0.68), FUR, -1.35, 0.85, 0.45)
  for (const x of [-1.85, -0.9]) {
    put(g, ball(0.23), FUR, x, 1.46, 0.35)
    put(g, ball(0.1, 12, 8), C.skin, x, 1.46, 0.55, 0)
  }
  put(g, ball(0.34), C.cream, -1.4, 0.65, 0.98, 0.03)
  put(g, ball(0.11, 12, 8), INK, -1.4, 0.76, 1.3, 0)
  for (const x of [-1.68, -1.12]) tube(g, [V(x - 0.15, 1.05, 1.06), V(x, 0.99, 1.1), V(x + 0.15, 1.05, 1.06)], 0.035, INK, { seg: 12, w: 0 })
  for (const x of [-0.4, 0.9]) put(g, ball(0.34), FUR, x, 0.3, 0.8)
  const zzz = [0, 1, 2].map((i) => label(group(g), 'z', 0.7 + i * 0.25, '#ffffff'))
  return { g, update: (t) => zzz.forEach((z, i) => z.position.set(-1.2 + i * 0.45, 1.9 + i * 0.42 + Math.sin(t * 2 - i) * 0.12, 0.8)) }
}

// ── что будет, если мембрану проколоть ──
function puncture(ctx) {
  const SX = -2.4, HOLE = 2.6, PORES = [0.2, 2.6, 4.9]
  return slide(ctx, {
    id: 'prokol', tab: 'Прокол', pal: PAL.s46,
    title: 'А если дырка?',
    lead: 'Проколем внутреннюю мембрану и посмотрим.',
    stage: { seed: 24, front: false },
    cam: { t: V(0, 3.3, 0), dist: 38, el: 0.16, phoneFit: 2.1 },
    steps: [
      { t: 'Всё цело: H⁺ идут только через АТФ-синтазу', big: 'АТФ', eq: 'мембрана цела', btn: 'Проколоть мембрану' },
      { t: 'Дырка! H⁺ утекают мимо — синтаза <b>встала</b>', big: '0 АТФ', eq: 'энергия уходит теплом', btn: 'Залатать', dur: 1.8 },
      { t: 'АТФ снова есть. Главное условие дыхания — <b>целые мембраны</b>', big: 'АТФ', eq: 'без них запасать нечем', btn: 'А у медведя?' },
      { t: 'У спящих медведей и барсуков есть <b>бурый жир</b>: в мембранах его митохондрий поры', big: '?', eq: 'будет ли там АТФ?', btn: 'Ответ' },
      { t: 'H⁺ проходят мимо синтазы: энергия дыхания идёт в <b>тепло</b> и греет зверя', k: 'Ответ', big: 'тепло', eq: 'живая грелка' },
    ],
    build({ root, fx }) {
      bilayer(root, { from: -6.7, to: 6.7, at: 4.3, h: 1.2, depth: [-0.25, -0.8], gaps: [[SX - 1, SX + 1], [HOLE - 0.62, HOLE + 0.62]] })
      const plug = group(root)
      bilayer(plug, { from: HOLE - 0.42, to: HOLE + 0.43, at: 4.3, h: 1.2, depth: [-0.25, -0.8] })
      const s = synthase(root, SX, 4.3, -0.15)

      const needle = group(root)
      put(needle, cone(0.22, 1.3, 20), '#dfe6f2', 0, 0.65, 0).rotation.x = Math.PI
      put(needle, cyl(0.14, 0.14, 1.5, 16), '#dfe6f2', 0, 1.95, 0)
      put(needle, ball(0.55), C.red, 0, 3, 0)
      const patch = group(root, HOLE, 5, -0.2)
      put(patch, box(1.9, 0.34, 1.3, 0.16), '#ffcf9a')
      put(patch, box(0.75, 0.12, 0.75, 0.05), C.cream, 0, 0.2, 0, 0.025)
      const pores = PORES.map((x) => {
        const g = group(root, x, 4.3, 0.15)
        put(g, cyl(0.4, 0.4, 1.55, 24), C.sky)
        put(g, torus(0.34, 0.11, 32), C.white, 0, 0.8, 0, 0.025).rotation.x = Math.PI / 2
        put(g, cyl(0.24, 0.24, 0.05, 20), INK, 0, 0.79, 0, 0)
        return g
      })

      const pool = Array.from({ length: 18 }, (_, i) => {
        const g = proton(root, 0.23)
        g.userData.home = V(-5.9 + ((i * 7) % 18) * 0.68, 5.65 + ((i * 5) % 6) * 0.2, -0.9 + (i % 4) * 0.3)
        return g
      })
      const flowing = (x, z = 0.75) => {
        const road = [V(x + 0.7, 6.2, z - 0.3), V(x, 5.2, z), V(x, 3.4, z), V(x + 0.5, 2.5, z + 0.3)]
        const list = Array.from({ length: 4 }, () => proton(root, 0.22))
        return (t, on) => list.forEach((g, i) => {
          const u = (t * 0.55 + i / list.length) % 1
          g.visible = on
          along(road, u, g.position)
          g.scale.setScalar(Math.max(0.001, Math.min(1, Math.sin(Math.PI * u) * 3)))
        })
      }
      const viaSynth = flowing(SX + 0.75)
      const viaHole = flowing(HOLE, 0.7)
      const viaPores = PORES.map((x) => flowing(x, 0.75))
      const heat = PORES.map((x) => glow(root, '#ff7a2a', 3.4, x, 3.1, 0.6, 0))
      const atp = group(root)
      battery(atp, 0, -0.5, 0, 0.72)
      const therm = gauge(root, 6.2, 1.4, C.red)
      const animal = bear(root)
      animal.g.position.set(2.2, 0, 2.9)
      let warm = 0.25
      const LEVEL = [0.22, 0.85, 0.26, 0.4, 1]

      return {
        pose(n, k, t, dt) {
          const works = n === 0 || (n === 2 && k > 0.7)
          const leak = n === 1 && k > 0.5
          const brown = n >= 3
          needle.visible = n === 1 && k < 0.98
          needle.position.set(HOLE, k < 0.5 ? lerp(10, 3.9, ease(k * 2)) : lerp(3.9, 9.5, ease(k * 2 - 1)), -0.2)
          plug.visible = !leak && !(n === 2 && k < 0.7)
          patch.visible = n === 2
          patch.position.y = lerp(8, 5.02, ease(span(k, 0, 0.7)))
          pores.forEach((g, i) => {
            const q = span(prog(n, k, 3), i * 0.15, 0.5 + i * 0.15)
            g.visible = q > 0
            g.scale.setScalar(Math.max(0.001, back(q)))
          })
          if (works) s.rotor.rotation.y += dt * 3.4
          viaSynth(t, works)
          viaHole(t, leak)
          viaPores.forEach((f) => f(t, brown && (n > 3 || k > 0.7)))
          pool.forEach((g, i) => {
            g.position.copy(g.userData.home)
            g.position.x += Math.sin(t * 1.3 + i) * 0.14
            g.position.y += Math.cos(t * 1.7 + i * 2) * 0.1
            g.visible = !(leak && i % 2)
          })
          const u = (t * 0.7) % 1
          atp.visible = works
          atp.position.lerpVectors(V(SX + 1.1, 1.75, 0.8), V(SX + 3, 0.7, 2), ease(u))
          heat.forEach((h, i) => {
            const on = (leak && i === 1) || (brown && n === 4)
            h.material.opacity = on ? 0.6 + Math.sin(t * 5 + i * 2) * 0.25 : 0
          })
          warm = lerp(warm, LEVEL[n], damp(dt, 2.5))
          therm.set(warm)
          const come = span(prog(n, k, 3), 0, 0.6)
          animal.g.visible = come > 0
          animal.g.scale.setScalar(Math.max(0.001, back(come)))
          animal.update(t)
        },
        done(n) { if (n === 2) fx.burst(V(HOLE, 5.2, 0.6), 20, 4, 1) },
        tags(n, k) {
          const therm = { id: 'tm', html: 'Тепло', p: V(6.2, 3, 1.4), dx: 20, dy: -50 }
          if (n === 0) return [
            { id: 'sy', html: 'АТФ-синтаза', p: V(SX - 0.9, 2, 0.3), dx: -150, dy: 20 },
            { id: 'ok', cls: 'blue', html: 'Мембрана цела', p: V(2.6, 4.9, -0.25), dx: 40, dy: -90 },
          ]
          if (k < 0.6) return []
          if (n === 1) return [{ id: 'hole', html: 'Прокол', p: V(HOLE, 4.9, 0.2), dx: 80, dy: -100 }, therm]
          if (n === 2) return [{ id: 'patch', html: 'Заплатка', p: V(HOLE, 5.25, 0.2), dx: 80, dy: -80 }]
          if (n === 3) return [{ id: 'pore', html: 'Поры', p: V(PORES[0], 5.15, 0.2), dx: -20, dy: -100 }]
          return [therm]
        },
      }
    },
  })
}

export default function s46(ctx) {
  return { id: 's46', nav: '§46', short: 'горки', num: '§46 · горки и карусель', title: 'Дыхание в митохондрии', views: [places(ctx), gate(ctx), chain(ctx), turbine(ctx), puncture(ctx)] }
}
