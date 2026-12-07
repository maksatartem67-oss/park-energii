// Звук: музыка и эффекты синтезируются на лету, файлов нет.
// M — музыка, N — звуки; такие же кнопки в углу. Браузер разрешает звук только после первого нажатия.
const hz = (midi) => 440 * 2 ** ((midi - 69) / 12)
const on = { music: true, fx: true }
// музыка тихая нарочно: поверх неё рассказывают, а эффекты должны быть слышны сквозь неё
const LEVEL = { music: 0.27, fx: 1.35 }
const BEAT = 60 / 72
let rig = null // всё, что относится к одному AudioContext
let mood = 'calm'
let ducked = false

function build(a) {
  const out = a.createDynamicsCompressor()
  out.threshold.value = -14
  out.ratio.value = 4
  out.connect(a.destination)
  const noise = a.createBuffer(1, a.sampleRate * 2, a.sampleRate)
  const data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const room = (seconds) => {
    const b = a.createBuffer(2, Math.floor(a.sampleRate * seconds), a.sampleRate)
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c)
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3
    }
    return b
  }
  // канал: своя громкость и свой «зал»
  const channel = (level, wet, seconds) => {
    const bus = a.createGain()
    bus.gain.value = level
    bus.connect(out)
    const input = a.createGain()
    input.connect(bus)
    const reverb = a.createConvolver()
    reverb.buffer = room(seconds)
    const send = a.createGain()
    send.gain.value = wet
    input.connect(send).connect(reverb).connect(bus)
    return { bus, input }
  }
  const music = channel(on.music ? LEVEL.music : 0, 0.55, 3.2)
  const fx = channel(on.fx ? LEVEL.fx : 0, 0.3, 1.8)
  // эхо для колокольчиков и мягкий фильтр для аккордов
  const echo = a.createDelay(1)
  echo.delayTime.value = BEAT * 0.75
  const dull = a.createBiquadFilter()
  dull.type = 'lowpass'
  dull.frequency.value = 2300
  const feedback = a.createGain()
  feedback.gain.value = 0.36
  echo.connect(dull).connect(feedback).connect(echo)
  dull.connect(music.input)
  const pad = a.createBiquadFilter()
  pad.type = 'lowpass'
  pad.frequency.value = 1150
  pad.Q.value = 0.4
  pad.connect(music.input)
  return { a, noise, music, fx, echo, pad, next: 0, step: 0 }
}

// тон: время, частота, длина; to — куда «съезжает», hold — сколько держать громкость
function tone(out, t, f, dur, { type = 'sine', vol = 0.1, to = f, attack = 0.008, hold = 0 } = {}) {
  const o = rig.a.createOscillator(), g = rig.a.createGain()
  o.type = type
  o.frequency.setValueAtTime(f, t)
  if (to !== f) o.frequency.exponentialRampToValueAtTime(Math.max(20, to), t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + attack)
  if (hold) g.gain.setValueAtTime(vol, t + attack + hold)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g).connect(out)
  o.start(t)
  o.stop(t + dur + 0.05)
}

// шум через фильтр: ветер, щелчки, пар; peak — фильтр сначала поднимается, потом опускается
function hiss(out, t, dur, { type = 'bandpass', f = 1000, to = f, peak = 0, q = 1, vol = 0.1, attack = 0.006 } = {}) {
  const s = rig.a.createBufferSource(), filter = rig.a.createBiquadFilter(), g = rig.a.createGain()
  s.buffer = rig.noise
  s.loop = true
  filter.type = type
  filter.Q.value = q
  filter.frequency.setValueAtTime(f, t)
  if (peak) filter.frequency.exponentialRampToValueAtTime(peak, t + dur * 0.5)
  if (peak || to !== f) filter.frequency.exponentialRampToValueAtTime(to, t + dur)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(vol, t + attack)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  s.connect(filter).connect(g).connect(out)
  s.start(t, Math.random() * 1.5)
  s.stop(t + dur + 0.05)
}

