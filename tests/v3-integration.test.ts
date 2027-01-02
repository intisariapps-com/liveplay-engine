import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {V3_GIFTS, giftDurationMs, simulatorGift} from '../games/warung-bakso/gifts.ts'
import {createCameraRig} from '../apps/renderer-warung-bakso/camera.ts'
import {giftEffects3d} from '../apps/renderer-warung-bakso/gifts3d.ts'
import {createGiftWeather, weatherOverrideForGift} from '../apps/renderer-warung-bakso/gift-weather.ts'
import {createGiftComedy} from '../apps/renderer-warung-bakso/gift-comedy.ts'
import {createGiftPremium} from '../apps/renderer-warung-bakso/gift-premium.ts'
import {chefStation} from '../apps/renderer-warung-bakso/chef.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

test('V3-9 seluruh 13 konsep gift tetap sesuai katalog dan gift satu koin mempertahankan VIP tanpa skor legacy', () => {
  const session = createSession({gameId: 'warung-bakso', create: () => restaurant({...defaults, giftPoints: false, giftMode: 'v3-legacy'})})
  session.start()
  const sid = session.snapshot().sessionId

  const scene = new T.Scene()
  const cam = new T.PerspectiveCamera(40, 9 / 16, 0.1, 120)
  const rig = createCameraRig(cam)
  const stage = {append() {}} as unknown as HTMLElement
  const fxBase = giftEffects3d(scene, stage)
  const fxWeather = createGiftWeather(scene)
  const fxComedy = createGiftComedy(scene)
  const fxPremium = createGiftPremium(scene)
  const chef = chefStation()

  for (const entry of V3_GIFTS) {
    const {giftId, giftName} = simulatorGift(entry.key)
    const id = 'v3-int-' + entry.key
    const res = session.dispatch(
      {id, source: 'simulator', timestamp: 1, user: {id: 'u1', username: 'Rina'}, type: 'GIFT', data: {giftId, giftName, count: 1, streakId: id, final: true}},
      sid
    )
    assert.equal(res, 'accepted')
  }

  session.tick(1000);session.tick(1000);session.tick(1000);session.tick(1000)
  const seenKeys: string[] = []
  for (let stepIdx = 0; stepIdx < V3_GIFTS.length; stepIdx++) {
    const st = session.snapshot().state!
    assert.ok(st.giftScene, `giftScene harus aktif pada langkah ${stepIdx}`)
    seenKeys.push(st.giftScene.key)

    fxBase.update(st.effects, st.giftScene)
    fxWeather.update(st.giftScene.key)
    fxComedy.update(st.giftScene.key)
    fxPremium.update(st.giftScene.key)
    weatherOverrideForGift(st.giftScene.key, 'warung')
    rig.step(0.25, st.giftScene, false)
    chef.pose(undefined, 0, stepIdx + 1, null, st.giftScene.kind, st.giftScene.key)
    fxBase.step(stepIdx + 1)
    fxWeather.step(stepIdx + 1)
    fxComedy.step(stepIdx + 1)
    fxPremium.step(stepIdx + 1)

    const secs = Math.ceil(giftDurationMs(st.giftScene.key, 1) / 1000)
    for (let t = 0; t < secs; t++) session.tick(1000)
  }

  assert.deepEqual(seenKeys, V3_GIFTS.map(g => g.key))
  const finalState = session.snapshot().state!
  assert.equal(finalState.giftScene, undefined)
  assert.equal(finalState.servedTotal, 0,'akses VIP tidak membuat layanan/order gratis')
  assert.equal(finalState.customers.length, 1)
  assert.equal(finalState.customers[0]?.vip,true)
  assert.equal(finalState.scores.length, 0, '13 gift tanpa Poin Gift tidak menambah skor atau order gratis')

  rig.reset()
  fxBase.dispose()
  fxWeather.dispose()
  fxComedy.dispose()
  fxPremium.dispose()
  assert.equal(scene.children.length, 0)
})

test('Corgi T4 menampilkan satu parade masuk, aksi tengah, lalu keluar selama satu adegan', () => {
  const scene = new T.Scene()
  const fx = createGiftComedy(scene)
  assert.equal(V3_GIFTS.find(g => g.key === 'corgi')?.fxShort, 'Parade Bakso Sultan')
  fx.update('corgi')
  fx.step(10)
  const corgi = scene.getObjectByName('gift-comedy-corgi')
  assert.ok(corgi?.visible)
  assert.ok(Math.abs(corgi.position.x + 4.6) < 0.01, 'parade dimulai di tepi kiri')
  fx.step(12.45)
  assert.ok(Math.abs(corgi.position.x) < 0.01, 'Corgi berhenti di tengah untuk aksi utama')
  assert.ok(corgi.position.y > 0.5, 'aksi tengah memiliki lompatan yang terlihat')
  fx.step(15.4)
  assert.ok(corgi.position.x > 4, 'Corgi meneruskan parade keluar kanan tanpa mengulang dari kiri')
  fx.dispose()
})
