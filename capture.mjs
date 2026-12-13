import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import { writeFileSync, mkdirSync } from 'node:fs'
const b = await chromium.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--mute-audio', '--no-first-run'],
})
const p = await b.newPage({ viewport: { width: 1440, height: 810 } })
p.on('pageerror', (e) => console.log('err', e.message.slice(0, 100)))
mkdirSync('reel', { recursive: true })
try {
  await p.goto(pathToFileURL('qa.html').href)
  await p.click('#start')
  await p.waitForFunction(() => window.test?.level.n === 1)
  for (const [n, duration] of [
    [1, 8100],
    [2, 3800],
    [3, 3450],
    [4, 3300],
    [5, 4300],
    [6, 3500],
    [7, 4100],
    [8, 4200],
  ]) {
    await p.evaluate((n) => test.load(n), n)
    const data = await p.evaluate(
      async ([n, duration]) => {
        const l = test.level,
          sound = l.ui.sound,
          ac = sound.audio
        const sink = ac.ctx.createMediaStreamDestination()
        ac.master.connect(sink)
        const stream = document.querySelector('canvas').captureStream(30)
        stream.addTrack(sink.stream.getAudioTracks()[0])
        const rec = new MediaRecorder(stream, { mimeType: 'video/webm;codecs=vp9,opus', videoBitsPerSecond: 7600000 })
        const chunks = []
        rec.ondataavailable = (e) => chunks.push(e.data)
        const result = new Promise(
          (resolve) =>
            (rec.onstop = async () => {
              const reader = new FileReader()
              reader.onload = () => resolve(reader.result.split(',')[1])
              reader.readAsDataURL(new Blob(chunks, { type: 'video/webm' }))
            }),
        )
        l.testing = true
        l.sayClock = 1000
        if (n === 2) l.phase = 2
        const state = l.p
        let then = performance.now()
        const update = l.tick.bind(l)
        l.tick = (dt, input) => {
          const r = Math.max(0, Math.min(1, (performance.now() - then) / duration)),
            a = Math.sin(r * Math.PI)
          let x = 0,
            y = 1.53,
            z = 0,
            yaw = 0,
            pitch = 0
          if (n === 1) {
            x = -4.67 + 4 * r
            z = 18.6 - r * 7.4
            y = 1.44 + 0.32 * a
            yaw = -0.45 + 0.45 * r
            pitch = 0.073 + 0.132 * a
          }
          if (n === 2) {
            x = -0.67
            z = 13 - r * 6.2
            yaw = 0.47 + 1.41 * r
            pitch = -0.076
          }
          if (n === 3) {
            x = 0.48 - r * 0.44
            z = 4.81 - r * 3.07
            pitch = -0.164 - 0.507 * r
          }
          if (n === 4) {
            x = 0.94 * Math.sin(5 * r)
            z = 3 - r * 5.1
            yaw = 0.152 * Math.sin(5 * r)
            pitch = 0.199
          }
          if (n === 5) {
            x = 4.24 - r * 7.55
            z = 7.16 - r * 3.29
            yaw = 0.47 - 0.94 * r
            pitch = 0.09
          }
          if (n === 6) {
            z = 20 - r * 10.61
            yaw = 0.41 - 0.59 * r
          }
          if (n === 7) {
            x = -1.19
            z = 7.49 - r * 9
            yaw = -0.59 + 0.61 * r
          }
          if (n === 8) {
            z = 6.68 - r * 7.58
            pitch = -0.025 - 0.19 * r
          }
          Object.assign(state, { x, z, yaw, pitch, eyeHeight: y, moving: true, pace: r * 18, bob: 0.88 })
          l.age = (r * duration) / 1000
          for (const fn of l.events) fn(dt, l.age)
          l.fps.applyCamera(l.cam, 0.32)
          sound.update(dt, x, z, yaw)
        }
        await new Promise((res) => setTimeout(res, 560))
        then = performance.now()
        rec.start()
        if (n === 1) void sound.say('c1')
        if (n === 2) sound.effect('shutter')
        if (n === 5) sound.effect('ride')
        if (n === 7) sound.effect('distant')
        if (n === 8) void sound.say('thanks')
        await new Promise((res) => setTimeout(res, duration))
        rec.stop()
        const out = await result
        ac.master.disconnect(sink)
        for (const t of stream.getTracks()) t.stop()
        return out
      },
      [n, duration],
    )
    writeFileSync('reel/' + n + '.webm', Buffer.from(data, 'base64'))
    console.log(n, data.length)
  }
} finally {
  await b.close()
}
