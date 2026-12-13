import { AudioEngine, VoiceQueue, type PlayOptions } from 'web-fps-engine'
import { pa } from './voice-data'

// All cues except the spoken PA are synthesized here. PCM is mono before
// placement, in metres, in the same coordinate system as the walkable space.
const rate = 24000
const sine = Float32Array.from({ length: 8192 }, (_, i) => Math.sin((i * Math.PI) / 4096))
const note = (n: number) => 440 * 2 ** ((n - 69) / 12)
const pos = (x: number, y: number, z: number) => ({ x, y, z })

class Tape {
  samples: Float32Array
  constructor(
    seconds: number,
    private seed: number,
  ) {
    this.samples = new Float32Array(Math.round(seconds * rate))
  }
  random() {
    this.seed = (Math.imul(this.seed, 1664525) + 1013904223) >>> 0
    return this.seed / 4294967296
  }
  // Exponentially decaying struck resonators. The optional semitone glide
  // lets a latch, a loaded motor and a bird call have different attacks.
  ring(at: number, length: number, hz: number, amp: number, attack = 0.002, glide = 0) {
    const start = Math.round(at * rate),
      count = length * rate
    let phase = 0,
      inc = (hz * 8192) / rate
    const da = 1 / (attack * rate),
      v = Math.exp(-6.9 / count)
    const dh = (inc * (2 ** (glide / 12) - 1)) / count
    for (let i = 0; i < count; i++) {
      phase += inc
      inc += dh
      this.samples[(start + i) % this.samples.length] += amp * Math.min(1, i * da) * sine[phase & 8191]
      amp *= v
    }
  }
  // Two moving averages at different time scales isolate a band of friction
  // noise. A negative attack denotes a continuous bed with a short crossfade.
  hiss(at: number, length: number, low: number, high: number, amp: number, attack = 0.002) {
    const a = 1 - Math.exp((-2 * Math.PI * low) / rate),
      b = 1 - Math.exp((-2 * Math.PI * high) / rate)
    const start = Math.round(at * rate),
      count = Math.round(length * rate)
    const loop = attack < 0,
      tail = loop ? 960 : 0,
      decay = loop ? 1 : Math.exp(-5.5 / count)
    let slow = 0,
      fast = 0
    for (let i = 0; i < count + tail; i++) {
      const x = this.random() - 0.5
      slow += a * (x - slow)
      fast += b * (x - fast)
      const env = loop
        ? Math.sqrt(Math.min(1, i / tail, (count + tail - i) / tail))
        : Math.min(1, i / (attack * rate))
      this.samples[(start + i) % this.samples.length] += amp * env * (fast - slow)
      amp *= decay
    }
  }
  motor(hz: number, amp: number, pulses = 1, flutter = 0.1) {
    const data = this.samples,
      scale = 8192 / data.length
    // Integer periods ensure that even the sub-bass wraps without a click.
    const step = Math.round((hz * data.length) / rate) * scale
    for (let i = 0; i < data.length; i++) {
      data[i] += amp * sine[(i * step) & 8191] * (1 + flutter * sine[(i * pulses * scale) & 8191])
    }
  }
}

