import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {V3_GIFTS} from '../games/warung-bakso/gifts.ts'
import {createCameraRig, DEFAULT_CAMERA_FOV} from '../apps/renderer-warung-bakso/camera.ts'
import {
  SAFE_ZONES,
  projectHologramAnchor,
  projectSafeLabel,
  resolveLabelStack
} from '../apps/renderer-warung-bakso/safe-zone.ts'
import {getHologramAccent, createHologramSky} from '../apps/renderer-warung-bakso/hologram.ts'
import {createGiftWeather} from '../apps/renderer-warung-bakso/gift-weather.ts'
import {createGiftComedy} from '../apps/renderer-warung-bakso/gift-comedy.ts'
import {createGiftPremium} from '../apps/renderer-warung-bakso/gift-premium.ts'
import {giftEffects3d} from '../apps/renderer-warung-bakso/gifts3d.ts'

test('S18/P13 projectHologramAnchor mengunci hologram di bawah papan toko untuk semua 13 preset kamera gift', () => {
  const cam = new T.PerspectiveCamera(DEFAULT_CAMERA_FOV, 9 / 16, 0.1, 120)
  const rig = createCameraRig(cam)

  for (const gift of V3_GIFTS) {
    rig.reset()
    for (let step = 0; step < 30; step++) {
      rig.step(0.1, {eventId: `ev-${gift.key}`, key: gift.key, kind: gift.kind}, false, 2.4, true)
    }
    const anchor = projectHologramAnchor(cam, {targetTopPct: SAFE_ZONES.hologramCenterPct})
    const projected = anchor.position.clone().project(cam)
    const leftPct = (projected.x + 1) * 50
    const topPct = (1 - projected.y) * 50

    assert.ok(
      Math.abs(leftPct - 50) < 0.5,
      `Hologram ${gift.key} harus di tengah horizontal (dapat ${leftPct.toFixed(2)}%)`
    )
    assert.ok(
      topPct >= SAFE_ZONES.hologramMinPct && topPct <= SAFE_ZONES.hologramMaxPct,
      `Hologram ${gift.key} meleset dari Zona Emas (${SAFE_ZONES.hologramMinPct}-${SAFE_ZONES.hologramMaxPct}%): dapat ${topPct.toFixed(2)}%`
    )
    assert.ok(projected.z >= -1 && projected.z <= 1, `Hologram ${gift.key} harus di dalam frustum kamera`)
  }
})

test('P13 hologram teks gift berada di bawah papan nama dan cukup kecil untuk lebar toko', () => {
  const cam = new T.PerspectiveCamera(DEFAULT_CAMERA_FOV, 9 / 16, 0.1, 120)
  createCameraRig(cam).reset()
  const anchor = projectHologramAnchor(cam)
  const projected = anchor.position.clone().project(cam)
  const centerTopPct = (1 - projected.y) * 50
  const heightPct = anchor.worldHeight / (2 * 14 * Math.tan(T.MathUtils.degToRad(cam.fov) / 2)) * 100
  assert.ok(centerTopPct - heightPct / 2 >= 37, 'tepi atas hologram harus di bawah papan nama toko')
  const frustumWidth = 2 * 14 * Math.tan(T.MathUtils.degToRad(cam.fov) / 2) * cam.aspect
  assert.ok(anchor.worldWidth / frustumWidth <= .5, 'hologram maksimal setengah viewport')
})

test('S18 projectSafeLabel menahan label pelanggan dari Header Poin dan menyembunyikan objek di belakang kamera', () => {
  const cam = new T.PerspectiveCamera(DEFAULT_CAMERA_FOV, 9 / 16, 0.1, 120)
  const rig = createCameraRig(cam)
  rig.reset()

  // Pelanggan melayang ekstrem (anti-grav) di dekat area Header Poin: label disembunyikan agar tetap menempel di atas kepala.
  const lifted = projectSafeLabel(new T.Vector3(0, 6.2, -1.5), cam, {
    hologramActive: true,
    headerSafeBottomPct: SAFE_ZONES.labelMinIdlePct,
    preserveAnchor: true
  })
  assert.equal(lifted.visible, false)

  // Tanpa hologram aktif, tetap tidak boleh menembus Header Poin + Banner (Zona 1-2)
  const idleHigh = projectSafeLabel(new T.Vector3(-2.5, 6.8, -1.5), cam, {
    hologramActive: false,
    headerSafeBottomPct: SAFE_ZONES.labelMinIdlePct,
    preserveAnchor: true
  })
  assert.equal(idleHigh.visible, false)

  const rightSide = projectSafeLabel(new T.Vector3(5, 1.8, -1.5), cam, {
    hologramActive: false,
    headerSafeBottomPct: SAFE_ZONES.labelMinIdlePct,
    labelWidthPct: 12
  })
  assert.equal(rightSide.visible, true)
  assert.ok(rightSide.leftPct > 72, `Label sisi kanan harus tetap dekat kepala, dapat ${rightSide.leftPct.toFixed(2)}%`)

  // Objek di belakang kamera (mis. saat drone orbit 360°) wajib disembunyikan
  const behindCam = projectSafeLabel(new T.Vector3(1.4, 12, 34), cam, {
    hologramActive: false,
    headerSafeBottomPct: SAFE_ZONES.labelMinIdlePct
  })
  assert.equal(behindCam.visible, false)
})

