import * as THREE from 'three/webgpu'

// Elliptical sections in metres: height, width/depth radii, centre offsets, baked occlusion.
type Ring = [number, number, number, number?, number?, number?]

/** Direct indexed lofts keep every figure down to one draw per finish. */
class Form {
  private vertices: number[] = []
  private colors: number[] = []
  private faces: number[] = []
  private frame = new THREE.Matrix4()
  private p = new THREE.Vector3()
  private tint = new THREE.Color()
  at(x: number, y: number, z: number, rx: number, ry: number, rz: number, draw: () => void) {
    const parent = this.frame
    this.frame = new THREE.Matrix4()
      .makeRotationFromEuler(new THREE.Euler(rx, ry, rz, 'YXZ'))
      .setPosition(x, y, z)
      .premultiply(parent)
    draw()
    this.frame = parent
  }
  private vertex(x: number, y: number, z: number, shade: number) {
    this.p.set(x, y, z).applyMatrix4(this.frame)
    this.vertices.push(this.p.x, this.p.y, this.p.z)
    this.colors.push(this.tint.r * shade, this.tint.g * shade, this.tint.b * shade)
  }
  loft(color: number, sides: number, rings: Ring[], rim = 0) {
    this.tint.setHex(color)
    const base = this.vertices.length / 3
    for (let j = 0; j < rings.length; j++) {
      const [y, a, b, x = 0, z = 0, shade = 1] = rings[j]
      for (let i = 0; i < sides; i++) {
        const phi = (Math.PI * 2 * i) / sides
        this.vertex(x + a * Math.sin(phi), y, z + b * Math.cos(phi), shade * (1 + rim * (1 - Math.cos(phi))))
        if (j > 0) {
          const u = base + (j - 1) * sides + i
          const v = base + (j - 1) * sides + ((i + 1) % sides)
          this.faces.push(u, v, v + sides, u, v + sides, u + sides)
        }
      }
    }
    const top = base + (rings.length - 1) * sides
    for (let i = 1; i < sides - 1; i++) {
      this.faces.push(base, base + i + 1, base + i, top, top + i, top + i + 1)
    }
  }
  oval(color: number, x: number, y: number, z: number, a: number, b: number, d: number, sides = 12) {
    const rows: Ring[] = []
    const count = Math.ceil(sides * 0.55)
    for (let j = 0; j <= count; j++) {
      const t = (j / count - 0.5) * 3.116
      rows.push([y + b * Math.sin(t), a * Math.cos(t), d * Math.cos(t), x, z])
    }
    this.loft(color, sides, rows)
  }
  mesh(roughness: number, metalness = 0) {
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.vertices, 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    geo.setIndex(this.faces)
    geo.computeVertexNormals()
    const mesh = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ vertexColors: true, roughness, metalness }))
    mesh.castShadow = mesh.receiveShadow = true
    return mesh
  }
}

const ivory = 0xeee7d9,
  socket = 0x574d43
const models = new Map<number, THREE.Group>()

