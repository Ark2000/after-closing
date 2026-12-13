import * as T from 'three/webgpu'
import { Space, half, hot, pi, paper } from './space'
import { carousel, shelf } from './props'

const pale = 0xc1c6ba,
  steel = 0x696d68,
  dark = 0x292c2a
const red = 0x942d24,
  green = 0x356454,
  orange = 0xe98b3a,
  yellow = 0xe7be64
const plum = 0x732e45,
  blue = 0x477385,
  sand = 0xe4d5ac,
  chalk = 0xede0c0
const tau = pi * 2

function shell(s: Space, h: number, wall: number, ceiling: number) {
  const w = s.width,
    d = s.length
  s.box(0, h + 0.08, 0, w, 0.16, d, ceiling)
  for (let i = 0; i < 4; i++) {
    const wide = i % 2 ? d : w,
      far = (i % 2 ? w : d) / 2
    s.at(0, 0, 0, i * half, () => {
      s.box(0, h / 2, -far - 0.07, wide, 0.01 + h, 0.14, wall)
      s.box(0, 0.13, -far + 0.028, wide, 0.26, 0.064, dark)
      s.box(0, 0.27, -far + 0.044, wide, 0.018, 0.036, pale, s.metal)
      s.box(0, h - 0.21, -far + 0.08, wide, 0.42, 0.16, dark)
    })
  }
}

function suspended(
  s: Space,
  text: string,
  x: number,
  z: number,
  width: number,
  height: number,
  y: number,
  ceil: number,
  background: string,
  ink: string,
  yaw = 0,
) {
  s.at(x, y, z, yaw, () => {
    for (const sign of [-1, 1]) {
      s.box(sign * width * 0.364, (ceil - y) / 2, 0, 0.022, ceil - y, 0.022, steel, s.metal)
      s.sign(
        text,
        0,
        0,
        sign * 0.058,
        width - 0.066,
        height - 0.066,
        background,
        ink,
        '700',
        sign === 1 ? 0 : pi,
        0.7,
      )
    }
    s.box(0, 0, 0, width, height, 0.11, dark)
  })
}

// Each independent 2 x 2 bank uses four shelf instances. Far labels occupy the
// same plane in the aisle as the full cartons, for a quiet LOD change in motion.
function stock(s: Space) {
  const kits = [2, 21, 76].map((seed) => [shelf(seed), shelf(seed, true)])
  const matrix = new T.Matrix4()
  function bank(x: number, z: number, offsets: number[][], variant: number) {
    const lod = new T.LOD()
    const levels = kits[variant]
    for (let level = 0; level < 2; level++) {
      const set = new T.Group()
      for (const part of levels[level].children) {
        const { geometry, material } = part as T.Mesh
        const units = new T.InstancedMesh(geometry, material, offsets.length)
        offsets.forEach(([dx, dz], i) => {
          matrix.makeRotationY(i % 2 ? pi : 0).setPosition(dx, 0, dz)
          units.setMatrixAt(i, matrix)
        })
        units.computeBoundingSphere()
        set.add(units)
      }
      lod.addLevel(set, level ? (s.quality === 2 ? 10 : 7.5) : 0, 0.08)
    }
    lod.addLevel(new T.Group(), 37, 0.03)
    s.put(lod, x, 0, z)
  }
  for (const side of [-1, 1]) {
    for (const z of [-18, -6, 6, 18]) {
      for (let j = 0; j < 3; j++)
        bank(
          side * (3.8 + j * 6.6),
          z,
          [
            [-1.65, -2],
            [-1.65, 2],
            [1.65, -2],
            [1.65, 2],
          ],
          j,
        )
      for (let j = 0; j < 6; j++) {
        const x = side * (2.15 + j * 3.3)
        s.wall(x, z, 1.06, 8, 2.05)
        s.shadow(x, z, 2.78, 11, 0.85)
      }
    }
    for (const z of [-26, 26]) {
      bank(
        15.35 * side,
        z,
        [
          [-3.3, 0],
          [0, 0],
          [3.3, 0],
        ],
        2,
      )
      for (let j = 3; j <= 5; j++) {
        const x = side * (2.15 + j * 3.3)
        s.wall(x, z, 1.06, 4, 2.05)
        s.shadow(x, z, 2.78, 5.8, 0.85)
      }
    }
  }
}

