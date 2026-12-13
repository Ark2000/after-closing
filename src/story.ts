import * as T from 'three/webgpu'
import { FirstPersonController, SightGate, clamp, ease, type MoveInput } from 'web-fps-engine'
import { Space, half, hot, paper, pi } from './space'
import { atrium, fashion, exitDoor, passage } from './mall'
import { dining } from './dining'
import { market, playground } from './market'
import { garage, office } from './basement'
import { theater, broadcast, dawn } from './broadcast'
import { mannequin, hands } from './people'
import { meal } from './props'
import type { Sound } from './sound'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

export const names = [
  '',
  '中央中庭',
  '时装街',
  '美食广场',
  '巨幕影厅',
  '星梦乐园',
  '地下超市',
  '地下车库',
  '管理处',
  '正门',
]
export const floors = ['', '1F', '2F', '3F', '4F', '6F', 'B1', 'B3', '00F', '1F']
const sizes = [
  [],
  [48, 60, 16.57],
  [14, 48, 21],
  [30, 34, 14],
  [26, 32, 14],
  [32, 36, 14],
  [44, 60, 23],
  [44, 60, 22],
  [14, 22, 8],
  [30, 24, 8],
]
const times = ['', '23:47', '23:49', '00:04', '00:17', '01:06', '02:31', '03:47', '04:06', '08:59']
interface Director {
  sound: Sound
  goal: (text: string) => void
  hint: (text: string, seconds?: number) => void
  page: (title: string, text: string, check?: string) => void
  next: (n: number) => void
  finish: () => void
  blink: () => void
  marker: (msg: string) => void
}
type Tick = (dt: number, t: number) => void
const WHITE = 0xe9e5d4
// A small 2008 feature phone. The keypad, trim and screen sit above the chair's armrest.
function telephone(s: Space) {
  const g = new T.Group()
  const map = paper(384, 470, (c) => {
    const fill = c.createLinearGradient(0, 0, 0, 470)
    fill.addColorStop(0, '#111d29')
    fill.addColorStop(1, '#426780')
    c.fillStyle = fill
    c.fillRect(0, 0, 384, 470)
    c.fillStyle = '#f4efd6'
    c.font = 'bold 31px Microsoft YaHei'
    c.fillText('×　无信号', 16, 44)
    c.strokeStyle = '#c4cbc7'
    c.lineWidth = 3
    c.strokeRect(298, 21, 62, 25)
    c.fillRect(362, 27, 5, 12)
    c.fillStyle = '#ee6843'
    c.fillRect(302, 25, 8, 17)
    c.textAlign = 'center'
    c.font = '98px Georgia'
    c.fillStyle = '#fffbec'
    c.fillText('23:47', 192, 223)
    c.font = '29px Microsoft YaHei'
    c.fillText('06 月 01 日　星期日', 192, 287)
    c.fillStyle = '#e6fff4'
    c.fillRect(8, 405, 368, 2)
    c.fillText('菜单　　　　　 通讯录', 192, 449)
  })
  const mat = new T.MeshStandardMaterial({ color: 0x394344, roughness: 0.21, metalness: 0.3 })
  const phone = new T.Mesh(new RoundedBoxGeometry(0.074, 0.15, 0.019, 3, 0.006), mat)
  g.add(phone)
  const front = new T.Mesh(new T.PlaneGeometry(0.061, 0.076), new T.MeshBasicMaterial({ map }))
  front.position.set(0, 0.026, 0.0097)
  g.add(front)
  const key = new T.BoxGeometry(0.016, 0.008, 0.004)
  const buttonMat = new T.MeshStandardMaterial({ color: 0x999e92, emissive: 0x263234, metalness: 0.32 })
  for (let i = 0; i < 12; i++) {
    const button = new T.Mesh(key, buttonMat)
    button.position.set(((i % 3) - 1) * 0.019, -0.025 - Math.floor(i / 3) * 0.012, 0.01)
    g.add(button)
  }
  const slit = new T.Mesh(key, mat)
  slit.position.set(0, 0.069, 0.0099)
  slit.scale.y = 0.37
  g.add(slit)
  s.box(-0.641, 0.853, 17.59, 0.178, 0.076, 0.203, 0x2e3433, s.metal, -0.31)
  s.box(-0.652, 0.898, 17.589, 0.123, 0.036, 0.094, 0x282522, s.satin, -0.64)
  g.position.set(-0.661, 0.967, 17.585)
  g.rotation.set(-0.62, -0.74, -0.036, 'YXZ')
  s.root.add(g)
  return g
}
function terminal(s: Space, x: number, z: number, sign: string, base = 0) {
  s.at(x, base, z, 0, () => {
    if (base === 0) {
      s.box(0, 0.45, 0, 0.93, 0.9, 0.59, 0x811d1a)
      s.box(0, 0.092, 0, 1, 0.18, 0.67, 0x292b29)
      s.box(0, 0.89, 0, 0.98, 0.11, 0.63, 0xb2b2a7, s.metal)
      s.sign('JINHAI', 0, 0.47, 0.299, 0.72, 0.16, '#742820', '#efd599', 'serif')
      s.shadow(0, 0, 1.84, 1.15)
      s.wall(0, 0, 1, 0.67, 1.62)
    }
    const h = base === 0 ? 0.93 : 0
    s.box(0, h + 0.15, 0, 0.19, 0.28, 0.21, 0xb2b2a7)
    s.box(0, h + 0.386, 0, 0.9, 0.56, 0.4, 0xbab49c)
    s.box(0, h + 0.39, 0.205, 0.81, 0.491, 0.046, 0x373b36)
    s.sign(sign, 0, h + 0.39, 0.232, 0.748, 0.444, '#081d1b', '#9eded5', '600', 0, 0.62)
    s.bulb(0.38, h + 0.135, 0.213, 0.024, 0.024, 0.025, hot(0x43ff8a))
    s.box(0, h + 0.067, 0.282, 0.57, 0.123, 0.152, 0x504d48)
    s.box(0, h + 0.079, 0.364, 0.39, 0.026, 0.018, 0x181818)
    s.box(0, h + 0.072, 0.417, 0.17, 0.01, 0.115, WHITE)
  })
}
export class Chapter {
  readonly s: Space
  readonly fps: FirstPersonController
  readonly events: Tick[] = []
  readonly gate = new SightGate()
  readonly slots = new Map<string, () => void>()
  readonly direction = new T.Vector3()
  age = 0
  phase = 0
  loops = 0
  freeze = false
  target = ''
  mark = new T.Vector3()
  private sayClock = 0.85
  private screen?: ReturnType<typeof broadcast>
  constructor(
    readonly n: number,
    scene: T.Scene,
    readonly cam: T.PerspectiveCamera,
    readonly ui: Director,
    quality: number,
    batch: boolean,
    readonly testing: boolean,
  ) {
    const [w, l, z] = sizes[n]
    const s = (this.s = new Space(scene, w, l, quality, batch))
    this.fps = new FirstPersonController(s.world, {
      walkSpeed: 2.65,
      sprintSpeed: 4.38,
      radius: 0.246,
      eye: 1.62,
      bobAmp: 0.012,
      fov: 65,
      sprintFov: 68,
      zoomFov: 38,
    })
    this.fps.restore([n === 1 ? -1.05 : 0, 0, z, n === 1 ? -0.155 : 0, n === 1 ? 0.105 : n === 4 ? 0.118 : 0])
    this.fps.applyCamera(cam)
    if (n === 1) this.lobby()
    if (n === 2) this.windows()
    if (n === 3) this.food()
    if (n === 4) this.movie()
    if (n === 5) this.fair()
    if (n === 6) this.groceries()
    if (n === 7) this.parking()
    if (n === 8) this.files()
    if (n === 9) this.morning()
    s.finish()
  }
  get title() {
    return (
      (this.n === 9 ? '终章' : '0' + this.n) +
      '　/　' +
      names[this.n] +
      '　　' +
      floors[this.n] +
      '　　' +
      times[this.n]
    )
  }
  get p() {
    return this.fps.state
  }
  private goal(text: string, x: number, z: number, y = 1.35) {
    this.target = text
    this.mark.set(x, y, z)
    if (!this.testing) this.ui.goal(text)
  }
  private use(id: string, x: number, y: number, z: number, label: string, run: () => void, r = 0.94, range = 2.72) {
    this.s.world.addUse({ x, y, z, id, r, range, meta: label })
    this.slots.set(id, run)
  }
  private door(x: number, z: number, next: number, requires = 1, label = '推开安全门') {
    this.use(
      'door',
      x,
      1.35,
      z + 0.27,
      label,
      () => {
        if (this.phase < requires) {
          this.ui.sound.effect('lock')
          this.ui.hint(this.target)
          return
        }
        this.ui.sound.effect('door')
        this.ui.next(next)
      },
      1.42,
      3.09,
    )
  }
  private lobby() {
    const move = atrium(this.s),
      p = this.p,
      u = this.ui
    telephone(this.s)
    const east = passage(this.s)
    if (!this.testing) this.freeze = true
    this.goal('试试扶梯右侧的东门', 7.8, 7.12)
    let boarded = -1,
      last = false
    const ride = () => {
      if (this.phase === 0) {
        u.hint('东门还亮着。先试试那扇门。')
        return
      }
      if (boarded < 0) {
        boarded = this.age
        this.freeze = true
        u.goal('扶梯正在上行')
        u.sound.effect('ding')
      }
    }
    this.use('ride', -1.06, 0.83, 8.6, '乘上扶梯', ride, 1.24, 2.9)
    this.use(
      'east',
      7.8,
      1.39,
      7.1,
      '推开东门',
      () => {
        u.sound.effect('door')
        u.blink()
        this.phase = -1
        this.loops = 0
        east.toggle(true)
        east.shift(0)
        this.fps.restore([0, 40, 11.4, 0, 0.036])
        this.goal('沿地面箭头走到通道尽头', 0, -15.49, 41.4)
      },
      1.59,
      3.3,
    )
    this.use(
      'return',
      0,
      41.36,
      -15.53,
      '穿过东门',
      () => {
        u.sound.effect('door')
        u.blink()
        this.phase = 1
        east.toggle(false)
        this.fps.restore([-1.06, 0, 15.33, 0, 0.063])
        u.hint('又回到了按摩椅旁。', 3)
        this.goal('搭乘绿灯扶梯前往二楼', -1.06, 8.95, 0.88)
      },
      1.59,
      3.3,
    )
    const plate = this.s.put(
      new T.Mesh(new T.PlaneGeometry(3.56, 0.71), this.s.label('2 F      时 装 街')),
      0,
      6.54,
      -6.036,
    )
    const anomaly = this.s.label('2 ½ F     陈 列 区', '#341818', '#fff1cc')
    let stand = 0
    this.events.push((dt, t) => {
      move(t)
      if (this.testing) return
      if (stand < 1) {
        stand = clamp((t - 2.4) / 1.34)
        const v = ease(stand)
        p.z = 17.89 - 1.32 * v
        p.eyeHeight = 1.17 + 0.45 * v
        p.pitch = -0.475 + 0.58 * v
        p.yaw = -0.74 + 0.585 * v
        if (v === 1) {
          this.freeze = false
          u.hint('我竟然在按摩椅上睡着了。手机也没信号。', 3.4)
        }
      }
      if (this.phase === -1 && p.z < -1 && this.loops < 2) {
        p.z += 8
        this.loops++
        east.shift(this.loops)
        u.sound.effect('lock')
        u.hint(this.loops === 1 ? '距离出口，二十四米。' : '每扇门都是东门。')
      }
      if (boarded >= 0) {
        const at = t - boarded
        const f = clamp((at - 0.48) / 6.4)
        p.yaw *= Math.exp(-dt * 4)
        p.pitch += (0.29 - f * 0.19 - p.pitch) * Math.min(1, dt * 3)
        p.x += (-1.06 - p.x) * Math.min(1, dt * 6)
        p.z += (8 - 9.8 * f - p.z) * Math.min(1, dt * 8)
        p.y = 4.9 * f
        if (f > 0.54 && !last) {
          plate.material = anomaly
          last = true
          u.sound.effect('chime')
          u.hint('商场导览上没有这一层。')
        }
        if (f >= 1) u.next(2)
      } else if (this.phase === 1 && Math.abs(p.x + 1.06) < 0.83 && p.z < 9.21 && p.z > 7.12) ride()
    })
  }
  private windows() {
    const s = this.s,
      p = this.p,
      u = this.ui,
      shutter = fashion(s)
    this.goal('检查左侧 VELA 卷帘前的模特', -3.42, 9)
    const model = s.put(mannequin(1), -3.42, 0, 9, 1.16)
    const id = s.wall(-3.42, 9, 0.44, 0.39, 1.78, undefined, true)
    let open = -1
    const clones = Array.from({ length: 7 }, (_, i) => {
      const a = s.put(mannequin(i), i % 2 ? -2.7 : 2.7, 0, 5.6 - i * 3.1, i % 2 ? 0.67 : -0.67)
      a.visible = false
      return a
    })
    this.use(
      'dress',
      -3.42,
      1.27,
      9,
      '翻看价签',
      () => {
        if (this.phase) return
        this.gate.ready('dress', 0, true, false)
        this.phase = 1
        u.sound.effect('click')
        u.hint('吊牌上印着我的名字。林秋，样品勿售。', 4)
        this.goal('背对模特，听卷帘响起', 0, -20)
        s.world.setUseEnabled('dress', false)
      },
      1.08,
      3,
    )
    this.door(0, -23.75, 3, 2)
    this.events.push((dt, t) => {
      const gate = this.gate
      gate.begin(this.cam)
      const seen = (o: T.Object3D) => gate.visible(o.position.x, 0.97, o.position.z, 1.08)
      const destSeen = gate.visible(-1.25, 0.94, 10.7, 1.08)
      if (this.testing) {
        shutter.scale.y = 0.2
        shutter.position.y = 2.87
        clones.forEach((a) => (a.visible = true))
        return
      }
      if (gate.ready('dress', dt, seen(model), destSeen, 0.37) && this.phase === 1) {
        open = t
        this.phase = 2
        u.sound.effect('shutter')
        s.world.setEnabled(id, false)
        model.position.set(-1.25, 0, 10.7)
        model.rotation.y = pi
        this.goal('穿过时装街，寻找美食广场', 0, -23.4)
        u.hint('背后传来卷帘声。')
      }
      if (open < 0) return
      const f = ease((t - open) / 1.93)
      shutter.scale.y = 1 - 0.93 * f
      shutter.position.y = 1.63 + 1.47 * f
      clones.forEach((a, i) => {
        if (
          !a.visible &&
          !seen(a) &&
          t - open > 0.27 * i &&
          Math.hypot(a.position.x - p.x, a.position.z - p.z) > 2.6
        ) {
          a.visible = true
          s.wall(a.position.x, a.position.z, 0.37, 0.37, 1.71, undefined, true)
        }
      })
      if (!seen(model) && Math.hypot(model.position.z - p.z, model.position.x - p.x) > 8 && p.z < 7) {
        const nz = p.z + 4.1
        if (!gate.visible(-0.69, 0.91, nz, 1.14)) {
          model.position.set(-0.69, 0, nz)
          u.sound.effect('distant')
        }
      }
      if (p.z < -7 && this.loops === 0) {
        p.z += 12
        this.loops++
        u.sound.effect('shutter')
        u.hint('刚才已经走过这块路牌了。')
      }
    })
  }
  private food() {
    const s = this.s,
      u = this.ui
    dining(s)
    this.screen = broadcast(s, false)
    exitDoor(s, 0, -16.8, '4F    巨 幕 影 厅')
    this.goal('找到大厅中央的 47 号桌', 0, 1, 0.98)
    s.put(meal(), 0, 0.78, 1)
    const haze = paper(64, 64, (g) => {
      const r = g.createRadialGradient(32, 32, 0, 32, 32, 32)
      r.addColorStop(0, '#fff9')
      r.addColorStop(1, '#fff0')
      g.fillStyle = r
      g.fillRect(0, 0, 64, 64)
    })
    const steam = Array.from({ length: 13 }, () =>
      s.put(new T.Sprite(new T.SpriteMaterial({ map: haze, transparent: true, depthWrite: false })), 0, 0, 0),
    )
    this.events.push((_, t) =>
      steam.forEach((o, i) => {
        const f = (t * 0.34 + i / 13) % 1
        o.position.set(
          -0.047 + Math.sin(9 * f + i * 0.8) * (0.047 + f * 0.061),
          0.91 + f * 0.57,
          1 + 0.037 * Math.sin(2 * i),
        )
        o.scale.set(0.088 + f * 0.16, 0.21 + f * 0.2, 1)
        o.material.opacity = Math.sin(f * pi) * 0.29
      }),
    )
    this.use(
      'bill',
      0,
      0.98,
      1.02,
      '查看热汤旁的小票',
      () => {
        this.phase = 1
        u.sound.effect('stamp')
        s.world.setUseEnabled('bill', false)
        u.page(
          '金海食坊　/　47 号桌',
          '牛肉面　一份　　　¥ 12.00\n就餐人　林秋　　　23:47\n\n赠票　四号厅《闭店之后》\n座位　4 排 7 座\n\n背面的字迹还没干。\n“别让保安看到你走到车库。”',
        )
        this.goal('查看前方的保安监视器', 0, -8.7)
      },
      0.83,
      2.74,
    )
    this.use(
      'tv',
      0,
      1.45,
      -8.67,
      '辨认画面中的人',
      () => {
        if (!this.phase) {
          u.hint('那是我的外套。先去看看 47 号桌。')
          return
        }
        this.phase = 2
        s.world.setUseEnabled('tv', false)
        u.sound.effect('ding')
        u.hint('03:47。那是四小时后的我。', 4)
        this.goal('绕过监视器，前往四楼影厅', 0, -16.54)
      },
      1.08,
      3.33,
    )
    this.door(0, -16.8, 4, 2)
  }
  private movie() {
    const s = this.s,
      u = this.ui
    this.screen = theater(s)
    this.goal('找到中间过道左侧亮着的 4 排 7 座', -1.73, -0.79, 1)
    let frame = -1
    this.use(
      'chair',
      -1.53,
      1.09,
      -0.89,
      '检票 · 4 排 7 座',
      () => {
        frame = this.age
        s.world.setUseEnabled('chair', false)
        u.sound.effect('stamp')
        this.goal('面向银幕，左右走动', 0, -14.6, 5)
        u.hint('镜头在跟着我。')
      },
      1.1,
      2.84,
    )
    let seen = 0
    this.events.push((dt, t) => {
      if (frame < 0 || this.phase) return
      if (this.p.moving && Math.cos(this.p.yaw) > 0.58) seen += dt
      if (seen > 0.8 || t - frame > 8) {
        this.phase = 1
        u.sound.effect('door')
        this.goal('从银幕右边离开', 10.37, -13.91)
      }
    })
    this.door(10.37, -14.31, 5)
  }
  private fair() {
    const s = this.s,
      u = this.ui,
      ride = playground(s)
    terminal(s, 0, 2.8, '自 助 取 票|347')
    exitDoor(s, 0, -17.8, 'B1   超 市    ↓')
    this.goal('靠近旋转木马前的取票机', 0, 3.04)
    const lamps = ride.children.at(-1) as T.Mesh
    let start = -1
    this.events.push((dt, t) => {
      if (start < 0 && (this.testing || this.p.z < 10.5 || t > 8)) {
        start = t
        if (!this.testing) u.sound.effect('ride')
      }
      lamps.visible = start >= 0
      if (start >= 0) {
        ride.tickMounts(t - start)
        ride.rotation.y = this.testing ? t * 0.55 : ride.rotation.y + dt * 0.55 * ease((t - start) / 2.6)
      }
    })
    this.use('ticket', 0, 1.32, 3.04, '取出腕带', () => {
      this.phase = 1
      u.sound.effect('stamp')
      s.world.setUseEnabled('ticket', false)
      u.page(
        '星梦乐园　/　认领凭条',
        '遗失物品　　林秋\n拾获地点　　一楼按摩椅\n保管期限　　至明早开店前\n\n腕带已经扣紧，内侧印着三位数字。\n\n3　4　7',
      )
      this.goal('绕过木马，在对面乘货梯下楼', 0, -17.38)
    })
    this.door(0, -17.8, 6, 1, '按下货梯按钮')
  }
  private groceries() {
    const s = this.s,
      p = this.p,
      u = this.ui,
      lamps = market(s)
    exitDoor(s, 0, -29.8, 'B3    停 车 场')
    terminal(s, 0, -24, '自 助 结 账|请扫描条码')
    this.goal('沿收银台标志走到自助机前', 0, -23.7)
    let outage = -10,
      called = false
    this.events.push((dt, t) => {
      if (p.z < -7 && this.loops < 2 && !this.testing) {
        this.loops++
        p.z += 12
        outage = t
        u.sound.effect('lock')
      }
      if (!this.testing && !called && (p.z < 5 || t > 10)) {
        called = true
        for (const id of ['one', 'two', 'many', 'thanks']) void u.sound.say(id)
      }
      const q = t - outage,
        brightness = q < 0.56 ? 0.085 : t % 6.7 < 0.19 ? 0.32 : 1
      lamps.color.setScalar(brightness)
      s.light.intensity = 0.62 * brightness
      s.sun.intensity = 0.53 * brightness
    })
    this.use('scan', 0, 1.35, -23.74, '扫描手腕上的条码', () => {
      this.phase = 1
      u.sound.effect('ding')
      s.world.setUseEnabled('scan', false)
      u.hint('商品 0347。收货地址，地下三层。', 4)
      this.goal('穿过收银台后的防火门', 0, -29.49)
    })
    this.door(0, -29.8, 7)
  }
  private parking() {
    const s = this.s,
      p = this.p,
      u = this.ui,
      signs = garage(s)
    exitDoor(s, 0, -29.7, '00F    商 场 管 理 处')
    this.goal('跟随地面箭头找出口，记住最初的楼层', 0, -29.38)
    const mats = ['B3', 'B34', 'B347'].map((v) => s.label(v, '#863624', '#f4deaf', '800', 1.48, 0.99))
    this.events.push(() => {
      if (!this.testing && p.z < -6 && this.loops < 2) {
        p.z += 16
        this.loops++
        u.sound.effect('distant')
        u.hint(this.loops === 1 ? '地下只有三层。' : '每一根柱子上都是我的编号。')
      }
      const v = this.testing ? Math.min(2, Math.floor(this.age * 0.53)) : this.loops
      for (const board of signs) board.material = mats[v]
    })
    this.use(
      'stairs',
      0,
      1.35,
      -29.4,
      '按下消防门对讲键',
      () => {
        u.sound.effect('ding')
        if (this.phase === 1) {
          u.next(8)
          return
        }
        u.page('车库门禁　/　楼层核验', '请按下你最初进入车库时看到的楼层。', 'B3')
      },
      1.4,
      3.1,
    )
  }
  private files() {
    const s = this.s,
      u = this.ui
    office(s)
    exitDoor(s, 0, -10.8, '1F   正 门    EXIT')
    terminal(s, 0, -3, '夜 班 登 记|等待员工编号', 0.78)
    this.goal('检查中央办公桌上的电脑', 0, -2.6)
    this.use(
      'pc',
      0,
      1.18,
      -2.59,
      '调取陈列档案',
      () => {
        if (this.phase === 0) {
          u.page('夜班登记　/　身份核验', '请输入腕带上的三位编号。\n提示在超市广播最后一次清点的人数里。', '347')
          return
        }
        this.readFile()
      },
      1.06,
      2.54,
    )
    this.door(0, -10.8, 9, 1, '乘员工电梯返回一楼')
  }
  answer(value: string) {
    if (this.n === 7 && value === 'B3') {
      this.phase = 1
      this.ui.sound.effect('door')
      this.ui.next(8)
      return
    }
    if (this.n === 8 && value === '347') {
      this.phase = 1
      this.ui.sound.effect('stamp')
      this.goal('绕过办公桌，从员工电梯离开', 0, -10.47)
      this.readFile()
    }
  }
  private readFile() {
    this.ui.page(
      '永久陈列档案　/　0347',
      '姓名　林秋　　　　入场时间　23:47\n原岗位　顾客　　　新岗位　一楼东门橱窗\n\n闭店后仍在场内的顾客，由管理处统一留用。\n夜间保留行走能力，以便自行返回指定位置。\n营业期间，请维持橱窗姿势。\n\n本次交接完成后，全馆共计 347 名员工。',
    )
  }
  private morning() {
    const s = this.s,
      u = this.ui,
      open = dawn(s)
    this.goal('穿过玻璃正门', 0, -6.8)
    const hand = hands()
    this.cam.add(hand)
    hand.visible = false
    s.cleanup.push(() => {
      hand.removeFromParent()
      hand.traverse((o) => {
        if (o instanceof T.Mesh) {
          o.geometry.dispose()
          o.material.dispose()
        }
      })
    })
    let end = -1,
      spoken = false,
      opened = false
    this.use(
      'glass',
      0,
      1.24,
      -6.8,
      '推开玻璃门',
      () => {
        if (end >= 0) return
        end = this.age
        this.freeze = true
        u.sound.effect('lock')
        u.hint('门还锁着。', 2.5)
        u.goal('')
      },
      2.08,
      3.22,
    )
    this.events.push((dt, t) => {
      if (end < 0) return
      const a = t - end,
        p = this.p
      if (a > 1.3 && !spoken) {
        spoken = true
        void u.sound.say('end')
      }
      const k = 1 - Math.exp(-dt * 3.9)
      p.x *= 1 - k
      p.z += (-4.39 - p.z) * k
      p.yaw -= Math.atan2(Math.sin(p.yaw), Math.cos(p.yaw)) * k
      const look = ease((a - 5.1) / 2.6) * (1 - ease((a - 11.4) / 2.4))
      p.pitch += (-0.73 * look - p.pitch) * k
      hand.visible = a > 5.8
      hand.position.y = -0.47 * (1 - ease((a - 5.8) / 2.5)) - 0.45 * ease((a - 11.4) / 2.34)
      hand.rotation.z = 0.023 * Math.cos(a * 1.42)
      if (a > 11.34 && !opened) {
        opened = true
        u.sound.effect('chime')
        u.sound.effect('door')
      }
      open(ease((a - 11.6) / 3))
      if (a > 15.7) u.finish()
    })
  }
  tick(dt: number, input: MoveInput, action: boolean) {
    this.age += dt
    const p = this.p
    if (!this.freeze) {
      this.fps.update(dt, input)
      if (p.step) this.ui.sound.effect('step')
    }
    this.fps.applyCamera(this.cam)
    this.sayClock -= dt
    if (this.sayClock <= 0 && this.n < 9) {
      this.sayClock = Infinity
      void this.ui.sound.say('c' + this.n)
    }
    for (const tick of this.events) tick(dt, this.age)
    this.fps.applyCamera(this.cam)
    this.ui.sound.update(dt, p.x, p.z, p.yaw)
    this.cam.getWorldDirection(this.direction)
    const use = this.freeze ? null : this.s.world.pick(this.cam.position, this.direction, undefined, 0)
    this.ui.marker(use ? String(use.meta) : '')
    if (action && use) this.slots.get(use.id)?.()
  }
  track(dt: number, k: number) {
    const n = this.n,
      p = this.p
    this.age = k * 6
    let x = 0,
      y = 1.64,
      z = sizes[n][2],
      yaw = 0,
      pitch = 0
    const a = Math.sin(k * pi),
      b = Math.sin(k * pi * 2)
    if (n === 1) {
      x = -8 + 16 * k
      z = 18 - 6 * a
      y += 10 * a
      yaw = 0.48 * b - 0.19
      pitch = 0.24 + 0.06 * b
    }
    if (n === 2) {
      z -= 38 * k
      yaw = 0.98 * b
    }
    if (n === 3) {
      z -= 28 * k
      x = 1.37 * a
      yaw = b * 1.31
      pitch = -0.12 * a
    }
    if (n === 4) {
      z -= 22 * k
      yaw = 0.39 * b
      pitch = 0.21
    }
    if (n === 5) {
      x = 5.65 * Math.sin(2 * pi * k)
      z = -2 + 6.92 * Math.cos(2 * pi * k)
      yaw = 2 * pi * k
      y = 2.28 + 0.6 * a
    }
    if (n === 6) {
      z -= 45 * k
      yaw = 1.26 * b
      y += 1.54 * a
    }
    if (n === 7) {
      z -= 48 * k
      yaw = 0.93 * b
      x = 1.19 * a
    }
    if (n === 8) {
      z -= 16 * k
      yaw = 1.49 * b
      x = -2 * ease(k * 2)
    }
    if (n === 9) {
      z -= 14 * k
      yaw = 0.37 * b
    }
    Object.assign(p, { x, y: 0, z, yaw, pitch, pace: k * 80, bob: 1 })
    this.cam.position.set(x, y, z)
    this.cam.rotation.set(pitch, yaw, 0, 'YXZ')
    this.cam.updateMatrixWorld()
    for (const tick of this.events) tick(dt, this.age)
  }
  feed(renderer: T.WebGPURenderer) {
    this.screen?.(renderer, this.age, this.p)
  }
}
