import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {createPanjatArena} from '../apps/renderer-panjat/arena.ts'
import {createPinangPole} from '../apps/renderer-panjat/pole.ts'
import {createClimberActor} from '../apps/renderer-panjat/climber.ts'
import {createPanjatCameraRig, PANJAT_CAM_FOV} from '../apps/renderer-panjat/camera.ts'

test('v0.5.0-beta arena: membangun kolam lumpur, gapura, 6 penonton, 3 waktu hari (day/sunset/night) dan dispose bersih', () => {
  const scene = new T.Scene()
  const sun = new T.DirectionalLight(0xffffff, 1)
  const hemi = new T.HemisphereLight(0xffffff, 0x000000, 1)
  const fakeStage = {style: {background: ''}} as unknown as HTMLElement

  const arena = createPanjatArena(scene, fakeStage, sun, hemi)
  assert.ok(scene.getObjectByName('panjat-arena'))
  assert.ok(scene.getObjectByName('panjat-crowd'))
  const stars = scene.getObjectByName('panjat-stars')!
  assert.equal(stars.visible, false)

  arena.setTimeOfDay('sunset')
  assert.match(fakeStage.style.background, /#4c1d95/)
  assert.equal(stars.visible, false)

  arena.setTimeOfDay('night')
  assert.equal(stars.visible, true)
  assert.match(fakeStage.style.background, /#020617/)

  arena.triggerSplash()
  arena.step(1.2, 0.25, true, true)
  arena.dispose()
  assert.equal(scene.children.length, 0)
})

test('v0.5.0-beta pole: tiang 15m beroli dinamis, 5 hadiah fisik terpisah, shake, dan dispose bersih', () => {
  const scene = new T.Scene()
  const pole = createPinangPole(scene)

  assert.ok(scene.getObjectByName('panjat-pole'))
  assert.ok(scene.getObjectByName('prize-wheel-17an'))
  for (const id of ['prize_bike', 'prize_fan', 'prize_tv', 'prize_pot', 'prize_trophy']) {
    assert.ok(scene.getObjectByName(id), `hadiah fisik ${id} wajib ada di roda puncak`)
  }

  pole.setOilLevel(10)
  pole.setOilLevel(90)
  pole.triggerShake(0.3)
  pole.step(1.0, 0.1, 'Sepeda 17-an')
  assert.equal(scene.getObjectByName('prize_bike')?.visible, false, 'hadiah yang diraih pemenang dilepas dari roda')
  assert.equal(scene.getObjectByName('prize_trophy')?.visible, true)

  pole.dispose()
  assert.equal(scene.children.length, 0)
})

test('v0.5.0-beta climber: mendukung 4 runState (CLIMBING, FAIL_SPLASH, WIN_SUMMIT, HANDOVER), cliffhanger & dispose bersih', () => {
  const scene = new T.Scene()
  const actor = createClimberActor(scene)
  const profile = {id: 'u1', username: 'Budi', vip: true, chalkBonusPct: 10, shieldSec: 3, colorIdx: 2}

  actor.step(0.5, 0.1, 8.0, 'CLIMBING', 0, false, profile)
  const climbingY = actor.root.position.y
  assert.ok(climbingY > 1.5)

  // Cliffhanger memiringkan badan panik
  actor.step(1.0, 0.1, 8.0, 'CLIMBING', 0, true, profile)
  assert.notEqual(actor.body.rotation.z, 0)

  // FAIL_SPLASH: 0.5s jatuh berputar, lalu 2.0s belepotan di kolam lumpur
  actor.step(1.5, 0.1, 0, 'FAIL_SPLASH', 3.5, false, profile)
  assert.notEqual(actor.body.rotation.x, 0)
  actor.step(2.0, 0.1, 0, 'FAIL_SPLASH', 2.0, false, profile)
  assert.ok(actor.root.position.y <= 0.2)

  // WIN_SUMMIT: 0-3.8s puncak, 3.8-5.0s parasut meluncur turun
  actor.step(2.5, 0.1, 15, 'WIN_SUMMIT', 0.4, false, profile)
  assert.ok(actor.root.position.x > 0)

  // HANDOVER: pemanjat baru berjalan masuk
  actor.step(3.0, 0.1, 1.5, 'HANDOVER', 1.0, false, profile)
  assert.ok(actor.root.position.x < 0)

  actor.dispose()
  assert.equal(scene.children.length, 0)
})

test('v0.5.0-beta camera: mengikuti ketinggian 0-15m & auto-cut (WIN_SUMMIT, FAIL_SPLASH, kacamata, corgi, galaxy)', () => {
  const cam = new T.PerspectiveCamera(PANJAT_CAM_FOV, 9 / 16, 0.1, 120)
  const rig = createPanjatCameraRig(cam)

  // Naik dari 2m ke 13m -> kamera ikut naik vertikal
  for (let i = 0; i < 15; i++) rig.step(0.1, 2.0, 'CLIMBING', null, false)
  const lowCamY = cam.position.y
  for (let i = 0; i < 20; i++) rig.step(0.1, 13.0, 'CLIMBING', null, false)
  assert.ok(cam.position.y > lowCamY + 5, `kamera harus mengikuti ketinggian (${cam.position.y} > ${lowCamY + 5})`)

  // WIN_SUMMIT -> orbit di ketinggian puncak (~15m)
  for (let i = 0; i < 15; i++) rig.step(0.1, 15.0, 'WIN_SUMMIT', null, false)
  assert.ok(cam.position.y > 13.5)

  // FAIL_SPLASH -> turun ke kolam lumpur (~3.4m)
  rig.triggerShake(0.5)
  for (let i = 0; i < 20; i++) rig.step(0.1, 0, 'FAIL_SPLASH', null, false)
  assert.ok(cam.position.y < 6.0)

  // kacamata -> orbit 360°
  const beforeX = cam.position.x
  rig.step(0.8, 7.0, 'CLIMBING', 'kacamata', false)
  assert.notEqual(cam.position.x, beforeX)

  // corgi -> low-angle pangkal tiang
  for (let i = 0; i < 15; i++) rig.step(0.1, 7.0, 'CLIMBING', 'corgi', false)
  assert.ok(cam.position.y < 4.5)

  rig.reset()
  assert.equal(cam.fov, PANJAT_CAM_FOV)
})