function checkout(s: Space, x: number, z: number, n: number) {
  s.at(x, 0, z, 0, () => {
    s.wall(0, 0, 1.14, 3.32, 1.16)
    s.shadow(0, 0, 2.45, 5, 0.77)
    s.box(0, 0.42, 0, 1, 0.82, 3.19, red)
    s.box(0, 0.094, 0, 1.048, 0.19, 3.23, dark)
    s.box(0, 0.876, 0, 1.122, 0.131, 3.31, pale, s.metal)
    s.box(0, 0.944, 0.612, 1.021, 0.012, 1.988, 0x232523)
    s.box(0, 0.958, -0.618, 0.705, 0.014, 0.397, 0x171413)
    s.box(0, 0.968, -0.623, 0.489, 0.008, 0.25, 0x501412)
    for (const side of [-1, 1]) s.box(side * 0.526, 0.989, 0.582, 0.042, 0.109, 2.087, steel, s.metal)
    for (let j = 0; j < 14; j++) s.box(0, 0.965, -0.862 - 0.051 * j, 0.93, 0.017, 0.038, 0xa6a9a4, s.metal)
    s.box(0.351, 1.13, -0.534, 0.079, 0.32, 0.079, steel, s.metal)
    s.box(0.351, 1.377, -0.534, 0.499, 0.32, 0.086, dark)
    s.sign('收银暂停', 0.351, 1.377, -0.484, 0.467, 0.278, '#111515', '#6b866a', '500')
    s.cyl(-0.461, 1.83, -0.973, 0.042, 1.873, steel, s.metal)
    s.box(-0.461, 2.516, -0.973, 0.428, 0.463, 0.168, 0x632115)
    s.sign('0' + n, -0.461, 2.516, -0.883, 0.383, 0.425, '#90241b', '#ffe6b9')
    s.sign('欢迎光临 金海超市', 0, 0.492, 1.602, 0.926, 0.236, '#9b3129', '#ffefc9')
    for (let j = 0; j < 3; j++)
      s.box(-0.15 + j * 0.14, 1.045, 0.71, 0.113, 0.19, 0.142, [0xbfa259, 0x43445e, 0x883021][j])
  })
}

function produce(s: Space, x: number, z: number, kind: number) {
  const hues = [0x9c2e24, 0xcf7630, 0xb1ae53, 0x709247]
  s.at(x, 0, z, 0, () => {
    s.shadow(0, 0, 4, 2.2)
    s.wall(0, 0, 2.85, 1.43, 1.01)
    s.box(0, 0.354, 0, 2.78, 0.68, 1.4, green)
    for (let j = 0; j < 4; j++) s.box(0, 0.2 + j * 0.137, 0, 2.797, 0.029, 1.423, 0x254738)
    for (let j = 0; j < 3; j++) {
      const dx = (j - 1) * 0.921
      s.box(dx, 0.75, 0, 0.875, 0.145, 1.41, 0x573722)
      for (const side of [-1, 1]) {
        s.box(dx, 0.828, side * 0.68, 0.91, 0.191, 0.055, 0x80563a)
        s.box(dx + side * 0.436, 0.828, 0, 0.055, 0.191, 1.41, 0x80563a)
      }
      for (let a = 0; a < 5; a++)
        for (let b = 0; b < 8; b++) {
          const y = 0.877 + 0.086 * Math.sin((a * pi) / 4) * Math.sin((b * pi) / 7)
          s.bulb(dx + (a - 2) * 0.158, y, (b - 3.5) * 0.156, 0.157, 0.154, 0.157, hues[(kind + j) % 4], s.satin)
        }
    }
    s.box(0, 1.162, -0.57, 0.04, 0.603, 0.04, steel)
    s.sign('每日鲜果  ¥ 4.80 / 斤', 0, 1.393, -0.513, 1.482, 0.353, '#ffc643', '#842518')
  })
}

function shoppingCart(s: Space, x: number, z: number, yaw: number) {
  s.at(x, 0, z, yaw, () => {
    s.wall(0, 0, 0.58, 1.02, 1)
    s.shadow(0, 0, 1.3, 1.79)
    for (const side of [-1, 1]) {
      s.box(side * 0.26, 0.193, 0, 0.034, 0.04, 0.94, pale, s.metal)
      s.box(side * 0.26, 0.556, 0.417, 0.038, 0.861, 0.041, pale, s.metal, 0, 0.123)
      for (const end of [-1, 1]) {
        s.piece(s.round, s.satin, dark, side * 0.263, 0.101, end * 0.398, 0.163, 0.048, 0.163, 0, 0, half)
        s.box(side * 0.26, 0.159, end * 0.4, 0.048, 0.14, 0.052, steel)
      }
      for (let j = 0; j < 5; j++) {
        s.box(side * 0.268, 0.465 + j * 0.103, 0, 0.016, 0.016, 0.883, pale, s.metal)
        s.box(0, 0.465 + j * 0.103, side * 0.441, 0.55, 0.016, 0.016, pale, s.metal)
      }
      for (let j = 0; j < 13; j++) s.box(side * 0.269, 0.67, -0.44 + j * 0.0734, 0.012, 0.421, 0.012, pale, s.metal)
      for (let j = 0; j < 8; j++) s.box(-0.256 + j * 0.073, 0.67, side * 0.442, 0.012, 0.421, 0.012, pale, s.metal)
    }
    s.box(0, 0.969, 0.463, 0.614, 0.05, 0.043, red)
    s.box(0, 0.473, 0, 0.532, 0.017, 0.883, steel, s.metal)
    s.box(0, 0.612, 0.163, 0.44, 0.278, 0.028, red)
  })
}

