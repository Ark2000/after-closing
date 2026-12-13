import { chromium } from 'playwright-core'
import { pathToFileURL } from 'node:url'
import fs from 'node:fs'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
  headless: true,
  args: ['--mute-audio', '--no-first-run'],
})
const tab = await browser.newPage({ viewport: { width: 1366, height: 768 } })
const dir = 'qa-play'
fs.mkdirSync(dir, { recursive: true })
let errors = []
tab.on('console', (m) => {
  if (m.type() === 'error') errors.push(m.text().slice(0, 300))
})
tab.on('pageerror', (e) => errors.push(e.message))
tab.setDefaultTimeout(23000)
const shot = async (name) => tab.screenshot({ path: dir + '/' + name + '.jpg', quality: 94 })
const press = async (s) => tab.keyboard.press(s)
const click = async (id) => tab.click('#' + id)
const delay = async (ms) => tab.waitForTimeout(ms)
const valid = async (n) => {
  await tab.waitForFunction((n) => window.test?.level.n === n && test.level.age > 0.6 && test.mode === 'play', n)
  console.log('reached', n)
}
// Feed a fixed 60 Hz steering sequence through the same walk/sprint, collision, event and transition code.
// Only the walk is accelerated. Use the DOM for each interaction, real-time cutscenes and overlays.
async function walk(x, z, loops = 0) {
  const out = await tab.evaluate(
    ({ x, z, loops }) => {
      const l = test.level,
        p = l.p
      for (let i = 0; i < 2200; i++) {
        const dx = x - p.x,
          dz = z - p.z
        if ((Math.hypot(dx, dz) < 0.12 && l.loops >= loops) || l.freeze || test.mode !== 'play') break
        l.tick(
          1 / 60,
          {
            lookDx: p.yaw - Math.atan2(-dx, -dz),
            lookDy: p.pitch,
            forward: 1,
            right: 0,
            crouch: false,
            sprint: true,
          },
          false,
        )
      }
      return [p.x, p.z, l.loops, l.freeze, test.mode]
    },
    { x, z, loops },
  )
  if (!out[3] && Math.hypot(out[0] - x, out[1] - z) > 0.75)
    throw Error('Path blocked ' + x + ' ' + z + ' ' + JSON.stringify(out))
}
async function face(id) {
  const result = await tab.evaluate((id) => {
    const l = test.level,
      p = l.p,
      use = l.s.world.useById.get(id)
    p.yaw = Math.atan2(p.x - use.x, p.z - use.z)
    p.pitch = Math.atan2(use.y - p.y - p.eyeHeight, Math.hypot(use.x - p.x, use.z - p.z))
    return use.meta
  }, id)
  await tab.waitForFunction((text) => document.getElementById('act').textContent === text, result, { timeout: 3500 })
}
async function interact(id) {
  await face(id)
  await delay(90)
  await press('e')
  await delay(120)
}
try {
  await tab.goto(pathToFileURL('qa.html').href)
  await click('start')
  await valid(1)
  await delay(800)
  await shot('phone')
  await tab.waitForFunction(() => !test.level.freeze)
  await press('Escape')
  await tab.waitForSelector('#paused:visible')
  await click('resume')
  await tab.keyboard.down('w')
  await delay(410)
  await tab.keyboard.up('w')
  assert.ok(await tab.evaluate(() => test.level.p.z < 16.4))
  await shot('atrium')
  await walk(7.8, 8.7)
  await interact('east')
  await delay(420)
  await shot('passage')
  await walk(0, -13.87, 2)
  await interact('return')
  await tab.waitForFunction(() => test.level.phase === 1)
  await walk(-1.06, 8.98)
  await tab.waitForFunction(() => test.level.freeze)
  await delay(5250)
  await shot('stairs')
  await valid(2)
  await walk(-1.56, 10)
  await interact('dress')
  await walk(0, 4)
  await tab.waitForFunction(() => test.level.phase === 2)
  await delay(2100)
  await tab.evaluate(() => {
    test.level.p.yaw = 2.78
  })
  await delay(200)
  await shot('dress')
  await walk(0, -22, 1)
  await interact('door')
  await valid(3)
  await walk(0, 2.47)
  await face('bill')
  await shot('noodles')
  await press('e')
  await tab.waitForSelector('#paper:visible')
  await press('e')
  await walk(1.88, 2.3)
  await walk(1.88, -2)
  await walk(0, -6.65)
  await face('tv')
  await delay(250)
  await shot('tv')
  await interact('tv')
  await walk(1.75, -6.6)
  await walk(1.75, -11.4)
  await walk(0, -15)
  await interact('door')
  await valid(4)
  await walk(0, 0.1)
  await interact('chair')
  await walk(0, -4.56)
  await delay(280)
  await shot('movie')
  await walk(0, -9)
  await walk(10, -12.37)
  await interact('door')
  await valid(5)
  await walk(0, 4.48)
  await interact('ticket')
  await tab.waitForSelector('#paper:visible')
  await click('closeDoc')
  await walk(3.89, 3.9)
  await walk(3.89, -5.68)
  await walk(0, -7.2)
  await walk(0, -15.8)
  await interact('door')
  await valid(6)
  await walk(0, -22.5, 2)
  await interact('scan')
  await walk(1.08, -22.6)
  await walk(1.08, -26.34)
  await walk(0, -27.86)
  await interact('door')
  await valid(7)
  await walk(0, -27.81, 2)
  await interact('stairs')
  await tab.getByText('B34', { exact: true }).click()
  await delay(400)
  await walk(0, -27.82)
  await interact('stairs')
  await tab.getByText('B3', { exact: true }).click()
  await valid(8)
  await walk(0, -1.43)
  await interact('pc')
  await tab.waitForSelector('#decision:visible')
  await tab.keyboard.type('347')
  await press('Enter')
  await delay(200)
  assert.equal(await tab.evaluate(() => test.level.phase), 1)
  await shot('archive')
  await click('closeDoc')
  await walk(1.98, -1.42)
  await walk(1.98, -4.36)
  await walk(0, -9.16)
  await interact('door')
  await valid(9)
  await delay(680)
  await shot('dawn')
  await walk(0, -4.88)
  await interact('glass')
  await delay(9530)
  await shot('hands')
  await tab.waitForSelector('#roll:visible')
  await click('endHome')
  await tab.waitForSelector('#continue:visible')
  await shot('complete')
  assert.deepEqual(errors, [])
  console.log('Complete. All chapters accessible.')
} catch (e) {
  await shot('failure')
  console.log(
    errors.slice(-3),
    await tab.evaluate(() => [
      window.test?.mode,
      document.getElementById('goal').innerText,
      window.test?.level.p,
      window.test?.level.phase,
      window.test?.level.loops,
      document.getElementById('log').innerText,
    ]),
  )
  throw e
} finally {
  await browser.close()
}