// Original soft-pop instrumental played over the concourse ceiling speakers.
// The first three notes recur on the carousel, in a different key and metre.
function score(carousel: boolean) {
  const pulse = carousel ? 0.27 : 0.32
  const t = new Tape(pulse * (carousel ? 24 : 64), 2008)
  function key(at: number, midi: number, amp: number, length = 1.35) {
    const f = note(midi) * (carousel ? 1 + 0.011 * (t.random() - 0.5) : 1)
    t.ring(at, length, f, amp, carousel ? 0.002 : 0.016)
    t.ring(at, length * 0.66, f * 2.001, amp * 0.26, 0.003)
    t.ring(at, 0.19, f * (carousel ? 4.39 : 3.52), amp * (carousel ? 0.32 : 0.1))
  }
  if (carousel) {
    const tune = [74, 78, 81, 86, 85, 81, 79, 0, 76, 73, 74, 0, 74, 78, 81, 86, 85, 81, 79, 76, 73, 74, 0, 0]
    tune.forEach((m, i) => {
      if (m) key(i * pulse, m, 0.4, 0.83)
      if (i % 3 === 0) key(i * pulse, [50, 54, 55, 57, 50, 54, 57, 50][i / 3], 0.27, 0.92)
      t.hiss(i * pulse, 0.08, 570, 4500, 0.16)
    })
    return t
  }
  const changes = [
    [37, 53, 56, 60, 65],
    [41, 51, 56, 60, 63],
    [42, 53, 56, 61, 65],
    [44, 51, 58, 61, 63],
    [41, 51, 56, 60, 63],
    [46, 53, 56, 61, 65],
    [39, 54, 58, 61, 65],
    [44, 51, 54, 60, 63],
  ]
  const tune = [
    [73, 77, 80, 0, 82, 0, 80, 77],
    [75, 0, 0, 0, 72, 73, 75, 0],
    [77, 0, 80, 0, 82, 80, 77, 0],
    [75, 0, 0, 73, 72, 0, 0, 0],
    [72, 75, 80, 0, 84, 0, 80, 0],
    [82, 0, 77, 0, 73, 75, 77, 0],
    [78, 0, 0, 75, 73, 0, 70, 0],
    [68, 0, 72, 75, 0, 0, 0, 0],
  ]
  changes.forEach(([bass, ...chord], bar) => {
    const at = bar * 8 * pulse
    for (let k = 0; k < 8; k++) {
      const beat = at + k * pulse + (k % 2) * 0.013
      t.hiss(beat, k % 2 ? 0.24 : 0.1, 3200, 6800, 0.21)
      if (k === 2 || k === 6) {
        t.hiss(beat, 0.46, 280, 2300, 0.32, 0.017)
        t.ring(beat, 0.08, 860, 0.065)
      }
      if (k % 4 === 0) {
        t.ring(beat, 0.21, 120, 0.36, 0.002, -22)
        key(beat, bass + (k === 4 ? 7 : 0), 0.43, 1.6)
      }
      if (tune[bar][k]) key(beat, tune[bar][k], 0.27, 1.75)
      if (k === 0 || k === 3 || k === 6) {
        chord.forEach((m, j) => key(beat + j * 0.011, m, 0.19, k === 0 ? 2.1 : 1.15))
      }
    }
  })
  return t
}

