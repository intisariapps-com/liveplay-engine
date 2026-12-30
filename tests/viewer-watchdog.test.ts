import test from 'node:test'
import assert from 'node:assert/strict'
import {isFypSafeText} from '../packages/game-sdk/anti-static.ts'
import {
  createViewerWatchdog,
  defaultLowViewerPolicy,
  isValidLowViewerPolicy,
  WATCHDOG_TTS_BANKS,
  type LowViewerPolicy
} from '../apps/server/viewer-watchdog.ts'

const MIN = 60_000

test('isValidLowViewerPolicy memvalidasi urutan menit menanjak, ambang penonton, dan opsi aksi', () => {
  assert.equal(isValidLowViewerPolicy(defaultLowViewerPolicy('5-10-15')), true)
  assert.equal(isValidLowViewerPolicy(defaultLowViewerPolicy('10-20-30')), true)
  assert.equal(isValidLowViewerPolicy(defaultLowViewerPolicy('15-30-45')), true)

  const invalidOrder: LowViewerPolicy = {
    ...defaultLowViewerPolicy('10-20-30'),
    stages: [
      {afterMinutes: 20, minViewers: 5, enabled: true},
      {afterMinutes: 10, minViewers: 8, enabled: true},
      {afterMinutes: 30, minViewers: 10, enabled: true}
    ]
  }
  assert.equal(isValidLowViewerPolicy(invalidOrder), false)

  const invalidMinViewers: LowViewerPolicy = {
    ...defaultLowViewerPolicy('5-10-15'),
    stages: [
      {afterMinutes: 5, minViewers: 0, enabled: true},
      {afterMinutes: 10, minViewers: 5, enabled: true},
      {afterMinutes: 15, minViewers: 8, enabled: true}
    ]
  }
  assert.equal(isValidLowViewerPolicy(invalidMinViewers), false)

  const stage3Disabled: LowViewerPolicy = {
    ...defaultLowViewerPolicy('5-10-15'),
    enabled: true,
    stages: [
      {afterMinutes: 5, minViewers: 5, enabled: true},
      {afterMinutes: 10, minViewers: 8, enabled: true},
      {afterMinutes: 15, minViewers: 10, enabled: false}
    ]
  }
  assert.equal(isValidLowViewerPolicy(stage3Disabled), false)
})

test('ViewerWatchdog memicu TTS Cek 1, Cek 2, dan End LIVE Cek 3 pada preset 5/10/15 dan 10/20/30', () => {
  for (const [preset, [m1, m2, m3]] of [
    ['5-10-15', [5, 10, 15]],
    ['10-20-30', [10, 20, 30]]
  ] as const) {
    let now = 1_000_000
    const wd = createViewerWatchdog({now: () => now})
    wd.configure({...defaultLowViewerPolicy(preset), enabled: true})
    wd.startSession('sess-1', now)

    // Sebelum Cek 1: penonton sepi (2), belum boleh memicu
    wd.recordViewerCount(2, now)
    now += (m1 - 1) * MIN
    wd.recordViewerCount(2, now)
    assert.equal(wd.evaluate(now), null)

    // Tepat Cek 1
    now += 1 * MIN
    wd.recordViewerCount(2, now)
    const a1 = wd.evaluate(now)
    assert.equal(a1?.kind, 'tts')
    assert.equal(a1?.stage, 1)
    assert.equal(isFypSafeText(a1!.text), true)
    // Tidak memicu ulang Cek 1
    assert.equal(wd.evaluate(now + 10_000), null)

    // Tepat Cek 2
    now += (m2 - m1) * MIN
    wd.recordViewerCount(3, now)
    const a2 = wd.evaluate(now)
    assert.equal(a2?.kind, 'tts')
    assert.equal(a2?.stage, 2)
    assert.equal(isFypSafeText(a2!.text), true)

    // Tepat Cek 3 → End LIVE
    now += (m3 - m2) * MIN
    wd.recordViewerCount(4, now)
    const a3 = wd.evaluate(now)
    assert.equal(a3?.kind, 'end')
    assert.equal(a3?.stage, 3)
    assert.equal(isFypSafeText(a3!.text), true)
    assert.equal(wd.status(now).state, 'ending')
    // Tidak memicu lagi setelah ending
    assert.equal(wd.evaluate(now + 10_000), null)
  }
})

