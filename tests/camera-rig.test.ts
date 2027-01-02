import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {
  createCameraRig,
  DEFAULT_CAMERA_FOV,
  DEFAULT_CAMERA_POS,
  DEFAULT_CAMERA_LOOK
} from '../apps/renderer-warung-bakso/camera.ts'

test('Phase 1 PerspectiveCamera menjaga sudut default 9:16 yang menampilkan keempat meja dengan kedalaman 3D', () => {
  const cam = new T.PerspectiveCamera(DEFAULT_CAMERA_FOV, 9 / 16, 0.1, 120)
  const rig = createCameraRig(cam)
  assert.ok(DEFAULT_CAMERA_FOV >= 34 && DEFAULT_CAMERA_FOV <= 45, 'FOV perspektif harus nyaman untuk 9:16')
  assert.deepEqual(cam.position.toArray().map(n => Number(n.toFixed(2))), DEFAULT_CAMERA_POS)
  assert.equal(cam.fov, DEFAULT_CAMERA_FOV)
  // Saat idle tanpa event, kamera tetap berada di sekitar sudut default (idle sway halus)
  rig.step(0.5, null, false)
  assert.ok(cam.position.distanceTo(new T.Vector3(...DEFAULT_CAMERA_POS)) < 0.65)
  assert.ok(DEFAULT_CAMERA_LOOK[1] >= 1.5, 'lookAt.y menjaga warung tetap turun agar langit lega')
})

test('Phase 1 override acara terbatas, sensitivitas rendah saat lowQuality, dan pulih penuh saat selesai/reset', () => {
  const cam = new T.PerspectiveCamera(DEFAULT_CAMERA_FOV, 9 / 16, 0.1, 120)
  const rig = createCameraRig(cam)

  // 1. Acara drone -> orbit terbatas (tetap dalam batas aman)
  rig.step(0.5, {eventId: 'e1', key: 'drone', kind: 'rain'}, false)
  const dronePos = cam.position.clone()
  assert.notDeepEqual(dronePos.toArray(), DEFAULT_CAMERA_POS)
  assert.ok(Math.abs(dronePos.x - DEFAULT_CAMERA_POS[0]) <= 10.5, 'orbit x terbatas agar panggung tidak keluar frame')

  // 2. Acara beruntun (lightning shake) -> amplitudo terbatas, makin kecil saat lowQuality
  rig.reset()
  rig.step(0.25, {eventId: 'e2', key: 'lightning', kind: 'rain'}, false)
  const highDelta = cam.position.distanceTo(new T.Vector3(...DEFAULT_CAMERA_POS))
  rig.reset()
  rig.step(0.25, {eventId: 'e2', key: 'lightning', kind: 'rain'}, true)
  const lowDelta = cam.position.distanceTo(new T.Vector3(...DEFAULT_CAMERA_POS))
  assert.ok(highDelta > 0 && highDelta <= 0.75, 'shake terbatas agar tidak membuat pusing')
  assert.ok(lowDelta <= highDelta, 'lowQuality mengurangi intensitas gerak kamera')

  // 3. Jeda (dt=0) membekukan posisi kamera
  const frozen = cam.position.clone()
  rig.step(0, {eventId: 'e2', key: 'lightning', kind: 'rain'}, false)
  assert.deepEqual(cam.position.toArray(), frozen.toArray())

  // 4. Selesai event -> pulih kembali ke sekitar default (termasuk idle sway halus <= 0.65)
  for (let i = 0; i < 50; i++) rig.step(0.1, null, false)
  assert.ok(cam.position.distanceTo(new T.Vector3(...DEFAULT_CAMERA_POS)) < 0.65)
  assert.ok(Math.abs(cam.fov - DEFAULT_CAMERA_FOV) < 0.25)

  // 5. Reset -> seketika kembali ke default
  rig.step(0.4, {eventId: 'e3', key: 'rose', kind: 'flower'}, false)
  rig.reset()
  assert.deepEqual(cam.position.toArray().map(n => Number(n.toFixed(2))), DEFAULT_CAMERA_POS)
  assert.equal(cam.fov, DEFAULT_CAMERA_FOV)
})

