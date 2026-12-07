// §42 · с кислородом: вход в митохондрию, колесо Кребса и итог (стр. 177–179, рис. 101).
import * as THREE from 'three'
import { V, C, INK, put, box, ball, cyl, cone, torus, group, limb, tube, sign, battery, person, bubble, ease, back } from '../kit.js'
import { slide, prog, span, hop, PAL } from '../slide.js'
import { atom, carbon, crate, pad } from '../parts.js'
import { ferris, basket, mito } from '../park.js'
import { glow, bake } from '../scenery.js'
import krebs from './krebs.js'

// ── 7. вход: ПВК → ацетил-КоА ──
function entrance(ctx) {
  const GATE = -2.4
  return slide(ctx, {
    id: 'vhod', tab: 'Вход', pal: PAL.s42,
    title: 'Пришёл кислород',
    lead: '<b>ПВК</b> больше не бродит: она идёт в митохондрию.',
    stage: { seed: 8, front: false },
    cam: { t: V(0, 3.1, 0), dist: 40, el: 0.2, phoneFit: 2.15 },
    steps: [
      { t: 'Дышим чаще — и открывается «второе дыхание»', big: 'ПВК', eq: '3 атома углерода', btn: 'Впустить' },
      { t: 'ПВК проходит в <b>митохондрию</b>', big: 'ПВК', eq: 'теперь в матриксе' },
      { t: 'Один атом углерода уходит как <b>CO₂</b>', big: '3 C → 2 C', eq: 'окислительное декарбоксилирование' },
      { t: 'Водород забирает НАД<sup>+</sup> и становится НАД·Н', big: 'НАД·Н', eq: 'энергия электронов сохранена' },
      { t: 'Остаток соединяется с <b>коферментом А</b>', big: 'Ацетил-КоА', eq: 'активированная уксусная кислота' },
      { t: 'Из одной глюкозы две ПВК — значит, всё это дважды', big: '× 2', eq: '2 ацетил-КоА идут в цикл Кребса', dur: 2.2 },
    ],
    facts: (n) => (n >= 5 ? [['2', 'ацетил-КоА'], ['2', 'CO₂'], ['2', 'НАД·Н']] : []),
    build({ root, fx }) {
      const set = group(root)
      // слева цитоплазма, справа матрикс, между ними мембрана с воротами
      put(set, cyl(3.1, 3.15, 0.08, 48), '#9adcf5', -6, 0.04, 0.2)
      put(set, cyl(5, 5.05, 0.08, 64), '#ffe0a0', 2.7, 0.05, 0)
      const wall = group(set, GATE, 0, 0)
      wall.rotation.y = 0.85
      for (const z of [-3.5, -2.7, 2.7, 3.5]) put(wall, cyl(0.42, 0.46, 2.6, 24), C.orange, 0, 1.3, z)
      for (const z of [-1.75, 1.75]) put(wall, cyl(0.48, 0.55, 4.4, 28), C.pink, 0, 2.2, z)
      put(wall, torus(1.75, 0.4, 40, Math.PI), C.pink, 0, 4.4, 0).rotation.y = Math.PI / 2
      for (const z of [-3.15, 3.15]) put(wall, box(0.4, 1.7, 1.2, 0.18), C.orange, 0, 1, z)
      sign(set, 'МИТОХОНДРИЯ', 3.9, 0.72, { face: C.yellow, frame: C.orange, x: GATE + 0.2, y: 7.1, z: -0.4 })
      bake(set)

      const small = ferris(group(root, 6.3, 0, -3.4), { R: 2.1, n: 6, y: 3 })
      small.cabins.forEach((c) => basket(c.pivot, c.color, 0.45))
      person(root, -7.4, 2.6, C.red, 1.15).rotation.y = 0.6

      const molecule = () => {
        const g = group(root)
        return { g, atoms: [0, 1, 2].map(() => carbon(g, 0.36)) }
      }
      const mols = [molecule(), molecule()]
      const gas = [0, 1].map(() => atom(root, 'CO₂', '#dfe6f2', 0.6, INK))
      const nad = [0, 1].map(() => ({ empty: crate(root, 'НАД⁺', '#8d88a8', 1.3, 0.8), full: crate(root, 'НАД·Н', C.blue, 1.3, 0.8) }))
      const coa = [0, 1].map(() => atom(root, 'КоА', C.yellow, 0.5, INK))

      const START = [V(-5.6, 2.5, 0.2), V(-6.8, 4.2, -0.6)]
      const IN = [V(0.9, 2.6, 0.2), V(0.9, 2.6, 0.2)]
      const OUT = [V(5, 2.4, 0.4), V(3, 4.6, -0.4)]
      const GAS = [V(0.2, 6.2, 0), V(2, 6.6, -0.6)]
      const SHELF = [V(2.4, 0.5, 3.5), V(3.9, 0.5, 3.5)]

      return {
        pose(n, k, t) {
          mols.forEach((m, i) => {
            // первая молекула идёт по шагам, вторая повторяет всё разом на шаге 5
            const q = prog(n, k, 5)
            const enter = i ? span(q, 0, 0.3) : prog(n, k, 1)
            const lose = i ? span(q, 0.3, 0.55) : prog(n, k, 2)
            const hand = i ? span(q, 0.45, 0.75) : prog(n, k, 3)
            const join = i ? span(q, 0.65, 0.9) : prog(n, k, 4)
            const leave = i ? span(q, 0.9, 1) : span(q, 0, 0.5)
            if (leave > 0) m.g.position.lerpVectors(IN[i], OUT[i], ease(leave))
            else {
              m.g.position.lerpVectors(START[i], IN[i], ease(enter))
              m.g.position.y -= Math.sin(Math.PI * ease(enter)) * (i ? 0.9 : 0)
            }
            m.g.position.y += Math.sin(t * 2.2 + i * 2) * 0.08
            m.atoms.forEach((a, j) => {
              a.position.set((j - 1) * 0.6, (j % 2) * 0.26, j * 0.004)
              if (j === 2) a.visible = lose <= 0.01
              else a.position.x += 0.3 * Math.min(1, lose * 3)
            })
            gas[i].visible = lose > 0.01
            hop(gas[i], IN[i], GAS[i], lose, 0.8)
            gas[i].position.y += Math.sin(t * 1.4 + i * 2) * 0.14

            const come = span(hand, 0, 0.5), go = span(hand, 0.5, 1)
            const meet = IN[i].clone().add(V(0, -1.35, 0.3))
            nad[i].empty.visible = i === 0 ? go <= 0 && n >= 2 : come > 0 && go <= 0
            hop(nad[i].empty, V(5.4, 0.5, 2.2), meet, i === 0 && n === 2 ? 0 : come, 1)
            nad[i].full.visible = go > 0
            hop(nad[i].full, meet, SHELF[i], go, 1.4)

            coa[i].visible = join > 0
            const side = m.g.position.clone().add(V(0.95, 0.25, 0.1))
            coa[i].position.lerpVectors(V(2.5, 8, 0), side, ease(join))
          })
          small.set(t * 0.35, t)
        },
        done(n) { if (n === 2 || n === 3) fx.burst(V(0.4, 2.8, 0.8), 14, 4, 0.9); if (n === 5) fx.burst(V(4.6, 3.6, 0), 30, 5, 1.3) },
        tags(n, k) {
          const list = [{ id: 'cy', cls: 'blue', html: 'Цитоплазма', p: V(-6.2, 0.1, 3), dx: -6, dy: 44 }]
          if (n === 0) list.push({ id: 'pvk', html: 'ПВК', p: V(-5.6, 3, 0.2), dx: 84, dy: -56 })
          const done = (i) => n > i || (n === i && k > 0.85)
          if (n >= 2 && n < 5 && done(2)) list.push({ id: 'co', html: 'Выдыхаем', p: V(0.2, 6.9, 0), dx: 118, dy: -8 })
          if (n === 4 && done(4)) list.push({ id: 'ac', html: 'Ацетил-КоА', p: V(0.7, 2, 0.9), dx: 150, dy: 40 })
          if (n === 5 && done(5)) list.push({ id: 'to', html: 'В цикл Кребса', p: V(6.3, 5.2, -3.4), dx: -10, dy: -62 })
          return list
        },
      }
    },
  })
}

