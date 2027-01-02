import assert from 'node:assert/strict'
import test from 'node:test'
import {createPanjatSessionControl, isPanjatPresenceConfirmation} from '../games/panjat-pinang/session-control.ts'

test('presence accepts only the called account before deadline and starts a three-second countdown', () => {
  const c = createPanjatSessionControl()
  c.call('u1', 'Sari')
  assert.equal(c.confirm('u2', 'HADIR'), false)
  assert.equal(c.confirm('u1', ' hadir '), true)
  assert.equal(c.confirm('u1', 'HADIR'), false)
  assert.equal(c.tick(2999), null)
  assert.equal(c.tick(1), 'start-turn')
  c.call('u1', 'Sari')
  assert.equal(c.tick(15000), 'call-timeout')
  assert.equal(c.confirm('u1', 'HADIR'), false)
})

test('break counts real completed turns, increases tap target, and uses unique new comments after timeout', () => {
  const c = createPanjatSessionControl({enabled: true, every: 2})
  assert.equal(c.finishTurn(false), false)
  assert.equal(c.finishTurn(true), false)
  assert.equal(c.finishTurn(true), true)
  assert.equal(c.snapshot().target, 1000)
  c.likes(999)
  assert.equal(c.tick(45000), null)
  assert.equal(c.snapshot().phase, 'break-comments')
  assert.equal(c.snapshot().progress, 0)
  assert.equal(c.comment('u1', 'Seru sekali'), true)
  assert.equal(c.comment('u1', 'Lanjut'), false)
  assert.equal(c.comment('u2', 'PINANG'), false)
  for (let i = 2; i <= 5; i++) c.comment(`u${i}`, 'Ayo lanjut')
  assert.equal(c.tick(1), null)
  assert.equal(c.snapshot().outcome, 'target-met')
  assert.equal(c.tick(2000), 'resume-queue')
  c.finishTurn(true)
  c.finishTurn(true)
  assert.equal(c.snapshot().target, 1250)
  c.reset()
  c.finishTurn(true)
  c.finishTurn(true)
  assert.equal(c.snapshot().target, 1000)
})

test('empty chat, stale operator actions, reset and closed sessions cannot block or resume twice', () => {
  const c = createPanjatSessionControl({enabled: true, every: 1})
  c.finishTurn(true)
  const id = c.snapshot().id
  assert.equal(c.resume(id + 1), false)
  c.tick(45000)
  c.tick(30000)
  assert.equal(c.snapshot().phase, 'break-result')
  assert.equal(c.tick(2000), 'resume-queue')
  assert.equal(c.tick(1), null)
  c.finishTurn(true)
  assert.equal(c.resume(id), false)
  c.close()
  assert.equal(c.tick(999999), null)
  assert.equal(c.finishTurn(true), false)
})

test('configuration rejects invalid limits and large ticks do not consume a newly entered phase', () => {
  assert.throws(() => createPanjatSessionControl({every: 11}))
  assert.throws(() => createPanjatSessionControl({baseTarget: 999}))
  assert.throws(() => createPanjatSessionControl({increment: 0}))
  const c = createPanjatSessionControl({enabled: true, every: 1})
  c.finishTurn(true)
  c.tick(999999)
  assert.equal(c.snapshot().remainingMs, 30000)
  assert.equal(c.likes(1000), false)
})

test('reading mode has a finite deadline and supports explicit resume and extension', () => {
  const c = createPanjatSessionControl({enabled: true, every: 1, mode: 'read-comments'})
  c.finishTurn(true)
  const id = c.snapshot().id
  assert.equal(c.snapshot().phase, 'break-reading')
  assert.equal(c.extend(id), true)
  assert.equal(c.snapshot().remainingMs, 75000)
  assert.equal(c.resume(id), true)
  assert.equal(c.resume(id), false)
  c.finishTurn(true)
  assert.equal(c.tick(60000), 'resume-queue')
})

test('updated break settings apply after the active break and keep increasing tap targets', () => {
  const c = createPanjatSessionControl({enabled:true,every:1})
  c.finishTurn(true)
  c.configure({enabled:true,every:1,baseTarget:2000,increment:500,tapSec:2})
  assert.equal(c.snapshot().target,1000)
  assert.equal(c.snapshot().remainingMs,45000)
  c.resume(c.snapshot().id)
  c.finishTurn(true)
  assert.equal(c.snapshot().target,2000)
  assert.equal(c.snapshot().remainingMs,2000)
  c.likes(2000)
  c.tick(1)
  assert.equal(c.snapshot().outcome,'target-met')
  assert.equal(c.tick(2000),'resume-queue')
})

test('presence confirmation accepts natural Indonesian replies for called user and rejects cancel words', () => {
  for (const ok of ['HADIR', 'hadir kak', 'hadirrr!', 'siap', 'gas', 'gaskeun', 'oke', 'ok', '1', 'aku']) {
    assert.equal(isPanjatPresenceConfirmation(ok), true, `seharusnya menerima "${ok}"`)
  }
  for (const bad of ['', 'keluar', 'batal', 'skip', 'halo semua apa kabar hari ini panjang banget']) {
    assert.equal(isPanjatPresenceConfirmation(bad), false, `seharusnya menolak "${bad}"`)
  }
  const c = createPanjatSessionControl()
  c.call('u1', 'Budi')
  assert.equal(c.confirm('u2', 'hadir kak'), false)
  assert.equal(c.confirm('u1', 'batal'), false)
  assert.equal(c.confirm('u1', 'hadir kak!'), true)
  assert.equal(c.snapshot().phase, 'countdown')
})

test('triggerReadyQaBreak opens break-qa when mode is mc-qa and phase is idle', () => {
  const c = createPanjatSessionControl({enabled: true, every: 3, mode: 'mc-qa'})
  assert.equal(c.triggerReadyQaBreak(), true)
  assert.equal(c.snapshot().phase, 'break-qa')
  assert.equal(c.triggerReadyQaBreak(), false)
  const tapCtrl = createPanjatSessionControl({enabled: true, every: 3, mode: 'tap'})
  assert.equal(tapCtrl.triggerReadyQaBreak(), false)
  const offCtrl = createPanjatSessionControl({enabled: false, every: 3, mode: 'mc-qa'})
  assert.equal(offCtrl.triggerReadyQaBreak(), false)
})
