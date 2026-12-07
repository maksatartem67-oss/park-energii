// §41 · без кислорода: гликолиз, брожение и сколько от этого толку (стр. 172–176, рис. 100).
import * as THREE from 'three'
import { V, C, INK, put, box, ball, cyl, cone, torus, group, limb, tube, sign, battery, label, ease, back } from '../kit.js'
import { slide, prog, span, hop, PAL } from '../slide.js'
import { atom, carbon, phos, crate, flat, pad } from '../parts.js'
import { glow, bake } from '../scenery.js'

// ── 4. гликолиз: два раза платим — взбираемся, потом скатываемся и получаем ──
function glycolysis(ctx) {
  const X = [-7.4, -5.3, -3.2, -1.1, 1, 3.1, 5.2, 7.3]
  const H = [1, 2.3, 2.3, 3.6, 3.6, 2.7, 1.9, 1.1]
  const NAME = ['глюкоза', 'глюкозо-6-фосфат', 'фруктозо-6-фосфат', 'фруктозо-1,6-бисфосфат', 'два трёхуглеродных сахара', '1,3-бисфосфоглицериновая кислота', '3-фосфоглицериновая кислота', 'пировиноградная кислота (ПВК)']
  return slide(ctx, {
    id: 'glikoliz', tab: 'Гликолиз', pal: PAL.s41,
    title: 'Гликолиз',
    lead: 'В <b>цитоплазме</b>, без кислорода. 10 реакций, здесь главные шаги.',
    btn: 'Следующий шаг →',
    stage: { seed: 5, r: 10, front: false },
    cam: { t: V(0, 3.1, 0), dist: 41, el: 0.2, phoneFit: 2.15 },
    steps: [
      { t: 'Глюкоза: шесть атомов углерода', big: '6 C', eq: NAME[0] },
      { t: 'Тратим 1 АТФ — фосфат садится на глюкозу', big: '−1 АТФ', eq: NAME[1] },
      { t: 'Молекула перестраивается', big: '6 C', eq: NAME[2] },
      { t: 'Тратим ещё 1 АТФ', big: '−1 АТФ', eq: NAME[3] },
      { t: 'Режем пополам', big: '2 × 3 C', eq: NAME[4] },
      { t: 'Водород забирает НАД<sup>+</sup>, прибавляется фосфат', big: '2 НАД·Н₂', eq: NAME[5] },
      { t: 'Катимся вниз и получаем 2 АТФ', big: '+2 АТФ', eq: NAME[6] },
      { t: 'Ещё 2 АТФ. Готовы две молекулы ПВК', big: '+2 АТФ', eq: NAME[7] },
    ],
    facts: (n) => [
      [n >= 3 ? '−2' : n >= 1 ? '−1' : '0', 'потрачено'],
      [n >= 7 ? '+4' : n >= 6 ? '+2' : '0', 'получено'],
      [n >= 7 ? '2' : '?', 'чистыми АТФ'],
    ],
    build({ root, fx }) {
      const hill = group(root)
      const cols = ['#ff9d7a', '#ffb35c', '#ffc94a', '#ffd23f', '#b6dd52', '#63cf7a', '#2fb7a8', '#3a9ad9']
      X.forEach((x, i) => {
        put(hill, box(1.95, H[i], 2.2, 0.18), cols[i], x, H[i] / 2, -0.9)
        put(hill, box(2, 0.16, 2.3, 0.07), C.white, x, H[i] + 0.06, -0.9)
        const num = group(hill, x, 0.45, 0.24)
        put(num, cyl(0.32, 0.32, 0.1, 28), C.white, 0, 0, 0, 0.03).rotation.x = Math.PI / 2
        label(num, String(i), 0.75).position.z = 0.1
      })
      pad(hill, 4.6, 3.7, 1.5, C.white)
      pad(hill, -0.4, 4.2, 1.4, C.white)
      bake(hill)

      const top = (i) => H[i] + 1.05
      const mol = group(root)
      const halves = [0, 1].map(() => group(mol))
      // шесть атомов сначала кольцом, после разрезания — две тройки
      const ring = Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2 + Math.PI / 6
        return V(Math.cos(a) * 0.58, Math.sin(a) * 0.58, 0)
      })
      const atoms = ring.map((p, i) => carbon(halves[i >= 2 && i < 5 ? 0 : 1], 0.3))
      const tri = [[V(-0.45, 0, 0), V(0, 0.26, 0), V(0.45, 0, 0)], [V(-0.45, 0, 0), V(0, -0.26, 0), V(0.45, 0, 0)]]
      const order = atoms.map((a) => halves.indexOf(a.parent))
      const inHalf = [0, 0]
      const slots = atoms.map((a, i) => tri[order[i]][inHalf[order[i]]++])
      // фосфаты на половинках
      const tags = [0, 1].map((h) => [phos(halves[h], 0.27), phos(halves[h], 0.27)])

      const spend = [1, 3].map((step, j) => ({ step, full: battery(root, 0, 0, 0, 0.6), empty: flat(root, 0.6), to: V(X[step] + 0.62, 0.12, 1.9 + j * 0.01) }))
      const gain = Array.from({ length: 4 }, (_, j) => ({ step: j < 2 ? 6 : 7, g: battery(root, 0, 0, 0, 0.62), to: V(3.5 + j * 0.72, 0.16, 3.7) }))
      const nad = [0, 1].map((j) => ({ g: crate(root, 'НАД·Н₂', C.blue, 1.15, 0.7), to: V(-0.4, 0.52 + j * 0.74, 4.2) }))

      return {
        pose(n, k, t) {
          const i = Math.max(0, n - 1)
          const e = n ? ease(span(k, 0.2, 0.8)) : 0
          mol.position.set(X[i] + (X[n] - X[i]) * e, top(i) + (top(n) - top(i)) * e + Math.sin(Math.PI * e) * 0.9 + Math.sin(t * 2.4) * 0.05, -0.4)
          if (!n) mol.position.set(X[0], top(0) + Math.sin(t * 2.4) * 0.05, -0.4)
          const cut = ease(prog(n, k, 4))
          halves[0].position.set(0, cut * 0.95, 0)
          halves[1].position.set(0, -cut * 0.05, 0)
          atoms.forEach((a, j) => a.position.lerpVectors(ring[j], slots[j], cut))
          // сколько фосфатов на каждой половине после каждого шага
          const count = [[0, 0], [1, 0], [1, 0], [1, 1], [1, 1], [2, 2], [1, 1], [0, 0]]
          const now = k > 0.6 ? count[n] : count[Math.max(0, n - 1)]
          tags.forEach((pair, h) => pair.forEach((p, j) => {
            p.visible = j < now[h]
            const side = h === 0 ? -1 : 1
            const x = n >= 4 && cut > 0.5 ? (j ? 0.92 : -0.92) : j ? side * 1.05 : side * 1.05
            const y = n >= 4 && cut > 0.5 ? 0 : j * 0.6
            p.position.set(n >= 4 && cut > 0.5 ? x : (h ? 1.05 : -1.05), y, 0.05)
          }))
          spend.forEach((s) => {
            const p = prog(n, k, s.step)
            const here = V(X[s.step], top(s.step), -0.4)
            const come = span(p, 0, 0.55)
            s.full.visible = p > 0 && come < 1
            hop(s.full, V(X[s.step] - 0.5, 8.6, 1.5), here, come, 0.3)
            s.empty.visible = come >= 1
            hop(s.empty, here, s.to, span(p, 0.55, 1), 1)
          })
          gain.forEach((o, j) => {
            const p = span(prog(n, k, o.step), 0.6 + (j % 2) * 0.12, 0.88 + (j % 2) * 0.12)
            o.g.visible = p > 0
            hop(o.g, V(X[o.step], top(o.step), -0.4), o.to, p, 2.2)
          })
          nad.forEach((o, j) => {
            const p = span(prog(n, k, 5), 0.55 + j * 0.15, 0.85 + j * 0.15)
            o.g.visible = p > 0
            hop(o.g, V(X[5], top(5), -0.4), o.to, p, 2)
          })
        },
        done(n) { if (n) fx.burst(V(X[n], top(n), 0.3), n >= 6 ? 30 : 14, 5, 1) },
        tags(n, k) {
          const list = []
          if (n === 0) list.push({ id: 'src', html: 'Из крахмала<small>или гликогена</small>', p: V(X[0], top(0) + 0.8, -0.4), dx: 60, dy: -90 })
          if (n >= 6 && k > 0.9) list.push({ id: 'bank', html: 'Получили АТФ', p: V(5.6, 1.1, 3.7), dx: 130, dy: -20, wide: true })
          if (n >= 1 && n <= 3) list.push({ id: 'adp', cls: 'blue', html: 'Пустой АТФ → АДФ', p: V(X[1] + 0.62, 0.9, 1.9), dx: -30, dy: 92, wide: true })
          return list
        },
      }
    },
  })
}