/** Blank-faced shop models, with the origin under the feet and the face toward +Z. */
export function mannequin(variant = 0): THREE.Group {
  const style = Math.abs(Math.trunc(variant)) % 8
  const known = models.get(style)
  if (known) return known.clone()
  const group = new THREE.Group()
  group.name = 'Window display'
  const body = new Form()
  const dressed = style % 2 === 1
  const stepSide = style & 2 ? -1 : 1
  const headTurn = [0, 0.3, -0.16, 0.06, -0.43, 0.16, 0.02, -0.36][style]
  const dip = [0, 0.04, 0.14, -0.055, 0.24, 0.12, -0.12, 0.035][style]
  const tilt = [0, 0.04, -0.07, 0.12, -0.23, -0.02, 0.19, -0.08][style]
  // One leg bears most of the load, the other extends forward.
  for (const s of [-1, 1]) {
    const free = s === stepSide
    const ankle = s * (free ? 0.13 : 0.073)
    const knee = s * (free ? 0.103 : 0.075)
    const toe = free ? 0.112 : -0.054
    const bend = free ? 0.098 : 0.004
    body.at(ankle, 0, toe, 0, s * 0.165, 0, () => {
      body.loft(ivory, 16, [
        [0.001, 0.042, 0.111, 0, 0.064, 0.28],
        [0.009, 0.046, 0.116, 0, 0.065, 0.66],
        [0.023, 0.047, 0.118, 0, 0.068],
        [0.039, 0.046, 0.111, 0, 0.062],
        [0.053, 0.04, 0.078, 0, 0.033],
        [0.078, 0.032, 0.051, 0, 0.01],
        [0.105, 0.029, 0.038],
        [0.116, 0.023, 0.024],
      ])
    })
    body.loft(ivory, 16, [
      [0.073, 0.028, 0.033, ankle, toe],
      [0.118, 0.029, 0.035, ankle, toe],
      [0.157, 0.031, 0.037, ankle, toe - 0.003],
      [0.223, 0.039, 0.046, ankle, toe - 0.005],
      [0.316, 0.052, 0.062, (ankle + knee) / 2, (toe + bend) / 2 - 0.016],
      [0.372, 0.052, 0.06, knee + s * 0.008, bend - 0.022],
      [0.425, 0.046, 0.05, knee, bend - 0.01],
      [0.464, 0.044, 0.05, knee, bend],
      [0.491, 0.045, 0.05, knee, bend + 0.004],
      [0.511, 0.047, 0.051, knee, bend, 0.88],
      [0.55, 0.053, 0.059, knee, bend - 0.009],
      [0.627, 0.062, 0.073, s * 0.09, bend * 0.68],
      [0.731, 0.073, 0.088, s * 0.081, bend * 0.29],
      [0.81, 0.08, 0.092, s * 0.079, 0, 0.94],
      [0.87, 0.083, 0.095, s * 0.078, -0.004, 0.86],
      [0.92, 0.076, 0.075, s * 0.072, -0.004],
    ])
  }
  body.loft(ivory, 28, [
    [0.797, 0.037, 0.032, 0, 0, 0.7],
    [0.829, 0.119, 0.082, 0, 0, 0.78],
    [0.866, 0.159, 0.098, 0, -0.007],
    [0.91, 0.164, 0.101, 0, -0.006],
    [0.964, 0.153, 0.096],
    [1.018, 0.136, 0.09, 0, 0.003],
    [1.087, 0.119, 0.082, 0, 0, 0.9],
    [1.165, 0.127, 0.086, 0, -0.003],
    [1.25, 0.145, 0.1, 0, -0.002],
    [1.302, 0.157, 0.111, 0, 0.002],
    [1.345, 0.163, 0.107, 0, 0.001],
    [1.394, 0.187, 0.091, 0, -0.008],
    [1.417, 0.19, 0.076, 0, -0.011],
    [1.439, 0.163, 0.062, 0, -0.014],
    [1.45, 0.103, 0.053, 0, -0.011],
    [1.47, 0.064, 0.049, 0, -0.006, 0.88],
    [1.488, 0.05, 0.046, 0, -0.003, 0.72],
    [1.548, 0.047, 0.049, 0, -0.003, 0.63],
    [1.564, 0.049, 0.042, 0, 0, 0.42],
  ])
  // An uninterrupted facial plane, small jaw and rounded cranium.
  body.at(0, 1.49, 0, dip, headTurn, tilt, () => {
    body.loft(ivory, 28, [
      [0.027, 0.016, 0.015, 0, 0.056, 0.65],
      [0.031, 0.028, 0.035, 0, 0.047, 0.86],
      [0.044, 0.044, 0.057, 0, 0.032],
      [0.058, 0.055, 0.073, 0, 0.02],
      [0.082, 0.065, 0.088, 0, 0.011],
      [0.109, 0.073, 0.099, 0, 0.003],
      [0.134, 0.078, 0.104, 0, -0.001],
      [0.163, 0.079, 0.106, 0, -0.003],
      [0.186, 0.076, 0.102, 0, -0.006],
      [0.206, 0.071, 0.096, 0, -0.007],
      [0.228, 0.062, 0.084, 0, -0.009],
      [0.242, 0.05, 0.066, 0, -0.012],
      [0.251, 0.034, 0.047, 0, -0.013],
      [0.257, 0.019, 0.025, 0, -0.014],
      [0.259, 0.004, 0.006, 0, -0.014],
    ])
    for (const s of [-1, 1]) body.oval(ivory, s * 0.074, 0.116, -0.008, 0.009, 0.026, 0.015, 10)
  })
  for (const s of [-1, 1]) {
    const bend = (style === 3 || style === 5) && s === stepSide
    // The upper arm and forearm are separate castings.
    body.at(0.181 * s, 1.393, -0.005, 0, 0, s * (bend ? 0.55 : 0.14), () => {
      body.loft(ivory, 14, [
        [-0.316, 0.026, 0.031, 0, -0.033, 0.7],
        [-0.289, 0.038, 0.039, 0, -0.031],
        [-0.241, 0.039, 0.044, 0, -0.027],
        [-0.183, 0.044, 0.051, 0, -0.02],
        [-0.112, 0.046, 0.056, 0, -0.008],
        [-0.068, 0.05, 0.06, 0, -0.002],
        [-0.033, 0.054, 0.058],
        [0.002, 0.049, 0.051],
        [0.025, 0.039, 0.042],
        [0.038, 0.026, 0.029],
        [0.045, 0.008, 0.01],
      ])
      body.at(0, -0.296, -0.033, bend ? -0.02 : -0.26, s * (bend ? 0.548 : 0.04), -s * (bend ? 1.39 : 0.22), () => {
        body.loft(ivory, 14, [
          [-0.256, 0.022, 0.028, 0, 0, 0.6],
          [-0.253, 0.023, 0.029],
          [-0.222, 0.023, 0.028],
          [-0.175, 0.026, 0.032],
          [-0.101, 0.037, 0.041],
          [-0.069, 0.041, 0.043],
          [-0.033, 0.04, 0.041],
          [-0.005, 0.035, 0.038, 0, 0, 0.86],
          [0.017, 0.025, 0.029],
        ])
        body.loft(socket, 14, [
          [-0.261, 0.0215, 0.0275],
          [-0.255, 0.0215, 0.0275],
        ])
        body.loft(ivory, 12, [
          [-0.361, 0.01, 0.032, 0, 0.003],
          [-0.342, 0.017, 0.039],
          [-0.312, 0.018, 0.039],
          [-0.279, 0.021, 0.032],
          [-0.26, 0.022, 0.028, 0, 0, 0.75],
        ])
        for (let j = 0; j < 4; j++) {
          const z = (1.5 - j) * 0.0171
          const len = [0.065, 0.075, 0.07, 0.052][j]
          body.loft(ivory, 7, [
            [-0.348 - len, 0.003, 0.003, -s * 0.014, z * 1.18],
            [-0.34 - len, 0.007, 0.007, -s * 0.011, z * 1.15],
            [-0.35 - len * 0.36, 0.008, 0.008, -s * 0.003, z * 1.08],
            [-0.34, 0.01, 0.009, 0, z],
          ])
        }
        body.loft(ivory, 9, [
          [-0.356, 0.005, 0.006, -s * 0.019, 0.056],
          [-0.344, 0.01, 0.01, -s * 0.019, 0.054],
          [-0.309, 0.014, 0.015, -s * 0.01, 0.039],
          [-0.28, 0.009, 0.014, 0, 0.02],
        ])
      })
    })
  }
  group.add(body.mesh(0.215, 0.048))
  if (dressed) {
    const fabric = new Form()
    const color = [0x4c2934, 0x253334, 0x873b34, 0x333444][(style - 1) >> 1]
    fabric.loft(color, 24, [
      [0.59, 0.219, 0.153, 0, 0.023, 0.79],
      [0.605, 0.218, 0.153, 0, 0.022],
      [0.777, 0.187, 0.127, 0, 0.014],
      [0.916, 0.176, 0.114],
      [1.014, 0.145, 0.103],
      [1.077, 0.127, 0.089, 0, 0, 0.72],
      [1.1, 0.136, 0.094],
      [1.243, 0.164, 0.118],
      [1.313, 0.177, 0.123],
      [1.353, 0.18, 0.121],
      [1.405, 0.19, 0.104, 0, -0.006],
      [1.445, 0.177, 0.077, 0, -0.011],
      [1.46, 0.11, 0.063, 0, -0.008],
      [1.467, 0.07, 0.058, 0, -0.007, 0.72],
    ])
    fabric.loft(0x211b1b, 24, [
      [1.055, 0.14, 0.097],
      [1.092, 0.137, 0.096],
    ])
    fabric.oval(0xb58355, 0.011, 1.073, 0.095, 0.027, 0.014, 0.004)
    group.add(fabric.mesh(0.74))
  }
  models.set(style, group)
  return group.clone()
}

