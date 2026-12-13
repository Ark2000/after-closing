import * as THREE from 'three/webgpu'
import {
  Engine,
  RenderPipeline,
  DEFAULT_TIERS,
  Atmosphere,
  createSkyDome,
  FlashlightRig,
  FirstPersonController,
  CameraRig,
  ViewModel,
  PoseHistory,
  AudioEngine,
  SoundLibrary,
  footstepPresetFor,
  Input,
  I18n,
  SaveStore,
} from 'web-fps-engine'
import { DICT } from './i18n.js'
import { buildMall } from './mall.js'
import { createPlayerHands } from './mannequin.js'
import { PABroadcast } from './pa.js'

const $ = (id) => document.getElementById(id)

const CHAPTERS = [
  { id: 1, wing: 'atrium', nameKey: 'ch1Name', floorKey: 'ch1Floor', objKey: 'ch1Obj', time: '23:47', spawn: [0, 0, 11.4], yaw: 0 },
  { id: 2, wing: 'fashion', nameKey: 'ch2Name', floorKey: 'ch2Floor', objKey: 'ch2Obj', time: '23:52', spawn: [26.5, 4.6, 0], yaw: -Math.PI * 0.5 },
  { id: 3, wing: 'foodcourt', nameKey: 'ch3Name', floorKey: 'ch3Floor', objKey: 'ch3Obj', time: '00:03', spawn: [26.5, 9.2, 32], yaw: -Math.PI * 0.5 },
  { id: 4, wing: 'cinema', nameKey: 'ch4Name', floorKey: 'ch4Floor', objKey: 'ch4Obj', time: '00:14', spawn: [0, 13.8, 62], yaw: 0 },
  { id: 5, wing: 'playground', nameKey: 'ch5Name', floorKey: 'ch5Floor', objKey: 'ch5Obj', time: '00:29', spawn: [-26.5, 13.8, 49], yaw: Math.PI * 0.5 },
  { id: 6, wing: 'supermarket', nameKey: 'ch6Name', floorKey: 'ch6Floor', objKey: 'ch6Obj', time: '00:48', spawn: [-40, -5.0, 9], yaw: 0 },
  { id: 7, wing: 'parking', nameKey: 'ch7Name', floorKey: 'ch7Floor', objKey: 'ch7Obj', time: '01:12', spawn: [-40, -10.0, -47], yaw: 0 },
  { id: 8, wing: 'office', nameKey: 'ch8Name', floorKey: 'ch8Floor', objKey: 'ch8Obj', time: '01:36', spawn: [0, 18.4, -35], yaw: 0 },
  { id: 9, wing: 'atrium', nameKey: 'chEndName', floorKey: 'chEndFloor', objKey: 'chEndObj', time: '08:00', spawn: [0, 0, -4], yaw: 0 },
]

