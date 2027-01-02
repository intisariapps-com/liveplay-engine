import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {createPanggungStage, getPanggungCameraPose} from '../apps/renderer-panggung-tanya/stage.ts'

test('latar Panggung Tanya memiliki panggung, layar pertanyaan, dan gerak suasana 3D', () => {
  const scene = new T.Scene()
  const stage = createPanggungStage(scene)
  assert.equal(stage.root.parent, scene)
  assert.ok(stage.root.getObjectByName('panggung-platform'))
  assert.ok(stage.root.getObjectByName('panggung-question-screen'))
  assert.ok(stage.root.getObjectByName('panggung-ambient-orb'))
  assert.ok(stage.root.getObjectByName('panggung-host-anchor'))
  assert.ok(stage.root.getObjectByName('classroom-wall-clock'))
  assert.ok(stage.root.getObjectByName('indonesia-map-frame'))
  assert.ok(stage.root.getObjectByName('question-chalkboard'))

  stage.update(0)
  const y = stage.ambientOrb.position.y
  const color = stage.keyLight.color.getHex()
  stage.update(1.2)
  assert.notEqual(stage.ambientOrb.position.y, y)
  stage.update(50)
  assert.notEqual(stage.keyLight.color.getHex(), color)
  stage.dispose()
  assert.equal(stage.root.parent, null)
})

test('kamera latar berpindah shot paling lambat setiap 14 detik', () => {
  assert.equal(getPanggungCameraPose(0).mode, 'wide')
  assert.equal(getPanggungCameraPose(14).mode, 'host')
  assert.equal(getPanggungCameraPose(28).mode, 'question')
  assert.equal(getPanggungCameraPose(42).mode, 'wide')
  for (const t of [0, 14, 28]) {
    const shot = getPanggungCameraPose(t)
    assert.ok(shot.position.every(Number.isFinite))
    assert.ok(shot.lookAt.every(Number.isFinite))
  }
})

test('layar pertanyaan tetap berada di dalam frame vertikal pada semua shot', () => {
  const camera = new T.PerspectiveCamera(42, 9 / 16, 0.1, 100)
  for (const t of [0, 14, 28]) {
    const shot = getPanggungCameraPose(t)
    camera.position.set(...shot.position)
    camera.lookAt(...shot.lookAt)
    camera.updateMatrixWorld()
    for (const x of [0.65 - 0.7, 0.65 + 0.7]) {
      const point = new T.Vector3(x, 2.15, -0.42).project(camera)
      assert.ok(point.x > -0.95 && point.x < 0.95, `${shot.mode}: tepi layar x=${point.x}`)
    }
  }
})