// Fine registration lines are mould joints, with a dark gasket recessed below the surface.
function finger(f: Form, r: number, h: number, curl: number, thumb = false) {
  const lengths = thumb ? [0.56, 0.44] : [0.442, 0.303, 0.255]
  function piece(index: number) {
    const length = lengths[index] * h
    const radius = r * (1 - 0.093 * index)
    const final = index === lengths.length - 1
    const rows: Ring[] = [
      [-0.0007, radius * 0.82, radius * 0.86, 0, 0, 0.6],
      [0.0008, radius, radius * 1.03, 0, 0, 0.93],
      [length * 0.34, radius * 0.95, radius],
      [length * 0.6, radius * 0.92, radius, 0, radius * 0.04],
    ]
    if (final) {
      rows.push(
        [length * 0.76, radius * 0.86, radius * 0.93],
        [length * 0.9, radius * 0.69, radius * 0.7],
        [length * 0.97, radius * 0.43, radius * 0.47],
        [length, 0.0008, 0.0008],
      )
    } else {
      rows.push(
        [length * 0.84, radius * 0.95, radius * 0.97],
        [length - 0.00155, radius * 0.92, radius * 0.955],
        [length - 0.0009, radius * 0.84, radius * 0.875, 0, 0, 0.57],
      )
    }
    f.loft(ivory, 16, rows)
    if (!final) {
      f.oval(socket, 0, length - 0.00045, 0, radius * 0.86, radius * 0.5, radius * 0.91, 14)
      f.at(0, length + 0.00065, 0, curl * (index === 0 ? 1 : 0.66), 0, 0, () => piece(index + 1))
    }
  }
  piece(0)
}