/** Six aisles on either side of the center lane. All internal junctions repeat every 12m. */
export function market(s: Space): T.MeshBasicMaterial {
  s.scene.fog = new T.FogExp2(0x1a2928, 0.056)
  s.scene.background = new T.Color(0x121b19)
  s.light.color.set(0xd0ebed)
  s.light.intensity = 0.62
  s.sun.color.set(0xcbede4)
  s.sun.intensity = 0.53
  s.sun.position.set(3, 9, 1)
  s.floor(2, 0.155)
  shell(s, 4.15, 0x9faca2, 0x434c49)
  const strip = new T.MeshBasicMaterial()
  const cold = hot(0xc8fff3, 2.6)
  const darkCold = hot(0x56675e, 0.95)
  stock(s)
  // Suspended ducting, fire pipes and twin 1.2 m fluorescent fittings.
  for (let a = -6; a <= 6; a++) {
    const x = a * 3.3
    s.box(x - 0.73, 3.879, 0, 0.373, 0.25, 60, 0x828c88, s.metal)
    s.box(x + 0.9, 3.786, 0, 0.098, 0.096, 60, 0x6c2923)
    s.box(x, 3.866, 0, 0.063, 0.1, 60, steel)
    for (let z = -28.5; z <= 29; z += 3) {
      const lit = (Math.abs(a) * 5 + Math.round(z / 3)) % 4 !== 0
      s.box(x - 0.73, 3.866, z, 0.4, 0.29, 0.053, steel, s.metal)
      for (const side of [-1, 1]) {
        s.box(x, 3.642, z + side * 0.911, 0.021, 0.419, 0.021, steel, s.metal)
        s.box(x + side * 0.081, 3.382, z, 0.064, 0.052, 2.431, lit ? cold : darkCold, strip)
      }
      s.box(x, 3.463, z, 0.326, 0.111, 2.513, pale, s.metal)
      s.box(x, 3.371, z, 0.32, 0.041, 0.056, steel)
    }
  }
  const names = ['饮料  /  果汁', '粮油  /  方便面', '休闲零食', '乳品  /  营养', '冲调食品', '日用百货']
  for (let z = -24; z <= 24; z += 12) {
    s.box(0, 3.948, z, 44, 0.408, 0.822, 0x707468)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 6; j++) {
        const x = side * (2.15 + j * 3.3)
        if (Math.abs(z) < 24) {
          suspended(
            s,
            '0' + (j + 1) + '   ' + names[j],
            x + side * 1.65,
            z,
            2.47,
            0.467,
            2.717,
            4.15,
            '#155140',
            '#e6e5be',
          )
        }
      }
      const x = side * 8.75
      s.wall(x, z, 0.728, 0.728, 4.15)
      s.box(x, 1.991, z, 0.724, 3.976, 0.724, pale)
      s.box(x, 0.128, z, 0.767, 0.256, 0.767, steel, s.metal)
      s.box(x, 1.996, z, 0.74, 0.526, 0.74, green)
      s.sign('B1', x, 1.987, z + 0.378, 0.662, 0.418, '#164838', '#f4dfae')
      s.sign(
        '金 海 超 市    |    生 鲜 ・ 食 品 ・ 日 用',
        side * 21.927,
        2.713,
        z,
        10.75,
        0.856,
        '#8e2720',
        '#ffe1ab',
        '700',
        -side * half,
      )
    }
    if (Math.abs(z) < 24) {
      suspended(s, '收银台    ↑    CHECKOUT', 0, z, 2.74, 0.514, 2.77, 4.15, '#992a1e', '#ffedcb')
      s.plane(0, 0.012, z + 1.46, 0.704, 1.18, s.label('↑', '#6c7767', '#dfdebf', '700', 0.63, 0.75), 0, -half)
    }
  }
  for (const side of [-1, 1]) {
    checkout(s, side * 3.51, -25, side === 1 ? 2 : 4)
    checkout(s, side * 6.412, -25, side === 1 ? 1 : 5)
    produce(s, side * 3.89, 26.18, side + 1)
    produce(s, side * 6.961, 26.18, side + 2)
    shoppingCart(s, side * 2.56, 23.437, side * 0.47)
    shoppingCart(s, side * 11.32, 11.73, side * 1.36)
    shoppingCart(s, side * 11.32, -0.27, side * 1.36)
    shoppingCart(s, side * 11.32, -12.27, side * 1.36)
    s.sign('金海超市   JINHAI MART', side * 9.4, 2.755, -29.963, 12.61, 0.959, '#9b291b', '#f7e6cc')
    s.box(side * 9.4, 2.11, -29.967, 12.618, 0.136, 0.045, green)
  }
  s.sign('金 海 超 市    |    新 鲜 每 一 天', 0, 2.74, 29.944, 13.37, 1.083, '#92342a', '#f7eeda', '700', pi)
  s.point(0, 3.04, -25.68, 0xffcc89, 4.5, 7)
  s.point(0, 3.05, 24.3, 0x91eae0, 4, 7)
  return strip
}

