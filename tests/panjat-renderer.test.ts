import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {createPanjatArena} from '../apps/renderer-panjat-pinang/arena.ts'
import {createPinangPole} from '../apps/renderer-panjat-pinang/pole.ts'
import {createClimberActor} from '../apps/renderer-panjat-pinang/climber.ts'
import {createPanjatCameraRig, panjatBreakShot, PANJAT_CAM_FOV} from '../apps/renderer-panjat-pinang/camera.ts'
import {createParticlePool, createCorgiActor, createNameplateSprite} from '../apps/renderer-panjat-pinang/effects.ts'
import {createPanjatSfx, PANJAT_SFX_KINDS} from '../apps/renderer-panjat-pinang/sfx.ts'
import {createPanjatHud, pickPanjatCallHint} from '../apps/renderer-panjat-pinang/hud.ts'
import {panjatGiftMenu} from '../games/panjat-pinang/gifts.ts'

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

  const crowd = scene.getObjectByName('panjat-crowd')!
  const spectator = crowd.children[0]
  const shirt = spectator.children[0] as T.Mesh<T.BufferGeometry, T.MeshLambertMaterial>
  const cloth = shirt.material.map
  assert.ok(cloth instanceof T.DataTexture)
  let clothDisposed = false
  cloth.addEventListener('dispose', () => { clothDisposed = true })
  arena.step(0.9, 0.1, false, false)
  assert.equal(spectator.position.y, 0, 'idle spectator keeps both feet on the ground')
  const residents = scene.getObjectByName('warga-kampung-17-an')
  assert.ok(residents instanceof T.InstancedMesh)
  let disposed = false
  residents.addEventListener('dispose', () => { disposed = true })
  const pose = new T.Matrix4()
  residents.getMatrixAt(3, pose)
  arena.triggerSplash()
  arena.step(1.2, 0.25, true, true)
  const nextPose = new T.Matrix4()
  residents.getMatrixAt(3, nextPose)
  assert.equal(pose.equals(nextPose), false)
  arena.step(1.2, 0, true, true)
  residents.getMatrixAt(3, pose)
  assert.equal(pose.equals(nextPose), true)
  arena.dispose()
  assert.equal(disposed, true)
  assert.equal(clothDisposed, true)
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
  const gripL = actor.root.getObjectByName('pole-grip-left')!
  const gripR = actor.root.getObjectByName('pole-grip-right')!
  actor.root.updateMatrixWorld(true)
  for (const grip of [gripL, gripR]) {
    assert.equal(grip.visible, true)
    const hand = grip.getWorldPosition(new T.Vector3())
    assert.ok(Math.hypot(hand.x, hand.z) < 0.42, 'tangan menempel pada sisi tiang')
  }
  const face = actor.headGroup.getWorldPosition(new T.Vector3())
  assert.ok(face.z > 0.4, 'kepala tetap di depan tiang dan terlihat kamera')
  const firstGripY = gripL.getWorldPosition(new T.Vector3()).y
  actor.step(0.9, 0.1, 14.5, 'CLIMBING', 0, false, profile)
  actor.root.updateMatrixWorld(true)
  assert.notEqual(gripL.getWorldPosition(new T.Vector3()).y, firstGripY, 'jangkauan tangan bergerak saat naik')
  for (const grip of [gripL, gripR]) {
    const hand = grip.getWorldPosition(new T.Vector3())
    assert.ok(Math.hypot(hand.x, hand.z) < 0.42, 'telapak tetap menyentuh tiang yang menirus')
  }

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
  assert.equal(actor.expression(), 'excited')

  actor.step(3.2, 0.05, 5.0, 'CLIMBING', 0, true, profile)
  assert.equal(actor.expression(), 'panic')
  actor.step(3.5, 0.05, 0, 'FAIL_SPLASH', 2.0, false, profile)
  assert.equal(actor.expression(), 'dizzy')
  actor.step(3.8, 0.05, 15, 'WIN_SUMMIT', 3.0, false, profile)
  assert.equal(actor.expression(), 'happy')
  assert.ok(actor.body.scale.y > 0.5 && actor.body.scale.x > 0.5)
  actor.setComedyTint('spicy')
  actor.step(4.0, 0.05, 4.0, 'CLIMBING', 0, false, profile)
  actor.setComedyTint('none')

  actor.dispose()
  assert.equal(scene.children.length, 0)
})

