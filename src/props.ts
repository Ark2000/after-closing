import * as THREE from 'three/webgpu'

// All measurements in metres. Bake static parts into indexed geometry per finish.
// Multiple copies of a prop can share all their buffers and textures with .clone().
type XYZ = [number, number, number]
type Rect = [number, number, number, number]
type Ctx = CanvasRenderingContext2D
const pi = Math.PI,
  tau = pi * 2
const vec = (p: XYZ) => new THREE.Vector3(...p)
const rnd = (seed: number) => () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
const unitBox = new THREE.BoxGeometry()
const unitPlane = new THREE.PlaneGeometry()
const sphere = new THREE.SphereGeometry(1, 10, 7)
const bead = new THREE.SphereGeometry(1, 6, 4)
const white = 0xffffff

class Parts {
  private position: number[] = []
  private normal: number[] = []
  private uv: number[] = []
  private colors: number[] = []
  private indices: number[] = []
  private parent = new THREE.Matrix4()
  private color = new THREE.Color()
  private v = new THREE.Vector3()
  private m = new THREE.Matrix4()
  private n = new THREE.Matrix3()

  // Local positive Z points radially outwards. Shared by all the parts of a horse or panel.
  polar(a = 0, radius = 0, height = 0) {
    this.parent.makeRotationY(a).setPosition(radius * Math.sin(a), height, radius * Math.cos(a))
  }

  part(
    g: THREE.BufferGeometry,
    color: number,
    center: XYZ,
    scale: XYZ = [1, 1, 1],
    rotation: number | THREE.Quaternion = 0,
    rect?: Rect,
  ) {
    if (typeof rotation === 'number') this.m.makeRotationZ(rotation)
    else this.m.makeRotationFromQuaternion(rotation)
    this.m
      .scale(vec(scale))
      .setPosition(...center)
      .premultiply(this.parent)
    this.n.getNormalMatrix(this.m)
    this.color.setHex(color)
    const base = this.position.length / 3
    const { position, normal, uv } = g.attributes
    for (let i = 0; i < position.count; i++) {
      this.v.fromBufferAttribute(position, i).applyMatrix4(this.m)
      this.position.push(this.v.x, this.v.y, this.v.z)
      this.v.fromBufferAttribute(normal, i).applyNormalMatrix(this.n)
      this.normal.push(this.v.x, this.v.y, this.v.z)
      this.colors.push(this.color.r, this.color.g, this.color.b)
      if (rect) this.uv.push(rect[0] + uv.getX(i) * rect[2], rect[1] + uv.getY(i) * rect[3])
    }
    const index = g.index
    if (index) for (let i = 0; i < index.count; i++) this.indices.push(base + index.getX(i))
    else for (let i = 0; i < position.count; i++) this.indices.push(base + i)
  }

  box(c: number, center: XYZ, size: XYZ, z = 0) {
    this.part(unitBox, c, center, size, z)
  }
  oval(c: number, p: XYZ, radius: XYZ, z = 0) {
    this.part(sphere, c, p, radius, z)
  }
  dot(c: number, p: XYZ, r: number) {
    this.part(bead, c, p, [r, r, r])
  }
  drum(c: number, y: number, r: number, h: number, top = r, segments = 64, x = 0, z = 0) {
    this.part(new THREE.CylinderGeometry(top, r, h, segments), c, [x, y, z])
  }
  rod(c: number, a: XYZ, b: XYZ, start: number, end = start, n = 9) {
    const d = vec(b).sub(vec(a))
    const g = new THREE.CylinderGeometry(end, start, d.length(), n)
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize())
    this.part(g, c, [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2], [1, 1, 1], q)
  }
  line(c: number, points: XYZ[], thickness: number, segments = 14, closed = false) {
    const path = new THREE.CatmullRomCurve3(points.map(vec), closed)
    this.part(new THREE.TubeGeometry(path, segments, thickness, 5, closed), c, [0, 0, 0])
  }
  add(group: THREE.Group, material: THREE.Material) {
    const geo = new THREE.BufferGeometry()
    geo.setIndex(this.indices)
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.position, 3))
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.normal, 3))
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.colors, 3))
    if (this.uv.length) geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2))
    const mesh = new THREE.Mesh(geo, material)
    mesh.receiveShadow = true
    group.add(mesh)
  }
}

function paper(w: number, h: number) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')!
}
function finish(roughness: number, metalness = 0, map?: Ctx) {
  const mat = new THREE.MeshStandardMaterial({ roughness, metalness, vertexColors: true })
  if (map) {
    const texture = new THREE.CanvasTexture(map.canvas)
    texture.colorSpace = THREE.SRGBColorSpace
    texture.anisotropy = 4
    mat.map = texture
  }
  return mat
}
function label(
  ctx: Ctx,
  text: string,
  x: number,
  y: number,
  size: number,
  fill: string,
  face = '"Microsoft YaHei", sans-serif',
) {
  ctx.fillStyle = fill
  ctx.font = 'bold ' + size + 'px ' + face
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(text, x, y)
}
function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string) {
  ctx.fillStyle = fill
  ctx.beginPath()
  ctx.ellipse(x, y, rx, ry, 0, 0, tau)
  ctx.fill()
}

