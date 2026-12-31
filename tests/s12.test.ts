import assert from 'node:assert/strict'
import test from 'node:test'
import {createSession} from '../packages/core/index.ts'
import {mapTikFinity} from '../packages/connectors/tikfinity/index.ts'
import {resolveGift} from '../games/warung-bakso/gifts.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

test('S12 giftName divalidasi sebelum deduplikasi dan dimoderasi sebelum tampil', () => {
  const session=createSession({gameId:'warung-bakso',create:()=>restaurant({...defaults,blocked:'kasar'})})
  session.start()
  const sid=session.snapshot().sessionId
  const gift={id:'g',source:'simulator',timestamp:1,user:{id:'u',username:'Penguji'},type:'GIFT',
    data:{giftId:'5655',count:1,streakId:'s',final:true}}
  for(const giftName of [42,null,'',' '.repeat(2),'a'.repeat(41)]) {
    assert.equal(session.dispatch({...gift,data:{...gift.data,giftName}},sid),'invalid')
  }
  assert.equal(session.dispatch({...gift,data:{...gift.data,giftName:'kasar'}},sid),'ignored')
  assert.equal(session.snapshot().state!.thanks,undefined)
  assert.equal(session.dispatch({...gift,id:'g2',data:{...gift.data,streakId:'s2',giftName:'Rose'}},sid),'accepted')
})

test('S12 resolveGift memetakan giftName/giftId ke 4 kategori animasi 3D dan fallback rain', () => {
  assert.equal(resolveGift('5655', 'Rose').kind, 'flower')
  assert.equal(resolveGift('999', 'Mawar').kind, 'flower')
  assert.equal(resolveGift('101', 'Coffee').kind, 'coffee')
  assert.equal(resolveGift('5269', 'Galaxy').kind, 'party')
  assert.equal(resolveGift('777', 'Doughnut').kind, 'rain')
  assert.equal(resolveGift('unknown-123').kind, 'rain')
})

test('S12 mapTikFinity meneruskan giftName opsional secara aman', () => {
  const frame = {
    event: 'gift',
    data: {userId: 'u1', uniqueId: 'Budi', msgId: 'g1', giftId: 5655, giftName: '  Rose  ', repeatCount: 2, giftType: 0}
  }
  const parsed = mapTikFinity(frame, 100)
  assert.ok(parsed && parsed.type === 'GIFT')
  assert.equal(parsed.data.giftName, 'Rose')
})

test('S12 ucapan spesifik untuk FOLLOW, GIFT, LIKE (cooldown) dan SHARE serta membeku saat jeda', () => {
  const session = createSession({gameId: 'warung-bakso', create: () => restaurant({...defaults, blocked: 'kasar'})})
  session.start()
  const sid = session.snapshot().sessionId

  // FOLLOW -> lampu + thanks FOLLOW
  assert.equal(session.dispatch({
    id: 'f1', source: 'simulator', timestamp: 1, user: {id: 'u1', username: 'Ayu'}, type: 'FOLLOW', data: {}
  }, sid), 'accepted')
  assert.deepEqual(session.snapshot().state!.thanks, {kind: 'FOLLOW', username: 'Ayu'})

  // Pause membekukan durasi thanks
  session.pause()
  assert.equal(session.tick(5000), false)
  assert.deepEqual(session.snapshot().state!.thanks, {kind: 'FOLLOW', username: 'Ayu'})
  session.resume()

  // Hilang setelah 3.5 detik simulasi
  for (let i = 0; i < 4; i++) session.tick(1000)
  assert.equal(session.snapshot().state!.thanks ?? null, null)

  // GIFT flower -> effects.flower > 0 + thanks GIFT
  assert.equal(session.dispatch({
    id: 'g1', source: 'simulator', timestamp: 2, user: {id: 'u2', username: 'Bima'},
    type: 'GIFT', data: {giftId: '5655', giftName: 'Rose', count: 3, streakId: 's1', final: true}
  }, sid), 'accepted')
  session.tick(1000);session.tick(1000);session.tick(1000);session.tick(1000)
  const sGift = session.snapshot().state!
  assert.ok((sGift.effects.flower ?? 0) > 0)
  assert.deepEqual(sGift.thanks, {kind: 'GIFT', eventId: 'g1', username: 'Bima', giftName: 'Rose · VIP +90s', count: 3})

  // SHARE diterima tetapi menunggu adegan gift selesai.
  assert.equal(session.dispatch({
    id: 'sh1', source: 'simulator', timestamp: 3, user: {id: 'u3', username: 'Caca'}, type: 'SHARE', data: {}
  }, sid), 'accepted')
  assert.equal(session.snapshot().state!.thanks?.eventId, 'g1')
  for (let i = 0; i < 4; i++) session.tick(1000)
  assert.deepEqual(session.snapshot().state!.thanks, {kind: 'SHARE', username: 'Caca'})

  // LIKE pertama memicu thanks, LIKE kedua dalam 6 detik tidak menimpa thanks aktif sebelumnya jika baru saja LIKE
  for (let i = 0; i < 4; i++) session.tick(1000)
  assert.equal(session.dispatch({
    id: 'l1', source: 'simulator', timestamp: 4, user: {id: 'u4', username: 'Dodi'}, type: 'LIKE', data: {count: 15}
  }, sid), 'accepted')
  assert.deepEqual(session.snapshot().state!.thanks, {kind: 'LIKE', username: 'Dodi', count: 15})
  for (let i = 0; i < 4; i++) session.tick(1000)
  assert.equal(session.dispatch({
    id: 'l2', source: 'simulator', timestamp: 5, user: {id: 'u5', username: 'Eka'}, type: 'LIKE', data: {count: 10}
  }, sid), 'accepted')
  assert.equal(session.snapshot().state!.thanks ?? null, null)

  // Reset menghapus thanks
  session.dispatch({
    id: 'f2', source: 'simulator', timestamp: 6, user: {id: 'u6', username: 'Fani'}, type: 'FOLLOW', data: {}
  }, sid)
  session.reset()
  assert.equal(session.snapshot().state!.thanks ?? null, null)
})
