// §44 · этапы энергетического обмена и почему вообще выходит энергия (стр. 183–185).
import * as THREE from 'three'
import { V, C, INK, put, box, ball, cyl, cone, torus, group, limb, tube, sign, battery, label, ease, back, rng } from '../kit.js'
import { slide, prog, span, hop, PAL } from '../slide.js'
import { atom, carbon, crate, pad, runners } from '../parts.js'
import { mito } from '../park.js'
import { glow, bake } from '../scenery.js'

// ── 12. подготовительный этап ──
function digest(ctx) {
  const X = [-5.7, 0, 5.7]
  return slide(ctx, {
    id: 'pischa', tab: 'Пища', pal: PAL.s44,
    title: 'Сначала — нарезать',
    lead: '<b>Первый этап</b>: вне клеток, ферментами в пищеварительном тракте.',
    btn: 'Расщепить →',
    choices: ['Белки', 'Углеводы', 'Жиры'],
    stage: { seed: 14, front: false },
    cam: { t: V(0, 3.1, 0), dist: 40, el: 0.18, phoneFit: 2.15 },
    steps: [
      { t: 'Пища — это крупные молекулы-полимеры', big: '1 этап', eq: 'подготовительный' },
      { t: '<b>Белки</b> распадаются на аминокислоты', k: 'Белки', big: '→ аминокислоты', eq: 'белки', dur: 1.8 },
      { t: '<b>Полисахариды</b> — на простые сахара', k: 'Углеводы', big: '→ сахара', eq: 'полисахариды', dur: 1.8 },
      { t: '<b>Жиры</b> — на жирные кислоты и глицерин', k: 'Жиры', big: '→ кислоты + глицерин', eq: 'жиры', dur: 1.8 },
      { t: 'АТФ здесь не запасается: энергия уходит теплом', k: 'Вывод', big: '0 АТФ', eq: 'только тепло' },
    ],
    build({ root, fx }) {
      const set = group(root)
      X.forEach((x, i) => {
        put(set, cyl(2.4, 2.55, 0.4, 48), ['#ffc9b8', '#ffe6a0', '#d9c8ff'][i], x, 0.2, 0)
        sign(set, ['БЕЛОК', 'КРАХМАЛ', 'ЖИР'][i], 2.4, 0.55, { face: C.white, frame: [C.red, C.orange, C.violet][i], x, y: 6.3, z: -1.4 })
        for (const dx of [-0.9, 0.9]) limb(set, V(x + dx, 0.3, -1.6), V(x + dx, 6, -1.6), 0.07, C.white, 0.025)
      })
      bake(set)

      const from = [[], [], []], to = [[], [], []], parts = [[], [], []]
      const rand = rng(21)
      const land = (x, j, n) => V(x + ((j % 3) - 1) * 1.3 + (rand() - 0.5) * 0.3, 0.8, (Math.floor(j / 3) - (n > 3 ? 0.5 : 0)) * 1.2 + 0.4)
      // белок — бусы из аминокислот
      for (let j = 0; j < 6; j++) {
        parts[0].push(put(root, ball(0.46), [C.red, C.teal, C.orange, C.blue, C.pink, C.green][j]))
        from[0].push(V(X[0] - 1.75 + j * 0.7, 3.4 + Math.sin(j * 1.5) * 0.55, 0))
        to[0].push(land(X[0], j, 6))
      }
      // полисахарид — цепочка колец
      for (let j = 0; j < 5; j++) {
        const m = put(root, cyl(0.48, 0.48, 0.34, 6), C.yellow)
        m.rotation.x = Math.PI / 2
        parts[1].push(m)
        from[1].push(V(X[1] - 1.72 + j * 0.86, 3.4 + (j % 2) * 0.35, 0))
        to[1].push(land(X[1], j, 5))
      }
      // жир — глицерин и три хвоста
      const gly = put(root, box(0.6, 2.5, 0.55, 0.2), C.violet)
      parts[2].push(gly)
      from[2].push(V(X[2] - 1.2, 3.4, 0))
      to[2].push(V(X[2] - 1.5, 1.65, 0.8))
      gly.userData.s = 1
      for (let j = 0; j < 3; j++) {
        const g = group(root)
        tube(g, Array.from({ length: 9 }, (_, i) => V(i * 0.3, (i % 2) * 0.22, 0)), 0.17, C.orange, { seg: 48 })
        put(g, ball(0.22), C.red, 0, 0, 0, 0.03)
        parts[2].push(g)
        from[2].push(V(X[2] - 0.9, 4.25 - j * 0.85, 0))
        to[2].push(V(X[2] - 0.5, 0.65, -0.7 + j * 1.15))
      }

      // фермент-ножницы
      const cut = group(root)
      const blades = [-1, 1].map((s) => {
        const b = group(cut)
        put(b, box(0.2, 1.5, 0.12, 0.08), '#e9edf5', 0, 0.7, s * 0.07, 0.035)
        put(b, torus(0.32, 0.1, 28), C.teal, 0, -0.45, s * 0.07, 0.03)
        b.userData.s = s
        return b
      })
      const heat = X.map((x) => glow(root, '#ff8a3d', 6, x, 1.6, 0.4, 0))

      return {
        pose(n, k, t) {
          X.forEach((x, i) => {
            const p = prog(n, k, i + 1)
            parts[i].forEach((m, j) => {
              const q = span(p, 0.35 + j * 0.04, 0.8 + j * 0.04)
              hop(m, from[i][j], to[i][j], q, 0.8)
              if (!q) m.position.y += Math.sin(t * 2 + i * 2) * 0.1
            })
            if (i === 2) gly.scale.y = 1 - span(p, 0.35, 0.8) * 0.4
            heat[i].material.opacity = prog(n, k, 4) * (0.5 + Math.sin(t * 4 + i * 2) * 0.2)
          })
          const active = n >= 1 && n <= 3
          cut.visible = active && k < 0.75
          if (cut.visible) {
            cut.position.set(X[n - 1], 5.8 - Math.min(1, k * 3) * 2.2, 0.7)
            cut.rotation.z = Math.PI
          }
          blades.forEach((b) => (b.rotation.z = b.userData.s * (0.12 + Math.abs(Math.sin(t * 11)) * 0.45)))
        },
        done(n) { if (n >= 1 && n <= 3) fx.burst(V(X[n - 1], 2, 1), 18, 4, 0.9) },
        tags(n, k) {
          const done = (i) => n > i || (n === i && k > 0.9)
          const names = ['Аминокислоты', 'Простые сахара', 'Кислоты и глицерин']
          return X.flatMap((x, i) => (done(i + 1) ? [{ id: `p${i}`, html: names[i], p: V(x, 0.45, 2.3), dx: 0, dy: 44 + (i === 1 ? 26 : 0) }] : []))
        },
      }
    },
  })
}