// ── 9. итог кислородного этапа ──
function total(ctx) {
  return slide(ctx, {
    id: 'itog', tab: 'Итог', pal: PAL.s42,
    title: 'Выгоднее мотора',
    lead: 'Сколько даёт кислородный этап и кто эффективнее.',
    btn: 'Дальше →',
    stage: { seed: 10, front: false, back: false, far: false },
    cam: { t: V(0, 3.3, 0), dist: 41, el: 0.25, phoneFit: 2.15 },
    steps: [
      { t: 'Колесо и горки отработали. Сколько АТФ?', btn: 'Посчитать' },
      { t: 'Из двух молекул молочной кислоты — <b>36 АТФ</b>; выделяется 2600 кДж/моль', big: '36 АТФ', eq: 'кислородный этап', dur: 2.2 },
      { t: 'Паровая машина пускает в дело 12–15 % энергии', big: '12–15 %', eq: 'паровая машина' },
      { t: 'Двигатель внутреннего сгорания — 35 %', big: '35 %', eq: 'мотор' },
      { t: 'Клетка: <b>55 %</b> в АТФ, 45 % рассеивается теплом', big: '55 %', eq: 'клетка — чемпион', dur: 1.8 },
    ],
    facts: (n) => (n >= 4 ? [['36', 'АТФ'], ['55 %', 'в запас'], ['45 %', 'в тепло']] : []),
    build({ root, fx }) {
      const rack = group(root, -4.6, 0, -1)
      for (let r = 0; r < 4; r++) put(rack, box(5.4, 0.18, 1.1, 0.07), C.white, 0, 0.15 + r * 1.45, -r * 0.35)
      for (const x of [-2.65, 2.65]) limb(rack, V(x, 0, 0.2), V(x, 4.7, -1.1), 0.12, C.violet)
      bake(rack)
      const cells = Array.from({ length: 36 }, (_, i) => {
        const col = i % 9, row = Math.floor(i / 9)
        const g = battery(root, -4.6 + (col - 4) * 0.58, 0.24 + row * 1.45, -1 - row * 0.35, 0.6)
        g.scale.x = g.scale.z = 0.56
        return g
      })

      const bars = [
        { x: 0.9, h: 6 * (14 / 55), color: '#8d88a8' },
        { x: 3.7, h: 6 * (35 / 55), color: C.blue },
        { x: 6.5, h: 6, color: C.green },
      ].map((b) => ({ ...b, g: put(root, box(1.7, 1, 1.4, 0.16), b.color, b.x, 0.5, -1.8) }))
      const heat = put(root, box(1.7, 1, 1.4, 0.16), C.orange, 6.5, 0.5, -1.8)

      // паровоз, машина и митохондрия перед столбиками
      const steam = group(root, 0.9, 0, 3)
      put(steam, cyl(0.45, 0.45, 1.2, 24), '#5b5278', -0.1, 0.8, 0).rotation.z = Math.PI / 2
      put(steam, box(0.7, 1.1, 0.9, 0.12), C.red, 0.7, 0.9, 0)
      put(steam, cyl(0.16, 0.2, 0.5, 14), '#5b5278', -0.45, 1.4, 0)
      for (const x of [-0.45, 0.2, 0.72]) put(steam, cyl(0.28, 0.28, 1.1, 20), INK, x, 0.28, 0, 0).rotation.x = Math.PI / 2
      const puffs = [0, 1, 2].map(() => put(steam, ball(0.24, 14, 10), C.white, 0, 0, 0, 0.025))
      const car = group(root, 3.7, 0, 3)
      put(car, box(1.9, 0.55, 1, 0.24), C.red, 0, 0.62, 0)
      put(car, box(1, 0.55, 0.9, 0.22), C.sky, -0.1, 1.08, 0)
      for (const x of [-0.6, 0.6]) put(car, cyl(0.28, 0.28, 1.16, 22), INK, x, 0.3, 0, 0.02).rotation.x = Math.PI / 2
      const cellG = group(root, 6.5, 0.75, 3)
      const m = mito(cellG, { a: 1.15, b: 0.7, bend: 0.2, h: 0.34, deep: 0.2 })
      m.rotation.x = 0.9
      bake(m)
      const crown = put(root, cone(0.45, 0.6, 5), C.yellow, 6.5, 7.4, -1.8)

      return {
        pose(n, k, t) {
          cells.forEach((c, i) => {
            const p = span(prog(n, k, 1), i / 44, i / 44 + 0.18)
            c.visible = p > 0
            const s = 0.6 * Math.max(0.001, back(p))
            c.scale.set(s * 0.93, s, s * 0.93)
          })
          bars.forEach((b, i) => {
            const p = ease(prog(n, k, i + 2))
            const part = i === 2 ? 1 : 1
            const h = Math.max(0.12, b.h * p * part)
            b.g.scale.y = h
            b.g.position.y = h / 2
          })
          // у клетки сверху — доля тепла
          const warm = ease(span(prog(n, k, 4), 0.4, 1))
          heat.visible = warm > 0
          const total = 6 * (45 / 55)
          heat.scale.y = Math.max(0.001, warm * Math.min(total, 1.1))
          heat.position.y = 6 * ease(prog(n, k, 4)) + (warm * Math.min(total, 1.1)) / 2
          crown.visible = n === 4 && k > 0.8
          crown.position.y = 7.9 + Math.sin(t * 3) * 0.15
          crown.rotation.y = t * 1.5
          puffs.forEach((p, i) => {
            const u = (t * 0.5 + i / 3) % 1
            p.position.set(-0.45 - u * 0.5, 1.8 + u * 1.2, 0)
            p.scale.setScalar(0.4 + u)
            p.visible = prog(n, k, 2) > 0
          })
          car.position.y = prog(n, k, 3) > 0 ? Math.abs(Math.sin(t * 18)) * 0.025 : 0
          cellG.position.y = 0.75 + Math.sin(t * 1.8) * 0.08
        },
        done(n) { if (n === 4) { fx.burst(V(6.5, 7.6, 0), 40, 6, 1.5); fx.burst(V(-4.6, 6, 0), 30, 6, 1.4) } },
        tags(n, k) {
          const list = []
          const done = (i) => n > i || (n === i && k > 0.85)
          if (done(2)) list.push({ id: 'p', html: '12–15 %', p: V(0.9, 6 * (14 / 55), -1.1), dx: 0, dy: -38 })
          if (done(3)) list.push({ id: 'm', html: '35 %', p: V(3.7, 6 * (35 / 55), -1.1), dx: 0, dy: -38 })
          if (done(4)) list.push({ id: 'c', html: '55 %', p: V(5.7, 5.2, -1.1), dx: -62, dy: -22 })
          return list
        },
      }
    },
  })
}

export default function s42(ctx) {
  const chapter = krebs(ctx)
  chapter.views = [entrance(ctx), ...chapter.views, total(ctx)]
  return chapter
}
