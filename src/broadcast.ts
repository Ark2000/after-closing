import * as T from 'three/webgpu'
import { Space, half, pi, hot, paper } from './space'
import { crowd } from './people'
import { exitDoor, palm } from './mall'
import type { ControllerState } from 'web-fps-engine'
const ash = 0x171716,
  red = 0x6b2020,
  brass = 0xa2814e

function actor() {
  const group = new T.Group(),
    head = new T.Group(),
    limbs: T.Group[] = []
  const body = new T.SphereGeometry(1, 14, 10)
  function part(root: T.Group, col: number, x: number, y: number, z: number, w: number, h: number, d: number) {
    const mesh = new T.Mesh(body, new T.MeshStandardMaterial({ color: col }))
    mesh.scale.set(w, h, d)
    mesh.position.set(x, y, z)
    root.add(mesh)
  }
  const coat = 0x973b32,
    cloth = 0x222731,
    skin = 0xd7b798
  part(group, coat, 0, 1.16, 0, 0.231, 0.367, 0.16)
  part(group, cloth, 0, 0.92, 0, 0.203, 0.137, 0.15)
  head.position.y = 1.51
  group.add(head)
  part(head, skin, 0, 0.084, 0, 0.099, 0.138, 0.113)
  part(head, 0x1c1716, 0, 0.146, 0.027, 0.116, 0.104, 0.115)
  part(head, 0x1c1716, 0, 0.035, 0.09, 0.124, 0.143, 0.076)
  part(head, skin, 0, -0.048, 0, 0.069, 0.127, 0.078)
  for (const side of [-1, 1])
    for (const arm of [false, true]) {
      const limb = new T.Group()
      limbs.push(limb)
      group.add(limb)
      limb.position.set(side * (arm ? 0.218 : 0.105), arm ? 1.36 : 0.93, 0)
      if (arm) {
        part(limb, coat, 0, -0.25, 0, 0.079, 0.325, 0.087)
        part(limb, skin, 0, -0.596, 0, 0.041, 0.1, 0.06)
      } else {
        part(limb, cloth, 0, -0.4, 0, 0.088, 0.462, 0.107)
        part(limb, 0x191715, 0, -0.866, -0.042, 0.09, 0.065, 0.147)
      }
    }
  return {
    group,
    move(x: number, z: number, yaw: number, pitch: number, pace: number, amount: number) {
      group.position.set(x, 0.025 + Math.abs(Math.sin(pace)) * 0.033 * amount, z)
      group.rotation.y = yaw
      head.rotation.x = pitch
      for (let i = 0; i < 4; i++) limbs[i].rotation.x = (i === 0 || i === 3 ? 1 : -1) * Math.sin(pace) * 0.48 * amount
    },
  }
}