function makeTape(id: string): Tape {
  switch (id) {
    case 'music':
      return score(false)
    case 'ride':
      return score(true)
    case 'air': {
      const t = new Tape(7.75, 7)
      t.hiss(0, 7.75, 35, 197, 1, -1)
      t.hiss(0, 7.75, 300, 1480, 0.125, -1)
      t.motor(49.84, 0.03, 2, 0.4)
      t.motor(66.3, 0.032, 3, 0.24)
      t.motor(99.68, 0.022)
      return t
    }
    case 'belt': {
      const t = new Tape(3.92, 816)
      t.motor(74.2, 0.14, 7)
      t.motor(148.4, 0.065, 3)
      t.motor(392, 0.019, 14)
      t.hiss(0, 3.92, 91, 650, 0.92, -1)
      for (let i = 0; i < 7; i++) {
        const at = i * 0.56
        t.ring(at, 0.176, 201, 0.14)
        t.hiss(at, 0.135, 860, 3110, 0.37)
        t.hiss(at + 0.079, 0.086, 360, 1280, 0.73)
      }
      return t
    }
    case 'lamp': {
      const t = new Tape(4, 69)
      for (let i = 1; i < 11; i++) t.motor(100 * i, 0.18 / i, i + 1, 0.14)
      t.hiss(0, 4, 1170, 5160, 0.075, -1)
      return t
    }
    case 'projector': {
      const t = new Tape(2.5, 16)
      t.hiss(0, 2.5, 87, 1330, 0.57, -1)
      t.motor(96, 0.074)
      for (let i = 0; i < 60; i++) {
        const at = i / 24 + t.random() * 0.0011
        t.hiss(at, 0.021, 700, 3200, 0.41)
        t.ring(at, 0.09, 217, 0.17)
      }
      return t
    }
    case 'foyer': {
      // Diffuse, unintelligible syllables heard from behind the entrance glass.
      const t = new Tape(6, 347)
      for (let j = 0; j < 180; j++) {
        const at = t.random() * 6,
          f = 85 + t.random() * 172
        const dt = 0.42 + t.random() * 0.74,
          sweep = 6 * t.random() - 3
        const resonance = 420 + t.random() * 400
        for (let h = 1; h <= 5; h++) {
          const a = 0.018 / h + 0.021 * Math.exp(-(((f * h - resonance) / 200) ** 2))
          t.ring(at, dt, f * h, a, 0.096, sweep)
        }
        t.hiss(at, 0.54, 940, 3440, 0.071, 0.076)
      }
      return t
    }
    case 'chime':
    case 'ding': {
      const t = new Tape(1.21, 7)
      const keys = id === 'ding' ? [80] : [73, 77, 80]
      keys.forEach((k, i) => {
        const at = i * 0.262,
          f = note(k)
        t.ring(at, 1.11 - i * 0.22, f, 0.38, 0.011)
        t.ring(at, 0.63, f * 2.004, 0.092)
        t.ring(at, 0.27, f * 3.233, 0.066)
      })
      return t
    }
    case 'bird': {
      const t = new Tape(0.98, 2)
      t.ring(0, 0.67, 2170, 0.18, 0.025, 12)
      t.ring(0.19, 0.76, 3100, 0.11, 0.031, -24)
      return t
    }
    case 'shutter': {
      const t = new Tape(1.78, 708)
      for (let i = 0; i < 22; i++) {
        const at = i / 24
        t.hiss(at, 0.16, 500, 2460, 0.64)
        t.ring(at + 0.007, 0.14, 102 + t.random() * 48, 0.19)
        t.ring(at, 0.21, 810 + t.random() * 260, 0.068)
      }
      t.hiss(0.91, 0.46, 35, 3000, 1.29)
      t.ring(0.91, 0.83, 76, 0.57, 0.004, -4)
      t.ring(0.91, 0.84, 319, 0.19)
      t.ring(1.1, 0.24, 620, 0.075)
      return t
    }
    case 'door': {
      const t = new Tape(1.51, 957)
      t.ring(0.01, 0.2, 317, 0.28)
      t.hiss(0.01, 0.16, 70, 3870, 1)
      t.ring(0.09, 0.33, 110, 0.37)
      t.hiss(0.164, 1.25, 200, 5200, 0.37, 0.087)
      for (let i = 0; i < 44; i++) {
        const v = i / 44
        t.ring(0.12 + v * 0.84, 0.32, 317 + 80 * Math.sin(v * 3), 0.075 * Math.sin(v * 3), 0.01)
      }
      t.hiss(0.95, 0.21, 200, 2100, 0.81)
      return t
    }
    case 'step0':
    case 'step1':
    case 'step2':
    case 'step3': {
      const k = Number(id[4])
      const t = new Tape(0.412, 914 * (k + 1))
      t.hiss(0, 0.21, 625, 3670, 0.26, 0.021)
      t.hiss(0.032, 0.127, 230, 1380, 1.21)
      t.ring(0.032, 0.228, 121 + k * 7, 0.38, 0.003, -10)
      t.ring(0.034, 0.13, 329 - k * 15, 0.13)
      t.hiss(0.103 + k * 0.005, 0.24, 62, 1940, 0.78, 0.006)
      t.ring(0.117 + k * 0.005, 0.182, 81 + k * 5, 0.153)
      return t
    }
    case 'tick': {
      const t = new Tape(0.8, 978)
      t.hiss(0.001, 0.055, 1250, 6300, 0.32)
      for (const f of [723, 1305, 2655, 3870]) t.ring(0, 0.55, f, 0.087)
      t.ring(0.13, 0.52, 1204, 0.076)
      return t
    }
    default: {
      const t = new Tape(0.46, 761)
      const stamp = id === 'stamp'
      t.hiss(0, 0.094, 213, 4120, 0.99)
      t.ring(0.001, 0.123, stamp ? 132 : 527, 0.32)
      t.hiss(0.052, 0.136, 210, 2350, 0.78)
      if (stamp) t.ring(0.036, 0.39, 91, 0.54)
      if (id === 'lock') {
        t.hiss(0.15, 0.16, 310, 3110, 0.87)
        t.ring(0.151, 0.24, 673, 0.23)
        t.ring(0.177, 0.24, 181, 0.26)
      }
      return t
    }
  }
}

export class Sound {
  private audio?: AudioEngine
  private queue = new VoiceQueue()
  private clips = new Map<string, AudioBuffer>()
  private recordings = new Map<string, Promise<AudioBuffer>>()
  private beds: string[] = []
  private level = 0.85
  private chapter = 0
  private listener = pos(0, 1.56, 0)
  private forward = pos(0, 0, -1)
  private stepIndex = 0
  private eventTimer = 0
  private eventIndex = 0
  private paused = false
  private disabled = false

  constructor(private caption: (text: string) => void) {
    this.queue.onCaption = (text) => this.caption(text || '')
  }

