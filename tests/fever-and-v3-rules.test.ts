import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {V3_GIFTS, giftDurationMs, giftPointsFor, giftFeverGain, simulatorGift} from '../games/warung-bakso/gifts.ts'
import {createCameraRig, DEFAULT_CAMERA_FOV, DEFAULT_CAMERA_POS} from '../apps/renderer-warung-bakso/camera.ts'
import {createHologramSky, createStageSpotlights, createFloatingBadgeSprite, createCrownMesh} from '../apps/renderer-warung-bakso/hologram.ts'

test('Blueprint V3: katalog gift memuat points, durationMs, dan feverGain presisi', () => {
  assert.equal(V3_GIFTS.length, 13)
  assert.equal(giftPointsFor('rose'), 2)
  assert.equal(giftPointsFor('nightparty'), 5)
  assert.equal(giftPointsFor('giantbakso'), 10)
  assert.equal(giftPointsFor('tornado'), 15)
  assert.equal(giftPointsFor('antigrav'), 25)
  assert.equal(giftPointsFor('drone'), 30)
  assert.equal(giftPointsFor('corgi'), 40)
  assert.equal(giftPointsFor('moneygun'), 60)
  assert.equal(giftPointsFor('galaxy'), 150)

  assert.ok(giftDurationMs('antigrav', 1) >= 6000)
  assert.ok(giftDurationMs('drone', 1) >= 8000)
  assert.ok(giftDurationMs('galaxy', 1) >= 7000)
  assert.ok(giftDurationMs('moneygun', 1) >= 6000)
  assert.ok(giftDurationMs('corgi', 1) >= 5500)
  assert.ok(giftDurationMs('coffee', 1) >= 5000)
  assert.equal(giftDurationMs('rose', 1), 3500)

  assert.equal(giftFeverGain('galaxy'), 100)
  assert.ok(giftFeverGain('rose') >= 8)
})

test('Blueprint V3: Bar FEVER 2x naik +6% dari BAKSO, 100% dari Galaxy (15 dtk x2 poin), beku saat jeda, reset ke 0', () => {
  const s = createSession({gameId: 'warung-bakso', create: restaurant})
  s.start()
  const sid = s.snapshot().sessionId

  // Awal sesi: fever 0%
  assert.equal(s.snapshot().state?.fever?.pct, 0)
  assert.equal(s.snapshot().state?.fever?.active, false)

  // Ketik BAKSO menaikkan fever +6%
  assert.equal(
    s.dispatch({id: 'c1', source: 'simulator', timestamp: 1, user: {id: 'u1', username: 'Budi'}, type: 'COMMENT', data: {message: 'bakso'}}, sid),
    'accepted'
  )
  assert.equal(s.snapshot().state?.fever?.pct, 6)

  // Kirim Galaxy -> langsung penuh 100%, aktif 15 detik, dan memberi poin Sultan Bakso
  const gx = simulatorGift('galaxy')
  assert.equal(
    s.dispatch({id: 'g1', source: 'simulator', timestamp: 2, user: {id: 'u2', username: 'Sultan'}, type: 'GIFT', data: {...gx, count: 1, streakId: 'g1', final: true}}, sid),
    'accepted'
  )
  const afterGalaxy = s.snapshot().state!
  assert.equal(afterGalaxy.fever?.active, true)
  assert.equal(afterGalaxy.fever?.pct, 100)
  assert.equal(afterGalaxy.fever?.remainingSec, 15)
  // Selama FEVER 2x, kirim Rose memberi 2 * 2 = +4 poin ke pengirim baru
  const rose = simulatorGift('rose')
  assert.equal(
    s.dispatch({id: 'g2', source: 'simulator', timestamp: 3, user: {id: 'u3', username: 'Rina'}, type: 'GIFT', data: {...rose, count: 1, streakId: 'g2', final: true}}, sid),
    'accepted'
  )
  const rinaScore = s.snapshot().state!.scores.find(x => x.id === 'u3')?.points
  assert.equal(rinaScore, 4, 'saat FEVER 2x aktif, gift Rose (+2) harus dikali 2 menjadi +4 poin')

  // Pause membekukan sisa waktu fever
  s.pause()
  const frozenSec = s.snapshot().state!.fever!.remainingSec
  s.tick(5000)
  assert.equal(s.snapshot().state!.fever!.remainingSec, frozenSec)

  // Resume + jalankan 16 detik -> FEVER selesai dan kembali ke 0%
  s.resume()
  for (let i = 0; i < 16; i++) s.tick(1000)
  assert.equal(s.snapshot().state!.fever?.active, false)
  assert.equal(s.snapshot().state!.fever?.pct, 0)

  // Reset mengosongkan fever
  s.reset()
  assert.equal(s.snapshot().state?.fever?.pct, 0)
  assert.equal(s.snapshot().state?.fever?.active, false)
})