async function boot() {
  const viewport = $('viewport')
  const canvas = document.createElement('canvas')
  viewport.appendChild(canvas)

  const prefStore = new SaveStore('after-closing-prefs', 1)
  const progStore = new SaveStore('after-closing-progress', 1)
  const prefs = { lang: 'zh', quality: 'high', sens: 1.0, vol: 0.8, ...(prefStore.load() || {}) }
  const i18n = new I18n({ langs: ['zh', 'en'], dict: DICT, lang: prefs.lang === 'en' ? 'en' : 'zh' })

  const tiers = {
    low: { ...DEFAULT_TIERS.low, bloomLevels: 1, ao: 'off', aa: 'none' },
    medium: { ...DEFAULT_TIERS.medium, bloomLevels: 1, ao: 'half', aa: 'fxaa' },
    high: { ...DEFAULT_TIERS.high, dpr: 1.25, bloomLevels: 2, ao: 'half', aa: 'fxaa' },
  }
  const engine = await Engine.create({
    canvas,
    tiers,
    tier: tiers[prefs.quality] ? prefs.quality : 'high',
    pauseOnHidden: true,
    powerPreference: 'high-performance',
    antialias: false,
  })
  $('backend-pill').textContent = `${engine.backend.toUpperCase()} · WFE 0.3`

  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(66, window.innerWidth / window.innerHeight, 0.06, 130)
  camera.rotation.order = 'YXZ'
  scene.add(camera)

  const sky = createSkyDome({ radius: 95 })
  scene.add(sky.mesh)
  const atmo = new Atmosphere(scene, {
    sky,
    fogColor: 0x0b1116,
    fogDensity: 0.016,
    ambientSky: 0x8eaec4,
    ambientGround: 0x3b3630,
    ambientIntensity: 0.45,
    blendRate: 2.2,
  })

  const pipe = new RenderPipeline(engine, {
    scene,
    camera,
    bloom: { mode: 'fast', strength: 0.38, radius: 0.65, threshold: 0.72, smoothWidth: 0.16 },
    ao: { radius: 0.35, scale: 1.0, samples: 8, resolutionScale: 0.5 },
    exposure: 1.08,
    vignette: 0.24,
    grain: 0.016,
    warmth: 0.22,
    contrast: 0.14,
    dynamicResolution: { targetMs: 18, steps: [0.625, 0.75, 0.875, 1.0], window: 90, hysteresisSec: 1.5 },
  })

  const audio = new AudioEngine()
  audio.setVolume('master', prefs.vol)
  audio.setReverb({ seconds: 2.6, decay: 2.8 })
  const sfx = new SoundLibrary(audio)
  let ambMuzak = null
  let ambEscalator = null
  let ambHvac = null
  let ambRide = null
  let audioStarted = false

  function startAmbience() {
    if (audioStarted) return
    audioStarted = true
    audio.unlock().then(() => {
      ambMuzak = sfx.loop('muzak', 'mall_muzak', { bus: 'ambience', gain: 0.18, wet: 0.78 })
      ambEscalator = sfx.loop('escalator', 'escalator_hum', { bus: 'ambience', gain: 0.14, wet: 0.45 })
      ambHvac = sfx.loop('hvac', 'hvac_drone', { bus: 'ambience', gain: 0.16, wet: 0.35 })
    }).catch(() => {})
  }

  function updateWingAmbience(wingId) {
    if (!audioStarted) return
    if (ambMuzak) ambMuzak.setGain(wingId === 'atrium' || wingId === 'fashion' || wingId === 'foodcourt' ? 0.18 : 0.05)
    if (ambEscalator) ambEscalator.setGain(wingId === 'atrium' ? 0.16 : 0.03)
    if (wingId === 'playground') {
      if (!ambRide) ambRide = sfx.loop('ride', 'ride_melody', { bus: 'ambience', gain: 0.22, wet: 0.55 })
      else ambRide.setGain(0.22)
    } else if (ambRide) {
      ambRide.setGain(0.0)
    }
  }

  const flashlight = new FlashlightRig({
    camera,
    intensity: 26,
    distance: 22,
    angle: 0.52,
    penumbra: 0.68,
    color: 0xedf6ff,
    drainRate: 0,
  }).addTo(scene)
  flashlight.setOn(false)

  const hands = createPlayerHands()
  const viewModel = new ViewModel({ offset: { x: 0, y: -0.05, z: 0 } })
  camera.add(viewModel.root)
  viewModel.equip(hands.root)
  hands.root.visible = false
  hands.setPlasticity(0)

  const pa = new PABroadcast(sfx, i18n, $('pa-box'), $('pa-head'), $('pa-text'))

  let mode = 'title'
  let chapterIdx = 0
  let overridePulled = false
  let morningUnlocked = false
  let endingTime = 0
  let elapsed = 0
  let toastTimer = 0
  let currentInteract = null
  const poseHistory = new PoseHistory(240)

  function showToast(msgKey, sec = 4.2) {
    $('pa-head').textContent = i18n.t('paHead')
    $('pa-text').textContent = i18n.t(msgKey)
    $('pa-box').hidden = false
    toastTimer = sec
  }

  const mall = buildMall({
    scene,
    camera,
    audio,
    sfx,
    onEvent(ev, a, b) {
      if (ev === 'main-door') {
        if (!morningUnlocked) {
          sfx.play('ui_locked', { gain: 0.55 })
          showToast('msgDoorLocked')
          pa.say('pa1', { duration: 5.5 })
        } else {
          sfx.play('ui_locked', { gain: 0.6 })
          beginEnding()
        }
      } else if (ev === 'false-exit') {
        sfx.play('door_heavy', { gain: 0.55, wet: 0.5 })
        enterChapter(2)
        showToast('msgFalseExit', 4.8)
        pa.say('pa2', { duration: 6.0 })
      } else if (ev === 'enter-foodcourt') {
        sfx.play('door_creak', { gain: 0.45, wet: 0.5 })
        enterChapter(3)
        pa.say('pa3', { duration: 5.5 })
      } else if (ev === 'inspect-food') {
        sfx.play('ui_interact', { gain: 0.4 })
        showToast('msgFoodWarm', 4.5)
      } else if (ev === 'inspect-food-monitor') {
        sfx.play('ui_interact', { gain: 0.45 })
        showToast('msgMonitorUncanny', 5.0)
      } else if (ev === 'enter-cinema') {
        sfx.play('door_heavy', { gain: 0.5, wet: 0.6 })
        enterChapter(4)
        pa.say('pa4', { duration: 5.5 })
      } else if (ev === 'enter-playground') {
        sfx.play('door_creak', { gain: 0.45, wet: 0.5 })
        enterChapter(5)
        mall.activatePlaygroundRides()
        sfx.play('shutter_slam', { gain: 0.42, wet: 0.55 })
        pa.say('pa5', { duration: 5.5 })
      } else if (ev === 'enter-supermarket') {
        sfx.play('door_heavy', { gain: 0.55, wet: 0.6 })
        enterChapter(6)
        pa.say('pa6a', { duration: 4.5 })
      } else if (ev === 'market-loop') {
        if (a === 1) pa.say('pa6b', { duration: 4.5 })
      } else if (ev === 'enter-parking') {
        sfx.play('door_heavy', { gain: 0.6, wet: 0.7 })
        enterChapter(7)
        pa.say('pa6b', { duration: 4.5, once: false })
      } else if (ev === 'parking-loop') {
        $('floor-badge').textContent = `${b} · ${i18n.lang === 'zh' ? '地下车库' : 'PARKING GARAGE'}`
        if (a === 2) pa.say('pa6c', { duration: 6.5 })
        if (a === 3) pa.say('pa7', { duration: 5.5 })
      } else if (ev === 'enter-office') {
        sfx.play('door_heavy', { gain: 0.5, wet: 0.4 })
        enterChapter(8)
      } else if (ev === 'read-logbook') {
        sfx.play('ui_pickup', { gain: 0.45 })
        openDoc()
      } else if (ev === 'pull-override') {
        if (!overridePulled) {
          overridePulled = true
          morningUnlocked = true
          mall.setOverrideGreen()
          sfx.play('switch_click', { gain: 0.6 })
          sfx.play('shutter_slam', { gain: 0.45, wet: 0.7 })
          showToast('msgOverrideDone', 5.5)
        }
      } else if (ev === 'return-atrium') {
        if (!overridePulled) {
          sfx.play('ui_locked', { gain: 0.5 })
          showToast('msgOverrideNeeded', 4.0)
          return
        }
        enterChapter(9)
      }
    },
  })

  mall.world.heightAt = (x, z, y) => mall.heightAt(x, z, y)

  const controller = new FirstPersonController(mall.world, {
    walkSpeed: 4.1,
    sprintSpeed: 6.0,
    eye: 1.65,
    crouchEye: 1.12,
    radius: 0.34,
  })
  const camRig = new CameraRig(camera, {
    fov: 66,
    eyeHeight: 1.65,
    crouchEyeHeight: 1.12,
    onFootstep: () => {
      const wing = mall.getActiveWing()
      const surf = wing === 'cinema' ? 'carpet' : wing === 'parking' ? 'concrete' : 'tile'
      sfx.play(footstepPresetFor(surf), { gain: 0.24, wet: wing === 'atrium' || wing === 'parking' ? 0.55 : 0.25 })
    },
  })

  const input = new Input({
    target: canvas,
    sensitivity: prefs.sens,
    dragLook: true,
    arrowLook: 540,
    actions: {
      forward: { keys: ['KeyW'] },
      back: { keys: ['KeyS'] },
      left: { keys: ['KeyA'] },
      right: { keys: ['KeyD'] },
      sprint: { keys: ['ShiftLeft', 'ShiftRight'] },
      crouch: { keys: ['ControlLeft', 'KeyC'] },
      interact: { keys: ['KeyE'], touch: 'tap' },
      light: { keys: ['KeyF'] },
    },
  })

  function applyAtmosphereForWing(wingId, isMorning = false) {
    if (isMorning) {
      atmo.setTarget({
        fogColor: 0xf4dec0,
        fogDensity: 0.0085,
        ambientSky: 0xfff0d4,
        ambientGround: 0xd9bfa0,
        ambientIntensity: 1.15,
        skyTop: 0x7cb2df,
        skyHorizon: 0xffe4b8,
        skyGround: 0xc2ab8e,
      })
      pipe.uniforms.exposure.value = 1.28
      return
    }
    pipe.uniforms.exposure.value = 1.08
    if (wingId === 'atrium') {
      atmo.setTarget({ fogColor: 0x0b1218, fogDensity: 0.014, ambientSky: 0x99b8cc, ambientGround: 0x3b3530, ambientIntensity: 0.54 })
    } else if (wingId === 'fashion' || wingId === 'foodcourt') {
      atmo.setTarget({ fogColor: 0x16120f, fogDensity: 0.017, ambientSky: 0xc9b49a, ambientGround: 0x453b32, ambientIntensity: 0.58 })
    } else if (wingId === 'cinema') {
      atmo.setTarget({ fogColor: 0x07060a, fogDensity: 0.022, ambientSky: 0x524566, ambientGround: 0x261518, ambientIntensity: 0.36 })
    } else if (wingId === 'playground') {
      atmo.setTarget({ fogColor: 0x12101a, fogDensity: 0.018, ambientSky: 0xa69cc4, ambientGround: 0x403842, ambientIntensity: 0.54 })
    } else if (wingId === 'supermarket') {
      atmo.setTarget({ fogColor: 0x091315, fogDensity: 0.024, ambientSky: 0x89b3bd, ambientGround: 0x2a3336, ambientIntensity: 0.44 })
    } else if (wingId === 'parking') {
      atmo.setTarget({ fogColor: 0x0b0d0e, fogDensity: 0.026, ambientSky: 0x7a8078, ambientGround: 0x262624, ambientIntensity: 0.38 })
    } else if (wingId === 'office') {
      atmo.setTarget({ fogColor: 0x0d1012, fogDensity: 0.018, ambientSky: 0x9aa6ad, ambientGround: 0x33302c, ambientIntensity: 0.5 })
    }
  }

  function enterChapter(num) {
    const ch = CHAPTERS.find((c) => c.id === num) || CHAPTERS[0]
    chapterIdx = ch.id
    const isMorning = ch.id === 9
    if (isMorning) {
      morningUnlocked = true
      overridePulled = true
    }
    mall.setActiveWing(ch.wing)
    mall.setMorningMode(isMorning)
    applyAtmosphereForWing(ch.wing, isMorning)
    atmo.snap()
    updateWingAmbience(ch.wing)

    controller.restore([ch.spawn[0], ch.spawn[1], ch.spawn[2], ch.yaw, 0])
    camRig.reset()
    poseHistory.clear()

    const md = mall.interactables.find((it) => it.id === 'main-door')
    if (md) md.promptKey = isMorning ? 'pMainDoorEnd' : 'pMainDoorLocked'

    refreshChapterHUD()
    progStore.save({ chapter: chapterIdx, overridePulled })
    if (ch.id === 1) pa.say('pa1', { duration: 5.5 })
  }

  function refreshChapterHUD() {
    const ch = CHAPTERS.find((c) => c.id === chapterIdx) || CHAPTERS[0]
    $('floor-badge').textContent = i18n.t(ch.floorKey)
    $('chapter-label').textContent = i18n.t(ch.nameKey)
    $('objective-line').textContent = i18n.t(ch.objKey)
    $('phone-time').textContent = ch.time
    $('phone-signal').textContent = i18n.t('noService')
  }

  function refreshAllText() {
    $('title-main').textContent = i18n.t('titleMain')
    $('title-sub').textContent = i18n.t('titleSub')
    $('title-desc').textContent = i18n.t('titleDesc')
    $('btn-start').textContent = i18n.t('btnStart')
    $('btn-continue').textContent = i18n.t('btnContinue')
    $('btn-lang').textContent = i18n.t('btnLang')
    $('title-meta').textContent = i18n.t('titleMeta')
    $('pause-title').textContent = i18n.t('pauseTitle')
    $('lbl-quality').textContent = i18n.t('lblQuality')
    $('lbl-sens').textContent = i18n.t('lblSens')
    $('lbl-vol').textContent = i18n.t('lblVol')
    $('lbl-lang').textContent = i18n.t('lblLang')
    $('lbl-jump').textContent = i18n.t('lblJump')
    $('btn-resume').textContent = i18n.t('btnResume')
    $('btn-restart').textContent = i18n.t('btnRestart')
    $('hint-bar').textContent = i18n.t('hintBar')
    $('doc-title').textContent = i18n.t('docTitle')
    $('doc-body').textContent = i18n.t('docBody')
    pa.refreshLang()
    if (chapterIdx > 0) refreshChapterHUD()
  }

  function beginEnding() {
    if (mode === 'ending') return
    mode = 'ending'
    endingTime = 0
    input.unlock()
    $('prompt').hidden = true
    hands.root.visible = true
    hands.setPlasticity(0)
    showToast('msgMorningLocked', 3.4)
    pa.clear()
    pa.say('paEnd', { duration: 7.0, once: false, chime: true })
  }

  function openDoc() {
    mode = 'doc'
    input.unlock()
    $('doc-title').textContent = i18n.t('docTitle')
    $('doc-body').textContent = i18n.t('docBody')
    $('doc-screen').hidden = false
  }

  function closeDoc() {
    $('doc-screen').hidden = true
    mode = 'play'
  }

  function setPaused(p) {
    mode = p ? 'pause' : 'play'
    $('pause-screen').hidden = !p
    if (p) input.unlock()
  }

  const jumpGrid = $('jump-buttons')
  CHAPTERS.forEach((ch) => {
    const btn = document.createElement('button')
    btn.textContent = ch.id === 9 ? 'END' : `0${ch.id}`
    btn.addEventListener('click', () => {
      startAmbience()
      enterChapter(ch.id)
      setPaused(false)
      $('title-screen').hidden = true
      $('hud').hidden = false
    })
    jumpGrid.appendChild(btn)
  })

  const savedProg = progStore.load()
  if (savedProg && savedProg.chapter > 1) $('btn-continue').hidden = false

  $('btn-start').addEventListener('click', () => {
    document.activeElement?.blur?.()
    startAmbience()
    $('title-screen').hidden = true
    $('hud').hidden = false
    $('fade-veil').className = ''
    hands.root.visible = false
    mall.setDoorOpen(0)
    overridePulled = false
    morningUnlocked = false
    mode = 'play'
    enterChapter(1)
    input.lock()
  })

  $('btn-continue').addEventListener('click', () => {
    document.activeElement?.blur?.()
    startAmbience()
    $('title-screen').hidden = true
    $('hud').hidden = false
    overridePulled = !!savedProg?.overridePulled
    mode = 'play'
    enterChapter(savedProg?.chapter || 1)
    input.lock()
  })

  const toggleLang = () => {
    i18n.next()
    prefs.lang = i18n.lang
    prefStore.save(prefs)
    refreshAllText()
  }
  $('btn-lang').addEventListener('click', toggleLang)
  $('btn-pause-lang').addEventListener('click', toggleLang)

  $('sel-quality').value = prefs.quality
  $('sel-quality').addEventListener('change', (e) => {
    prefs.quality = e.target.value
    prefStore.save(prefs)
    engine.setTier(prefs.quality)
    pipe.resize(window.innerWidth, window.innerHeight)
    mall.reflection.resize(pipe.renderWidth, pipe.renderHeight)
  })
  $('rng-sens').value = String(prefs.sens)
  $('rng-sens').addEventListener('input', (e) => {
    prefs.sens = Number(e.target.value)
    input.sensitivity = prefs.sens
    prefStore.save(prefs)
  })
  $('rng-vol').value = String(prefs.vol)
  $('rng-vol').addEventListener('input', (e) => {
    prefs.vol = Number(e.target.value)
    audio.setVolume('master', prefs.vol)
    prefStore.save(prefs)
  })
  $('btn-resume').addEventListener('click', () => {
    document.activeElement?.blur?.()
    setPaused(false)
    input.lock()
  })
  $('btn-restart').addEventListener('click', () => {
    setPaused(false)
    hands.root.visible = false
    mall.setDoorOpen(0)
    overridePulled = false
    morningUnlocked = false
    enterChapter(1)
  })
  $('btn-doc-close').addEventListener('click', closeDoc)

  canvas.addEventListener('click', () => {
    if (mode === 'play') {
      startAmbience()
      input.lock()
    }
  })

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape') {
      if (mode === 'doc') closeDoc()
      else if (mode === 'play') setPaused(true)
      else if (mode === 'pause') setPaused(false)
    } else if (e.code === 'Tab' && (mode === 'play' || mode === 'doc')) {
      e.preventDefault()
      if (mode === 'doc') closeDoc()
      else openDoc()
    } else if (e.code === 'KeyF' && mode === 'play') {
      flashlight.toggle()
      sfx.play('ui_flashlight', { gain: 0.4 })
    }
  })

  const onResize = () => {
    pipe.resize(window.innerWidth, window.innerHeight)
    mall.reflection.resize(pipe.renderWidth, pipe.renderHeight)
  }
  window.addEventListener('resize', onResize)
  onResize()

  enterChapter(1)
  refreshAllText()
  $('btn-start').disabled = false

  const lookDir = new THREE.Vector3()
  const toTarget = new THREE.Vector3()
  const lookOut = { dx: 0, dy: 0 }
  const moveOut = { x: 0, y: 0 }

  function findBestInteractable() {
    camera.getWorldDirection(lookDir)
    const activeWing = mall.getActiveWing()
    let best = null
    let bestScore = -1
    for (const it of mall.interactables) {
      if (!it.enabled || it.wingId !== activeWing) continue
      toTarget.subVectors(it.pos, camera.position)
      const dist = toTarget.length()
      if (dist > it.radius || dist < 0.05) continue
      const align = toTarget.dot(lookDir) / dist
      if (align < 0.55) continue
      const score = align - dist * 0.08
      if (score > bestScore) {
        bestScore = score
        best = it
      }
    }
    return best
  }

  engine.add({
    update(dt) {
      const step = Math.min(0.05, Math.max(0.0001, dt))
      elapsed += step

      if (toastTimer > 0) {
        toastTimer -= step
        if (toastTimer <= 0 && !pa.active) $('pa-box').hidden = true
      }

      const st = controller.state
      if (mode === 'title') {
        const a = elapsed * 0.14
        camera.position.set(Math.sin(a) * 9.5, 3.2 + Math.sin(elapsed * 0.3) * 0.35, 9.0 + Math.cos(a) * 4.0)
        camera.lookAt(0, 5.2, -16)
      } else if (mode === 'play') {
        input.update(step)
        input.look(lookOut)
        input.move(moveOut)
        controller.update(step, {
          forward: moveOut.y,
          right: moveOut.x,
          lookDx: lookOut.dx * 0.0022,
          lookDy: lookOut.dy * 0.0022,
          sprint: input.down('sprint'),
          crouch: input.down('crouch'),
        })
        if (input.pressed('interact') && currentInteract) currentInteract.onUse()
        input.endFrame()

        mall.update(step, elapsed, engine.renderer, st, { x: st.vx, y: 0, z: st.vz }, poseHistory)
        camRig.update(step, st, elapsed)
        poseHistory.push(elapsed, st.x, st.y, st.z, st.yaw, st.pitch)

        currentInteract = findBestInteractable()
        const cross = $('crosshair')
        if (currentInteract) {
          cross.classList.add('active')
          $('prompt-text').textContent = i18n.t(currentInteract.promptKey)
          $('prompt').hidden = false
        } else {
          cross.classList.remove('active')
          $('prompt').hidden = true
        }
      } else if (mode === 'ending') {
        endingTime += step
        const lookDown = Math.max(0, Math.min(1, (endingTime - 2.4) / 2.2))
        const smoothDown = lookDown * lookDown * (3 - 2 * lookDown)
        camera.position.set(st.x, st.y + 1.65, st.z)
        camera.rotation.set(-0.62 * smoothDown, 0, 0)

        const plastic = Math.max(0, Math.min(1, (endingTime - 3.2) / 2.6))
        hands.setPlasticity(plastic)
        viewModel.update(step, { speed: 0 })

        if (endingTime > 6.2) mall.setDoorOpen(Math.min(1, (endingTime - 6.2) / 2.2))
        if (endingTime > 7.8) $('fade-veil').className = 'white on'
        if (endingTime > 9.6) {
          mode = 'title'
          hands.root.visible = false
          mall.setDoorOpen(0)
          mall.setMorningMode(false)
          applyAtmosphereForWing('atrium', false)
          atmo.snap()
          $('hud').hidden = true
          $('title-screen').hidden = false
          $('fade-veil').className = ''
        }
      }

      if (mode !== 'play') {
        mall.update(step, elapsed, engine.renderer, st, { x: 0, y: 0, z: 0 }, poseHistory)
      }

      flashlight.update(step, elapsed, Math.hypot(st.vx, st.vz))
      atmo.update(step, elapsed, camera)
      pa.update(step)
      pipe.render(step, elapsed)
    },
  })

  if (typeof __TEST__ !== 'undefined' && __TEST__) {
    window.__wfe = {
      ready: true,
      engine,
      backend: engine.backend,
      jumpChapter: (n) => {
        $('title-screen').hidden = true
        $('hud').hidden = false
        mode = 'play'
        enterChapter(n)
      },
      triggerEnding: () => {
        $('title-screen').hidden = true
        $('hud').hidden = false
        enterChapter(9)
        beginEnding()
      },
      getState: () => ({
        mode,
        chapter: chapterIdx,
        wing: mall.getActiveWing(),
        backend: engine.backend,
        pos: [controller.state.x, controller.state.y, controller.state.z],
      }),
    }
  }

  engine.start()
}

boot().catch((err) => {
  console.error('[After Closing] Boot failed:', err)
})
