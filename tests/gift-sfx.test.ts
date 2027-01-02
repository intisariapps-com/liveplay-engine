import assert from 'node:assert/strict'
import test from 'node:test'
import {V3_GIFTS} from '../games/warung-bakso/gifts.ts'
import {createGiftSfx, giftSfxPattern} from '../apps/renderer-warung-bakso/gift-sfx.ts'

test('Phase A giftSfxPattern menyediakan pola nada aman (gain <= 0.16) untuk semua 13 konsep V3 dan fallback', () => {
  for (const g of V3_GIFTS) {
    const notes = giftSfxPattern(g.key)
    assert.ok(notes.length >= 1, `pola SFX ${g.key} tidak boleh kosong`)
    for (const n of notes) {
      assert.ok(n.freq > 0 && n.dur > 0)
      assert.ok(n.gain > 0 && n.gain <= 0.16, `gain ${g.key} melebihi batas tenang: ${n.gain}`)
    }
  }
  const unknown = giftSfxPattern('unknown')
  assert.ok(unknown.length >= 1)
})

test('Phase A createGiftSfx menghormati deduplikasi eventId, previewMuted, cooldown, dan ducking TTS', () => {
  const played: {freq: number; gain: number}[] = []
  const fakeCtx = {
    currentTime: 0,
    state: 'running',
    destination: {},
    resume() { return Promise.resolve() },
    createOscillator() {
      const osc = {
        type: 'sine',
        frequency: { value: 0, setValueAtTime(v: number) { this.value = v } },
        connect() {},
        start() {},
        stop() {}
      }
      return osc
    },
    createGain() {
      const g = {
        gain: {
          value: 0,
          setValueAtTime(v: number) { this.value = v },
          linearRampToValueAtTime(v: number) { played.push({freq: 1, gain: v}) },
          exponentialRampToValueAtTime() {}
        },
        connect() {}
      }
      return g
    }
  }

  let now = 1000
  const sfx = createGiftSfx({
    preview: false,
    now: () => now,
    createContext: () => fakeCtx as unknown as AudioContext
  })

  // 1. Mainkan event pertama -> berbunyi
  assert.equal(sfx.play('rose', 'ev-1', true), true)
  const firstCount = played.length
  assert.ok(firstCount >= 1)
  const normalPeak = Math.max(...played.map(p => p.gain))

  // 2. eventId sama tidak berbunyi ulang
  assert.equal(sfx.play('rose', 'ev-1', true), false)
  assert.equal(played.length, firstCount)

  // 3. Cooldown < 400ms ditolak
  now += 200
  assert.equal(sfx.play('coffee', 'ev-2', true), false)

  // 4. Setelah cooldown & ducking aktif -> gain lebih rendah
  now += 500
  sfx.setDucking(true)
  played.length = 0
  assert.equal(sfx.play('rose', 'ev-3', true), true)
  const duckedPeak = Math.max(...played.map(p => p.gain))
  assert.ok(duckedPeak < normalPeak, 'ducking harus merendahkan gain SFX')

  // 5. Saat previewMuted atau tidak running -> senyap
  now += 1000
  sfx.setPreviewMuted(true)
  assert.equal(sfx.play('galaxy', 'ev-4', true), false)
  sfx.setPreviewMuted(false)
  assert.equal(sfx.play('galaxy', 'ev-5', false), false)

  sfx.reset()
  sfx.dispose()
})