test('Blueprint V3: Coffee Mode Turbo 2x aktif 5 detik & mempercepat proses memasak koki', () => {
  const sNormal = createSession({gameId: 'warung-bakso', create: restaurant})
  sNormal.start()
  const sidN = sNormal.snapshot().sessionId
  sNormal.dispatch({id: 'n1', source: 'simulator', timestamp: 1, user: {id: 'a', username: 'A'}, type: 'COMMENT', data: {message: 'bakso'}}, sidN)

  const sTurbo = createSession({gameId: 'warung-bakso', create: restaurant})
  sTurbo.start()
  const sidT = sTurbo.snapshot().sessionId
  const cf = simulatorGift('coffee')
  sTurbo.dispatch({id: 'cf1', source: 'simulator', timestamp: 1, user: {id: 'b', username: 'B'}, type: 'GIFT', data: {...cf, count: 1, streakId: 'cf1', final: true}}, sidT)
  assert.ok((sTurbo.snapshot().state?.effects.turbo ?? 0) >= 5000, 'Coffee harus mengaktifkan effects.turbo >= 5000ms')
  sTurbo.dispatch({id: 't1', source: 'simulator', timestamp: 2, user: {id: 'a', username: 'A'}, type: 'COMMENT', data: {message: 'bakso'}}, sidT)

  // Jalankan keduanya selama 3 detik; sesi Turbo harus sudah jauh lebih cepat selesai dari sesi normal
  let normalTicks = 0
  while ((sNormal.snapshot().state?.servedTotal ?? 0) < 1 && normalTicks < 200) {
    sNormal.tick(100)
    normalTicks++
  }
  let turboTicks = 0
  while ((sTurbo.snapshot().state?.servedTotal ?? 0) < 1 && turboTicks < 200) {
    sTurbo.tick(100)
    turboTicks++
  }
  assert.ok(turboTicks < normalTicks, `Turbo (${turboTicks} tick) harus melayani lebih cepat dari normal (${normalTicks} tick)`)
})

test('Blueprint V3: configure autoCam & giftPoints=false tanpa reset sesi', () => {
  const s = createSession({gameId: 'warung-bakso', create: restaurant})
  s.start()
  const sid = s.snapshot().sessionId
  assert.equal(s.snapshot().state?.autoCam, true)
  assert.equal(s.snapshot().state?.giftPoints, true)

  assert.equal(s.configure({cooldown: 0, autoCam: false, giftPoints: false}), true)
  assert.equal(s.snapshot().state?.autoCam, false)
  assert.equal(s.snapshot().state?.giftPoints, false)

  // Saat giftPoints=false, kirim Rose tidak menambah skor
  const rose = simulatorGift('rose')
  s.dispatch({id: 'g-np', source: 'simulator', timestamp: 1, user: {id: 'u9', username: 'Nol'}, type: 'GIFT', data: {...rose, count: 1, streakId: 'g-np', final: true}}, sid)
  assert.equal(s.snapshot().state?.scores.length, 0)
})

test('Blueprint V3: hologram.ts merender Hologram Langit, 2 Lampu Sorot Volumetrik, Badge Corgi, dan Mahkota 3D lalu dispose bersih', () => {
  const scene = new T.Scene()
  const holo = createHologramSky(scene)
  const spots = createStageSpotlights(scene)
  const badge = createFloatingBadgeSprite('🐶 MALING BAKSO!')
  const crown = createCrownMesh()
  scene.add(badge.sprite, crown)

  holo.update({eventId: 'h1', key: 'galaxy', kind: 'party', username: 'SultanBudi'})
  holo.step(1.2)
  assert.equal(holo.sprite.visible, true)

  spots.update(true)
  spots.step(1.2)
  assert.equal(spots.group.visible, true)

  badge.step(1.2)
  assert.ok(badge.sprite instanceof T.Sprite)
  assert.ok(crown instanceof T.Group)

  holo.update(null)
  assert.equal(holo.sprite.visible, false)
  spots.update(false)
  assert.equal(spots.group.visible, false)

  scene.remove(badge.sprite, crown)
  badge.dispose()
  holo.dispose()
  spots.dispose()
  assert.equal(scene.children.length, 0)
})

test('Blueprint V3: autoCam=false mengunci Auto-Director 13 detik pada Front Hero', () => {
  const cam = new T.PerspectiveCamera(DEFAULT_CAMERA_FOV, 9 / 16, 0.1, 120)
  const rig = createCameraRig(cam)
  for (let i = 0; i < 280; i++) rig.step(0.1, null, false, 0, false)
  assert.ok(
    Math.abs(cam.position.x - DEFAULT_CAMERA_POS[0]) < 0.7,
    `Saat autoCam=false kamera tidak boleh bergeser ke Soft Iso (aktual x: ${cam.position.x})`
  )
})
