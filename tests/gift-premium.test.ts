import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {createGiftPremium} from '../apps/renderer-warung-bakso/gift-premium.ts'
import {weatherOverrideForGift} from '../apps/renderer-warung-bakso/gift-weather.ts'
import {chefStation} from '../apps/renderer-warung-bakso/chef.ts'

test('V3-8 tiga aksi premium menampilkan prop distinct, override cuaca galaxy pulih, dan bersih saat dispose', () => {
  assert.equal(weatherOverrideForGift('galaxy', 'warung'), 'malam')
  assert.equal(weatherOverrideForGift(undefined, 'warung'), 'warung')

  const scene = new T.Scene()
  const fx = createGiftPremium(scene)

  const drone = scene.getObjectByName('gift-premium-drone')!
  const moneygun = scene.getObjectByName('gift-premium-moneygun')!
  const galaxy = scene.getObjectByName('gift-premium-galaxy')!
  assert.ok(drone && moneygun && galaxy)

  fx.update('drone')
  fx.step(0.5)
  const dPos1 = drone.position.clone()
  fx.step(1.2)
  assert.equal(drone.visible, true)
  assert.equal(moneygun.visible, false)
  assert.equal(galaxy.visible, false)
  assert.notDeepEqual(drone.position.toArray(), dPos1.toArray(), 'drone harus bergerak mengelilingi panggung')

  fx.update('moneygun')
  fx.step(1.5)
  assert.equal(drone.visible, false)
  assert.equal(moneygun.visible, true)
  assert.equal(galaxy.visible, false)

  fx.update('galaxy')
  fx.step(2.0)
  assert.equal(moneygun.visible, false)
  assert.equal(galaxy.visible, true)

  fx.update(null)
  assert.equal(drone.visible, false)
  assert.equal(moneygun.visible, false)
  assert.equal(galaxy.visible, false)

  fx.dispose()
  assert.equal(scene.children.length, 0)
})

test('V3-8 pose koki berbeda untuk drone, moneygun, galaxy dan pulih saat selesai', () => {
  const station = chefStation()
  station.pose(undefined, 0, 2, null, null, null)
  const idle = station.chef.position.clone()

  station.pose(undefined, 0, 2, null, 'rain', 'drone')
  const pDrone = station.chef.position.clone()
  assert.notDeepEqual(pDrone.toArray(), idle.toArray())

  station.pose(undefined, 0, 2, null, 'party', 'moneygun')
  const pMoney = station.chef.position.clone()
  assert.notDeepEqual(pMoney.toArray(), idle.toArray())
  assert.notDeepEqual(pMoney.toArray(), pDrone.toArray())

  station.pose(undefined, 0, 2, null, 'party', 'galaxy')
  const pGalaxy = station.chef.position.clone()
  assert.notDeepEqual(pGalaxy.toArray(), idle.toArray())

  station.pose(undefined, 0, 2, null, null, null)
  assert.deepEqual(station.chef.position.toArray(), idle.toArray())
})

test('Phase E premium memiliki hujan lembaran emas Money Gun dan bintang berkerlip Galaxy + cleanup dispose', () => {
  const scene = new T.Scene()
  const fx = createGiftPremium(scene)

  const bills = scene.getObjectByName('gift-premium-money-bills')!
  const stars = scene.getObjectByName('gift-premium-stars')!
  assert.ok(bills && stars)

  fx.update('moneygun')
  fx.step(0.7)
  assert.equal(bills.visible, true)
  assert.equal(stars.visible, false)

  fx.update('galaxy')
  fx.step(1.2)
  assert.equal(bills.visible, false)
  assert.equal(stars.visible, true)

  fx.update(null)
  assert.equal(bills.visible, false)
  assert.equal(stars.visible, false)

  fx.dispose()
  assert.equal(scene.children.length, 0)
})
