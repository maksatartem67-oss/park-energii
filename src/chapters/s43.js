// §43 · метаболизм: разбираем и строим, обмен со средой и гомеостаз (стр. 180–182).
import * as THREE from 'three'
import { V, C, INK, put, box, ball, cyl, cone, torus, group, limb, tube, sign, battery, label, ease, back, rng } from '../kit.js'
import { slide, prog, span, hop, PAL } from '../slide.js'
import { atom, flat, pad, drop, runners } from '../parts.js'
import { mito } from '../park.js'
import { glow, bake } from '../scenery.js'

const BRICKS = [C.teal, C.orange, C.pink, C.blue, C.yellow, C.red]

// ── 10. два вида обмена ──
function metabolism(ctx) {
  return slide(ctx, {
    id: 'obmen', tab: 'Два обмена', pal: PAL.s43,
    title: 'Метаболизм',
    lead: 'Весь <b>обмен веществ и энергии</b> в клетке. У него две стороны.',
    btn: 'Дальше →',
    choices: ['Разбираем', 'Строим'],
    stage: { seed: 11, r: 9.8, front: false },
    cam: { t: V(0, 3, 0), dist: 40, el: 0.2, phoneFit: 2.15 },
    steps: [
      { t: 'Две площадки: на одной ломают, на другой строят', big: 'Метаболизм', eq: 'катаболизм + анаболизм' },
      { t: '<b>Катаболизм</b>, энергетический обмен: сложное разбирается, энергия выходит', k: 'Разбираем', big: '+ АТФ', eq: 'в лизосомах и митохондриях', dur: 1.8 },
      { t: '<b>Анаболизм</b>, пластический обмен: из простого строится сложное, АТФ тратится', k: 'Строим', big: '− АТФ', eq: 'на рибосомах, в ЭПС, комплексе Гольджи', dur: 1.8 },
      { t: 'Одно без другого невозможно: даёт энергию и кирпичики — берёт и строит', k: 'Вывод', big: '⇄', eq: 'идут одновременно' },
    ],
    build({ root, fx }) {
      const set = group(root)
      put(set, cyl(3, 3.1, 0.3, 48), '#ffd0c2', -5.1, 0.15, 0)
      put(set, cyl(3, 3.1, 0.3, 48), '#c6e8ff', 5.1, 0.15, 0)
      put(set, cyl(1.5, 1.6, 0.4, 40), C.violet, 0, 0.2, 1)
      for (const [x, text, frame] of [[-5.1, 'РАЗБИРАЕМ', C.red], [5.1, 'СТРОИМ', C.blue]]) {
        for (const dx of [-1.5, 1.5]) limb(set, V(x + dx, 0.2, -2), V(x + dx, 5.6, -2), 0.1, C.white)
        sign(set, text, 3.3, 0.7, { face: C.yellow, frame, x, y: 5.9, z: -2 })
      }
      bake(set)

      // сложное вещество — стенка из кирпичиков, простые — россыпь на полу
      const wall = (i, x) => V(x + ((i % 3) - 1) * 1.05, 0.85 + Math.floor(i / 3) * 1.05 + (i >= 6 ? 0 : 0), -0.2)
      const heap = (i, x) => {
        const a = (i / 9) * Math.PI * 2 + 0.4
        return V(x + Math.cos(a) * 2.1, 0.75, Math.sin(a) * 1.6 + 0.2)
      }
      const blocks = (x) => Array.from({ length: 9 }, (_, i) => put(root, box(0.98, 0.98, 0.98, 0.2), BRICKS[(i + (x > 0 ? 3 : 0)) % 6], 0, 0, 0))
      const left = blocks(-5.1)
      const right = blocks(5.1)
      const roof = put(root, cone(2.4, 1.2, 4), C.red, 5.1, 4.4, -0.2)
      roof.rotation.y = Math.PI / 4

      const store = Array.from({ length: 4 }, (_, i) => V(-0.75 + i * 0.5, 0.4, 1 + (i % 2) * 0.3))
      const made = store.map(() => battery(root, 0, 0, 0, 0.78))
      const used = store.map(() => flat(root, 0.62))
      const full = runners(root, [V(-3.4, 3, 1), V(0, 5, 1), V(3.4, 3, 1)], { n: 5, color: '#ffd23f', size: 1.2 })
      const bricks = runners(root, [V(-3.4, 1.2, 2.4), V(0, 0.9, 3.8), V(3.4, 1.2, 2.4)], { n: 5, color: '#7fd8ff', size: 1.1 })
      const loop = group(root, 0, 3, 0.4)
      for (const turn of [0, Math.PI]) {
        const part = group(loop)
        part.rotation.z = turn
        put(part, torus(1.25, 0.12, 32, 2.4), turn ? C.teal : C.orange)
        put(part, cone(0.3, 0.52, 16), turn ? C.teal : C.orange, Math.cos(2.4) * 1.25, Math.sin(2.4) * 1.25, 0).rotation.z = 2.4
      }

      return {
        pose(n, k, t) {
          const cut = prog(n, k, 1)
          left.forEach((b, i) => {
            const p = span(cut, i * 0.05, i * 0.05 + 0.55)
            hop(b, wall(i, -5.1), heap(i, -5.1), p, 1.4)
            b.rotation.set(0, p * (i % 2 ? 1.2 : -0.9), 0)
          })
          const build = prog(n, k, 2)
          right.forEach((b, i) => {
            const p = span(build, 0.15 + i * 0.05, 0.6 + i * 0.05)
            hop(b, heap(i, 5.1), wall(i, 5.1), p, 1.6)
            b.rotation.set(0, (1 - p) * (i % 2 ? 1.2 : -0.9), 0)
          })
          roof.visible = build > 0.95 || n > 2
          store.forEach((s, i) => {
            const born = span(cut, 0.35 + i * 0.12, 0.65 + i * 0.12)
            const gone = span(build, i * 0.12, 0.4 + i * 0.12)
            made[i].visible = born > 0 && gone < 1
            if (gone > 0) hop(made[i], s, V(4 + i * 0.5, 2, 0.6), gone, 2.2)
            else hop(made[i], V(-5.1, 2, 0), s, born, 2.2)
            used[i].visible = gone >= 1
            used[i].position.set(s.x, s.y, s.z)
          })
          const both = prog(n, k, 3)
          full(t, both, 0.45)
          bricks(t, both, 0.35)
          loop.visible = both > 0
          loop.scale.setScalar(Math.max(0.001, back(both)))
          loop.rotation.z = -t * 1.3
        },
        done(n) { if (n === 1) fx.burst(V(-5.1, 2.4, 0.6), 30, 6, 1.2); if (n === 2) fx.burst(V(5.1, 4.4, 0.6), 30, 5, 1.2) },
        tags(n) {
          const list = [
            { id: 'l', html: n >= 1 ? 'Простые<small>мелкие молекулы</small>' : 'Сложные<small>белки, жиры, полисахариды</small>', p: V(-5.1, 0.4, 2.4), dx: 0, dy: 52 },
            { id: 'r', cls: 'blue', html: n >= 2 ? 'Сложные<small>вещества клетки</small>' : 'Простые<small>аминокислоты, глюкоза</small>', p: V(5.1, 0.4, 2.4), dx: 0, dy: 52 },
          ]
          if (n === 3) list.push({ id: 'm', html: 'АТФ', p: V(0, 4.8, 1), dx: 0, dy: -50 })
          return list
        },
      }
    },
  })
}

