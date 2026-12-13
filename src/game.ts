import * as T from 'three/webgpu'
import {
  DEFAULT_TIERS,
  Engine,
  FrameCapture,
  Input,
  RenderPipeline,
  SaveStore,
  clamp,
  wrapAngle,
  type MeasuredFrame,
} from 'web-fps-engine'
import { art } from './space'
import { Chapter, names, floors } from './story'
import { Sound } from './sound'

declare const __QA__: boolean
const el = (id: string) => document.getElementById(id)!
const field = (id: string) => el(id) as HTMLInputElement
const show = (id: string, on = true) => {
  el(id).hidden = !on
}
const put = (id: string, text: string) => {
  if (el(id).textContent !== text) el(id).textContent = text
}
const on = (id: string, fn: () => void) => {
  el(id).onclick = fn
}
const wait = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))
const view = el('view') as HTMLCanvasElement
const cfg = new SaveStore<Record<string, string>>('jinhai-config', 1)
const progress = new SaveStore<number>(
  'jinhai-chapter',
  1,
  {},
  { validate: (n): n is number => typeof n === 'number' && Number.isInteger(n) && n >= 1 && n <= 9 },
)
const options = {
  vol: '68',
  sens: '95',
  quality: matchMedia('(pointer: coarse)').matches ? '1' : '2',
  scale: '1',
  backend: '',
  ...cfg.load(),
}
const audio = new Sound((text) => {
  show('caption', !!text)
  put('voice', text)
})
const input = new Input({
  target: view,
  actions: {
    forward: { keys: ['KeyW'] },
    back: { keys: ['KeyS'] },
    left: { keys: ['KeyA'] },
    right: { keys: ['KeyD'] },
    sprint: { keys: ['ShiftLeft', 'ShiftRight'], pad: [10] },
    zoom: { mouse: [2], pad: [6] },
    use: { keys: ['KeyE', 'Space'], mouse: [0], touch: 'tap', pad: [0] },
    guide: { keys: ['KeyF'], pad: [3] },
  },
})
input.enabled = false
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(65, 1, 0.04, 145)
scene.add(camera)
let engine: Engine, pipeline: RenderPipeline, level: Chapter
let mode: 'home' | 'load' | 'play' | 'pause' | 'read' | 'benchmark' | 'done' | 'report' | 'error' = 'home'
let panel = '',
  from = '',
  lastLock = false,
  muted = false,
  showStats = false,
  notice = 0,
  goalAt = 0,
  showGuide = 0,
  display = 0,
  menuIndex = 0,
  epoch = 0
const perf = () => mode === 'benchmark'
let run = false,
  sequence: number[] = [],
  total = 0,
  samples = 0,
  pre = 0,
  index = 0,
  construction = 0,
  first = 0,
  buildFinished = 0,
  prepare = 0
let capture: FrameCapture
let results: any[] = [],
  metadata: any
const warmup = 36
const nice = (n: number) => n.toFixed(1)
const geometry = () => pipeline.renderWidth + ' × ' + pipeline.renderHeight
const look = { dx: 0, dy: 0 },
  move = { x: 0, y: 0 }
