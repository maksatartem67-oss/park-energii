// Движок: острова-залы, перелёты камеры, выноски, клавиши и подстройка качества.
// Основа из заготовки krasivye-saity, рендер и переходы свои.
import * as THREE from 'three'
import { createRenderer, createBackdrop, createLights } from './gfx.js'
import { createPost } from './post.js'
import { wind, pixels } from './life.js'
import { revealable, createReveal, createStream } from './motion.js'
import { createUI } from './ui.js'
import { ease, V } from './kit.js'
import { sfx, sound } from './sound.js'

const DAYLIGHT = { key: '#ffd9ac', ki: 2.5, sky: '#b9c8f5', ground: '#39325c', hi: 1.1 }

export async function createSite(build) {
  // шрифт нужен до того, как на 3D-деталях рисуются надписи
  const probe = 'АБВГДЕЖЗИКЛМНОПРСТУФХЦЧШЭЮЯ абвгдежзиклмнопрстуфхцчшщыэюя 0123456789 ·§→₂⁺×−'
  await Promise.all([
    document.fonts.load("900 80px 'Nunito Variable'", probe),
    document.fonts.load("700 20px 'Nunito Variable'", probe),
  ])

  const canvas = document.querySelector('#c')
  const renderer = createRenderer(canvas)
  const scene = new THREE.Scene()
  const backdrop = createBackdrop()
  scene.add(backdrop.mesh)
  const lights = createLights(scene)
  const camera = new THREE.PerspectiveCamera(24, 16 / 9, 2, 260)
  const post = createPost(renderer)

  // ── главы ──
  let now = 0
  let view = null
  let shake = 0
  let drift = 0 // после перелёта камера ещё немного подплывает
  let nudge = 0 // лёгкий наезд на каждом шаге
  let focus = 40
  const timers = []
  const later = (d, f) => timers.push({ at: now + d, f })
  const ui = createUI({ go: (v) => go(v), act: (name, el) => view.act?.(name, el) })
  const ctx = {
    ui, later,
    go: (v, d) => go(v, d),
    next: () => step(1),
    reframe: (spec) => startFlight(goal(view, spec), 1.1, false, view.st),
    shake: (power = 0.25) => (shake = Math.max(shake, power)),
    nudge: () => (nudge = 1),
    is: (id) => view?.id === id,
    get now() { return now },
  }

  const chapters = build(ctx)
  const ORDER = chapters.flatMap((c) => c.views.map((v) => Object.assign(v, { ch: c })))
  const byId = Object.fromEntries(ORDER.map((v) => [v.id, v]))
  const stations = [...new Set(ORDER.map((v) => v.st))]
  // острова стоят в ряд; перед перелётом нужный переезжает вплотную к текущему
  const STEP = 40
  stations.forEach((s, i) => { s.root.position.x = i * STEP; scene.add(s.root) })
  ui.setNav(chapters)
  revealable(scene)
  const reveal = createReveal()
  const stream = createStream(scene)

  const col = (c) => new THREE.Color(c)
  const colors = (p) => ({ top: col(p.top), bot: col(p.bot), glow: col(p.glow) })
  const palCache = new Map()
  const palOf = (v) => { const p = v.pal || v.st.pal; return palCache.get(p) || palCache.set(p, colors(p)).get(p) }
  const toneOf = (v) => (v.pal || v.st.pal).tone || 'light'

  function goal(v, spec = v.cam) {
    return { target: spec.t.clone().add(v.st.root.position), dist: spec.dist, az: spec.az, el: spec.el }
  }

  view = ORDER[0]
  const cam = goal(view)
  const pal = colors(view.pal || view.st.pal)
  let flight = null
  const pointer = { x: 0, y: 0, sx: 0, sy: 0, az: 0, el: 0, down: null }

  function startFlight(to, dur, far, fromSt) {
    flight = {
      t: 0, dur, far, fromSt, tone: document.documentElement.dataset.tone,
      from: { target: cam.target.clone(), dist: cam.dist, az: cam.az + pointer.az, el: cam.el + pointer.el },
      pal: Object.fromEntries(Object.entries(pal).map(([k, c]) => [k, c.clone()])),
      to,
    }
    pointer.az = pointer.el = 0
    document.documentElement.classList.toggle('flying', far)
  }

  function go(id, dur) {
    const to = byId[id]
    if (!to || to === view) return
    const from = view
    const far = to.st !== from.st
    if (far) to.st.root.position.x = from.st.root.position.x + Math.sign(ORDER.indexOf(to) - ORDER.indexOf(from)) * STEP
    from.leave?.(to)
    view = to
    ui.setView(to, to.ch)
    const time = dur ?? (far ? 2.5 : 1.25)
    startFlight(goal(to), time, far, from.st)
    if (far && time > 0.1) {
      const a = from.st.root.position, b = to.st.root.position
      flight.dir = Math.sign(b.x - a.x)
      reveal.start(b.x, a.x, { delay: time * 0.3 })
      stream.start(V(a.x, 2.4, 2), V(b.x, 2.4, 1))
      if (to.ch !== from.ch) ui.chapter(to.ch)
      drift = 1
    } else {
      reveal.stop()
      stream.stop()
      drift = 0
      ui.chapter(null)
    }
    sound.mood(to.id === 'igra' ? 'game' : 'calm')
    if (time > 0.1) {
      if (far) {
        sfx.flight(time)
        if (to.ch !== from.ch && to.ch.num) sfx.chapter()
      } else sfx.turn()
    }
    to.enter?.(from)
  }

  // ── управление ──
  const step = (d) => { const i = ORDER.indexOf(view) + d; if (ORDER[i]) go(ORDER[i].id) }
  const next = () => (view === ORDER[0] && view.space ? view.space() : step(1))
  addEventListener('keydown', (e) => {
    if (e.metaKey || e.ctrlKey || e.altKey) return
    if (e.target.closest?.('button') && (e.key === ' ' || e.key === 'Enter')) return
    // в игре удержание клавиши не считается за много нажатий
    if (e.repeat && view.noRepeat) return e.preventDefault()
    // открытая справка: кликер и пробел сначала закрывают её, чтобы не проскочить шаг
    if (ui.infoOpen && [' ', 'PageDown', 'Enter', 'Escape'].includes(e.key)) { e.preventDefault(); ui.info(false) }
    else if (e.code === 'KeyE') post.on = !post.on
    else if (e.code === 'KeyI') ui.info()
    else if (e.code === 'KeyM') sound.toggle('music')
    else if (e.code === 'KeyN') sound.toggle('fx')
    else if (e.key === 'PageDown') { e.preventDefault(); view.space ? view.space() : next() } // кликер: сначала шаги слайда
    else if (e.key === 'ArrowRight') { e.preventDefault(); next() }
    else if (e.key === 'ArrowLeft' || e.key === 'PageUp') { e.preventDefault(); step(-1) }
    else if (e.key === ' ') { e.preventDefault(); view.space ? view.space() : next() }
    else if (e.code === 'KeyF') document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()
    else if (e.code === 'KeyB') sound.duck(document.documentElement.classList.toggle('black'))
  })
  canvas.addEventListener('pointerdown', (e) => {
    if (ui.infoOpen) return ui.info(false)
    if (view.tap) return view.tap()
    pointer.down = { x: e.clientX, y: e.clientY, az: pointer.az, el: pointer.el }
    canvas.setPointerCapture(e.pointerId)
  })
  canvas.addEventListener('pointerup', () => (pointer.down = null))
  canvas.addEventListener('pointercancel', () => (pointer.down = null))
  addEventListener('pointermove', (e) => {
    if (pointer.down) {
      pointer.az = THREE.MathUtils.clamp(pointer.down.az - (e.clientX - pointer.down.x) * 0.004, -0.75, 0.75)
      pointer.el = THREE.MathUtils.clamp(pointer.down.el + (e.clientY - pointer.down.y) * 0.003, -0.1, 0.42)
    } else if (e.pointerType === 'mouse') { pointer.x = e.clientX / innerWidth * 2 - 1; pointer.y = e.clientY / innerHeight * 2 - 1 }
  })

  // ── размер и качество ──
  let W = 1, H = 1, quality = 1
  const isPortrait = () => W / H < 0.9
  function resize() {
    W = innerWidth; H = innerHeight
    const dpr = Math.min(devicePixelRatio || 1, 2, Math.sqrt(4.2e6 / (W * H))) * quality
    renderer.setPixelRatio(dpr)
    renderer.setSize(W, H, false)
    post.resize()
    pixels.value = H * dpr
    stream.pixels = H * dpr
    backdrop.uniforms.uAspect.value = W / H
  }
  addEventListener('resize', resize)
  resize()

  // на компьютере сцена сдвинута вправо от панели, на телефоне — вверх от неё
  function placeCamera() {
    const a = W / H
    const portrait = isPortrait()
    const cover = view === ORDER[0]
    const fit = portrait ? (cover ? view.cam.phoneFit ?? 2 : view.cam.phoneFit ?? 2.2) * (0.462 / a) : a < 1.78 ? (1.78 / a) ** 0.88 : 1
    const d = cam.dist * fit * (1 + drift * 0.07 - Math.sin(Math.PI * nudge) * 0.022)
    // камера всё время медленно «дышит»
    const az = cam.az + pointer.az - pointer.sx * 0.028 + Math.sin(now * 0.16) * 0.045
    const el = cam.el + pointer.el + pointer.sy * 0.016 + Math.sin(now * 0.11) * 0.008
    camera.position.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el)).multiplyScalar(d).add(cam.target)
    // в перелёте камера кренится в сторону движения и чуть раскрывает объектив
    const arc = flight?.far ? Math.sin(Math.PI * Math.min(1, flight.t)) : 0
    const roll = arc * 0.055 * (flight?.dir || 0)
    camera.up.set(Math.sin(roll), Math.cos(roll), 0)
    camera.fov = 24 + arc * 5
    camera.lookAt(cam.target)
    if (shake > 0.002) {
      camera.position.x += (Math.random() - 0.5) * shake
      camera.position.y += (Math.random() - 0.5) * shake
    }
    focus = d
    backdrop.uniforms.uPan.value = az * 3 + cam.target.x * 0.045
    camera.aspect = a
    camera.far = Math.max(260, d * 2.4)
    const side = view.cam.side ?? 0.165
    camera.setViewOffset(W, H, portrait ? 0 : -side * W, portrait ? (view.cam.lift ?? (cover ? 0.17 : 0.2)) * H : 0, W, H)
    backdrop.uniforms.uSpot.value.set(portrait ? 0.5 : 0.5 + side, portrait ? 0.7 : 0.52)
  }

  // ── выноски ──
  const proj = new THREE.Vector3()
  function screen(fn) { proj.copy(fn()).project(camera); return [(proj.x * 0.5 + 0.5) * W, (0.5 - proj.y * 0.5) * H] }
  function tagList() {
    if (flight?.far || !view.tags) return []
    const portrait = isPortrait()
    const k = portrait ? 0.45 : Math.min(1, W / 1600)
    return view.tags().filter((t) => !(portrait && t.wide)).map((t) => {
      const points = t.pts.map(screen)
      const c = points.reduce((s, p) => [s[0] + p[0] / points.length, s[1] + p[1] / points.length], [0, 0])
      const half = portrait ? 62 : 90
      const at = [THREE.MathUtils.clamp(c[0] + (t.dx || 0) * k, half, W - half), c[1] + (t.dy || 0) * k]
      return { id: `${view.id}-${t.id}`, cls: t.cls || '', html: t.html, points: t.bare ? [] : points, at }
    })
  }

  // ── цикл ──
  let last = performance.now(), slow = 0, frames = 0
  const center = V(0, 0, 0)
  function frame(ms) {
    // следующий кадр заказываем сразу: ошибка в одном кадре не остановит показ
    requestAnimationFrame(frame)
    const real = (ms - last) / 1000
    const dt = Math.min(0.05, Math.max(0, real))
    last = ms
    now += dt
    wind.value = now
    shake *= Math.exp(-dt * 7)
    for (let i = timers.length - 1; i >= 0; i--) if (timers[i].at <= now) timers.splice(i, 1)[0].f()

    pointer.sx += (pointer.x - pointer.sx) * Math.min(1, dt * 3)
    pointer.sy += (pointer.y - pointer.sy) * Math.min(1, dt * 3)

    let lightSt = view.st
    let tone = toneOf(view)
    nudge = Math.max(0, nudge - dt * 1.3)
    if (flight) {
      flight.t += dt / flight.dur
      const u = Math.min(1, flight.t)
      // дальний перелёт разгоняется и тормозит особенно плавно
      const k = flight.far ? u * u * u * (u * (u * 6 - 15) + 10) : ease(u)
      const { from, to } = flight
      const arc = flight.far ? Math.sin(Math.PI * k) : 0
      cam.target.lerpVectors(from.target, to.target, k)
      cam.dist = from.dist + (to.dist - from.dist) * k + arc * 13
      cam.az = from.az + (to.az - from.az) * k - arc * 0.3 * (flight.dir || 1)
      cam.el = from.el + (to.el - from.el) * k + arc * 0.17
      const P = palOf(view)
      for (const key of Object.keys(pal)) pal[key].lerpColors(flight.pal[key], P[key], k)
      if (k < 0.5) { lightSt = flight.fromSt; tone = flight.tone || tone }
      if (flight.far) stream.update(flight.t, now)
      if (flight.far && flight.t > 0.9) document.documentElement.classList.remove('flying')
      if (flight.t >= 1) { flight = null; stream.stop(); document.documentElement.classList.remove('flying') }
    }
    drift *= Math.exp(-dt * (flight ? 0 : 0.85))
    reveal.update(dt)
    if (document.documentElement.dataset.tone !== tone) document.documentElement.dataset.tone = tone
    for (const s of stations) {
      s.root.visible = s === view.st || Boolean(flight?.far && s === flight.fromSt)
      if (s.root.visible) s.update(now, dt, s === view.st ? view : null)
    }
    view.tick?.(dt)

    lights.focus(center.copy(lightSt.center).add(lightSt.root.position), lightSt.sun)
    lights.mix((view.pal || view.st.pal).light || DAYLIGHT, Math.min(1, dt * 2.5))
    backdrop.uniforms.uTop.value.copy(pal.top)
    backdrop.uniforms.uBot.value.copy(pal.bot)
    backdrop.uniforms.uGlow.value.copy(pal.glow)
    backdrop.uniforms.uTime.value = now

    placeCamera()
    camera.updateMatrixWorld()
    scene.updateMatrixWorld()
    ui.drawTags(tagList())
    post.render(scene, camera, { focus, rush: flight?.far ? Math.sin(Math.PI * Math.min(1, flight.t)) : 0, center: backdrop.uniforms.uSpot.value })

    // слабый компьютер — сначала понижаем разрешение, потом выключаем эффекты
    if (real < 0.2 && document.visibilityState === 'visible') { frames++; if (real > 0.028) slow++ }
    if (frames >= 150) {
      if (slow > 90) {
        if (quality > 0.7) { quality -= 0.14; resize() }
        else if (post.on) post.on = false
        else if (quality > 0.58) { quality -= 0.14; resize() }
      }
      frames = slow = 0
    }
  }

  // шейдеры собираются заранее для обоих способов вывода
  renderer.setRenderTarget(post.target)
  renderer.compile(scene, camera)
  renderer.setRenderTarget(null)
  ui.setView(view, view.ch)
  // адрес с #id открывает сразу нужный экран
  const asked = location.hash.slice(1)
  if (byId[asked]) go(asked, 0.01)
  else {
    // открытие: парк собирается, камера подлетает
    cam.dist *= 1.5
    cam.az -= 0.7
    cam.el += 0.16
    startFlight(goal(view), 3.2, false, view.st)
    reveal.start(view.st.root.position.x, null, { delay: 0.2, dur: 2.6 })
  }
  requestAnimationFrame((ms) => {
    last = ms
    frame(ms)
    document.querySelector('#loading').classList.add('done')
    document.documentElement.classList.add('ready')
  })

  // для инструментов проверки (tools/check.mjs, tools/shot.mjs)
  window.__app = {
    go, order: ORDER.map((v) => v.id), act: (n, el) => view.act?.(n, el), space: () => view.space?.(),
    get view() { return view.id }, renderer, post, state: () => view.debug?.(), sound,
  }
}