const lamp = hot(0xffdaa1, 2.3)
function playMural() {
  const map = paper(2048, 512, (c) => {
    const sky = c.createLinearGradient(0, 0, 0, 512)
    sky.addColorStop(0, '#213546')
    sky.addColorStop(1, '#95b3a4')
    c.fillStyle = sky
    c.fillRect(0, 0, 2048, 512)
    for (let i = 0; i < 73; i++) {
      const x = (i * 673) % 2048,
        y = 14 + ((i * 147) % 226)
      c.fillStyle = '#ffeeb9'
      c.beginPath()
      c.moveTo(x, y - 6)
      c.lineTo(x + 2, y - 1)
      c.lineTo(x + 7, y)
      c.lineTo(x + 2, y + 1)
      c.lineTo(x, y + 6)
      c.lineTo(x - 2, y + 1)
      c.lineTo(x - 7, y)
      c.lineTo(x - 2, y - 1)
      c.fill()
    }
    for (let j = 0; j < 5; j++) {
      c.strokeStyle = ['#bc4147', '#ee8850', '#fdd999', '#99b267', '#52939e'][j]
      c.lineWidth = 13
      c.beginPath()
      c.arc(1197, 458, 411 - j * 12, pi, tau)
      c.stroke()
    }
    for (let i = 0; i < 9; i++) {
      const x = 73 + ((i * 277) % 1898),
        y = 95 + ((i * 79) % 184)
      for (let j = -2; j <= 2; j++) {
        const h = 45 - 14 * Math.abs(j)
        c.fillStyle = '#d1d3bc'
        c.beginPath()
        c.ellipse(x + j * 29, y + 18 - h * 0.33, 32, h, 0, 0, tau)
        c.fill()
      }
    }
    for (let i = 0; i < 3; i++) {
      c.fillStyle = ['#4d877a', '#557263', '#26464a'][i]
      for (let j = -1; j <= 12; j++) {
        c.beginPath()
        c.arc(j * 185 + i * 76, 450 + i * 57, 136 + ((j * 37 + 14 * i) % 38), pi, tau)
        c.fill()
      }
      c.fillRect(0, 446 + i * 57, 2048, 68)
    }
    for (let i = 0; i < 11; i++) {
      const x = 88 + i * 182,
        y = 432 - ((i * 41) % 61)
      c.fillStyle = ['#e5a763', '#a85351', '#ead3a2'][i % 3]
      c.fillRect(x - 39, y - 61, 78, 61)
      c.fillStyle = '#8a3f36'
      c.beginPath()
      c.moveTo(x - 48, y - 60)
      c.lineTo(x, y - 112)
      c.lineTo(x + 48, y - 60)
      c.fill()
      c.fillStyle = '#ffdaa1'
      c.fillRect(x - 21, y - 48, 14, 17)
      c.fillRect(x + 6, y - 48, 14, 17)
      c.fillStyle = '#402d29'
      c.fillRect(x - 9, y - 27, 18, 27)
    }
    c.fillStyle = '#58312a'
    c.fillRect(0, 471, 2048, 41)
    c.fillStyle = '#ebba74'
    c.fillRect(0, 476, 2048, 6)
  })
  return new T.MeshStandardMaterial({ map, roughness: 0.74 })
}

/** Coin-op mounts face local +Z, with a common steel plinth and coin return. */
function mount(s: Space, x: number, z: number, yaw: number, kind: number, body: number, rocking?: T.Group[]) {
  s.at(x, 0, z, yaw, () => {
    s.wall(0, 0, 1.03, 1.78, 1.53)
    s.shadow(0, 0, 1.96, 3, 0.8)
    s.box(0, 0.096, 0, 0.925, 0.17, 1.715, dark)
    s.box(0, 0.212, 0, 0.96, 0.116, 1.755, body)
    s.box(0, 0.272, 0, 0.895, 0.032, 1.722, sand, s.metal)
    s.box(0, 0.358, 0, 0.361, 0.245, 0.64, dark, s.metal)
    s.box(0.321, 0.487, -0.611, 0.24, 0.476, 0.281, body)
    s.box(0.321, 0.56, -0.464, 0.171, 0.275, 0.025, 0x57594f, s.metal)
    s.box(0.321, 0.635, -0.444, 0.022, 0.093, 0.018, dark)
    s.box(0.321, 0.528, -0.444, 0.079, 0.041, 0.023, red)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 8; j++)
        s.bulb(side * 0.482, 0.212, -0.733 + j * 0.208, 0.044, 0.044, 0.044, j % 3 ? lamp : hot(0xef4433))
      s.box(side * 0.38, 0.088, side * 0.767, 0.16, 0.111, 0.159, steel, s.metal)
    }
    if (rocking) {
      // Batch the moving shell relative to the eccentric drive on the fixed plinth.
      const moving = new Space(new T.Scene(), 3, 3, 0, false)
      moving.at(0, -0.413, 0, 0, () => mountShell(moving, kind, body))
      const pivot = s.put(moving.cells.finish(), 0, 0.413, 0)
      pivot.rotation.reorder('YXZ')
      rocking.push(pivot)
    } else mountShell(s, kind, body)
  })
}