/** Print is wrapped around the casting. No font, bitmap or DOM dependency. */
function serial(f: Form) {
  function mark(x: number, y: number, width: number, height: number) {
    const rows: Ring[] = [y, y + height].map((v) => {
      const t = (-v - 0.007) / 0.048
      const a = 0.026 + 0.003 * t
      const b = 0.021 + 0.002 * t
      const z = t * 0.016 + b * Math.sqrt(1 - (x / a) ** 2)
      return [v, width * 0.5, 0.00032, x, z + 0.00004]
    })
    f.loft(0x3b352c, 6, rows)
  }
  let x = -0.014
  for (const n of [2, 1, 1, 3, 1, 4, 1, 2, 1, 1, 2, 1, 3, 2, 1, 2, 1, 3, 1, 1, 1, 2, 2, 1, 1]) {
    const width = n * 0.00048
    mark(x + width * 0.5, -0.0295, width, 0.011)
    x += width + 0.00048
  }
  const glyphs = ['111001111001111', '101101111001001', '111001010010010']
  for (let i = 0; i < 3; i++) {
    for (let j = 0; j < 15; j++) {
      if (glyphs[i][j] === '1')
        mark((i * 4.5 + (j % 3) - 5.5) * 0.0017, -0.033 - 0.00165 * Math.floor(j / 3), 0.0021, 0.00167)
    }
  }
}

