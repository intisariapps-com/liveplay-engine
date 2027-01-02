import {test} from 'node:test'
import assert from 'node:assert/strict'
import * as T from 'three'
import {createWeather, weatherMotion} from '../apps/renderer-warung-bakso/weather.ts'

function fakeStage() {
  return {style: {background: ''}} as unknown as HTMLElement
}

function matrixSignature(mesh: T.InstancedMesh): number[] {
  const out: number[] = []
  const m = new T.Matrix4()
  for (let i = 0; i < mesh.count; i++) {
    mesh.getMatrixAt(i, m)
    for (const v of m.elements) out.push(Math.round(v * 1000) / 1000)
  }
  return out
}

test('weatherMotion menghasilkan variasi terukur saat hujan dan petir', () => {
  const h1 = weatherMotion('hujan', 0.2)
  const h2 = weatherMotion('hujan', 3.4)
  assert.ok(h1.rainIntensity > 0 && h1.rainIntensity <= 1)
  assert.ok(h2.rainIntensity > 0 && h2.rainIntensity <= 1)
  assert.notEqual(h1.rainIntensity, h2.rainIntensity)
  assert.notEqual(h1.rainSpeed, h2.rainSpeed)
  assert.notEqual(h1.ripplePhase, h2.ripplePhase)

  const p1 = weatherMotion('petir', 0.5)
  const p2 = weatherMotion('petir', 2.8)
  assert.notEqual(p1.rainIntensity, p2.rainIntensity)
  assert.equal(p1.fireflyCount, 0)
})

test('weatherMotion menghasilkan variasi pendar hangat dan kunang-kunang saat malam', () => {
  const m1 = weatherMotion('malam', 0.4)
  const m2 = weatherMotion('malam', 2.1)
  assert.ok(m1.lampGlow > 0.8 && m1.lampGlow < 1.3)
  assert.notEqual(m1.lampGlow, m2.lampGlow)
  assert.ok(m1.fireflyCount > 0)

  const siang = weatherMotion('warung', 1.5)
  assert.equal(siang.lampGlow, 0)
  assert.equal(siang.fireflyCount, 0)
  assert.equal(siang.rainIntensity, 0)
})

test('createWeather membatasi objek Three.js dan mengelola visibilitas hujan serta malam', () => {
  const scene3d = new T.Scene()
  const sun = new T.DirectionalLight(0xffffff, 1)
  const hemi = new T.HemisphereLight(0xffffff, 0x444444, 1)
  const weather = createWeather(scene3d, fakeStage(), sun, hemi)

  // Jumlah child yang ditambahkan ke scene3d harus terbatas dan tidak bertambah saat step berulang
  const initialChildren = scene3d.children.length
  assert.ok(initialChildren >= 3 && initialChildren <= 5)

  weather.step(0.05, 'hujan', 1.0)
  assert.equal(weather.drops.visible, true)
  assert.equal(weather.ripples.visible, true)
  assert.equal(weather.fireflies.visible, false)
  assert.equal(scene3d.children.length, initialChildren)

  weather.step(0.05, 'malam', 2.0)
  assert.equal(weather.drops.visible, false)
  assert.equal(weather.ripples.visible, false)
  assert.equal(weather.fireflies.visible, true)
  assert.equal(scene3d.children.length, initialChildren)

  weather.step(0.05, 'warung', 3.0)
  assert.equal(weather.drops.visible, false)
  assert.equal(weather.ripples.visible, false)
  assert.equal(weather.fireflies.visible, false)
})

test('animasi hujan dan malam berubah saat advance > 0 dan berhenti total saat advance === 0', () => {
  const scene3d = new T.Scene()
  const sun = new T.DirectionalLight(0xffffff, 1)
  const hemi = new T.HemisphereLight(0xffffff, 0x444444, 1)
  const weather = createWeather(scene3d, fakeStage(), sun, hemi)

  // Saat hujan berjalan (advance > 0)
  const mRain1 = weather.step(0.05, 'hujan', 1.0)
  const drops1 = matrixSignature(weather.drops)
  const ripples1 = matrixSignature(weather.ripples)

  const mRain2 = weather.step(0.05, 'hujan', 2.2)
  const drops2 = matrixSignature(weather.drops)
  const ripples2 = matrixSignature(weather.ripples)

  assert.notDeepEqual(drops1, drops2)
  assert.notDeepEqual(ripples1, ripples2)
  assert.notDeepEqual(mRain1, mRain2)

  // Saat jeda atau koneksi putus (advance === 0): semua harus membeku total
  const mPaused1 = weather.step(0, 'hujan', 2.2)
  const dropsPaused1 = matrixSignature(weather.drops)
  const ripplesPaused1 = matrixSignature(weather.ripples)
  const sunPaused1 = sun.intensity

  const mPaused2 = weather.step(0, 'hujan', 9.5)
  assert.deepEqual(mPaused1, mPaused2)
  assert.deepEqual(matrixSignature(weather.drops), dropsPaused1)
  assert.deepEqual(matrixSignature(weather.ripples), ripplesPaused1)
  assert.equal(sun.intensity, sunPaused1)

  // Saat malam berjalan (advance > 0) lalu berhenti (advance === 0)
  weather.step(0.1, 'malam', 1.0)
  const fire1 = matrixSignature(weather.fireflies)
  const sunNight1 = sun.intensity

  weather.step(0.1, 'malam', 2.5)
  const fire2 = matrixSignature(weather.fireflies)
  assert.notDeepEqual(fire1, fire2)
  assert.notEqual(sunNight1, sun.intensity)

  const sunNightPaused = sun.intensity
  const firePaused = matrixSignature(weather.fireflies)
  weather.step(0, 'malam', 7.5)
  assert.deepEqual(matrixSignature(weather.fireflies), firePaused)
  assert.equal(sun.intensity, sunNightPaused)
})
