// Итог §40–46: вся дорога глюкозы, сравнение этапов, тест и задачи.
import * as THREE from 'three'
import { V, C, INK, put, box, ball, cyl, cone, torus, group, sign, label, battery, balloon, flag, sparks, ease, back } from '../kit.js'
import { slide, stage, prog, span, hop, PAL } from '../slide.js'
import { drop, atom } from '../parts.js'
import { ferris, coaster, carousel } from '../park.js'
import { bake } from '../scenery.js'

// ── 1. вся дорога ──
function route(ctx) {
  const ROAD = [V(-8.4, 3.2, 2), V(-6.3, 2.2, 1.9), V(-2.4, 3, 1.6), V(2.9, 3.9, 1.4)]
  return slide(ctx, {
    id: 'doroga', tab: 'Весь путь', pal: PAL.end,
    title: 'Вся дорога глюкозы',
    lead: 'Соберём все аттракционы вместе.',
    stage: { seed: 25, r: 10.4, front: false, back: false },
    cam: { t: V(0, 2.2, 1), dist: 40, el: 0.34, phoneFit: 2.2 },
    steps: [
      { t: 'Одна молекула <b>глюкозы</b> входит в парк', big: '0', eq: 'АТФ в копилке', btn: 'В путь' },
      { t: '<b>Гликолиз</b> в цитоплазме, без кислорода: получаются 2 ПВК', k: 'Остановка 1', big: '2', eq: 'АТФ', dur: 2 },
      { t: '<b>Цикл Кребса</b> в матриксе: снимает водород и выпускает CO₂', k: 'Остановка 2', big: '4', eq: '2 + 2 АТФ', dur: 2 },
      { t: '<b>Дыхательная цепь</b> и синтаза: водород соединяется с O₂ в воду', k: 'Остановка 3', big: '38', eq: '4 + 34 АТФ', dur: 2.8 },
      { t: 'C₆H₁₂O₆ + 6O₂ → 6CO₂ + 6H₂O + <b>38 АТФ</b>', k: 'Итог', big: '38', eq: 'АТФ из одной глюкозы' },
    ],
    build({ root, fx }) {
      const house = group(root, -6.3, 0, 0)
      put(house, cyl(1.35, 1.5, 1.9, 8), C.teal, 0, 0.95, 0)
      put(house, cone(1.8, 1.2, 8), C.orange, 0, 2.5, 0)
      put(house, box(0.8, 1.1, 0.2, 0.2), INK, 0, 0.55, 1.4, 0)
      bake(house)
      flag(house, 0, 0, 3.9, C.red)
      const wheel = ferris(root, { R: 1.85, n: 8, y: 2.7, size: 0.7 })
      wheel.g.position.set(-2.4, 0, -0.4)
      const track = coaster(root, [V(1.2, 1, 1), V(2.2, 3.4, -0.4), V(3.4, 3.6, -1.2), V(4.4, 1.6, -1), V(4.2, 1.1, 0.6), V(2.8, 2.2, 1.2)], { color: C.red, cars: 3 })
      const merry = carousel(root, 6.9, -0.2, 0.82)
      for (const [text, x] of [['Гликолиз', -6.3], ['Кребс', -2.4], ['Цепь', 2.9], ['Синтаза', 6.9]]) {
        sign(root, text, 2.3, 0.6, { face: C.white, frame: C.violet, x, y: 0.55, z: 2.7 })
      }

      const sugar = group(root)
      put(sugar, cyl(0.62, 0.62, 0.42, 6), C.pink, 0, 0, 0).rotation.x = Math.PI / 2
      label(sugar, 'C₆', 1.5, '#ffffff')
      const halves = [0, 1].map(() => atom(root, 'C₃', C.coral, 0.42))
      // 38 настоящих аккумуляторов: 2, потом ещё 2, потом 34
      const stock = Array.from({ length: 38 }, (_, i) => {
        const x = -5.4 + (i % 19) * 0.6
        const b = battery(root, x, 0, 4.7 + Math.floor(i / 19) * 1.05, 0.38)
        return b
      })
      const order = (i) => (i < 2 ? [1, i / 2] : i < 4 ? [2, (i - 2) / 2] : [3, (i - 4) / 34])
      const gas = [0, 1, 2].map(() => atom(root, 'CO₂', '#c9c6d8', 0.42, INK))
      const water = [0, 1, 2].map((i) => drop(root, 'H₂O', 0.4))

      return {
        pose(n, k, t, dt) {
          wheel.set(n >= 2 ? t * 0.5 : 0.2, t)
          track.set(n >= 3 ? t * 3.4 : 0.6)
          if (n >= 3) merry.rot.rotation.y += dt * 1.8
          let i = Math.min(3, Math.max(1, n))
          const p = n === 0 ? 0 : n > 3 ? 1 : ease(span(k, 0, 0.55))
          if (n === 0) sugar.position.copy(ROAD[0])
          else hop(sugar, ROAD[i - 1], ROAD[i], p, 2.2)
          sugar.position.y += Math.sin(t * 2.4) * 0.1
          sugar.rotation.z = t * 0.8
          // после гликолиза глюкоза — это две половинки
          const split = n >= 2 || (n === 1 && k > 0.55)
          sugar.visible = !split
          halves.forEach((h, j) => {
            h.visible = split && (n < 3 || k < 0.55)
            h.position.copy(sugar.position)
            h.position.x += j ? 0.55 : -0.55
            h.position.y += Math.sin(t * 3 + j * 3) * 0.14
          })
          stock.forEach((b, j) => {
            const [step, u] = order(j)
            const q = span(prog(n, k, step), 0.45 + u * 0.4, 0.62 + u * 0.38)
            b.visible = q > 0
            b.scale.setScalar(Math.max(0.001, 0.38 * back(q)))
          })
          gas.forEach((g, j) => {
            const u = (t * 0.28 + j / 3) % 1
            g.visible = n === 2 && k > 0.5
            g.position.set(-2.4 + Math.sin(j * 2 + t) * 0.7, 3.4 + u * 2.8, 0.6)
            g.scale.setScalar(Math.max(0.001, Math.min(1, (1 - u) * 2)))
          })
          water.forEach((w, j) => {
            const u = (t * 0.45 + j / 3) % 1
            w.visible = n === 3 && k > 0.5
            w.position.set(3.4 + j * 0.8 - 0.8, 4.8 - u * 3.4, 1.6)
          })
        },
        done(n) {
          if (n === 3) fx.burst(V(0, 2, 5), 40, 7, 1.5)
          if (n === 4) fx.burst(V(2, 5, 1), 36, 7, 1.5)
        },
        tags(n, k) {
          if (k < 0.7) return []
          if (n === 1) return [{ id: 'a', html: '2 ПВК', p: V(-6.3, 3.2, 1.9), dx: 20, dy: -90 }]
          if (n === 2) return [{ id: 'b', html: 'CO₂ уходит', p: V(-2.4, 5, 0.6), dx: 100, dy: -60 }]
          if (n === 3) return [{ id: 'c', html: 'Вода', p: V(3.4, 4, 1.6), dx: 90, dy: -80 }]
          return []
        },
      }
    },
  })
}

