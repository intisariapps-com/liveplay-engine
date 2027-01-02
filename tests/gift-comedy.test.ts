import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {createGiftComedy} from '../apps/renderer-warung-bakso/gift-comedy.ts'
import {chefStation} from '../apps/renderer-warung-bakso/chef.ts'

test('V3-7 empat aksi komedi menampilkan objek distinct, pulih ke posisi awal, dan bersih saat dispose', () => {
  const scene = new T.Scene()
  const fx = createGiftComedy(scene)

  const chili = scene.getObjectByName('gift-comedy-chili')!
  const giant = scene.getObjectByName('gift-comedy-giantbakso')!
  const antigrav = scene.getObjectByName('gift-comedy-antigrav')!
  const corgi = scene.getObjectByName('gift-comedy-corgi')!
  assert.ok(chili && giant && antigrav && corgi)

  fx.update('chili')
  fx.step(0.6)
  assert.equal(chili.visible, true)
  assert.equal(giant.visible, false)
  assert.equal(antigrav.visible, false)
  assert.equal(corgi.visible, false)

  fx.update('giantbakso')
  fx.step(1.1)
  assert.equal(chili.visible, false)
  assert.equal(giant.visible, true)

  fx.update('antigrav')
  fx.step(1.6)
  assert.equal(giant.visible, false)
  assert.equal(antigrav.visible, true)
  const floatY = antigrav.position.y
  assert.ok(floatY > 0.5, 'prop anti-gravitasi harus terangkat secara visual')

  fx.update('corgi')
  fx.step(0.2)
  const xStart = corgi.position.x
  fx.step(1.4)
  assert.equal(antigrav.visible, false)
  assert.equal(corgi.visible, true)
  assert.notEqual(corgi.position.x, xStart, 'corgi acara harus melintas')

  fx.update(null)
  assert.equal(chili.visible, false)
  assert.equal(giant.visible, false)
  assert.equal(antigrav.visible, false)
  assert.equal(corgi.visible, false)

  fx.dispose()
  assert.equal(scene.children.length, 0)
})

test('V3-7 reaksi koki berbeda untuk komedi (chili/antigrav) dan pulih saat selesai', () => {
  const station = chefStation()
  station.pose(undefined, 0, 2, null, null, null)
  const idle = station.chef.position.clone()

  station.pose(undefined, 0, 2, null, 'rain', 'chili')
  const spicy = station.chef.position.clone()
  assert.notDeepEqual(spicy.toArray(), idle.toArray())

  station.pose(undefined, 0, 2, null, 'rain', 'corgi')
  const chase = station.chef.position.clone()
  assert.notDeepEqual(chase.toArray(), idle.toArray())
  assert.notDeepEqual(chase.toArray(), spicy.toArray())

  station.pose(undefined, 0, 2, null, null, null)
  assert.deepEqual(station.chef.position.toArray(), idle.toArray())
})

test('Phase D komedi chaos: serpihan Bakso Jumbo, semburan api Cabai, cincin UFO, dan corgiX + kaki corgi', () => {
  const scene = new T.Scene()
  const fx = createGiftComedy(scene)

  const shards = scene.getObjectByName('gift-comedy-giantbakso-shards')!
  const flames = scene.getObjectByName('gift-comedy-chili-flames')!
  const ufo = scene.getObjectByName('gift-comedy-ufo')!
  const corgi = scene.getObjectByName('gift-comedy-corgi')!
  assert.ok(shards && flames && ufo && corgi)

  fx.update('chili')
  fx.step(0.6)
  assert.equal(flames.visible, true)

  fx.update('giantbakso')
  fx.step(0.2)
  fx.step(1.2)
  assert.equal(shards.visible, true, 'Bakso Jumbo harus memunculkan serpihan bola kecil saat mendarat')

  fx.update('antigrav')
  fx.step(0.8)
  assert.equal(ufo.visible, true)

  fx.update('corgi')
  fx.step(0.3)
  const x1 = fx.corgiX()
  fx.step(1.1)
  const x2 = fx.corgiX()
  assert.equal(typeof x1, 'number')
  assert.notEqual(x1, x2, 'corgiX harus bergerak untuk corgiTrack kamera')

  fx.dispose()
  assert.equal(scene.children.length, 0)
})