/** Supper left at a table. Soup surface at (-.047, .116, 0). */
export function meal(): THREE.Group {
  const g = new THREE.Group()
  g.name = '金海食坊 / 347'
  const p = new Parts(),
    print = new Parts(),
    random = rnd(347)
  const tray = 0x6c3026,
    ceramic = 0xf1efda,
    ink = 0x254468
  const bx = -0.047
  // Tray has raised lips, rounded end grips and a dark nonslip mat.
  p.box(tray, [0, 0.007, 0], [0.644, 0.012, 0.43])
  p.box(0x452823, [0, 0.013, 0], [0.613, 0.002, 0.402])
  for (const s of [-1, 1]) {
    p.box(tray, [0, 0.017, s * 0.211], [0.644, 0.019, 0.01])
    p.box(tray, [s * 0.318, 0.017, 0], [0.009, 0.019, 0.416])
    p.rod(tray, [s * 0.32, 0.022, -0.093], [s * 0.32, 0.022, 0.093], 0.01)
    p.rod(0xab5b39, [-0.32, 0.026, s * 0.211], [0.32, 0.026, s * 0.211], 0.0014)
  }
  // Turned porcelain with a flared foot and two cobalt bands.
  const bowl = [
    [0.038, 0.014],
    [0.056, 0.014],
    [0.057, 0.025],
    [0.083, 0.038],
    [0.109, 0.063],
    [0.131, 0.103],
    [0.14, 0.131],
    [0.14, 0.134],
    [0.136, 0.135],
    [0.13, 0.116],
    [0.117, 0.095],
    [0.005, 0.04],
  ]
  p.part(
    new THREE.LatheGeometry(
      bowl.map(([r, y]) => new THREE.Vector2(r, y)),
      56,
    ),
    ceramic,
    [bx, 0, 0],
  )
  const hoop = (r: number, y: number, width: number, color: number) =>
    p.part(new THREE.TorusGeometry(r, width, 6, 52).rotateX(pi / 2), color, [bx, y, 0])
  hoop(0.138, 0.134, 0.002, ink)
  hoop(0.1355, 0.117, 0.0018, ink)
  hoop(0.134, 0.112, 0.00085, ink)
  for (let i = 0; i < 42; i++) {
    const a = (i * tau) / 42
    p.dot(ink, [bx + Math.sin(a) * 0.129, 0.101, Math.cos(a) * 0.129], 0.0028)
  }
  p.drum(0x94411b, 0.114, 0.129, 0.004, 0.13, 52, bx)
  for (let j = 0; j < 16; j++) {
    const a = random() * tau
    const r = 0.043 + random() * 0.069
    const pts: XYZ[] = []
    for (let i = 0; i <= 11; i++) {
      const rad = r + Math.sin(i * 2.45 + j) * 0.008
      pts.push([
        bx + rad * Math.cos(a + i * 0.23),
        0.1163 + 0.002 * Math.sin(i * 3.4 + j),
        rad * Math.sin(a + i * 0.23),
      ])
    }
    p.line(j % 3 ? 0xd69d55 : 0xf3ca78, pts, 0.0023, 28)
  }
  // Scallion flecks, marinated egg halves, bok choy and braised beef.
  for (let i = 0; i < 57; i++) {
    const a = random() * tau,
      r = random() * 0.12
    p.box(
      i % 3 ? 0x85a645 : 0x296324,
      [bx + Math.cos(a) * r, 0.119 + random() * 0.003, Math.sin(a) * r],
      [0.006, 0.004, 0.0045],
      a,
    )
  }
  for (const z of [-0.033, 0.033]) {
    p.oval(ceramic, [bx + 0.074, 0.12, z], [0.024, 0.012, 0.031])
    p.oval(0xf49a13, [bx + 0.072, 0.127, z], [0.016, 0.009, 0.017])
    p.oval(0x418134, [bx - 0.073, 0.127, z], [0.04, 0.013, 0.023], -0.1)
    p.oval(0xa4bf4f, [bx - 0.052, 0.133, z], [0.037, 0.006, 0.009], -0.1)
  }
  for (let i = 0; i < 5; i++) {
    const z = i * 0.021 - 0.057
    p.oval(i % 2 ? 0x864229 : 0x71341a, [bx + 0.006, 0.13, z], [0.037, 0.011, 0.017], 0.13)
    p.oval(0xbb7243, [bx + 0.013, 0.138, z], [0.023, 0.004, 0.005], 0.13)
  }
  // Paper drink, lid and straw.
  const cup = paper(768, 192)
  cup.fillStyle = '#a92b21'
  cup.fillRect(0, 0, 512, 192)
  for (const x of [128, 384]) {
    oval(cup, x, 96, 106, 64, '#eedfb1')
    label(cup, '金 海 茶 餐', x, 82, 27, '#9d2318')
    label(cup, 'JINHAI  •  2008', x, 118, 15, '#9d2318', 'Georgia')
  }
  print.part(
    new THREE.CylinderGeometry(0.051, 0.035, 0.13, 32, 1, true).rotateY(pi / 2),
    white,
    [0.213, 0.079, -0.111],
    [1, 1, 1],
    0,
    [0, 0, 2 / 3, 1],
  )
  p.drum(ceramic, 0.146, 0.054, 0.01, 0.053, 32, 0.213, -0.111)
  p.drum(ceramic, 0.154, 0.047, 0.008, 0.044, 32, 0.213, -0.111)
  p.rod(0xe5cfbf, [0.216, 0.157, -0.111], [0.207, 0.203, -0.107], 0.0039)
  p.rod(0xe5cfbf, [0.207, 0.203, -0.107], [0.197, 0.223, -0.078], 0.0039)
  // Folded napkin, chopsticks, red stamped ticket and a dipping saucer.
  p.box(0xd9d3bc, [0.198, 0.016, 0.083], [0.166, 0.004, 0.134])
  p.drum(ink, 0.031, 0.031, 0.028, 0.061, 36, 0.212, 0.067)
  p.drum(ceramic, 0.046, 0.061, 0.004, 0.061, 36, 0.212, 0.067)
  p.drum(0x471609, 0.048, 0.048, 0.002, 0.048, 36, 0.212, 0.067)
  for (let i = 0; i < 2; i++) {
    const x = 0.109 + i * 0.011
    p.rod(0xdaa46a, [x, 0.018, -0.091], [x + 0.028, 0.02, 0.164], 0.0016, 0.0035)
    p.rod(0x8e1d15, [x + 0.024, 0.02, 0.128], [x + 0.028, 0.02, 0.165], 0.0037)
  }
  p.box(0xf0e8cf, [-0.254, 0.015, 0.054], [0.075, 0.002, 0.15])
  cup.fillStyle = '#f0e8cf'
  cup.fillRect(518, 0, 250, 192)
  label(cup, '金海食坊', 574, 20, 18, '#351f1a')
  label(cup, '347', 574, 53, 32, '#8b1e17', 'monospace')
  label(cup, '23:47:00', 574, 80, 16, '#45271f', 'monospace')
  label(cup, '红烧牛肉面', 574, 117, 15, '#45271f')
  label(cup, '奶茶 × 1', 574, 137, 13, '#45271f')
  label(cup, '2008.06.01', 574, 173, 14, '#45271f', 'monospace')
  print.part(new THREE.PlaneGeometry(0.075, 0.15).rotateX(-pi / 2), white, [-0.254, 0.0163, 0.054], [1, 1, 1], 0, [
    522 / 768,
    0,
    104 / 768,
    1,
  ])
  p.add(g, finish(0.32))
  print.add(g, finish(0.47, 0, cup))
  return g
}

