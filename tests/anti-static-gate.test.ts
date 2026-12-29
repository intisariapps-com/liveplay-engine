import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import {
  ANTI_STATIC_CONTRACT,
  computeFrameByteDiffRatio,
  evaluateTtsVariety,
  isFypSafeText,
  pickAutoCamAngle
} from '../packages/game-sdk/anti-static.ts'
import {createPanjatDialogueStore} from '../games/panjat-pinang/dialogue-store.ts'
import {createDialogueStore} from '../games/warung-bakso/dialogue-store.ts'

test('S28-AUTOCAM: pickAutoCamAngle merotasi sudut kamera secara berkala <= 15 detik', () => {
  const modes = ['follow', 'wide', 'orbit'] as const
  assert.equal(pickAutoCamAngle(0, modes, 14), 'follow')
  assert.equal(pickAutoCamAngle(14.5, modes, 14), 'wide')
  assert.equal(pickAutoCamAngle(28.5, modes, 14), 'orbit')
  assert.equal(pickAutoCamAngle(42.5, modes, 14), 'follow')
})

test('S28-FYP-SAFE: isFypSafeText menolak hard-sell/engagement-bait dan meloloskan narasi natural', () => {
  assert.equal(isFypSafeText('Ayo ketik NAIK bareng-bareng biar pemanjat sampai puncak!'), true)
  assert.equal(isFypSafeText('Yuk ketik BAYAR biar sopan atau KELUAR kalau berani kabur!'), true)
  assert.equal(isFypSafeText('Wajib gift sekarang biar cepat naik!'), false)
  assert.equal(isFypSafeText('Follow untuk Fast-Track langsung!'), false)
  assert.equal(isFypSafeText('Harus koin minimal 100!'), false)
})

test('S28-FRAME-DIFF: computeFrameByteDiffRatio mendeteksi frame statis (0) vs frame dinamis (>0)', () => {
  const f1 = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8])
  const f2Same = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8])
  const f3Moved = new Uint8Array([1, 2, 9, 4, 5, 8, 7, 8])
  assert.equal(computeFrameByteDiffRatio(f1, f2Same), 0)
  assert.ok(computeFrameByteDiffRatio(f1, f3Moved) > 0)
})

test('S28-TTS-VARIETY: kedua game aktif memenuhi bank kalimat SQLite >= 40 & variasi TTS lulus >= 65%', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const pp = createPanjatDialogueStore(db)
    assert.ok(pp.count() >= ANTI_STATIC_CONTRACT.minTtsBankSize, `Panjat Pinang bank TTS wajib >= 40, aktual: ${pp.count()}`)
    const ppIds: string[] = []
    for (let i = 0; i < 8; i++) ppIds.push(pp.pick('MC_FAIL', {climber: 'Raka', by: 'Oli'}, 'heboh')!.id)
    const variety = evaluateTtsVariety(ppIds)
    assert.equal(variety.ok, true, `Variasi TTS Panjat wajib >= 65%, aktual: ${(variety.ratio * 100).toFixed(1)}%`)

    const wb = createDialogueStore(db)
    const wbTotal = wb.list('IDLE_FUN').length + wb.list('SERVE').length + wb.list('SOFT_CTA').length
    assert.ok(wbTotal >= ANTI_STATIC_CONTRACT.minTtsBankSize, `Warung Bakso bank TTS wajib >= 40, aktual: ${wbTotal}`)
  } finally {
    db.close()
  }
})