  unlock() {
    if (this.disabled) return
    if (!this.audio) {
      let a: AudioEngine
      try {
        a = new AudioEngine({
          duck: 0.28,
          panning: 'equalpower',
          reverb: {
            seconds: 3.1,
            seed: 1847,
            decay: 2.38,
            preDelay: 0.027,
            early: { count: 14, time: 0.139, gain: 0.77 },
            damping: 0.9,
          },
          distance: { ref: 2.8, rolloff: 0.58 },
        })
      } catch {
        // Web Audio blocked or unavailable. The caption queue still works.
        this.disabled = true
        return
      }
      this.audio = a
      this.queue.stop()
      this.queue = a.voice
      this.queue.onCaption = (text) => this.caption(text || '')
      this.queue.gap = 0.22
      this.queue.play = (buf, line) => {
        const chime = line.id === 'call'
        const h = a.play(buf, {
          bus: 'voice',
          gain: chime ? 0.49 : 0.84,
          reverb: chime ? 0.47 : 0.28,
          lowpass: chime ? 3820 : 5300,
        })
        // Distant speaker on the opposite branch of the PA. Its propagation
        // delay is separate from the reverberant tail of the room.
        const echo = a.play(buf, {
          bus: 'voice',
          gain: 0.15,
          reverb: 0.31,
          lowpass: 2080,
          when: a.now + 0.083,
          at: pos(this.listener.x - 3, 4.5, this.listener.z + 4),
          refDistance: 5,
        })
        return {
          stop() {
            // A suspended audio clock cannot complete a scheduled fade.
            const running = a.ctx.state === 'running'
            h.stop(running ? 0.035 : 0)
            echo.stop(running ? 0.05 : 0)
          },
          ended: h.ended,
        }
      }
      this.volume(this.level)
      if (this.paused) a.suspend()
      void a.unlock()
      if (this.chapter) this.startBeds()
    } else {
      void this.audio.unlock()
    }
  }

  private clip(id: string): AudioBuffer {
    const old = this.clips.get(id)
    if (old) return old
    const t = makeTape(id)
    const b = this.audio!.ctx.createBuffer(1, t.samples.length, rate)
    b.getChannelData(0).set(t.samples)
    this.clips.set(id, b)
    return b
  }

  private recording(id: string) {
    let decoded = this.recordings.get(id)
    if (!decoded) {
      const data = Uint8Array.from(atob(pa[id].mp3), (x) => x.charCodeAt(0))
      decoded = this.audio!.ctx.decodeAudioData(data.buffer)
      this.recordings.set(id, decoded)
    }
    return decoded
  }

  say(id: string): Promise<void> {
    if (!Object.hasOwn(pa, id)) return Promise.resolve()
    const a = this.audio
    // Caption-only fallback also covers file viewers with blocked autoplay.
    const available = a && (a.ctx.state === 'running' || this.paused)
    if (available && !['two', 'many', 'thanks'].includes(id)) {
      const intro = this.clip('chime')
      // The short audio cue shares the same queue as the announcement.
      // Pausing therefore freezes both cue and line at their sample offsets.
      void this.queue.say({ id: 'call', buffer: intro, gap: 0, noHistory: true })
    }
    return this.queue.say({
      id,
      caption: pa[id].text,
      buffer: available ? () => this.recording(id) : undefined,
    })
  }

  clear() {
    this.queue.stop()
    this.caption('')
  }

  volume(v: number) {
    this.level = Math.max(0, Math.min(1, v))
    this.audio?.setVolume('master', this.level)
  }

  pause(yes: boolean) {
    this.paused = yes
    if (yes) this.audio?.suspend()
    else this.audio?.resume()
  }

  setChapter(n: number) {
    this.chapter = n
    this.eventTimer = n === 1 ? 10.4 : 7 + Math.random() * 4
    this.eventIndex = 0
    this.startBeds()
  }

