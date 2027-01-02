import assert from 'node:assert/strict'
import test from 'node:test'
import {createNaraHost, setNaraPose} from '../apps/renderer-panggung-tanya/host.ts'

test('host Nara adalah objek 3D dengan sambungan tubuh dan bagian wajah terpisah', () => {
  const host = createNaraHost()
  assert.equal(host.root.isObject3D, true)
  for (const name of ['nara-head', 'nara-left-shoulder', 'nara-right-shoulder', 'nara-left-elbow', 'nara-right-elbow', 'nara-mouth']) {
    assert.ok(host.root.getObjectByName(name), `${name} harus tersedia untuk animasi`)
  }
})

test('pose bicara menggerakkan mulut dan tangan; pose lain mereset mulut', () => {
  const host = createNaraHost()
  setNaraPose(host, 'speak', 0.5, 1)
  assert.ok(host.mouth.scale.y > 0.035 && host.mouth.scale.y < 0.12)
  assert.notEqual(host.rightShoulder.rotation.z, 0)
  setNaraPose(host, 'listen', 0.5)
  assert.equal(host.mouth.scale.y, 0.035)
  assert.notEqual(host.head.rotation.z, 0)
})

test('animasi idle terus bergerak dan input audio tidak valid tetap aman', () => {
  const host = createNaraHost()
  setNaraPose(host, 'idle', 0)
  const first = host.root.position.y
  setNaraPose(host, 'idle', 0.6)
  assert.notEqual(host.root.position.y, first)
  setNaraPose(host, 'speak', 1, Number.NaN)
  assert.ok(Number.isFinite(host.mouth.scale.y))
})
