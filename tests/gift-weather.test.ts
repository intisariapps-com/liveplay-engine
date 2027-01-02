import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {createGiftWeather, weatherOverrideForGift} from '../apps/renderer-warung-bakso/gift-weather.ts'
import {chefStation} from '../apps/renderer-warung-bakso/chef.ts'

test('V3-6 weatherOverrideForGift memetakan Petir, Jari Hati, Donat Topan ke cuaca sementara dan pulih saat selesai', () => {
  assert.equal(weatherOverrideForGift('lightning', 'warung'), 'petir')
  assert.equal(weatherOverrideForGift('nightparty', 'pagi'), 'malam')
  assert.equal(weatherOverrideForGift('tornado', 'warung'), 'angin')
  assert.equal(weatherOverrideForGift('snow', 'warung'), 'warung')
  assert.equal(weatherOverrideForGift(undefined, 'pagi'), 'pagi')
})

test('V3-6 empat aksi cuaca menampilkan objek berbeda, terbatas, dan bersih saat selesai atau dispose', () => {
  const scene = new T.Scene()
  const fx = createGiftWeather(scene)

  const bolt = scene.getObjectByName('gift-weather-lightning')!
  const snow = scene.getObjectByName('gift-weather-snow')!
  const hearts = scene.getObjectByName('gift-weather-hearts')!
  const tornado = scene.getObjectByName('gift-weather-tornado')!
  assert.ok(bolt && snow && hearts && tornado)

  fx.update('lightning')
  fx.step(0.5)
  assert.equal(bolt.visible, true)
  assert.equal(snow.visible, false)
  assert.equal(hearts.visible, false)
  assert.equal(tornado.visible, false)

  fx.update('snow')
  fx.step(1)
  assert.equal(bolt.visible, false)
  assert.equal(snow.visible, true)

  fx.update('nightparty')
  fx.step(1.5)
  assert.equal(snow.visible, false)
  assert.equal(hearts.visible, true)

  fx.update('tornado')
  fx.step(2)
  assert.equal(hearts.visible, false)
  assert.equal(tornado.visible, true)

  fx.update(null)
  assert.equal(bolt.visible, false)
  assert.equal(snow.visible, false)
  assert.equal(hearts.visible, false)
  assert.equal(tornado.visible, false)

  fx.dispose()
  assert.equal(scene.children.length, 0)
})

test('V3-6 reaksi koki berbeda untuk cuaca ekstrem dan pulih saat selesai', () => {
  const station = chefStation()
  station.pose(undefined, 0, 2, null, null)
  const idle = station.chef.position.clone()

  station.pose(undefined, 0, 2, null, 'rain', 'lightning')
  const shocked = station.chef.position.clone()
  assert.notDeepEqual(shocked.toArray(), idle.toArray())

  station.pose(undefined, 0, 2, null, 'rain', 'snow')
  const shiver = station.chef.position.clone()
  assert.notDeepEqual(shiver.toArray(), idle.toArray())
  assert.notDeepEqual(shiver.toArray(), shocked.toArray())

  station.pose(undefined, 0, 2, null, null, null)
  assert.deepEqual(station.chef.position.toArray(), idle.toArray())
})

test('Phase C cuaca mendukung lantern Jari Hati, funnel Donat Topan, dan screen flash petir aman', () => {
  const scene = new T.Scene()
  let removed = false
  const appended: {className: string; style: {opacity: string}; remove: () => void}[] = []
  const prevDoc = (globalThis as {document?: unknown}).document
  ;(globalThis as {document?: unknown}).document = {
    createElement: () => ({
      className: '',
      style: {opacity: ''},
      remove() { removed = true }
    })
  }
  const fakeStage = {append(el: (typeof appended)[number]) { appended.push(el) }} as unknown as HTMLElement
  try {
    const fx = createGiftWeather(scene, fakeStage)
    const lanterns = scene.getObjectByName('gift-weather-lanterns')!
    const funnel = scene.getObjectByName('gift-weather-funnel')!
    assert.ok(lanterns && funnel)

    fx.update('lightning')
    fx.step(0.3)
    assert.equal(appended.length, 1)
    assert.equal(appended[0].className, 'weather-flash')
    assert.ok(Number(appended[0].style.opacity) <= 0.35, 'flash petir harus terbatas <= 0.35')

    fx.update('nightparty')
    fx.step(0.6)
    assert.equal(lanterns.visible, true)
    assert.equal(appended[0].style.opacity, '0')

    fx.update('tornado')
    fx.step(0.9)
    assert.equal(lanterns.visible, false)
    assert.equal(funnel.visible, true)

    fx.dispose()
    assert.equal(scene.children.length, 0)
    assert.equal(removed, true)
  } finally {
    if (prevDoc === undefined) delete (globalThis as {document?: unknown}).document
    else (globalThis as {document?: unknown}).document = prevDoc
  }
})