/** Attach to the player camera. The two children pivot exactly at the wrist. */
export function hands(): THREE.Group {
  const pair = new THREE.Group()
  pair.name = 'Display no. 347'
  for (const side of [-1, 1]) {
    const right = side > 0
    const f = new Form()
    f.loft(ivory, 40, [
      [-0.265, 0.045, 0.049, 0.05, 0.105],
      [-0.186, 0.042, 0.042, 0.024, 0.066],
      [-0.119, 0.035, 0.031, 0.007, 0.042],
      [-0.055, 0.029, 0.023, 0, 0.016],
      [-0.007, 0.026, 0.021],
      [-0.005, 0.0263, 0.0214],
      [-0.003, 0.025, 0.02, 0, 0, 0.68],
    ])
    f.loft(socket, 40, [
      [-0.004, 0.0245, 0.0198],
      [0.002, 0.024, 0.019],
    ])
    f.loft(ivory, 40, [
      [-0.001, 0.024, 0.019, 0, 0, 0.62],
      [0.001, 0.026, 0.02],
      [0.01, 0.029, 0.021],
      [0.024, 0.033, 0.0215],
      [0.038, 0.036, 0.02],
      [0.055, 0.038, 0.0165],
      [0.074, 0.041, 0.0155, 0, 0, 0.91],
      [0.087, 0.041, 0.015, 0, 0, 0.99],
      [0.095, 0.039, 0.013, 0.001, 0, 0.88],
      [0.1, 0.032, 0.01, 0.005, 0, 0.69],
      [0.102, 0.021, 0.007, 0.009, 0, 0.66],
    ])
    // Thumb pad and a relaxed, slightly opposed thumb.
    f.at(0.015, 0.022, 0.01, 0.23, -0.15, -0.6, () => {
      f.loft(ivory, 24, [
        [-0.018, 0.006, 0.004, 0, 0, 0.8],
        [-0.007, 0.014, 0.011],
        [0.007, 0.0195, 0.015],
        [0.021, 0.0195, 0.016],
        [0.031, 0.0175, 0.014],
        [0.04, 0.0135, 0.012, 0, 0, 0.85],
      ])
      f.at(0, 0.032, 0, 0.13, -0.45, right ? -0.19 : -0.28, () => finger(f, 0.012, 0.054, right ? 0.31 : 0.24, true))
    })
    // The outside two fingers curl slightly more toward the viewer.
    for (let j = 0; j < 4; j++) {
      const ax = [0.0303, 0.0098, -0.011, -0.0298][j]
      const ay = [0.088, 0.091, 0.089, 0.082][j]
      const az = [0.0015, -0.0015, -0.001, 0.0025][j]
      const radius = [0.0104, 0.0106, 0.0099, 0.0085][j]
      const length = [0.078, 0.087, 0.081, 0.065][j]
      const angle = [-0.126, -0.02, 0.088, 0.226][j] * (right ? 0.78 : 1.25)
      const flex = (0.106 + 0.062 * j) * (right ? 1.18 : 0.84)
      f.at(ax, ay, az, flex * 0.64, 0, angle, () => finger(f, radius, length, flex))
    }
    if (right) serial(f)
    const hand = f.mesh(0.207, 0.072)
    hand.name = right ? 'Right palm' : 'Left palm'
    hand.scale.x = side
    hand.rotation.set(right ? 0.08 : -0.06, -side * (right ? 0.43 : 0.3), side * (right ? 0.19 : 0.14), 'YXZ')
    hand.position.set(side * (right ? 0.108 : 0.102), right ? -0.128 : -0.111, right ? -0.342 : -0.356)
    pair.add(hand)
  }
  return pair
}