// ── эффекты ──
const effect = (make) => (...args) => {
  if (on.fx && rig) make((rig.at ?? rig.a.currentTime) + 0.012, rig.fx.input, ...args)
}
const PENTA = [72, 74, 76, 79, 81, 84, 86, 88]
let sparked = -1

// у каждого экрана свой голос действия
const SCENE = {
  wagon(t, o) {
    hiss(o, t, 1.15, { type: 'lowpass', f: 190, vol: 0.2, attack: 0.5 })
    for (const d of [0.16, 0.46, 0.72, 0.94]) hiss(o, t + d, 0.05, { f: 900, q: 6, vol: 0.16 })
    tone(o, t + 1.18, 220, 0.16, { type: 'square', vol: 0.05, to: 150 })
    hiss(o, t + 1.18, 0.14, { f: 2600, q: 8, vol: 0.26 })
  },
  break(t, o) {
    tone(o, t, 1300, 0.13, { to: 480, vol: 0.09 })
    tone(o, t + 0.13, 520, 0.11, { to: 1500, vol: 0.07 })
    tone(o, t + 0.7, 1500, 0.32, { type: 'sawtooth', to: 140, vol: 0.09 })
    hiss(o, t + 0.7, 0.4, { type: 'highpass', f: 2500, vol: 0.12 })
  },
  charge(t, o) {
    tone(o, t, 220, 1.5, { type: 'triangle', to: 880, vol: 0.09, attack: 0.6 })
    for (const [i, m] of [76, 83, 88].entries()) tone(o, t + 1.45 + i * 0.07, hz(m), 0.7, { vol: 0.07 })
  },
  plug(t, o) {
    tone(o, t, 440, 0.12, { type: 'square', to: 660, vol: 0.035 })
    tone(o, t + 0.1, 988, 0.28, { type: 'triangle', vol: 0.07 })
  },
  heart(t, o) {
    for (const [d, vol] of [[0, 0.2], [0.24, 0.13], [0.85, 0.2], [1.09, 0.13]]) tone(o, t + d, 92, 0.2, { to: 44, vol })
  },
  roll(t, o) {
    hiss(o, t, 1, { type: 'lowpass', f: 320, to: 190, vol: 0.2, attack: 0.25 })
    for (let i = 0; i < 6; i++) tone(o, t + i * 0.14, 190 + i * 22, 0.06, { type: 'triangle', vol: 0.08 })
  },
  bubble(t, o) {
    for (let i = 0; i < 8; i++) {
      const f = 300 + Math.random() * 600
      tone(o, t + i * 0.1 + Math.random() * 0.05, f, 0.09, { to: f * 2.2, vol: 0.06 })
    }
  },
  fill(t, o) {
    tone(o, t, 200, 1.2, { to: 720, vol: 0.09, attack: 0.3 })
    hiss(o, t, 1.2, { f: 500, to: 1800, q: 3, vol: 0.07, attack: 0.4 })
  },
  gate(t, o) {
    tone(o, t, 330, 0.22, { type: 'triangle', vol: 0.1 })
    tone(o, t + 0.13, 494, 0.35, { type: 'triangle', vol: 0.09 })
    hiss(o, t, 0.45, { f: 700, to: 2200, q: 2, vol: 0.06 })
  },
  gear(t, o) {
    for (let i = 0; i < 6; i++) tone(o, t + i * 0.12, 1500, 0.03, { type: 'square', to: 900, vol: 0.035 })
    tone(o, t + 0.82, hz(84), 0.7, { vol: 0.07 })
  },
  zap(t, o) {
    tone(o, t + 0.05, 260, 0.3, { type: 'sawtooth', to: 1600, vol: 0.055 })
    hiss(o, t + 0.05, 0.25, { type: 'highpass', f: 3500, vol: 0.09 })
  },
  snip(t, o) {
    for (const d of [0, 0.13, 0.5]) hiss(o, t + d, 0.06, { type: 'highpass', f: 4200, vol: 0.22 })
  },
  fire(t, o) {
    hiss(o, t, 1.6, { type: 'lowpass', f: 900, to: 400, vol: 0.2, attack: 0.3 })
    for (let i = 0; i < 14; i++) hiss(o, t + Math.random() * 1.4, 0.025, { type: 'highpass', f: 1800 + Math.random() * 3000, vol: 0.14 })
  },
  spin(t, o) {
    tone(o, t, 70, 1.5, { type: 'sawtooth', to: 230, vol: 0.045, attack: 0.5 })
    hiss(o, t, 1.5, { f: 400, to: 1700, q: 4, vol: 0.09, attack: 0.6 })
  },
  leak(t, o) {
    hiss(o, t, 1.5, { type: 'highpass', f: 3200, to: 1500, vol: 0.18, attack: 0.04 })
    tone(o, t, 400, 1.2, { to: 90, vol: 0.07 })
  },
  patch(t, o) {
    for (const d of [0, 0.18, 0.36]) tone(o, t + d, 160, 0.1, { to: 70, vol: 0.22 })
    tone(o, t + 0.55, hz(81), 0.6, { vol: 0.08 })
  },
}
const BY_SLIDE = {
  atf: 'wagon', trata: (n) => (n === 2 ? 'heart' : 'plug'), svyazi: (n) => (n === 3 ? 'charge' : n ? 'break' : ''),
  glikoliz: 'roll', brozhenie: 'bubble', vygoda: 'fill', vhod: 'gate', itog: 'fill', obmen: 'plug', sreda: 'bubble',
  pischa: 'snip', etapy: 'roll', elektrony: (n) => (n === 1 ? 'fire' : 'zap'), stroenie: 'gate', chislo: 'plug',
  simbioz: 'bubble', mesta: 'bubble', propusk: 'gate', cep: 'zap', krebs: 'gear', doroga: 'roll',
  sintaza: 'spin', prokol: (n) => ['', 'leak', 'patch', 'bubble', 'fill'][n] ?? '',
}

