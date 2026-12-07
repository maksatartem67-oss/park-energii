// §45 · митохондрия: строение, размеры и число, откуда она взялась (стр. 186–189, рис. 103–104).
import * as THREE from 'three'
import { V, C, INK, put, box, ball, cyl, cone, torus, group, limb, tube, sign, textTex, ease, back, rng } from '../kit.js'
import { slide, prog, span, hop, PAL } from '../slide.js'
import { atom, pad } from '../parts.js'
import { mito } from '../park.js'
import { glow, bake } from '../scenery.js'

// контур митохондрии (тот же, что в park.mito)
const edge = (a, b, bend, t, k = 1) => V(a * k * Math.cos(t), 0, b * k * Math.sin(t) - bend * (Math.cos(t) ** 2 - 0.5))

// ── 15. строение ──
function structure(ctx) {
  const A = 6.4, B = 3.2, BEND = 0.9
  return slide(ctx, {
    id: 'stroenie', tab: 'Строение', pal: PAL.s45,
    title: 'Главный павильон',
    lead: '<b>Митохондрия</b>: две мембраны, а внутри — цех по сборке АТФ.',
    btn: 'Следующая деталь →',
    stage: { seed: 17, r: 10, front: false, far: false },
    cam: { t: V(0, 3, 0), dist: 39, el: 0.3, phoneFit: 2.15 },
    steps: [
      { t: 'Органоид с двумя мембранами. Заглянем внутрь?', btn: 'Снять крышу' },
      { t: 'Внутри — складки и жидкое содержимое', big: '2', eq: 'две мембраны', dur: 1.6 },
      { t: '<b>Наружная мембрана</b>: гладкая, с белками-<b>поринами</b>', big: '7 нм', eq: 'поры 2–3 нм пропускают мелкие молекулы' },
      { t: '<b>Межмембранное пространство</b> — узкая щель', big: '10–20 нм', eq: 'между мембранами' },
      { t: '<b>Внутренняя мембрана</b> сложена в <b>кристы</b>: рабочей площади больше', big: 'кристы', eq: 'место для дыхательной цепи' },
      { t: 'На кристах «грибочки» — <b>АТФ-синтазы</b>', big: 'АТФ', eq: 'головка, ножка, основание' },
      { t: '<b>Матрикс</b>: ферменты цикла Кребса, своя ДНК, РНК и рибосомы', big: '55–70S', eq: 'рибосомы матрикса' },
    ],
    build({ root, fx }) {
      const stand = group(root)
      for (const x of [-3.2, 3.2]) put(stand, cyl(0.7, 1.1, 1.8, 32), C.violet, x, 0.9, -0.4)
      bake(stand)
      const body = group(root, 0, 3, 0)
      body.rotation.x = 0.82
      const inner = group(body)
      mito(inner, { a: A, b: B, bend: BEND, h: 1.35, deep: 0.8 })
      bake(inner)
      // порины на наружной стенке
      for (let i = 0; i < 11; i++) {
        const t = Math.PI * (0.12 + (i / 10) * 0.76)
        const p = edge(A, B, BEND, t, 1.035)
        const ring = put(body, torus(0.14, 0.06, 24), C.sky, p.x, 0.75, p.z, 0.025)
        ring.lookAt(body.localToWorld(V(p.x * 2, 0.75, p.z * 2)))
      }
      // крышка
      const shape = new THREE.Shape(Array.from({ length: 120 }, (_, i) => {
        const p = edge(A, B, BEND, (i / 120) * Math.PI * 2, 1.02)
        return new THREE.Vector2(p.x, -p.z)
      }))
      const lidGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.2, bevelEnabled: true, bevelSize: 0.22, bevelThickness: 0.55, bevelSegments: 6 })
      lidGeo.rotateX(-Math.PI / 2)
      const lid = group(body, 0, 2.05, 0)
      put(lid, lidGeo, C.orange)
      for (const [x, z] of [[-3.4, 0], [0, -0.5], [3, 0.3], [-1.4, 1]]) put(lid, ball(0.22), C.yellow, x, 0.8, z)

      const mark = (x, y, z) => {
        const o = new THREE.Object3D()
        o.position.set(x, y, z)
        body.add(o)
        return o
      }
      const front = edge(A, B, BEND, Math.PI * 0.68, 1)
      const gap = edge(A, B, BEND, Math.PI * 0.48, 0.925)
      const fold = edge(A, B, BEND, Math.PI * 1.69, 0.5)
      const synth = edge(A, B, BEND, Math.PI * 0.08, 0.83)
      const marks = {
        2: mark(front.x, 1.2, front.z),
        3: mark(gap.x, 0.25, gap.z),
        4: mark(fold.x, 1.2, fold.z),
        5: mark(synth.x, 1.55, synth.z),
        6: mark(0.9, 0.35, 0.3),
      }
      const names = { 2: 'Наружная мембрана', 3: 'Межмембранное пространство', 4: 'Криста', 5: 'АТФ-синтаза', 6: 'Матрикс' }
      const spot = glow(body, '#ffffff', 2.6, 0, 0, 0, 0)

      return {
        pose(n, k, t) {
          const off = ease(prog(n, k, 1))
          // крышка взлетает и тает в небе
          lid.position.set(-off * 5, 2.05 + off * 6, -off * 3)
          lid.rotation.set(-off * 0.8, off * 1.2, off * 0.5)
          lid.scale.setScalar(Math.max(0.001, 1 - off))
          lid.visible = off < 0.99
          body.position.y = 3 + Math.sin(t * 1.2) * 0.08
          const m = marks[n]
          spot.material.opacity = m ? k * (0.55 + Math.sin(t * 5) * 0.3) : 0
          if (m) spot.position.copy(m.position)
        },
        done(n) { if (n === 1) fx.burst(V(0, 5.4, 0), 30, 6, 1.3) },
        tags(n, k) {
          if (n === 6) return k <= 0.5 ? [] : [
            { id: 'mx', html: 'Матрикс', o: marks[6], dx: -40, dy: -120 },
            { id: 'dna', cls: 'blue', html: 'Кольцевая ДНК', p: V(-0.8, 3.3, 0.4), dx: -190, dy: 130 },
          ]
          const o = marks[n]
          if (!o || k < 0.4) return n === 0 ? [{ id: 'sz', html: 'Длина 1,5–10 мкм', p: V(0, 2.4, 3), dx: 0, dy: 96 }] : []
          const shift = { 2: [-60, 105], 3: [70, 130], 4: [90, -120], 5: [30, -125] }[n]
          return [{ id: `t${n}`, html: names[n], o, dx: shift[0], dy: shift[1] }]
        },
      }
    },
  })
}