// ── доска поверх сцены ──
function makeBoard() {
  let el = null
  return {
    show(html, cls = '') {
      if (!el) { el = document.createElement('div'); document.body.append(el) }
      el.className = `board ${cls}`
      el.innerHTML = html
    },
    hide() { el?.remove(); el = null },
  }
}

// общий остров для таблицы, теста и задач: десять шаров — десять вопросов
function hall() {
  const root = group({ add() {} })
  const world = stage(root, { seed: 26, r: 10, front: false })
  const fx = sparks(root, 90)
  const colors = [C.red, C.orange, C.yellow, C.green, C.teal, C.sky, C.violet, C.pink, C.coral, C.yellow]
  const balls = colors.map((c, i) => {
    const g = balloon(root, c, -6.75 + i * 1.5, 2.6, 4.2, String(i + 1))
    g.scale.setScalar(0.85)
    return { g, x: g.position.x, lift: 0, to: 0 }
  })
  let marks = []
  let party = 0
  const st = {
    root,
    sun: V(-9, 15, 13),
    center: V(0, 1, 0),
    pal: PAL.end,
    update(t, dt) {
      world(t)
      fx.update(dt)
      balls.forEach((b, i) => {
        const lift = marks[i] === true ? 1 : 0
        b.lift += (lift - b.lift) * Math.min(1, dt * 3)
        b.g.visible = marks[i] !== false
        b.g.position.set(b.x, 2.2 + b.lift * 1.1 + Math.sin(t * 1.6 + i) * 0.14, 4.2)
        b.g.rotation.z = Math.sin(t * 1.1 + i * 2) * 0.07
      })
      if (party > 0) {
        party -= dt
        if (Math.random() < dt * 4) fx.burst(V((Math.random() - 0.5) * 16, 3 + Math.random() * 5, 3), 18, 5, 1.3)
      }
    },
  }
  return {
    st,
    marks(list) { marks = list },
    pop(i, good) { fx.burst(V(balls[i].x, good ? 3.4 : 2.4, 4.2), good ? 16 : 28, good ? 4 : 6, 1) },
    party(sec) { party = sec },
  }
}

