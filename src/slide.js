// Общий слайд. Сцена задаётся одной функцией pose(n, k, t): шаг n, доля перехода k.
// Всё положение деталей считается из них, поэтому быстрые нажатия и перескоки ничего не ломают.
import * as THREE from 'three'
import { V, group, island, tree, sparks, rng, ease, C } from './kit.js'
import { bush, flowers, fence, rocks, cloudSea, islet, airBalloon, bake } from './scenery.js'

export const PAL = {
  s40: { top: '#4a9be8', bot: '#ffe0b4', glow: '#fff7d4' },
  s41: { top: '#2f9fc4', bot: '#d6f5d4', glow: '#f6ffe4' },
  s42: { top: '#6a6fd8', bot: '#ffc2b0', glow: '#fff0cc' },
  s43: { top: '#8566d2', bot: '#ffb6a2', glow: '#ffeec6' },
  s44: { top: '#4a86e0', bot: '#c8f0de', glow: '#fbffe2' },
  s45: { top: '#4d59c2', bot: '#d4c2ff', glow: '#f7ecff' },
  s46: { top: '#37398f', bot: '#b59aee', glow: '#dfe9ff' },
  end: { top: '#5b74dc', bot: '#ffc4a4', glow: '#fff0c8' },
}

export const clamp01 = (x) => Math.max(0, Math.min(1, x))
// насколько случилось событие шага i: прошлые — целиком, текущий — идёт
export const prog = (n, k, i) => (n > i ? 1 : n === i ? k : 0)
// кусок перехода от a до b, растянутый в 0..1
export const span = (k, a, b) => clamp01((k - a) / (b - a))
export function hop(obj, from, to, k, h = 1.6) {
  obj.position.lerpVectors(from, to, ease(k))
  obj.position.y += Math.sin(Math.PI * k) * h
}

// остров с зеленью, облаками под ним и мелочами на горизонте
export function stage(root, { r = 9.4, seed = 1, grass = C.green, back = true, sides = true, front = true, far = true } = {}) {
  const deco = group(root)
  const rand = rng(seed * 97 + 13)
  island(deco, r, grass)
  rocks(deco, r, seed * 7 + 3)
  const put = (a, d) => [Math.sin(a) * d, Math.cos(a) * d]
  if (back) {
    for (let i = 0; i < 9; i++) {
      const a = Math.PI * (0.6 + (i / 8) * 0.8) + (rand() - 0.5) * 0.1
      const [x, z] = put(a, r - 0.9 - rand() * 0.8)
      const s = 0.8 + rand() * 0.5
      tree(deco, x, z, s, s > 1.05 ? '#1f8f6a' : C.leaf)
    }
  }
  if (sides) {
    for (const side of [-1, 1]) {
      const [x, z] = put(side * 1.62, r - 0.9)
      tree(deco, x, z, 0.95 + rand() * 0.3, rand() > 0.5 ? '#1f8f6a' : C.leaf)
      const [bx, bz] = put(side * 1.28, r - 1)
      bush(deco, bx, bz, 0.8 + rand() * 0.3)
      fence(deco, r - 0.4, side < 0 ? -1.5 : 0.72, side < 0 ? -0.72 : 1.5, 0.13)
    }
  }
  if (front) {
    for (let i = 0; i < 6; i++) {
      const side = i % 2 ? 1 : -1
      const [x, z] = put(side * (0.12 + Math.floor(i / 2) * 0.2 + rand() * 0.08), r - 1.1 - rand() * 0.6)
      flowers(deco, x, z, seed + i, 7)
    }
  }
  bake(deco)
  const sea = cloudSea(root, r + 2.6, -4.4, 14, seed * 5 + 2)
  const floats = []
  if (far) {
    const flip = seed % 2 ? 1 : -1
    // на каждом острове горизонт чуть свой
    if (seed % 3 !== 2) floats.push(islet(root, (10.5 + (seed % 4)) * flip, 5.6 + (seed % 3), -17, 0.55 + (seed % 2) * 0.15))
    if (seed % 3 !== 0) floats.push(airBalloon(root, -(8 + (seed % 5)) * flip, 6.8 + (seed % 2), -20, 0.78))
  }
  return (t) => {
    sea(t)
    floats.forEach((o, i) => (o.g.position.y = o.y + Math.sin(t * 0.55 + i * 2.4 + seed) * 0.4))
  }
}

const DEF_CAM = { t: V(0, 3.2, 0), dist: 40, az: 0, el: 0.17, phoneFit: 2.05 }

export function slide(ctx, spec) {
  const { ui } = ctx
  const root = group({ add() {} })
  const fx = sparks(root, 90)
  const world = stage(root, spec.stage)
  const scene = spec.build({ root, fx, ctx })
  const steps = spec.steps
  const last = steps.length - 1
  let n = 0, k = 1

  function render(pop) {
    const s = steps[n]
    ui.html('#sstep', `<small>${s.k ?? (n ? `Шаг ${n} из ${last}` : 'Старт')}</small><b>${s.t}</b>`)
    ui.html('#snext', n === last ? (spec.after ?? 'Дальше →') : s.btn ?? spec.btn ?? 'Дальше →')
    ui.readout(s.big ?? '', s.eq ?? '', pop)
    const facts = spec.facts?.(n) ?? []
    const box = ui.q('#sfacts')
    if (box) {
      box.className = `facts${facts.length === 3 ? ' three' : facts.length === 1 ? ' one' : ''}`
      ui.html('#sfacts', facts.map(([v, label]) => `<div><b>${v}</b><span>${label}</span></div>`).join(''))
    }
    spec.choices?.forEach((_, i) => ui.press(`[data-n="${i + 1}"]`, n === i + 1))
  }
  function set(m, animate) {
    n = m
    k = animate ? 0 : 1
    fx.clear()
    render(animate)
  }
  const forward = () => (n < last ? set(n + 1, true) : ctx.next())

  const st = {
    root,
    sun: spec.sun ?? V(-9, 15, 13),
    center: V(0, 1, 0),
    pal: spec.pal,
    update(t, dt) {
      if (k < 1) {
        k = Math.min(1, k + dt / (steps[n].dur ?? spec.dur ?? 1.3))
        if (k === 1) scene.done?.(n)
      }
      world(t)
      scene.pose(n, k, t, dt)
      fx.update(dt)
    },
  }

  const chips = spec.choices
    ? `<div class="chips">${spec.choices.map((c, i) => `<button data-act="pick" data-n="${i + 1}" aria-pressed="false">${c}</button>`).join('')}</div>`
    : ''

  return {
    id: spec.id, tab: spec.tab, st,
    cam: { ...DEF_CAM, ...spec.cam },
    html: `
      <h2>${spec.title}</h2>
      <p>${spec.lead}</p>
      <p class="step" id="sstep"></p>
      ${chips}
      <div class="actions">
        <button class="btn primary" data-act="next" id="snext"></button>
        <button class="btn" data-act="reset">Сначала</button>
      </div>
      <div class="facts" id="sfacts"></div>`,
    enter() { set(0, false) },
    act(name, el) {
      if (name === 'next') forward()
      else if (name === 'pick') set(Number(el.dataset.n), true)
      else set(0, true)
    },
    space: forward,
    tags: () => (scene.tags?.(n, k) ?? []).map((tag) => {
      const list = tag.o ? [tag.o] : Array.isArray(tag.p) ? tag.p : [tag.p]
      const pts = list.map((p) => (p.isObject3D ? () => p.getWorldPosition(new THREE.Vector3()) : () => p.clone().add(root.position)))
      return { ...tag, pts }
    }),
  }
}