// ── 16. сколько их и где больше ──
function amount(ctx) {
  const X = [-5.6, 0, 5.6]
  const SHARE = [36, 18, 8]
  const TEXT = ['35,8', '18,4', '7,9']
  return slide(ctx, {
    id: 'chislo', tab: 'Сколько их', pal: PAL.s45,
    title: 'Где их больше',
    lead: 'Сравним, какую долю клетки крысы занимают митохондрии.',
    btn: 'Заселить клетку →',
    choices: ['Сердце', 'Печень', 'Железа'],
    stage: { seed: 18, front: false },
    cam: { t: V(0, 3.2, 0), dist: 40, el: 0.2, phoneFit: 2.15 },
    steps: [
      { t: 'В обычной клетке их около 2000 — до <b>25 %</b> объёма', big: '≈ 2000', eq: 'длина 1,5–10 мкм, ширина 0,25–1 мкм' },
      { t: 'Клетка <b>сердца</b>', k: 'Сердце', big: '35,8 %', eq: 'объёма клетки — митохондрии', dur: 1.8 },
      { t: 'Клетка <b>печени</b>', k: 'Печень', big: '18,4 %', eq: 'объёма клетки', dur: 1.5 },
      { t: 'Клетка <b>поджелудочной железы</b>', k: 'Железа', big: '7,9 %', eq: 'объёма клетки', dur: 1.2 },
      { t: 'Число и форма зависят от работы клетки: сердце трудится без отдыха', k: 'Вывод', big: 'работа ↑', eq: 'митохондрий больше' },
    ],
    build({ root, fx }) {
      const set = group(root)
      X.forEach((x) => put(set, cyl(1.3, 1.7, 0.7, 40), C.violet, x, 0.35, 0))
      bake(set)
      const rand = rng(33)
      const cells = X.map((x, i) => {
        const g = group(root, x, 3.4, 0)
        const skin = new THREE.Mesh(new THREE.SphereGeometry(2.45, 40, 30), new THREE.MeshBasicMaterial({ color: ['#ff9db0', '#ffc48a', '#d9c0ff'][i], transparent: true, opacity: 0.34, depthWrite: false }))
        g.add(skin)
        put(g, torus(2.45, 0.12, 80), [C.pink, C.orange, C.violet][i], 0, 0, 0, 0.035)
        const mitos = Array.from({ length: SHARE[i] }, (_, j) => {
          // равномерная россыпь по кругу
          const a = j * 2.399, d = 2.05 * Math.sqrt((j + 0.6) / SHARE[i])
          const m = group(g, Math.cos(a) * d, Math.sin(a) * d, (rand() - 0.5) * 0.6)
          put(m, new THREE.CapsuleGeometry(0.17, 0.3, 4, 12), C.orange, 0, 0, 0, 0.03)
          put(m, new THREE.CapsuleGeometry(0.07, 0.24, 4, 8), C.yellow, 0, 0, 0.14, 0)
          m.userData = { a: rand() * Math.PI, w: 0.4 + rand() }
          return m
        })
        return { g, mitos }
      })

      // сердце над первой клеткой
      const s = new THREE.Shape()
      s.moveTo(0, -0.7)
      s.bezierCurveTo(-1.2, 0.1, -0.8, 0.95, 0, 0.45)
      s.bezierCurveTo(0.8, 0.95, 1.2, 0.1, 0, -0.7)
      const heart = group(root, X[0], 6.9, 0)
      put(heart, new THREE.ExtrudeGeometry(s, { depth: 0.3, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.12, bevelSegments: 4 }), C.red, 0, 0, -0.15)
      const liver = group(root, X[1], 6.8, 0)
      const lobe = put(liver, ball(0.8), '#a8503f', -0.25, 0, 0)
      lobe.scale.set(1.35, 0.8, 0.6)
      put(liver, ball(0.45), '#b86050', 0.8, -0.15, 0).scale.set(1.2, 0.75, 0.6)
      const gland = group(root, X[2], 6.8, 0)
      for (let j = 0; j < 7; j++) put(gland, ball(0.36 - j * 0.02), '#ffcf7a', -0.9 + j * 0.3, Math.sin(j) * 0.12, 0, 0.035)

      return {
        pose(n, k, t) {
          cells.forEach((c, i) => {
            const p = prog(n, k, i + 1)
            c.mitos.forEach((m, j) => {
              const q = span(p, (j / c.mitos.length) * 0.75, (j / c.mitos.length) * 0.75 + 0.25)
              m.visible = q > 0
              m.scale.setScalar(Math.max(0.001, back(q)))
              m.rotation.z = m.userData.a + Math.sin(t * m.userData.w) * 0.35
            })
            c.g.position.y = 3.4 + Math.sin(t * 1.3 + i * 2) * 0.1
          })
          const beat = prog(n, k, 1) > 0 ? Math.max(0, Math.sin(t * 7)) * 0.18 : 0
          heart.scale.setScalar(1 + beat)
          liver.rotation.z = Math.sin(t) * 0.06
          gland.rotation.z = Math.sin(t * 0.8 + 2) * 0.08
        },
        done(n) { if (n === 4) fx.burst(V(X[0], 6.6, 0.5), 36, 6, 1.4) },
        tags(n, k) {
          const names = ['Сердце', 'Печень', 'Поджелудочная']
          return X.map((x, i) => {
            const shown = n > i + 1 || (n === i + 1 && k > 0.8)
            return { id: `c${i}`, html: shown ? `${names[i]}<small>${TEXT[i]} %</small>` : names[i], p: V(x, 0.7, 1.4), dx: 0, dy: 44 + (i === 1 ? 24 : 0) }
          })
        },
      }
    },
  })
}

