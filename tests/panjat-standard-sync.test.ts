import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {parsePanjatChatCommand, parsePanjatCrowdEmote, parsePanjatWeatherVote} from '../games/panjat-pinang/phrases.ts'
import {createPanjatHypeTank} from '../games/panjat-pinang/hype-tank.ts'
import {pickPanjatCallHint} from '../apps/renderer-panjat/hud.ts'
import * as T from 'three'
import {createPanjatComedyProps} from '../apps/renderer-panjat/comedy-props.ts'
import {getGame} from '../games/registry.ts'

test('P19: angka tunggal 1–6 cocok dengan perintah gratis; angka campuran tidak terserap', () => {
  assert.equal(parsePanjatChatCommand('1'), 'pinang')
  assert.equal(parsePanjatChatCommand('2'), 'naik')
  assert.equal(parsePanjatChatCommand('3'), 'licin')
  assert.equal(parsePanjatChatCommand('4'), 'kapur')
  assert.equal(parsePanjatCrowdEmote('5'), 'dance')
  assert.equal(parsePanjatWeatherVote('6'), 'storm')
  for (const text of ['12', '123456', 'nomor 5', '08123456789']) {
    assert.equal(parsePanjatChatCommand(text), null)
    assert.equal(parsePanjatCrowdEmote(text), null)
    assert.equal(parsePanjatWeatherVote(text), null)
  }
  assert.match(pickPanjatCallHint(0, false, true), /1.*PINANG.*2.*NAIK.*3.*LICIN/)
})

test('P19: like kumulatif tidak hilang setelah milestone dan rollover wave', () => {
  assert.equal(getGame('panjat-pinang')?.version, '3.2.1')
  const tank = createPanjatHypeTank()
  tank.addLikes('A', 15)
  tank.addLikes('A', 20)
  tank.addLikes('A', 15)
  assert.equal(tank.snapshot().totalLikes, 50)
  assert.equal(tank.snapshot().likeCount, 0)
  tank.addLikes('B', 4)
  assert.equal(tank.snapshot().totalLikes, 54)
  assert.equal(tank.snapshot().likeCount, 4)
  tank.addGift('C', 200)
  tank.tick(6000)
  assert.equal(tank.snapshot().wave, 2)
  assert.equal(tank.snapshot().totalLikes, 54)
})

test('P19: HUD Panjat menghormati area aman ponsel dan punya debug safezone opsional', () => {
  const css = readFileSync(new URL('../apps/renderer-panjat/style.css', import.meta.url), 'utf8')
  const hud = readFileSync(new URL('../apps/renderer-panjat/hud.ts', import.meta.url), 'utf8')
  assert.match(css, /\.pp-phase\{[^}]*top:17%/)
  assert.match(css, /\.pp-hype-hud\{[^}]*left:6%;right:6%/)
  assert.match(css, /\.pp-queue\{[^}]*bottom:13%;right:6%/)
  assert.doesNotMatch(css, /\.pp-safe-fyp \.pp-oil\{top:24\.8%\}/)
  assert.match(hud, /get\('safezone'\) === '1'/)
})

test('P19: Jari Hati menampilkan lingkar kapur 3D yang berputar lalu hilang', () => {
  const scene = new T.Scene()
  const climber = new T.Group()
  scene.add(climber)
  const props = createPanjatComedyProps(scene, climber)
  const halo = props.climberAttach.getObjectByName('comedy-chalk-halo')
  assert.ok(halo)
  props.triggerGift('jarihati')
  props.step(0.5, 0.5)
  assert.equal(halo.visible, true)
  const rotation = halo.rotation.y
  props.step(1, 0.5)
  assert.notEqual(halo.rotation.y, rotation)
  props.step(5, 4)
  assert.equal(halo.visible, false)
  props.dispose()
})