test('S18 nameplate karakter disembunyikan sampai seluruh kotaknya masuk viewport', () => {
  const cam = new T.PerspectiveCamera(DEFAULT_CAMERA_FOV, 9 / 16, 0.1, 120)
  createCameraRig(cam).reset()
  const atNdcX = (x: number) => new T.Vector3(x, 0, 0.5).unproject(cam)
  const options = {hologramActive: false, labelWidthPct: 12, preserveAnchor: true}

  assert.equal(projectSafeLabel(atNdcX(-0.95), cam, options).visible, false, 'label kiri yang melewati viewport harus menunggu karakter masuk')
  assert.equal(projectSafeLabel(atNdcX(0.95), cam, options).visible, false, 'label kanan yang melewati viewport harus menunggu karakter masuk')
  const inside = projectSafeLabel(atNdcX(-0.85), cam, options)
  assert.equal(inside.visible, true, 'label boleh tampil setelah seluruh kotaknya masuk viewport')
  assert.ok(Math.abs(inside.leftPct - 7.5) < 0.01, 'label tetap pada jangkar kepala, tidak dijepit ke margin')
})

test('S18 resolveLabelStack memisahkan dua label yang menumpuk di koordinat layar berdekatan', () => {
  const placed = resolveLabelStack([
    {id: 'a', leftPct: 50, topPct: 52, visible: true},
    {id: 'b', leftPct: 51, topPct: 52.2, visible: true},
    {id: 'c', leftPct: 30, topPct: 52, visible: true}
  ])
  const a = placed.find(x => x.id === 'a')!
  const b = placed.find(x => x.id === 'b')!
  const c = placed.find(x => x.id === 'c')!
  assert.equal(a.visible, true)
  assert.equal(b.visible, true)
  assert.equal(b.leftPct, 51, 'Label b harus mempertahankan posisi horizontal kepala pemiliknya')
  assert.ok(Math.abs(b.leftPct-a.leftPct) >= 10 || Math.abs(b.topPct-a.topPct) >= 3.4, 'Kotak label a dan b tidak boleh bertumpuk')
  assert.equal(c.topPct, 52)
})

test('label nama memakai kotak aktual, tetap dekat jangkar kepala, dan menyembunyikan label tanpa ruang', () => {
  const placed = resolveLabelStack([
    {id: 'a', leftPct: 50, topPct: 60, widthPct: 18, heightPct: 3, visible: true},
    {id: 'b', leftPct: 50, topPct: 60, widthPct: 18, heightPct: 3, visible: true},
    {id: 'c', leftPct: 50, topPct: 60, widthPct: 18, heightPct: 3, visible: true},
    {id: 'd', leftPct: 50, topPct: 60, widthPct: 18, heightPct: 3, visible: true},
    {id: 'e', leftPct: 50, topPct: 60, widthPct: 18, heightPct: 3, visible: true}
  ])
  const a = placed.find(x => x.id === 'a')!
  const b = placed.find(x => x.id === 'b')!
  const c = placed.find(x => x.id === 'c')!
  const d = placed.find(x => x.id === 'd')!
  const e = placed.find(x => x.id === 'e')!
  assert.equal(a.visible, true)
  assert.equal(b.visible, true)
  assert.equal(c.visible, true)
  assert.equal(d.visible, true)
  assert.equal(e.visible, false, 'Label yang tidak muat dekat jangkar harus disembunyikan daripada menumpuk')
  for (const item of placed) {
    assert.equal(item.leftPct, 50, `${item.id} harus tetap tepat di atas kepala pemiliknya`)
    assert.ok(item.topPct <= 60 && item.topPct >= 51, `${item.id} harus berada di sekitar atas kepala`)
  }
  for (let i = 0; i < placed.length; i++) for (let j = i + 1; j < placed.length; j++) {
    if (!placed[i].visible || !placed[j].visible) continue
    const dx = Math.abs(placed[i].leftPct - placed[j].leftPct)
    const dy = Math.abs(placed[i].topPct - placed[j].topPct)
    assert.ok(dx >= 18 || dy >= 3, `${placed[i].id} dan ${placed[j].id} tidak boleh bertumpuk`)
  }
})