// ── 17. откуда взялись ──
function origin(ctx) {
  return slide(ctx, {
    id: 'simbioz', tab: 'Откуда', pal: PAL.s45,
    title: 'Бывшие бактерии?',
    lead: 'Одна из гипотез — <b>симбиоз</b>.',
    stage: { seed: 19, front: false },
    cam: { t: V(0, 3.3, 0), dist: 40, el: 0.17, phoneFit: 2.15 },
    steps: [
      { t: 'Жила свободная бактерия, умевшая дышать кислородом', big: 'давно', eq: 'свободный прокариот', btn: 'Что было дальше?' },
      { t: 'Случайно проникла в клетку с ядром — и осталась', big: 'симбиоз', eq: 'выгодно обеим', dur: 2 },
      { t: 'Много генов переехало в <b>ядро</b> хозяина', big: 'гены →', eq: 'бактерия стала органоидом', dur: 2 },
      { t: '<b>Полуавтономна</b>: своя ДНК есть, но многие белки приходят из клетки', big: '½', eq: 'не самостоятельный организм', dur: 1.8 },
      { t: 'Увидел Кёлликер, изучал Альтман («биобласты»), имя дал Бенда', k: 'Кто открывал', big: '1898', eq: '«митохондрия» — нить и зёрнышко' },
    ],
    build({ root, fx }) {
      const host = group(root, 1.6, 3.6, -0.4)
      const skin = new THREE.Mesh(new THREE.SphereGeometry(3.4, 48, 36), new THREE.MeshBasicMaterial({ color: '#9ee7ff', transparent: true, opacity: 0.28, depthWrite: false }))
      host.add(skin)
      put(host, torus(3.4, 0.15, 110), C.sky, 0, 0, 0, 0.04)
      put(host, ball(1.15), C.violet, 1.2, 0.7, -0.6)
      put(host, ball(0.42), C.pink, 1.3, 0.8, 0.45, 0.035)
      const stand = group(root)
      put(stand, cyl(1.9, 2.3, 0.6, 48), C.violet, 1.6, 0.3, -0.4)
      bake(stand)

      const bug = group(root)
      const free = group(bug)
      put(free, new THREE.CapsuleGeometry(0.62, 1.1, 8, 24), C.green, 0, 0, 0).rotation.z = Math.PI / 2
      for (const [x, y] of [[-0.3, 0.12], [0.35, -0.1]]) put(free, torus(0.2, 0.05, 28), C.violet, x, y, 0.62, 0.02)
      const tail = tube(free, Array.from({ length: 9 }, (_, i) => V(-1.1 - i * 0.24, Math.sin(i * 1.4) * 0.28, 0)), 0.07, C.leaf, { seg: 48 })
      const grown = group(bug)
      const m = mito(grown, { a: 1.5, b: 0.82, bend: 0.22, h: 0.42, deep: 0.25 })
      m.rotation.x = 1.2
      bake(m)

      const genes = Array.from({ length: 8 }, (_, i) => put(root, new THREE.CapsuleGeometry(0.1, 0.22, 4, 8), [C.yellow, C.pink][i % 2], 0, 0, 0, 0.025))
      const helpers = Array.from({ length: 5 }, () => put(root, ball(0.18, 14, 10), C.teal, 0, 0, 0, 0.03))

      const cards = [['1850-е', 'Кёлликер'], ['1890-е', 'Альтман'], ['1898', 'Бенда']].map(([year, name], i) => {
        const g = group(root, -6.8 + i * 2.7, 0, 3.3)
        limb(g, V(0, 0, -0.2), V(0, 1, -0.2), 0.1, C.white)
        sign(g, year, 2, 0.62, { face: C.yellow, frame: C.red, y: 1.9 })
        sign(g, name, 2, 0.5, { face: C.white, frame: C.violet, y: 1.05 })
        return g
      })

      const nucleus = V(2.8, 4.3, -1)
      const seat = V(0.1, 2.7, 1)
      return {
        pose(n, k, t) {
          const into = ease(prog(n, k, 1))
          bug.position.lerpVectors(V(-6.2, 4.4, 0.8), seat, into)
          bug.position.y += Math.sin(Math.PI * into) * 1 + Math.sin(t * 2) * 0.1
          bug.rotation.z = Math.sin(t * 1.4) * 0.12 + (1 - into) * Math.sin(t * 3) * 0.05
          const change = prog(n, k, 2)
          free.visible = change < 0.55
          grown.visible = change >= 0.55
          grown.scale.setScalar(Math.max(0.001, back(span(change, 0.55, 1))))
          genes.forEach((g, i) => {
            const q = span(change, i * 0.06, 0.45 + i * 0.06)
            g.visible = q > 0 && q < 1
            hop(g, bug.position, nucleus, q, 1.2 + (i % 3) * 0.4)
            g.rotation.z = t * 4 + i
          })
          const semi = prog(n, k, 3)
          helpers.forEach((h, i) => {
            const u = (t * 0.35 + i / 5) % 1
            h.visible = semi > 0.5
            h.position.lerpVectors(nucleus, bug.position, u)
            h.position.y += Math.sin(Math.PI * u) * 1.3
            h.position.z += 0.6
          })
          const hist = prog(n, k, 4)
          cards.forEach((c, i) => {
            const q = span(hist, i * 0.25, 0.5 + i * 0.25)
            c.visible = q > 0
            c.scale.setScalar(Math.max(0.001, back(q)))
          })
          skin.scale.setScalar(1 + Math.sin(t * 2.1) * 0.012)
        },
        done(n) { if (n === 1) fx.burst(seat, 24, 4, 1.1) },
        tags(n, k) {
          const list = []
          if (n === 0) {
            list.push({ id: 'b', html: 'Бактерия', p: V(-6.2, 5.1, 0.8), dx: 0, dy: -54 })
            list.push({ id: 'h', cls: 'blue', html: 'Клетка с ядром', p: V(3.8, 6.2, 0), dx: 66, dy: -30 })
          }
          if (n === 2 && k > 0.6) list.push({ id: 'y', html: 'Ядро', p: V(2.8, 5.3, -0.6), dx: 70, dy: -50 })
          if (n === 2 && k > 0.9) list.push({ id: 'mm', html: 'Митохондрия', p: V(0.1, 1.9, 1.4), dx: -150, dy: 30 })
          if (n === 3 && k > 0.6) list.push({ id: 'pr', html: 'Белки из клетки', p: V(1.5, 5.1, 0.4), dx: -160, dy: -60 })
          return list
        },
      }
    },
  })
}

export default function s45(ctx) {
  return { id: 's45', nav: '§45', short: 'митохондрия', num: '§45 · силовая станция', title: 'Митохондрия', views: [structure(ctx), amount(ctx), origin(ctx)] }
}