// ── 13. три этапа подряд ──
function stages(ctx) {
  const X = [-6, -0.6, 5.2]
  return slide(ctx, {
    id: 'etapy', tab: 'Три этапа', pal: PAL.s44,
    title: 'Три этапа подряд',
    lead: 'Проведём еду через все три зоны.',
    btn: 'Дальше по маршруту →',
    stage: { seed: 15, r: 10, front: false },
    cam: { t: V(0, 3.1, 0), dist: 41, el: 0.2, phoneFit: 2.15 },
    steps: [
      { t: 'На старте кусочек крахмала', big: '3 этапа', eq: 'подготовка → без O₂ → с O₂' },
      { t: '<b>Подготовительный</b>: крахмал → глюкоза, только тепло', k: '1 этап · в пищеварительном тракте', big: '0 АТФ', eq: 'всё в тепло', dur: 1.6 },
      { t: '<b>Бескислородный</b>: глюкоза → 2 ПВК', k: '2 этап · в цитоплазме', big: '2 АТФ', eq: 'гликолиз', dur: 1.8 },
      { t: '<b>Кислородный</b>: ПВК → CO₂ и H₂O', k: '3 этап · в митохондриях', big: '36 АТФ', eq: 'цикл Кребса и дыхательная цепь', dur: 2.4 },
      { t: 'C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + <b>38 АТФ</b>', k: 'Всего с одной глюкозы', big: '38 АТФ', eq: '2 + 36' },
    ],
    facts: (n) => [[n >= 1 ? '0' : '·', '1 этап'], [n >= 2 ? '2' : '·', '2 этап'], [n >= 3 ? '36' : '·', '3 этап']],
    build({ root, fx }) {
      const set = group(root)
      put(set, cyl(2.3, 2.45, 0.35, 48), '#ffc9b8', X[0], 0.18, -0.4)
      put(set, cyl(2.3, 2.45, 0.35, 48), '#9adcf5', X[1], 0.18, -0.4)
      put(set, cyl(3, 3.15, 0.35, 48), '#ffe0a0', X[2], 0.18, -0.6)
      // желудок: мешок-боб, пищевод сверху и выход в кишечник
      const belly = put(set, ball(1), '#ff8fa0', X[0] + 0.2, 1.9, -1.9)
      belly.scale.set(1.35, 1, 0.8)
      belly.rotation.z = 0.45
      put(set, ball(0.72), '#ff8fa0', X[0] - 0.55, 1.35, -1.75)
      tube(set, [V(X[0] + 0.5, 2.7, -1.9), V(X[0] + 0.25, 3.4, -1.9), V(X[0] + 0.3, 4.1, -1.9)], 0.24, '#ff8fa0', { seg: 24 })
      tube(set, [V(X[0] - 0.9, 1.2, -1.7), V(X[0] - 1.7, 0.9, -1.4), V(X[0] - 1.5, 0.45, -0.9), V(X[0] - 0.6, 0.55, -0.9)], 0.22, '#ffb0bc', { seg: 36 })
      // капля цитоплазмы
      for (const [dx, y, r] of [[-0.9, 1.1, 0.8], [0.2, 1.5, 1.2], [1.2, 0.9, 0.65]]) put(set, ball(r), '#7fd8ff', X[1] + dx, y, -2)
      const m = group(set, X[2], 2, -2.2)
      const body = mito(m, { a: 2.2, b: 1.3, bend: 0.3, h: 0.6, deep: 0.3 })
      body.rotation.x = 1.15
      for (let i = 0; i < 2; i++) limb(set, V(X[i] + 2.2, 0.45, 0.5), V(X[i + 1] - (i ? 3 : 2.3), 0.45, 0.5), 0.16, C.white)
      for (let i = 0; i < 3; i++) {
        limb(set, V(X[i] + 1.85, 0.3, -2), V(X[i] + 1.85, 4.7, -2), 0.08, C.white, 0.025)
        sign(set, `${i + 1}`, 0.7, 0.62, { face: C.yellow, frame: C.violet, x: X[i] + 1.85, y: 5.1, z: -2 })
      }
      bake(set)

      const starch = group(root)
      const links = [-1, 0, 1].map((j) => {
        const h = put(starch, cyl(0.42, 0.42, 0.3, 6), C.yellow, j * 0.76, (j % 2 ? 1 : 0) * 0.2, 0)
        h.rotation.x = Math.PI / 2
        return h
      })
      const sugar = group(root)
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2
        carbon(sugar, 0.26).position.set(Math.cos(a) * 0.5, Math.sin(a) * 0.5, i * 0.003)
      }
      const pvk = [0, 1].map(() => {
        const g = group(root)
        for (let i = 0; i < 3; i++) carbon(g, 0.26).position.set((i - 1) * 0.45, (i % 2) * 0.18, i * 0.003)
        return g
      })
      const two = [0, 1].map(() => battery(root, 0, 0, 0, 0.75))
      const many = Array.from({ length: 36 }, (_, i) => {
        const b = battery(root, X[2] - 2.1 + (i % 12) * 0.38, 0.36, 0.6 + Math.floor(i / 12) * 0.75, 0.42)
        return b
      })
      const gas = [['CO₂', '#dfe6f2'], ['H₂O', '#55c4f2']].map(([text, c]) => atom(root, text, c, 0.55, INK))
      const warm = glow(root, '#ff8a3d', 6.5, X[0], 2.4, 0.5, 0)

      return {
        pose(n, k, t) {
          const a = prog(n, k, 1), b = prog(n, k, 2), c = prog(n, k, 3)
          starch.visible = a < 0.6
          starch.position.set(X[0], 2.7 + Math.sin(t * 2) * 0.1, 0.4)
          links.forEach((l, j) => (l.position.x = (j - 1) * (0.76 + span(a, 0, 0.6) * 0.8)))
          sugar.visible = a >= 0.6 && b < 0.55
          hop(sugar, V(X[0], 2.7, 0.4), V(X[1], 2.7, 0.4), span(b, 0, 0.5), 1.6)
          sugar.rotation.z = t * 0.6
          warm.material.opacity = a > 0 ? 0.55 * Math.min(1, a * 2) * (1 + Math.sin(t * 5) * 0.2) : 0
          pvk.forEach((p, i) => {
            p.visible = b >= 0.55 && c < 0.55
            const home = V(X[1] + (i ? 0.75 : -0.75), 2.7 + i * 0.5, 0.4)
            hop(p, home, V(X[2] + (i ? 0.8 : -0.8), 2.9, 0.2), span(c, i * 0.08, 0.5 + i * 0.08), 1.8)
            p.position.y += Math.sin(t * 2 + i * 3) * 0.1
          })
          two.forEach((o, i) => {
            const q = span(b, 0.6 + i * 0.1, 0.9 + i * 0.1)
            o.visible = q > 0
            hop(o, V(X[1], 2.7, 0.4), V(X[1] - 0.5 + i, 0.36, 1.2), q, 1.2)
          })
          many.forEach((o, i) => {
            const q = span(c, 0.5 + i * 0.012, 0.62 + i * 0.012)
            o.visible = q > 0
            o.scale.setScalar(0.42 * Math.max(0.001, back(q)))
          })
          gas.forEach((g, i) => {
            const q = span(c, 0.55, 1)
            g.visible = q > 0
            g.position.set(X[2] + (i ? 1.5 : -1.5), 3 + q * (2.8 + i * 0.4) + Math.sin(t * 1.5 + i) * 0.15, 0.2)
            g.scale.setScalar(Math.max(0.001, back(Math.min(1, q * 2))))
          })
        },
        done(n) { if (n === 4) fx.burst(V(2, 4.5, 1), 50, 7, 1.6) },
        tags(n) {
          const names = ['Пищеварительный тракт', 'Цитоплазма', 'Митохондрия']
          return X.map((x, i) => ({ id: `z${i}`, html: names[i], p: V(x, 0.3, 2.1), dx: 0, dy: 58, wide: i === 0 })).filter((_, i) => n === 0 || n === 4 || n === i + 1)
        },
      }
    },
  })
}