// Consumer graphics and labels share one atlas across every supermarket fixture.
const products = [
  ['香橙', 'ORANGE', '#ee8b19', '#fff9d8', '#ffcb38'],
  ['鲜乳', 'MILK', '#295a95', '#f7f5eb', '#92c6dc'],
  ['青柠', 'LIME', '#499246', '#eefaac', '#9ec44e'],
  ['乌龙', 'TEA', '#354232', '#f1cf8a', '#ca6438'],
  ['雪梨', 'PEAR', '#d9c770', '#245849', '#fbeba3'],
  ['麦茶', 'BARLEY', '#ae4a23', '#ffe79e', '#edb746'],
  ['茉莉', 'JASMINE', '#83ac6d', '#fffbe6', '#d9e2c7'],
  ['可可', 'COCOA', '#5a3226', '#faf2dc', '#bc8258'],
  ['薄脆', 'CRACKERS', '#d13922', '#ffef99', '#d89942'],
  ['米饼', 'RICE PUFFS', '#f5ebc9', '#bd2018', '#fff5bf'],
  ['玉米片', 'FLAKES', '#e7af22', '#863028', '#fff0a6'],
  ['曲奇', 'COOKIES', '#2b6588', '#ffe89d', '#e0b16d'],
  ['海苔', 'SEAWEED', '#386445', '#eff3ac', '#6c8859'],
  ['花生', 'PEANUTS', '#96372c', '#ffdc97', '#e7a363'],
  ['蛋黄派', 'CUSTARD', '#f4b94d', '#7c3920', '#fff1a2'],
  ['麦片', 'OATS', '#8d2944', '#f9edc7', '#f2d598'],
  ['龙须面', 'NOODLES', '#b52619', '#fff5d9', '#ffd684'],
  ['雪花粉', 'FLOUR', '#d6d2be', '#213856', '#f8efe0'],
  ['杏仁露', 'ALMOND', '#7c5739', '#ffd592', '#efcea3'],
  ['红豆', 'RED BEANS', '#84211e', '#ffe6c2', '#ca5940'],
  ['红烧面', 'BEEF', '#b32221', '#ffdb5e', '#efb640'],
  ['香菇面', 'MUSHROOM', '#536f25', '#ffebb0', '#e39330'],
  ['奶糖', 'CANDY', '#f0e2bf', '#234881', '#f7f4e1'],
  ['果冻', 'JELLY', '#e36772', '#fff7dd', '#fc858d'],
]
const aw = 1536,
  ah = 1536
