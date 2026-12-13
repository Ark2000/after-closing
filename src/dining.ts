import * as T from 'three/webgpu'
import { Space, half, pi, hot, paper } from './space'

const stalls = [
  ['港湾烧味', 'CANTONESE ROAST', '#84231b', '蜜汁叉烧饭', '脆皮烧鸭', '烧味双拼', '白切鸡饭'],
  ['江南小馆', 'JIANGNAN', '#28594a', '葱油拌面', '鲜肉馄饨', '桂花糖藕', '小笼汤包'],
  ['老陈牛肉面', 'CHEN’S NOODLES', '#9e3616', '红烧牛肉面', '清炖牛腩面', '酸菜肉丝面', '卤蛋加面'],
  ['蜀香小炒', 'SICHUAN KITCHEN', '#8a2919', '回锅肉饭', '麻婆豆腐', '鱼香肉丝', '水煮肉片'],
  ['四季糖水', 'SWEET SEASONS', '#754735', '桂花芋圆', '红豆双皮奶', '杏仁茶', '芒果西米露'],
  ['春风茶座', 'SPRING TEA', '#345348', '丝袜奶茶', '香浓咖啡', '冻柠茶', '菠萝油'],
  ['陶家煲仔', 'CLAYPOT RICE', '#784124', '腊味煲仔饭', '香菇滑鸡', '豉汁排骨', '牛肉窝蛋'],
  ['北方饺子', 'HANDMADE DUMPLINGS', '#7e261d', '韭菜鸡蛋', '芹菜猪肉', '鲜虾三鲜', '香菇鲜肉'],
  ['海角砂锅', 'SEAFOOD KITCHEN', '#185356', '鲜虾砂锅粥', '干贝鲜粥', '海鲜炒粉', '清蒸鲈鱼'],
  ['阿潘铁板烧', 'PAN’S GRILL', '#63241d', '黑椒牛柳', '香煎鸡扒', '铁板鱿鱼', '芝士焗饭'],
]