test('Phase 1 kamera mendukung iso, nebula (galaxy), corgiTrack, closeup, dan orbit', () => {
  const cam = new T.PerspectiveCamera(DEFAULT_CAMERA_FOV, 9 / 16, 0.1, 120)
  const rig = createCameraRig(cam)

  // 1. Mode manual iso menggeser kamera miring 3D sinematik
  rig.setManualMode('iso')
  for (let i = 0; i < 12; i++) rig.step(0.1, null, false)
  assert.ok(cam.position.x > DEFAULT_CAMERA_POS[0] + 3, 'mode iso harus menggeser sudut samping 3D')

  // 2. corgiTrack menurunkan kamera & mengikuti posisi X corgi
  rig.reset()
  for (let i = 0; i < 10; i++) rig.step(0.1, {eventId: 'c1', key: 'corgi', kind: 'rain'}, false, 3.2)
  assert.ok(cam.position.x > DEFAULT_CAMERA_POS[0] + 0.5, 'corgiTrack harus mengikuti corgiX')
  assert.ok(cam.position.y < DEFAULT_CAMERA_POS[1] - 1, 'corgiTrack menurunkan ketinggian kamera')

  // 3. galaxy (Nebula Cam) menurunkan kamera & mendongak ke langit
  rig.reset()
  for (let i = 0; i < 10; i++) rig.step(0.1, {eventId: 'g1', key: 'galaxy', kind: 'party'}, false)
  assert.ok(cam.position.y < DEFAULT_CAMERA_POS[1] - 1.5, 'Nebula Cam harus menurunkan posisi kamera agar mendongak')

  // 4. Manual closeup mendekatkan kamera ke koki
  rig.reset()
  rig.setManualMode('closeup')
  for (let i = 0; i < 12; i++) rig.step(0.1, null, false)
  assert.ok(cam.position.z < DEFAULT_CAMERA_POS[2] - 5, 'closeup harus mendekatkan z kamera ke koki')

  // 5. Manual orbit menggerakkan kamera melingkar
  rig.setManualMode('orbit')
  const beforeOrbit = cam.position.x
  rig.step(0.8, null, false)
  assert.notEqual(cam.position.x, beforeOrbit, 'mode manual orbit harus menggerakkan kamera')

  rig.setManualMode('default')
  rig.reset()
  assert.equal(cam.fov, DEFAULT_CAMERA_FOV)
})

test('Blueprint V3 Auto-Director berganti halus ke Soft Isometric saat idle > 26 dtk serta snow/antigrav memakai Soft Iso', () => {
  const cam = new T.PerspectiveCamera(DEFAULT_CAMERA_FOV, 9 / 16, 0.1, 120)
  const rig = createCameraRig(cam)

  // Setelah 28 detik idle (slot ke-3: Soft Isometric pada siklus 3 × 13 detik), posisi X bergeser ke sudut Iso halus
  for (let i = 0; i < 280; i++) rig.step(0.1, null, false)
  assert.ok(cam.position.x > DEFAULT_CAMERA_POS[0] + 1.8, `Auto-Director harus menggeser ke Soft Isometric (aktual x: ${cam.position.x})`)

  // Gift snow / antigrav memakai sudut Soft Isometric
  rig.reset()
  for (let i = 0; i < 15; i++) rig.step(0.1, {eventId: 's1', key: 'snow', kind: 'rain'}, false)
  assert.ok(cam.position.x > DEFAULT_CAMERA_POS[0] + 1.8, 'gift snow harus mengarah ke Soft Isometric')

  // Gift chili memakai Close-Up wajah koki (z jauh lebih dekat)
  rig.reset()
  for (let i = 0; i < 15; i++) rig.step(0.1, {eventId: 'ch1', key: 'chili', kind: 'rain'}, false)
  assert.ok(cam.position.z < DEFAULT_CAMERA_POS[2] - 6, 'gift chili wajib close-up wajah koki')

  // Gift nightparty memakai Dolly Sway halus (x bergeser seiring waktu)
  rig.reset()
  rig.step(0.5, {eventId: 'np1', key: 'nightparty', kind: 'rain'}, false)
  const npX1 = cam.position.x
  rig.step(1.2, {eventId: 'np1', key: 'nightparty', kind: 'rain'}, false)
  assert.notEqual(cam.position.x, npX1, 'gift nightparty harus melakukan Dolly Sway')
})