const rect = (x: number, y: number, w: number, h: number): Rect => [
  (x + 1) / aw,
  1 - (y + h - 1) / ah,
  (w - 2) / aw,
  (h - 2) / ah,
]
const price = (i: number) => 2 + ((i * 17 + 5) % 13) + '.' + (i % 3 === 1 ? '50' : '90')
let packaging: THREE.MeshStandardMaterial | undefined
function makePackages() {
  if (packaging) return packaging
  const c = paper(aw, ah),
    random = rnd(2008)
  products.forEach(([title, brand, bg, ink, food], i) => {
    c.save()
    c.translate((i % 8) * 192, Math.floor(i / 8) * 344)
    c.fillStyle = bg
    c.fillRect(0, 0, 192, 260)
    c.save()
    c.beginPath()
    c.rect(0, 0, 192, 260)
    c.clip()
    oval(c, i % 2 ? 156 : 36, 196, 174, 93, '#ffffff28')
    oval(c, 55, 230, 210, 67, '#00000014')
    for (let j = 0; j < 3; j++) {
      c.fillStyle = ink
      c.fillRect(10, 6 + j * 3, 171, 1)
    }
    oval(c, 96, 31, 48, 14, '#ab2719')
    label(c, '金海优选', 96, 31, 16, '#fff8ca')
    label(
      c,
      title,
      96,
      80,
      title.length > 2 ? 45 : 53,
      ink,
      i % 2 ? '"STSong","SimSun",serif' : '"Microsoft YaHei",sans-serif',
    )
    label(c, brand, 96, 115, 18, ink, 'Arial')
    c.translate(96, 173)
    c.rotate(-0.18)
    oval(c, 5, 17, 69, 33, '#32170142')
    if (i < 8) {
      oval(c, 0, 1, 40, 40, food)
      oval(c, 0, 0, 36, 36, '#fff8dccc')
      for (let j = 0; j < 9; j++) {
        c.fillStyle = food
        c.beginPath()
        c.moveTo(0, 0)
        c.arc(0, 0, 32, (j * tau) / 9, ((j + 0.91) * tau) / 9)
        c.fill()
      }
      oval(c, -28, -31, 20, 11, '#417329')
      oval(c, 36, 16, 17, 21, food)
      oval(c, 34, 11, 8, 4, '#ffffff77')
    } else {
      for (let j = 0; j < 4; j++) {
        const x = j * 24 - 35,
          y = (j % 2) * 12 - 8
        oval(c, x + 2, y + 6, 29, 24, '#6d370e')
        oval(c, x, y, 29, 24, food)
        for (let k = 0; k < 13; k++)
          oval(c, x + random() * 34 - 18, y + random() * 26 - 15, 2.5, 1.8, k % 2 ? '#ffffff77' : '#59332277')
      }
    }
    c.restore()
    c.fillStyle = ink
    c.fillRect(0, 226, 192, 24)
    label(c, i < 8 ? '饮品  •  500 ml' : '净含量  ' + (100 + (i % 5) * 40) + ' 克', 96, 239, 13, bg)
    const shine = c.createLinearGradient(0, 0, 192, 0)
    shine.addColorStop(0, '#00000051')
    shine.addColorStop(0.08, '#ffffff3a')
    shine.addColorStop(0.3, '#ffffff04')
    shine.addColorStop(0.82, '#00000007')
    shine.addColorStop(1, '#00000055')
    c.fillStyle = shine
    c.fillRect(0, 0, 192, 260)
    const shade = c.createLinearGradient(0, 0, 0, 260)
    shade.addColorStop(0, '#00000068')
    shade.addColorStop(0.3, '#00000000')
    shade.addColorStop(0.9, '#00000000')
    shade.addColorStop(1, '#0000004c')
    c.fillStyle = shade
    c.fillRect(0, 0, 192, 260)
    c.fillStyle = i % 4 ? '#fff6d3' : '#ffd12f'
    c.fillRect(0, 264, 192, 80)
    label(c, '金海  ' + title, 53, 287, 17, '#1c2225')
    label(c, price(i), 141, 303, 37, i % 4 ? '#201f20' : '#bf1414', 'Arial')
    for (let x = 11; x < 91; x += 1 + random() * 4) {
      c.fillStyle = '#333'
      c.fillRect(x, 302, random() * 2 + 1, 25)
    }
    c.restore()
  })
  // Endcap circular, special offers dated to the mall's original opening year.
  c.save()
  c.translate(0, 1040)
  c.fillStyle = '#f1e7c5'
  c.fillRect(0, 0, 512, 496)
  c.fillStyle = '#a6261d'
  c.fillRect(0, 0, 512, 171)
  label(c, '金 海 超 市    |    JINHAI MART', 256, 36, 22, '#fcdea6')
  label(c, '开 业 酬 宾', 256, 112, 65, '#fffbe6')
  label(c, '满  99  减  30', 256, 239, 57, '#b1251b')
  label(c, '生鲜及特价商品除外', 256, 300, 23, '#442515')
  label(c, '2008.06.01    —    06.07', 256, 380, 33, '#b1251b')
  label(c, '全 馆 营 业 时 间   09:30 – 22:00', 256, 452, 19, '#442515')
  c.restore()
  const mat = finish(0.53, 0.01, c)
  packaging = mat
  mat.addEventListener('dispose', () => {
    if (packaging === mat) packaging = undefined
  })
  return packaging
}

