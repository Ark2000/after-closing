import * as T from 'three/webgpu'
import { Space, half, pi, hot, paper } from './space'

// World coordinates use metres. Both rooms face the far wall (-Z) from their spawn.
const dark = 0x1c2222,
  steel = 0x6b7372
const ochre = 0xd6a538,
  red = 0x923324
const trim = 0x3a4344,
  wood = 0x81492e,
  veneer = 0x693824,
  beige = 0xc5bfaa

function envelope(s: Space, height: number, wall: number, ceiling: number) {
  const w = s.width,
    d = s.length
  s.box(0, height + 0.08, 0, w + 0.32, 0.16, d + 0.32, ceiling)
  for (const side of [-1, 1]) {
    s.box(0, height / 2, side * (d / 2 + 0.08), w + 0.32, height, 0.16, wall)
    s.box(side * (w / 2 + 0.08), height / 2, 0, 0.16, height, d, wall)
    s.wall(0, side * (d / 2 + 0.08), w + 0.32, 0.16, height)
    s.wall(side * (w / 2 + 0.08), 0, 0.16, d, height)
  }
}

function spill(color: number, intensity: number) {
  const map = paper(128, 128, (g) => {
    const fade = g.createRadialGradient(64, 64, 0, 64, 64, 64)
    fade.addColorStop(0, '#fff')
    fade.addColorStop(0.38, '#ffffff89')
    fade.addColorStop(0.78, '#ffffff18')
    fade.addColorStop(1, '#fff0')
    g.fillStyle = fade
    g.fillRect(0, 0, 128, 128)
  })
  return new T.MeshBasicMaterial({
    map,
    color,
    transparent: true,
    opacity: intensity,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
}

function paintedConcrete(s: Space) {
  const map = paper(256, 512, (g) => {
    g.fillStyle = '#deddd6'
    g.fillRect(0, 0, 256, 512)
    const ao = g.createLinearGradient(0, 0, 0, 512)
    ao.addColorStop(0, '#14171cbc')
    ao.addColorStop(0.13, '#15161217')
    ao.addColorStop(0.45, '#15161201')
    ao.addColorStop(1, '#2c2416e6')
    g.fillStyle = ao
    g.fillRect(0, 0, 256, 512)
    for (let k = 0; k < 110; k++) {
      g.fillStyle = 'rgba(32,28,21,' + s.rng() * 0.096 + ')'
      g.fillRect(s.rng() * 256, 0, 1 + s.rng() * 11, 29 + s.rng() * 111)
    }
    g.fillStyle = '#21211e33'
    for (let k = 0; k < 11923; k++) g.fillRect(s.rng() * 256, s.rng() * 512, s.rng() * 2.3, 0.84)
    for (const x of [1, 253])
      for (let k = 0; k < 122; k++) {
        g.fillRect(x + (x === 1 ? 0 : -s.rng() * 4), s.rng() * 512, 1 + s.rng() * 5, s.rng() * 7)
      }
    for (const y of [122, 213, 293, 372]) {
      g.fillStyle = '#41382944'
      g.fillRect(0, y, 256, 1.8)
      g.fillStyle = '#efeee878'
      g.fillRect(0, y + 2, 256, 1.6)
    }
  })
  return new T.MeshStandardMaterial({ map, roughness: 0.88 })
}

/** Hard-surface shell shared by the abandoned cars. */
function carForm(rows: number[][]) {
  const pos: number[] = [],
    idx: number[] = []
  let last = 0
  for (const [y, w, rear, front] of rows) {
    const k = pos.length / 3
    for (const [x, z] of [
      [0, front],
      [w * 0.84, front - 0.05],
      [w, front - 0.29],
      [w, rear + 0.28],
      [w * 0.84, rear + 0.055],
      [0, rear],
      [-w * 0.84, rear + 0.055],
      [-w, rear + 0.28],
      [-w, front - 0.29],
      [-w * 0.84, front - 0.05],
    ]) {
      pos.push(x, y, z)
    }
    if (k)
      for (let j = 0; j < 10; j++) {
        const a = last + j,
          b = last + ((j + 1) % 10)
        idx.push(a, b, b + 10, b + 10, a + 10, a)
      }
    last = k
  }
  for (let i = 1; i < 9; i++) idx.push(last, last + i, last + i + 1, 0, i + 1, i)
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

function parkedCars(s: Space) {
  const body = carForm([
    [0.19, 0.783, -2.09, 2.14],
    [0.32, 0.872, -2.18, 2.21],
    [0.58, 0.887, -2.18, 2.2],
    [0.718, 0.88, -2.16, 2.135],
    [0.788, 0.825, -2.1, 1.89],
    [0.84, 0.815, -1.89, 1.06],
  ])
  const glass = carForm([
    [0.792, 0.807, -1.652, 1.035],
    [0.86, 0.801, -1.61, 0.958],
    [1.292, 0.715, -1.103, 0.314],
    [1.349, 0.681, -1.032, 0.207],
  ])
  const roof = carForm([
    [1.319, 0.712, -1.067, 0.274],
    [1.368, 0.675, -0.996, 0.204],
    [1.401, 0.535, -0.862, 0.134],
  ])
  const rim = new T.CylinderGeometry(0.5, 0.5, 1, 14)
  const panes = new T.MeshStandardMaterial({ color: 0xb0c7d4, roughness: 0.18, metalness: 0.42 })
  const registration = s.label('金 A·M347', '#263a5d', '#c6d2cc', '600', 3.6, 0.78)
  function car(x: number, z: number, yaw: number, color: number) {
    s.at(x, 0, z, yaw, () => {
      s.wall(0, 0, 1.88, 4.45, 1.44)
      s.shadow(0, 0, 3.66, 6.65, 0.9)
      s.shadow(0, 0, 2.65, 5.9, 0.9)
      s.piece(body, s.satin, color, 0, 0, 0, 1, 1, 1)
      s.piece(glass, panes, 0x293636, 0, 0, 0, 1, 1, 1)
      s.piece(roof, s.satin, color, 0, 0, 0, 1, 1, 1)
      for (const side of [-1, 1]) {
        s.box(0.755 * side, 1.072, -0.369, 0.078, 0.55, 0.118, 0x101213, s.satin, 0, 0, 0.145 * side)
        s.box(0.718 * side, 1.08, 0.616, 0.084, 0.861, 0.065, color, s.satin, 0, -0.933, 0.141 * side)
        s.box(0.712 * side, 1.082, -1.307, 0.112, 0.786, 0.16, color, s.satin, 0, 0.834, 0.142 * side)
        s.box(0.82 * side, 0.812, -0.243, 0.015, 0.016, 2.61, 0xc1c4bb, s.metal)
        s.box(0.891 * side, 0.397, -0.13, 0.012, 0.051, 3.04, dark)
        s.box(0.893 * side, 0.576, -0.389, 0.008, 0.414, 0.012, dark)
        for (const at of [-1.082, -0.257]) s.box(0.89 * side, 0.691, at, 0.031, 0.038, 0.146, steel, s.metal)
        s.box(0.869 * side, 0.855, 0.635, 0.19, 0.059, 0.105, dark)
        s.bulb(0.966 * side, 0.898, 0.631, 0.188, 0.12, 0.194, color, s.satin)
        for (const wheel of [-1.388, 1.354]) {
          s.piece(rim, s.satin, 0x101213, 0.815 * side, 0.316, wheel, 0.646, 0.227, 0.646, 0, 0, half)
          s.piece(rim, s.metal, 0xb4b1aa, 0.928 * side, 0.316, wheel, 0.427, 0.034, 0.427, 0, 0, half)
          s.piece(rim, s.satin, dark, 0.949 * side, 0.316, wheel, 0.334, 0.021, 0.334, 0, 0, half)
          for (let k = 0; k < 3; k++)
            s.box(0.96 * side, 0.316, wheel, 0.016, 0.355, 0.046, 0xbcc2ba, s.metal, 0, (k * pi) / 3)
          s.shadow(0.838 * side, wheel, 0.58, 1.15, 0.9)
        }
        s.box(0.572 * side, 0.625, 2.184, 0.399, 0.152, 0.057, 0x98a8ab, s.metal, 0.19 * side)
        s.box(0.741 * side, 0.623, 2.159, 0.067, 0.141, 0.037, ochre, s.satin, 0.19 * side)
        s.box(0.577 * side, 0.638, -2.155, 0.425, 0.131, 0.059, 0x99271d, s.satin, -0.189 * side)
        s.box(0.594 * side, 0.655, -2.184, 0.292, 0.024, 0.021, 0xc4512d, s.satin, -0.189 * side)
      }
      s.box(0, 0.579, 2.207, 0.713, 0.215, 0.052, dark)
      for (let k = 0; k < 4; k++) s.box(0, 0.529 + k * 0.042, 2.235, 0.683, 0.012, 0.017, steel, s.metal)
      for (const side of [-1, 1]) {
        s.box(0, 0.298, 2.197 * side, 1.419, 0.114, 0.048, 0x252728)
        s.plane(0, 0.391, 2.228 * side, 0.42, 0.116, registration, side < 0 ? pi : 0)
      }
    })
  }
  // Each 16 m repeat has the same silhouette, including the empty spaces.
  for (const offset of [-16, 0, 16]) {
    car(-6.15, offset + 3.95, half, 0xaba897)
    car(6.12, offset - 1.32, -half, 0x323e4b)
    car(-12.14, offset - 6.61, -half, 0x464647)
    car(17.98, offset + 6.55, -half, 0x692727)
    car(-17.91, offset - 1.3, half, 0x3a4542)
  }
}

export function garage(s: Space): T.Mesh[] {
  envelope(s, 3.65, 0x80837b, 0x626765)
  s.floor(2, 0.13, 8)
  s.light.color.set(0xa7c9ca)
  s.light.groundColor.set(0x887665)
  s.light.intensity = 0.29
  s.sun.color.set(0xbcd8d9)
  s.sun.intensity = 0.19
  s.scene.fog = new T.FogExp2(0x102122, 0.062)
  const stripes = paper(256, 256, (g) => {
    g.fillStyle = '#202625'
    g.fillRect(0, 0, 256, 256)
    g.lineWidth = 48
    g.strokeStyle = '#e8b738'
    for (let k = -2; k < 4; k++) {
      g.beginPath()
      g.moveTo(0, k * 102)
      g.lineTo(256, k * 102 + 147)
      g.stroke()
    }
  })
  const bumper = new T.MeshStandardMaterial({ map: stripes, roughness: 0.7 })
  const concrete = paintedConcrete(s)
  const wash = spill(0x90dbd7, 0.097)
  const halo = spill(0xa4e8e4, 0.117)
  const skidmarks = paper(128, 512, (g) => {
    for (let k = 0; k < 3173; k++) {
      g.fillStyle = 'rgba(31,28,23,' + s.rng() * 0.075 + ')'
      const edge = (s.rng() + s.rng() + s.rng()) * 0.333
      g.fillRect(edge * 128, s.rng() * 528 - 16, 1 + s.rng() * 1.7, s.rng() * 19)
    }
  })
  const rubber = new T.MeshBasicMaterial({ map: skidmarks, transparent: true, opacity: 0.334, depthWrite: false })
  const bright = hot(0xd3fff4, 3.8)
  const labels: T.Mesh[] = []
  const id = s.label('B3', '#863624', '#f4deaf', '800', 1.48, 1)
  const sign = s.label('↑    车辆出口    EXIT     ↑', '#1b292b', '#e1ead6', '600', 6.4, 0.727)
  const warning = s.label('限速  5   ·   请勿鸣笛', '#9b4d26', '#eae1c3', '600', 6, 0.84)
  const pipe = new T.CylinderGeometry(0.5, 0.5, 1, 12)
  // Concrete retaining walls, lanes and stops.
  for (const side of [-1, 1]) {
    s.at(side * 22, 0, 0, -side * half, () => {
      s.box(0, 0.533, 0.028, 60, 1.065, 0.049, 0x484c44)
      s.box(0, 1.179, 0.029, 60, 0.173, 0.05, red)
      s.box(0, 0.098, 0.063, 60, 0.195, 0.121, 0x272e2b)
      for (let z = -24; z <= 24; z += 8) {
        s.box(z, 2.003, 0.068, 1.578, 0.89, 0.122, 0x343931)
        for (let k = 0; k < 8; k++) s.box(z, 1.664 + 0.097 * k, 0.136, 1.49, 0.05, 0.074, steel)
      }
    })
    for (const end of [-1, 1]) {
      s.box(11.99 * side, 0.533, 29.97 * end, 19.98, 1.066, 0.043, 0x494e46)
      s.box(11.99 * side, 1.196, 29.97 * end, 19.98, 0.163, 0.043, red)
      s.box(11.99 * side, 0.089, 29.926 * end, 19.98, 0.178, 0.12, 0x262a2b)
    }
    for (const lane of [2.522, 9.541, 14.484]) {
      s.box(side * lane, 0.004, 0, 0.089, 0.007, 59.97, ochre)
    }
    for (let z = -24; z <= 24; z += 8) {
      s.plane(0.798 * side, 0.014, z, 0.53, 7.999, rubber, 0, -half)
      s.plane(5.471 * side, 0.014, z + 3.91, 0.378, 5.31, rubber, half, -half)
    }
    for (let i = -10; i <= 10; i++) {
      const z = (i * 8) / 3
      for (const x of [6, 12, 18]) {
        s.box(side * x, 0.003, z, 5.15, 0.005, 0.076, 0xe2dcc3)
        const stop = side * (x + 0.0 + (x === 12 ? -1.82 : 1.82))
        s.box(stop, 0.067, z + 1.333, 0.158, 0.135, 1.49, 0x20231f)
        for (const d of [-1, 1]) s.box(stop, 0.073, z + 1.333 + 0.399 * d, 0.165, 0.143, 0.284, ochre)
      }
    }
    s.box(side * 2.267, 3.142, 0, 0.517, 0.322, 59.98, steel, s.metal)
    for (const [x, y, d, c] of [
      [0.745, 3.032, 0.108, red],
      [0.985, 3.036, 0.139, red],
      [1.266, 3.073, 0.091, steel],
      [5.675, 3.097, 0.159, red],
      [10.23, 3.042, 0.097, steel],
      [15.235, 3.052, 0.112, red],
    ]) {
      s.piece(pipe, s.satin, c, x * side, y, 0, d, 59.97, d, 0, half)
    }
    for (let k = -14; k <= 14; k++) {
      s.box(side * 2.267, 3.142, k * 2, 0.537, 0.341, 0.045, 0x444a49, s.metal)
      s.box(side * 1.003, 2.949, k * 2, 0.77, 0.035, 0.069, trim)
      s.box(side * 1.313, 3.273, k * 2, 0.028, 0.645, 0.028, steel)
    }
  }
  for (let z = -24; z <= 24; z += 8) {
    s.box(0, 3.431, z, 44, 0.435, 0.697, 0x85867f)
    s.piece(pipe, s.satin, red, 0, 3.054, z - 1.12, 0.123, 43.99, 0.123, 0, 0, half)
    const row = new T.InstancedMesh(new T.PlaneGeometry(0.86, 0.58), id, 16)
    row.name = 'Level marking ' + z
    let index = 0
    for (let x = -21; x <= 21; x += 6) {
      s.box(x, 1.741, z, 0.88, 3.481, 0.797, 0xb0b4aa, concrete)
      s.box(x, 1.473, z, 0.89, 1.182, 0.806, red)
      s.box(x, 2.113, z, 0.89, 0.049, 0.806, ochre)
      s.box(x, 0.457, z, 0.917, 0.914, 0.844, 0x242926)
      s.box(x, 0.081, z, 0.96, 0.162, 0.901, 0x303431)
      s.shadow(x, z, 2.66, 2.61, 0.84)
      s.wall(x, z, 0.928, 0.855, 3.49)
      for (const side of [-1, 1]) {
        row.setMatrixAt(
          index++,
          new T.Matrix4().makeRotationY(side > 0 ? 0 : pi).setPosition(x, 1.619, z + 0.407 * side),
        )
        s.plane(x, 0.503, z + 0.425 * side, 0.896, 0.635, bumper, side === 1 ? 0 : pi)
        s.plane(x + 0.46 * side, 0.503, z, 0.826, 0.635, bumper, side * half)
        s.box(x + 0.45 * side, 1.641, z, 0.017, 0.194, 0.496, ochre)
      }
    }
    s.root.add(row)
    labels.push(row)
    // Overhead guidance and a concrete-painted arrow in the lane.
    if (z % 16 === 0) {
      s.box(0, 2.561, z, 2.821, 0.481, 0.117, 0x111c1d)
      s.plane(0, 2.56, z + 0.061, 2.755, 0.424, sign)
      s.plane(0, 2.56, z - 0.061, 2.755, 0.424, warning, pi)
      for (const side of [-1, 1]) s.box(0.907 * side, 3.04, z, 0.033, 0.517, 0.033, steel)
    }
    s.box(0, 0.006, z + 2.394, 0.26, 0.007, 1.978, 0xe0d7b6)
    for (const side of [-1, 1]) {
      s.box(0.337 * side, 0.006, z + 1.759, 0.233, 0.007, 1.071, 0xe0d7b6, s.satin, 0.719 * side)
    }
    for (let x = -18; x <= 18; x += 6) {
      const lit = x === 0 || (x + z) % 4 === 0
      s.box(x, 3.076, z + 3.94, 1.997, 0.087, 0.374, 0x646b6b)
      for (const side of [-1, 1]) {
        s.box(x + 0.632 * side, 3.365, z + 3.94, 0.02, 0.569, 0.021, steel)
        s.box(x, 3.006, z + 3.94 + 0.086 * side, 1.875, 0.055, 0.067, lit ? bright : 0x777b72, lit ? s.glow : s.satin)
      }
      if (lit) {
        s.plane(x, 0.013, z + 3.94, 7.1, 6.2, wash, 0, -half)
        s.plane(x, 3.638, z + 3.94, 4.67, 2.27, wash, 0, half)
        for (const a of [0, pi]) s.plane(x, 2.997, z + 3.94, 3.423, 0.761, halo, a)
      }
    }
    s.point(0, 2.905, z + 3.94, z % 16 === 0 ? 0xe1f3e0 : 0xa7dddc, 8.7, 8.87)
  }
  parkedCars(s)
  return labels
}

/** Wall-mounted duty roster and the power-frozen analogue clock. */
function roster(s: Space) {
  const map = paper(896, 512, (g) => {
    g.fillStyle = '#dcd9bd'
    g.fillRect(0, 0, 896, 512)
    g.fillStyle = '#762a21'
    g.font = '600 36px "Microsoft YaHei"'
    g.fillText('金 海 广 场     夜 班 交 接 记 录', 143, 63)
    g.strokeStyle = '#52594a'
    g.lineWidth = 2
    const xs = [29, 180, 375, 575, 729, 865]
    g.font = '24px SimSun'
    g.textAlign = 'center'
    const titles = ['岗位', '值班时间', '负责人', '复核', '状态']
    const offices = ['广播室', '总服务台', '停车场', '机电科', '陈列组', '保安部']
    for (let j = 0; j < 7; j++)
      for (let i = 0; i < 5; i++) {
        const top = 95 + j * 54,
          mid = (xs[i] + xs[i + 1]) / 2
        g.strokeRect(xs[i], top, xs[i + 1] - xs[i], 54)
        g.fillStyle = j === 0 ? '#242928' : '#283d51'
        if (j === 0) g.fillText(titles[i], mid, top + 35)
        else if (i === 0) g.fillText(offices[j - 1], mid, top + 35)
        else if (i === 1) g.fillText('22:00 — 08:00', mid, top + 35)
        else if (i === 4 && j !== 5) g.fillText('已交班', mid, top + 35)
        else if (j !== 5) {
          g.beginPath()
          for (let k = 0; k < 15; k++) g.lineTo(mid - 39 + k * 5, top + 31 + Math.sin(k * (i + j) + 3) * 13)
          g.stroke()
        }
      }
    g.lineWidth = 4
    g.strokeStyle = '#ad3428'
    g.beginPath()
    g.ellipse(787, 391, 53, 19, -0.15, 0, 2 * pi)
    g.stroke()
  })
  const frame = new T.MeshStandardMaterial({ map, roughness: 0.87 })
  const face = paper(256, 256, (g) => {
    g.fillStyle = '#d9dacd'
    g.fillRect(0, 0, 256, 256)
    g.translate(128, 128)
    g.fillStyle = '#303333'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    for (let i = 0; i < 60; i++) {
      g.fillRect(-1, -121, i % 5 ? 1.5 : 3, i % 5 ? 5 : 11)
      if (i % 5 === 0) {
        g.save()
        g.translate(0, -91)
        g.rotate((-i * pi) / 30)
        g.font = 'bold 25px Arial'
        g.fillText(String(i === 0 ? 12 : i / 5), 0, 0)
        g.restore()
      }
      g.rotate(pi / 30)
    }
    for (const [angle, length, thickness] of [
      [(11.783 * pi) / 6, 61, 7],
      [(47 * pi) / 30, 97, 5],
      [(19 * pi) / 30, 108, 2],
    ]) {
      g.save()
      g.rotate(angle)
      g.fillStyle = length > 100 ? '#a23928' : '#161811'
      g.fillRect(-thickness / 2, -length, thickness, length + 12)
      g.restore()
    }
  })
  const faceMaterial = new T.MeshStandardMaterial({ map: face })
  return function board(x: number, z: number, yaw: number) {
    s.at(x, 0, z, yaw, () => {
      s.box(0, 1.706, 0.03, 2.037, 1.198, 0.06, trim)
      s.plane(0, 1.706, 0.064, 1.991, 1.151, frame)
      s.piece(s.round, s.satin, dark, 0, 2.653, 0.062, 0.536, 0.088, 0.536, 0, half)
      s.piece(new T.CircleGeometry(0.243, 48), faceMaterial, 0xffffff, 0, 2.653, 0.11, 1, 1, 1)
    })
  }
}

function archive(s: Space, code: number) {
  // Each bay has a lip, a card holder, and independently filled shelves.
  s.wall(0, 0, 1.27, 0.5, 2.22)
  s.shadow(0, 0, 2.4, 1.54)
  s.box(0, 1.084, -0.206, 1.24, 2.168, 0.057, trim)
  for (const side of [-1, 1]) s.box(0.608 * side, 1.11, 0, 0.051, 2.22, 0.47, 0x919789)
  s.box(0, 0.072, 0, 1.232, 0.141, 0.46, 0x616a60)
  const covers = [0x957549, 0xb28e5b, 0x986c45, 0x344e5e, 0x707a6f, 0x437074]
  for (let j = 0; j < 5; j++) {
    const y = 0.149 + j * 0.398
    s.box(0, y, 0, 1.24, 0.034, 0.478, 0x919789)
    const count = 10 + Math.floor(s.rng() * 6)
    const pad = s.rng() * (1.15 - count * 0.074)
    for (let i = 0; i < count; i++) {
      const x = -0.543 + pad + i * 0.074
      const color = covers[(j + code + Math.floor(i / 9)) % covers.length]
      const h = 0.304 + s.rng() * 0.041
      const z = 0.014 + s.rng() * 0.034
      s.box(x, y + 0.018 + h * 0.5, z, 0.068, h, 0.335, color)
      s.box(x, y + h - 0.076, z + 0.169, 0.047, 0.098, 0.005, 0xd4c9a8)
      s.box(x, y + 0.075, z + 0.17, 0.022, 0.015, 0.006, dark)
    }
  }
  s.box(0, 2.166, 0, 1.274, 0.075, 0.48, 0x93968a)
  s.box(0, 2.166, 0.249, 0.28, 0.059, 0.013, 0xd7d2b9)
}

function oak(s: Space) {
  let surface = s.mats.get('desk-veneer')
  if (surface) return surface
  const map = paper(768, 256, (g) => {
    g.fillStyle = '#f1ded0'
    g.fillRect(0, 0, 768, 256)
    for (let j = 0; j < 1800; j++) {
      g.lineWidth = s.rng() * 0.72 + 0.09
      g.strokeStyle = 'rgba(61,40,23,' + s.rng() * 0.26 + ')'
      const y = s.rng() * 256
      g.beginPath()
      for (let i = 0; i <= 24; i++) {
        g.lineTo(i * 32, y + Math.sin(i * 0.3 + y * 0.1) * 4 + Math.sin(i * 0.41 + y * 0.026) * 2 + s.rng() * 0.97)
      }
      g.stroke()
    }
  })
  surface = new T.MeshStandardMaterial({ map, roughness: 0.42, metalness: 0.037 })
  s.mats.set('desk-veneer', surface)
  return surface
}

function officeNotices(s: Space) {
  const sections = [
    [
      '夜班管理规定',
      '01   交班前核对各楼层人数。',
      '02   不得擅离所分配的岗位。',
      '03   卷帘落下后请关闭照明。',
      '04   如广播点名，请到岗。',
    ],
    [
      '陈列部通知',
      '各楼层值班人员请注意',
      '本月起，橱窗陈列每日轮换。',
      '玻璃内侧如有指纹或水雾，',
      '请及时通知保洁人员。',
    ],
  ]
  return sections.map((lines) => {
    const map = paper(384, 512, (g) => {
      g.fillStyle = '#f1e7d1'
      g.fillRect(0, 0, 384, 512)
      g.fillStyle = '#872c25'
      g.font = 'bold 32px SimSun'
      g.textAlign = 'center'
      g.fillText('金海广场管理处', 192, 56)
      g.fillRect(22, 71, 340, 3)
      g.fillStyle = '#302f2b'
      g.font = 'bold 26px SimSun'
      g.fillText(lines[0], 192, 127)
      g.textAlign = 'left'
      g.font = '20px SimSun'
      for (let j = 1; j < lines.length; j++) g.fillText(lines[j], 28, 149 + j * 46)
      g.fillText('行政管理部', 219, 439)
      g.beginPath()
      g.arc(272, 418, 55, 0, 2 * pi)
      g.strokeStyle = '#b5372d'
      g.lineWidth = 4
      g.stroke()
      g.fillStyle = '#ab342f'
      g.font = '35px Arial'
      g.fillText('★', 255, 430)
    })
    return new T.MeshStandardMaterial({ map, roughness: 0.96 })
  })
}

function taskLamp(s: Space, switchOn: boolean) {
  const green = 0x284539,
    brass = 0x99723b
  s.cyl(0, 0.019, 0, 0.217, 0.039, green)
  s.cyl(0, 0.049, 0, 0.137, 0.029, brass, s.metal)
  s.cyl(0, 0.263, 0, 0.031, 0.438, brass, s.metal)
  s.box(0.079, 0.478, 0, 0.164, 0.022, 0.025, brass, s.metal)
  s.bulb(0.173, 0.465, 0, 0.236, 0.203, 0.27, green, s.satin)
  s.cyl(0.173, 0.397, 0, 0.245, 0.043, green)
  s.cyl(0.173, 0.373, 0, 0.213, 0.014, switchOn ? hot(0xffcb77, 4) : beige, switchOn ? s.glow : s.satin)
  if (switchOn) {
    s.point(0.171, 0.281, 0.033, 0xffb363, 1.72, 3.1)
    s.plane(0.176, 0.005, 0.038, 0.887, 0.793, spill(0xffb241, 0.221), 0, -half)
  }
}

function officeDesk(s: Space, hero: boolean, active: boolean) {
  const w = hero ? 2.79 : 1.879
  const d = hero ? 1.204 : 0.908
  const e = w / 2
  s.wall(0, 0, w, d, 0.782)
  s.shadow(0, 0, w + 1.37, d + 1.84, 0.83)
  s.box(0, 0.741, 0, w, 0.078, d, 0x9d6041, oak(s))
  s.box(0, 0.715, 0, w + 0.012, 0.019, d + 0.011, 0x432d22)
  s.box(0, 0.47, -d / 2 + 0.1, w - 0.123, 0.457, 0.054, veneer)
  for (const side of [-1, 1]) {
    s.box((e - 0.088) * side, 0.352, 0, 0.074, 0.704, d - 0.076, veneer)
    s.box((e - 0.088) * side, 0.031, 0, 0.083, 0.061, d - 0.059, dark)
  }
  s.box(-e + 0.316, 0.386, 0.016, 0.434, 0.643, d - 0.12, 0x45281d)
  for (let i = 0; i < 3; i++) {
    s.box(-e + 0.316, 0.173 + i * 0.212, d / 2 - 0.031, 0.414, 0.194, 0.041, wood)
    s.box(-e + 0.316, 0.209 + i * 0.212, d / 2 - 0.004, 0.127, 0.018, 0.023, 0xa09e8b, s.metal)
  }
  // The tower sits below the worktop, leaving the surface free for the interactive display.
  s.box(e - 0.331, 0.275, 0.067, 0.238, 0.542, 0.519, beige)
  s.box(e - 0.331, 0.28, 0.335, 0.232, 0.51, 0.022, 0xbab29a)
  for (let j = 0; j < 2; j++) {
    s.box(e - 0.331, 0.491 - j * 0.058, 0.35, 0.202, 0.052, 0.012, 0x9e9987)
    s.box(e - 0.331, 0.499 - j * 0.058, 0.358, 0.167, 0.009, 0.005, dark)
  }
  for (let j = 0; j < 7; j++) s.box(e - 0.331, 0.069 + j * 0.023, 0.35, 0.194, 0.009, 0.012, 0x504f47)
  s.box(e - 0.331, 0.355, 0.355, 0.047, 0.026, 0.012, 0x66645a)
  s.box(e - 0.381, 0.35, 0.36, 0.015, 0.009, 0.013, active ? hot(0x50c685, 2) : dark, active ? s.glow : s.satin)
  s.at(-e + 0.166, 0.78, -d * 0.25, 0, () => taskLamp(s, active))
  s.at(e - 0.17, 0.78, -d * 0.289, 0, () => {
    s.cyl(0, 0.055, 0, 0.094, 0.11, steel, s.metal)
    s.cyl(0, 0.108, 0, 0.082, 0.008, dark)
    for (let j = 0; j < 7; j++) {
      s.box(
        (s.rng() - 0.5) * 0.054,
        0.143,
        (s.rng() - 0.5) * 0.045,
        0.009,
        0.143 + s.rng() * 0.024,
        0.009,
        [0xa84a23, 0x27486c, 0x252f34][j % 3],
        s.satin,
        0,
        0,
        (s.rng() - 0.5) * 0.368,
      )
    }
  })
  s.at(e - 0.22, 0.78, 0.133, 0, () => {
    for (let i = 0; i < 8; i++) {
      const a = (s.rng() - 0.5) * 0.207
      s.box(s.rng() * 0.028, i * 0.019 + 0.009, 0, 0.265, 0.018, 0.334, i % 3 === 0 ? 0xb09263 : 0xddd3b7, s.satin, a)
    }
    s.box(0, 0.16, 0.066, 0.109, 0.003, 0.041, 0x7c3122)
  })
  if (hero) {
    s.at(-e + 0.188, 0.78, 0.202, 0.158, () => {
      s.box(0, 0.055, 0, 0.252, 0.109, 0.213, dark, s.satin, 0, 0.16)
      s.box(0, 0.125, -0.071, 0.263, 0.069, 0.047, trim)
      for (const side of [-1, 1]) s.box(0.112 * side, 0.112, -0.071, 0.076, 0.085, 0.073, trim)
      for (let j = 0; j < 3; j++)
        for (let i = 0; i < 4; i++) {
          s.box(
            (j - 1) * 0.038,
            0.119 - i * 0.005,
            -0.016 + i * 0.031,
            0.031,
            0.009,
            0.026,
            i === 3 ? 0x9d372a : beige,
          )
        }
      for (let j = 0; j < 9; j++) s.cyl(-0.144, 0.042, -0.073 + j * 0.016, 0.027, 0.032, dark)
    })
    return
  }
  // CRT chassis, bevelled bezel, glass and separate keyboard.
  s.cyl(0, 0.824, -0.136, 0.323, 0.086, beige)
  s.box(0, 1.09, -0.148, 0.504, 0.443, 0.444, beige)
  s.box(0, 1.09, 0.079, 0.529, 0.466, 0.076, 0xb4b2a2)
  s.box(0, 1.105, 0.119, 0.454, 0.356, 0.013, 0x383f39)
  s.box(0, 1.106, 0.13, 0.428, 0.328, 0.014, 0x142120, s.metal)
  for (let i = 0; i < 5; i++) s.box(0.042 + i * 0.028, 0.892, 0.128, 0.02, 0.014, 0.011, steel)
  s.box(0.201, 0.892, 0.128, 0.018, 0.012, 0.01, hot(0xf4994e, 1.2), s.glow)
  for (let j = 0; j < 7; j++) s.box(0, 1.124 + j * 0.017, -0.373, 0.397, 0.006, 0.011, trim)
  s.box(0, 0.797, 0.298, 0.477, 0.032, 0.173, beige)
  for (let j = 0; j < 5; j++) s.box(0, 0.819, 0.237 + j * 0.03, 0.442, 0.016, 0.026, 0x969582)
  s.bulb(0.315, 0.805, 0.315, 0.067, 0.048, 0.109, beige, s.satin)
  s.at(0.016, 0, 1.042, 0.238, () => {
    s.wall(0, 0, 0.622, 0.611, 1.154)
    s.shadow(0, 0, 1.185, 1.293, 0.81)
    s.cyl(0, 0.272, 0, 0.056, 0.457, steel, s.metal)
    for (let n = 0; n < 5; n++)
      s.at(0, 0, 0, (n * 2 * pi) / 5, () => {
        s.box(0, 0.087, 0.132, 0.042, 0.043, 0.274, trim)
        s.bulb(0, 0.041, 0.255, 0.056, 0.082, 0.067, dark, s.satin)
      })
    s.box(0, 0.499, 0, 0.486, 0.087, 0.472, 0x253436)
    s.box(0, 0.763, 0.212, 0.048, 0.471, 0.033, dark)
    s.box(0, 0.897, 0.228, 0.469, 0.437, 0.087, 0x324044, s.satin, 0, 0.117)
  })
}

export function office(s: Space): void {
  envelope(s, 3.16, 0xa09f90, 0x888d8b)
  s.floor(2, 0.039)
  s.light.color.set(0xadc5cb)
  s.light.groundColor.set(0x93836d)
  s.light.intensity = 0.446
  s.sun.color.set(0xd5e3d9)
  s.sun.intensity = 0.221
  s.scene.fog = new T.FogExp2(0x162322, 0.025)
  const steelBlue = 0x465f60
  const notices = officeNotices(s)
  const lightSpill = spill(0x8bd3d4, 0.082)
  s.box(0, 2.498, 1.561, 2.322, 0.382, 0.078, trim)
  for (const side of [-1, 1]) {
    s.box(side * 0.881, 2.905, 1.561, 0.023, 0.513, 0.023, steel)
    s.sign(
      '管理处    │    MANAGEMENT',
      0,
      2.499,
      1.561 + 0.042 * side,
      2.267,
      0.331,
      '#263e3f',
      '#d3c7a8',
      '600',
      side === 1 ? 0 : pi,
      0.658,
    )
  }
  for (const side of [-1, 1]) {
    s.box(6.979 * side, 0.609, 0, 0.04, 1.218, 22, steelBlue)
    s.box(6.964 * side, 1.239, 0, 0.068, 0.044, 22, trim)
    s.box(6.948 * side, 0.059, 0, 0.089, 0.118, 22, dark)
    s.box(4.206 * side, 0.609, -10.98, 5.565, 1.218, 0.04, steelBlue)
    s.box(4.206 * side, 1.239, -10.957, 5.565, 0.044, 0.068, trim)
    s.box(4.206 * side, 0.059, -10.944, 5.565, 0.118, 0.089, dark)
    // Glass-walled archive bays. The breaks allow walking through both ends.
    for (const [lo, hi] of [
      [-8.135, 0.91],
      [3.284, 7.744],
    ]) {
      const count = lo < 0 ? 6 : 3,
        w = (hi - lo) / count
      s.wall(2.64 * side, (lo + hi) / 2, 0.104, hi - lo, 3.157, 1.578, true)
      s.box(2.64 * side, 0.388, (lo + hi) / 2, 0.076, 0.776, hi - lo, 0x45585a)
      for (const y of [0.097, 0.79, 2.538, 3.105]) s.box(2.64 * side, y, (lo + hi) / 2, 0.105, 0.069, hi - lo, trim)
      for (let j = 0; j < count; j++) {
        const z = lo + (j + 0.5) * w
        s.box(2.64 * side, 1.957, z, 0.014, 2.316, w - 0.026, 0xc6d7d6, s.glass)
        s.box(2.64 * side, 1.519, z, 0.018, 0.064, w - 0.042, 0x9aaead)
        s.box(2.64 * side, 1.456, z, 0.018, 0.017, w - 0.042, 0x9aaead)
      }
      for (let j = 0; j <= count; j++) s.box(2.64 * side, 1.578, lo + w * j, 0.103, 3.156, 0.058, trim)
    }
    for (let i = 0; i < 7; i++) s.at(6.641 * side, 0, -9.832 + i * 1.316, -side * half, () => archive(s, i))
    for (let j = 0; j < 3; j++) s.at((2.231 + 1.313 * j) * side, 0, -10.604, 0, () => archive(s, j + 3))
    for (const z of [5.511, -1.808, -6.332])
      s.at(4.41 * side, 0, z, 0.0, () => officeDesk(s, false, z === 5.511 && side < 0))
    s.at(4.22 * side, 0, 9.877, pi, () => officeDesk(s, false, false))
    // Two rows of index drawers, low enough to see across the partitions.
    for (const z of [-6.714, -5.521, 5.094, 6.287]) {
      s.at(2.213 * side, 0, z, -half * side, () => {
        s.wall(0, 0, 1.149, 0.593, 1.33)
        s.shadow(0, 0, 1.78, 1.525, 0.73)
        s.box(0, 0.667, 0, 1.144, 1.334, 0.588, trim)
        for (let i = 0; i < 2; i++)
          for (let j = 0; j < 4; j++) {
            const x = (i - 0.5) * 0.561,
              y = 0.193 + j * 0.315
            s.box(x, y, 0.301, 0.539, 0.293, 0.063, 0x778079)
            s.box(x, y + 0.043, 0.354, 0.177, 0.044, 0.059, steel, s.metal)
            s.box(x, y - 0.044, 0.337, 0.139, 0.034, 0.008, 0xc8bda0)
          }
      })
    }
    s.sign(
      side < 0 ? '01  │  行政档案' : '02  │  营运管理',
      2.571 * side,
      2.282,
      0.121,
      1.159,
      0.243,
      '#293e41',
      '#bdb893',
      '600',
      -half * side,
    )
    for (const z of [-0.281, 3.827]) {
      s.at(2.597 * side, 0, z, -half * side, () => {
        s.piece(s.board, notices[side > 0 ? 1 : 0], 0xffffff, 0, 1.602, 0, 0.382, 0.513, 1, 0, 0, 0.036 * side)
        for (const d of [-1, 1])
          s.box(0.098 * d, 1.863, 0.008, 0.049, 0.064, 0.003, 0xc5b286, s.satin, 0, 0, d * 0.14)
      })
    }
    for (const z of [5.282, -6.441]) {
      s.at(2.219 * side, 1.335, z, -half * side, () => {
        for (let i = 0; i < 4; i++)
          s.box(0.009 * i, 0.023 + i * 0.046, 0, 0.313, 0.046, 0.391, i % 2 ? 0x886c44 : 0xb7ae98, s.satin, 0.055 * i)
        s.box(0.369, 0.115, 0, 0.181, 0.23, 0.269, 0x9c7844)
        s.box(0.369, 0.163, 0.137, 0.121, 0.061, 0.005, 0xc4bb9c)
      })
    }
  }
  s.box(0, 0.62, 10.972, 14, 1.24, 0.05, steelBlue)
  s.box(0, 1.245, 10.943, 14, 0.058, 0.094, trim)
  const board = roster(s)
  board(0, 10.923, pi)
  board(6.93, 5.924, -half)
  s.at(0, 0, -3, 0, () => officeDesk(s, true, true))
  // A suspended drop ceiling and recessed fluorescent troffers.
  for (let x = -6.6; x <= 6.7; x += 1.2) s.box(x, 3.144, 0, 0.031, 0.029, 22, 0x4d5655)
  for (let z = -10.8; z <= 10.81; z += 0.6) s.box(0, 3.144, z, 14, 0.029, 0.025, 0x4d5655)
  for (let z = -9.3; z < 10; z += 3.6)
    for (const x of [-4.8, 0, 4.8]) {
      const lit = x === 0 ? Math.abs(z + 2.1) > 0.1 : x < 0 ? z < 1 : z > 0
      s.box(x, 3.109, z, 1.166, 0.097, 0.564, trim)
      s.box(x, 3.061, z, 1.121, 0.033, 0.516, 0x929995, s.metal)
      for (const offset of [-0.147, 0, 0.147])
        s.box(x, 3.024, z + offset, 1.049, 0.033, 0.076, lit ? hot(0xc3fff5, 3.1) : 0xa9aca5, lit ? s.glow : s.satin)
      for (let j = -4; j <= 4; j++) s.box(x + j * 0.12, 3.012, z, 0.012, 0.039, 0.515, steel, s.metal)
      if (lit) {
        s.plane(x, 0.012, z, 4.784, 4.629, lightSpill, 0, -half)
        if (x === 0) s.point(x, 2.857, z, 0xbeedec, 5.21, 6.81)
      }
      if (x !== 0 && lit) {
        s.box(x, 3.103, z + 1.2, 1.15, 0.12, 0.545, 0x212926)
        for (let j = 0; j < 9; j++) s.box(x, 3.036, z + 0.98 + 0.054 * j, 1.114, 0.056, 0.022, 0x838882)
      }
    }
  s.point(-4.788, 2.66, -5.27, 0x83b9c1, 4.21, 7)
  s.point(4.789, 2.755, 4.552, 0x95ccd4, 3.56, 6)
}