const HALL_CAM = { t: V(0, 5.3, 0), dist: 40, az: 0, el: 0.12, phoneFit: 2.15 }

// ── 2. сравнение этапов ──
const ROWS = [
  ['Где идёт', 'В какой части клетки идёт каждый этап?', 'цитоплазма', 'митохондрии'],
  ['Скорость', 'Какой этап быстрее?', 'быстро', 'медленнее'],
  ['Энергия', 'В каком виде выходит энергия?', 'АТФ и тепло', 'АТФ и тепло'],
  ['Продукты', 'Что остаётся в конце?', 'молочная кислота (или спирт и CO₂)', 'CO₂ и H₂O'],
  ['АТФ', 'Сколько АТФ с одной глюкозы?', '<big>2</big>', '<big>36</big>'],
  ['Условия', 'Что нужно, чтобы этап шёл?', 'ферменты, кислород не нужен', 'кислород, ферменты, целые мембраны'],
  ['КПД', 'Какая доля энергии запасается?', '40,8 %', '55 %'],
]

function compare(ctx, room) {
  const { ui } = ctx
  const board = makeBoard()
  let n = 0
  function render() {
    board.show(`<table>
      <tr><th></th><th>Без кислорода</th><th>С кислородом</th></tr>
      ${ROWS.map(([name, , a, b], i) => `<tr class="${i < n ? (i === n - 1 ? 'open new' : 'open') : ''}"><td>${name}</td>${i < n ? `<td>${a}</td><td>${b}</td>` : '<td>?</td><td>?</td>'}</tr>`).join('')}
    </table>`, 'compare')
    ui.html('#cstep', n < ROWS.length ? `<small>Вопрос ${n + 1} из ${ROWS.length}</small><b>${ROWS[n][1]}</b>` : '<small>Итог</small><b>Без кислорода — <b>быстро, но мало</b>. С кислородом — в 18 раз больше АТФ</b>')
    ui.html('#cnext', n < ROWS.length ? 'Открыть ответ' : 'К тесту →')
  }
  const forward = () => {
    if (n >= ROWS.length) return ctx.next()
    n++
    if (n === ROWS.length) room.party(2)
    render()
  }
  return {
    id: 'sravnenie', tab: 'Сравнение', st: room.st, cam: HALL_CAM,
    html: `
      <h2>Два этапа рядом</h2>
      <p>Сначала отвечаете вы, потом открываем строку.</p>
      <p class="step" id="cstep"></p>
      <div class="actions">
        <button class="btn primary" data-act="next" id="cnext"></button>
        <button class="btn" data-act="reset">Сначала</button>
      </div>`,
    enter() { n = 0; room.marks([]); render() },
    leave() { board.hide() },
    act(name) {
      if (name === 'next') forward()
      else { n = 0; render() }
    },
    space: forward,
  }
}