// One lightbox canvas per concession. Prices, stall numbers and names remain
// legible at counter distance. The plates are illustrated directly on the menu.
function lightbox(s: Space, index: number) {
  const [name, en, paint, ...menu] = stalls[index]
  const tex = paper(1440, 432, (g) => {
    function text(
      str: string,
      x: number,
      y: number,
      size: number,
      color: string,
      face = '"Microsoft YaHei",sans-serif',
    ) {
      g.fillStyle = color
      g.font = 'bold ' + size + 'px ' + face
      g.textAlign = 'center'
      g.textBaseline = 'middle'
      g.fillText(str, x, y)
    }
    function oval(x: number, y: number, w: number, h: number, col: string, a = 0) {
      g.fillStyle = col
      g.beginPath()
      g.ellipse(x, y, w, h, a, 0, 2 * pi)
      g.fill()
    }
    g.fillStyle = paint
    g.fillRect(0, 0, 1440, 432)
    g.strokeStyle = '#e0b36a'
    g.lineWidth = 3
    g.strokeRect(12, 12, 1416, 206)
    g.fillStyle = '#f5d19b'
    g.fillRect(61, 48, 145, 130)
    text('档 口', 133, 76, 30, paint)
    text(String(index + 1).padStart(2, '0'), 133, 137, 79, paint, 'Georgia')
    text(name.split('').join(' '), 720, 98, 119, '#fff2c8', '"KaiTi","SimSun",serif')
    text(en.split('').join(' '), 720, 182, 28, '#ffd297', 'Georgia')
    text('金 海 食 坊', 1287, 99, 34, '#ffdd9d')
    text('J I N   H A I', 1287, 145, 22, '#ffdd9d', 'Georgia')
    for (let j = 0; j < 4; j++) {
      const x = j * 360
      g.fillStyle = j % 2 ? '#ecc790' : '#ffe7b3'
      g.fillRect(x + 3, 234, 354, 194)
      const cx = x + 92,
        cy = 331
      oval(cx + 2, cy + 8, 80, 68, '#b68650')
      oval(cx, cy, 79, 67, '#fff8e8')
      if (index === 5 && j < 3) {
        oval(cx + 44, cy - 3, 24, 22, '#c9ac7b')
        oval(cx + 44, cy - 3, 15, 14, '#fff8e8')
        oval(cx, cy + 2, 55, 49, '#c9ac7b')
        oval(cx, cy - 9, 58, 48, '#faf4dd')
        oval(cx, cy - 9, 49, 39, ['#b46932', '#371206', '#d68011'][j])
        if (j === 2) {
          oval(cx + 25, cy - 42, 22, 20, '#eabb0f')
          oval(cx + 25, cy - 42, 17, 16, '#f7e585')
        }
      } else if (index === 7 || (index === 1 && j === 3)) {
        for (let i = 0; i < 7; i++) {
          const a = (i * pi) / 3
          const dx = i === 6 ? 0 : Math.cos(a) * 43,
            dy = i === 6 ? 0 : Math.sin(a) * 38
          oval(cx + dx, cy + dy + 4, 16, 22, '#aa7954', a)
          oval(cx + dx, cy + dy, 17, 21, '#f4d798', a)
          oval(cx + dx + 3, cy + dy, 13, 18, '#faebc0', a)
        }
      } else {
        oval(cx, cy, 69, 57, '#be9a6b')
        oval(cx, cy + 1, 65, 54, ['#873c1b', '#edca79', '#cc6519', '#d67e22', '#f1d596'][(index + j) % 5])
        const swatches =
          index === 4
            ? ['#7a251b', '#fbecd5', '#a13b2c', '#ffcf71']
            : index === 8
              ? ['#edac6b', '#b23d0f', '#ffecd2', '#737933']
              : ['#593417', '#facc6b', '#b55721', '#ffdc8d', '#795216', '#6b8625']
        for (let i = 0; i < 99; i++) {
          const a = 2 * pi * s.rng(),
            r = Math.sqrt(s.rng()) * 53
          oval(
            cx + r * Math.cos(a),
            cy + r * 0.84 * Math.sin(a),
            3 + s.rng() * 10,
            3 + s.rng() * 4,
            swatches[i % swatches.length],
            a,
          )
        }
        if (index !== 4 && index !== 8) {
          for (let i = 0; i < 3 + j; i++) {
            oval(cx - 30 + i * 13, cy + 17, 14, 23, '#f6cb72', -0.28)
            oval(cx - 30 + i * 13, cy + 16, 12, 20, index > 5 ? '#a43618' : '#693011', -0.28)
          }
          if ((index + j) % 2 === 0) {
            oval(cx + 21, cy - 23, 23, 18, '#fff8dc', 0.3)
            oval(cx + 21, cy - 22, 11, 10, '#eb910f')
          }
        }
      }
      text(menu[j], x + 261, 305, 31, '#361c0b')
      const price = index === 2 ? [12, 14, 10, 6][j] : 8 + ((index * 7 + j * 5) % 13)
      text('￥' + price + '.00', x + 261, 364, 36, '#95150d', 'Georgia')
    }
    const shade = g.createLinearGradient(0, 0, 0, 432)
    shade.addColorStop(0, '#381d0f77')
    shade.addColorStop(0.35, '#fffac20b')
    shade.addColorStop(0.74, '#ffdeb000')
    shade.addColorStop(1, '#44220448')
    g.fillStyle = shade
    g.fillRect(0, 0, 1440, 432)
  })
  return new T.MeshBasicMaterial({ map: tex })
}

const chrome = 0xa09d8c,
  enamel = 0xeee1bd,
  coal = 0x25292a
