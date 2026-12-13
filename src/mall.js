import * as THREE from 'three/webgpu'
import {
  SpatialWorld,
  InstancePool,
  ParticlePool,
  LightRig,
  Escalator,
  SeamlessLoopSystem,
  ObservationWatcher,
  PlanarReflection,
  planarReflectionNode,
  LiveMonitor,
  createMonitorMaterial,
  createMaterialLibrary,
  applyWorldUVs,
  MASK_SOLID,
} from 'web-fps-engine'
import {
  makeStoreSign,
  makePromoBanner,
  makeExitSign,
  makeGaragePillarSign,
  makeDirectoryBoard,
  makeMenuBoard,
} from './signage.js'
import { createMannequinKit } from './mannequin.js'

export function buildMall({ scene, camera, audio, sfx, onEvent }) {
  const world = new SpatialWorld()
  const matLib = createMaterialLibrary(2008, { size: 128 })
  const lightRig = new LightRig({ maxActive: 10, fadeRate: 7 })
  const loops = new SeamlessLoopSystem()
  const watcher = new ObservationWatcher()
  const mannequins = createMannequinKit()

  const reflection = new PlanarReflection({ planeY: 0, resolutionScale: 0.35, updateEvery: 1 })
  const atriumMarbleMat = matLib.get('polished_marble').clone()
  atriumMarbleMat.roughness = 0.14
  atriumMarbleMat.emissiveNode = planarReflectionNode(reflection, {
    strength: 0.42,
    fresnelPower: 2.6,
    distortion: 0.0025,
    tint: [0.95, 0.96, 1.0],
  })

  const matMarble = matLib.get('polished_marble')
  const matTerrazzo = matLib.get('terrazzo_floor')
  const matPlaster = matLib.get('plaster_aged')
  const matConcrete = matLib.get('concrete')
  const matParking = matLib.get('parking_concrete')
  const matShutter = matLib.get('shutter_metal')
  const matWood = matLib.get('mall_wood')
  const matCarpet = matLib.get('cinema_carpet')
  const matSteel = matLib.get('brushed_metal')
  const matGlass = new THREE.MeshStandardNodeMaterial({
    color: 0xaad4e0,
    roughness: 0.08,
    metalness: 0.1,
    transparent: true,
    opacity: 0.28,
  })
  const matDarkTrim = new THREE.MeshStandardNodeMaterial({ color: 0x22262b, roughness: 0.42, metalness: 0.55 })
  const matTubeWarm = new THREE.MeshBasicNodeMaterial({ color: 0xffe4b3 })
  const matRedGlow = new THREE.MeshBasicNodeMaterial({ color: 0xff4433 })

  const exitTex = makeExitSign()

  const wings = {}
  const wingList = []
  function makeWing(id, floorY, spawn, bounds) {
    const group = new THREE.Group()
    group.name = `wing:${id}`
    scene.add(group)
    const w = { id, group, floorY, spawn, bounds }
    wings[id] = w
    wingList.push(w)
    return w
  }

  const _m4 = new THREE.Matrix4()
  const _p3 = new THREE.Vector3()
  const _q4 = new THREE.Quaternion()
  const _e3 = new THREE.Euler()
  const _s3 = new THREE.Vector3()
  const allPools = []
  function makePool(geo, mat, capacity) {
    const pool = new InstancePool(geo, mat, { capacity })
    allPools.push(pool)
    return {
      mesh: pool.mesh,
      pool,
      add({ pos, rot, scale }) {
        _p3.set(pos[0], pos[1], pos[2])
        if (rot) _q4.setFromEuler(_e3.set(rot[0], rot[1], rot[2]))
        else _q4.identity()
        if (scale) _s3.set(scale[0], scale[1], scale[2])
        else _s3.set(1, 1, 1)
        _m4.compose(_p3, _q4, _s3)
        return pool.add(_m4)
      },
    }
  }

  function addBox(parent, x, y, z, sx, sy, sz, mat, solid = true) {
    const geo = new THREE.BoxGeometry(sx, sy, sz)
    applyWorldUVs(geo, 0.5)
    const m = new THREE.Mesh(geo, mat)
    m.position.set(x, y, z)
    m.receiveShadow = true
    parent.add(m)
    if (solid) {
      world.addAABB(x - sx * 0.5, y - sy * 0.5, z - sz * 0.5, x + sx * 0.5, y + sy * 0.5, z + sz * 0.5, MASK_SOLID)
    }
    return m
  }

  function addSign(parent, tex, x, y, z, w, h, ry = 0, emissiveGain = 1.0) {
    const mat = new THREE.MeshBasicNodeMaterial({ map: tex, fog: false })
    if (emissiveGain !== 1) mat.color.setScalar(emissiveGain)
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat)
    m.position.set(x, y, z)
    m.rotation.y = ry
    parent.add(m)
    return m
  }

  function addFluorescent(parent, id, x, y, z, len = 2.2, rotY = 0, style = 'normal', color = 0xdff2ff, intensity = 5.5, distance = 14) {
    const barMat = new THREE.MeshStandardNodeMaterial({
      color: 0xffffff,
      emissive: color,
      emissiveIntensity: 1.8,
      roughness: 0.3,
    })
    const bar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.28), barMat)
    bar.position.set(x, y, z)
    bar.rotation.y = rotY
    parent.add(bar)
    const pt = new THREE.PointLight(color, intensity, distance, 1.7)
    pt.position.set(x, y - 0.35, z)
    parent.add(pt)
    return lightRig.add({
      id,
      light: pt,
      intensity,
      style,
      emissive: barMat,
      emissiveIntensity: 1.8,
    })
  }

  const interactables = []
  function addInteract(id, pos, radius, promptKey, onUse, wingId) {
    interactables.push({ id, pos: new THREE.Vector3(...pos), radius, promptKey, onUse, wingId, enabled: true })
  }

  const escalators = []
  const animated = []

  // WING 1: CENTRAL ATRIUM
  const wAtrium = makeWing('atrium', 0, [0, 0, 12], { minX: -19, maxX: 19, minZ: -23, maxZ: 23, minY: -1, maxY: 28 })
  const gA = wAtrium.group

  const atriumFloorGeo = new THREE.PlaneGeometry(38, 46)
  const afUv = atriumFloorGeo.attributes.uv
  for (let i = 0; i < afUv.count; i++) afUv.setXY(i, afUv.getX(i) * 19, afUv.getY(i) * 23)
  const atriumFloor = new THREE.Mesh(atriumFloorGeo, atriumMarbleMat)
  atriumFloor.rotation.x = -Math.PI * 0.5
  atriumFloor.position.set(0, 0, 0)
  atriumFloor.receiveShadow = true
  gA.add(atriumFloor)
  reflection.exclude(atriumFloor)

  addBox(gA, -18.5, 13, 0, 1, 26, 46, matPlaster, true)
  addBox(gA, 18.5, 13, 0, 1, 26, 46, matPlaster, true)
  addBox(gA, 0, 13, 22.5, 38, 26, 1, matPlaster, true)
  addBox(gA, -12, 13, -22, 14, 26, 1, matPlaster, true)
  addBox(gA, 12, 13, -22, 14, 26, 1, matPlaster, true)
  addBox(gA, 0, 16, -22, 10, 20, 1, matPlaster, true)

  const mainDoorLeft = new THREE.Mesh(new THREE.BoxGeometry(4.8, 5.6, 0.16), matGlass)
  mainDoorLeft.position.set(-2.45, 2.8, -21.8)
  const mainDoorRight = new THREE.Mesh(new THREE.BoxGeometry(4.8, 5.6, 0.16), matGlass)
  mainDoorRight.position.set(2.45, 2.8, -21.8)
  gA.add(mainDoorLeft, mainDoorRight)
  addBox(gA, 0, 5.8, -21.8, 10.2, 0.32, 0.35, matDarkTrim, false)
  addBox(gA, -4.95, 2.8, -21.8, 0.2, 5.6, 0.35, matDarkTrim, true)
  addBox(gA, 4.95, 2.8, -21.8, 0.2, 5.6, 0.35, matDarkTrim, true)
  world.addAABB(-5, 0, -22.2, 5, 6, -21.4, MASK_SOLID)

  const skylightFrame = makePool(new THREE.BoxGeometry(38, 0.35, 0.35), matDarkTrim, 12)
  for (let i = 0; i < 10; i++) skylightFrame.add({ pos: [0, 25.6, -20 + i * 4.5] })
  gA.add(skylightFrame.mesh)

  const deckPool = makePool(new THREE.BoxGeometry(5.2, 0.38, 44), matMarble, 12)
  const endDeckPool = makePool(new THREE.BoxGeometry(27, 0.38, 5.5), matMarble, 12)
  const railPool = makePool(new THREE.BoxGeometry(0.08, 1.05, 44), matGlass, 12)
  const endRailPool = makePool(new THREE.BoxGeometry(27, 1.05, 0.08), matGlass, 12)
  const pillarPool = makePool(new THREE.CylinderGeometry(0.42, 0.42, 26, 12), matMarble, 24)
  const fasciaStripPool = makePool(new THREE.BoxGeometry(0.12, 0.14, 43), matTubeWarm, 12)

  for (let fl = 1; fl <= 5; fl++) {
    const y = fl * 4.6
    deckPool.add({ pos: [-15.4, y, 0] })
    deckPool.add({ pos: [15.4, y, 0] })
    endDeckPool.add({ pos: [0, y, 19.2] })
    if (fl >= 2) endDeckPool.add({ pos: [0, y, -19.2] })
    railPool.add({ pos: [-12.85, y + 0.72, 0] })
    railPool.add({ pos: [12.85, y + 0.72, 0] })
    endRailPool.add({ pos: [0, y + 0.72, 16.5] })
    if (fl >= 2) endRailPool.add({ pos: [0, y + 0.72, -16.5] })
    fasciaStripPool.add({ pos: [-12.78, y - 0.12, 0] })
    fasciaStripPool.add({ pos: [12.78, y - 0.12, 0] })
  }
  for (const x of [-12.8, 12.8]) {
    for (const z of [-16, -8, 0, 8, 16]) pillarPool.add({ pos: [x, 13, z] })
  }
  gA.add(deckPool.mesh, endDeckPool.mesh, railPool.mesh, endRailPool.mesh, pillarPool.mesh, fasciaStripPool.mesh)

  const brands = [
    ['VELOUR', 'PARIS · COUTURE', '#1a1518', '#f5e6cc', '#d4af68'],
    ['KAZE 風', 'TOKYO FASHION', '#121a21', '#eef7ff', '#7ac5d6'],
    ['SOLA', 'OPTICAL · WATCHES', '#241812', '#fff1d9', '#e5a454'],
    ['NOIR 2008', 'BOUTIQUE HOMME', '#101215', '#ffffff', '#b8c4cc'],
    ['AURORA', 'JEWELRY & GOLD', '#20131a', '#ffe8d6', '#e8b670'],
    ['MUSE', 'COSMETICS', '#181e22', '#e8f5f0', '#96d8c0'],
  ]
  const brandTex = brands.map((b) => makeStoreSign(...b))
  for (let fl = 0; fl < 4; fl++) {
    const y = fl * 4.6 + 3.25
    for (let i = 0; i < 4; i++) {
      const z = -12 + i * 8
      addSign(gA, brandTex[(fl * 3 + i) % brandTex.length], -17.9, y, z, 5.4, 1.25, Math.PI * 0.5)
      addSign(gA, brandTex[(fl * 2 + i + 2) % brandTex.length], 17.9, y, z, 5.4, 1.25, -Math.PI * 0.5)
    }
  }

  const bTex = [
    makePromoBanner('秋季大促', '全场低至 5 折', '#8c2222', '#3a0e14'),
    makePromoBanner('周年庆典', 'GRAND OPENING', '#1d3b5c', '#0d1b2c'),
    makePromoBanner('名品新装', 'WINTER COLLECTION', '#59421c', '#241a0a'),
  ]
  for (let i = 0; i < 3; i++) {
    const bm = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 6.2), new THREE.MeshStandardNodeMaterial({ map: bTex[i], roughness: 0.72, side: THREE.DoubleSide }))
    bm.position.set(-7 + i * 7, 17.5, -4 + (i % 2) * 5)
    gA.add(bm)
    animated.push((t) => { bm.rotation.y = Math.sin(t * 0.45 + i * 1.7) * 0.08 })
  }

  const planterPool = makePool(new THREE.BoxGeometry(1.4, 0.75, 1.4), matWood, 12)
  const trunkPool = makePool(new THREE.CylinderGeometry(0.11, 0.14, 2.2, 8), matWood, 12)
  const frondPool = makePool(new THREE.ConeGeometry(0.95, 1.5, 7), new THREE.MeshStandardNodeMaterial({ color: 0x2f5a38, roughness: 0.65 }), 12)
  for (const [px, pz] of [[-9.5, -12], [9.5, -12], [-9.5, 12], [9.5, 12], [-9.5, 0], [9.5, 0]]) {
    planterPool.add({ pos: [px, 0.38, pz] })
    trunkPool.add({ pos: [px, 1.6, pz] })
    frondPool.add({ pos: [px, 2.9, pz] })
    world.addAABB(px - 0.75, 0, pz - 0.75, px + 0.75, 2.2, pz + 0.75, MASK_SOLID)
  }
  gA.add(planterPool.mesh, trunkPool.mesh, frondPool.mesh)

  addBox(gA, 4.8, 1.15, 5.2, 1.2, 2.3, 0.24, matDarkTrim, true)
  addSign(gA, makeDirectoryBoard(), 4.8, 1.35, 5.33, 1.05, 1.4, 0)

  const leatherMat = new THREE.MeshStandardNodeMaterial({ color: 0x3b2a24, roughness: 0.42, metalness: 0.08 })
  addBox(gA, 0, 0.35, 13.0, 0.95, 0.55, 1.15, leatherMat, true)
  addBox(gA, 0, 0.92, 13.45, 0.92, 1.05, 0.25, leatherMat, false)
  addBox(gA, -0.48, 0.62, 13.0, 0.16, 0.48, 1.05, leatherMat, false)
  addBox(gA, 0.48, 0.62, 13.0, 0.16, 0.48, 1.05, leatherMat, false)

  const esc1 = new Escalator({ id: 'atrium-1-to-2', start: [-3.5, 0, 4], end: [-3.5, 4.6, -7.5], width: 1.5, speed: 0.76, stepCount: 28, stepMaterial: matSteel, frameMaterial: matDarkTrim, glassMaterial: matGlass })
  const esc1Down = new Escalator({ id: 'atrium-2-to-1', start: [-1.4, 0, 4], end: [-1.4, 4.6, -7.5], width: 1.5, speed: -0.76, stepCount: 28, stepMaterial: matSteel, frameMaterial: matDarkTrim, glassMaterial: matGlass })
  gA.add(esc1.group, esc1Down.group)
  escalators.push(esc1, esc1Down)

  addBox(gA, 17.85, 1.35, -14, 0.24, 2.7, 1.5, matShutter, false)
  addSign(gA, exitTex, 17.65, 3.05, -14, 1.1, 0.42, -Math.PI * 0.5)
  addInteract('atrium-exit', [17.2, 1.3, -14], 2.5, 'pEmergencyExit', () => onEvent('false-exit'), 'atrium')
  addInteract('main-door', [0, 1.4, -20.6], 3.4, 'pMainDoorLocked', () => onEvent('main-door'), 'atrium')

  addFluorescent(gA, 'atr-l1', -7, 4.4, -12, 3.2, 0, 'normal', 0xe2f2ff, 8, 22)
  addFluorescent(gA, 'atr-l2', 7, 4.4, -12, 3.2, 0, 'normal', 0xffe4bc, 8, 22)
  addFluorescent(gA, 'atr-l3', -7, 4.4, 8, 3.2, 0, 'normal', 0xffe4bc, 7, 22)
  addFluorescent(gA, 'atr-l4', 7, 4.4, 8, 3.2, 0, 'normal', 0xe2f2ff, 7, 22)
  addFluorescent(gA, 'atr-top', 0, 18.0, 0, 6.0, 0, 'normal', 0xc9e4f5, 16, 40)

  const crowdGroup = new THREE.Group()
  crowdGroup.visible = false
  const crowdMat = new THREE.MeshStandardNodeMaterial({ color: 0x15181e, roughness: 0.9 })
  const crowdBodies = makePool(new THREE.CylinderGeometry(0.18, 0.22, 1.38, 8), crowdMat, 80)
  const crowdHeads = makePool(new THREE.SphereGeometry(0.13, 8, 8), crowdMat, 80)
  for (let i = 0; i < 72; i++) {
    const row = Math.floor(i / 12)
    const col = i % 12
    const cx = -7.2 + col * 1.32 + Math.sin(i * 3.1) * 0.25
    const cz = -24.5 - row * 1.45 + Math.cos(i * 2.7) * 0.22
    const h = 0.92 + ((i * 37) % 15) * 0.014
    crowdBodies.add({ pos: [cx, 0.69 * h, cz], scale: [1, h, 1] })
    crowdHeads.add({ pos: [cx, 1.52 * h, cz] })
  }
  crowdGroup.add(crowdBodies.mesh, crowdHeads.mesh)
  const outsideFloor = new THREE.Mesh(new THREE.PlaneGeometry(36, 24), matTerrazzo)
  outsideFloor.rotation.x = -Math.PI * 0.5
  outsideFloor.position.set(0, -0.02, -34)
  crowdGroup.add(outsideFloor)
  gA.add(crowdGroup)

  // WING 2: FASHION DISTRICT
  const wFashion = makeWing('fashion', 4.6, [27, 4.6, 0], { minX: 23, maxX: 65, minZ: -11, maxZ: 11, minY: 4, maxY: 10 })
  const gF = wFashion.group
  const fY = 4.6
  addBox(gF, 44, fY - 0.15, 0, 42, 0.3, 18, matMarble, false)
  addBox(gF, 44, fY + 4.3, 0, 42, 0.3, 18, matPlaster, false)
  addBox(gF, 23.5, fY + 2.1, 0, 1, 4.4, 18, matPlaster, true)
  addBox(gF, 64.5, fY + 2.1, 0, 1, 4.4, 18, matPlaster, true)
  addBox(gF, 44, fY + 2.1, -8.8, 42, 4.4, 0.8, matWood, true)
  addBox(gF, 44, fY + 2.1, 8.8, 42, 4.4, 0.8, matWood, true)
  addBox(gF, 44, fY + 1.8, -5.6, 38, 3.6, 0.12, matGlass, true)
  addBox(gF, 44, fY + 1.8, 5.6, 38, 3.6, 0.12, matGlass, true)

  for (let i = 0; i < 4; i++) {
    const x = 30 + i * 9
    addSign(gF, brandTex[i % brandTex.length], x, fY + 3.65, -5.5, 4.8, 1.0, 0)
    addSign(gF, brandTex[(i + 3) % brandTex.length], x, fY + 3.65, 5.5, 4.8, 1.0, Math.PI)
    addFluorescent(gF, `fash-l${i}`, x, fY + 4.05, 0, 2.4, 0, 'normal', i % 2 === 0 ? 0xffe4bc : 0xdef2ff, 6.5, 14)
  }

  const fashionMannequins = []
  const mSpots = [
    { start: [31, fY, -7.1], shift: [33, fY, -2.2], pose: 0, outfit: 0 },
    { start: [38, fY, 7.1], shift: [39.5, fY, 2.1], pose: 1, outfit: 1 },
    { start: [45, fY, -7.1], shift: [46.5, fY, -1.8], pose: 2, outfit: 2 },
    { start: [52, fY, 7.1], shift: [51.5, fY, 1.7], pose: 3, outfit: 3 },
    { start: [57, fY, -7.1], shift: [56.2, fY, -0.9], pose: 3, outfit: 4 },
    { start: [42, fY, 7.1], shift: [36.0, fY, 0.2], pose: 2, outfit: 5 },
  ]
  mSpots.forEach((sp, idx) => {
    const m = mannequins.create(sp.pose, sp.outfit)
    m.position.set(...sp.start)
    m.rotation.y = sp.start[2] < 0 ? 0 : Math.PI
    gF.add(m)
    fashionMannequins.push({ mesh: m, spec: sp, shifted: false })
    watcher.register({
      id: `fash-man-${idx}`,
      position: m.position,
      unwatchedDelay: 0.45,
      maxDistance: 24,
      minDistance: 2.6,
      onUnwatched: () => {
        if (!fashionMannequins[idx].shifted) {
          fashionMannequins[idx].shifted = true
          m.position.set(...sp.shift)
          m.lookAt(camera.position.x, fY, camera.position.z)
          sfx.play('ui_locked', { gain: 0.14, rate: 0.65, wet: 0.5 })
          const extra = mannequins.create((idx + 2) % 4, (idx + 3) % 6)
          extra.position.set(sp.shift[0] - 2.4, fY, -sp.shift[2] * 0.85)
          extra.lookAt(camera.position.x, fY, camera.position.z)
          gF.add(extra)
        } else {
          m.lookAt(camera.position.x, fY, camera.position.z)
        }
      },
    })
  })

  addBox(gF, 63.8, fY + 1.35, 0, 0.24, 2.7, 2.2, matDarkTrim, false)
  addSign(gF, makeStoreSign('3F 美食广场', 'FOOD COURT  ▲', '#221512', '#fff0d4', '#e5a04d'), 63.6, fY + 3.25, 0, 3.6, 0.9, -Math.PI * 0.5)
  addInteract('to-foodcourt', [62.8, fY + 1.3, 0], 2.8, 'pEmergencyExit', () => onEvent('enter-foodcourt'), 'fashion')

  // WING 3: FOOD COURT
  const wFood = makeWing('foodcourt', 9.2, [27, 9.2, 32], { minX: 23, maxX: 61, minZ: 17, maxZ: 47, minY: 8.5, maxY: 15 })
  const gFC = wFood.group
  const fcY = 9.2
  addBox(gFC, 42, fcY - 0.15, 32, 38, 0.3, 30, matTerrazzo, false)
  addBox(gFC, 42, fcY + 4.4, 32, 38, 0.3, 30, matPlaster, false)
  addBox(gFC, 23.5, fcY + 2.2, 32, 1, 4.5, 30, matPlaster, true)
  addBox(gFC, 60.5, fcY + 2.2, 32, 1, 4.5, 30, matPlaster, true)
  addBox(gFC, 42, fcY + 2.2, 17.5, 38, 4.5, 1, matWood, true)
  addBox(gFC, 42, fcY + 2.2, 46.5, 38, 4.5, 1, matPlaster, true)

  addBox(gFC, 42, fcY + 0.55, 20.4, 30, 1.1, 1.2, matWood, true)
  addSign(gFC, makeMenuBoard('宏图食街 · 现点热食', ['红烧牛肉面  ¥18', '港式叉烧饭  ¥22', '酸辣粉  ¥12', '瓦罐煨汤  ¥16']), 34, fcY + 3.0, 18.2, 5.4, 1.5, 0)
  addSign(gFC, makeMenuBoard('铁板烧 · 饮品吧', ['黑椒牛柳铁板  ¥28', '丝袜奶茶  ¥9', '照烧鸡排饭  ¥20', '鲜榨橙汁  ¥11']), 50, fcY + 3.0, 18.2, 5.4, 1.5, 0)

  const tblPool = makePool(new THREE.BoxGeometry(1.4, 0.08, 1.0), matWood, 20)
  const tblLegPool = makePool(new THREE.CylinderGeometry(0.08, 0.18, 0.74, 8), matSteel, 20)
  const chairPool = makePool(new THREE.BoxGeometry(0.42, 0.44, 0.42), new THREE.MeshStandardNodeMaterial({ color: 0x7c3329, roughness: 0.6 }), 48)
  const bowlPool = makePool(new THREE.CylinderGeometry(0.14, 0.09, 0.1, 10), new THREE.MeshStandardNodeMaterial({ color: 0xf4efe6, roughness: 0.2 }), 24)
  const steamOrigins = []
  for (let r = 0; r < 3; r++) {
    for (let c = 0; c < 4; c++) {
      const tx = 31 + c * 6.5
      const tz = 26 + r * 6.2
      tblPool.add({ pos: [tx, fcY + 0.75, tz] })
      tblLegPool.add({ pos: [tx, fcY + 0.37, tz] })
      chairPool.add({ pos: [tx - 0.85, fcY + 0.22, tz + 0.12], rot: [0, 0.35, 0] })
      chairPool.add({ pos: [tx + 0.88, fcY + 0.22, tz - 0.14], rot: [0, -0.42, 0] })
      bowlPool.add({ pos: [tx - 0.2, fcY + 0.84, tz] })
      bowlPool.add({ pos: [tx + 0.25, fcY + 0.84, tz + 0.15] })
      steamOrigins.push([tx - 0.2, fcY + 0.92, tz])
      world.addAABB(tx - 0.8, fcY, tz - 0.6, tx + 0.8, fcY + 1.0, tz + 0.6, MASK_SOLID)
    }
  }
  gFC.add(tblPool.mesh, tblLegPool.mesh, chairPool.mesh, bowlPool.mesh)

  const steam = new ParticlePool({ count: 96, size: 0.22, color: 0xefe7dc, opacity: 0.26 })
  gFC.add(steam.mesh)
  let steamTimer = 0
  animated.push((_t, dt) => {
    steamTimer += dt
    if (steamTimer > 0.08) {
      steamTimer = 0
      const o = steamOrigins[Math.floor(Math.random() * steamOrigins.length)]
      steam.emit(o[0], o[1], o[2], 1, 0.08, 0.38, 0.06, 1.8)
    }
    steam.update(dt, -0.04, 0.25)
  })

  addBox(gFC, 42, fcY + 2.2, 32, 1.4, 4.4, 1.4, matConcrete, true)
  const monCinemaPreview = new LiveMonitor({ width: 256, height: 144, fps: 12, fov: 60 })
  const { material: monFoodMat, time: monFoodTime } = createMonitorMaterial(monCinemaPreview, {
    scanlines: 0.22,
    staticAmount: 0.09,
    tint: [0.84, 0.98, 0.92],
    brightness: 1.35,
  })
  const foodScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.15, 0.68), monFoodMat)
  foodScreen.position.set(41.28, fcY + 1.85, 32)
  foodScreen.rotation.y = -Math.PI * 0.5
  gFC.add(foodScreen)
  monCinemaPreview.exclude(foodScreen)
  addInteract('food-tray', [37.5, fcY + 0.9, 32.2], 2.5, 'pFoodTray', () => onEvent('inspect-food'), 'foodcourt')
  addInteract('food-monitor', [41.0, fcY + 1.8, 32], 2.6, 'pMonitorFood', () => onEvent('inspect-food-monitor'), 'foodcourt')

  addFluorescent(gFC, 'fc-l1', 34, fcY + 4.1, 28, 3.0, 0, 'normal', 0xffdfad, 7.5, 18)
  addFluorescent(gFC, 'fc-l2', 49, fcY + 4.1, 28, 3.0, 0, 'normal', 0xffdfad, 7.5, 18)
  addFluorescent(gFC, 'fc-l3', 42, fcY + 4.1, 39, 3.0, 0, 'normal', 0xd8eef8, 6.5, 18)

  addBox(gFC, 59.8, fcY + 1.35, 38, 0.24, 2.7, 2.2, matDarkTrim, false)
  addSign(gFC, makeStoreSign('4F 巨幕影院', 'IMAX CINEMA HALL 4 ▶', '#160d12', '#f7d7d7', '#d95d52'), 59.6, fcY + 3.25, 38, 3.8, 0.9, -Math.PI * 0.5)
  addInteract('to-cinema', [58.8, fcY + 1.3, 38], 2.8, 'pCinemaSwitch', () => onEvent('enter-cinema'), 'foodcourt')

  // WING 4: IMAX CINEMA
  const wCinema = makeWing('cinema', 13.8, [0, 13.8, 62], { minX: -17, maxX: 17, minZ: 35, maxZ: 67, minY: 13, maxY: 24 })
  const gC = wCinema.group
  const cY = 13.8
  addBox(gC, 0, cY - 0.15, 51, 32, 0.3, 30, matCarpet, false)
  addBox(gC, 0, cY + 9.2, 51, 32, 0.3, 30, matDarkTrim, false)
  addBox(gC, -15.5, cY + 4.5, 51, 1, 9.2, 30, matDarkTrim, true)
  addBox(gC, 15.5, cY + 4.5, 51, 1, 9.2, 30, matDarkTrim, true)
  addBox(gC, 0, cY + 4.5, 36.5, 32, 9.2, 1, matDarkTrim, true)
  addBox(gC, 0, cY + 4.5, 65.5, 32, 9.2, 1, matDarkTrim, true)

  const seatMat = new THREE.MeshStandardNodeMaterial({ color: 0x6d141c, roughness: 0.85 })
  const seatBasePool = makePool(new THREE.BoxGeometry(0.68, 0.45, 0.58), seatMat, 96)
  const seatBackPool = makePool(new THREE.BoxGeometry(0.68, 0.82, 0.14), seatMat, 96)
  for (let row = 0; row < 6; row++) {
    const rz = 44 + row * 2.5
    for (let col = 0; col < 16; col++) {
      const rx = -10.5 + col * 1.4
      if (Math.abs(rx) < 1.9) continue
      seatBasePool.add({ pos: [rx, cY + 0.25, rz] })
      seatBackPool.add({ pos: [rx, cY + 0.72, rz + 0.24] })
    }
  }
  gC.add(seatBasePool.mesh, seatBackPool.mesh)

  const monCinemaLive = new LiveMonitor({ width: 512, height: 288, fps: 24, fov: 62 })
  const { material: imaxMat, time: imaxTime } = createMonitorMaterial(monCinemaLive, {
    scanlines: 0.08,
    staticAmount: 0.04,
    tint: [0.96, 0.98, 1.0],
    brightness: 1.45,
  })
  const imaxScreen = new THREE.Mesh(new THREE.PlaneGeometry(16, 8.2), imaxMat)
  imaxScreen.position.set(0, cY + 4.5, 37.2)
  gC.add(imaxScreen)
  monCinemaLive.exclude(imaxScreen)
  monCinemaPreview.exclude(imaxScreen)

  const playerGhost = mannequins.create(0, 0)
  playerGhost.position.set(0, cY, 54)
  gC.add(playerGhost)
  monCinemaLive.setPose([9.5, cY + 6.2, 61.5], [0, cY + 1.4, 48])
  monCinemaPreview.setPose([-9.5, cY + 6.2, 61.5], [0, cY + 1.4, 52])

  addFluorescent(gC, 'cin-l1', -12.5, cY + 3.2, 50, 1.2, 0, 'normal', 0xffaa7a, 9.0, 22)
  addFluorescent(gC, 'cin-l2', 12.5, cY + 3.2, 50, 1.2, 0, 'normal', 0xffaa7a, 9.0, 22)
  addFluorescent(gC, 'cin-l3', 0, cY + 5.8, 56, 2.2, 0, 'normal', 0xd8ecff, 11.0, 26)
  addFluorescent(gC, 'cin-scr', 0, cY + 5.6, 41.5, 4.5, 0, 'normal', 0xc2e4ff, 13.0, 28)

  addBox(gC, -14.8, cY + 1.35, 43, 0.24, 2.7, 2.0, matDarkTrim, false)
  addSign(gC, makeStoreSign('4F 西翼 儿童乐园', 'KIDS PLAYGROUND ▶', '#241e33', '#ffeaa7', '#74b9ff'), -14.6, cY + 3.25, 43, 3.8, 0.9, Math.PI * 0.5)
  addInteract('to-playground', [-13.8, cY + 1.3, 43], 2.8, 'pEmergencyExit', () => onEvent('enter-playground'), 'cinema')

  // WING 5: CHILDREN'S PLAYGROUND
  const wPlay = makeWing('playground', 13.8, [-27, 13.8, 49], { minX: -57, maxX: -23, minZ: 35, maxZ: 63, minY: 13, maxY: 20 })
  const gP = wPlay.group
  const pY = 13.8
  addBox(gP, -40, pY - 0.15, 49, 34, 0.3, 28, matTerrazzo, false)
  addBox(gP, -40, pY + 4.6, 49, 34, 0.3, 28, matPlaster, false)
  addBox(gP, -23.5, pY + 2.3, 49, 1, 4.7, 28, matPlaster, true)
  addBox(gP, -56.5, pY + 2.3, 49, 1, 4.7, 28, matPlaster, true)
  addBox(gP, -40, pY + 2.3, 35.5, 34, 4.7, 1, matPlaster, true)
  addBox(gP, -40, pY + 2.3, 62.5, 34, 4.7, 1, matPlaster, true)

  const carousel = new THREE.Group()
  carousel.position.set(-40, pY, 49)
  const pastelYellow = new THREE.MeshStandardNodeMaterial({ color: 0xe6c86e, roughness: 0.36 })
  const pastelPink = new THREE.MeshStandardNodeMaterial({ color: 0xc96b7c, roughness: 0.38 })
  const pastelBlue = new THREE.MeshStandardNodeMaterial({ color: 0x6296b8, roughness: 0.38 })
  const deck = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.32, 18), pastelBlue)
  deck.position.y = 0.16
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 3.6, 12), pastelYellow)
  pole.position.y = 1.9
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(3.7, 1.35, 16), pastelPink)
  canopy.position.y = 3.65
  carousel.add(deck, pole, canopy)

  const horses = []
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2
    const hGrp = new THREE.Group()
    hGrp.position.set(Math.cos(a) * 2.35, 1.1, Math.sin(a) * 2.35)
    hGrp.rotation.y = -a
    const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.8, 6), matSteel)
    rod.position.y = 0.6
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.45, 0.95), i % 2 === 0 ? pastelYellow : pastelPink)
    hGrp.add(rod, body)
    carousel.add(hGrp)
    horses.push(hGrp)
  }
  gP.add(carousel)
  world.addAABB(-43.5, pY, 45.5, -36.5, pY + 3.5, 52.5, MASK_SOLID)

  let ridesActive = false
  animated.push((t, dt) => {
    if (!ridesActive) return
    carousel.rotation.y += dt * 0.78
    horses.forEach((h, i) => { h.position.y = 1.15 + Math.sin(t * 2.6 + i * 1.1) * 0.22 })
  })

  const boothShutter = new THREE.Mesh(new THREE.BoxGeometry(4.2, 2.6, 0.18), matShutter)
  boothShutter.position.set(-40, pY + 1.3, 61.5)
  gP.add(boothShutter)
  const arcadeMan = mannequins.create(3, 1)
  arcadeMan.position.set(-40, pY, 61.9)
  arcadeMan.rotation.y = Math.PI
  gP.add(arcadeMan)

  addFluorescent(gP, 'play-l1', -33, pY + 4.3, 49, 2.6, 0, 'normal', 0xffd7b0, 7.0, 16)
  addFluorescent(gP, 'play-l2', -47, pY + 4.3, 49, 2.6, 0, 'fluorescent', 0xcbe8ff, 6.5, 16)

  addBox(gP, -55.8, pY + 1.35, 42, 0.24, 2.7, 2.0, matShutter, false)
  addSign(gP, makeStoreSign('B1 地下超市', 'UNDERGROUND MART ▼', '#122922', '#d7ffea', '#5ad19a'), -55.6, pY + 3.25, 42, 3.6, 0.9, Math.PI * 0.5)
  addInteract('to-supermarket', [-54.8, pY + 1.3, 42], 2.8, 'pToSupermarket', () => onEvent('enter-supermarket'), 'playground')

  // WING 6: UNDERGROUND SUPERMARKET
  const wMarket = makeWing('supermarket', -5.0, [-40, -5.0, 9], { minX: -65, maxX: -15, minZ: -37, maxZ: 13, minY: -6, maxY: 0 })
  const gM = wMarket.group
  const mY = -5.0
  addBox(gM, -40, mY - 0.15, -12, 48, 0.3, 48, matTerrazzo, false)
  addBox(gM, -40, mY + 4.1, -12, 48, 0.3, 48, matConcrete, false)
  addBox(gM, -63.5, mY + 2.0, -12, 1, 4.2, 48, matConcrete, true)
  addBox(gM, -16.5, mY + 2.0, -12, 1, 4.2, 48, matConcrete, true)
  addBox(gM, -40, mY + 2.0, 11.5, 48, 4.2, 1, matConcrete, true)
  addBox(gM, -40, mY + 2.0, -35.5, 48, 4.2, 1, matConcrete, true)

  const shelfPool = makePool(new THREE.BoxGeometry(1.1, 2.35, 34), matSteel, 12)
  const prodRed = makePool(new THREE.BoxGeometry(0.24, 0.32, 0.28), new THREE.MeshStandardNodeMaterial({ color: 0xb8382c, roughness: 0.45 }), 520)
  const prodBlue = makePool(new THREE.BoxGeometry(0.22, 0.36, 0.24), new THREE.MeshStandardNodeMaterial({ color: 0x2c689c, roughness: 0.42 }), 520)
  const prodGold = makePool(new THREE.BoxGeometry(0.26, 0.28, 0.26), new THREE.MeshStandardNodeMaterial({ color: 0xd4a438, roughness: 0.48 }), 520)
  const prodPools = [prodRed, prodBlue, prodGold]

  const aisleXs = [-58, -53, -48, -43, -37, -32, -27, -22]
  aisleXs.forEach((ax, ai) => {
    shelfPool.add({ pos: [ax, mY + 1.18, -12] })
    world.addAABB(ax - 0.6, mY, -29, ax + 0.6, mY + 2.4, 5, MASK_SOLID)
    for (let z = -27; z <= 3; z += 1.6) {
      for (let tier = 0; tier < 3; tier++) {
        const py = mY + 0.55 + tier * 0.64
        const p = prodPools[(ai + tier + Math.abs(Math.round(z))) % 3]
        p.add({ pos: [ax - 0.58, py, z] })
        p.add({ pos: [ax + 0.58, py, z + 0.4] })
      }
    }
  })
  gM.add(shelfPool.mesh, prodRed.mesh, prodBlue.mesh, prodGold.mesh)

  addFluorescent(gM, 'mkt-1', -40, mY + 3.85, 4, 3.0, Math.PI * 0.5, 'normal', 0xe2f7ff, 7.0, 16)
  addFluorescent(gM, 'mkt-2', -40, mY + 3.85, -6, 3.0, Math.PI * 0.5, 'fluorescent', 0xd5f2ff, 7.0, 16)
  addFluorescent(gM, 'mkt-3', -40, mY + 3.85, -16, 3.0, Math.PI * 0.5, 'flicker_a', 0xd5f2ff, 6.5, 16)
  addFluorescent(gM, 'mkt-4', -40, mY + 3.85, -26, 3.0, Math.PI * 0.5, 'flicker_b', 0xc9ecff, 6.0, 16)

  const marketEndMan = mannequins.create(3, 4)
  marketEndMan.position.set(-40, mY, -31)
  marketEndMan.visible = false
  gM.add(marketEndMan)

  loops.add({
    id: 'supermarket-aisle',
    min: [-42.5, mY - 0.5, -25],
    max: [-37.5, mY + 3.5, -23],
    offset: [0, 0, 16],
    direction: [0, 0, -1],
    maxLoops: 2,
    onLoop: (count) => {
      sfx.play('spark_arc', { gain: 0.25, wet: 0.4 })
      if (count >= 1) marketEndMan.visible = true
      onEvent('market-loop', count)
    },
  })

  addBox(gM, -40, mY + 1.35, -34.8, 2.2, 2.7, 0.24, matShutter, false)
  addSign(gM, makeStoreSign('B2 地下停车场', 'PARKING GARAGE B2 ▼', '#222629', '#f7c948', '#f7c948'), -40, mY + 3.15, -34.6, 3.8, 0.9, 0)
  addInteract('to-parking', [-40, mY + 1.3, -33.6], 2.8, 'pToParking', () => onEvent('enter-parking'), 'supermarket')

  // WING 7: PARKING GARAGE
  const wPark = makeWing('parking', -10.0, [-40, -10.0, -47], { minX: -65, maxX: -15, minZ: -95, maxZ: -43, minY: -11, maxY: -5 })
  const gPK = wPark.group
  const pkY = -10.0
  addBox(gPK, -40, pkY - 0.15, -69, 48, 0.3, 52, matParking, false)
  addBox(gPK, -40, pkY + 3.7, -69, 48, 0.3, 52, matConcrete, false)
  addBox(gPK, -63.5, pkY + 1.8, -69, 1, 3.8, 52, matConcrete, true)
  addBox(gPK, -16.5, pkY + 1.8, -69, 1, 3.8, 52, matConcrete, true)
  addBox(gPK, -40, pkY + 1.8, -43.5, 48, 3.8, 1, matConcrete, true)
  addBox(gPK, -40, pkY + 1.8, -94.5, 48, 3.8, 1, matConcrete, true)

  const garPillarPool = makePool(new THREE.BoxGeometry(0.95, 3.7, 0.95), matConcrete, 24)
  const levelSequence = ['B2', 'B3', 'B4', 'B7', 'B12']
  const levelTextures = levelSequence.map((lv, i) => makeGaragePillarSign(lv, `A-0${i + 1}`, i >= 3 ? '#c94c42' : '#e0a92b'))
  const garSignMat = new THREE.MeshBasicNodeMaterial({ map: levelTextures[0], fog: false })

  for (let row = 0; row < 6; row++) {
    const pz = -50 - row * 7.5
    for (const px of [-52, -44, -36, -28]) {
      garPillarPool.add({ pos: [px, pkY + 1.85, pz] })
      world.addAABB(px - 0.55, pkY, pz - 0.55, px + 0.55, pkY + 3.6, pz + 0.55, MASK_SOLID)
      if (px === -44 || px === -36) {
        const pl = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.86), garSignMat)
        pl.position.set(px, pkY + 1.75, pz + 0.49)
        gPK.add(pl)
      }
    }
  }
  gPK.add(garPillarPool.mesh)

  const carMat = new THREE.MeshStandardNodeMaterial({ color: 0x262c33, roughness: 0.32, metalness: 0.55 })
  const carBodyPool = makePool(new THREE.BoxGeometry(1.9, 0.72, 4.3), carMat, 14)
  const carTopPool = makePool(new THREE.BoxGeometry(1.65, 0.55, 2.2), carMat, 14)
  for (let i = 0; i < 10; i++) {
    const cx = i % 2 === 0 ? -56 : -24
    const cz = -52 - Math.floor(i / 2) * 8.2
    carBodyPool.add({ pos: [cx, pkY + 0.52, cz] })
    carTopPool.add({ pos: [cx, pkY + 1.12, cz - 0.15] })
    world.addAABB(cx - 1.0, pkY, cz - 2.2, cx + 1.0, pkY + 1.5, cz + 2.2, MASK_SOLID)
  }
  gPK.add(carBodyPool.mesh, carTopPool.mesh)

  addFluorescent(gPK, 'pk-1', -40, pkY + 3.45, -52, 2.6, 0, 'normal', 0xffdc9a, 6.5, 16)
  addFluorescent(gPK, 'pk-2', -40, pkY + 3.45, -67, 2.6, 0, 'fluorescent', 0xd6efff, 6.5, 16)
  addFluorescent(gPK, 'pk-3', -40, pkY + 3.45, -82, 2.6, 0, 'flicker_a', 0xffdc9a, 6.5, 16)

  loops.add({
    id: 'parking-loop',
    min: [-44, pkY - 0.5, -84],
    max: [-36, pkY + 3.5, -81],
    offset: [0, 0, 28],
    direction: [0, 0, -1],
    maxLoops: 3,
    onLoop: (count) => {
      const idx = Math.min(levelTextures.length - 1, count + 1)
      garSignMat.map = levelTextures[idx]
      garSignMat.needsUpdate = true
      sfx.play('shutter_slam', { gain: 0.3, wet: 0.65 })
      onEvent('parking-loop', count, levelSequence[idx])
    },
  })

  addBox(gPK, -40, pkY + 1.35, -93.8, 2.4, 2.7, 0.24, matSteel, false)
  addSign(gPK, makeStoreSign('5F 物业控制室', 'MANAGEMENT ELEVATOR ▲', '#1c1f24', '#e5b869', '#e5b869'), -40, pkY + 3.05, -93.6, 3.6, 0.78, 0)
  addInteract('to-office', [-40, pkY + 1.3, -92.6], 2.8, 'pToOffice', () => onEvent('enter-office'), 'parking')

  // WING 8: MANAGEMENT OFFICE
  const wOffice = makeWing('office', 18.4, [0, 18.4, -35], { minX: -13, maxX: 13, minZ: -53, maxZ: -31, minY: 17.5, maxY: 23 })
  const gO = wOffice.group
  const oY = 18.4
  addBox(gO, 0, oY - 0.15, -42, 24, 0.3, 20, matConcrete, false)
  addBox(gO, 0, oY + 3.8, -42, 24, 0.3, 20, matConcrete, false)
  addBox(gO, -11.5, oY + 1.9, -42, 1, 3.9, 20, matPlaster, true)
  addBox(gO, 11.5, oY + 1.9, -42, 1, 3.9, 20, matPlaster, true)
  addBox(gO, 0, oY + 1.9, -51.5, 24, 3.9, 1, matPlaster, true)
  addBox(gO, 0, oY + 1.9, -32.5, 24, 3.9, 1, matPlaster, true)

  addBox(gO, 0, oY + 0.45, -46.5, 7.6, 0.9, 1.3, matWood, true)
  const ledgerMesh = addBox(gO, -1.6, oY + 0.94, -46.4, 0.46, 0.06, 0.34, new THREE.MeshStandardNodeMaterial({ color: 0x7c2520, roughness: 0.6 }), false)
  ledgerMesh.rotation.y = 0.18

  addBox(gO, 2.6, oY + 1.15, -46.4, 0.55, 0.45, 0.4, matDarkTrim, false)
  const overrideLight = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), matRedGlow)
  overrideLight.position.set(2.6, oY + 1.44, -46.4)
  gO.add(overrideLight)

  const monAtrium = new LiveMonitor({ width: 256, height: 144, fps: 10, fov: 64 })
  monAtrium.setPose([-11, 8.5, -14], [0, 1.6, 6])
  const monFashion = new LiveMonitor({ width: 256, height: 144, fps: 10, fov: 62 })
  monFashion.setPose([28, fY + 3.4, 0], [52, fY + 1.3, 0])
  const monMarket = new LiveMonitor({ width: 256, height: 144, fps: 10, fov: 62 })
  monMarket.setPose([-40, mY + 3.2, 6], [-40, mY + 1.2, -24])

  const cctvMonitors = [monAtrium, monFashion, monMarket, monCinemaLive]
  const cctvTimeUniforms = [monFoodTime, imaxTime]
  cctvMonitors.forEach((mon, i) => {
    const { material, time } = createMonitorMaterial(mon, {
      scanlines: 0.22,
      staticAmount: 0.08,
      tint: [0.85, 0.97, 0.92],
      brightness: 1.3,
    })
    cctvTimeUniforms.push(time)
    const scr = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.25), material)
    scr.position.set(-3.45 + i * 2.3, oY + 2.15, -50.85)
    gO.add(scr)
    mon.exclude(scr)
  })

  addFluorescent(gO, 'off-1', 0, oY + 3.55, -44, 2.4, 0, 'normal', 0xffe4b8, 7.5, 16)
  addFluorescent(gO, 'off-2', 0, oY + 3.55, -37, 2.4, 0, 'normal', 0xd6eef8, 6.0, 16)

  addInteract('office-logbook', [-1.6, oY + 1.0, -46.2], 2.4, 'pLogbook', () => onEvent('read-logbook'), 'office')
  addInteract('office-override', [2.6, oY + 1.2, -46.2], 2.4, 'pOverride', () => onEvent('pull-override'), 'office')

  addBox(gO, 0, oY + 1.35, -33.2, 2.2, 2.7, 0.24, matDarkTrim, false)
  addSign(gO, exitTex, 0, oY + 3.05, -33.35, 1.2, 0.46, Math.PI)
  addInteract('office-return', [0, oY + 1.3, -34.0], 2.6, 'pBackToAtrium', () => onEvent('return-atrium'), 'office')

  for (const p of allPools) p.cull([], true)

  let activeWingId = 'atrium'
  function setActiveWing(id) {
    activeWingId = id
    for (const w of wingList) w.group.visible = w.id === id
  }
  setActiveWing('atrium')

  const morningSun = new THREE.DirectionalLight(0xffdfb0, 0)
  morningSun.position.set(4, 18, -42)
  morningSun.target.position.set(0, 0, -4)
  scene.add(morningSun, morningSun.target)

  function setMorningMode(on) {
    crowdGroup.visible = on
    morningSun.intensity = on ? 6.5 : 0
    if (on) {
      for (let i = 0; i < 8; i++) {
        const bm = mannequins.create(i % 4, i % 6)
        bm.position.set(i % 2 === 0 ? -13.6 : 13.6, 4.6, -12 + Math.floor(i / 2) * 7)
        bm.lookAt(0, 1.5, -16)
        gA.add(bm)
      }
    }
  }

  function setDoorOpen(t) {
    const v = Math.max(0, Math.min(1, t))
    mainDoorLeft.position.x = -2.45 - v * 3.8
    mainDoorRight.position.x = 2.45 + v * 3.8
  }

  function setOverrideGreen() {
    overrideLight.material = new THREE.MeshBasicNodeMaterial({ color: 0x4cff88 })
  }

  function activatePlaygroundRides() {
    ridesActive = true
    boothShutter.position.y = pY + 2.35
  }

  let cctvRoundRobin = 0
  function update(dt, elapsed, renderer, playerPos, playerVel, poseHistory) {
    let onEscalator = false
    for (const esc of escalators) {
      if (activeWingId === 'atrium' && esc.update(dt, playerPos)) onEscalator = true
    }
    loops.update(dt, playerPos, playerVel)
    if (activeWingId === 'fashion') watcher.update(dt, camera, world)

    if (activeWingId === 'cinema') {
      const delayed = poseHistory.sample(elapsed, 1.8)
      if (delayed) {
        playerGhost.position.set(delayed.x, cY, delayed.z)
        playerGhost.rotation.y = delayed.yaw + Math.PI
      }
    } else if (activeWingId === 'foodcourt') {
      playerGhost.position.set(Math.sin(elapsed * 0.7) * 0.8, cY, 58 - ((elapsed * 1.4) % 16))
      playerGhost.rotation.y = Math.PI
    }

    for (const fn of animated) fn(elapsed, dt)
    lightRig.update(dt, elapsed, camera.position)
    for (const u of cctvTimeUniforms) u.value = elapsed

    if (activeWingId === 'atrium') reflection.render(renderer, scene, camera)

    if (activeWingId === 'cinema') {
      monCinemaLive.update(renderer, scene, dt)
    } else if (activeWingId === 'foodcourt') {
      wFood.group.visible = false
      wCinema.group.visible = true
      monCinemaPreview.update(renderer, scene, dt)
      wCinema.group.visible = false
      wFood.group.visible = true
    } else if (activeWingId === 'office') {
      const idx = cctvRoundRobin++ % 4
      const targetMon = cctvMonitors[idx]
      const srcWing = [wAtrium, wFashion, wMarket, wCinema][idx]
      wOffice.group.visible = false
      srcWing.group.visible = true
      targetMon.update(renderer, scene, dt)
      srcWing.group.visible = false
      wOffice.group.visible = true
    }

    return { onEscalator }
  }

  function heightAt(x, z, curY) {
    if (activeWingId === 'atrium') {
      for (const esc of escalators) {
        const h = esc.heightAt(x, z, curY)
        if (h !== null) return h
      }
      if (curY > 3.2 && (Math.abs(x) > 12.6 || Math.abs(z) > 16.4)) return 4.6
      return 0
    }
    return wings[activeWingId]?.floorY ?? 0
  }

  return {
    world,
    wings,
    lightRig,
    reflection,
    interactables,
    escalators,
    setActiveWing,
    getActiveWing: () => activeWingId,
    heightAt,
    setMorningMode,
    setDoorOpen,
    setOverrideGreen,
    activatePlaygroundRides,
    update,
    dispose() {
      reflection.dispose()
      monCinemaPreview.dispose()
      monCinemaLive.dispose()
      monAtrium.dispose()
      monFashion.dispose()
      monMarket.dispose()
      matLib.dispose()
    },
  }
}