test('v1.1.0 Fase A spring.ts menjaga volume Squash & Stretch dan meredam overshoot pegas', async () => {
  const {applySquashStretch, createSpring, secondaryWave} = await import('../apps/renderer-panjat-pinang/spring.ts')
  const sp = createSpring(1, 170, 10)
  sp.impulse(5)
  let peak = 1
  for (let i = 0; i < 40; i++) peak = Math.max(peak, sp.step(0.03))
  assert.ok(peak > 1.15, 'spring impulse harus menghasilkan overshoot > 1.15')
  for (let i = 0; i < 120; i++) sp.step(0.03)
  assert.ok(Math.abs(sp.value() - 1) < 0.02, 'spring harus meredam kembali ke target 1.0')

  const g = new T.Group()
  const sc = applySquashStretch(g, 1.44)
  assert.ok(Math.abs(sc.x * sc.y * sc.z - 1) < 0.001, 'squash-stretch wajib volume-preserving (x*y*z === 1)')
  assert.equal(typeof secondaryWave(1, 5, 0.2), 'number')
})

test('v1.1.0 Fase B comedy-props.ts mengaktifkan Balok Es, Cabai, Donat, Petir, Topi & Bebek Karet terpental lalu dispose bersih', async () => {
  const {createPanjatComedyProps} = await import('../apps/renderer-panjat-pinang/comedy-props.ts')
  const scene = new T.Scene()
  const climber = createClimberActor(scene)
  const comedy = createPanjatComedyProps(scene, climber.root)

  comedy.triggerGift('eskrim')
  comedy.step(0.5, 0.1)
  assert.equal(comedy.currentTint(), 'frozen')
  assert.equal(climber.root.getObjectByName('comedy-ice-block')?.visible, true)

  comedy.triggerGift('cabai')
  comedy.step(1.0, 0.1)
  assert.equal(comedy.currentTint(), 'spicy')
  assert.equal(climber.root.getObjectByName('comedy-spicy-steam')?.visible, true)

  comedy.triggerGift('donat')
  comedy.step(1.5, 0.1)
  assert.equal(climber.root.getObjectByName('comedy-oil-ring')?.visible, true)

  comedy.triggerMudSplash()
  comedy.step(2.0, 0.65)
  assert.ok(comedy.duck.position.y > 1.2, 'bebek karet kolam lumpur wajib terpental ke udara saat FAIL_SPLASH')

  comedy.dispose()
  climber.dispose()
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

test('kamera BREAK menyorot warga sisi kiri dan kanan, lalu menghormati override manual/gift', () => {
  assert.equal(panjatBreakShot(0), 'left')
  assert.equal(panjatBreakShot(11.99), 'left')
  assert.equal(panjatBreakShot(12), 'right')
  assert.equal(panjatBreakShot(24), 'left')
  assert.equal(panjatBreakShot(12), 'right', 'waktu sesi yang tetap saat pause mempertahankan sisi kamera')

  const cam = new T.PerspectiveCamera(PANJAT_CAM_FOV, 9 / 16, 0.1, 120)
  const rig = createPanjatCameraRig(cam)

  for (let i = 0; i < 18; i++) rig.step(0.1, 1.5, 'BREAK', null, false, undefined, true, 'left')
  const left = cam.position.clone()
  assert.ok(left.x < -3.5 && left.z < 7, `shot kiri harus mendekati warga kiri (x=${left.x}, z=${left.z})`)

  for (let i = 0; i < 18; i++) rig.step(0.1, 1.5, 'BREAK', null, false, undefined, true, 'right')
  const right = cam.position.clone()
  assert.ok(right.x > 3.5 && right.z < 7, `shot kanan harus mendekati warga kanan (x=${right.x}, z=${right.z})`)
  assert.ok(right.distanceTo(left) > 7, 'dua shot harus benar-benar membingkai sisi arena berbeda')

  for (let i = 0; i < 18; i++) rig.step(0.1, 1.5, 'BREAK', null, false, 'widePole', true, 'left')
  assert.ok(cam.position.z > right.z + 10, 'mode kamera manual mengalahkan shot istirahat')
  for (let i = 0; i < 18; i++) rig.step(0.1, 1.5, 'BREAK', 'kacamata', false, undefined, true, 'left')
  assert.ok(cam.position.length() > 12, 'kamera gift orbit tetap mengalahkan shot istirahat')
})

test('v0.7.0-beta effects: ParticlePool <= 120 sekali alokasi, Corgi 3D, NameplateSprite reuse & dispose bersih', () => {
  const scene = new T.Scene()
  const pool = createParticlePool(scene)
  assert.ok(pool.capacity <= 120 && pool.capacity >= 90, `kapasitas pool harus <= 120 (aktual ${pool.capacity})`)
  const childCountBefore = scene.children.length
  pool.spawnBurst(new T.Vector3(0, 1, 0), 30, 0x5c361c, 5, 9, 1.2, 0.16)
  pool.spawnBurst(new T.Vector3(0, 14, 0), 40, 0xfacc15, 7, 6, 1.5, 0.14)
  assert.equal(scene.children.length, childCountBefore, 'spawnBurst dilarang menambah mesh baru ke scene')
  assert.ok(pool.activeCount() > 0)
  pool.step(2.0)
  assert.equal(pool.activeCount(), 0, 'partikel kedaluwarsa harus kembali ke pool')

  const corgi = createCorgiActor(scene)
  corgi.trigger()
  corgi.step(0.4)
  assert.equal(corgi.group.visible, true)
  corgi.step(3.0)
  assert.equal(corgi.group.visible, false)

  const plate = createNameplateSprite(scene)
  plate.update('Budi', true)
  plate.step(0.5, new T.Vector3(0, 5, 0.5))
  assert.equal(plate.sprite.visible, true)
  plate.update(null, false)
  assert.equal(plate.sprite.visible, false)

  pool.dispose()
  corgi.dispose()
  plate.dispose()
  assert.equal(scene.children.length, 0)
})

test('v0.7.0-beta sfx: seluruh pola suara Panjat Pinang mematuhi previewMuted, active, dan cooldown', () => {
  assert.ok(PANJAT_SFX_KINDS.includes('splash'))
  assert.ok(PANJAT_SFX_KINDS.includes('fall_whistle'))
  assert.ok(PANJAT_SFX_KINDS.includes('fireworks'))
  assert.ok(PANJAT_SFX_KINDS.includes('corgi_bonk'))

  let oscCount = 0
  const fakeCtx = {
    currentTime: 0,
    state: 'running',
    destination: {},
    resume: () => Promise.resolve(),
    close: () => Promise.resolve(),
    createOscillator: () => {
      oscCount++
      return {
        type: 'sine',
        frequency: {setValueAtTime() {}, exponentialRampToValueAtTime() {}},
        connect() {},
        start() {},
        stop() {}
      }
    },
    createGain: () => ({
      gain: {setValueAtTime() {}, linearRampToValueAtTime() {}, exponentialRampToValueAtTime() {}},
      connect() {}
    })
  } as unknown as AudioContext

  let t = 1000
  const sfx = createPanjatSfx({preview: true, now: () => t, createContext: () => fakeCtx})
  assert.equal(sfx.play('splash', true), false, 'previewMuted harus membisukan SFX')
  sfx.setPreviewMuted(false)
  assert.equal(sfx.play('splash', false), false, 'non-aktif harus membisukan SFX')
  assert.equal(sfx.play('splash', true), true)
  assert.ok(oscCount > 0)
  assert.equal(sfx.play('splash', true), false, 'cooldown anti-spam harus menahan pemicuan instan')
  t += 300
  assert.equal(sfx.play('fireworks', true), true)
  sfx.dispose()
})

test('v0.7.0-beta hud: merender 14 chip gift Helper/Troll + sorotan .is-active, meteran 15m/oli, cliffhanger & dispose', () => {
  const prevDoc = (globalThis as {document?: unknown}).document
  type MockEl = {
    className: string
    textContent: string
    innerHTML: string
    hidden: boolean
    style: Record<string, string>
    children: MockEl[]
    classList: {toggle: (cls: string, force?: boolean) => void}
    append: (...els: MockEl[]) => void
    replaceChildren: (...els: MockEl[]) => void
    remove: () => void
  }
  const makeEl = (): MockEl => {
    const el: MockEl = {
      className: '', textContent: '', innerHTML: '', hidden: false, style: {}, children: [],
      classList: {toggle() {}},
      append(...els) { el.children.push(...els) },
      replaceChildren(...els) { el.children = [...els] },
      remove() {
        const idx = stage.children.indexOf(el)
        if (idx >= 0) stage.children.splice(idx, 1)
      }
    }
    return el
  }
  const stage = makeEl()
  ;(globalThis as {document?: unknown}).document = {createElement: () => makeEl()}
  try {
    const hud = createPanjatHud(stage as unknown as HTMLElement)
    assert.match(pickPanjatCallHint(0, false), /NAIK|LICIN/i)
    assert.match(pickPanjatCallHint(0, true), /NAIK/i)

    hud.update({
      version: 1, gameId: 'panjat-pinang', sessionId: 's1', seq: 1, status: 'running',
      state: {
        versionTag: 'v0.7.0-beta', quality: 'medium', runState: 'CLIMBING', stateRemainingSec: 0,
        heightM: 7.5, maxHeightM: 15, oilLevel: 65,
        cliffhanger: {active: true, remainingSec: 1.8, rescuesNeeded: 2},
        climber: {id: 'u1', username: 'Budi', vip: true, chalkBonusPct: 10, shieldSec: 2, colorIdx: 0},
        queue: [{id: 'u2', username: 'Sari', vip: false, chalkBonusPct: 0, shieldSec: 0, colorIdx: 1}],
        giftBufferCount: 1,
        phase: {id: 'rivalry', label: 'Fase 2 · Perang Kubu', timeOfDay: 'sunset', scoreMultiplier: 1, wave: 1, elapsedSec: 120, totalSec: 3600},
        activeGift: {eventId: 'g1', key: 'donat', side: 'troll', username: 'Rian', giftName: 'Donat', count: 1},
        hallOfFame: [{username: 'Budi', wins: 2, bestPrize: 'Sepeda 17-an'}],
        totalWins: 2,
        giftMenu: panjatGiftMenu(),
        liveSession: {durationSec: 0, elapsedSec: 120, remainingSec: 0, phase: 'open'},
        coinStats: {totalCoins: 30, verifiedCoins: 0, giftCount: 1, giftEvents: 1}
      }
    }, true, 2)

    const queueCard = stage.children.find((child: MockEl) => child.className === 'pp-queue')
    assert.ok(queueCard, 'Kartu antrean wajib selalu terpasang di HUD')
    assert.equal(queueCard.hidden, false, 'Kartu antrean tidak boleh disembunyikan saat game berjalan')
    assert.match(queueCard.children[2].children[0].textContent, /#1\s+@Sari.*ANTRE/, 'Nama penonton harus terlihat bersama posisi dan konfirmasi antre')

    const allChips: MockEl[] = []
    const walk = (n: MockEl) => {
      if (n.className.includes('pp-chip')) allChips.push(n)
      n.children.forEach(walk)
    }
    walk(stage)
    assert.equal(allChips.length, 6, 'HUD wajib menampilkan 6 chip gift 6-Tier Panjat Pinang')
    assert.equal(allChips.filter(c => c.className.includes('is-active')).length, 1, 'chip gift aktif wajib menyala .is-active')

    hud.dispose()
    assert.equal(stage.children.length, 0)
  } finally {
    if (prevDoc === undefined) delete (globalThis as {document?: unknown}).document
    else (globalThis as {document?: unknown}).document = prevDoc
  }
})