/** The far model keeps label placement identical and flattens cartons and bottles. */
export function shelf(seed = 0, far = false): THREE.Group {
  const g = new THREE.Group()
  g.name = 'Jinhai / aisle fixture'
  const metal = new Parts(),
    goods = new Parts(),
    random = rnd(seed * 673 + 914)
  const paint = 0xb7b6a5
  metal.box(0x645e58, [0, 0.05, 0], [0.96, 0.098, 3.96])
  metal.box(0x4c4943, [0, 1, 0], [0.083, 2, 3.97])
  const bottle = new THREE.CylinderGeometry(1, 1, 1, 10, 1, true).rotateY(pi)
  const shoulder = new THREE.CylinderGeometry(0.021, 0.044, 1, 8, 1, true)
  const cap = new THREE.CylinderGeometry(0.023, 0.023, 1, 8)
  for (const dir of [-1, 1]) {
    metal.polar(dir === 1 ? 0 : pi)
    goods.polar(dir === 1 ? 0 : pi)
    metal.box(paint, [0, 1, 1.981], [1, 2, 0.034])
    metal.box(0x45413b, [0, 1.26, 1.996], [0.907, 0.895, 0.006])
    goods.part(unitPlane, white, [0, 1.26, 2], [0.88, 0.86, 1], 0, rect(0, 1040, 512, 496))
    for (const x of [-0.478, 0.478]) metal.box(0x66645c, [x, 1, 1.998], [0.022, 2, 0.004])
    for (let j = 0; j < 8; j++) metal.box(0x656059, [0, 0.23 + 0.047 * j, 1.998], [0.65, 0.013, 0.004])
    metal.polar((dir * pi) / 2)
    goods.polar((dir * pi) / 2)
    for (let k = 0; k < 6; k++) {
      const y = 0.15 + k * 0.31
      const drink = k === 1 || k === 2 || (k === 0 && random() > 0.55)
      const perBay = drink ? 10 : 8
      const increment = 0.966 / perBay
      const wall = k === 5 ? 0.22 : 0.274
      // Secondary stock is in shadow behind the front row.
      metal.box(0x34322c, [0, y + wall / 2, far ? 0.231 : 0.165], [3.893, wall, far ? 0.414 : 0.25])
      for (let b = 0; b < 4; b++) {
        let item = 0,
          h = 0
        for (let n = 0; n < perBay; n++) {
          const x = -1.932 + (b * perBay + n + 0.5) * increment
          const z = 0.429 - random() * 0.024
          if (n % (perBay / 2) === 0) {
            item = (drink ? 0 : 8) + Math.floor(random() * (drink ? 8 : 16))
            h = (drink ? 0.213 : 0.201) + random() * 0.042
            const tagX = x + (perBay / 2 - 1) * 0.5 * increment
            goods.part(
              unitPlane,
              white,
              [tagX, y - 0.023, 0.53],
              [0.124, 0.048, 1],
              0,
              rect((item % 8) * 192, Math.floor(item / 8) * 344 + 264, 192, 80),
            )
          }
          const face = rect((item % 8) * 192, Math.floor(item / 8) * 344, 192, 260)
          const color = new THREE.Color(products[item][2]).multiplyScalar(0.56).getHex()
          if (far) {
            goods.part(unitPlane, 0xeeeae4, [x, y + h * 0.5, drink ? 0.46 : 0.49], [increment * 0.982, h, 1], 0, face)
          } else if (drink) {
            goods.part(bottle, 0xf6f2ee, [x, y + h * 0.4, z], [0.044, h * 0.8, 0.044], 0, face)
            metal.part(shoulder, color, [x, y + h * 0.863, z], [1, h * 0.126, 1])
            metal.part(cap, n % 5 ? 0xdbd2b5 : 0x903727, [x, y + h * 0.963, z], [1, h * 0.074, 1])
          } else {
            const w = increment * 0.963
            const depth = 0.143
            metal.box(color, [x, y + h / 2, z], [w, h, depth])
            goods.part(unitPlane, white, [x, y + h / 2, z + depth / 2 + 0.0017], [w, h, 1], 0, face)
          }
        }
      }
      metal.box(paint, [0, y - 0.016, 0.26], [3.95, 0.031, 0.518])
      metal.box(0x932617, [0, y - 0.024, 0.518], [3.95, 0.051, 0.019])
      metal.box(0xc7baa2, [0, y - 0.002, 0.524], [3.95, 0.007, 0.011])
    }
    for (let j = -2; j <= 2; j++) metal.box(paint, [j * 0.976, 1, 0.066], [0.03, 2, 0.044])
    metal.box(paint, [0, 2.02, 0.262], [4, 0.06, 0.524])
    metal.box(0x8d2519, [0, 2.013, 0.526], [4, 0.043, 0.008])
  }
  metal.add(g, finish(0.56, 0.05))
  goods.add(g, makePackages())
  return g
}