// ── 3. тест ──
// [параграф, вопрос, варианты, номер верного, пояснение]
const QUIZ = [
  ['§40', 'Из чего состоит молекула АТФ?', ['аденин, дезоксирибоза, два фосфата', 'аденин, рибоза, три фосфата', 'глюкоза и три фосфата'], 1, 'АТФ — нуклеотид с тремя фосфатами.'],
  ['§40', 'Где в АТФ запасена энергия?', ['в связях между фосфатами', 'в аденине', 'в рибозе'], 0, 'Это макроэргические связи «~».'],
  ['§41', 'Где идёт гликолиз?', ['в матриксе митохондрии', 'в ядре', 'в цитоплазме'], 2, 'И кислород ему не нужен.'],
  ['§41', 'Сколько АТФ в итоге даёт гликолиз одной глюкозы?', ['36', '2', '4'], 1, '4 образуются, но 2 потрачены на старт.'],
  ['§42', 'Что цикл Кребса передаёт в дыхательную цепь?', ['водород на переносчиках', 'кислород', 'глюкозу'], 0, 'Водород везут НАД·Н и ФАД·Н₂.'],
  ['§43', 'Что такое катаболизм?', ['синтез сложных веществ', 'выведение веществ из организма', 'расщепление веществ с выделением энергии'], 2, 'Это энергетический обмен.'],
  ['§44', 'Что происходит на подготовительном этапе?', ['образуется 36 АТФ', 'крупные молекулы распадаются на мелкие', 'работает дыхательная цепь'], 1, 'Белки, углеводы и жиры — до мономеров.'],
  ['§45', 'Что такое кристы?', ['складки внутренней мембраны', 'поры наружной мембраны', 'кольцевая ДНК'], 0, 'Они увеличивают рабочую площадь.'],
  ['§46', 'Что проходит через канал АТФ-синтазы?', ['электроны', 'молекулы кислорода', 'ионы водорода H⁺'], 2, 'Их поток даёт энергию для синтеза АТФ.'],
  ['§46', 'Что будет, если повредить внутреннюю мембрану?', ['АТФ станет вдвое больше', 'АТФ перестанет запасаться, пойдёт тепло', 'остановится только гликолиз'], 1, 'Без целой мембраны разность потенциалов не удержать.'],
]
const LETTERS = ['А', 'Б', 'В']

function quiz(ctx, room) {
  const { ui } = ctx
  const board = makeBoard()
  let i = 0
  let picked = null // выбранный вариант; -1 — ответ показали без выбора
  let marks = []
  const score = () => marks.filter((m) => m === true).length
  function render() {
    if (i >= QUIZ.length) {
      board.show(`<div class="result"><small>Тест пройден</small><b>${score()} из ${QUIZ.length}</b><p>${score() >= 8 ? 'Отлично! Парк энергии открыт.' : score() >= 5 ? 'Хорошо. Пару аттракционов стоит пройти ещё раз.' : 'Прокатимся по парку ещё раз?'}</p></div>`, 'quiz')
    } else {
      const [par, q, options, right, why] = QUIZ[i]
      const done = picked !== null
      board.show(`
        <small>Вопрос ${i + 1} из ${QUIZ.length} · ${par}</small>
        <h3>${q}</h3>
        <div class="opts">${options.map((o, j) => `<button data-act="answer" data-n="${j}" class="${done ? (j === right ? 'good' : j === picked ? 'bad' : 'dim') : ''}"><i>${LETTERS[j]}</i>${o}</button>`).join('')}</div>
        <p class="why">${done ? why : ' '}</p>`, 'quiz')
    }
    ui.html('#qstep', `<small>Счёт класса</small><b>Верно: ${score()} из ${marks.filter((m) => m !== null).length}</b>`)
    ui.html('#qnext', i >= QUIZ.length ? 'К задачам →' : picked === null ? 'Показать ответ' : i === QUIZ.length - 1 ? 'Результат →' : 'Следующий вопрос →')
  }
  function answer(j) {
    if (i >= QUIZ.length || picked !== null) return
    const right = QUIZ[i][3]
    picked = j
    // если ответ только показали, шар остаётся на месте и в счёт не идёт
    if (j >= 0) {
      marks[i] = j === right
      room.pop(i, j === right)
    }
    render()
  }
  function forward() {
    if (i >= QUIZ.length) return ctx.next()
    if (picked === null) return answer(-1)
    i++
    picked = null
    if (i === QUIZ.length && score() >= 5) room.party(5)
    render()
  }
  function reset() {
    i = 0
    picked = null
    marks = Array(QUIZ.length).fill(null)
    room.marks(marks)
    room.party(0)
    render()
  }
  return {
    id: 'test', tab: 'Тест', st: room.st, cam: HALL_CAM,
    html: `
      <h2>Проверим себя</h2>
      <p>Класс отвечает — нажимаем на вариант.</p>
      <p class="step" id="qstep"></p>
      <div class="actions">
        <button class="btn primary" data-act="next" id="qnext"></button>
        <button class="btn" data-act="reset">Сначала</button>
      </div>`,
    enter: reset,
    leave() { board.hide() },
    act(name, el) {
      if (name === 'answer') answer(Number(el.dataset.n))
      else if (name === 'next') forward()
      else reset()
    },
    space: forward,
  }
}