const intent = { forward: 0, right: 0, lookDx: 0, lookDy: 0, sprint: false, crouch: false, zoom: false }
const auto = __QA__ || navigator.webdriver
function menu(id = '') {
  panel = id
  show('overlay', !!id)
  document.querySelectorAll<HTMLElement>('#overlay section').forEach((k) => (k.hidden = k.id !== id))
}
function dark(value: number, text = '', speed = 0.51) {
  const v = el('dark')
  v.style.transitionDuration = speed + 's'
  v.style.opacity = String(value)
  put('focus', text)
}
function mute() {
  audio.volume(muted ? 0 : +options.vol / 100)
  el('waves').setAttribute('d', muted ? 'M16 9l6 6m0-6l-6 6' : 'M16 8q4 4 0 8m3-11q7 7 0 14')
  el('mute').title = muted ? '恢复声音' : '静音'
}
function fault(reason: unknown) {
  if (mode === 'error') return
  console.error(reason)
  mode = 'error'
  epoch++
  engine?.stop()
  input.enabled = false
  input.unlock()
  audio.pause(true)
  dark(0, '', 0)
  put('problem', String(reason).slice(0, 280))
  menu('error')
}
window.addEventListener('error', (e) => {
  if (e.error) fault(e.error)
})
window.addEventListener('unhandledrejection', (e) => fault(e.reason))
function message(text: string, t = 3.6) {
  notice = t
  put('hint', text)
}
function controls() {
  const touch = input.touchMode || matchMedia('(pointer:coarse)').matches
  return touch
    ? '左侧滑动行走　右侧滑动转向　轻触互动'
    : 'W A S D 移动　 ·　' +
        (input.locked ? '鼠标转向' : '按住鼠标拖动或方向键转向') +
        '　 ·　E 互动　 ·　F 提示　 ·　Esc 暂停'
}
function direct() {
  if (level.freeze || !level.target) return
  showGuide = 5
  goalAt = level.age
}
function guidance() {
  const d = level.mark,
    p = level.p,
    dx = d.x - p.x,
    dz = d.z - p.z
  const a = wrapAngle(Math.atan2(dx, -dz) + p.yaw),
    distance = Math.hypot(dx, dz)
  const arrow = ['↑', '↗', '→', '↘', '↓', '↙', '←', '↖'][(Math.round(a / (Math.PI / 4)) + 8) % 8]
  return level.target + '　' + arrow + '　' + nice(distance) + ' m' + (distance < 2 ? '　对准后按 E' : '')
}
function guide(text: string) {
  goalAt = level?.age || 0
  showGuide = 0
  put('goal', text)
}
function marker(msg: string) {
  show('act', !!msg)
  put('act', msg)
}
function stopInput() {
  input.enabled = false
  input.unlock()
}
function engage() {
  input.enabled = true
  input.releaseAll()
  input.endFrame()
  view.focus({ preventScroll: true })
  if (!auto && !matchMedia('(pointer: coarse)').matches) void input.lock()
}
function pause() {
  if (mode !== 'play') return
  mode = 'pause'
  stopInput()
  audio.pause(true)
  menu('paused')
}
function resume() {
  if (!['pause', 'read'].includes(mode)) return
  menu()
  mode = 'play'
  audio.pause(false)
  engage()
}
function doc(title: string, text: string, code?: string) {
  mode = 'read'
  stopInput()
  menu('paper')
  put('heading', title)
  put('log', text)
  document.getElementById('decision')?.remove()
  if (!code) return
  const row = document.createElement('div')
  row.id = 'decision'
  row.className = 'buttons'
  row.style.marginBottom = '22px'
  const list = code === 'B3' ? ['B34', 'B3', 'B347'] : ['', '清除', '登记']
  let digits = ''
  const check = (v: string) => {
    if (code === v) {
      resume()
      level.answer(v)
      return
    }
    audio.effect('lock')
    if (code === 'B3') {
      resume()
      director.blink()
      level.fps.restore([0, 0, 10, 0, 0])
      message('门后还是车库。第一次看到的楼层是 B3。', 4)
    } else {
      digits = ''
      put('log', '编号不符。腕带上的数字是 3、4、7。')
      refresh()
    }
  }
  let entry: HTMLSpanElement
  function refresh() {
    entry.textContent = digits.padEnd(3, '＿').split('').join('　')
  }
  function digit(k: string) {
    if (digits.length < 3) {
      digits += k
      audio.effect('click')
      refresh()
    }
  }
  if (code === '347') {
    entry = document.createElement('span')
    entry.style.cssText = 'display:block;color:#ffda94;font:24px Consolas;margin:28px 0'
    el('log').after(entry)
    refresh()
    const keys = document.createElement('div')
    keys.className = 'line'
    for (const k of '1234567890') {
      const b = document.createElement('button')
      b.textContent = k
      b.style.cssText = 'font-size:20px;flex:1'
      b.onclick = () => digit(k)
      keys.append(b)
    }
    row.style.display = 'block'
    const cmds = document.createElement('div')
    cmds.className = 'buttons'
    const clr = document.createElement('button')
    clr.textContent = '清除'
    clr.onclick = () => {
      digits = ''
      refresh()
    }
    const submit = document.createElement('button')
    submit.textContent = '登记'
    submit.className = 'primary'
    submit.onclick = () => check(digits)
    cmds.append(clr, submit)
    row.append(entry, keys, cmds)
    row.onkeydown = (e) => {
      if (e.key === 'Enter') {
        e.preventDefault()
        check(digits)
      } else if (e.key === 'Backspace') {
        digits = digits.slice(0, -1)
        refresh()
      } else if (/^\d$/.test(e.key)) digit(e.key)
    }
    row.tabIndex = -1
  } else
    for (const label of list) {
      const b = document.createElement('button')
      b.textContent = label
      b.onclick = () => check(label)
      row.append(b)
    }
  el('closeDoc').before(row)
  if (code === '347') row.focus()
}
function finish() {
  if (mode !== 'play') return
  mode = 'done'
  stopInput()
  audio.setChapter(0)
  dark(1, '', 1.15)
  setTimeout(() => {
    if (mode === 'done') {
      show('roll')
      show('hud', false)
      show('meter', false)
      engine.stop()
    }
  }, 1400)
}
const director = {
  sound: audio,
  goal: guide,
  hint: message,
  page: doc,
  next: (n: number) => void load(n),
  finish,
  marker,
  blink() {
    dark(1, '', 0.08)
    setTimeout(() => {
      if (mode === 'play') dark(0, '', 0.32)
    }, 160)
  },
}
function goHome() {
  epoch++
  run = false
  mode = 'home'
  stopInput()
  audio.clear()
  audio.setChapter(0)
  audio.pause(true)
  if (engine) engine.stop()
  menu()
  show('home')
  show('roll', false)
  show('meter', false)
  show('hud', false)
  dark(0, '', 0)
  const n = progress.load()
  show('continue', !!n)
  if (n) put('saved', (n === 9 ? '终章' : '0' + n) + '　' + names[n])
  activate(0)
}
function setup() {
  const quality = ['流畅', '均衡', '精细'][+options.quality]
  put(
    'plan',
    quality +
      '　 ·　' +
      (options.backend ? 'WebGL 2' : 'WebGPU 优先') +
      '　 ·　每场预热 ' +
      warmup +
      ' 帧\n关闭动态分辨率。固定分辨率会覆盖游戏渲染比例。',
  )
  menu('setup')
}
function resize() {
  pipeline?.resize(innerWidth, innerHeight)
}
async function init() {
  if (engine) return
  await art.decode()
  engine = await Engine.create({
    canvas: view,
    forceWebGL: options.backend === 'gl',
    tier: 'high',
    maxDt: 0.09,
    pauseOnHidden: false,
    tiers: { high: { ...DEFAULT_TIERS.high, aa: +options.quality ? 'fxaa' : 'none', dpr: 1, maxPixels: 8294400 } },
  })
  engine.onContext({ lost: () => fault('图形设备已断开，请重新载入。') })
  pipeline = new RenderPipeline(engine, {
    scene,
    camera,
    exposure: 0.86,
    grain: 0.0018,
    contrast: 0.115,
    vignette: 0.32,
    bloom: +options.quality ? { threshold: 0.84, strength: 0.19, radius: 0.33 } : false,
    ao: +options.quality === 2 ? { samples: 7, radius: 0.42, resolutionScale: 0.5 } : false,
    dynamicResolution: false,
  })
  pipeline.setUserScale(+options.scale)
  engine.add({
    resize() {
      if (perf()) return
      resize()
    },
    update,
    render(dt) {
      if (mode === 'play' || perf()) {
        level.feed(engine.renderer)
        pipeline.render(dt, level.age)
      }
    },
    measured,
  })
  if (__QA__)
    (window as any).test = {
      get level() {
        return level
      },
      get engine() {
        return engine
      },
      get mode() {
        return mode
      },
      get panel() {
        return panel
      },
      get results() {
        return results
      },
      load,
    }
}
async function load(n: number) {
  const ticket = ++epoch
  mode = 'load'
  input.enabled = false
  audio.clear()
  menu()
  marker('')
  message('')
  show('caption', false)
  put('tutorial', '')
  show('meter', false)
  show('roll', false)
  show('hud', false)
  dark(1, '', run ? 0.08 : 0.35)
  if (engine) engine.stop()
  await wait(run ? 95 : 390)
  if (ticket !== epoch) return
  show('home', false)
  dark(1, run ? '准备测试　/　' + names[n] : (n === 9 ? '终 章' : '0' + n) + '　 ·　' + names[n], 0)
  await wait(35)
  await init()
  if (ticket !== epoch) return
  if (level) level.s.dispose()
  if (!run) {
    pipeline.setFixedViewport(null)
    view.style.objectFit = 'fill'
    resize()
  } else if (sequence.indexOf(n) === 0) {
    const h = +field('extent').value
    pipeline.setFixedViewport(null)
    resize()
    pipeline.setFixedViewport(
      h
        ? { width: Math.round((h * 16) / 9), height: h }
        : { width: pipeline.renderWidth, height: pipeline.renderHeight },
    )
    view.style.objectFit = 'contain'
  }
  camera.fov = 65
  camera.updateProjectionMatrix()
  const t = performance.now()
  level = new Chapter(n, scene, camera, director, +options.quality, !run || field('batch').value === 'cells', run)
  if (run && n === 6 && field('detail').value === 'all')
    level.s.root.traverse((o) => {
      if (o instanceof T.LOD) {
        o.autoUpdate = false
        o.levels.forEach(({ object }, i) => (object.visible = i === 0))
      }
    })
  construction = performance.now() - t
  show('upper', !run)
  show('dot', !run)
  show('route', run)
  show('bar', run)
  show('touch', !run)
  notice = 0
  showGuide = 0
  goalAt = 0
  put('floor', level.title)
  el('upper').style.opacity = '1'
  el('bar').style.width = '0%'
  put('goal', level.target)
  if (run) {
    pre = 0
    samples = 0
    capture = new FrameCapture(total)
    index = sequence.indexOf(n)
    put('route', names[n] + '　/　预热')
    mode = 'benchmark'
  } else {
    audio.setChapter(n)
    audio.pause(false)
    progress.save(n)
    input.releaseAll()
    input.enabled = true
    mode = 'play'
  }
  show('hud')
  engine.stats.reset()
  display = 0
  buildFinished = performance.now()
  engine.start()
  dark(0, '', run ? 0.18 : 0.94)
}
function startGame(n: number) {
  run = false
  audio.unlock()
  audio.pause(false)
  engage()
  void load(n)
}
function benchmark() {
  run = true
  stopInput()
  const n = +field('site').value
  total = +field('frames').value
  sequence = n ? [n] : [1, 2, 3, 4, 5, 6, 7, 8, 9]
  results = []
  metadata = null
  if (pipeline) resize()
  void load(sequence[0])
}
function update(dt: number) {
  if (perf()) {
    const k = pre < warmup ? 0 : clamp((pre - warmup) / (total - 1))
    level.track(6 / total, k)
    if (pre === warmup) prepare = performance.now() - buildFinished
    if (pre % 6 === 0) {
      const s = el('route')
      s.innerHTML =
        String(index + 1).padStart(2, '0') +
        ' / ' +
        sequence.length +
        '　　 ' +
        names[level.n] +
        '<em>' +
        (pre < warmup ? 'WARMUP　' + pre + ' / ' + warmup : 'FRAME　' + samples + ' / ' + total) +
        '　　 ESC 退出</em>'
      el('bar').style.width = ((index + samples / total) / sequence.length) * 100 + '%'
    }
    return
  }
  if (mode !== 'play') return
  input.update(dt)
  input.move(move)
  input.look(look)
  const sensitivity = +options.sens * 0.000023
  Object.assign(intent, {
    forward: move.y,
    right: move.x,
    lookDx: look.dx * sensitivity,
    lookDy: look.dy * sensitivity,
    sprint: input.down('sprint'),
    zoom: input.down('zoom'),
  })
  if (input.pressed('guide')) direct()
  level.tick(dt, intent, input.pressed('use'))
  input.endFrame()
  if (notice > 0 && (notice -= dt) <= 0) put('hint', '')
  if (showGuide > 0) {
    showGuide -= dt
    put('goal', showGuide > 0 ? guidance() : level.target)
  }
  if (level.n === 1) put('tutorial', level.age < 14 && !level.freeze ? controls() : '')
  el('upper').style.opacity = String(level.freeze ? 0 : level.age - goalAt > 8 ? 0.68 : 1)
}
function measured(f: Readonly<MeasuredFrame>) {
  if (mode !== 'play' && !perf()) return
  const measuring = perf()
  if (measuring) {
    if (pre === 0) first = f.submit
    if (pre++ >= warmup) {
      const done = capture.record(f)
      samples = capture.count
      if (done) {
        const m = engine.renderer.info.memory as unknown as Record<string, number>
        const report = {
          id: level.n,
          area: names[level.n],
          buildMs: construction,
          firstSubmitMs: first,
          warmupMs: prepare,
          ...level.s.stats,
          ...capture.report(true),
          resources: { geometries: m.geometries, textures: m.textures, trackedBytes: m.total ?? null },
        }
        if (!metadata)
          metadata = {
            title: 'After Closing',
            base: 'web-fps-engine@2db00ce',
            date: new Date().toISOString(),
            backend: engine.backend,
            renderer: engine.caps.rendererName || 'unknown',
            software: engine.caps.software,
            browser: navigator.userAgent,
            resolution: [pipeline.renderWidth, pipeline.renderHeight],
            quality: +options.quality,
            scale: +field('extent').value ? null : +options.scale,
            dynamicResolution: false,
            grouping: field('batch').value,
            shelfDetail: field('detail').value,
            routeVersion: 1,
            warmupFrames: warmup,
            samples: total,
            traceFields: ['intervalMs', 'cpuSubmitMs', 'drawCalls', 'triangles'],
          }
        results.push(report)
        if (index + 1 < sequence.length) void load(sequence[index + 1])
        else reportUI()
        return
      }
    }
  }
  const telemetry = measuring || showStats
  show('meter', telemetry)
  if (!telemetry) return
  if (display <= 0) {
    const r = engine.stats.snapshot(100)
    put(
      'meter',
      engine.backend.toUpperCase() +
        '   ' +
        geometry() +
        '\n' +
        nice(r.fps) +
        ' FPS   P95 ' +
        nice(r.p95) +
        ' ms\nCPU ' +
        nice(r.cpuAvg) +
        ' ms   ' +
        f.draws +
        ' draws\n' +
        Math.round(f.triangles).toLocaleString('en-US') +
        ' triangles',
    )
    display = 240
  }
  display -= f.interval
}
function reportUI() {
  mode = 'report'
  run = false
  engine.stop()
  show('hud', false)
  show('meter', false)
  menu('results')
  put(
    'meta',
    [
      metadata.backend.toUpperCase(),
      metadata.renderer,
      metadata.resolution.join(' × '),
      total + ' 帧 / 场',
      metadata.grouping === 'cells' ? '分区合批' : '全局合批',
    ].join('　·　'),
  )
  el('rows').innerHTML = results
    .map(
      (r) =>
        '<tr>' +
        [
          r.area,
          nice(r.fps),
          nice(r.intervalMs.p95),
          nice(r.intervalMs.p99),
          Math.round(r.draws.mean),
          Math.round(r.triangles.mean).toLocaleString('en-US'),
          nice(r.buildMs),
        ]
          .map((s) => '<td>' + s + '</td>')
          .join('') +
        '</tr>',
    )
    .join('')
}
function download() {
  const a = document.createElement('a')
  const url = URL.createObjectURL(
    new Blob([JSON.stringify({ metadata, results }, null, 2)], { type: 'application/json' }),
  )
  a.href = url
  a.download = 'Jinhai-' + metadata.backend + '-' + Date.now() + '.json'
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 3000)
}
function prefs(source: string) {
  from = source
  menu('options')
  for (const [k, v] of Object.entries(options)) {
    field(k).value = v
    field(k).disabled = !!engine && !['vol', 'sens'].includes(k)
  }
  put(
    'settingsNote',
    engine
      ? '画质与后端已锁定。重新载入页面可更改，已保存本章进度。'
      : '画质影响地面反射、环境光遮蔽和灯光泛光。\nWASD 移动，鼠标或方向键转向，E 互动，F 提示，P 查看性能。',
  )
}
function closeSettings() {
  mute()
  if (from === 'setup') setup()
  else menu(from)
}
function menuItems() {
  return [...document.querySelectorAll<HTMLButtonElement>('nav button:not([hidden])')]
}
function activate(i: number) {
  const items = menuItems()
  menuIndex = (i + items.length) % items.length
  items.forEach((btn, j) => btn.classList.toggle('active', j === menuIndex))
}
document.querySelectorAll<HTMLButtonElement>('nav button').forEach((b) => {
  b.onmouseenter = b.onfocus = () => activate(menuItems().indexOf(b))
})
names.slice(1).forEach((s, i) => field('site').append(new Option(floors[i + 1] + '　' + s, String(i + 1))))
on('start', () => startGame(1))
on('continue', () => startGame(progress.load() || 1))
on('settings', () => prefs(''))
on('adjust', () => prefs('paused'))
on('benchmarkSettings', () => prefs('setup'))
field('vol').oninput = () => audio.volume(+field('vol').value / 100)
on('apply', () => {
  for (const key of Object.keys(options) as (keyof typeof options)[]) options[key] = field(key).value
  cfg.save(options)
  muted = false
  closeSettings()
})
on('back', closeSettings)
on('mute', () => {
  muted = !muted
  mute()
})
on('full', () => {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {})
  else document.documentElement.requestFullscreen?.().catch(() => {})
})
on('bench', setup)
on('cancel', goHome)
on('run', benchmark)
on('reportHome', goHome)
on('again', () => {
  goHome()
  setup()
})
on('download', download)
on('closeDoc', resume)
on('resume', resume)
on('reset', () => startGame(level.n))
on('quit', goHome)
on('endHome', goHome)
on('reload', () => location.reload())
on('fallback', () => {
  cfg.save({ ...options, backend: 'gl', quality: '0' })
  location.reload()
})
on('touchMenu', pause)
on('touchUse', () => {
  if (mode === 'play') level.tick(0.0001, intent, true)
})
view.addEventListener('click', () => {
  if (mode === 'play' && !input.locked && !input.touchMode && !auto) void input.lock()
})
input.onLock((locked) => {
  if (!locked && lastLock && mode === 'play') pause()
  lastLock = locked
})
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (mode === 'play') pause()
    if (perf()) capture.interrupt()
  }
})
window.addEventListener('keydown', (e) => {
  if (e.repeat) return
  if (e.code === 'Escape') {
    if (panel === 'options') closeSettings()
    else if (mode === 'play') pause()
    else if (mode === 'pause' || mode === 'read') resume()
    else if (perf() || panel === 'setup' || mode === 'report' || (mode === 'load' && run)) goHome()
    return
  }
  if (mode === 'home' && !panel) {
    if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault()
      activate(menuIndex + (e.key === 'ArrowUp' ? -1 : 1))
    }
    if (e.key === 'Enter' && !(e.target instanceof HTMLButtonElement)) {
      e.preventDefault()
      menuItems()[menuIndex].click()
    }
  } else if (mode === 'play' && e.code === 'KeyP') {
    showStats = !showStats
    display = 0
  } else if (mode === 'read' && e.code === 'KeyE') resume()
})
mute()
goHome()
