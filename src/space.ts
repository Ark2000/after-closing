import * as T from 'three/webgpu'
import { reflector, positionWorld, cameraPosition, texture, uv, float, vec2 } from 'three/tsl'
import { CellBatch, SpatialWorld, createRng, MASK_SOLID } from 'web-fps-engine'

export const pi = Math.PI,
  half = pi / 2
export const art = document.getElementById('atlas') as HTMLImageElement
const c = (n: number) => new T.Color(n)
type Paint = number | T.Color
export function paper(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const el = document.createElement('canvas')
  el.width = w
  el.height = h
  draw(el.getContext('2d')!)
  const mat = new T.CanvasTexture(el)
  mat.colorSpace = T.SRGBColorSpace
  mat.anisotropy = 4
  return mat
}
function tile(type: number) {
  const r = createRng(19481210)
  const t = paper(768, 768, (g) => {
    const n = 768,
      pix = g.createImageData(n, n),
      p = pix.data,
      seeds = Float32Array.from({ length: 65536 }, () => r() - 0.5)
    function noise(x: number, y: number, f: number) {
      x *= f
      y *= f
      const i = Math.floor(x),
        j = Math.floor(y),
        s = x - i,
        t = y - j
      const a = i & (f - 1),
        b = j & (f - 1),
        d = (i + 1) & (f - 1),
        e = (j + 1) & (f - 1)
      const u = s * s * (3 - 2 * s),
        v = t * t * (3 - 2 * t)
      return (
        (1 - v) * ((1 - u) * seeds[a + b * 256] + u * seeds[d + b * 256]) +
        v * ((1 - u) * seeds[a + e * 256] + u * seeds[d + e * 256])
      )
    }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const x = i / n,
          y = j / n,
          k = (i + j * n) * 4
        const n0 = noise(x, y, 8),
          n1 = noise(x, y, 32),
          n2 = noise(x, y, 128)
        const vein = noise(x + n0 * 0.11 + n1 * 0.03 + n2 * 0.006, y + n0 * 0.09 + n1 * 0.02, 8)
        const line = Math.pow(1 - Math.min(1, Math.abs(vein) * 6), 5)
        const v =
          (type === 1 ? 104 : 153) +
          n0 * 25 +
          n1 * 15 +
          n2 * 11 +
          (r() - 0.5) * (type === 1 ? 32 : 12) +
          (type === 0 ? line * 29 : 0)
        p[k] = type === 1 ? v : v + 4
        p[k + 1] = type === 1 ? v * 0.32 : v
        p[k + 2] = type === 1 ? v * 0.29 : v * 0.93
        p[k + 3] = 255
      }
    g.putImageData(pix, 0, 0)
    if (type === 1) {
      g.strokeStyle = '#b08c555c'
      g.lineWidth = 2
      for (let i = 0; i <= 12; i++)
        for (let j = 0; j <= 12; j++) {
          g.beginPath()
          g.moveTo(i * 64 - 32, j * 64)
          g.lineTo(i * 64, j * 64 - 32)
          g.lineTo(i * 64 + 32, j * 64)
          g.lineTo(i * 64, j * 64 + 32)
          g.closePath()
          g.stroke()
          g.fillStyle = '#dbaf6b'
          g.fillRect(i * 64 - 2, j * 64 - 2, 4, 4)
        }
    } else {
      const w = type === 2 ? 384 : 128
      for (let j = 0; j < n; j += w)
        for (let i = 0; i < n; i += w) {
          g.fillStyle = 'rgba(10,20,19,' + r() * 0.15 + ')'
          g.fillRect(i, j, w, w)
          g.strokeStyle = '#222526af'
          g.lineWidth = 1.3
          g.strokeRect(i, j, w, w)
          g.strokeStyle = '#e1d9c78a'
          g.lineWidth = 0.65
          g.strokeRect(i + 1, j + 1, w - 2, w - 2)
          if (type === 0) {
            g.fillStyle = '#272e2c'
            g.beginPath()
            g.moveTo(i - 6, j)
            g.lineTo(i, j - 6)
            g.lineTo(i + 6, j)
            g.lineTo(i, j + 6)
            g.closePath()
            g.fill()
          }
        }
    }
  })
  t.wrapS = t.wrapT = T.RepeatWrapping
  return t
}

