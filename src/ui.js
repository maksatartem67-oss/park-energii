// Оболочка: шапка с главами, левая панель, нижняя строка, справки и выноски к деталям.
import INFO from './info.js'
import { sfx, sound } from './sound.js'

const $ = (s) => document.querySelector(s)

export function createUI(actions) {
  const panel = $('#panel'), nav = $('#nav'), readout = $('#readout'), tags = $('#tags'), svg = $('#leaders')
  const root = document.documentElement

  // круг от нажатия на кнопку
  addEventListener('pointerdown', (e) => {
    if (!e.target.closest?.('button')) return
    const r = document.createElement('i')
    r.className = 'ripple'
    r.style.cssText = `left:${e.clientX}px;top:${e.clientY}px`
    document.body.append(r)
    setTimeout(() => r.remove(), 700)
  })

  // название главы крупно, пока камера летит
  let card = null
  function chapter(ch) {
    card?.remove()
    card = null
    if (!ch || !ch.num) return
    const el = (card = document.createElement('div'))
    el.className = 'chapcard'
    el.innerHTML = `<small>${ch.num}</small><i></i><b>${ch.title}</b>`
    document.body.append(el)
    setTimeout(() => el.remove(), 2600)
  }

  // кнопки игры (data-down) срабатывают в момент касания: там важна точность
  document.addEventListener('pointerdown', (e) => {
    const b = e.target.closest('button[data-down]')
    if (!b || e.button > 0) return
    e.preventDefault()
    actions.act(b.dataset.act, b)
  })
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button')
    if (!b) return
    b.blur()
    // с мыши и пальца такие кнопки уже сработали; click остаётся для клавиатуры
    if (b.dataset.down !== undefined && e.detail > 0) return
    if (b.dataset.sound) sound.toggle(b.dataset.sound)
    else if (b.dataset.info !== undefined) info()
    else if (b.dataset.close !== undefined) info(false)
    else if (b.dataset.solve !== undefined) sheet.classList.add('solved')
    else if (b.dataset.go) actions.go(b.dataset.go)
    else if (b.dataset.act) { info(false); actions.act(b.dataset.act, b) }
  })

  // справка по кнопке «Подробнее»: сама не выскакивает
  const sheet = document.createElement('aside')
  sheet.className = 'sheet'
  document.body.append(sheet)
  let extra = null // справка открытого экрана
  let heading = ''
  const isOpen = () => sheet.classList.contains('open')
  function info(open = !isOpen()) {
    if (open === isOpen() || (open && !extra)) return
    if (open) {
      const list = (items) => `<ul>${items.map((s) => `<li>${s}</li>`).join('')}</ul>`
      sheet.classList.remove('solved')
      sheet.innerHTML = `
        <button class="close" data-close aria-label="Закрыть">×</button>
        <small>Подробнее · учебник, стр. ${extra.page}</small>
        <h3>${extra.title ?? heading}</h3>
        ${extra.items ? list(extra.items) : `<p>${extra.ask}</p><button class="btn solve" data-solve>Показать решение</button>${list(extra.solve)}`}`
      sheet.scrollTop = 0
    }
    sheet.classList.toggle('open', open)
    panel.querySelector('.more')?.setAttribute('aria-expanded', open)
    sfx.pop(open)
  }

  // в меню сразу виден весь маршрут; ещё не построенные главы приглушены
  const ROUTE = ['§40', '§41', '§42', '§43', '§44', '§45', '§46', 'Игра']
  function setNav(chapters) {
    const built = chapters.filter((c) => c.id !== 'cover')
    nav.innerHTML = ROUTE.map((name) => {
      const c = built.find((x) => x.nav === name)
      return c
        ? `<button data-go="${c.views[0].id}" data-ch="${c.id}" title="${c.title}">${c.nav}<span> ${c.short}</span></button>`
        : `<button disabled>${name}</button>`
    }).join('')
  }

  // одиночное число на табло набегает, а не выскакивает
  let counted = { eq: null, value: 0 }
  function countUp(el, eq) {
    const text = el.textContent
    const m = !el.children.length && text.match(/^(\D*?)(\d{1,3}(?:\s\d{3})+|\d+)(,\d+)?(\D*)$/)
    if (!m) { counted = { eq, value: 0 }; return }
    const [, head, int, frac = '', tail] = m
    const value = Number(int.replace(/\s/g, '') + frac.replace(',', '.'))
    const from = counted.eq === eq ? counted.value : 0
    counted = { eq, value }
    const places = Math.max(0, frac.length - 1)
    const spaced = /\s/.test(int)
    const t0 = performance.now()
    const tick = (now) => {
      if (!el.isConnected) return
      const k = Math.min(1, Math.max(0, now - t0) / 750)
      let s = (from + (value - from) * (1 - (1 - k) ** 3)).toFixed(places).replace('.', ',')
      if (spaced) s = s.replace(/\B(?=(\d{3})+(?!\d))/g, ' ')
      el.textContent = k < 1 ? head + s + tail : text
      if (k < 1) requestAnimationFrame(tick)
    }
    tick(t0)
  }

  let last = ''
  function setReadout(big = '', eq = '', pop = false) {
    const key = `${big}|${eq}`
    if (key === last && !pop) return
    last = key
    readout.innerHTML = `${big ? `<div class="big">${big}</div>` : ''}${eq ? `<div class="eq">${eq}</div>` : ''}`
    readout.classList.remove('pop')
    if (pop) {
      void readout.offsetWidth
      readout.classList.add('pop')
      const el = readout.querySelector('.big')
      if (el) countUp(el, eq)
    }
  }

  // на узком экране меню и вкладки прокручиваются сами к открытому пункту
  function centerCurrent() {
    for (const strip of [nav, panel.querySelector('.tabs')]) {
      const b = strip?.querySelector('[aria-current="true"]')
      if (!b) continue
      const s = strip.getBoundingClientRect(), r = b.getBoundingClientRect()
      strip.scrollLeft += r.left + r.width / 2 - (s.left + s.width / 2)
    }
  }
  addEventListener('resize', centerCurrent)
  document.fonts?.ready.then(centerCurrent)

  function setView(view, ch) {
    root.dataset.view = view.id
    root.dataset.zoom = ''
    root.dataset.ch = ch.id
    for (const b of nav.children) b.setAttribute('aria-current', b.dataset.ch === ch.id)
    setReadout()
    sheet.classList.remove('open')
    extra = INFO[view.id] ?? null
    if (view.id !== 'cover') {
      const tabs = ch.views.length > 1 ? `<div class="tabs">${ch.views.map((v) => `<button data-go="${v.id}" aria-current="${v === view}">${v.tab}</button>`).join('')}</div>` : ''
      const more = extra ? `<button class="more" data-info aria-expanded="false"><i>i</i>${extra.title ?? 'Подробнее'}</button>` : ''
      panel.innerHTML = `<div class="num">${ch.num}</div>${tabs}${view.html}${more}`
      panel.scrollTop = 0
      heading = panel.querySelector('h2')?.textContent ?? ''
    }
    centerCurrent()
  }

  const q = (sel) => panel.querySelector(sel)

  // ── выноски ──
  const pool = new Map()
  function label(id, cls, html) {
    let n = pool.get(id)
    if (!n) {
      const el = document.createElement('div')
      tags.append(el)
      const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
      path.setAttribute('pathLength', '1')
      svg.prepend(path)
      n = { el, path, dots: [], html: null, shown: false }
      pool.set(id, n)
    }
    if (n.html !== html || n.cls !== cls) { n.el.innerHTML = html; n.html = html; n.cls = cls; n.el.className = `tag ${cls}` }
    return n
  }
  // list: {id, cls, html, points:[[x,y]...], at:[x,y]}
  function drawTags(list) {
    const used = new Set()
    for (const t of list) {
      used.add(t.id)
      const n = label(t.id, t.cls, t.html)
      n.el.style.display = ''
      n.el.style.left = `${t.at[0]}px`
      n.el.style.top = `${t.at[1]}px`
      n.path.setAttribute('d', t.points.map((p) => `M${p[0]} ${p[1]}L${t.at[0]} ${t.at[1]}`).join(''))
      // выноска сначала прочерчивается от детали, потом появляется табличка
      if (!n.shown) {
        n.shown = true
        n.path.classList.remove('draw')
        void n.path.getBoundingClientRect()
        n.path.classList.add('draw')
      }
      while (n.dots.length < t.points.length) { const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle'); c.setAttribute('r', 3.6); svg.append(c); n.dots.push(c) }
      n.dots.forEach((d, i) => { const p = t.points[i]; d.style.display = p ? '' : 'none'; if (p) { d.setAttribute('cx', p[0]); d.setAttribute('cy', p[1]) } })
    }
    for (const [id, n] of pool) if (!used.has(id)) { n.shown = false; n.el.style.display = 'none'; n.path.setAttribute('d', ''); n.dots.forEach((d) => (d.style.display = 'none')) }
  }

  return {
    setNav, setView, drawTags, q, chapter, info,
    get infoOpen() { return isOpen() },
    readout: setReadout,
    zoom(on) { root.dataset.zoom = on ? '1' : '' },
    text(sel, v) { const n = q(sel); if (n && n.textContent !== String(v)) n.textContent = v },
    html(sel, v) { const n = q(sel); if (n && n.dataset.h !== v) { n.innerHTML = v; n.dataset.h = v } },
    press(sel, on) { q(sel)?.setAttribute('aria-pressed', on) },
    enable(sel, on) { const n = q(sel); if (n && n.disabled === on) n.disabled = !on },
  }
}
