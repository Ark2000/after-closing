import * as THREE from 'three/webgpu'

function makeCanvas(w, h) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  return { c, ctx: c.getContext('2d') }
}

function finishTex(c) {
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  tex.needsUpdate = true
  return tex
}

export function makeStoreSign(brand, sub, bgHex, fgHex, accentHex = '#e6c27a') {
  const { c, ctx } = makeCanvas(512, 128)
  ctx.fillStyle = bgHex
  ctx.fillRect(0, 0, 512, 128)
  ctx.strokeStyle = accentHex
  ctx.lineWidth = 4
  ctx.strokeRect(8, 8, 496, 112)

  ctx.fillStyle = fgHex
  ctx.font = '700 50px "Segoe UI", "PingFang SC", sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(brand, 256, 54)

  ctx.fillStyle = accentHex
  ctx.font = '500 20px "Segoe UI", "PingFang SC", sans-serif'
  ctx.fillText(sub, 256, 98)
  return finishTex(c)
}

export function makePromoBanner(title, sub, topCol, botCol) {
  const { c, ctx } = makeCanvas(256, 512)
  const g = ctx.createLinearGradient(0, 0, 0, 512)
  g.addColorStop(0, topCol)
  g.addColorStop(1, botCol)
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 512)

  ctx.fillStyle = 'rgba(255,255,255,0.09)'
  for (let i = 0; i < 6; i++) {
    ctx.fillRect(0, 42 + i * 82, 256, 16)
  }
  ctx.strokeStyle = 'rgba(255,245,220,0.45)'
  ctx.lineWidth = 4
  ctx.strokeRect(12, 12, 232, 488)

  ctx.fillStyle = '#fff9ec'
  ctx.textAlign = 'center'
  ctx.font = '700 40px "PingFang SC", "Microsoft YaHei", sans-serif'
  ctx.fillText(title, 128, 170)

  ctx.fillStyle = '#ffe29c'
  ctx.font = '700 56px "Segoe UI", sans-serif'
  ctx.fillText('2008', 128, 256)

  ctx.fillStyle = '#f3ece0'
  ctx.font = '500 22px "PingFang SC", "Segoe UI", sans-serif'
  ctx.fillText(sub, 128, 336)

  ctx.fillStyle = 'rgba(255,255,255,0.55)'
  ctx.font = '600 15px "Segoe UI", sans-serif'
  ctx.fillText('GRAND PLAZA · 宏图广场', 128, 456)
  return finishTex(c)
}

export function makeExitSign() {
  const { c, ctx } = makeCanvas(256, 96)
  ctx.fillStyle = '#093c28'
  ctx.fillRect(0, 0, 256, 96)
  ctx.strokeStyle = '#6cf7b8'
  ctx.lineWidth = 5
  ctx.strokeRect(5, 5, 246, 86)
  ctx.fillStyle = '#b4ffe0'
  ctx.textAlign = 'center'
  ctx.font = '700 32px "PingFang SC", "Microsoft YaHei", sans-serif'
  ctx.fillText('安全出口', 128, 42)
  ctx.font = '700 22px "Segoe UI", sans-serif'
  ctx.fillText('EXIT  ▶', 128, 76)
  return finishTex(c)
}

export function makeGaragePillarSign(levelLabel, bayLabel, accent = '#e0a92b') {
  const { c, ctx } = makeCanvas(256, 256)
  ctx.fillStyle = '#2d3135'
  ctx.fillRect(0, 0, 256, 256)
  ctx.fillStyle = accent
  ctx.fillRect(0, 0, 256, 72)
  ctx.fillStyle = '#14171a'
  ctx.textAlign = 'center'
  ctx.font = '800 48px "Segoe UI", sans-serif'
  ctx.fillText(levelLabel, 128, 54)

  ctx.fillStyle = '#d9dfe4'
  ctx.font = '700 44px "Segoe UI", sans-serif'
  ctx.fillText(bayLabel, 128, 152)

  ctx.fillStyle = '#8b959e'
  ctx.font = '600 20px "PingFang SC", sans-serif'
  ctx.fillText('地下车库 · PARKING', 128, 214)

  for (let x = -32; x < 288; x += 28) {
    ctx.fillStyle = '#d79e22'
    ctx.beginPath()
    ctx.moveTo(x, 232)
    ctx.lineTo(x + 14, 232)
    ctx.lineTo(x + 2, 256)
    ctx.lineTo(x - 12, 256)
    ctx.closePath()
    ctx.fill()
  }
  return finishTex(c)
}

export function makeDirectoryBoard() {
  const { c, ctx } = makeCanvas(384, 512)
  ctx.fillStyle = '#11161c'
  ctx.fillRect(0, 0, 384, 512)
  ctx.strokeStyle = '#d6b06b'
  ctx.lineWidth = 4
  ctx.strokeRect(10, 10, 364, 492)

  ctx.fillStyle = '#e8c47a'
  ctx.font = '700 26px "PingFang SC", sans-serif'
  ctx.textAlign = 'center'
  ctx.fillText('宏图广场 · 楼层导览', 192, 54)
  ctx.fillStyle = '#8fa4b3'
  ctx.font = '600 14px "Segoe UI", sans-serif'
  ctx.fillText('GRAND PLAZA DIRECTORY · EST. 2008', 192, 82)

  const rows = [
    ['5F', '物业控制室 · MANAGEMENT'],
    ['4F', '巨幕影院 · IMAX / 儿童乐园'],
    ['3F', '美食广场 · FOOD COURT'],
    ['2F', '精品服饰 · FASHION DISTRICT'],
    ['1F', '中央中庭 · ATRIUM / 主入口'],
    ['B1', '地下超市 · SUPERMARKET'],
    ['B2', '地下车库 · PARKING GARAGE'],
    ['B?', '员工展陈区 · [RESTRICTED]'],
  ]
  ctx.textAlign = 'left'
  rows.forEach(([fl, desc], i) => {
    const y = 132 + i * 44
    ctx.fillStyle = i === 7 ? '#b84b44' : '#e5b869'
    ctx.font = '700 22px "Segoe UI", sans-serif'
    ctx.fillText(fl, 34, y)
    ctx.fillStyle = i === 7 ? '#d98c86' : '#d8e2e8'
    ctx.font = '500 17px "PingFang SC", "Segoe UI", sans-serif'
    ctx.fillText(desc, 92, y)
    ctx.fillStyle = 'rgba(255,255,255,0.08)'
    ctx.fillRect(30, y + 12, 324, 1)
  })
  return finishTex(c)
}

export function makeMenuBoard(title, items) {
  const { c, ctx } = makeCanvas(512, 160)
  ctx.fillStyle = '#1f1612'
  ctx.fillRect(0, 0, 512, 160)
  ctx.fillStyle = '#c84b31'
  ctx.fillRect(0, 0, 512, 44)
  ctx.fillStyle = '#fff5e4'
  ctx.font = '700 24px "PingFang SC", sans-serif'
  ctx.textAlign = 'left'
  ctx.fillText(title, 20, 30)

  ctx.font = '600 18px "PingFang SC", sans-serif'
  items.forEach((item, idx) => {
    const col = idx % 2
    const row = Math.floor(idx / 2)
    ctx.fillStyle = '#f5dfb8'
    ctx.fillText(item, 24 + col * 246, 82 + row * 34)
  })
  return finishTex(c)
}