export class Space {
  readonly rng = createRng(8347)
  readonly root = new T.Group()
  readonly block = new T.BoxGeometry()
  readonly board = new T.PlaneGeometry()
  readonly round = new T.CylinderGeometry(0.5, 0.5, 1, 28)
  readonly ball = new T.SphereGeometry(0.5, 12, 8)
  readonly satin = new T.MeshStandardMaterial({ roughness: 0.51, metalness: 0.09 })
  readonly metal = new T.MeshStandardMaterial({ roughness: 0.25, metalness: 0.53 })
  readonly glow = new T.MeshBasicMaterial()
  readonly glass = new T.MeshStandardMaterial({
    color: 0xaed6d1,
    roughness: 0.12,
    metalness: 0.16,
    transparent: true,
    opacity: 0.18,
    depthWrite: false,
    side: T.DoubleSide,
  })
  readonly mats = new Map<string, T.Material>()
  readonly cells: CellBatch
  readonly world: SpatialWorld
  readonly light = new T.HemisphereLight(0xc2dada, 0xb5a392, 0.52)
  readonly sun = new T.DirectionalLight(0xffe9cd, 0.6)
  readonly cleanup: (() => void)[] = []
  private tmp = new T.Object3D()
  private origin = new T.Matrix4()
  private combo = new T.Matrix4()
  private rad = 0
  private stamps = new Map<string, T.BufferGeometry>()
  stats = { instances: 0, batches: 0, stores: 0 }
  constructor(
    readonly scene: T.Scene,
    public width: number,
    public length: number,
    readonly quality: number,
    readonly batched: boolean,
  ) {
    this.world = new SpatialWorld({ bounds: [-width / 2, -length / 2, width / 2, length / 2] })
    this.cells = new CellBatch(batched ? 18 : Infinity, batched ? 12 : Infinity)
    this.sun.position.set(5, 9, 3)
    this.root.add(this.light, this.sun)
    scene.add(this.root)
    scene.background = new T.Color(0x081213)
    scene.fog = new T.FogExp2(0x102226, 0.027)
  }
  at(x: number, y: number, z: number, yaw: number, build: () => void) {
    const last = this.origin
    this.origin = last.clone().multiply(new T.Matrix4().makeRotationY(yaw).setPosition(x, y, z))
    this.rad += yaw
    build()
    this.origin = last
    this.rad -= yaw
  }
  put<G extends T.Object3D>(o: G, x: number, y: number, z: number, yaw = 0) {
    o.position.set(x, y, z)
    o.rotation.y = yaw
    o.applyMatrix4(this.origin)
    this.root.add(o)
    return o
  }
  piece(
    shape: T.BufferGeometry,
    mat: T.Material,
    col: Paint,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    yaw = 0,
    pitch = 0,
    roll = 0,
  ) {
    const o = this.tmp
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    o.rotation.set(pitch, yaw, roll, 'YXZ')
    o.updateMatrix()
    this.combo.multiplyMatrices(this.origin, o.matrix)
    this.cells.add(shape, mat, this.combo, col)
  }
  box(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    col: Paint,
    mat: T.Material = this.satin,
    yaw = 0,
    pitch = 0,
    roll = 0,
  ) {
    this.piece(this.block, mat, col, x, y, z, w, h, d, yaw, pitch, roll)
  }
  cyl(x: number, y: number, z: number, w: number, h: number, col: Paint, mat: T.Material = this.satin) {
    this.piece(this.round, mat, col, x, y, z, w, h, w)
  }
  bulb(x: number, y: number, z: number, w: number, h: number, d: number, col: Paint, mat: T.Material = this.glow) {
    this.piece(this.ball, mat, col, x, y, z, w, h, d)
  }
  plane(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    mat: T.Material,
    yaw = 0,
    pitch = 0,
    col: Paint = 0xffffff,
  ) {
    this.piece(this.board, mat, col, x, y, z, w, h, 1, yaw, pitch)
  }
  wall(x: number, z: number, w: number, d: number, h = 3.6, y = h / 2, solidOnly = false) {
    const p = this.tmp.position.set(x, y, z).applyMatrix4(this.origin)
    return this.world.addBox({
      x: p.x,
      z: p.z,
      y: p.y,
      w,
      d,
      h,
      yaw: this.rad,
      mask: solidOnly ? MASK_SOLID : undefined,
    })
  }
  point(x: number, y: number, z: number, color: number, power = 8, range = 9) {
    return this.put(new T.PointLight(color, power, range, 1.78), x, y, z)
  }
  label(text: string, bg = '#121b1b', ink = '#fff1ce', style = '600', aspect = 5, scale = 0.55) {
    const id = [text, bg, ink, style, aspect, scale].join('/')
    if (this.mats.has(id)) return this.mats.get(id)!
    const H = aspect > 2 ? 128 : 384,
      W = Math.max(64, Math.round(H * aspect))
    const map = paper(W, H, (g) => {
      g.fillStyle = bg
      g.fillRect(0, 0, W, H)
      const lines = text.split('|'),
        dy = H / (lines.length + 0.2)
      g.fillStyle = ink
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      const font = style === 'serif' ? 'Georgia,SimSun,serif' : '"Microsoft YaHei",Arial,sans-serif'
      lines.forEach((s, i) => {
        g.font = (style === 'serif' ? 'normal' : style) + ' ' + Math.floor(dy * scale) + 'px ' + font
        g.fillText(s, W * 0.5, H * 0.51 + (i - (lines.length - 1) * 0.5) * dy, W * 0.93)
      })
    })
    const m = new T.MeshBasicMaterial({ map })
    this.mats.set(id, m)
    return m
  }
  sign(
    text: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    bg = '#131e20',
    ink = '#fff0cb',
    style = '600',
    yaw = 0,
    scale = 0.74,
  ) {
    this.plane(x, y, z, w, h, this.label(text, bg, ink, style, Math.min(9, w / h), scale), yaw)
  }
  ad(id: number, x: number, y: number, z: number, w: number, h: number, yaw = 0, lum = 0.57) {
    let m = this.mats.get('ad')
    if (!m) {
      const map = new T.Texture(art)
      map.colorSpace = T.SRGBColorSpace
      map.needsUpdate = true
      map.anisotropy = 4
      this.mats.set('ad', (m = new T.MeshBasicMaterial({ map })))
    }
    const key = 'uv' + id
    if (!this.stamps.has(key)) {
      const g = new T.PlaneGeometry(),
        u = g.attributes.uv
      for (let i = 0; i < 4; i++)
        u.setXY(
          i,
          (id % 2) * 0.5 + 0.002 + 0.496 * u.getX(i),
          (1 - Math.floor(id / 2)) * 0.5 + 0.002 + 0.496 * u.getY(i),
        )
      this.stamps.set(key, g)
    }
    this.piece(this.stamps.get(key)!, m, new T.Color(lum, lum, lum), x, y, z, w, h, 1, yaw)
  }
  floor(type = 0, strength = 0.42, pitch = 6) {
    const map = tile(type)
    map.repeat.set(this.width / pitch, this.length / pitch)
    const m = new T.MeshStandardNodeMaterial({ map, roughness: type === 1 ? 0.91 : 0.33, metalness: 0.09 })
    const plane = new T.Mesh(new T.PlaneGeometry(this.width + 0.02, this.length + 0.02), m)
    plane.rotation.x = -half
    this.root.add(plane)
    if (strength > 0 && this.quality) {
      const mirror = reflector({
        resolutionScale: this.quality === 2 ? 0.55 : 0.34,
        bounces: false,
        generateMipmaps: true,
      })
      plane.add(mirror.target)
      const tileMap = texture(map, uv().mul(vec2(map.repeat.x, map.repeat.y)))
      const n: any = mirror
      n.uvNode = n.uvNode.add(vec2(tileMap.r.sub(0.25).mul(0.009), tileMap.g.sub(0.25).mul(0.012)))
      n.levelNode = float(this.quality === 2 ? 1.4 : 0.85)
      const angle = cameraPosition.sub(positionWorld).normalize().y.abs().oneMinus().pow(2).mul(0.78).add(0.22)
      m.emissiveNode = n.rgb.mul(strength).mul(angle)
      this.cleanup.push(() => mirror.dispose())
    }
  }
  shadow(x: number, z: number, w: number, d: number, opacity = 0.7) {
    const key = 'shadow' + opacity
    let m = this.mats.get(key)
    if (!m) {
      const map = paper(96, 96, (g) => {
        const a = g.createRadialGradient(48, 48, 1, 48, 48, 48)
        a.addColorStop(0, '#000')
        a.addColorStop(0.45, 'rgba(0,0,0,.74)')
        a.addColorStop(1, 'rgba(0,0,0,0)')
        g.fillStyle = a
        g.fillRect(0, 0, 96, 96)
      })
      this.mats.set(key, (m = new T.MeshBasicMaterial({ map, transparent: true, opacity, depthWrite: false })))
    }
    this.plane(x, 0.008, z, w, d, m, 0, -half)
  }
  finish() {
    const group = this.cells.finish()
    this.stats.instances = group.userData.instances
    this.stats.batches = group.children.length
    this.root.add(group)
  }
  dispose() {
    for (const fn of this.cleanup) fn()
    const owned = new Set<{ dispose: () => void }>()
    this.root.traverse((o) => {
      const mesh = o as T.Mesh
      if ((o as T.InstancedMesh).isInstancedMesh) owned.add(o as T.InstancedMesh)
      if (mesh.geometry) owned.add(mesh.geometry)
      if (!mesh.material) return
      for (const m of Array.isArray(mesh.material) ? mesh.material : [mesh.material]) {
        owned.add(m)
        for (const v of Object.values(m)) if (v instanceof T.Texture) owned.add(v)
      }
    })
    for (const a of owned) a.dispose()
    this.root.removeFromParent()
    this.root.clear()
  }
}
export function hot(col: number, gain = 3) {
  return c(col).multiplyScalar(gain)
}
