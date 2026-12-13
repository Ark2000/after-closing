export class PABroadcast {
  constructor(sfx, i18n, elBox, elHead, elText) {
    this.sfx = sfx
    this.i18n = i18n
    this.elBox = elBox
    this.elHead = elHead
    this.elText = elText
    this.queue = []
    this.active = null
    this.timer = 0
    this.played = new Set()
  }

  say(key, { duration = 5.4, once = true, chime = true } = {}) {
    if (once && this.played.has(key)) return false
    if (once) this.played.add(key)
    this.queue.push({ key, duration, chime })
    return true
  }

  refreshLang() {
    this.elHead.textContent = this.i18n.t('paHead')
    if (this.active) {
      this.elText.textContent = this.i18n.t(this.active.key)
    }
  }

  clear() {
    this.queue.length = 0
    this.active = null
    this.timer = 0
    this.elBox.hidden = true
  }

  update(dt) {
    if (this.active) {
      this.timer -= dt
      if (this.timer <= 0) {
        this.active = null
        this.elBox.hidden = true
      }
    }
    if (!this.active && this.queue.length > 0) {
      const next = this.queue.shift()
      this.active = next
      this.timer = next.duration
      this.elHead.textContent = this.i18n.t('paHead')
      this.elText.textContent = this.i18n.t(next.key)
      this.elBox.hidden = false
      if (next.chime) {
        this.sfx.play('pa_chime', { bus: 'voice', gain: 0.42, wet: 0.55 })
      }
    }
  }
}
