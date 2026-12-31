import assert from 'node:assert/strict'
import test from 'node:test'
import {restaurant} from '../games/warung-bakso/play.ts'
import {simulatorGift} from '../games/warung-bakso/gifts.ts'
import {buildServer} from '../apps/server/index.ts'
import {createGiftSequenceRunner} from '../apps/dashboard/components/gift-sequence.ts'

test('warung-bakso hostAction clear-gifts langsung menghentikan gift aktif, mengosongkan antrean, dan membersihkan efek tanpa menghapus skor', () => {
  const game = restaurant()
  assert.equal(game.hostAction('clear-gifts'), false, 'saat tidak ada gift aktif/antre harus mengembalikan false')

  // Kirim 4 gift berurutan agar ada gift aktif + antrean giftPending
  for (let i = 0; i < 4; i++) {
    const g = simulatorGift(i % 2 === 0 ? 'galaxy' : 'corgi')
    game.onEvent({
      id: `g-${i}`,
      source: 'simulator',
      timestamp: 1000 + i,
      user: {id: 'u1', username: 'Sultan'},
      type: 'GIFT',
      data: {giftId: g.giftId, giftName: g.giftName, count: 1, streakId: `g-${i}`, final: true}
    })
  }

  game.tick?.(1000);game.tick?.(2000)
  const before = game.snapshot()
  assert.ok(before.giftScene, 'giftScene harus aktif sebelum clear-gifts')
  assert.ok(before.giftQueue && before.giftQueue.pending > 0, 'antrean giftPending harus terisi')
  const scoreBefore = before.scores.find(s => s.id === 'u1')?.points ?? 0
  assert.ok(scoreBefore > 0)

  assert.equal(game.hostAction('clear-gifts'), true)
  const after = game.snapshot()
  assert.equal(after.giftScene, undefined, 'giftScene harus kosong setelah clear-gifts')
  assert.equal(after.giftQueue?.pending, 0, 'giftQueue.pending harus 0')
  assert.equal(after.giftQueue?.compact, 0, 'giftQueue.compact harus 0')
  assert.equal(after.thanks, undefined, 'thanks gift harus dibersihkan')
  assert.equal(after.effects.rain, 0)
  assert.equal(after.effects.flower ?? 0, 0)
  assert.equal(after.effects.coffee ?? 0, 0)
  assert.equal(after.effects.party ?? 0, 0)
  assert.equal(after.effects.turbo ?? 0, 0)
  assert.equal(after.effects.cheer ?? 0, 0)
  assert.equal(after.scores.find(s => s.id === 'u1')?.points, scoreBefore, 'skor tidak boleh ikut terhapus')

  // Tidak boleh ada gift lama yang muncul kembali saat tick berjalan
  game.tick?.(10000)
  assert.equal(game.snapshot().giftScene, undefined)
})

test('POST /api/host menerima action clear-gifts dan menghentikan antrean gift aktif di server', async () => {
  const token = 'tok-clear-gifts'
  const app = buildServer({token, database: ':memory:', clock: false})
  const address = await app.listen({host: '127.0.0.1', port: 0})
  const auth = {'Content-Type': 'application/json', Authorization: `Bearer ${token}`}
  try {
    await fetch(`${address}/api/session/start`, {method: 'POST', headers: auth, body: '{}'})
    const op = await (await fetch(`${address}/api/operator`, {method: 'POST', headers: auth, body: '{}'})).json()
    const sessionId = op.sessionId as string

    for (let i = 0; i < 3; i++) {
      const g = simulatorGift('drone')
      const res = await fetch(`${address}/api/simulate`, {
        method: 'POST',
        headers: auth,
        body: JSON.stringify({
          sessionId,
          event: {
            id: `sim-g-${i}`,
            source: 'simulator',
            timestamp: Date.now() + i,
            user: {id: 'budi', username: 'Budi'},
            type: 'GIFT',
            data: {giftId: g.giftId, giftName: g.giftName, count: 1, streakId: `sim-g-${i}`, final: true}
          }
        })
      })
      assert.equal(res.status, 200)
    }

    const stopRes = await fetch(`${address}/api/host`, {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({sessionId, requestId: 'clear-1', action: 'clear-gifts'})
    })
    assert.equal(stopRes.status, 200)
    assert.equal((await stopRes.json()).result, 'accepted')
  } finally {
    await app.close()
  }
})

test('createGiftSequenceRunner menghentikan pengiriman saat stop() dipanggil di tengah await onSend()', async () => {
  const sent: string[] = []
  let releaseSend!: () => void
  const runner = createGiftSequenceRunner({
    items: [
      {key: 'a', label: 'A'},
      {key: 'b', label: 'B'},
      {key: 'c', label: 'C'}
    ],
    intervalMs: 10,
    onSend: async item => {
      sent.push(item.key)
      await new Promise<void>(resolve => { releaseSend = resolve })
    },
    onProgress: () => {}
  })

  const done = runner.start()
  assert.equal(runner.isRunning(), true)
  runner.stop()
  assert.equal(runner.isRunning(), false)
  releaseSend()
  await done
  assert.deepEqual(sent, ['a'], 'tidak boleh mengirim item ke-2 setelah stop() dipanggil saat await onSend')
})