// ── 14. почему выходит энергия ──
function electrons(ctx) {
  const STAIR = [[1.4, 5.4], [2.9, 4.3], [4.4, 3.2], [5.9, 2.1], [7.4, 1]]
  return slide(ctx, {
    id: 'elektrony', tab: 'Электроны', pal: PAL.s44,
    title: 'Откуда энергия',
    lead: 'Электрон падает с <b>высокого</b> уровня на низкий — энергия выходит.',
    stage: { seed: 16, front: false },
    cam: { t: V(0, 3.4, 0), dist: 40, el: 0.16, phoneFit: 2.15 },
    steps: [
      { t: 'У органических веществ часть электронов сидит высоко', big: 'e⁻', eq: 'высокий энергетический уровень', btn: 'Поджечь костёр' },
      { t: '<b>Костёр</b>: дрова окисляются бурно — жар и вспышки', k: 'Горение', big: 'всё сразу', eq: 'тепло и свет', btn: 'А что в клетке?' },
      { t: '<b>Клетка</b>: тот же спуск по ступенькам — порциями в АТФ', k: 'Биологическое окисление', big: 'порциями', eq: 'медленно, без жара и вспышек', dur: 3.2 },
      { t: 'Органика <b>отдаёт</b> электроны, а O₂, НАД<sup>+</sup> и НАДФ<sup>+</sup> <b>принимают</b>', k: 'Доноры и акцепторы', big: 'донор → акцептор', eq: 'продукты те же: CO₂ и вода' },
    ],
    build({ root, fx }) {
      const set = group(root)
      // кострище с высокой полкой
      for (let i = 0; i < 9; i++) {
        const a = (i / 9) * Math.PI * 2
        put(set, new THREE.DodecahedronGeometry(0.4, 0), '#8d88a8', -5.2 + Math.cos(a) * 1.7, 0.2, 0.6 + Math.sin(a) * 1.3)
      }
      for (const [rz, ry] of [[1.35, 0.3], [-1.35, -0.4], [1.5, -1]]) {
        const log = put(set, cyl(0.28, 0.28, 2.4, 14), '#9a6446', -5.2, 0.55, 0.6)
        log.rotation.set(0, ry, rz)
      }
      limb(set, V(-7.3, 0, -0.4), V(-7.3, 5.4, -0.4), 0.14, C.white)
      put(set, box(2.6, 0.22, 1.2, 0.08), C.orange, -6.2, 5.4, 0)
      STAIR.forEach(([x, y], i) => {
        put(set, box(1.42, y, 1.6, 0.14), ['#ffd23f', '#b6dd52', '#63cf7a', '#2fb7a8', '#3a9ad9'][i], x, y / 2, -0.4)
        put(set, box(1.48, 0.16, 1.66, 0.07), C.white, x, y + 0.04, -0.4)
      })
      bake(set)

      const flames = [[0, 1.7, 0.75, '#ff5a43'], [-0.45, 1.2, 0.5, '#ff8a3d'], [0.5, 1.3, 0.5, '#ff8a3d'], [0, 1, 0.45, '#ffd23f']].map(([dx, h, r, color], i) => {
        const f = put(root, cone(r, h, 18), color, -5.2 + dx, 0.7 + h / 2, 0.6 + i * 0.12)
        return { f, h, i }
      })
      const blaze = glow(root, '#ff9d3d', 9, -5.2, 2, 1, 0)
      const e1 = [0, 1].map(() => atom(root, 'e⁻', C.sky, 0.46, INK))
      const e2 = atom(root, 'e⁻', C.sky, 0.46, INK)
      const o2 = atom(root, 'O₂', '#ff9db0', 0.56, INK)
      const cells = STAIR.slice(1).map(() => battery(root, 0, 0, 0, 0.62))

      return {
        pose(n, k, t) {
          const fire = prog(n, k, 1)
          e1.forEach((e, i) => {
            const q = span(fire, i * 0.12, 0.45 + i * 0.12)
            hop(e, V(-6.4 + i * 1, 6, 0.2), V(-5.6 + i * 0.8, 1.4, 1.2), q, 0.2)
            e.visible = q < 1
            if (!q) e.position.y += Math.abs(Math.sin(t * 3 + i * 2)) * 0.18
          })
          const burn = span(fire, 0.4, 0.7)
          flames.forEach(({ f, h, i }) => {
            const s = burn * (1 + Math.sin(t * 11 + i * 2) * 0.14)
            f.visible = s > 0.01
            f.scale.set(Math.max(0.001, s), Math.max(0.001, s * (1 + Math.sin(t * 7 + i) * 0.12)), Math.max(0.001, s))
            f.position.y = 0.55 + (h * s) / 2
            f.rotation.y = t * 2
          })
          blaze.material.opacity = burn * (0.65 + Math.sin(t * 13) * 0.15)

          // электрон спускается по ступенькам и на каждой оставляет порцию энергии
          const walk = prog(n, k, 2) * (STAIR.length - 1)
          const i = Math.min(STAIR.length - 2, Math.floor(walk))
          const q = walk - i
          hop(e2, V(STAIR[i][0], STAIR[i][1] + 0.62, 0), V(STAIR[i + 1][0], STAIR[i + 1][1] + 0.62, 0), Math.min(1, q * 1.4), 0.9)
          if (n === 0) e2.position.y += Math.abs(Math.sin(t * 3)) * 0.18
          cells.forEach((c, j) => {
            const born = span(walk - j, 0.5, 1)
            c.visible = born > 0
            hop(c, V(STAIR[j + 1][0], STAIR[j + 1][1] + 0.6, 0), V(STAIR[j + 1][0] - 0.2, 0.05, 2.4), born, 1)
          })
          const acc = prog(n, k, 3)
          o2.visible = acc > 0
          hop(o2, V(8.6, 6, 1), V(8.25, 1.55 + Math.sin(t * 2) * 0.1, 0.4), acc, 1)
        },
        done(n) { if (n === 1) fx.burst(V(-5.2, 2.4, 1), 40, 7, 1.4) },
        tags(n, k) {
          const list = []
          if (n === 0) {
            list.push({ id: 'h', html: 'Высоко', p: V(-5.6, 6.4, 0.2), dx: 100, dy: -14 })
            list.push({ id: 'l', cls: 'blue', html: 'Низко', p: V(7.4, 1.2, 0.4), dx: 24, dy: -86 })
          }
          if (n === 1) list.push({ id: 'f', html: 'Всё в тепло и свет', p: V(-4.4, 2.6, 0.6), dx: 120, dy: -60 })
          if (n >= 2 && (n > 2 || k > 0.7)) list.push({ id: 'c', html: 'Порции в АТФ', p: V(4.2, 0.9, 2.4), dx: -10, dy: 82 })
          if (n === 3) {
            list.push({ id: 'd', html: 'Донор<small>органика</small>', p: V(1.4, 5.5, 0), dx: -100, dy: -40 })
            list.push({ id: 'a', cls: 'blue', html: 'Акцептор<small>кислород</small>', p: V(8.25, 2, 0.4), dx: -8, dy: -100 })
          }
          return list
        },
      }
    },
  })
}

export default function s44(ctx) {
  return { id: 's44', nav: '§44', short: 'этапы', num: '§44 · этапы обмена', title: 'Этапы', views: [digest(ctx), stages(ctx), electrons(ctx)] }
}