// The valance is painted enamel. Two miniature landscapes alternate with a title panel.
function valance() {
  const c = paper(1024, 960)
  const random = rnd(298)
  for (let i = 0; i < 3; i++) {
    c.save()
    c.translate(0, i * 320)
    c.fillStyle = '#641922'
    c.fillRect(0, 0, 1024, 320)
    c.strokeStyle = '#dbab58'
    c.lineWidth = 8
    c.strokeRect(16, 14, 992, 292)
    for (let j = 0; j < 32; j++) {
      const x = j * 32 + 16
      c.fillStyle = '#fff5ce0f'
      c.fillRect(x, 20, 12, 280)
    }
    for (const side of [1, -1]) {
      c.save()
      if (side === -1) {
        c.translate(1024, 0)
        c.scale(-1, 1)
      }
      for (const vert of [1, -1]) {
        c.save()
        if (vert === -1) {
          c.translate(0, 320)
          c.scale(1, -1)
        }
        c.strokeStyle = '#cfa458'
        c.lineWidth = 9
        c.beginPath()
        c.moveTo(332, 30)
        c.bezierCurveTo(92, 31, 175, 232, 72, 135)
        c.bezierCurveTo(5, 62, 146, 20, 135, 86)
        c.bezierCurveTo(123, 136, 85, 80, 106, 91)
        c.stroke()
        for (let j = 0; j < 5; j++) oval(c, 142 + j * 14, 137 - j * 15, 5, 5, '#fee2a2')
        c.restore()
      }
      c.restore()
    }
    oval(c, 512, 160, 356, 152, '#673617')
    oval(c, 512, 160, 345, 148, '#f0cb7f')
    oval(c, 512, 160, 336, 139, '#8d531d')
    oval(c, 512, 160, 329, 133, '#f7e8b8')
    c.save()
    c.beginPath()
    c.ellipse(512, 160, 316, 122, 0, 0, tau)
    c.clip()
    const sky = c.createLinearGradient(0, 38, 0, 258)
    sky.addColorStop(0, i === 2 ? '#b8795d' : '#244859')
    sky.addColorStop(1, i === 2 ? '#fbe5a2' : '#8abbb1')
    c.fillStyle = sky
    c.fillRect(172, 32, 680, 256)
    for (let j = 0; j < 85; j++) oval(c, 210 + random() * 640, 36 + random() * 178, 1.7, 1.7, '#fff9b4')
    if (i === 0) {
      label(c, '梦 幻 旋 转 木 马', 512, 137, 61, '#fef0b8', '"STSong", "SimSun", serif')
      label(c, 'C A R O U S E L', 512, 209, 32, '#fbdd98', 'Georgia')
    } else {
      const light = i === 2 ? '#ffebad' : '#fdf5ce'
      oval(c, i === 1 ? 427 : 575, 97, 36, 36, light)
      for (let j = 0; j < 9; j++) {
        oval(c, 230 + j * 78, 203 + random() * 30, 98, 27, '#496661')
      }
      c.fillStyle = i === 1 ? '#265967' : '#b98774'
      c.fillRect(170, 214, 692, 88)
      for (let j = 0; j < 46; j++) {
        c.fillStyle = '#fff6d17a'
        c.fillRect(200 + random() * 590, 218 + random() * 68, random() * 58 + 3, 1.7)
      }
      for (let j = 0; j < 5; j++) {
        const x = 438 + j * 35
        const h = [54, 75, 102, 73, 45][j]
        const y = 208 - h
        c.fillStyle = light
        c.fillRect(x - 20, y, 40, h)
        c.beginPath()
        c.moveTo(x - 26, y + 4)
        c.lineTo(x, y - 42)
        c.lineTo(x + 26, y + 4)
        c.fillStyle = '#983131'
        c.fill()
        c.fillStyle = '#71412f'
        c.fillRect(x - 3, y + 14, 6, 13)
        c.fillRect(x - 2, y - 59, 3, 19)
        c.fillStyle = '#d34437'
        c.fillRect(x, y - 59, 18, 9)
      }
      for (const side of [-1, 1]) {
        for (let j = 0; j < 15; j++) {
          const x = 512 + side * (117 + j * 11),
            h = 45 + random() * 90
          c.fillStyle = '#254e46'
          c.beginPath()
          c.moveTo(x - 19, 218)
          c.lineTo(x, 218 - h)
          c.lineTo(x + 19, 218)
          c.fill()
        }
      }
    }
    c.restore()
    // Flecks and fading in the print.
    for (let j = 0; j < 1400; j++) {
      c.fillStyle = j % 2 ? '#ffeec135' : '#5a2a1525'
      c.fillRect(random() * 1023, random() * 318, random() * 4, random() * 2.4)
    }
    c.restore()
  }
  return c
}

const brass = 0xc89449,
  gilt = 0xf9d286,
  bronze = 0x835323
const crimson = 0x882731,
  cream = 0xffdea8,
  mahogany = 0x40191a,
  teal = 0x294f53

