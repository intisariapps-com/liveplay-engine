import assert from 'node:assert/strict'
import test from 'node:test'
import {createSession} from '../packages/core/index.ts'
import {resolvePacingPhase} from '../games/panjat-pinang/pacing.ts'
import {buildSessionConfig, panjatDefaults} from '../games/panjat-pinang/preset.ts'
import {panjatPinang} from '../games/panjat-pinang/play.ts'

test('v0.3.0-beta pacing: 4 Fase Makro pada 60 menit (15% warmup, 35% rivalry, 35% chaos, 15% final_push)', () => {
  const cfg = buildSessionConfig(60)
  const p0 = resolvePacingPhase(cfg, 0)
  assert.equal(p0.spec.id, 'warmup')
  assert.equal(p0.spec.timeOfDay, 'day')
  assert.equal(p0.wave, 1)

  const p1 = resolvePacingPhase(cfg, 10 * 60) // 16.7%
  assert.equal(p1.spec.id, 'rivalry')
  assert.equal(p1.spec.timeOfDay, 'sunset')

  const p2 = resolvePacingPhase(cfg, 35 * 60) // 58.3%
  assert.equal(p2.spec.id, 'chaos')
  assert.equal(p2.spec.timeOfDay, 'night')
  assert.equal(p2.spec.scoreMultiplier, 2)

  const p3 = resolvePacingPhase(cfg, 55 * 60) // 91.7%
  assert.equal(p3.spec.id, 'final_push')
  assert.equal(p3.spec.scoreMultiplier, 2)
})

test('v0.3.0-beta pacing: Wave Loop aktif pada 120 menit (Wave 2 kembali warmup -> rivalry -> chaos sebelum final_push)', () => {
  const cfg = buildSessionConfig(120)
  assert.equal(cfg.waveLoopEnabled, true)

  const w1Chaos = resolvePacingPhase(cfg, 45 * 60)
  assert.equal(w1Chaos.wave, 1)
  assert.equal(w1Chaos.spec.id, 'chaos')

  const w2Warm = resolvePacingPhase(cfg, 61 * 60)
  assert.equal(w2Warm.wave, 2)
  assert.equal(w2Warm.spec.id, 'warmup')

  const finalPush = resolvePacingPhase(cfg, 110 * 60) // >= 85% (102 mnt)
  assert.equal(finalPush.spec.id, 'final_push')
})

test('v0.3.0-beta play.ts mengikuti transisi 4 Fase Makro saat tick berjalan & configure live tanpa reset', () => {
  const s = createSession({gameId: 'panjat-pinang', create: () => panjatPinang({...panjatDefaults, durationMinutes: 4})})
  s.start()
  assert.equal(s.snapshot().state?.phase.id, 'warmup')
  assert.equal(s.snapshot().state?.phase.timeOfDay, 'day')

  // 4 menit = 240 dtk -> setelah 45 dtk (18.75%) masuk Fase 2 Rivalry (sunset)
  for (let i = 0; i < 45; i++) s.tick(1000)
  assert.equal(s.snapshot().state?.phase.id, 'rivalry')
  assert.equal(s.snapshot().state?.phase.timeOfDay, 'sunset')

  // Setelah +90 dtk (135 dtk = 56.25%) masuk Fase 3 Chaos (night, multiplier 2x)
  for (let i = 0; i < 90; i++) s.tick(1000)
  assert.equal(s.snapshot().state?.phase.id, 'chaos')
  assert.equal(s.snapshot().state?.phase.scoreMultiplier, 2)

  // Configure live ke 60 menit tanpa reset sesi -> mempertahankan elapsedSec (135 dtk = 3.75% dari 60m -> warmup)
  assert.equal(s.configure({durationMinutes: 60}), true)
  assert.equal(s.snapshot().state?.phase.totalSec, 3600)
  assert.equal(s.snapshot().state?.phase.id, 'warmup')
})