// The food-court monitor renders an inaccessible garage set. In the auditorium
// the second camera films the active world, with the actor hidden in the main pass.
export function broadcast(s: Space, cinema: boolean) {
  const person = actor(),
    stage = cinema ? s.scene : new T.Scene()
  const cam = new T.PerspectiveCamera(cinema ? 52 : 47, 16 / 9, 0.1, 80)
  const rt = new T.RenderTarget(cinema ? 896 : 512, cinema ? 504 : 288, { type: T.HalfFloatType })
  const screen = new T.Mesh(
    new T.PlaneGeometry(cinema ? 14 : 2.04, cinema ? 7.875 : 1.15),
    new T.MeshBasicMaterial({
      map: rt.texture,
      color: hot(cinema ? 0xd6eaff : 0xbbe5db, cinema ? 2 : 1.3),
      fog: false,
    }),
  )
  // The render target and the upright billboard have opposite vertical origins.
  const texcoords = screen.geometry.getAttribute('uv')
  for (let i = 0; i < texcoords.count; i++) texcoords.setY(i, 1 - texcoords.getY(i))
  let active: T.Group | T.Scene = s.root
  if (cinema) {
    s.put(screen, 0, 5.28, -14.82)
  } else {
    const future = new Space(stage, 16, 30, 0, true)
    active = future.root
    future.floor(2, 0)
    future.box(0, 3.72, 0, 16, 0.18, 30, 0x373733)
    future.box(0, 1.88, -14.86, 16, 3.76, 0.25, 0x736c65)
    for (let i = -2; i < 3; i++)
      for (const a of [-1, 1]) {
        future.box(a * 2.53, 1.86, i * 5, 1.08, 3.72, 1.08, 0xb9b4a2)
        future.box(a * 2.53, 1.54, i * 5, 1.1, 1.1, 1.1, 0xb64d24)
        future.sign('B347', a * 2.53, 1.69, i * 5 + 0.559, 1, 0.49, '#803820', '#ece9c1')
        future.box(a * 1.79, 0.013, i * 5, 0.093, 0.02, 4.94, 0xf0ce8a)
        future.box(a * 1.45, 3.61, i * 5, 0.19, 0.07, 2, hot(0xe4fff5, 3), future.glow)
      }
    future.finish()
    s.cleanup.push(() => future.dispose())
    cam.position.set(-1.74, 3.14, 6.8)
    cam.lookAt(0, 1.04, 1.2)
    s.box(0, 1.26, -9, 2.32, 2.52, 0.49, 0x2c3330, s.metal)
    s.box(0, 0.12, -9, 2.52, 0.24, 0.77, 0x404b45)
    s.wall(0, -9, 2.32, 0.62)
    s.sign('保 安 室    /    CAM   07', 0, 2.27, -8.743, 2.1, 0.25, '#242625', '#f8e8d4')
    s.sign('B3   车库      03:47:16', 0, 0.756, -8.743, 2.1, 0.22, '#122222', '#9fdec1')
    s.put(screen, 0, 1.52, -8.735)
    s.bulb(0.97, 0.45, -8.744, 0.062, 0.062, 0.04, hot(0xff2212))
  }
  active.add(person.group)
  person.group.visible = false
  s.cleanup.push(() => rt.dispose())
  let stamp = -1
  return (renderer: T.WebGPURenderer, t: number, p: ControllerState) => {
    if (Math.floor(t * (cinema ? 24 : 12)) === stamp) return
    stamp = Math.floor(t * (cinema ? 24 : 12))
    if (cinema) {
      person.move(p.x, p.z, p.yaw, p.pitch, p.pace * 0.79, p.bob)
      cam.position.set(p.x * 0.64 - 1.7, 3.22, p.z - 5.1)
      cam.lookAt(p.x * 0.93, 0.95, p.z)
    } else person.move(0.57 * Math.sin(t * 0.85), 4.6 - ((t * 1.46) % 11), 0.11, 0, t * 4, 1)
    const prev = renderer.getRenderTarget()
    try {
      screen.visible = false
      person.group.visible = true
      renderer.setRenderTarget(rt)
      renderer.render(stage, cam)
    } finally {
      renderer.setRenderTarget(prev)
      person.group.visible = false
      screen.visible = true
    }
  }
}
export function theater(s: Space) {
  s.light.intensity = 0.44
  s.sun.intensity = 0.26
  s.floor(1, 0)
  s.scene.fog = new T.FogExp2(0x121526, 0.02)
  s.box(0, 11.1, 0, 26, 0.27, 32, ash)
  for (const a of [-1, 1]) {
    s.box(0, 5.5, 16 * a, 26, 11, 0.22, ash)
    s.box(13 * a, 5.5, 0, 0.17, 11, 32, ash)
    for (let i = 0; i < 38; i++) {
      s.cyl(a * (7.2 + i * 0.157), 5.5, -14.86 + 0.13 * Math.sin(i * 1.43), 0.26, 11, red)
      s.box(a * 12.8, 5.5, 15.6 - i * 0.835, 0.16, 10.8, 0.756, i % 2 ? 0x451d23 : 0x2c2024)
    }
    for (let i = 0; i < 7; i++) {
      const z = i * 4.3 - 12.9
      s.box(a * 12.62, 4.3, z, 0.22, 1.08, 0.23, hot(0xff9762, 2.1), s.glow)
      s.box(a * 12.62, 4.3, z, 0.28, 0.84, 0.26, brass, s.metal)
    }
  }
  s.box(0, 5.27, -15, 14.6, 8.34, 0.24, 0x050505)
  s.sign('I M A X     ·     4   号   厅', 0, 0.92, -14.71, 4.64, 0.64, '#090a0b', '#7ab1d7')
  for (let i = 0; i < 12; i++) {
    const z = -5.6 + i * 1.47
    for (const side of [-1, 1]) {
      s.wall(side * 5.32, z, 8.1, 0.99, 1.36)
      for (let k = 0; k < 10; k++) {
        const x = (1.73 + k * 0.81) * side
        const c = i === 3 && k === 0 && side === -1 ? 0xd37e38 : 0x85202b
        s.box(x, 0.49, z, 0.712, 0.19, 0.69, c)
        s.box(x, 0.91, z + 0.29, 0.736, 0.92, 0.196, c, s.satin, 0, 0.13)
        s.bulb(x, 1.32, z + 0.34, 0.727, 0.212, 0.24, c, s.satin)
        s.box(x, 0.27, z, 0.45, 0.52, 0.43, ash)
        for (const a of [-1, 1]) s.box(x + 0.358 * a, 0.697, z, 0.086, 0.167, 0.746, ash)
        s.box(x, 0.963, z + 0.419, 0.154, 0.089, 0.013, brass, s.metal)
      }
      s.box(side * 1.31, 0.054, z, 0.097, 0.09, 0.69, hot(0xff8e33, 1.69), s.glow)
    }
    s.box(0, 10.9, z, 26, 0.06, 0.054, 0x343434)
  }
  s.sign('4 排  7 座', -1.73, 1.06, -0.759, 0.73, 0.174, '#ad5921', '#fff3c4')
  s.point(-1.67, 2.7, -1.12, 0xffcc8e, 4, 5)
  s.point(0, 4, -9, 0x91dcff, 24, 14)
  s.point(0, 3, 8, 0x7395e6, 12, 9)
  s.box(0, 6.64, 15.51, 1.03, 0.44, 0.55, 0x181817)
  s.bulb(0, 6.64, 15.19, 0.27, 0.27, 0.24, hot(0xcbfbff, 6))
  exitDoor(s, 10.37, -14.31, '6F  儿童乐园  ↑')
  return broadcast(s, true)
}