/** Fibreglass animals cast in alternate poses. Local head points in +X. */
function horse(p: Parts, gold: Parts, index: number) {
  const coat = [0xf4dfbb, 0xbd653b, 0xe0d0b0, 0x526878][index % 4]
  const mane = [0xc17c3d, 0x512a21, 0x3e3434, 0xeac283][index % 4]
  const silk = [crimson, teal, 0x354e76, 0x9a414c][index % 4]
  const hoof = 0x352327
  const lifted = index % 2
  const angle = (tau * index) / 8
  p.polar(angle, 2.41, 1.21 + lifted * 0.24)
  gold.polar(angle, 2.41, 1.21 + lifted * 0.24)
  // Barrel, shoulder, haunches.
  p.oval(coat, [-0.02, 0, 0], [0.482, 0.225, 0.19], 0.05)
  p.oval(coat, [0.235, 0.025, 0], [0.224, 0.246, 0.181], 0.28)
  p.oval(coat, [-0.317, 0.022, 0], [0.237, 0.204, 0.173], -0.2)
  // Arched neck, poll, face taper, lower jaw.
  p.rod(coat, [0.255, 0.092, 0], [0.405, 0.461, 0], 0.204, 0.131, 13)
  p.oval(coat, [0.373, 0.324, 0], [0.158, 0.277, 0.14], -0.36)
  p.oval(coat, [0.473, 0.512, 0], [0.2, 0.149, 0.133], -0.41)
  p.rod(coat, [0.519, 0.492, 0], [0.701, 0.331, 0], 0.122, 0.081, 11)
  p.oval(coat, [0.664, 0.348, 0], [0.121, 0.079, 0.089], -0.52)
  p.oval(mane, [0.457, 0.638, 0], [0.136, 0.044, 0.088], -0.28)
  for (let j = 0; j < 7; j++) {
    const t = j / 6
    p.oval(mane, [0.382 - 0.239 * t, 0.598 - 0.373 * t, 0], [0.102, 0.065, 0.087 + 0.038 * t], 0.35)
  }
  // Tail built in three swept locks.
  for (let j = -1; j <= 1; j++) {
    const z = j * 0.041
    p.line(
      mane,
      [
        [-0.449, 0.118, z],
        [-0.627, 0.135 + z, z],
        [-0.69, -0.011, z],
        [-0.731, -0.148 + z, z],
        [-0.779 + j * 0.052, -0.244, z],
      ],
      0.043,
      13,
    )
    p.rod(mane, [-0.779 + j * 0.052, -0.244, z], [-0.846 + j * 0.051, -0.307 + z, z], 0.043, 0.003)
  }
  // Wool blanket, saddle and cantle.
  p.oval(silk, [-0.078, 0.144, 0], [0.259, 0.103, 0.224])
  p.oval(mahogany, [-0.083, 0.213, 0], [0.213, 0.055, 0.163])
  p.oval(mahogany, [-0.26, 0.25, 0], [0.06, 0.076, 0.142], 0.35)
  p.oval(mahogany, [0.117, 0.242, 0], [0.062, 0.069, 0.104], -0.22)
  for (const side of [-1, 1]) {
    const z = side * 0.114
    // Ears, eyes and nostrils.
    p.rod(coat, [0.416, 0.579, 0.61 * z], [0.39, 0.767, 0.91 * z], 0.045, 0.004)
    p.oval(0x291b17, [0.528, 0.521, 1.066 * z], [0.026, 0.022, 0.012], -0.18)
    p.dot(white, [0.539, 0.527, 1.137 * z], 0.006)
    p.dot(hoof, [0.726, 0.351, z * 0.62], 0.012)
    p.rod(mahogany, [0.685, 0.294, 0.49 * z], [0.619, 0.423, 0.837 * z], 0.012)
    p.rod(mahogany, [0.628, 0.348, 0.911 * z], [0.407, 0.599, 1.065 * z], 0.011)
    gold.dot(gilt, [0.616, 0.356, z], 0.026)
    p.line(
      mahogany,
      [
        [0.622, 0.354, z],
        [0.427, 0.23, 1.37 * z],
        [0.26, 0.237, 1.58 * z],
        [0.117, 0.272, 0.68 * z],
      ],
      0.009,
      10,
    )
    p.rod(silk, [0.412, 0.103, 1.15 * z], [0.21, -0.083, 1.51 * z], 0.031)
    gold.dot(gilt, [0.373, 0.082, 1.37 * z], 0.025)
    // Saddle cloth with piping and stirrups.
    p.oval(silk, [-0.074, 0.071, z * 1.6], [0.183, 0.141, 0.042])
    gold.line(
      gilt,
      [
        [-0.244, 0.12, z * 1.76],
        [-0.214, -0.011, z * 1.82],
        [-0.07, -0.068, z * 1.8],
        [0.065, 0.003, z * 1.815],
        [0.092, 0.122, z * 1.76],
      ],
      0.009,
      15,
    )
    p.rod(mahogany, [-0.027, 0.176, z * 1.62], [-0.032, -0.163, z * 2.06], 0.016)
    gold.line(
      brass,
      [
        [-0.032, -0.144, z * 2.06],
        [-0.098, -0.255, z * 2.06],
        [0.029, -0.255, z * 2.06],
        [-0.032, -0.144, z * 2.06],
      ],
      0.011,
      14,
    )
    gold.dot(gilt, [-0.024, 0.085, z * 1.94], 0.027)
    // Forelegs alternate a bent knee with a forward reach. Hocks point back.
    const reach = (side === 1) !== !!lifted
    for (const front of [true, false]) {
      const hip: XYZ = front ? [0.244, -0.02, z * 0.78] : [-0.324, -0.02, z * 0.79]
      const thigh: XYZ = front ? [0.341, -0.194, z] : [-0.244, -0.225, z]
      const knee: XYZ = front
        ? reach
          ? [0.486, -0.293, z]
          : [0.44, -0.382, z]
        : reach
          ? [-0.531, -0.444, z]
          : [-0.377, -0.422, z]
      const ankle: XYZ = front
        ? reach
          ? [0.657, -0.474, z]
          : [0.287, -0.616, z]
        : reach
          ? [-0.62, -0.701, z]
          : [-0.292, -0.72, z]
      const foot: XYZ = [ankle[0] + (front && !reach ? -0.05 : 0.04), ankle[1] - 0.083, z]
      p.rod(coat, hip, thigh, front ? 0.094 : 0.113, 0.071)
      p.rod(coat, thigh, knee, 0.075, 0.043)
      p.dot(coat, thigh, 0.073)
      p.dot(coat, knee, 0.055)
      p.rod(coat, knee, ankle, 0.045, 0.035)
      p.rod(coat, ankle, foot, 0.049, 0.047)
      p.dot(coat, ankle, 0.049)
      p.oval(hoof, foot, [0.073, 0.052, 0.052], -0.19)
      gold.rod(brass, ankle, [ankle[0], ankle[1] - 0.032, z], 0.049, 0.05)
    }
  }
}