// ── 5. брожение: что получится из ПВК без кислорода ──
function ferment(ctx) {
  const X = [-5.7, 0, 5.7]
  return slide(ctx, {
    id: 'brozhenie', tab: 'Брожение', pal: PAL.s41,
    title: 'Брожение',
    lead: 'Кислорода нет — из <b>ПВК</b> выходит конечный продукт. Кто бродит?',
    btn: 'Следующий →',
    choices: ['Мышцы', 'Кефир', 'Квас'],
    stage: { seed: 6, r: 9.8, front: false },
    cam: { t: V(0, 3.2, 0), dist: 40, el: 0.17, phoneFit: 2.15 },
    steps: [
      { t: 'ПВК ждёт: выберите, куда она попадёт', big: 'ПВК', eq: 'C₃H₄O₃' },
      { t: 'В мышцах человека и животных — <b>молочная кислота</b>', k: 'Мышцы', big: 'C₃H₆O₃', eq: 'молочнокислое брожение' },
      { t: 'Бактерии и грибки: тоже молочная кислота — <b>кефир</b>, простокваша, силос', k: 'Молочнокислые бактерии', big: 'C₃H₆O₃', eq: 'молочнокислое брожение' },
      { t: 'Дрожжи: этиловый <b>спирт</b> и <b>CO₂</b> — так делают квас', k: 'Дрожжи', big: 'спирт + CO₂', eq: 'спиртовое брожение', dur: 1.8 },
      { t: 'Другие микробы дают ацетон или уксусную кислоту', k: 'Бывает и так', big: '≠', eq: 'продукты бывают разными' },
    ],
    build({ root }) {
      const stalls = X.map((x, i) => {
        const g = group(root, x, 0, -0.8)
        const s = group(g)
        put(s, box(4.2, 0.7, 2.2, 0.16), C.cream, 0, 0.35, 0)
        for (const dx of [-1.9, 1.9]) limb(s, V(dx, 0.6, -0.9), V(dx, 4.2, -0.9), 0.09, C.white)
        for (let j = 0; j < 7; j++) put(s, box(0.62, 0.16, 1.2, 0.07), j % 2 ? C.white : [C.red, C.blue, C.orange][i], -1.86 + j * 0.62, 4.35, -0.55).rotation.x = 0.35
        sign(s, ['МЫШЦЫ', 'КЕФИР', 'КВАС'][i], 2.4, 0.56, { face: C.yellow, frame: [C.red, C.blue, C.orange][i], y: 5, z: -0.8 })
        bake(s)
        return g
      })
      // мышца
      const arm = group(stalls[0], -0.9, 0.7, 0)
      limb(arm, V(-0.3, 0.45, 0), V(0.65, 0.45, 0), 0.34, C.skin)
      const biceps = put(arm, ball(0.44), C.skin, 0.1, 0.75, 0)
      limb(arm, V(0.75, 0.45, 0), V(0.9, 1.45, 0), 0.26, C.skin)
      put(arm, ball(0.36), C.skin, 0.92, 1.75, 0)
      // кефир
      const bottle = group(stalls[1], -0.9, 0.7, 0)
      put(bottle, cyl(0.55, 0.6, 1.4, 28), C.white, 0, 0.7, 0)
      put(bottle, cyl(0.28, 0.5, 0.45, 28), C.white, 0, 1.6, 0)
      put(bottle, cyl(0.32, 0.32, 0.25, 24), C.blue, 0, 1.95, 0)
      put(bottle, cyl(0.62, 0.62, 0.55, 28), C.teal, 0, 0.6, 0)
      const germs = [0, 1, 2].map((j) => put(stalls[1], new THREE.CapsuleGeometry(0.13, 0.3, 4, 10), C.green, -1.65 + j * 0.2, 2.3, 0.3, 0.03))
      // бочка кваса и дрожжи
      const barrel = group(stalls[2], -0.95, 0.7, 0)
      put(barrel, cyl(0.62, 0.62, 1.5, 24), '#b5774a', 0, 0.75, 0)
      put(barrel, cyl(0.72, 0.72, 0.7, 24), '#c98a5b', 0, 0.75, 0)
      for (const y of [0.2, 1.3]) put(barrel, torus(0.66, 0.06, 40), '#5b5278', 0, y, 0, 0.025).rotation.x = Math.PI / 2
      const yeast = [[-0.35, 2], [0.1, 2.25], [0.4, 1.9]].map(([x, y]) => atom(barrel, '', '#f4dcae', 0.24))
      yeast.forEach((o, j) => o.position.set(-0.35 + j * 0.38, 1.85 + (j % 2) * 0.25, 0))
      const bubbles = Array.from({ length: 7 }, () => put(stalls[2], ball(0.12, 12, 8), C.white, 0, 0, 0, 0.025))

      // банки «других»
      const extra = [['ацетон', C.violet, -2.85], ['уксус', C.pink, 2.85]].map(([name, color, x]) => {
        const g = group(root, x, 0, 3.6)
        put(g, cyl(0.6, 0.6, 1.1, 28), color, 0, 0.55, 0)
        put(g, cyl(0.45, 0.45, 0.22, 24), C.white, 0, 1.2, 0)
        return { g, name }
      })

      const mols = X.map((x, i) => {
        const g = group(root)
        const atoms = [0, 1, 2].map((j) => carbon(g, 0.34))
        return { g, atoms, from: V(x + 0.75, 7, 0.2), to: V(x + 0.85, 1.9, 0) }
      })
      const gas = atom(root, 'CO₂', '#dfe6f2', 0.55, INK)

      return {
        pose(n, k, t) {
          mols.forEach((m, i) => {
            const p = prog(n, k, i + 1)
            hop(m.g, m.from, m.to, span(p, 0, 0.65), 0.6)
            m.g.position.y += p === 0 ? Math.sin(t * 2 + i * 2) * 0.12 : 0
            const done = span(p, 0.65, 1)
            m.atoms.forEach((a, j) => {
              a.position.set((j - 1) * 0.56, (j % 2) * 0.24, j * 0.004)
              if (i === 2 && j === 2) a.visible = done < 0.5
              a.scale.setScalar(1 + Math.sin(done * Math.PI) * 0.25)
            })
          })
          const split = span(prog(n, k, 3), 0.65, 1)
          gas.visible = split > 0
          gas.position.set(X[2] + 1.9, 2.4 + split * 1.2 + Math.sin(t * 1.7) * 0.15, 0.4)
          gas.scale.setScalar(Math.max(0.001, back(split)))
          biceps.scale.y = 0.85 + (prog(n, k, 1) > 0 ? Math.abs(Math.sin(t * 5)) * 0.4 : 0)
          germs.forEach((g, j) => {
            const on = prog(n, k, 2)
            g.position.y = 2.3 + Math.sin(t * 3 + j * 2) * 0.2 * (0.3 + on)
            g.rotation.z = t * (0.4 + on) + j * 2
          })
          const fizz = prog(n, k, 3)
          bubbles.forEach((b, j) => {
            const u = (t * 0.55 + j / 7) % 1
            b.visible = fizz > 0.5
            b.position.set(-0.95 + Math.sin(j * 3) * 0.45, 2.2 + u * 2, 0.4)
            b.scale.setScalar(1 - u * 0.5)
          })
          extra.forEach((o, i) => {
            const p = prog(n, k, 4)
            o.g.visible = p > 0
            o.g.scale.setScalar(Math.max(0.001, back(span(p, i * 0.25, 0.75 + i * 0.25))))
          })
        },
        tags(n, k) {
          const list = []
          if (n === 0) list.push({ id: 'pvk', html: 'ПВК<small>3 атома углерода</small>', p: V(X[0] + 0.75, 7.4, 0.2), dx: 130, dy: -4 })
          const done = (i) => n > i || (n === i && k > 0.8)
          if (done(1)) list.push({ id: 'm', html: 'Молочная кислота', p: V(X[0] + 0.85, 1.5, 0), dx: 6, dy: 122, wide: true })
          if (done(2)) list.push({ id: 'k', html: 'Молочная кислота', p: V(X[1] + 0.85, 1.5, 0), dx: 6, dy: 122, wide: true })
          if (done(3)) list.push({ id: 's', html: 'Спирт<small>2 атома углерода</small>', p: V(X[2] + 0.6, 1.8, 0), dx: 24, dy: 128 })
          if (done(4)) list.push({ id: 'a', cls: 'blue', html: 'Ацетон, уксусная кислота', p: [V(-2.85, 1.3, 3.6), V(2.85, 1.3, 3.6)], dx: 0, dy: -52 })
          return list
        },
      }
    },
  })
}

