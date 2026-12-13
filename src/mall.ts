import * as T from 'three/webgpu'
import { Space, hot, paper, pi, half } from './space'
import { mannequin } from './people'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
const brands = [
  'V E L A',
  '星 光 珠 宝',
  'WAVES',
  '邻 家 茶 室',
  'M U S E',
  'MORROW',
  '百 丽 女 装',
  '晨 光 眼 镜',
  '永 兴 百 货',
  'SEASONS',
  '金 海 书 城',
  'LA RIVE',
  '青 木 家 居',
  'SONATA',
  '云 裳',
  'SILK ROAD',
  '素 · 锦',
  'A R C H',
]
const bronze = 0xb69a65,
  tint = 0x526260,
  dark = 0x24282b,
  ivory = 0xc1b8a7

export function palm(s: Space, x: number, z: number, scale = 1) {
  s.at(x, 0, z, 0, () => {
    const k = scale
    s.shadow(0, 0, 2.5 * k, 2 * k)
    s.cyl(0, 0.36 * k, 0, 0.88 * k, 0.72 * k, bronze, s.metal)
    for (const y of [0.06, 0.64, 0.72]) s.cyl(0, y * k, 0, 0.93 * k, 0.048 * k, 0xd0b37e, s.metal)
    s.cyl(0, 0.735 * k, 0, 0.81 * k, 0.03, 0x2f2417)
    for (let i = 0; i < 3; i++) {
      const a = i * 2.094,
        height = (i === 0 ? 2.67 : 1.8 + 0.25 * i) * k
      s.at(0.16 * k * Math.cos(a), 0, 0.16 * k * Math.sin(a), a, () => {
        s.cyl(0, (height + 0.73 * k) / 2, 0, 0.083 * k, height - 0.73 * k, 0x816041)
        for (let j = 0; j < 8; j++) {
          const slope = s.rng.range(-0.1, 1.1),
            len = s.rng.range(0.7, 1.25) * k
          s.at(0, height, 0, j * 2.4, () => {
            for (let l = 0; l < 8; l++) {
              const t = (l + 0.5) / 8,
                u = t * len,
                y = u * (slope - 0.8 * t)
              const col = s.rng.pick([0x49662c, 0x26452c, 0x46613b, 0x536d3d])
              s.box(0, y, u, 0.014, 0.014, 0.16 * k, col, s.satin, 0, -slope + t * 1.6)
              for (const side of [-1, 1])
                s.piece(
                  s.ball,
                  s.satin,
                  col,
                  side * (0.09 - 0.04 * t) * k,
                  y - 0.024 * k,
                  u + 0.068 * k,
                  0.052 * k,
                  0.022 * k,
                  (0.37 - 0.22 * t) * k,
                  side * 0.87,
                  0.17,
                )
            }
          })
        }
      })
    }
    s.wall(0, 0, 0.86 * k, 0.86 * k, 1)
  })
}
export function chair(s: Space, x: number, z: number) {
  const shape = new RoundedBoxGeometry(1, 1, 1, 3, 0.16)
  s.at(x, 0, z, pi, () => {
    s.shadow(0, 0, 1.88, 2.3)
    const pad = (x: number, y: number, z: number, w: number, h: number, d: number, col: number, pitch = 0) =>
      s.piece(shape, s.satin, col, x, y, z, w, h, d, 0, pitch)
    pad(0, 0.24, 0, 0.97, 0.47, 1.4, 0x241b17)
    pad(0, 0.52, 0.02, 0.72, 0.23, 0.72, 0x684235)
    pad(0, 0.94, -0.42, 0.98, 1.42, 0.46, 0x2b2323, -0.34)
    pad(0, 1, -0.18, 0.57, 1.19, 0.29, 0x59382c, -0.34)
    pad(0, 1.42, -0.26, 0.48, 0.28, 0.28, 0x82614e)
    for (const i of [-1, 1]) {
      pad(i * 0.46, 0.54, 0, 0.22, 0.51, 1.08, 0x412f28)
      pad(i * 0.46, 0.78, 0, 0.24, 0.1, 1.1, 0x78523f)
      pad(i * 0.36, 1.17, -0.22, 0.16, 0.83, 0.39, 0x674638, -0.38)
      pad(i * 0.21, 0.34, 0.58, 0.41, 0.58, 0.43, 0x51332b, -0.35)
      pad(i * 0.21, 0.37, 0.73, 0.22, 0.57, 0.22, 0x241918, -0.35)
    }
    s.box(0.46, 0.91, 0.16, 0.155, 0.18, 0.29, dark, s.metal, 0, -0.44)
    s.sign(' ¥ 5 ', 0.46, 0.99, 0.301, 0.15, 0.09, '#212e24', '#eaba65')
    s.wall(0, 0, 1.08, 1.49, 1.48)
  })
}
export function exitDoor(s: Space, x: number, z: number, label = '安 全 出 口    EXIT', width = 2.55) {
  s.at(x, 0, z, 0, () => {
    s.box(0, 1.44, 0, width + 0.17, 2.88, 0.15, 0x454943, s.metal)
    for (const a of [-1, 1]) {
      s.box(a * width * 0.25, 1.37, 0.11, width * 0.49, 2.72, 0.07, 0x315756)
      s.box(a * width * 0.25, 1.88, 0.164, 0.45, 0.69, 0.06, 0x8b978b, s.metal)
      s.box(a * width * 0.25, 1.88, 0.199, 0.38, 0.6, 0.017, 0x070e0f, s.glow)
      s.box(a * width * 0.25, 1, 0.2, width * 0.45, 0.12, 0.12, 0xb5afa2, s.metal)
      s.box(a * width * 0.25, 0.15, 0.16, width * 0.47, 0.29, 0.03, 0x788482, s.metal)
    }
    s.box(0, 2.99, 0, 1.95, 0.37, 0.18, dark)
    s.sign(label, 0, 2.99, 0.108, 1.89, 0.32, '#006449', '#e3ffdb', '600', 0, 0.79)
    s.box(0, 2.78, 0.092, width, 0.02, 0.02, hot(0x76ffc5), s.glow)
    s.wall(0, 0.11, width, 0.18)
    s.shadow(0, 0, 4, 1.2)
  })
}
function shop(s: Space, i: number, isDisplay = false, opening = false) {
  const id = opening ? 0 : (i * 7 + Math.floor(i / 9)) % brands.length
  s.stats.stores++
  const facet = [0x392321, 0x272a29, 0x735c40, 0x31251e, 0x565047][id % 5]
  const warm = id % 3 !== 1,
    panel = warm ? 0xffcd91 : 0xd1f3f8
  s.box(0, 2, -1.58, 5.98, 4, 0.08, facet)
  s.box(0, 3.74, -0.03, 5.94, 0.88, 0.28, facet)
  s.sign(
    brands[id],
    0,
    3.72,
    0.126,
    5.38,
    0.66,
    ['#281d16', '#162022', '#221d1a'][id % 3],
    warm ? '#f7cf98' : '#adcccc',
    id % 3 === 0 ? 'serif' : '500',
    0,
    0.79,
  )
  s.box(0, 0.12, -0.72, 6, 0.24, 1.45, 0x654634)
  for (const j of [-1, 1]) {
    s.box(2.96 * j, 2.04, -0.61, 0.115, 4.08, 1.64, 0xb1a591)
    s.box(2.86 * j, 1.63, 0.014, 0.047, 3.26, 0.07, bronze, s.metal)
  }
  s.box(0, 3.23, 0, 5.85, 0.026, 0.04, hot(panel, warm ? 2 : 1), s.glow)
  s.box(0, 0.11, 0.01, 5.83, 0.06, 0.08, bronze, s.metal)
  if (!isDisplay && !opening && i % 4 !== 0) {
    s.box(0, 1.65, -0.12, 5.8, 3.28, 0.08, id % 3 === 1 ? 0x5c686c : 0x796f5b, s.metal)
    for (let l = 0; l < 34; l++) s.box(0, 0.24 + l * 0.089, -0.046, 5.77, 0.022, 0.06, 0x242726, s.metal)
    s.box(0, 0.18, -0.01, 5.77, 0.06, 0.04, 0x191a19)
    if (i % 3 === 0) s.sign('已 打 烊    CLOSED', 0, 1.42, 0.009, 1.15, 0.28, '#3e1f1b', '#dccdaf')
  } else {
    s.plane(0, 1.64, 0.01, 5.74, 3.22, s.glass)
    for (let k = -1; k <= 1; k++) s.box(k * 1.48, 1.62, 0.046, 0.046, 3.24, 0.05, bronze, s.metal)
    s.box(0, 1.65, -1.48, 5.77, 3, 0.04, warm ? 0x805134 : 0x38444b, s.glow)
    s.ad(id % 3, -1.69, 1.7, -1.4, 2.29, 2.81, 0, 0.81)
    for (let k = 0; k < 4; k++) {
      s.box(1.3, 0.45 + k * 0.67, -1.11, 2.83, 0.054, 0.62, 0xceab74)
      s.box(1.3, 0.4 + k * 0.67, -0.87, 2.8, 0.02, 0.026, hot(panel, 1.4), s.glow)
      for (let n = 0; n < 8; n++) {
        const h = s.rng.range(0.17, 0.44)
        s.box(
          0.12 + n * 0.33,
          0.48 + k * 0.67 + h * 0.5,
          -1.08,
          0.27,
          h,
          0.3,
          s.rng.pick([0x19151d, 0xb99674, 0xa27b57, 0x77332e, 0xefe3d3]),
        )
      }
    }
    if (isDisplay) s.put(mannequin(id), -0.63, 0.24, -0.51, -0.21)
  }
}
function storeRow(s: Space, count: number, floor: number, off: number) {
  const y = floor * 4.9
  s.at(0, y, 0, 0, () => {
    const span = count * 6
    if (floor > 0) {
      s.box(0, -0.39, 3.74, span, 0.76, 11.5, ivory)
      s.box(0, -0.1, 9.52, span, 0.06, 0.052, bronze, s.metal)
      s.box(0, -0.6, 9.52, span, 0.06, 0.052, tint, s.metal)
      s.box(0, -0.72, 9.55, span, 0.042, 0.073, hot(0xffda9e, 1.3), s.glow)
      s.box(0, 0.99, 9.43, span, 0.083, 0.088, bronze, s.metal)
      s.box(0, 0.48, 9.43, span, 0.87, 0.03, 0xb3eedf, s.glass)
      for (let k = 0; k <= count * 4; k++) s.box(k * 1.5 - span / 2, 0.49, 9.43, 0.046, 1, 0.06, tint, s.metal)
    }
    for (let j = 0; j < count; j++) {
      s.at((j - (count - 1) / 2) * 6, 0, 0, 0, () => {
        shop(s, off + j, j % 3 === 1 && floor < 2)
        s.box(0, 4.13, 4.62, 1.9, 0.085, 0.32, dark, s.metal)
        s.box(0, 4.074, 4.62, 1.83, 0.05, 0.26, hot(0xd6fbff, 3), s.glow)
        for (let i = -1; i < 2; i++) s.cyl(i * 1.8, 4.071, 0.89, 0.18, 0.045, hot(0xffdeaf, 4), s.glow)
        if (j % 2 === 1) {
          s.cyl(-2.94, 2.06, 7.13, 0.89, 4.17, ivory)
          for (const y of [0.12, 0.31, 3.86, 4.04]) s.cyl(-2.94, y, 7.13, 0.93, 0.083, bronze, s.metal)
          if (floor === 0) {
            s.shadow(-2.94, 7.13, 2.2, 2.2)
            s.wall(-2.94, 7.13, 0.9, 0.9)
          }
        }
      })
    }
  })
}
export function escalators(s: Space) {
  const belts: T.InstancedMesh[] = []
  const count = 31,
    run = 9.8,
    rise = 4.9,
    span = Math.hypot(run, rise),
    theta = Math.atan2(rise, run)
  const tread = new T.BoxGeometry(1.52, 0.164, 0.33)
  for (const sign of [-1, 1]) {
    const x = sign * 1.06
    const belt = s.put(
      new T.InstancedMesh(
        tread,
        new T.MeshStandardMaterial({ color: 0x5b676a, metalness: 0.52, roughness: 0.34 }),
        count,
      ),
      x,
      0,
      8,
    )
    const stripe = s.put(
      new T.InstancedMesh(new T.BoxGeometry(1.52, 0.025, 0.024), new T.MeshBasicMaterial({ color: 0xc29949 }), count),
      x,
      0,
      8,
    )
    for (const o of [belt, stripe]) {
      o.frustumCulled = false
      belts.push(o)
    }
    s.box(x, 2.02, 3.1, 1.99, 0.5, span + 0.47, dark, s.metal, 0, theta)
    for (const a of [-1, 1]) {
      const xp = x + 0.89 * a
      for (const [y, w, h, mat, col] of [
        [2.39, 0.28, 0.44, s.metal, 0x747878],
        [2.97, 0.071, 0.97, s.glass, 0xade6db],
        [3.46, 0.14, 0.11, s.satin, 0x141719],
        [2.55, 0.31, 0.034, s.glow, 0xdbb77a],
      ] as const)
        s.box(xp, y, 3.1, w, h, span + 0.16, col, mat, 0, theta)
      s.box(xp, 0.28, 8.56, 0.29, 0.56, 1.29, 0x516266, s.metal)
      s.box(xp, 0.79, 8.56, 0.056, 0.51, 1.13, 0xade6db, s.glass)
      s.box(xp, 1.03, 8.49, 0.14, 0.112, 1.09, dark)
      s.bulb(xp, 0.78, 8.99, 0.148, 0.56, 0.58, dark, s.satin)
      s.bulb(xp, 0.37, 9.218, 0.115, 0.115, 0.072, hot(sign === -1 ? 0x42fda0 : 0xff351d, 4))
      s.wall(xp, 3.6, 0.26, 11.24, 6)
    }
    s.wall(x, 2, 1.58, 9.68, 5.8)
    s.box(x, 0.017, 8.87, 1.55, 0.036, 1.7, 0x626058, s.metal)
    s.shadow(x, 7.7, 3, 6)
  }
  s.box(0, 4.55, -3.98, 29, 0.68, 4.52, ivory)
  for (const a of [-1, 1]) {
    s.box(a * 8.29, 5.91, -1.8, 12.18, 0.08, 0.08, bronze, s.metal)
    s.box(a * 8.29, 5.41, -1.8, 12.18, 0.99, 0.04, 0xcfe1d7, s.glass)
  }
  s.box(0, 5.91, -6.18, 29, 0.08, 0.08, bronze, s.metal)
  s.box(0, 5.41, -6.18, 29, 0.99, 0.04, 0xcfe1d7, s.glass)
  for (let i = -14; i <= 14; i++) {
    s.box(i, 5.39, -6.18, 0.048, 1, 0.08, tint, s.metal)
    if (Math.abs(i) > 2) s.box(i, 5.39, -1.8, 0.048, 1, 0.08, tint, s.metal)
  }
  s.box(0, 3.99, -1.81, 4.21, 0.65, 0.14, dark)
  s.sign('↑    2F     时 装 馆     FASHION', 0, 3.99, -1.726, 4.15, 0.58, '#112729', '#ffebc2')
  const mat = new T.Matrix4()
  return (t: number) => {
    for (let j = 0; j < 4; j++) {
      const o = belts[j]
      for (let i = 0; i < count; i++) {
        const k = ((((i + (j < 2 ? 1 : -1) * t * 2.5) % count) + count) % count) / count
        o.setMatrixAt(i, mat.makeTranslation(0, k * rise + (j % 2 ? 0.015 : -0.08), -run * k + (j % 2 ? 0.158 : 0)))
      }
      o.instanceMatrix.needsUpdate = true
    }
  }
}
export function atrium(s: Space) {
  s.floor(0, 0.66)
  s.scene.fog = new T.FogExp2(0x0a1619, 0.022)
  s.light.intensity = 0.24
  s.sun.intensity = 0.28
  s.box(0, 28.84, 0, 53, 0.43, 65, 0x344444)
  for (let i = -8; i <= 8; i++) s.box(i * 2, 28.37, 0, 0.18, 0.56, 43, 0x1e2228)
  for (let i = -10; i <= 10; i++) s.box(0, 28.38, i * 2, 31, 0.53, 0.17, 0x1e2228)
  for (let f = 0; f < 6; f++) {
    for (const side of [-1, 1]) {
      s.at(0, 0, -30 * side, side === 1 ? 0 : pi, () => storeRow(s, 8, f, f * 36 + (side === 1 ? 0 : 8)))
      s.at(-24 * side, 0, 0, side * half, () => storeRow(s, 10, f, f * 36 + (side === 1 ? 16 : 26)))
    }
  }
  for (let i = 0; i < 5; i++) {
    const z = -11 + i * 6
    for (const sign of [-1, 1]) {
      s.at(sign * 13.1, 0, z, -sign * half, () => {
        s.box(0, 11.55, 0, 2.44, 10, 0.06, 0x87211b)
        s.sign(
          i % 2 === 0 ? '盛|夏|特|卖' : '金|海|广|场',
          0,
          11.69,
          0.041,
          2.4,
          9.46,
          '#701e1c',
          '#eed391',
          'serif',
          0,
          0.8,
        )
        s.box(0, 6.57, 0, 2.58, 0.08, 0.1, bronze, s.metal)
        s.box(0, 16.58, 0, 2.58, 0.08, 0.1, bronze, s.metal)
      })
    }
  }
  for (const a of [-1, 1])
    for (const z of [-18, -9, 2, 11, 19]) {
      if (a === 1 && z === 11) continue
      palm(s, a * 10, z, s.rng.range(0.79, 1.13))
    }
  for (const a of [-1, 1]) {
    for (const x of [3.52, 3.64, 12.3, 12.6])
      s.box(a * x, 0.003, 0, x === 12.6 ? 0.27 : 0.055, 0.006, 60, x === 12.3 ? bronze : 0x324038, s.metal)
    s.point(a * 4, 5.66, 10, 0xb2f7f1, 18, 14)
    s.point(a * 11, 3.24, 1, 0xffb273, 18, 12)
    s.point(a * 3.1, 4, -3, 0xeac487, 12, 9)
  }
  s.point(-2, 3.8, 17, 0xffd7af, 11, 12)
  for (let i = -2; i <= 2; i++) chair(s, i * 1.31 - 1.05, 17.9)
  s.box(7.8, 2.32, 4.35, 7.66, 4.64, 4.7, 0x82745f)
  s.wall(7.8, 4.35, 7.66, 4.7, 4.7)
  exitDoor(s, 7.8, 6.76)
  s.point(7.8, 3.58, 7.6, 0xbaffdc, 6, 6)
  s.sign('东 门    E A S T   G A T E    01', 7.8, 3.84, 6.72, 6.84, 0.73, '#1a201e', '#ead39b')
  s.ad(1, 5.14, 1.76, 6.738, 1.82, 2.96)
  s.ad(2, 10.49, 1.76, 6.738, 1.82, 2.96)
  s.box(-6.7, 1.6, 7.5, 2.7, 3.2, 0.42, bronze, s.metal)
  s.ad(0, -6.7, 1.65, 7.73, 2.53, 2.84)
  s.wall(-6.7, 7.5, 2.7, 0.42)
  s.box(-6.7, 0.12, 7.51, 2.96, 0.24, 0.8, dark)
  s.shadow(-6.7, 7.51, 4.5, 1.72)
  s.sign('金 海 广 场    JINHAI PLAZA', 0, 7.6, -17.8, 11.5, 1.38, '#181d20', '#f6d6a0', 'serif')
  return escalators(s)
}
export function hall(s: Space, h = 4.5) {
  s.box(0, h + 0.14, 0, s.width, 0.28, s.length, 0x7a7e76)
  for (const a of [-1, 1]) {
    s.box(0, h * 0.5, a * (s.length / 2 + 0.16), s.width, h, 0.32, 0x797c71)
    s.box(a * (s.width / 2 + 0.16), h * 0.5, 0, 0.32, h, s.length, 0x686d6a)
  }
  for (let z = -s.length / 2; z <= s.length / 2; z += 2) s.box(0, h - 0.016, z, s.width, 0.033, 0.023, tint)
  for (let x = -s.width / 2; x <= s.width / 2; x += 2) s.box(x, h - 0.016, 0, 0.023, 0.033, s.length, tint)
}
export function fashion(s: Space) {
  s.floor(0, 0.63)
  hall(s)
  s.at(0, 0, 23.82, pi, () => {
    exitDoor(s, 0, 0, '2 ½ F    员 工 专 用')
  })
  for (const a of [-1, 1]) s.ad(a === 1 ? 0 : 1, a * 3.16, 1.69, 23.9, 2.35, 3.15, pi, 0.39)
  s.light.intensity = 0.25
  s.sun.intensity = 0.23
  for (let z = -21; z <= 21; z += 6) {
    for (const a of [-1, 1]) {
      const hero = z === 9 && a === 1
      s.at(-5 * a, 0, z, half * a, () =>
        shop(s, Math.floor((z + 21) / 3) + (a === 1 ? 0 : 1), !hero && (z + 21) % 12 === 0, hero),
      )
      s.wall(-5 * a, z, 0.17, 6, 4, 2, true)
      s.box(2.9 * a, 4.43, z, 0.18, 0.081, 3.88, hot(0xffe6bf, 3.3), s.glow)
      s.box(3.87 * a, 0.005, z, 0.09, 0.009, 6, bronze, s.metal)
    }
    s.box(0, 4.43, z, 2.1, 0.085, 0.32, hot(0xd1fffa, 3), s.glow)
    if ((z - 3) % 12 === 0) s.point(0, 3.8, z, 0xbaf7ef, 14, 10)
  }
  for (const z of [-18, -6, 6, 18]) {
    s.sign(' 2F     女 装     /     美 食 广 场      ↑ ', 0, 3.52, z, 4.07, 0.56, '#161b17', '#ffebbb')
    s.box(0, 3.52, z - 0.06, 4.14, 0.63, 0.105, dark)
    for (const a of [-1, 1]) s.box(a * 1.64, 4.16, z, 0.033, 0.73, 0.033, dark)
  }
  s.point(-3.8, 2.79, 9, 0xffa45f, 9, 7)
  s.point(3, 3, 14, 0xffba77, 10, 7)
  for (const a of [-1, 1]) for (const z of [-13, 1, 17]) palm(s, a * 4.24, z, 0.7)
  exitDoor(s, 0, -23.75, '3F  美食广场    ↑')
  const map = paper(128, 512, (g) => {
    for (let i = 0; i < 32; i++) {
      const r = g.createLinearGradient(0, i * 16, 0, i * 16 + 16)
      r.addColorStop(0, '#272929')
      r.addColorStop(0.32, '#aba690')
      r.addColorStop(0.91, '#777665')
      r.addColorStop(1, '#151917')
      g.fillStyle = r
      g.fillRect(0, i * 16, 128, 16)
    }
  })
  const shutter = s.put(
    new T.Mesh(new T.PlaneGeometry(5.73, 3.16), new T.MeshStandardMaterial({ map, metalness: 0.3 })),
    -4.89,
    1.63,
    9,
    half,
  )
  for (let i = 0; i < 10; i++)
    s.put(mannequin(i * 2), -5.4 - 0.52 * (i % 2), 0.24, 7.16 + 0.87 * Math.floor(i / 2), half)
  return shutter
}