function counter(s: Space, id: number) {
  // The local +Z side faces the dining room.
  const oak = id % 3 === 0 ? 0x723521 : id % 3 === 1 ? 0x734d32 : 0x482921
  s.box(0, 2.31, -3.28, 6.6, 4.62, 0.14, 0x615b4b)
  s.box(0, 1.69, -3.19, 6.37, 1.47, 0.03, 0xbab094)
  for (let k = -12; k <= 12; k++) s.box(k * 0.25, 1.7, -3.17, 0.009, 1.47, 0.01, 0x42392f)
  for (let k = 0; k < 6; k++) s.box(0, 1.01 + k * 0.25, -3.16, 6.37, 0.009, 0.01, 0x42392f)
  s.box(0, 0.51, -2.81, 6.4, 1.02, 0.76, 0x575953, s.metal)
  s.box(0, 1.041, -2.81, 6.4, 0.045, 0.78, chrome, s.metal)
  s.box(-0.55, 2.19, -2.77, 3.95, 0.42, 1.03, chrome, s.metal)
  s.box(-0.55, 1.983, -2.31, 3.72, 0.034, 0.07, hot(0xffde9e), s.glow)
  for (let j = 0; j < 4; j++) {
    const x = -1.95 + j * 0.91
    s.cyl(x, 1.21, -2.7, 0.51, 0.28, chrome, s.metal)
    s.cyl(x, 1.36, -2.7, 0.52, 0.045, 0xb7b5a7, s.metal)
    s.cyl(x, 1.39, -2.7, 0.1, 0.058, coal)
  }
  s.box(2.34, 1.35, -2.99, 1.12, 2.7, 0.67, 0x373c3a, s.metal)
  s.box(2.34, 1.62, -2.63, 0.94, 1.76, 0.052, 0x6c837d)
  for (let i = 0; i < 4; i++) {
    s.box(2.34, 0.79 + 0.42 * i, -2.56, 0.98, 0.026, 0.18, 0xe3ddbd)
    for (let k = 0; k < 6; k++)
      s.cyl(1.98 + k * 0.141, 0.928 + 0.42 * i, -2.56, 0.102, 0.24, [0xb34422, 0xbaa54c, 0x375837][(k + i) % 3])
  }
  s.box(0, 3.45, -0.48, 6.56, 2.5, 1.33, 0x30241e)
  s.box(0, 3.35, 0.206, 6.27, 1.966, 0.079, 0x342521, s.metal)
  s.plane(0, 3.35, 0.25, 6.16, 1.85, lightbox(s, id))
  s.box(0, 2.245, 0.18, 6.32, 0.042, 0.05, hot(0xffbf63, 2.2), s.glow)
  for (const side of [-1, 1]) {
    s.box(side * 3.22, 2.3, -1.51, 0.16, 4.65, 3.56, oak)
    s.box(side * 3.22, 2.3, 0.285, 0.164, 4.65, 0.04, chrome, s.metal)
  }
  s.box(0, 0.48, -0.22, 6.35, 0.96, 0.86, oak)
  s.box(0, 0.095, 0.221, 6.34, 0.19, 0.05, coal, s.metal)
  for (let i = -20; i <= 20; i++) s.box(i * 0.151, 0.56, 0.23, 0.089, 0.71, 0.057, oak)
  s.box(0, 0.98, -0.21, 6.38, 0.087, 1.05, 0x302e29, s.metal)
  s.box(0, 0.929, 0.253, 6.29, 0.019, 0.04, hot(0xffbb63, 1.18), s.glow)
  // The counter is a single solid volume, even between the upright posts.
  s.wall(0, -1.51, 6.61, 3.64, 2.08)
  s.shadow(0, 0.26, 8.4, 1.2)
  for (const x of [-2.8, -1.13, 0.54, 2.21]) {
    s.box(x, 1.33, 0.191, 0.033, 0.617, 0.033, chrome, s.metal)
    s.box(x, 1.638, -0.142, 0.033, 0.037, 0.69, chrome, s.metal)
  }
  s.box(-0.295, 1.65, -0.138, 5.1, 0.039, 0.717, chrome, s.metal)
  s.box(-0.295, 1.62, 0.068, 5.02, 0.026, 0.082, hot(0xffce82, 1.8), s.glow)
  s.plane(-0.295, 1.342, 0.192, 5.02, 0.54, s.glass)
  for (let i = 0; i < 6; i++) {
    const x = -2.48 + i * 0.67
    s.box(x, 1.081, -0.132, 0.596, 0.106, 0.514, chrome, s.metal)
    s.box(x, 1.136, -0.132, 0.515, 0.01, 0.443, (i + id) % 3 === 1 ? 0x532513 : 0x6d5d48)
    s.box(x, 1.19, 0.113, 0.253, 0.082, 0.019, 0xe7c797)
  }
  for (let k = 0; k < 7; k++) s.cyl(1.77, 1.045 + k * 0.029, -0.105, 0.304, 0.03, enamel)
  s.box(2.672, 1.082, -0.089, 0.56, 0.118, 0.477, coal)
  s.box(2.672, 1.21, -0.089, 0.117, 0.189, 0.1, coal)
  s.box(2.672, 1.369, -0.089, 0.51, 0.283, 0.085, coal)
  s.box(2.672, 1.369, -0.043, 0.448, 0.212, 0.009, 0x163231, s.glow)
  s.sign('￥  0.00', 2.672, 1.37, -0.036, 0.427, 0.151, '#142b26', '#91bb6b', '600')
  s.stats.stores++
}