export function dawn(s: Space) {
  s.floor(0, 0.56)
  s.scene.fog = new T.FogExp2(0xffe3b6, 0.032)
  s.scene.background = new T.Color().setRGB(5, 3.74, 2.23)
  s.light.color.setHex(0xfff0d3)
  s.light.intensity = 1.48
  s.sun.intensity = 2.84
  s.sun.position.set(4, 5, -8)
  s.box(0, 6.24, 0, 30, 0.49, 26, 0xede1d2)
  s.box(0, 3, 12, 30, 6, 0.28, 0xc2af8b)
  const frames: T.Group[] = []
  for (const a of [-1, 1]) {
    s.box(a * 14.8, 3, 0, 0.3, 6, 26, 0xcfbea4)
    for (const z of [-5, 1, 8]) {
      s.cyl(a * 8, 3, z, 1.1, 6, 0xd2cbc0)
      s.cyl(a * 8, 0.24, z, 1.18, 0.48, brass, s.metal)
      s.wall(a * 8, z, 1.1, 1.1)
      palm(s, a * 6.74, z + 1, 0.85)
    }
    for (let i = 0; i < 6; i++) {
      const x = a * (2.19 + i * 2.28)
      s.box(x, 3, -7, 0.11, 6, 0.16, 0x443b2e, s.metal)
      s.box(x + a * 1.14, 2.2, -7, 2.19, 4.32, 0.04, 0x8b9e9c, s.glass)
      s.box(x + a * 1.14, 1.32, -6.94, 2.18, 0.16, 0.03, 0xa2321c)
    }
    const door = new T.Group()
    const add = (x: number, y: number, w: number, h: number, d: number, material: T.Material) => {
      const m = new T.Mesh(new T.BoxGeometry(w, h, d), material)
      m.position.set(x * a, y, 0)
      door.add(m)
    }
    const m = new T.MeshStandardMaterial({ color: 0x6e6152, roughness: 0.27, metalness: 0.64 })
    add(1.09, 2.15, 2.16, 4.29, 0.06, s.glass)
    add(0.039, 2.16, 0.076, 4.32, 0.12, m)
    add(1.06, 0.064, 2.15, 0.128, 0.14, m)
    add(1.09, 1.32, 2.15, 0.16, 0.075, new T.MeshStandardMaterial({ color: 0xa2321c }))
    add(0.276, 1.17, 0.056, 0.88, 0.194, m)
    frames.push(s.put(door, 0, 0, -7))
  }
  s.box(0, 4.43, -7, 30, 0.19, 0.22, 0x534738, s.metal)
  s.box(0, 3.93, -6.81, 5.07, 0.83, 0.37, ash)
  s.sign('金 海 广 场    JINHAI PLAZA', 0, 3.93, -6.61, 4.94, 0.76, '#201f1c', '#edd5a0', 'serif')
  s.box(0, 0.018, -4.21, 5.59, 0.025, 3.95, 0x721c17)
  s.plane(0, 0.036, -4.21, 4.42, 1.04, s.label('欢 迎 光 临   WELCOME', '#561613', '#f1d9a8'), 0, -half)
  s.wall(0, -7, 30, 0.22, 6)
  s.put(crowd(), 0, 0, -8.69)
  s.box(0, -0.16, -20, 90, 0.31, 30, 0xeedcc2)
  for (let i = 0; i < 27; i++) {
    const h = s.rng.range(4, 19)
    s.box(-42 + i * 3.1, h * 0.5, -34, 3.06, h, 6, 0x968979)
  }
  s.point(1.4, 3.28, -8.8, 0xffbe6f, 74, 17)
  return (t: number) => {
    frames[0].position.x = -t * 2.11
    frames[1].position.x = t * 2.11
  }
}