/** A hidden service passage, sharing the chapter collision grid at a different elevation. */
export function passage(lobby: Space) {
  const s = new Space(new T.Scene(), 5.2, 32, 0, true)
  lobby.scene.add(s.root)
  s.root.position.y = 40
  s.root.visible = false
  s.floor(2, 0, 4)
  hall(s, 3.5)
  s.light.intensity = 0.16
  s.sun.intensity = 0.11
  for (const a of [-1, 1]) {
    lobby.world.addBox({ x: 2.58 * a, z: 0, y: 41.75, w: 0.26, h: 3.5, d: 32 })
    lobby.world.addBox({ x: 0, z: 15.77 * a, y: 41.75, w: 5.2, h: 3.5, d: 0.36 })
    s.at(0, 0, -15.84 * a, a === 1 ? 0 : pi, () => exitDoor(s, 0, 0, '东 门     EXIT    01'))
    s.box(2.51 * a, 1.16, 0, 0.08, 0.066, 32, 0x455752, s.metal)
    s.box(2.53 * a, 0.085, 0, 0.08, 0.17, 32, 0x1b302b)
    s.box(1.46 * a, 3.38, 0, 0.105, 0.13, 32, 0x75352a)
    for (let i = -14; i <= 14; i += 4) {
      s.at(-2.49 * a, 0, i, half * a, () => {
        exitDoor(s, 0, 0, '东 门     EXIT    01', 2.23)
        s.box(0, 3.31, 0.1, 2.23, 0.11, 0.32, 0x272827)
        s.box(0, 3.21, 0.1, 2.05, 0.05, 0.24, hot(0xcdfbef, 1.56), s.glow)
      })
    }
  }
  for (let i = -14; i <= 14; i += 4) {
    s.point(0, 3.19, i, 0x96e3c9, 4.2, 6)
    s.plane(0, 0.006, i, 1.21, 1.46, s.label('↑', '#6b776d', '#ddd9a0', '600', 0.84, 1), 0, -half)
  }
  const sign = s.put(
    new T.Mesh(new T.PlaneGeometry(3, 0.51), s.label('距 离 出 口    12 m', '#133232', '#dbffdf')),
    0,
    2.83,
    -6,
  )
  const count = [12, 24, 48].map((n) => s.label('距 离 出 口    ' + n + ' m', '#133232', '#dbffdf'))
  for (const a of [-1, 1]) s.box(a * 1.33, 3.31, -6, 0.02, 0.51, 0.02, 0x202625)
  s.finish()
  lobby.cleanup.push(() => s.dispose())
  return {
    toggle(active: boolean) {
      lobby.root.visible = !active
      s.root.visible = active
    },
    shift(i: number) {
      sign.material = count[i]
    },
  }
}