function chair(s: Space, color: number) {
  // Formica seats, riveted backs, square-tube legs, rubber feet.
  s.box(0, 0.453, 0, 0.421, 0.041, 0.408, color)
  s.box(0, 0.403, 0, 0.359, 0.054, 0.354, coal)
  for (const x of [-0.162, 0.162]) {
    for (const z of [-0.15, 0.15]) {
      s.box(x, 0.204, z, 0.024, 0.409, 0.025, chrome, s.metal)
      s.box(x, 0.022, z, 0.031, 0.044, 0.032, coal)
    }
    s.box(x, 0.621, 0.218, 0.026, 0.424, 0.024, chrome, s.metal, 0, 0.158)
    s.box(x, 0.213, 0, 0.019, 0.019, 0.3, chrome, s.metal)
  }
  s.box(0, 0.767, 0.219, 0.447, 0.221, 0.046, color, s.satin, 0, 0.133)
  s.box(0, 0.604, 0.19, 0.421, 0.041, 0.036, color)
}

function table(s: Space, hero = false) {
  const width = hero ? 1.59 : 1.39
  s.shadow(0, 0, hero ? 3.6 : 2.62, hero ? 2 : 3.28, 0.78)
  s.box(0, 0.744, 0, width, 0.059, 0.901, 0x4b2b20)
  s.box(0, 0.773, 0, width + 0.003, 0.014, 0.906, hero ? 0xf7e1b3 : 0xd5b88c)
  for (const side of [-1, 1]) {
    s.box(0.42 * side, 0.038, 0, 0.335, 0.067, 0.615, coal, s.metal)
    s.box(0.42 * side, 0.381, 0, 0.089, 0.681, 0.097, chrome, s.metal)
    s.box(0.42 * side, 0.696, 0, 0.327, 0.045, 0.577, coal)
  }
  s.wall(0, 0, width, 0.91, 0.78)
  if (hero) {
    for (const side of [-1, 1]) {
      s.at(1.064 * side, 0, side * 0.115, side * half + side * 0.17, () => {
        chair(s, 0x9a331a)
        s.wall(0, 0, 0.45, 0.48, 0.872)
      })
    }
    const x = -0.537,
      z = -0.18
    s.at(0, 0.773, 0, 0, () => {
      s.shadow(x, z, 0.335, 0.335, 0.86)
      // The rectangular tray sits nearly flush with the tabletop. A short
      // penumbra keeps the rim grounded when ambient occlusion is disabled.
      const shade = paper(192, 128, (g) => {
        g.filter = 'blur(5px)'
        g.fillStyle = 'rgba(18,8,2,.72)'
        g.fillRect(17, 11, 158, 106)
      })
      const mat = new T.MeshBasicMaterial({ map: shade, transparent: true, depthWrite: false })
      s.plane(0, 0.008, 0, 0.788, 0.527, mat, 0, -half)
    })
    s.cyl(x, 0.798, z, 0.201, 0.036, coal)
    s.cyl(x, 1.041, z, 0.019, 0.475, chrome, s.metal)
    s.box(x, 1.304, z, 0.351, 0.291, 0.033, 0xb88d58, s.metal)
    for (const side of [-1, 1])
      s.sign('47', x, 1.304, z + side * 0.018, 0.332, 0.275, '#a32611', '#fff1d7', '700', side === 1 ? 0 : pi, 1.04)
    return
  }
  const color = [0x9f3c1e, 0xb66324, 0x782f21, 0x885224][Math.floor(s.rng() * 4)]
  for (const side of [-1, 1])
    for (const seat of [-1, 1]) {
      const pulled = s.rng() < 0.16
      const yaw = (side < 0 ? pi : 0) + (s.rng() - 0.5) * (pulled ? 0.9 : 0.15)
      s.at(0.341 * seat, 0, side * (pulled ? 0.914 : 0.643), yaw, () => {
        chair(s, color)
        s.wall(0, 0.019, 0.443, 0.453, 0.87)
      })
    }
  // Plastic tissues and sauce bottles. No other table receives the meal.
  const end = s.rng() < 0.5 ? 1 : -1
  s.box(0.564 * end, 0.846, 0, 0.177, 0.13, 0.174, 0x7a221a)
  s.box(0.564 * end, 0.914, 0, 0.174, 0.012, 0.169, 0xdab685)
  s.box(0.564 * end, 0.956, 0, 0.104, 0.088, 0.009, 0xe3decc, s.satin, 0.054, 0.235)
  for (const j of [-1, 1]) {
    const x = 0.561 * end,
      z = j * 0.157
    s.cyl(x, 0.862, z, 0.071, 0.164, j < 0 ? 0x4d2c1b : 0x96250d)
    s.cyl(x, 0.953, z, 0.048, 0.028, 0xe2b758)
  }
  if (s.rng() < 0.35) {
    s.at(-0.243 * end, 0, 0.071, s.rng() * 0.49 - 0.211, () => {
      s.box(0, 0.791, 0, 0.516, 0.022, 0.39, 0x59291f)
      s.box(0, 0.802, 0, 0.487, 0.004, 0.361, 0x301e1e)
      s.cyl(0.119, 0.883, 0.049, 0.088, 0.158, 0xcebf92)
      s.cyl(0.119, 0.964, 0.049, 0.081, 0.003, 0x513223)
      s.cyl(-0.093, 0.821, 0, 0.213, 0.035, enamel)
      s.cyl(-0.093, 0.84, 0, 0.16, 0.003, 0xac9f86)
    })
  }
}

