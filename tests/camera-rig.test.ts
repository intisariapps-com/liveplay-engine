import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {createCameraRig, DEFAULT_CAMERA_FRUSTUM, DEFAULT_CAMERA_POS, DEFAULT_CAMERA_LOOK} from '../apps/renderer/camera.ts'

test('V3-5 kamera hibrida menjaga sudut default 9:16 yang menampilkan keempat meja', () => {
  const cam = new T.OrthographicCamera(-5.65, 5.65, 5.65 * 16 / 9, -5.65 * 16 / 9, 0.1, 90)
  const rig = createCameraRig(cam)
  assert.equal(DEFAULT_CAMERA_FRUSTUM, 5.65)
  assert.deepEqual(cam.position.toArray().map(n => Number(n.toFixed(2))), DEFAULT_CAMERA_POS)
  assert.equal(cam.zoom, 1)
  // Saat idle tanpa event, kamera tetap stabil di default
  rig.step(0.5, null, false)
  assert.deepEqual(cam.position.toArray().map(n => Number(n.toFixed(2))), DEFAULT_CAMERA_POS)
  assert.equal(DEFAULT_CAMERA_LOOK[1], 1.55)
})

test('V3-5 override acara terbatas, sensitivitas rendah saat lowQuality, dan pulih penuh saat selesai/reset', () => {
  const cam = new T.OrthographicCamera(-5.65, 5.65, 5.65 * 16 / 9, -5.65 * 16 / 9, 0.1, 90)
  const rig = createCameraRig(cam)

  // 1. Acara drone -> orbit terbatas (tetap dalam batas aman)
  rig.step(0.5, {eventId: 'e1', key: 'drone', kind: 'rain'}, false)
  const dronePos = cam.position.clone()
  assert.notDeepEqual(dronePos.toArray(), DEFAULT_CAMERA_POS)
  assert.ok(Math.abs(dronePos.x - DEFAULT_CAMERA_POS[0]) <= 8.5, 'orbit x terbatas agar panggung tidak keluar frame')

  // 2. Acara beruntun (lightning shake) -> amplitudo terbatas, makin kecil saat lowQuality
  rig.reset()
  rig.step(0.25, {eventId: 'e2', key: 'lightning', kind: 'rain'}, false)
  const highDelta = cam.position.distanceTo(new T.Vector3(...DEFAULT_CAMERA_POS))
  rig.reset()
  rig.step(0.25, {eventId: 'e2', key: 'lightning', kind: 'rain'}, true)
  const lowDelta = cam.position.distanceTo(new T.Vector3(...DEFAULT_CAMERA_POS))
  assert.ok(highDelta > 0 && highDelta <= 0.6, 'shake terbatas agar tidak membuat pusing')
  assert.ok(lowDelta <= highDelta, 'lowQuality mengurangi intensitas gerak kamera')

  // 3. Jeda (dt=0) membekukan posisi kamera
  const frozen = cam.position.clone()
  rig.step(0, {eventId: 'e2', key: 'lightning', kind: 'rain'}, false)
  assert.deepEqual(cam.position.toArray(), frozen.toArray())

  // 4. Selesai event -> pulih kembali ke default
  for (let i = 0; i < 40; i++) rig.step(0.1, null, false)
  assert.ok(cam.position.distanceTo(new T.Vector3(...DEFAULT_CAMERA_POS)) < 0.02)
  assert.ok(Math.abs(cam.zoom - 1) < 0.01)

  // 5. Reset -> seketika kembali ke default
  rig.step(0.4, {eventId: 'e3', key: 'rose', kind: 'flower'}, false)
  rig.reset()
  assert.deepEqual(cam.position.toArray().map(n => Number(n.toFixed(2))), DEFAULT_CAMERA_POS)
  assert.equal(cam.zoom, 1)
})