// These figures are always on the far side of the entrance glazing. Use low resolution
// sections, baked edge light and instancing to retain colour and distinct silhouettes.
function customer(i: number) {
  const f = new Form()
  const coat = [
    0x614549, 0x343840, 0x967764, 0x454644, 0x7f4335, 0x4b5147, 0x534444, 0x272a2d, 0x405358, 0x817262, 0x524d4e,
    0x4b3633,
  ][i]
  const pants = [0x262323, 0x272830, 0x403638, 0x393330][i % 4]
  const hair = i === 10 ? 0x594d42 : i % 3 === 0 ? 0x392c26 : 0x211d1e
  const skin = [0xb68168, 0xa97559, 0xa07058, 0x986353][i % 4]
  const bob = i % 2 === 0
  const scarf = i % 3 === 2
  const skirt = i === 4 || i === 8
  const bag = i % 4 === 1 || i === 2
  const width = bob ? 0.198 : 0.22
  const dx = ((i % 5) - 2) * 0.008
  const reach = i % 3 === 0 ? 0.075 : 0.02
  for (const s of [-1, 1]) {
    const ankle = s * (i % 3 === 1 ? 0.13 : 0.085)
    const ankleZ = s * (i % 4 === 1 ? 0.062 : -0.047)
    f.loft(0x2c2526, 10, [
      [0.002, 0.056, 0.129, ankle, ankleZ + 0.06, 0.4],
      [0.05, 0.061, 0.126, ankle, ankleZ + 0.06],
      [0.105, 0.05, 0.067, ankle, ankleZ],
    ])
    f.loft(
      pants,
      6,
      [
        [0.058, 0.061, 0.067, ankle, ankleZ],
        [0.33, 0.064, 0.069, ankle, ankleZ * 0.6],
        [0.49, 0.067, 0.075, s * 0.09, ankleZ * 0.46 + 0.024],
        [0.75, 0.092, 0.101, s * 0.089],
        [0.9, 0.096, 0.097, s * 0.087],
      ],
      0.48,
    )
    const x = dx + s * width
    f.loft(
      coat,
      7,
      [
        [0.878, 0.041, 0.053, x, reach, 0.6],
        [0.914, 0.046, 0.057, x, reach, 0.94],
        [1.12, 0.056, 0.071, x + s * 0.026, -0.016],
        [1.352, 0.067, 0.079, x, -0.002],
        [1.425, 0.057, 0.065, x - s * 0.012],
        [1.458, 0.029, 0.041, x - s * 0.033],
      ],
      0.56,
    )
    f.loft(
      skin,
      6,
      [
        [0.733, 0.012, 0.027, x - s * 0.015, reach + 0.035, 0.55],
        [0.801, 0.029, 0.049, x, reach + 0.021],
        [0.906, 0.027, 0.034, x, reach, 0.5],
      ],
      0.35,
    )
  }
  if (skirt)
    f.loft(
      pants,
      10,
      [
        [0.41, 0.249, 0.19],
        [0.79, 0.195, 0.147],
        [0.97, 0.166, 0.108],
      ],
      0.47,
    )
  const hem = i % 3 === 0 ? 0.562 : 0.795
  f.loft(
    coat,
    10,
    [
      [hem, 0.218, 0.157, 0, 0, 0.75],
      [0.924, 0.191, 0.137],
      [1.05, bob ? 0.154 : 0.185, 0.125],
      [1.306, width, 0.14, dx],
      [1.434, width + 0.013, 0.105, dx, -0.012],
      [1.478, 0.099, 0.087, dx, 0, 0.62],
    ],
    0.55,
  )
  f.loft(i % 4 === 1 ? 0xaa9b84 : 0x242629, 6, [
    [1.238, 0.003, 0.006, dx, 0.14],
    [1.307, 0.026, 0.009, dx, 0.141],
    [1.39, 0.054, 0.015, dx, 0.115],
    [1.456, 0.072, 0.018, dx, 0.084],
    [1.48, 0.059, 0.018, dx, 0.064],
  ])
  f.loft(skin, 7, [
    [1.44, 0.064, 0.064, dx, 0, 0.62],
    [1.568, 0.056, 0.06, dx, 0, 0.4],
  ])
  if (scarf)
    f.loft(i === 2 ? 0x823e32 : 0x847367, 9, [
      [1.384, 0.119, 0.118, dx, 0.022, 0.55],
      [1.437, 0.142, 0.124, dx, 0.015],
      [1.492, 0.115, 0.112, dx, 0, 0.95],
      [1.515, 0.096, 0.101, dx, 0, 0.8],
    ])
  if (bag) {
    f.loft(0x282022, 6, [
      [0.435, 0.143, 0.07, -width - 0.048, 0.053, 0.5],
      [0.67, 0.136, 0.068, -width - 0.048, 0.053],
    ])
    for (const s of [-1, 1])
      f.loft(0x2d2523, 4, [
        [0.64, 0.01, 0.009, -width - 0.049 + s * 0.081, 0.054],
        [0.794, 0.008, 0.009, -width + s * 0.016, reach + 0.025],
      ])
  }
  f.at(dx, 1.5, 0.009, ((i % 5) - 2) * 0.03, ((i % 3) - 1) * 0.12, ((i % 4) - 2) * 0.055, () => {
    f.loft(
      skin,
      12,
      [
        [0.012, 0.027, 0.029, 0, 0.047, 0.44],
        [0.026, 0.049, 0.055, 0, 0.029, 0.72],
        [0.059, 0.066, 0.084, 0, 0.015, 0.95],
        [0.096, 0.08, 0.1, 0, 0.003],
        [0.119, 0.081, 0.097, 0, 0.001, 0.6],
        [0.14, 0.084, 0.103, 0, 0, 0.89],
        [0.175, 0.082, 0.1, 0, -0.003, 0.68],
        [0.21, 0.068, 0.077, 0, 0, 0.45],
      ],
      0.48,
    )
    f.loft(skin, 6, [
      [0.073, 0.015, 0.012, 0, 0.097, 0.54],
      [0.083, 0.016, 0.018, 0, 0.099],
      [0.127, 0.006, 0.009, 0, 0.093],
    ])
    for (const s of [-1, 1]) {
      f.loft(0x50342b, 4, [
        [0.109, 0.016, 0.006, s * 0.033, 0.088, 0.62],
        [0.117, 0.018, 0.007, s * 0.033, 0.088, 0.51],
      ])
      f.loft(skin, 5, [
        [0.068, 0.012, 0.014, s * 0.078],
        [0.12, 0.015, 0.019, s * 0.08],
      ])
    }
    f.loft(0x713f36, 5, [
      [0.046, 0.015, 0.004, 0, 0.092],
      [0.051, 0.021, 0.006, 0, 0.092],
    ])
    f.loft(
      hair,
      10,
      [
        [bob ? -0.076 : 0.061, 0.09, 0.071, 0, -0.053],
        [0.122, 0.092, 0.096, 0, -0.028],
        [0.177, 0.094, 0.116, 0, -0.006],
        [0.222, 0.081, 0.1, 0.005, -0.008],
        [0.252, 0.049, 0.068, 0.008, -0.013],
        [0.259, 0.02, 0.031, 0.011, -0.015],
      ],
      0.83,
    )
    if (bob)
      for (const s of [-1, 1])
        f.loft(
          hair,
          6,
          [
            [i === 4 ? 0.013 : -0.134, 0.037, 0.056, s * 0.092, 0.015],
            [0.072, 0.023, 0.065, s * 0.083, 0.024],
            [0.177, 0.032, 0.064, s * 0.069, 0.028],
            [0.222, 0.031, 0.064, s * 0.049, 0.021],
          ],
          0.85,
        )
    if (i === 7)
      f.loft(0x373737, 10, [
        [0.156, 0.105, 0.151, 0, 0.04],
        [0.172, 0.109, 0.151, 0, 0.04],
        [0.18, 0.096, 0.115],
        [0.233, 0.08, 0.1],
        [0.264, 0.037, 0.042],
      ])
  })
  return f.mesh(0.86)
}