test('ViewerWatchdog mendukung Cek 1 / Cek 2 dinonaktifkan dan melewati langsung ke Cek 3', () => {
  let now = 500_000
  const wd = createViewerWatchdog({now: () => now})
  wd.configure({
    ...defaultLowViewerPolicy('5-10-15'),
    enabled: true,
    stages: [
      {afterMinutes: 5, minViewers: 5, enabled: false},
      {afterMinutes: 10, minViewers: 8, enabled: false},
      {afterMinutes: 15, minViewers: 10, enabled: true}
    ]
  })
  wd.startSession('sess-skip', now)
  wd.recordViewerCount(1, now)

  now += 5 * MIN
  wd.recordViewerCount(1, now)
  assert.equal(wd.evaluate(now), null)

  now += 5 * MIN
  wd.recordViewerCount(1, now)
  assert.equal(wd.evaluate(now), null)

  now += 5 * MIN
  wd.recordViewerCount(1, now)
  const a3 = wd.evaluate(now)
  assert.equal(a3?.kind, 'end')
  assert.equal(a3?.stage, 3)
})

test('ViewerWatchdog membatalkan penutupan ketika penonton pulih (recovery) sebelum Cek 3', () => {
  let now = 2_000_000
  const wd = createViewerWatchdog({now: () => now})
  wd.configure({...defaultLowViewerPolicy('5-10-15'), enabled: true, recoveryHoldSec: 60})
  wd.startSession('sess-rec', now)

  // Menit 5: sepi -> Cek 1 terpicu
  wd.recordViewerCount(2, now)
  now += 5 * MIN
  wd.recordViewerCount(2, now)
  assert.equal(wd.evaluate(now)?.stage, 1)

  // Menit 10..15: penonton naik jadi 18 -> pulih, Cek 2 dan Cek 3 tidak boleh memicu
  now += 5 * MIN
  wd.recordViewerCount(18, now)
  assert.equal(wd.evaluate(now), null)
  now += 2 * MIN
  wd.recordViewerCount(20, now)
  assert.equal(wd.evaluate(now), null)
  assert.equal(wd.status(now).state, 'recovered')

  now += 3 * MIN
  wd.recordViewerCount(22, now)
  assert.equal(wd.evaluate(now), null)
  assert.equal(wd.status(now).state, 'recovered')
})

test('ViewerWatchdog tidak pernah mematikan LIVE ketika data roomUser kosong atau basi (stale data guard)', () => {
  let now = 3_000_000
  const wd = createViewerWatchdog({now: () => now})
  wd.configure({...defaultLowViewerPolicy('5-10-15'), enabled: true, staleGraceSec: 120})
  wd.startSession('sess-stale', now)

  // Belum pernah ada data roomUser sampai menit 20
  now += 20 * MIN
  assert.equal(wd.evaluate(now), null)
  assert.equal(wd.status(now).state, 'data_stale')

  // Ada data di menit 20, lalu TikFinity putus 3 menit (180 dtk > 120 dtk)
  wd.recordViewerCount(1, now)
  now += 3 * MIN
  assert.equal(wd.evaluate(now), null)
  assert.equal(wd.status(now).state, 'data_stale')
})

test('Seluruh bank kalimat TTS Watchdog lulus FYP-Safe (S28) dan tidak berulang berurutan', () => {
  for (const stage of [1, 2, 3] as const) {
    const bank = WATCHDOG_TTS_BANKS[stage]
    assert.ok(bank.length >= 4, `Bank tahap ${stage} minimal 4 variasi`)
    for (const line of bank) {
      assert.equal(isFypSafeText(line), true, `Kalimat harus FYP-Safe: ${line}`)
    }
  }
  let now = 4_000_000
  const wd = createViewerWatchdog({now: () => now})
  wd.configure({...defaultLowViewerPolicy('5-10-15'), enabled: true})
  const picked: string[] = []
  for (let i = 0; i < 4; i++) {
    wd.startSession(`sess-lru-${i}`, now)
    wd.recordViewerCount(1, now)
    now += 5 * MIN
    wd.recordViewerCount(1, now)
    const act = wd.evaluate(now)
    assert.equal(act?.stage, 1)
    picked.push(act!.text)
    now += MIN
  }
  assert.equal(new Set(picked).size, 4)
})