function ceiling(s: Space) {
  const plaster = 0x93988b
  s.box(0, 4.79, 0, 30.3, 0.18, 34.2, plaster)
  // Suspended perforated tile grid and alternating air returns.
  for (let i = -19; i <= 19; i++) s.box(i * 0.6, 4.686, 0, 0.021, 0.023, 34, 0x505852)
  for (let i = -28; i <= 28; i++) s.box(0, 4.686, i * 0.6, 23, 0.023, 0.021, 0x505852)
  for (const side of [-1, 1]) {
    for (const x of [4.5, 9.3]) {
      for (let k = -4; k <= 4; k++) {
        const z = k * 3.6
        s.box(x * side, 4.645, z, 0.574, 0.054, 1.173, 0x303536)
        for (let j = -1; j <= 1; j++)
          s.box(
            (x + j * 0.148) * side,
            4.61,
            z,
            0.099,
            0.039,
            1.09,
            hot(0xe8ffff, k === 1 && x === 4.5 ? 0.45 : 1.65),
            s.glow,
          )
        for (let j = -3; j <= 3; j++) s.box(x * side, 4.58, z + j * 0.148, 0.56, 0.032, 0.023, 0x868679, s.metal)
      }
    }
    for (let k = -3; k <= 3; k++) {
      const x = side * 6.9,
        z = k * 4.8 + 0.3
      s.box(x, 4.65, z, 0.578, 0.07, 0.576, 0x212627)
      for (let i = -4; i <= 4; i++) s.box(x, 4.611, z + i * 0.058, 0.531, 0.047, 0.032, 0x686b63)
    }
    // Long recessed coves parallel to the stalls.
    for (const x of [1.86, 10.65]) {
      s.box(x * side, 4.496, 0, 0.536, 0.38, 34, 0xb09c74)
      s.box(x * side, 4.296, 0, 0.561, 0.047, 34, 0x553425)
      s.box((x - 0.28) * side, 4.405, 0, 0.036, 0.069, 34, hot(0xffc57b, 1.35), s.glow)
      s.box((x + 0.28) * side, 4.405, 0, 0.036, 0.069, 34, hot(0xffc57b, 1.35), s.glow)
    }
  }
  for (let i = -4; i <= 4; i++) {
    const z = i * 3.6
    for (const x of [-0.61, 0.61]) {
      s.cyl(x, 4.669, z, 0.22, 0.077, coal, s.metal)
      s.cyl(x, 4.626, z, 0.143, 0.018, hot(0xffdfa8, 2.4), s.glow)
    }
  }
  // A single low, pleated pendant hangs directly over table 47.
  s.cyl(0, 4.604, 1, 0.259, 0.139, coal, s.metal)
  s.cyl(0, 3.858, 1, 0.021, 1.47, coal)
  s.cyl(0, 3.12, 1, 0.147, 0.17, chrome, s.metal)
  const shade = new T.CylinderGeometry(0.17, 0.503, 0.449, 48)
  s.piece(shade, s.satin, 0x9d431f, 0, 2.828, 1, 1, 1, 1)
  s.cyl(0, 2.602, 1, 1.037, 0.042, 0x583426, s.metal)
  s.cyl(0, 2.576, 1, 0.963, 0.024, hot(0xffda91, 2.4), s.glow)
  s.bulb(0, 2.58, 1, 0.234, 0.184, 0.234, hot(0xffdb99, 3.3))
}

