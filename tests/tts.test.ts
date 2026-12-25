import assert from 'node:assert/strict'
import test from 'node:test'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults, isLiveRules, isPreset} from '../games/warung-bakso/preset.ts'
import {createTts, type SpeechSynthLike} from '../apps/renderer/tts.ts'

test('S06 TTS preset dan live configure mempertahankan sesi', () => {
  assert.equal(defaults.tts, false)
  assert.equal(isPreset({...defaults, tts: true}), true)
  assert.equal(isPreset({...defaults, tts: 'yes'}), false)
  assert.equal(isLiveRules({cooldown: 0, tts: true}), true)
  assert.equal(isLiveRules({cooldown: 0, tts: 1}), false)

  const session = createSession({gameId: 'warung-bakso', create: () => restaurant(defaults)})
  session.start()
  const sid = session.snapshot().sessionId
  assert.equal(session.snapshot().state!.tts, false)

  assert.equal(session.configure({cooldown: 0, tts: true}), true)
  assert.equal(session.snapshot().sessionId, sid)
  assert.equal(session.snapshot().state!.tts, true)
})

test('S06 createTts menghormati pratinjau, toggle, jeda, deduplikasi, dan dispose', () => {
  const spoken: {text: string; lang: string; volume: number}[] = []
  let cancelled = 0
  const synth: SpeechSynthLike = {
    speaking: false,
    getVoices: () => [{lang: 'id-ID', name: 'ID Voice'}],
    speak(u) {
      spoken.push({text: u.text, lang: u.lang, volume: u.volume})
    },
    cancel() {
      cancelled++
    }
  }

  // Iframe pratinjau tidak pernah bersuara
  const previewTts = createTts(true, synth)
  previewTts.update(true, true, {kind: 'FOLLOW', username: 'Ayu'})
  assert.equal(spoken.length, 0)

  // Layar game aktif
  const gameTts = createTts(false, synth)
  // Saat tts=false -> tidak bersuara
  gameTts.update(true, false, {kind: 'FOLLOW', username: 'Ayu'})
  assert.equal(spoken.length, 0)

  // Saat tts=true & active=true -> bersuara 1x
  gameTts.update(true, true, {kind: 'FOLLOW', username: 'Ayu'})
  assert.equal(spoken.length, 1)
  assert.match(spoken[0].text, /Ayu/)
  assert.equal(spoken[0].lang, 'id-ID')

  // Snapshot berulang dengan thanks sama -> tidak mengulang ucapan
  gameTts.update(true, true, {kind: 'FOLLOW', username: 'Ayu'})
  assert.equal(spoken.length, 1)

  // Ucapan baru -> cancel ucapan lama lalu speak baru
  gameTts.update(true, true, {kind: 'GIFT', username: 'Budi', giftName: 'Rose', count: 2})
  assert.equal(spoken.length, 2)
  assert.match(spoken[1].text, /Budi.*Rose/)
  assert.ok(cancelled >= 1)

  // Jeda (active=false) membatalkan suara
  const beforePauseCancel = cancelled
  gameTts.update(false, true, {kind: 'GIFT', username: 'Budi', giftName: 'Rose', count: 2})
  assert.ok(cancelled > beforePauseCancel)

  // Dispose membatalkan suara
  const beforeDisposeCancel = cancelled
  gameTts.dispose()
  assert.ok(cancelled > beforeDisposeCancel)
})

test('S06 phrases menyediakan 10 variasi unik per kategori dan TTS membacakan reminder serta spilled', async () => {
  const phrases = await import('../games/warung-bakso/phrases.ts')
  for (const list of [
    phrases.followPhrases,
    phrases.giftPhrases,
    phrases.likePhrases,
    phrases.sharePhrases,
    phrases.reminderPhrases,
    phrases.spilledPhrases
  ]) {
    assert.equal(list.length, 10)
    assert.equal(new Set(list).size, 10)
  }

  const spoken: string[] = []
  const synth: SpeechSynthLike = {
    getVoices: () => [{lang: 'id-ID'}],
    speak: u => spoken.push(u.text),
    cancel() {}
  }
  const tts = createTts(false, synth)
  tts.update(true, true, undefined, {id: 'u1', username: 'Budi', text: 'Budi, yuk selesaikan'}, false)
  assert.equal(spoken.length, 1)
  assert.match(spoken[0], /Budi/)

  // Snapshot sama tidak mengulang teguran
  tts.update(true, true, undefined, {id: 'u1', username: 'Budi', text: 'Budi, yuk selesaikan'}, false)
  assert.equal(spoken.length, 1)

  // Meja penuh (transisi false -> true) dibacakan sekali
  tts.update(true, true, undefined, undefined, true)
  assert.equal(spoken.length, 2)
  tts.update(true, true, undefined, undefined, true)
  assert.equal(spoken.length, 2)
})
