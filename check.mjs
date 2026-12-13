import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--mute-audio', '--no-first-run'],
})
const tab = await browser.newPage({ viewport: { width: 1366, height: 768 } })
const mode = process.argv[2] || 'story',
  gl = mode.endsWith('gl'),
  report = mode.startsWith('bench')
const dir = 'qa-' + mode
fs.mkdirSync(dir, { recursive: true })
let errors = 0
tab.on('console', (m) => {
  if (m.type() === 'error') errors++
  if (errors < 6) console.log(m.type(), m.text().slice(0, 490))
})
tab.on('pageerror', (e) => {
  if (errors++ < 5) console.log(e.stack?.slice(0, 500))
})
tab.setDefaultTimeout(24000)
const shot = async (name) => tab.screenshot({ path: dir + '/' + name + '.jpg', quality: 91 })
const click = async (id) => tab.click('#' + id)
const delay = async (ms) => tab.waitForTimeout(ms)
const valid = async (n) =>
  tab.waitForFunction((n) => window.test?.level.n === n && test.level.age > 0.6 && test.mode === 'play', n)
try {
  await tab.goto(pathToFileURL(report ? 'dist/After Closing.html' : 'qa.html').href)
  if (gl) {
    await click('settings')
    await tab.selectOption('#backend', 'gl')
    await click('apply')
  }
  await shot('menu')
  if (report) {
    await click('bench')
    await tab.selectOption('#frames', process.argv[3] || '90')
    if (process.argv[4]) await tab.selectOption('#batch', process.argv[4])
    if (process.argv[5]) await tab.selectOption('#site', process.argv[5])
    if (process.argv[6]) await tab.selectOption('#detail', process.argv[6])
    await click('run')
    await tab.waitForSelector('#results:visible', { timeout: 160000 })
    await shot('results')
    console.log(await tab.locator('#results').innerText())
    const [download] = await Promise.all([tab.waitForEvent('download'), click('download')])
    await download.saveAs(dir + '/samples.json')
  } else {
    await click('start')
    await valid(1)
    console.log('engine', await tab.evaluate(() => test.engine.backend))
    for (let n = 1; n <= 9; n++) {
      if (n > 1) {
        await tab.evaluate((n) => void test.load(n), n)
        await valid(n)
      }
      await delay(580)
      await shot(n)
      console.log(
        'shot',
        n,
        await tab.evaluate(() => [
          test.level.s.stats.instances,
          test.engine.stats.snapshot().fps,
          test.engine.stats.current.tris,
          test.mode,
        ]),
      )
      if (n === 3) {
        await tab.evaluate(() => test.level.fps.restore([0, 0, -6.53, 0, -0.09]))
        await delay(200)
        await shot('tv')
      }
      if (n === 4) {
        await tab.evaluate(() => test.level.fps.restore([0, 0, -0.2, 0, 0.2]))
        await delay(300)
        await shot('movie')
      }
      if (n === 9) {
        await tab.evaluate(() => test.level.fps.restore([0, 0, -5.3, 0, 0]))
        await delay(300)
        await tab.keyboard.press('e')
        await delay(9140)
        await shot('hands')
      }
    }
  }
  console.log('errors', errors)
} finally {
  await shot('last').catch(() => {})
  await browser.close()
}
