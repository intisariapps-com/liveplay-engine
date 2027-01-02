import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {createSkyProps} from '../apps/renderer-warung-bakso/sky-props.ts'

test('Phase 2 createSkyProps menampilkan awan 3D putih low-poly saat siang dan menyembunyikan bintang', () => {
  const scene = new T.Scene()
  const sky = createSkyProps(scene)

  sky.step(0.1, 'warung', null, 1.0)
  const clouds = scene.getObjectByName('sky-props-clouds')
  const stars = scene.getObjectByName('sky-props-stars')
  assert.ok(clouds, 'grup awan 3D harus ditambahkan ke scene')
  assert.ok(stars, 'mesh bintang 3D harus ditambahkan ke scene')
  assert.ok(clouds.children.length >= 3 && clouds.children.length <= 6, 'harus ada 3-6 gugus awan low-poly')
  assert.equal(clouds.visible, true, 'awan 3D harus tampil saat siang (warung)')
  assert.equal(stars.visible, false, 'bintang harus tersembunyi saat siang')

  const xBefore = clouds.children[0].position.x
  sky.step(0.5, 'warung', null, 2.0)
  assert.notEqual(clouds.children[0].position.x, xBefore, 'awan 3D harus melayang perlahan saat waktu berjalan')

  // Jeda (dt === 0) membekukan posisi awan
  const xFrozen = clouds.children[0].position.x
  sky.step(0, 'warung', null, 5.0)
  assert.equal(clouds.children[0].position.x, xFrozen, 'awan harus membeku saat dt === 0')

  sky.dispose()
  assert.equal(scene.getObjectByName('sky-props-clouds'), undefined, 'dispose harus membersihkan awan')
  assert.equal(scene.getObjectByName('sky-props-stars'), undefined, 'dispose harus membersihkan bintang')
})

test('Phase 2 createSkyProps menyalakan taburan bintang penuh saat malam atau gift Galaxy', () => {
  const scene = new T.Scene()
  const sky = createSkyProps(scene)

  sky.step(0.1, 'malam', null, 1.0)
  const clouds = scene.getObjectByName('sky-props-clouds')!
  const stars = scene.getObjectByName('sky-props-stars')!
  assert.equal(clouds.visible, false, 'awan siang disembunyikan saat malam')
  assert.equal(stars.visible, true, 'bintang penuh tampil saat malam')

  sky.step(0.1, 'warung', 'galaxy', 2.0)
  assert.equal(stars.visible, true, 'bintang penuh tetap tampil saat gift Galaxy')
  assert.equal(clouds.visible, false, 'awan siang disembunyikan saat gift Galaxy')

  sky.dispose()
})