// ── 4. задачи ──
const TASKS = [
  {
    text: 'Образовалось <b>684 молекулы АТФ</b>. Сколько молекул глюкозы расщепилось полностью?',
    lines: ['Одна глюкоза при полном расщеплении даёт <b>38 АТФ</b>', '684 : 38 = <b>18</b>', 'Ответ: <b>18 молекул глюкозы</b>'],
  },
  {
    text: 'Расщепилось <b>7 моль глюкозы</b>, из них полностью — только 2. Сколько получилось молочной кислоты, CO₂, АТФ и сколько ушло O₂?',
    lines: [
      'Неполностью: 7 − 2 = <b>5 моль</b> → <b>10 моль</b> молочной кислоты и 10 моль АТФ',
      'Полностью: 2 моль → <b>12 моль CO₂</b> и 76 моль АТФ',
      'Кислород: 2 × 6 = <b>12 моль O₂</b>',
      'Всего АТФ: 10 + 76 = <b>86 моль</b>',
    ],
  },
]

function tasks(ctx, room) {
  const { ui } = ctx
  const board = makeBoard()
  let i = 0, n = 0, finished = false
  function render() {
    const task = TASKS[i]
    if (finished) {
      board.show('<div class="result"><small>Конец маршрута</small><b>Спасибо!</b><p>Глюкоза → АТФ. Вопросы?</p></div>', 'quiz')
    } else {
      board.show(`
        <small>Задача ${i + 1} из ${TASKS.length}</small>
        <h3>${task.text}</h3>
        <ol>${task.lines.map((line, j) => `<li class="${j < n ? 'open' : ''}"><span>${j < n ? line : '…'}</span></li>`).join('')}</ol>`, 'quiz')
    }
    ui.html('#tstep', finished
      ? '<small>Финиш</small><b>Мы прошли весь парк: от АТФ до дыхательной цепи</b>'
      : `<small>Решаем вместе</small><b>${n ? `Открыто шагов: ${n} из ${task.lines.length}` : 'Сначала подумайте сами'}</b>`)
    ui.html('#tnext', finished ? 'В начало парка' : n < task.lines.length ? 'Следующий шаг' : i < TASKS.length - 1 ? 'Следующая задача →' : 'Финиш →')
  }
  function forward() {
    if (finished) return ctx.go('cover')
    if (n < TASKS[i].lines.length) n++
    else if (i < TASKS.length - 1) { i++; n = 0 }
    else { finished = true; room.party(8) }
    render()
  }
  function reset() { i = 0; n = 0; finished = false; room.party(0); render() }
  return {
    id: 'zadachi', tab: 'Задачи', st: room.st, cam: HALL_CAM,
    html: `
      <h2>Две задачи</h2>
      <p>Считаем по числам из учебника.</p>
      <p class="step" id="tstep"></p>
      <div class="actions">
        <button class="btn primary" data-act="next" id="tnext"></button>
        <button class="btn" data-act="reset">Сначала</button>
      </div>`,
    enter() { room.marks([]); reset() },
    leave() { board.hide() },
    act(name) { name === 'next' ? forward() : reset() },
    space: forward,
  }
}

export default function final(ctx) {
  const room = hall()
  return { id: 'end', nav: 'Тест', short: '', num: 'Итог · §40–46', title: 'Итог и тест', views: [route(ctx), compare(ctx, room), quiz(ctx, room), tasks(ctx, room)] }
}