function mountShell(s: Space, kind: number, body: number) {
  // A scooped seat, backrest and handle.
  s.bulb(0, 0.813, -0.198, 0.645, 0.183, 0.63, mahogany, s.satin)
  s.bulb(0, 0.987, -0.47, 0.61, 0.536, 0.178, mahogany, s.satin)
  s.box(0, 1, 0.117, 0.053, 0.347, 0.055, pale, s.metal, 0, -0.31)
  s.box(0, 1.139, 0.067, 0.472, 0.06, 0.068, dark)
  if (kind === 0) {
    // Paddle duck.
    s.bulb(0, 0.645, -0.046, 1.04, 0.686, 1.476, body, s.satin)
    s.bulb(0, 1.09, 0.421, 0.696, 0.722, 0.715, body, s.satin)
    s.bulb(0, 1.017, 0.765, 0.534, 0.167, 0.357, orange, s.satin)
    s.bulb(0, 1.397, 0.421, 0.597, 0.115, 0.561, blue, s.satin)
    s.cyl(0, 1.458, 0.421, 0.423, 0.126, blue)
    s.cyl(0, 1.481, 0.421, 0.431, 0.049, chalk)
    for (const side of [-1, 1]) {
      s.bulb(0.201 * side, 1.207, 0.685, 0.126, 0.149, 0.106, white, s.satin)
      s.bulb(0.201 * side, 1.208, 0.722, 0.082, 0.094, 0.079, dark, s.satin)
      s.bulb(0.443 * side, 0.717, -0.048, 0.193, 0.317, 0.847, orange, s.satin)
    }
  } else if (kind === 1) {
    // Chrome-trimmed racing car.
    s.box(0, 0.657, 0, 0.932, 0.387, 1.469, body)
    s.bulb(0, 0.752, 0.484, 0.954, 0.411, 0.82, body, s.satin)
    s.bulb(0, 0.762, -0.548, 0.931, 0.374, 0.608, body, s.satin)
    s.box(0, 0.543, 0.837, 0.903, 0.074, 0.12, pale, s.metal)
    for (let i = -3; i <= 3; i++) s.box(i * 0.049, 0.685, 0.865, 0.023, 0.096, 0.037, dark)
    for (const side of [-1, 1]) {
      for (const e of [-1, 1]) {
        s.piece(s.round, s.satin, 0x181a1c, 0.439 * side, 0.528, e * 0.489, 0.425, 0.161, 0.425, 0, 0, half)
        s.piece(s.round, s.metal, steel, 0.522 * side, 0.528, e * 0.489, 0.224, 0.035, 0.224, 0, 0, half)
        s.piece(s.round, s.satin, body, 0.538 * side, 0.528, e * 0.489, 0.108, 0.024, 0.108, 0, 0, half)
      }
      s.bulb(0.306 * side, 0.744, 0.775, 0.17, 0.17, 0.142, lamp)
      s.bulb(0.302 * side, 0.699, -0.778, 0.18, 0.13, 0.164, hot(0xc52716))
      s.box(0.367 * side, 1.005, -0.606, 0.053, 0.349, 0.084, steel, s.metal)
    }
    s.box(0, 1.18, -0.619, 0.976, 0.063, 0.175, body)
    s.sign('08', 0, 0.579, 0.906, 0.244, 0.095, '#edcd76', '#3e2018')
  } else {
    // Space capsule with portholes, tailfins and booster bells.
    s.bulb(0, 0.696, 0.029, 0.859, 0.717, 1.694, body, s.satin)
    s.bulb(0, 0.831, 0.542, 0.685, 0.537, 0.717, sand, s.satin)
    s.bulb(0, 0.906, 0.551, 0.53, 0.485, 0.558, blue, s.metal)
    s.bulb(0, 0.745, 0.838, 0.364, 0.348, 0.302, orange, s.satin)
    for (const side of [-1, 1]) {
      s.box(0.453 * side, 0.629, -0.248, 0.461, 0.067, 0.58, sand, s.satin, side * 0.36)
      s.box(0.409 * side, 0.886, -0.626, 0.073, 0.661, 0.219, body, s.satin, 0, -0.378)
      s.bulb(0.425 * side, 0.631, -0.451, 0.289, 0.253, 0.701, body, s.metal)
      s.bulb(0.425 * side, 0.617, -0.79, 0.227, 0.204, 0.132, hot(0xfb7823))
      s.bulb(0.422 * side, 0.749, 0.138, 0.065, 0.194, 0.198, lamp)
    }
  }
}

const white = 0xffffff,
  mahogany = 0x522222