export const sfx = {
  // действие на экране: общая нота и голос самого экрана
  step: effect((t, o, id, n = 0) => {
    const m = PENTA[n % PENTA.length]
    tone(o, t, hz(m), 0.5, { vol: 0.08 })
    tone(o, t, hz(m + 12), 0.25, { vol: 0.022 })
    const kind = BY_SLIDE[id]
    const name = typeof kind === 'function' ? kind(n) : kind
    if (name && n) SCENE[name](t, o)
  }),
  // перелёт: ветер и гул, а когда новый остров собирается — россыпь нот
  flight: effect((t, o, dur = 2.5) => {
    hiss(o, t, dur * 0.95, { f: 220, peak: 2500, to: 300, q: 1.4, vol: 0.3, attack: dur * 0.36 })
    tone(o, t, 140, dur * 0.8, { to: 52, vol: 0.13, attack: 0.25 })
    for (const [i, m] of [69, 72, 76, 79, 81, 84, 88, 91].entries()) tone(o, t + dur * 0.4 + i * 0.1, hz(m), 0.9, { vol: 0.03 })
  }),
  chapter: effect((t, o) => {
    tone(o, t + 0.1, 98, 1.7, { to: 61, vol: 0.26, attack: 0.02 })
    for (const m of [60, 67, 71, 76]) tone(o, t + 0.15, hz(m), 2.3, { type: 'triangle', vol: 0.035, attack: 0.3 })
  }),
  turn: effect((t, o) => {
    hiss(o, t, 0.5, { f: 500, to: 2200, q: 1.6, vol: 0.09, attack: 0.18 })
    tone(o, t + 0.18, hz(79), 0.3, { vol: 0.045 })
  }),
  open: effect((t, o) => {
    hiss(o, t, 2.7, { f: 240, to: 5200, q: 0.8, vol: 0.17, attack: 1.8 })
    tone(o, t, 55, 2.5, { to: 110, vol: 0.16, attack: 1.2 })
    for (const [i, m] of [60, 67, 72, 76, 79].entries()) {
      tone(o, t + 0.15 + i * 0.22, hz(m), 1.8, { type: 'triangle', vol: 0.09 })
      tone(o, t + 0.15 + i * 0.22, hz(m + 12), 1.2, { vol: 0.035 })
    }
  }),
  spark: effect((t, o) => {
    if (t - sparked < 0.4) return
    sparked = t
    for (let i = 0; i < 4; i++) tone(o, t + i * 0.045, 1900 + Math.random() * 1700, 0.18, { vol: 0.022 })
  }),
  pop: effect((t, o, opening = true) => tone(o, t, opening ? 420 : 640, 0.14, { to: opening ? 760 : 380, vol: 0.07 })),

  // игра
  start: effect((t, o) => [392, 523, 659].forEach((f, i) => tone(o, t + i * 0.08, f, 0.14, { type: 'triangle', vol: 0.12 }))),
  cut: effect((t, o) => { tone(o, t, 1400, 0.22, { type: 'sawtooth', vol: 0.09, to: 180 }); tone(o, t + 0.04, 90, 0.25, { type: 'square', vol: 0.08, to: 50 }) }),
  good: effect((t, o) => { tone(o, t, 660, 0.1, { type: 'triangle', vol: 0.13 }); tone(o, t + 0.07, 990, 0.16, { type: 'triangle', vol: 0.11 }) }),
  perfect: effect((t, o) => [784, 988, 1319].forEach((f, i) => tone(o, t + i * 0.055, f, 0.14, { type: 'triangle', vol: 0.12 }))),
  coin: effect((t, o, step = 0) => tone(o, t, 880 * 2 ** ((step % 12) / 24), 0.09, { type: 'square', vol: 0.045 })),
  bad: effect((t, o) => tone(o, t, 220, 0.28, { type: 'sawtooth', vol: 0.1, to: 80 })),
  tick: effect((t, o) => tone(o, t, 520, 0.05, { type: 'square', vol: 0.05 })),
  zap: effect((t, o, level = 0) => tone(o, t, 300 + level * 500, 0.09, { type: 'sawtooth', vol: 0.055, to: 520 + level * 700 })),
  alarm: effect((t, o) => [0, 0.18, 0.36].forEach((d) => tone(o, t + d, 740, 0.13, { type: 'square', vol: 0.08, to: 520 }))),
  win: effect((t, o) => [523, 659, 784, 1047, 784, 1047, 1319].forEach((f, i) => tone(o, t + i * 0.11, f, 0.22, { type: 'triangle', vol: 0.13 }))),
}

