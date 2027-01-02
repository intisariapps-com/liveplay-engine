import assert from 'node:assert/strict'
import test from 'node:test'
import {DatabaseSync} from 'node:sqlite'
import {createSession} from '../packages/core/index.ts'
import {panjatPinang} from '../games/panjat-pinang/play.ts'
import {panjatDefaults} from '../games/panjat-pinang/preset.ts'
import {createPanjatDialogueStore} from '../games/panjat-pinang/dialogue-store.ts'

test('Panjat Pinang default joinEnabled ON dan bank SQLite memiliki >= 12 kalimat JOIN_NEW serta >= 12 JOIN_RETURNING', () => {
  assert.equal(panjatDefaults.interaction?.joinEnabled, true)
  assert.equal(panjatDefaults.interaction?.joinCooldownSec, 10)

  const db = new DatabaseSync(':memory:')
  const store = createPanjatDialogueStore(db)
  const joinNew = store.list('JOIN_NEW')
  const joinRet = store.list('JOIN_RETURNING')
  assert.ok(joinNew.length >= 12, `JOIN_NEW minimal 12 kalimat, aktual ${joinNew.length}`)
  assert.ok(joinRet.length >= 12, `JOIN_RETURNING minimal 12 kalimat, aktual ${joinRet.length}`)
  assert.ok(joinNew.every(r => r.template.includes('{username}')), 'JOIN_NEW wajib pakai placeholder {username}')
  assert.ok(joinRet.every(r => r.template.includes('{username}')), 'JOIN_RETURNING wajib pakai placeholder {username}')
  db.close()
})

test('event JOIN memicu sapaan baru vs returning, patuh cooldown, dan bisa dimatikan via joinEnabled=false', () => {
  const visits = new Map<string, number>([['u_lama', 3]])
  const s = createSession({
    gameId: 'panjat-pinang',
    create: () => panjatPinang(
      {...panjatDefaults, interaction: {...panjatDefaults.interaction, joinEnabled: true, joinCooldownSec: 20}},
      undefined,
      'simulator',
      {find: (_g, _src, uid) => visits.has(uid) ? {orders: 0, visits: visits.get(uid)!, gifts: 0, totalCoins: 0} : null}
    )
  })
  s.start()
  const sid = s.snapshot().sessionId

  // Penonton baru masuk -> diterima & emit lastJoinCue kind='new'
  const r1 = s.dispatch({id: 'j1', source: 'simulator', timestamp: 1, user: {id: 'u_baru', username: 'Rina'}, type: 'JOIN', data: {}}, sid)
  assert.equal(r1, 'accepted')
  const cue1 = s.snapshot().state?.lastJoinCue
  assert.equal(cue1?.kind, 'new')
  assert.equal(cue1?.username, 'Rina')

  // Dalam masa cooldown 20 detik -> diabaikan
  const r2 = s.dispatch({id: 'j2', source: 'simulator', timestamp: 2, user: {id: 'u_lama', username: 'Budi'}, type: 'JOIN', data: {}}, sid)
  assert.equal(r2, 'ignored')

  // Setelah 21 detik -> penonton lama disapa kind='returning'
  for (let i = 0; i < 21; i++) s.tick(1000)
  const r3 = s.dispatch({id: 'j3', source: 'simulator', timestamp: 23, user: {id: 'u_lama', username: 'Budi'}, type: 'JOIN', data: {}}, sid)
  assert.equal(r3, 'accepted')
  const cue2 = s.snapshot().state?.lastJoinCue
  assert.equal(cue2?.kind, 'returning')
  assert.equal(cue2?.username, 'Budi')
  assert.ok((cue2?.seq ?? 0) > (cue1?.seq ?? 0))

  // Jika joinEnabled = false -> JOIN diabaikan
  const sOff = createSession({
    gameId: 'panjat-pinang',
    create: () => panjatPinang({...panjatDefaults, interaction: {...panjatDefaults.interaction, joinEnabled: false}})
  })
  sOff.start()
  const rOff = sOff.dispatch({id: 'j4', source: 'simulator', timestamp: 1, user: {id: 'u_x', username: 'Dodi'}, type: 'JOIN', data: {}}, sOff.snapshot().sessionId)
  assert.equal(rOff, 'ignored')
})