function craneCabinet(s: Space, x: number, z: number, yaw: number, col: number) {
  s.at(x, 0, z, yaw, () => {
    s.wall(0, 0.095, 1.183, 1.351, 2.34)
    s.shadow(0, 0, 1.98, 2.06)
    s.box(0, 0.39, 0, 1.168, 0.742, 1.038, col)
    s.box(0, 0.144, 0.524, 0.594, 0.22, 0.041, dark)
    s.box(0, 0.153, 0.552, 0.512, 0.145, 0.019, steel, s.metal)
    s.box(0, 0.79, 0, 1.171, 0.09, 1.09, sand)
    s.box(0, 1.543, -0.478, 1.135, 1.442, 0.063, 0x294756)
    s.box(0, 2.181, 0, 1.188, 0.312, 1.071, col)
    s.sign('幸 运 抓 抓 乐', 0, 2.177, 0.546, 1.093, 0.256, '#9c3440', '#ffda95')
    for (const side of [-1, 1]) {
      s.box(side * 0.551, 1.387, 0.509, 0.058, 1.243, 0.057, pale, s.metal)
      s.box(side * 0.551, 1.387, 0.548, 0.019, 1.197, 0.012, lamp, s.glow)
      s.box(side * 0.554, 1.387, 0, 0.026, 1.251, 0.996, 0xe6fdfb, s.glass)
      s.box(side * 0.432, 1.987, 0, 0.055, 0.042, 0.947, pale, s.metal)
    }
    s.box(0, 1.389, 0.515, 1.056, 1.243, 0.018, 0xe6fdfb, s.glass)
    s.box(0, 0.821, 0.642, 0.805, 0.122, 0.267, col)
    s.cyl(0.187, 0.908, 0.628, 0.13, 0.056, orange)
    s.cyl(-0.155, 0.943, 0.625, 0.032, 0.158, steel, s.metal)
    s.bulb(-0.155, 1.026, 0.625, 0.091, 0.092, 0.091, red, s.satin)
    s.box(0, 1.979, 0.081, 0.976, 0.058, 0.067, pale, s.metal)
    s.cyl(-0.115, 1.794, 0.08, 0.018, 0.381, steel, s.metal)
    s.cyl(-0.115, 1.606, 0.08, 0.094, 0.062, pale, s.metal)
    for (const side of [-1, 1]) {
      s.box(-0.115 + 0.079 * side, 1.514, 0.08, 0.021, 0.207, 0.025, pale, s.metal, 0, 0, side * 0.69)
      s.box(-0.115 + 0.094 * side, 1.374, 0.08, 0.019, 0.142, 0.024, pale, s.metal, 0, 0, -side * 0.571)
    }
    for (let j = 0; j < 6; j++) {
      const px = ((j % 3) - 1) * 0.333,
        pz = j < 3 ? 0.202 : -0.167,
        py = j < 3 ? 0.99 : 1.068
      const fur = [sand, 0x986445, 0xe8aaa1, blue][Math.floor(s.rng() * 4)]
      s.bulb(px, py - 0.049, pz, 0.305, 0.231, 0.261, fur, s.satin)
      s.bulb(px, py + 0.105, pz, 0.26, 0.219, 0.229, fur, s.satin)
      for (const dir of [-1, 1]) {
        s.bulb(px + dir * 0.087, py + 0.194, pz, 0.092, 0.09, 0.078, fur, s.satin)
        s.bulb(px + dir * 0.049, py + 0.127, pz + 0.105, 0.028, 0.031, 0.029, dark, s.satin)
      }
    }
  })
}

function ballPool(s: Space, x: number, z: number) {
  s.at(x, 0, z, 0, () => {
    s.wall(0, 0, 8.35, 6.81, 1.15)
    s.shadow(0, 0, 10.9, 9.1)
    s.box(0, 0.173, 0, 8.143, 0.346, 6.625, blue)
    for (const dir of [-1, 1]) {
      s.box(0, 0.519, dir * 3.29, 8.294, 0.887, 0.236, red)
      s.box(dir * 4.053, 0.519, 0, 0.236, 0.887, 6.611, blue)
      s.box(0, 1.005, dir * 3.29, 8.294, 0.149, 0.236, yellow)
      s.box(dir * 4.053, 1.005, 0, 0.236, 0.149, 6.611, yellow)
      for (const other of [-1, 1]) {
        s.cyl(dir * 4.025, 1.74, other * 3.281, 0.204, 3.469, blue)
        s.bulb(dir * 4.025, 3.497, other * 3.281, 0.374, 0.372, 0.37, red, s.satin)
      }
      s.box(0, 3.228, dir * 3.294, 8.291, 0.194, 0.173, orange)
      s.box(dir * 4.025, 3.228, 0, 0.174, 0.194, 6.711, orange)
      for (let k = 0; k <= 44; k++) s.box(dir * 4.027, 2.12, -3.226 + k * 0.147, 0.011, 2.109, 0.011, pale)
      for (let k = 0; k < 14; k++) s.box(dir * 4.027, 1.11 + k * 0.149, 0, 0.011, 0.011, 6.52, pale)
    }
    const ball = new T.IcosahedronGeometry(0.5, 1)
    for (let i = -16; i <= 16; i++)
      for (let j = -13; j <= 13; j++) {
        const tint = [0xb9382b, 0xd9b948, 0x22577e, 0x478167, 0xeba1a8][Math.floor(s.rng() * 5)]
        s.piece(
          ball,
          s.satin,
          tint,
          i * 0.234 + 0.05 * s.rng(),
          0.82 + s.rng() * 0.122,
          j * 0.23,
          0.254,
          0.254,
          0.254,
        )
      }
    // Entry platform, uprights and ladder for the twin slides.
    s.box(0, 2.713, -3.061, 2.871, 0.157, 0.478, red)
    for (const dir of [-1, 1]) {
      s.cyl(dir * 1.391, 1.674, -3.003, 0.128, 2.83, blue)
      s.cyl(dir * 0.438, 1.672, -3.014, 0.071, 2.717, yellow)
    }
    for (let j = 0; j < 9; j++) s.box(0, 0.561 + j * 0.249, -2.991, 0.914, 0.071, 0.094, blue)
    for (let j = 0; j < 2; j++) {
      const tx = j * 1.317 - 0.658
      s.box(tx, 1.729, -0.762, 1.323, 0.133, 4.925, j ? orange : yellow, s.satin, 0, 0.412)
      for (const dir of [-1, 1]) s.box(tx + 0.62 * dir, 1.867, -0.72, 0.113, 0.307, 4.91, red, s.satin, 0, 0.412)
    }
    s.sign('海 洋 球 池     |     请 脱 鞋 入 场', 0, 0.586, 3.42, 3.51, 0.427, '#782935', '#ffd897')
  })
}