  private startBeds() {
    const a = this.audio,
      n = this.chapter
    if (!a) return
    for (const id of this.beds) a.stopLoop(id, 0.54)
    this.beds = []
    if (n < 1 || n > 9) return
    const bed = (id: string, options: PlayOptions) => {
      const key = 'mall-' + this.beds.length
      this.beds.push(key)
      a.loop(key, this.clip(id), { bus: 'ambience', fadeIn: 0.77, reverb: 0.16, ...options })
    }
    a.setReverbLevel([0, 0.96, 0.75, 0.68, 0.34, 0.76, 0.55, 1.08, 0.35, 0.94][n])
    bed('air', { gain: n === 9 ? 0.17 : 0.37, rate: n === 7 ? 0.75 : 1, reverb: 0.07 })
    bed('air', { gain: 0.47, at: pos(4, 3.4, 5), offset: 2.3, rate: 0.94 })
    bed('lamp', { gain: n === 6 ? 0.18 : 0.066, at: pos(-3, 3.4, -5) })
    if (n <= 3 || n === 6 || n === 9) {
      const slow = [0, 1, 0.947, 0.899, 0, 0, 0.67, 0, 0, 1][n]
      const gain = n === 6 ? 0.067 : n === 9 ? 0.22 : 0.137
      const opts = { bus: 'music' as const, rate: slow, lowpass: n === 6 ? 780 : 2450, refDistance: 5, reverb: 0.27 }
      bed('music', { ...opts, gain, at: pos(-5.5, 4.3, 7) })
      bed('music', { ...opts, gain: gain * 0.73, at: pos(3, 4.3, -8), offset: 0.047 })
    }
    if (n === 1 || n === 5) {
      bed('belt', { gain: 0.258, at: pos(0, 1, n === 1 ? 1 : -2), rate: n === 1 ? 1 : 0.68 })
    }
    if (n === 4) bed('projector', { gain: 0.28, at: pos(0, 4, 9), refDistance: 4.1 })
    if (n === 6 || n === 8) bed('belt', { gain: 0.115, at: pos(-4, 1, 5), rate: 0.43 })
    if (n === 7) bed('air', { gain: 0.58, at: pos(-5, 3, -5), rate: 0.55 })
    if (n === 9) bed('foyer', { gain: 0.84, at: pos(0, 1.5, -8), lowpass: 1520, refDistance: 7 })
  }

  effect(id: string) {
    const a = this.audio
    if (!a || this.paused) return
    const n = this.chapter,
      r = Math.random()
    const play = (name: string, o: PlayOptions) => a.play(this.clip(name), o)
    if (id === 'step') {
      const soft = n === 4 || n === 5
      play('step' + (this.stepIndex++ % 4), {
        gain: soft ? 0.306 : 0.48,
        reverb: soft ? 0.14 : 0.32,
        rate: (n === 7 ? 0.84 : 0.934) + 0.12 * r,
        lowpass: soft ? 890 : n === 7 ? 2380 : 5260,
      })
    } else if (id === 'distant') {
      const side = r < 0.5 ? 1 : -1
      for (let i = 0; i < 4; i++) {
        play('step' + i, {
          gain: 0.55,
          reverb: 0.49,
          when: a.now + i * 0.532,
          lowpass: 1780,
          rate: 0.824 + i * 0.02,
          at: pos(this.listener.x + side * (8 - i * 0.82), 0.17, this.listener.z + 5 - i),
        })
      }
    } else if (id === 'ride') {
      play('ride', { gain: 0.32, reverb: 0.26, at: pos(0, 1.1, -2), refDistance: 5 })
    } else if (id === 'shutter' || id === 'door') {
      play(id, { gain: id === 'shutter' ? 0.42 : 0.72, reverb: 0.46, rate: 0.95 + 0.085 * r })
    } else if (['chime', 'ding', 'stamp', 'lock', 'click'].includes(id)) {
      play(id, { gain: 0.57, reverb: id === 'click' ? 0.12 : 0.33 })
    }
  }

  update(dt: number, x: number, z: number, yaw: number) {
    const a = this.audio
    if (!a || this.paused) return
    this.listener.x = x
    this.listener.z = z
    this.forward.x = -Math.sin(yaw)
    this.forward.z = -Math.cos(yaw)
    a.setListener(this.listener, this.forward)
    this.eventTimer -= dt
    if (!this.chapter || this.eventTimer > 0 || this.queue.speaking) return
    const i = this.eventIndex++,
      n = this.chapter,
      r = Math.random()
    this.eventTimer = (n === 9 ? 3.5 : 12) + r * 7
    if ([1, 2, 7].includes(n) && i % 2 === 0) {
      this.effect('distant')
    } else {
      const side = i % 2 ? 1 : -1
      const clip = ['', 'door', 'tick', 'tick', 'click', 'ding', 'lock', 'tick', 'stamp', 'bird'][n]
      if (!clip) return
      a.play(this.clip(clip), {
        gain: n === 3 || n === 9 ? 0.7 : 0.36,
        reverb: 0.54,
        bus: 'ambience',
        rate: (n === 5 ? 0.5 : 0.87) + r * 0.16,
        lowpass: n === 9 ? 4500 : 2890,
        at: pos(x + side * 6, 2, z + (r - 0.42) * 14),
      })
    }
  }
}
