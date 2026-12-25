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

test('S06 createTts menghormati pratinjau, toggle, jeda, deduplikasi, antrean non-potong, dan dispose', () => {
  const utterances: {text: string; lang: string; volume: number; onend?: (() => void) | null}[] = []
  let cancelled = 0
  const synth: SpeechSynthLike = {
    speaking: false,
    getVoices: () => [{lang: 'id-ID', name: 'ID Voice'}],
    speak(u) {
      utterances.push(u)
    },
    cancel() {
      cancelled++
    }
  }

  // Iframe pratinjau tidak pernah bersuara
  const previewTts = createTts(true, synth)
  previewTts.update(true, true, {kind: 'FOLLOW', username: 'Ayu'})
  assert.equal(utterances.length, 0)

  // Layar game aktif
  const gameTts = createTts(false, synth)
  // Saat tts=false -> tidak bersuara
  gameTts.update(true, false, {kind: 'FOLLOW', username: 'Ayu'})
  assert.equal(utterances.length, 0)

  // Saat tts=true & active=true -> bersuara 1x
  gameTts.update(true, true, {kind: 'FOLLOW', username: 'Ayu'})
  assert.equal(utterances.length, 1)
  assert.match(utterances[0].text, /Ayu/)
  assert.equal(utterances[0].lang, 'id-ID')

  // Snapshot berulang dengan thanks sama -> tidak mengulang ucapan
  gameTts.update(true, true, {kind: 'FOLLOW', username: 'Ayu'})
  assert.equal(utterances.length, 1)

  // Ucapan baru saat ucapan pertama belum selesai (onend belum dipanggil) -> TIDAK memotong/cancel
  const cancelBeforeSecond = cancelled
  gameTts.update(true, true, {kind: 'GIFT', username: 'Budi', giftName: 'Rose', count: 2})
  assert.equal(cancelled, cancelBeforeSecond)
  assert.equal(utterances.length, 1)

  // Setelah ucapan pertama selesai (onend) -> ucapan kedua otomatis dibacakan
  utterances[0].onend?.()
  assert.equal(utterances.length, 2)
  assert.match(utterances[1].text, /Budi.*Rose/)

  // Jeda (active=false) membatalkan suara & antrean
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

  const utterances: {text: string; onend?: (() => void) | null}[] = []
  const synth: SpeechSynthLike = {
    getVoices: () => [{lang: 'id-ID'}],
    speak: u => utterances.push(u),
    cancel() {}
  }
  const tts = createTts(false, synth)
  tts.update(true, true, undefined, {id: 'u1', username: 'Budi', text: 'Budi, yuk selesaikan'}, false)
  assert.equal(utterances.length, 1)
  assert.match(utterances[0].text, /Budi/)

  // Snapshot sama tidak mengulang teguran
  tts.update(true, true, undefined, {id: 'u1', username: 'Budi', text: 'Budi, yuk selesaikan'}, false)
  assert.equal(utterances.length, 1)

  // Meja penuh (transisi false -> true) masuk antrean lalu dibacakan setelah teguran selesai
  tts.update(true, true, undefined, undefined, true)
  assert.equal(utterances.length, 1)
  utterances[0].onend?.()
  assert.equal(utterances.length, 2)
  tts.update(true, true, undefined, undefined, true)
  assert.equal(utterances.length, 2)
  tts.dispose()
})