test('S18 hologram menyediakan aksen khusus untuk semua 13 gift dan bergerak sinkron mengikuti kamera', () => {
  const titles = new Set<string>()
  for (const gift of V3_GIFTS) {
    const accent = getHologramAccent(gift.key)
    assert.ok(accent.title.length >= 4, `Aksen judul untuk ${gift.key} tidak boleh kosong`)
    assert.notEqual(accent.title, '🎁 TERIMA KASIH', `Gift ${gift.key} wajib punya aksen spesifik, bukan fallback generik`)
    titles.add(accent.title)
  }
  assert.equal(titles.size, 13)

  const scene = new T.Scene()
  const cam = new T.PerspectiveCamera(DEFAULT_CAMERA_FOV, 9 / 16, 0.1, 120)
  const rig = createCameraRig(cam)
  rig.step(1.0, {eventId: 'ev-chili', key: 'chili', kind: 'rain'}, false, 0, true)

  const holo = createHologramSky(scene)
  holo.update({eventId: 'ev-chili', key: 'chili', kind: 'rain', username: 'Budi'})
  holo.step(1.2, cam)

  const projected = holo.sprite.position.clone().project(cam)
  const topPct = (1 - projected.y) * 50
  assert.ok(
    topPct >= SAFE_ZONES.hologramMinPct && topPct <= SAFE_ZONES.hologramMaxPct,
    `Hologram chili setelah step(time, cam) harus di Zona Emas, dapat ${topPct.toFixed(2)}%`
  )
  holo.dispose()
})

test('S18 kamera moneygun memakai sudut unik (berbeda dari orbit 360 drone) dan properti 3D Galaxy-Grade terpasang', () => {
  const camDrone = new T.PerspectiveCamera(DEFAULT_CAMERA_FOV, 9 / 16, 0.1, 120)
  const rigDrone = createCameraRig(camDrone)
  const camMoney = new T.PerspectiveCamera(DEFAULT_CAMERA_FOV, 9 / 16, 0.1, 120)
  const rigMoney = createCameraRig(camMoney)

  for (let i = 0; i < 40; i++) {
    rigDrone.step(0.1, {eventId: 'd1', key: 'drone', kind: 'rain'}, false, 0, true)
    rigMoney.step(0.1, {eventId: 'm1', key: 'moneygun', kind: 'party'}, false, 0, true)
  }
  assert.ok(
    camDrone.position.distanceTo(camMoney.position) > 4,
    'Kamera moneygun harus punya identitas unik dan tidak identik dengan orbit drone'
  )

  const scene = new T.Scene()
  const weather = createGiftWeather(scene)
  const comedy = createGiftComedy(scene)
  const premium = createGiftPremium(scene)
  const fakeStage = {append() {}} as unknown as HTMLElement
  const baseFx = giftEffects3d(scene, fakeStage)

  const names = new Set<string>()
  scene.traverse(obj => { if (obj.name) names.add(obj.name) })

  for (const expected of [
    'gift-weather-storm-clouds',
    'gift-weather-ice-frost',
    'gift-weather-tornado-dust',
    'gift-comedy-giantbakso-target',
    'gift-comedy-giantbakso-shockwave',
    'gift-comedy-corgi-dust',
    'gift-comedy-chili-ring',
    'gift-coffee-speedlines',
    'gift-premium-cannons',
    'gift-premium-galaxy-aurora'
  ]) {
    assert.ok(names.has(expected), `Properti 3D Galaxy-Grade hilang: ${expected}`)
  }

  weather.dispose()
  comedy.dispose()
  premium.dispose()
  baseFx.dispose()
})