// ── 6. выгодно ли ──
function profit(ctx) {
  return slide(ctx, {
    id: 'vygoda', tab: 'Выгодно ли?', pal: PAL.s41,
    title: 'Много ли это?',
    lead: 'Сравним добычу без кислорода со всей энергией глюкозы.',
    btn: 'Дальше →',
    stage: { seed: 7 },
    cam: { t: V(0, 3.3, 0), dist: 40, el: 0.14, phoneFit: 2.1 },
    steps: [
      { t: 'Два бака для энергии. Пока пустые', btn: 'Налить' },
      { t: 'Вся энергия глюкозы при полном окислении', big: '2921', eq: 'кДж/моль' },
      { t: 'До молочной кислоты выделяется только малая часть', big: '150', eq: 'кДж/моль — около 5 % от всей', dur: 1.8 },
      { t: 'Из этих 150 в двух АТФ запасается 61,2', big: '40,8 %', eq: '2 × 30,6 = 61,2 кДж', dur: 1.8 },
      { t: 'Остальное заперто в молочной кислоте. Зато выручает, когда кислорода нет', k: 'Вывод', big: '≈ 95 %', eq: 'ещё не добыто' },
    ],
    facts: (n) => (n >= 3 ? [['2 АТФ', 'вся добыча'], ['≈ 5 %', 'энергии глюкозы']] : []),
    build({ root, fx }) {
      const BIG = 7, SMALL = 6
      const frame = group(root)
      const glassMat = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.22, depthWrite: false })
      const tank = (x, r, h) => {
        put(frame, cyl(r + 0.25, r + 0.35, 0.5, 48), C.violet, x, 0.25, 0)
        for (const y of [0.5, h + 0.5]) put(frame, torus(r + 0.04, 0.11, 64), C.white, x, y, 0, 0.035).rotation.x = Math.PI / 2
        for (const dx of [-1, 1]) limb(frame, V(x + dx * (r + 0.04), 0.5, 0), V(x + dx * (r + 0.04), h + 0.5, 0), 0.07, C.white, 0.025)
        const shell = new THREE.Mesh(new THREE.CylinderGeometry(r + 0.02, r + 0.02, h, 48, 1, true), glassMat)
        shell.position.set(x, h / 2 + 0.5, 0)
        root.add(shell)
        return x
      }
      tank(-4, 1.6, BIG)
      tank(2.6, 1.35, SMALL)
      bake(frame)
      const liquid = (x, r, color) => put(root, new THREE.CylinderGeometry(r, r, 1, 48), color, x, 0.5, 0)
      const big = liquid(-4, 1.5, C.yellow)
      const slice = liquid(-4, 1.54, C.red)
      const small = liquid(2.6, 1.25, C.red)
      const kept = liquid(2.6, 1.29, C.green)
      const fill = (m, from, h) => { m.visible = h > 0.005; m.scale.y = Math.max(0.001, h); m.position.y = 0.5 + from + h / 2 }
      // струйка из ломтика в маленький бак
      const pour = new THREE.CatmullRomCurve3([V(-2.5, 0.75, 0.4), V(-0.7, 4, 0.4), V(0.8, 6.8, 0.2), V(2.4, 6.4, 0)])
      const drops = Array.from({ length: 14 }, () => put(root, ball(0.17, 12, 8), C.red, 0, 0, 0, 0.03))
      const cells = [0, 1].map((i) => battery(root, 0, 0, 0, 1))
      const lock = group(root, -4, 4.8, 1.8)
      put(lock, box(1.25, 1.05, 0.5, 0.2), C.orange, 0, -0.15, 0)
      put(lock, torus(0.42, 0.13, 32, Math.PI), '#8d88a8', 0, 0.4, 0, 0.035)
      for (const dx of [-0.42, 0.42]) limb(lock, V(dx, 0.3, 0), V(dx, 0.42, 0), 0.13, '#8d88a8', 0.035)
      put(lock, ball(0.14), INK, 0, -0.1, 0.28, 0)

      return {
        pose(n, k, t) {
          const full = prog(n, k, 1) * BIG
          const part = span(prog(n, k, 2), 0, 0.3) * BIG * 0.05
          fill(slice, 0, Math.min(part, full))
          fill(big, part, Math.max(0, full - part) * (1 + (n ? Math.sin(t * 2) * 0.002 : 0)))
          const flow = prog(n, k, 2)
          const level = span(flow, 0.3, 1) * SMALL
          const green = ease(prog(n, k, 3)) * SMALL * 0.408
          fill(kept, 0, Math.min(green, level))
          fill(small, green, Math.max(0, level - green))
          drops.forEach((d, i) => {
            const u = (t * 0.8 + i / 14) % 1
            d.visible = flow > 0.2 && flow < 1
            d.position.copy(pour.getPointAt(u))
          })
          cells.forEach((c, i) => {
            const p = span(prog(n, k, 3), 0.3 + i * 0.2, 0.75 + i * 0.2)
            c.visible = p > 0
            hop(c, V(2.6, 2, 0.6), V(5.6 + i * 1.15, 0.05, 1.8 + i * 0.5), p, 2)
          })
          const l = prog(n, k, 4)
          lock.visible = l > 0
          lock.scale.setScalar(Math.max(0.001, back(l)))
          lock.rotation.z = Math.sin(t * 2) * 0.08
        },
        done(n) { if (n === 3) fx.burst(V(6.2, 1.8, 2), 30, 5, 1.2) },
        tags(n, k) {
          const list = []
          const done = (i) => n > i || (n === i && k > 0.85)
          if (done(1)) list.push({ id: 'g', html: 'Глюкоза<small>2921 кДж/моль</small>', p: V(-5.55, 6, 0), dx: -52, dy: -30, wide: true })
          if (done(2)) list.push({ id: 'b', html: 'Брожение<small>150 кДж/моль</small>', p: V(3.95, 5, 0), dx: 140, dy: -10 })
          if (done(3)) list.push({ id: 'a', cls: 'blue', html: 'В 2 АТФ<small>61,2 кДж = 40,8 %</small>', p: V(3.95, 1.9, 0), dx: 150, dy: -40 })
          return list
        },
      }
    },
  })
}

export default function s41(ctx) {
  return { id: 's41', nav: '§41', short: 'без O₂', num: '§41 · без кислорода', title: 'Без кислорода', views: [glycolysis(ctx), ferment(ctx), profit(ctx)] }
}