function marquee() {
  const map = paper(2048, 384, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 384)
    g.addColorStop(0, '#551929')
    g.addColorStop(0.43, '#942d37')
    g.addColorStop(1, '#391220')
    c.fillStyle = g
    c.fillRect(0, 0, 2048, 384)
    c.strokeStyle = '#d29443'
    c.lineWidth = 5
    c.strokeRect(29, 27, 1990, 328)
    c.strokeStyle = '#edc07b'
    c.lineWidth = 2
    c.strokeRect(40, 38, 1968, 306)
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    c.fillStyle = '#fff0ca'
    c.font = 'bold 188px "SimSun",serif'
    c.fillText('星 梦 乐 园', 1024, 149)
    c.font = 'bold 49px Georgia,serif'
    c.fillStyle = '#ffd08f'
    c.fillText('S T A R D R E A M     •     F U N   P A R K', 1024, 287)
    for (const side of [-1, 1]) {
      for (let j = 0; j < 3; j++) {
        const x = 1024 + side * (658 + j * 124),
          y = 192
        const scale = j === 1 ? 79 : 29
        c.beginPath()
        for (let k = 0; k < 10; k++) {
          const a = (pi * k) / 5 - half
          const r = k % 2 ? scale * 0.409 : scale
          c.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r)
        }
        c.closePath()
        c.fill()
      }
    }
  })
  return new T.MeshBasicMaterial({ map })
}

