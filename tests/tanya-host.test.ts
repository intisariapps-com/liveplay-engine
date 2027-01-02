import assert from 'node:assert/strict'
import test from 'node:test'
import {createNaraHost, setNaraPose} from '../apps/renderer-panggung-tanya/host.ts'

test('host Nara adalah objek 3D dengan sambungan tubuh dan bagian wajah terpisah', () => {
  const host = createNaraHost()
  assert.equal(host.root.isObject3D, true)
  for (const name of [
    'nara-upper-body', 'nara-head', 'nara-left-shoulder', 'nara-right-shoulder',
    'nara-left-elbow', 'nara-right-elbow', 'nara-mouth', 'nara-left-eye-group', 'nara-right-eye-group'
  ]) {
    assert.ok(host.root.getObjectByName(name), `${name} harus tersedia untuk animasi`)
  }
})

test('pose bicara menggerakkan mulut dan tangan; pose lain mereset mulut', () => {
  const host = createNaraHost()
  setNaraPose(host, 'speak', 0.5, 1)
  assert.ok(host.mouth.scale.y > 0.035 && host.mouth.scale.y < 0.12)
  assert.notEqual(host.rightShoulder.rotation.z, 0)
  assert.notEqual(host.leftShoulder.rotation.x, 0)
  setNaraPose(host, 'listen', 0.5)
  assert.equal(host.mouth.scale.y, 0.035)
  assert.notEqual(host.head.rotation.z, 0)
})

test('animasi idle terus bergerak, kedip otomatis aktif, dan transisi antar pose halus', () => {
  const host = createNaraHost()
  setNaraPose(host, 'idle', 0)
  const first = host.root.position.y
  setNaraPose(host, 'idle', 0.6)
  assert.notEqual(host.root.position.y, first)

  // Cek kedip otomatis di sekitar t = 0.07s (puncak kedip siklus 3.6s)
  const leftEye = host.root.getObjectByName('nara-left-eye-group')!
  setNaraPose(host, 'idle', 0.07)
  assert.ok(leftEye.scale.y < 0.25, `mata harus mengedip di t=0.07s, dapat ${leftEye.scale.y}`)
  setNaraPose(host, 'idle', 1.2)
  assert.equal(leftEye.scale.y, 1)

  // Cek transisi damping halus saat dt berjalan maju (1/60 detik)
  setNaraPose(host, 'idle', 1.0)
  const startRz = host.rightShoulder.rotation.z
  setNaraPose(host, 'celebrate', 1.0 + 1 / 60)
  assert.ok(
    Math.abs(host.rightShoulder.rotation.z - startRz) > 0.01 &&
    Math.abs(host.rightShoulder.rotation.z) < 2.0,
    'transisi pose progresif harus teredam halus, tidak melompat instan'
  )

  setNaraPose(host, 'speak', 1, Number.NaN)
  assert.ok(Number.isFinite(host.mouth.scale.y))
})