// ── музыка: медленные аккорды, бас и редкие колокольчики ──
// [бас, четыре ноты аккорда]; по два такта на аккорд, круг около 53 секунд
const CHORDS = [
  [41, 57, 60, 64, 67], [45, 55, 59, 60, 64], [38, 53, 57, 60, 64], [36, 52, 55, 59, 62],
  [41, 57, 60, 64, 67], [40, 55, 59, 62, 67], [38, 53, 57, 60, 64], [43, 55, 60, 62, 69],
]
const BELLS = [0, 2, 1, 3, 2, 3, 1, 2]

function eighth(t, i) {
  const inBar = i % 8
  const [root, ...notes] = CHORDS[Math.floor(i / 16) % CHORDS.length]
  if (i % 16 === 0) {
    const len = BEAT * 8
    for (const m of notes) {
      tone(rig.pad, t, hz(m), len + 2.2, { type: 'triangle', vol: 0.05, attack: 1.7, hold: len - 2 })
      tone(rig.pad, t, hz(m) * 1.004, len + 2.2, { vol: 0.032, attack: 2.2, hold: len - 2.4 })
    }
    tone(rig.music.input, t, hz(root), len + 0.6, { vol: 0.11, attack: 0.5, hold: len - 1.6 })
  }
  const busy = mood === 'game'
  // раз в четыре круга колокольчики замолкают, чтобы не надоедали
  const rest = !busy && Math.floor(i / 128) % 4 === 3
  if (!rest && (busy || inBar === 0 || inBar === 3 || inBar === 6 || Math.random() < 0.25)) {
    const m = notes[BELLS[(inBar + (Math.floor(i / 8) % 2) * 3) % 8]] + 12
    tone(rig.music.input, t, hz(m), 1.2, { vol: 0.045 })
    tone(rig.echo, t, hz(m), 0.6, { vol: 0.03 })
  }
  // в игре — мягкий ритм
  if (busy) {
    if (inBar % 4 === 0) tone(rig.music.input, t, 120, 0.22, { to: 42, vol: 0.28, attack: 0.004 })
    if (inBar % 2 === 1) hiss(rig.music.input, t, 0.05, { type: 'highpass', f: 7000, vol: 0.05, attack: 0.003 })
  }
}

