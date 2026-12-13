// Optional silent browser test. Run from the project root after building the engine.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
import { build } from 'esbuild'
const f = await build({
  entryPoints: ['src/sound.ts'], bundle: true, format: 'iife',
  globalName: 'snd', write: false, minify: true
})
const executablePath = process.env.CHROMIUM_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const browser = await chromium.launch({ executablePath, headless: true, args: ['--mute-audio'] })
try {
  const p = await browser.newPage()
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  await p.setContent('<button>Start</button>')
  await p.addScriptTag({ content: f.outputFiles[0].text })
  await p.evaluate(() => {
    document.querySelector('button').onclick = () => {
      window.captions = []
      const s = window.test = new snd.Sound(t => { if (t) window.captions.push(t) })
      s.unlock()
      s.setChapter(1)
      window.opening = s.say('c1')
    }
  })
  await p.click('button')
  await p.waitForFunction(() => window.captions.length > 0)
  const result = await p.evaluate(async () => {
    const s = window.test
    const delay = ms => new Promise(resolve => setTimeout(resolve, ms))
    const db = pcm => Math.round(10 * Math.log10(pcm.reduce((a, x) => a + x*x, 0) / pcm.length))
    const levels = {}
    for (const id of ['c1','c2','c3','c4','c5','c6','c7','c8','one','two','many','thanks','end']) {
      const clip = await s.recording(id)
      levels[id] = db(clip.getChannelData(0))
    }
    const an = s.audio.ctx.createAnalyser()
    an.fftSize = 8192
    s.audio.master.connect(an)
    const pcm = new Float32Array(an.fftSize)
    await delay(550)
    an.getFloatTimeDomainData(pcm)
    s.pause(true)
    await delay(180)
    const paused = s.audio.ctx.state
    s.clear()
    const interrupted = await Promise.race([window.opening.then(() => true), delay(500).then(() => false)])
    s.pause(false)
    for (let c = 1; c < 10; c++) {
      s.setChapter(c)
      s.update(21,c,c*.2,.31)
      for (const id of ['step','distant','shutter','click','chime','door','ride','lock','stamp','ding']) s.effect(id)
      await delay(130)
    }
    s.say('end')
    await delay(1750)
    s.clear()
    const queued = s.queue.pending
    s.audio.dispose()
    let fallback = ''
    const silent = new snd.Sound(txt => { fallback = txt })
    silent.say('one')
    const fallbackShown = fallback.includes('一位顾客')
    silent.clear()
    return { levels, mix: db(pcm), paused, interrupted, captions: window.captions, queued, fallbackShown }
  })
  assert.deepEqual(errors, [])
  assert.ok(Object.values(result.levels).every(db => db > -23 && db < -11))
  assert.ok(result.mix > -70 && result.mix < 0)
  assert.equal(result.paused, 'suspended')
  assert.ok(result.interrupted)
  assert.match(result.captions[0], /金海广场/)
  assert.match(result.captions[1], /陈列位置/)
  assert.equal(result.queued, 0)
  assert.ok(result.fallbackShown)
  console.log('Audio QA passed', result)
} finally {
  await browser.close()
}