/** A single batch of feathered footfall shadows on the outdoor paving. */
function queueShadows(transforms: THREE.Matrix4[]) {
  const vertices = [0, 0.004, 0.045]
  const colors = [0.034, 0.023, 0.019, 0.79]
  const indices: number[] = []
  const n = 12
  for (const outer of [false, true]) {
    for (let i = 0; i < n; i++) {
      const a = (i * 2 * Math.PI) / n
      const z = Math.cos(a)
      const x = Math.sin(a)
      vertices.push((outer ? 0.52 : 0.188) * x, 0.004, outer ? z * 0.84 + 0.416 : z * 0.204 + 0.069)
      colors.push(0.034, 0.023, 0.019, outer ? 0 : 0.52)
      const u = i + 1
      const v = ((i + 1) % n) + 1
      if (outer) indices.push(u, u + n, v, u + n, v + n, v)
      else indices.push(0, u, v)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices, 3))
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 4))
  geometry.setIndex(indices)
  const mat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false })
  const mesh = new THREE.InstancedMesh(geometry, mat, transforms.length)
  transforms.forEach((m, i) => mesh.setMatrixAt(i, m))
  mesh.name = 'Queue shadows'
  return mesh
}

/** All 347 patrons, distributed over a 22 x 12 metre forecourt, facing +Z. */
export function crowd(): THREE.Group {
  const group = new THREE.Group()
  group.name = 'Morning queue'
  let seed = 347
  function random() {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    return seed / 4294967296
  }
  const transforms: { matrix: THREE.Matrix4; color: THREE.Color }[][] = Array.from({ length: 12 }, () => [])
  const dummy = new THREE.Object3D()
  for (let i = 0; i < 347; i++) {
    const col = i % 29
    const row = Math.floor(i / 29)
    const x = (col - 14) * 0.74 + (random() - 0.5) * 0.18 + ((row % 2) - 0.5) * 0.336
    const z = -row * 0.978 - 0.51 - (random() - 0.5) * 0.55 - Math.sin(x * 1.95) * 0.175
    const style = Math.floor(random() * 12)
    dummy.position.set(x, 0, z)
    dummy.rotation.set(0, (random() - 0.5) * 0.49 - 0.35 * Math.atan2(x, 5 - z), 0)
    const scale = 0.89 + random() * 0.18
    dummy.scale.set(scale * (0.91 + random() * 0.2), scale, scale)
    dummy.updateMatrix()
    const tone = 0.57 + random() * 0.48
    transforms[style].push({ matrix: dummy.matrix.clone(), color: new THREE.Color(tone, tone * 0.95, tone * 0.9) })
  }
  transforms.forEach((instances, index) => {
    const mesh = customer(index)
    const batch = new THREE.InstancedMesh(mesh.geometry, mesh.material, instances.length)
    instances.forEach(({ matrix, color }, id) => {
      batch.setMatrixAt(id, matrix)
      batch.setColorAt(id, color)
    })
    group.add(batch)
  })
  group.add(queueShadows(transforms.flatMap((batch) => batch.map((instance) => instance.matrix))))
  return group
}