/** Use the game clock for ride motion so that pausing freezes all of the mechanisms. */
export function playground(s: Space): T.Group & { tickMounts: (seconds: number) => void } {
  const rocking: T.Group[] = []
  s.scene.fog = new T.FogExp2(0x1b1922, 0.031)
  s.scene.background = new T.Color(0x151621)
  s.sun.position.set(3, 7, 5)
  s.sun.color.set(0xf4d0a5)
  s.sun.intensity = 0.51
  s.light.color.set(0xb2bdde)
  s.light.intensity = 0.51
  s.floor(1, 0)
  shell(s, 5.6, 0x445577, 0x1b2436)
  const mural = playMural()
  for (const side of [-1, 1]) {
    for (const direction of [-1, 1]) {
      s.plane(side * 15.965, 2.55, 8.91 * direction, 17.86, 4.61, mural, -side * half)
      s.plane(8.748 * side, 2.55, 17.965 * direction, 14.494, 4.61, mural, direction === 1 ? pi : 0)
    }
    for (const z of [-5.09, 7]) {
      const x = side * 9.5
      s.wall(x, z, 1.027, 1.027, 5.6)
      s.cyl(x, 2.8, z, 1.145, 5.6, blue)
      for (let j = 0; j < 9; j++) s.cyl(x, 0.332 + j * 0.594, z, 1.16, 0.289, j % 2 ? sand : plum)
      for (const h of [0.168, 2.7, 4.883]) s.cyl(x, h, z, 1.231, 0.084, orange)
      s.cyl(x, 4.968, z, 1.217, 0.062, lamp, s.glow)
      s.shadow(x, z, 2.56, 2.56)
    }
    for (let j = 0; j < 5; j++) craneCabinet(s, side * 14.882, 1.491 * j - 2.985, -side * half, j % 2 ? blue : plum)
    suspended(
      s,
      '幸 运 街  /  ARCADE',
      side * 13.992,
      0,
      4.893,
      0.651,
      3.111,
      5.6,
      '#1f5166',
      '#ffdf91',
      -side * half,
    )
    for (let j = 0; j < 3; j++) {
      const x = side * 4.895,
        z = -6.76 - j * 2.37
      mount(s, x, z, -side * 1.16, j, [yellow, red, blue][j], j === 0 ? rocking : undefined)
    }
    // Low upholstered bench seats.
    for (const z of [12.91, -15.334]) {
      const x = side * 9.218
      s.shadow(x, z, 5.95, 2.32)
      s.wall(x, z, 4.153, 0.816, 1.12)
      s.box(x, 0.241, z, 4.107, 0.424, 0.795, mahogany)
      for (let j = -2; j <= 2; j++) {
        s.box(x + j * 0.809, 0.485, z, 0.779, 0.146, 0.812, j % 2 ? blue : plum)
        s.box(x + j * 0.809, 0.803, z + (z > 0 ? 0.324 : -0.324), 0.779, 0.554, 0.163, j % 2 ? blue : plum)
      }
    }
    for (const z of [5.054, 8.013])
      mount(
        s,
        side * (z > 7 ? 4.51 : 6.217),
        z,
        -side * 0.61,
        z > 7 ? (side > 0 ? 0 : 1) : 2,
        z > 7 ? (side > 0 ? yellow : red) : blue,
        z > 7 ? rocking : undefined,
      )
    s.point(side * 2.11, 2.88, -0.63, 0xffb561, 7.4, 6.15)
    s.point(side * 12, 3, 0.178, 0x87bfea, 5.2, 7)
    s.point(side * 4.395, 3.052, 6.588, 0xffd09a, 5.4, 6.8)
  }
  ballPool(s, 10.748, -9.67)
  ballPool(s, -10.748, -9.67)
  // Concentric ceiling trim and pin lights clustered over the roundabout.
  for (const x of [-12, -6, 0, 6, 12])
    for (const z of [-15, -10, -5, 0, 5, 10, 15]) {
      s.box(x, 5.554, z, 5.877, 0.065, 4.879, 0x253147)
      for (let j = 0; j < 12; j++) {
        const dx = x + s.rng() * 5.733 - 2.87,
          dz = z + s.rng() * 4.747 - 2.379
        const r = s.rng() * 0.055 + 0.028
        s.bulb(dx, 5.506, dz, r, r * 0.49, r, j % 3 ? lamp : hot(0x739ed3))
      }
      if (Math.abs(x) > 3 || Math.abs(z) > 6) {
        s.cyl(x, 5.472, z, 0.723, 0.127, steel, s.metal)
        s.cyl(x, 5.396, z, 0.57, 0.043, lamp, s.glow)
      }
    }
  s.cyl(0, 5.359, -2, 12.4, 0.295, plum)
  s.cyl(0, 5.207, -2, 12.286, 0.086, hot(0xffba72), s.glow)
  s.cyl(0, 5.156, -2, 11.983, 0.094, blue)
  for (let j = 0; j < 72; j++) {
    const a = (tau * j) / 72
    s.bulb(5.781 * Math.sin(a), 5.101, -2 + 5.781 * Math.cos(a), 0.118, 0.111, 0.118, j % 7 ? lamp : hot(0x8e5425))
  }
  // Marquee is high enough for a clean sightline to the canopy.
  const board = marquee()
  s.at(0, 4.289, 4.76, 0, () => {
    s.box(0, 0, 0, 6.667, 1.135, 0.286, 0xa36f30, s.metal)
    for (const side of [-1, 1]) {
      s.box(side * 2.678, 0.683, 0, 0.058, 1.339, 0.058, steel, s.metal)
      s.plane(0, 0, side * 0.158, 6.572, 1.113, board, side === 1 ? 0 : pi)
      for (let i = -16; i <= 16; i++)
        s.bulb(i * 0.197, side * 0.523, 0.171, 0.079, 0.079, 0.079, i % 7 ? lamp : hot(0x962f20))
    }
  })
  const ring = new T.RingGeometry(3.518, 3.572, 96)
  s.piece(ring, s.satin, yellow, 0, 0.01, -2, 1, 1, 1, 0, -half)
  s.shadow(0, -2, 10.34, 10.34, 0.94)
  for (let j = 0; j < 6; j++) s.at(0, 0, -2, (j * pi) / 6, () => s.wall(0, 0, 6.658, 1.79, 3.8))
  function tickMounts(seconds: number) {
    for (let i = 0; i < rocking.length; i++) {
      const t = Math.max(0, seconds - i * 0.91)
      const cycle = t % (10 + i * 1.75)
      const drive =
        T.MathUtils.smoothstep(cycle, 0, 0.94) * (1 - T.MathUtils.smoothstep(cycle, 6.8 + i * 0.34, 8 + i * 0.44))
      const phase = cycle * (4.52 + i * 0.21)
      const pivot = rocking[i]
      pivot.rotation.x = 0.137 * drive * Math.sin(phase)
      pivot.position.y = 0.413 + 0.036 * drive * Math.cos(phase)
    }
  }
  return Object.assign(s.put(carousel(), 0, 0, -2), { tickMounts })
}