// ── 11. обмен со средой и гомеостаз ──
function homeostasis(ctx) {
  const IN = [['O₂', C.sky], ['еда', C.orange], ['соли', C.white], ['H₂O', '#55c4f2']]
  const OUT = [['CO₂', '#dfe6f2'], ['H₂O', '#55c4f2'], ['соли', C.white], ['моч.', '#ffd23f']]
  return slide(ctx, {
    id: 'sreda', tab: 'Среда', pal: PAL.s43,
    title: 'Обмен со средой',
    lead: 'Без него жизнь невозможна: что-то всё время входит и выходит.',
    stage: { seed: 13, front: true },
    cam: { t: V(0, 3.2, 0), dist: 40, el: 0.16, phoneFit: 2.15 },
    steps: [
      { t: 'Вот клетка, а вокруг — внешняя среда', big: '3', eq: 'вход → метаболизм → выход' },
      { t: '<b>Входят</b> кислород, органические вещества, соли и вода', big: 'внутрь', eq: 'поступление веществ' },
      { t: '<b>Выходят</b> CO₂, лишние вода и соли, мочевина', big: 'наружу', eq: 'выделение конечных продуктов' },
      { t: 'А внутри всё остаётся постоянным. Это <b>гомеостаз</b>', big: 'Гомеостаз', eq: 'постоянство внутренней среды' },
    ],
    build({ root }) {
      const stand = group(root)
      put(stand, cyl(2.1, 2.5, 0.6, 48), C.violet, 0, 0.3, 0)
      bake(stand)
      const cell = group(root, 0, 3.7, 0)
      const skin = new THREE.Mesh(new THREE.SphereGeometry(3, 48, 36), new THREE.MeshBasicMaterial({ color: '#ff8fb0', transparent: true, opacity: 0.3, depthWrite: false }))
      cell.add(skin)
      put(cell, torus(3, 0.14, 96), C.pink, 0, 0, 0, 0.04)
      put(cell, ball(0.95), C.violet, -0.6, 0.35, -0.6)
      put(cell, ball(0.35), C.pink, -0.5, 0.45, 0.35, 0.03)
      for (const [x, y, rz] of [[1.2, -0.7, 0.5], [1.1, 1.3, -0.6], [-1.4, -1.4, -0.2]]) {
        const g = group(cell, x, y, 0)
        const m = mito(g, { a: 0.75, b: 0.45, bend: 0.12, h: 0.22, deep: 0.14 })
        m.rotation.set(1.2, 0, rz)
        bake(m)
      }
      const flow = (list, from) => list.map(([text, color], i) => {
        const y = 6.6 - i * 1.65
        const a = atom(root, text, color, 0.58, INK)
        const path = new THREE.CatmullRomCurve3(from
          ? [V(-8, y, 1), V(-4.6, y, 1), V(-1.4, 3.7 + (y - 3.7) * 0.3, 1.2)]
          : [V(1.4, 3.7 + (y - 3.7) * 0.3, 1.2), V(4.6, y, 1), V(8, y, 1)])
        return { a, path, phase: i * 0.23 }
      })
      const ins = flow(IN, true)
      const outs = flow(OUT, false)

      // прибор: стрелка не выходит из зелёной зоны
      const dial = group(root, 0, 7.7, 0.8)
      put(dial, torus(1.25, 0.28, 24, Math.PI * 0.3), C.red, 0, 0, 0, 0.035).rotation.z = Math.PI * 0.7
      put(dial, torus(1.25, 0.28, 24, Math.PI * 0.4), C.green, 0, 0, 0.02, 0.035).rotation.z = Math.PI * 0.3
      put(dial, torus(1.25, 0.28, 24, Math.PI * 0.3), C.red, 0, 0, 0, 0.035)
      const needle = group(dial)
      limb(needle, V(0, 0, 0.25), V(0, 1.15, 0.25), 0.1, INK, 0)
      put(dial, ball(0.24), C.yellow, 0, 0, 0.3)

      return {
        pose(n, k, t) {
          const into = prog(n, k, 1), out = prog(n, k, 2)
          for (const [list, on] of [[ins, into], [outs, out]]) {
            list.forEach((o) => {
              const u = (t * 0.2 + o.phase) % 1
              o.a.position.copy(o.path.getPointAt(u))
              o.a.visible = on > 0
              o.a.scale.setScalar(Math.max(0.001, on * Math.min(1, Math.sin(Math.PI * u) * 2.4)))
            })
          }
          if (n === 0) [...ins, ...outs].forEach((o, i) => {
            o.a.visible = true
            o.a.scale.setScalar(0.85)
            const side = i < 4 ? -1 : 1
            o.a.position.set(side * (5.6 + (i % 2) * 1.2), 6.4 - (i % 4) * 1.6 + Math.sin(t * 1.5 + i) * 0.2, 0.5)
          })
          skin.scale.setScalar(1 + Math.sin(t * 2) * 0.012)
          const p = prog(n, k, 3)
          dial.visible = p > 0
          dial.scale.setScalar(Math.max(0.001, back(p)))
          needle.rotation.z = Math.sin(t * 2.3) * 0.22 + Math.sin(t * 5.1) * 0.06
        },
        tags(n) {
          const list = []
          if (n === 0) list.push({ id: 'cell', html: 'Клетка', p: V(0, 0.9, 2), dx: 0, dy: 46 })
          if (n >= 1) list.push({ id: 'in', cls: 'blue', html: 'Поступают', p: V(-6, 0.9, 1), dx: -8, dy: 36 })
          if (n >= 2) list.push({ id: 'out', html: 'Выделяются<small>«моч.» — мочевина</small>', p: V(6, 0.9, 1), dx: 8, dy: 36 })
          return list
        },
      }
    },
  })
}

export default function s43(ctx) {
  return { id: 's43', nav: '§43', short: 'обмен', num: '§43 · виды метаболизма', title: 'Метаболизм', views: [metabolism(ctx), homeostasis(ctx)] }
}