function clockSign() {
  const face = paper(384, 384, (g) => {
    g.fillStyle = '#2f2822'
    g.fillRect(0, 0, 384, 384)
    g.fillStyle = '#e2c992'
    g.beginPath()
    g.arc(192, 192, 176, 0, 2 * pi)
    g.fill()
    g.translate(192, 192)
    for (let k = 0; k < 60; k++) {
      g.fillStyle = '#2f2822'
      g.fillRect(-2, -164, k % 5 === 0 ? 6 : 3, k % 5 === 0 ? 19 : 9)
      g.rotate(pi / 30)
    }
    for (const [a, w, h] of [
      [((11 + 47 / 60) * pi) / 6, 10, 98],
      [(47 * pi) / 30, 6, 142],
    ]) {
      g.save()
      g.rotate(a)
      g.fillRect(-w / 2, -h, w, h + 11)
      g.restore()
    }
  })
  return new T.MeshBasicMaterial({ map: face })
}

function endWall(s: Space, exit: boolean) {
  // The exit prefab sits just in front of this wall, between the two frames.
  s.box(0, 2.35, -0.08, 30.32, 4.72, 0.16, 0x977b61)
  s.wall(0, -0.08, 30.17, 0.16, 4.7)
  for (const side of [-1, 1]) {
    const x = side * 6.39
    s.box(x, 1.75, 0.02, 9.71, 3.5, 0.056, 0x533529)
    s.box(x, 0.48, 0.062, 9.7, 0.93, 0.061, 0x402b23)
    s.box(x, 0.997, 0.13, 9.72, 0.088, 0.16, chrome, s.metal)
    s.box(x, 3.48, 0.139, 9.77, 0.11, 0.19, chrome, s.metal)
    for (let k = 0; k < 28; k++) s.box(side * (1.618 + k * 0.35), 2.211, 0.078, 0.031, 2.38, 0.041, 0xa5734a)
    if (side < 0) {
      s.box(x, 2.21, 0.177, 2.32, 2.32, 0.177, chrome, s.metal)
      s.ad(3, x, 2.21, 0.27, 2.21, 2.21, 0, 0.76)
    } else {
      s.box(x, 1.23, 0.658, 3.16, 2.46, 1.143, 0x402e21)
      s.box(x, 1.39, 1.239, 3.04, 0.88, 0.03, coal)
      s.box(x, 1.043, 1.347, 3.19, 0.067, 0.344, chrome, s.metal)
      for (const k of [-1, 0, 1]) {
        s.box(x + k, 1.45, 1.248, 0.051, 0.88, 0.052, chrome, s.metal)
        for (let l = 0; l < 5; l++) s.box(x + k + 0.45, 1.11 + l * 0.032, 1.319, 0.51, 0.027, 0.327, 0x642d21)
      }
      s.sign('餐 具 回 收   TRAY RETURN', x, 2.154, 1.238, 3.06, 0.492, '#3c2d22', '#ffdeb0')
      s.wall(x, 0.757, 3.21, 1.58, 2.5)
    }
  }
  if (!exit) {
    s.box(0, 1.85, 0.062, 3.1, 3.7, 0.081, 0x302621)
    s.plane(0, 2.42, 0.11, 1.175, 1.175, clockSign())
    s.sign('营业时间   10:00 – 22:00', 0, 1.36, 0.112, 2.81, 0.442, '#371d13', '#fcd191')
  }
}

