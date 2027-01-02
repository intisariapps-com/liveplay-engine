import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import {createPanggungStage, getPanggungCameraPose} from '../apps/renderer-tanya/stage.ts'

test('latar Panggung Tanya memiliki panggung, layar pertanyaan, dan gerak suasana 3D', () => {
  const scene = new T.Scene()
  const stage = createPanggungStage(scene)
  assert.equal(stage.root.parent, scene)
  assert.ok(stage.root.getObjectByName('panggung-platform'))
  assert.ok(stage.root.getObjectByName('panggung-question-screen'))
  assert.ok(stage.root.getObjectByName('panggung-ambient-orb'))
  assert.ok(stage.root.getObjectByName('panggung-host-anchor'))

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