function schedule(until) {
  if (rig.next < rig.a.currentTime) rig.next = rig.a.currentTime + 0.08
  while (rig.next < until) {
    eighth(rig.next, rig.step)
    rig.next += BEAT / 2
    rig.step++
  }
}

function level(what, speed = 0.25) {
  if (!rig) return
  const target = on[what] ? LEVEL[what] * (what === 'music' && ducked ? 0.22 : 1) : 0
  rig[what].bus.gain.setTargetAtTime(target, rig.a.currentTime, speed)
}

function paint() {
  for (const b of document.querySelectorAll('[data-sound]')) b.setAttribute('aria-pressed', on[b.dataset.sound])
}

function unlock() {
  if (!rig) {
    const Ctor = window.AudioContext || window.webkitAudioContext
    if (!Ctor) return
    rig = build(new Ctor())
    // музыка входит плавно
    rig.music.bus.gain.value = 0.0001
    level('music', 1.1)
  }
  if (rig.a.state === 'suspended' && !document.hidden) rig.a.resume()
}

addEventListener('pointerdown', unlock, true)
addEventListener('keydown', unlock, true)
document.addEventListener('visibilitychange', () => rig && (document.hidden ? rig.a.suspend() : rig.a.resume()))
setInterval(() => { if (rig && on.music && rig.a.state === 'running') schedule(rig.a.currentTime + 0.7) }, 150)

export const sound = {
  get music() { return on.music },
  get fx() { return on.fx },
  get state() { return rig?.a.state ?? 'none' },
  toggle(what) {
    on[what] = !on[what]
    unlock()
    // вернувшаяся музыка начинается сразу с аккорда
    if (what === 'music' && on.music && rig) rig.step = Math.ceil(rig.step / 16) * 16
    level(what)
    paint()
    if (what === 'fx') sfx.tick()
    return on[what]
  },
  mood(value) { mood = value },
  duck(value) { ducked = value; level('music') },
  // для проверки: проигрывает музыку и эффекты «в стол» и меряет громкость
  async preview(seconds, events = [], { music = true } = {}) {
    const live = rig
    const a = new OfflineAudioContext(2, Math.round(44100 * seconds), 44100)
    rig = build(a)
    if (music) schedule(seconds)
    for (const [at, name, ...args] of events) {
      rig.at = at
      sparked = -1
      sfx[name](...args)
    }
    rig = live
    const buffer = await a.startRendering()
    const d = buffer.getChannelData(0)
    let peak = 0, sum = 0
    for (let i = 0; i < d.length; i++) {
      peak = Math.max(peak, Math.abs(d[i]))
      sum += d[i] * d[i]
    }
    const db = (v) => Math.round(200 * Math.log10(v || 1e-6)) / 10
    return { peak: db(peak), rms: db(Math.sqrt(sum / d.length)) }
  },
}