function nameboard() {
  const map = paper(1536, 232, (g) => {
    const grad = g.createLinearGradient(0, 0, 0, 232)
    grad.addColorStop(0, '#34170d')
    grad.addColorStop(0.42, '#792814')
    grad.addColorStop(1, '#3f1e14')
    g.fillStyle = grad
    g.fillRect(0, 0, 1536, 232)
    g.strokeStyle = '#d19655'
    g.lineWidth = 4
    g.strokeRect(10, 10, 1516, 212)
    g.fillStyle = '#ffdfa1'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    g.font = 'bold 118px "KaiTi", "SimSun", serif'
    Array.from('金海食坊').forEach((c, i) => g.fillText(c, 474 + i * 196, 94))
    g.font = 'bold 32px Georgia,serif'
    g.fillText('J I N   H A I      •      F O O D   H A L L', 768, 185)
    for (const side of [-1, 1]) {
      g.save()
      g.translate(768 + side * 613, 116)
      g.beginPath()
      g.arc(0, 0, 72, 0, 2 * pi)
      g.stroke()
      g.beginPath()
      g.arc(0, 0, 64, 0, 2 * pi)
      g.stroke()
      g.font = 'bold 68px Georgia,serif'
      g.fillText('3F', 0, 3)
      for (const y of [-8, 8]) g.fillRect(-side * 103, y, -side * 112, 3)
      g.translate(-side * 232, 0)
      g.rotate(pi / 4)
      g.fillRect(-9, -9, 18, 18)
      g.restore()
    }
  })
  return new T.MeshBasicMaterial({ map })
}

export function dining(s: Space): void {
  s.floor(0, 0.27)
  ceiling(s)
  s.at(0, 0, -17, 0, () => endWall(s, true))
  s.at(0, 0, 17, pi, () => endWall(s, false))
  for (const side of [-1, 1]) {
    s.box(side * 15.05, 2.356, 0, 0.21, 4.715, 34, 0x634e39)
    for (let i = 0; i < 5; i++)
      s.at(side * 11.49, 0, (i - 2) * 6.6, -side * half, () => counter(s, i + (side > 0 ? 5 : 0)))
    for (const x of [3.057, 7.26]) {
      for (let row = -4; row <= 4; row++) s.at(side * x, 0, row * 3.55, 0, () => table(s))
    }
    for (const x of [1.723, 9.391]) {
      s.box(side * x, 0.003, 0, 0.206, 0.005, 34, 0x562b20)
      s.box(side * (x + 0.184), 0.003, 0, 0.035, 0.005, 34, 0x492414)
    }
    for (const z of [-9.24, 0, 9.24]) {
      const x = side * 5.19
      s.cyl(x, 2.34, z, 0.799, 4.681, 0xd9b996)
      s.cyl(x, 0.425, z, 0.836, 0.846, 0x553828)
      s.cyl(x, 0.1, z, 0.862, 0.19, chrome, s.metal)
      for (const y of [0.842, 0.878, 3.53, 3.59, 4.17]) s.cyl(x, y, z, 0.849, 0.027, chrome, s.metal)
      s.cyl(x, 4.37, z, 0.961, 0.35, 0x896743)
      s.cyl(x, 4.19, z, 0.952, 0.047, hot(0xffce79, 1.65), s.glow)
      s.cyl(x, 4.61, z, 1.17, 0.18, 0xd3be94)
      s.shadow(x, z, 2.5, 2.5)
      s.wall(x, z, 0.766, 0.766, 4.65)
      for (const face of [-1, 1]) {
        s.sign('3F', x, 2.81, z + 0.409 * face, 0.591, 0.486, '#77281c', '#f9d594', '600', face > 0 ? 0 : pi, 0.98)
      }
    }
    for (const z of [-6.4, 6.4]) s.point(side * 10.66, 2.05, z, 0xffb365, 10, 8)
  }
  // Suspend the nameboard above the approach, clear of the pendant's sightline.
  for (const x of [-2.58, 2.58]) s.box(x, 4.272, 5.46, 0.047, 0.855, 0.047, coal, s.metal)
  s.box(0, 3.417, 5.46, 6.126, 1.022, 0.218, 0xb28b4c, s.metal)
  s.box(0, 3.417, 5.46, 6.077, 0.947, 0.235, 0x4c261c)
  const sign = nameboard()
  for (const face of [-1, 1]) s.plane(0, 3.417, 5.46 + face * 0.124, 6.037, 0.926, sign, face > 0 ? 0 : pi)
  s.at(0, 0, 1, 0, () => table(s, true))
  s.point(0, 2.318, 1, 0xffce85, 5.4, 5.1)
  for (const z of [-10.55, 10.55]) s.point(0, 3.86, z, 0xd7f3ff, 11.3, 10.5)
}