/** A single rotating unit, measured from floor level. */
export function carousel(): THREE.Group {
  const group = new THREE.Group()
  group.name = '梦幻旋转木马'
  const p = new Parts(),
    gold = new Parts(),
    lamps = new Parts(),
    panels = new Parts()
  const random = rnd(2307)
  const bulb = (pos: XYZ, r: number) => {
    const chance = random()
    if (chance < 0.046) p.dot(0x725338, pos, r)
    else lamps.dot(chance < 0.29 ? 0xffaa49 : 0xffe5a1, pos, r)
  }
  // Rotating dais, fluted central cabinet and upper cornice.
  p.drum(mahogany, 0.046, 3.19, 0.092)
  gold.drum(bronze, 0.096, 3.2, 0.039, 3.338)
  p.drum(crimson, 0.188, 3.306, 0.173)
  p.drum(0x744525, 0.313, 3.354, 0.039)
  gold.drum(brass, 0.274, 3.374, 0.049)
  gold.drum(gilt, 0.115, 3.332, 0.016)
  for (let i = 0; i < 72; i++) {
    p.polar((i * tau) / 72)
    gold.polar((i * tau) / 72)
    lamps.polar((i * tau) / 72)
    p.box(mahogany, [0, 0.334, 2.12], [0.009, 0.003, 2.43])
    gold.box(brass, [0, 0.187, 3.318], [0.079, 0.079, 0.019], pi / 4)
    bulb([0.135, 0.187, 3.326], 0.033)
  }
  p.polar()
  gold.polar()
  p.drum(teal, 1.765, 0.967, 2.815, 0.967, 12)
  p.drum(crimson, 0.542, 1.04, 0.413, 1.04, 12)
  gold.drum(bronze, 0.399, 1.148, 0.127, 1.077)
  gold.drum(gilt, 0.753, 1.045, 0.055)
  gold.drum(brass, 2.806, 1.116, 0.09)
  p.drum(crimson, 3.003, 1.195, 0.334, 1.442, 12)
  // Underside and striped tent roof.
  p.drum(0x926339, 3.192, 3.239, 0.07)
  p.drum(mahogany, 3.424, 3.114, 0.386)
  gold.drum(gilt, 3.642, 3.343, 0.049)
  gold.drum(brass, 3.133, 3.307, 0.053)
  for (let i = 0; i < 32; i++) {
    const a = (i * tau) / 32
    p.part(
      new THREE.CylinderGeometry(0.239, 3.328, 0.642, 3, 1, true, a, tau / 32),
      i % 2 ? cream : crimson,
      [0, 3.97, 0],
    )
  }
  gold.drum(brass, 4.301, 0.295, 0.068, 0.262)
  gold.oval(gilt, [0, 4.424, 0], [0.124, 0.154, 0.124])
  const swagShape = new THREE.Shape()
  swagShape.moveTo(-0.819, 3.14)
  swagShape.lineTo(-0.819, 3.082)
  swagShape.bezierCurveTo(-0.798, 2.93, -0.493, 2.913, 0, 2.861)
  swagShape.bezierCurveTo(0.493, 2.913, 0.798, 2.93, 0.819, 3.082)
  swagShape.lineTo(0.819, 3.14)
  swagShape.closePath()
  const swag = new THREE.ExtrudeGeometry(swagShape, { depth: 0.042, bevelEnabled: false })
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12
    for (const part of [p, gold, lamps, panels]) part.polar(a)
    // Center mirrors, twisted brass stiles and radiator lights.
    p.box(0x557271, [0, 1.769, 0.948], [0.39, 1.798, 0.04])
    p.oval(0x91a698, [0, 1.766, 0.959], [0.162, 0.768, 0.052])
    gold.rod(brass, [0.24, 0.741, 0.923], [0.24, 2.859, 0.923], 0.051)
    gold.oval(brass, [0, 2.671, 0.972], [0.143, 0.121, 0.042])
    gold.oval(brass, [0, 0.871, 0.972], [0.143, 0.121, 0.042])
    for (let j = 0; j < 8; j++) bulb([0.24, 0.999 + j * 0.225, 0.976], 0.027)
    p.box(mahogany, [0, 3.092, 2.097], [0.125, 0.148, 2.179])
    gold.box(brass, [0, 3.02, 2.097], [0.119, 0.024, 2.19])
    for (let j = 0; j < 7; j++) bulb([0, 3.003, 1.227 + j * 0.285], 0.039)
    // Overhanging framed panels with a curved valance and finials.
    p.box(crimson, [0, 3.39, 3.164], [1.707, 0.567, 0.077])
    panels.part(unitPlane, white, [0, 3.396, 3.208], [1.65, 0.507, 1], 0, [0, (2 - (i % 3)) / 3, 1, 1 / 3])
    for (const h of [3.117, 3.674]) gold.box(brass, [0, h, 3.204], [1.721, 0.05, 0.065])
    gold.rod(gilt, [0.845, 3.059, 3.153], [0.845, 3.745, 3.153], 0.054)
    gold.oval(brass, [0.845, 3.063, 3.153], [0.078, 0.159, 0.077])
    p.part(swag, crimson, [0, 0, 3.127])
    gold.line(
      brass,
      [
        [-0.819, 3.082, 3.174],
        [-0.76, 2.983, 3.174],
        [-0.459, 2.924, 3.174],
        [0, 2.861, 3.174],
        [0.459, 2.924, 3.174],
        [0.76, 2.983, 3.174],
        [0.819, 3.082, 3.174],
      ],
      0.024,
      26,
    )
    for (let j = -5; j <= 5; j++) {
      const x = j * 0.145
      bulb([x, 3.681, 3.246], 0.038)
      bulb([x, 3.115, 3.237], 0.033)
      gold.dot(gilt, [x, 2.939 + x * x * 0.212, 3.183], 0.018)
    }
    gold.oval(gilt, [0, 2.842, 3.165], [0.096, 0.106, 0.088])
    bulb([0, 2.841, 3.226], 0.057)
    // Rope along the roof seam.
    gold.rod(brass, [0, 3.647, 3.331], [0, 4.303, 0.232], 0.018)
  }
  for (let i = 0; i < 8; i++) {
    gold.polar((i * tau) / 8, 2.41)
    gold.rod(gilt, [0, 0.332, 0], [0, 3.17, 0], 0.034)
    for (const y of [0.352, 0.405, 2.956, 3.018, 3.086]) gold.drum(brass, y, 0.078, 0.045, 0.093, 10)
    horse(p, gold, i)
  }
  p.add(group, finish(0.41))
  gold.add(group, finish(0.31, 0.4))
  panels.add(group, finish(0.43, 0.06, valance()))
  lamps.add(group, new THREE.MeshBasicMaterial({ color: new THREE.Color(2.75, 2.53, 2.23), vertexColors: true }))
  return group
}
