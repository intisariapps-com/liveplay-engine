import assert from 'node:assert/strict'
import test from 'node:test'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'
import {parseEmote, parseVariant, parseWeatherVote} from '../games/warung-bakso/phrases.ts'
import {playerBadge, resolveSpotlight} from '../apps/renderer/hud.ts'

function msg(id: string, userId: string, username: string, message: string, ts = 1) {
  return {id, source: 'simulator' as const, timestamp: ts, user: {id: userId, username}, type: 'COMMENT' as const, data: {message}}
}

test('Gelombang A (Opsi 1, 3, 4, 5): badge gelar, emote, varian gratis, dan sorak gift', () => {
  // Opsi 1: playerBadge
  const scores = [
    {id: 'u1', username: 'Ayu', points: 6},
    {id: 'u2', username: 'Bima', points: 5},
    {id: 'u3', username: 'Caca', points: 3},
    {id: 'u4', username: 'Dodi', points: 1}
  ]
  assert.deepEqual(playerBadge('u1', scores), {icon: '👑', tier: 'vip'})
  assert.deepEqual(playerBadge('u2', scores), {icon: '🔥', tier: 'hot'})
  assert.deepEqual(playerBadge('u3', scores), {icon: '⭐', tier: 'star'})
  assert.equal(playerBadge('u4', scores), null)

  // Opsi 3 & 4: parser emote & varian
  assert.equal(parseEmote('joget'), 'dance')
  assert.equal(parseEmote('LOMPAT'), 'jump')
  assert.equal(parseEmote('mantap'), 'thumb')
  assert.equal(parseEmote('halo'), null)
  assert.equal(parseVariant('mau bakso pedas'), 'spicy')
  assert.equal(parseVariant('bakso jumbo'), 'jumbo')
  assert.equal(parseVariant('bakso'), undefined)

  const session = createSession({gameId: 'warung-bakso', create: () => restaurant({...defaults, maxBowls: 0, autoCleanSec: 0})})
  session.start()
  const sid = session.snapshot().sessionId

  // Pesan bakso jumbo -> variant tersimpan
  assert.equal(session.dispatch(msg('m1', 'u1', 'Ayu', 'mau bakso jumbo', 1), sid), 'accepted')
  assert.equal(session.snapshot().state!.customers[0]?.variant, 'jumbo')

  // Emote saat aktif -> diterima tanpa mengganggu antrean/skor, hilang setelah 3 detik
  assert.equal(session.dispatch(msg('m2', 'u1', 'Ayu', 'joget', 2), sid), 'accepted')
  assert.equal(session.snapshot().state!.customers[0]?.emote, 'dance')
  for (let i = 0; i < 3; i++) session.tick(1000)
  assert.equal(session.snapshot().state!.customers[0]?.emote, undefined)

  // Opsi 5: Gift memicu effects.cheer > 0 dan habis setelah 3 detik
  assert.equal(session.dispatch({
    id: 'g1', source: 'simulator', timestamp: 3, user: {id: 'u2', username: 'Bima'},
    type: 'GIFT', data: {giftId: '5655', giftName: 'Rose', count: 1, streakId: 's1', final: true}
  }, sid), 'accepted')
  assert.ok((session.snapshot().state!.effects.cheer ?? 0) > 0)
  for (let i = 0; i < 3; i++) session.tick(1000)
  assert.equal(session.snapshot().state!.effects.cheer ?? 0, 0)
})

test('Gelombang B (Opsi 2 & 6): target like kolektif memicu pesta dan voting cuaca 3 pemilih + cooldown', () => {
  assert.equal(parseWeatherVote('hujan'), 'hujan')
  assert.equal(parseWeatherVote('MALAM'), 'malam')
  assert.equal(parseWeatherVote('pagi'), 'pagi')
  assert.equal(parseWeatherVote('hujan deras'), null)

  const session = createSession({gameId: 'warung-bakso', create: () => restaurant({...defaults, maxBowls: 0, autoCleanSec: 0})})
  session.start()
  const sid = session.snapshot().sessionId

  // Opsi 2: Like 300 -> progress 300/500, belum pesta
  assert.equal(session.dispatch({
    id: 'l1', source: 'simulator', timestamp: 1, user: {id: 'u1', username: 'Ayu'}, type: 'LIKE', data: {count: 300}
  }, sid), 'accepted')
  assert.deepEqual(session.snapshot().state!.likeGoal, {count: 300, target: 500})
  assert.equal(session.snapshot().state!.effects.party ?? 0, 0)

  // Like +250 -> tembus 500 -> party aktif, cheer aktif, sisa 50, dan Spotlight menampilkan pesta like
  assert.equal(session.dispatch({
    id: 'l2', source: 'simulator', timestamp: 2, user: {id: 'u2', username: 'Bima'}, type: 'LIKE', data: {count: 250}
  }, sid), 'accepted')
  const afterParty = session.snapshot()
  assert.deepEqual(afterParty.state!.likeGoal, {count: 50, target: 500})
  assert.ok((afterParty.state!.effects.party ?? 0) >= 15000)
  assert.ok((afterParty.state!.effects.cheer ?? 0) > 0)
  assert.equal(afterParty.state!.likeParty, true)
  const spot = resolveSpotlight(afterParty, false)
  assert.ok(spot && spot.title.includes('PESTA LIKE'))

  // Opsi 6: Voting cuaca 3 pemilih berbeda -> override ke hujan + cooldown 45 detik
  assert.equal(session.dispatch(msg('v1', 'u1', 'Ayu', 'hujan', 3), sid), 'accepted')
  assert.equal(session.dispatch(msg('v1b', 'u1', 'Ayu', 'hujan', 4), sid), 'accepted') // pemilih sama tidak dihitung ganda
  assert.equal(session.dispatch(msg('v2', 'u2', 'Bima', 'hujan', 5), sid), 'accepted')
  assert.notEqual(session.snapshot().state!.ambience.scene, 'hujan')
  assert.equal(session.dispatch(msg('v3', 'u3', 'Caca', 'hujan', 6), sid), 'accepted')
  assert.equal(session.snapshot().state!.ambience.scene, 'hujan')

  // Selama cooldown 45 detik, voting malam dari 3 pemilih baru tidak langsung menimpa
  for (let i = 4; i <= 6; i++) {
    session.dispatch(msg(`vm${i}`, `u${i}`, `P${i}`, 'malam', 10 + i), sid)
  }
  assert.equal(session.snapshot().state!.ambience.scene, 'hujan')

  // Reset mengosongkan likeGoal dan weather override
  session.reset()
  assert.deepEqual(session.snapshot().state!.likeGoal, {count: 0, target: 500})
})

test('Simulator dashboard mendukung voteBurst 3 pemilih berbeda dan simulateGift 4 kategori', async () => {
  const {voteBurst, simulateGift} = await import('../apps/dashboard/simulator.ts')
  const votes = voteBurst('hujan')
  assert.equal(votes.length, 3)
  assert.equal(new Set(votes.map(v => v.user.id)).size, 3)
  assert.ok(votes.every(v => v.type === 'COMMENT' && v.data.message === 'hujan'))
  const g = simulateGift('Budi', 'galaxy')
  assert.equal(g.type, 'GIFT')
  assert.equal(g.data.giftId, '5269')
  assert.equal(g.data.giftName, 'Galaxy')
})
