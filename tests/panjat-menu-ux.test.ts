import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {PANJAT_GIFTS, panjatGiftDisplayAction, panjatGiftGroups} from '../games/panjat-pinang/gifts.ts'

test('P19 menu: seluruh 14 gift hanya muncul satu kali dalam kubu Bantu/Ganggu', () => {
  const groups = panjatGiftGroups()
  assert.equal(groups.helper.length, 6)
  assert.equal(groups.troll.length, 8)
  assert.deepEqual(new Set([...groups.helper, ...groups.troll].map(g => g.key)), new Set(PANJAT_GIFTS.map(g => g.key)))
})

test('P19 menu: label V3 mengikuti hasil sebenarnya, bukan janji efek legacy untuk gift kecil', () => {
  for (const key of ['rose', 'coffee', 'jarihati', 'petir', 'eskrim']) {
    const gift = PANJAT_GIFTS.find(g => g.key === key)!
    assert.match(panjatGiftDisplayAction(gift, 'v2-hype'), /dorong/i)
  }
  const parfum = PANJAT_GIFTS.find(g => g.key === 'parfum')!
  assert.match(panjatGiftDisplayAction(parfum, 'v2-hype'), /VIP/i)
  assert.match(panjatGiftDisplayAction(parfum, 'v1-legacy'), /VIP/i)
  const cabai = PANJAT_GIFTS.find(g => g.key === 'cabai')!
  assert.match(panjatGiftDisplayAction(cabai, 'v2-hype'), /pedas/i)
})

test('P19 menu: Dashboard mengutamakan kubu dan alat urutan tidak menduplikasi menu utama', () => {
  const ui = readFileSync(new URL('../apps/dashboard/games/panjat-pinang/workspace.tsx', import.meta.url), 'utf8')
  assert.match(ui, /Aksi gratis/)
  assert.match(ui, /Jalur VIP/)
  assert.match(ui, /panjatGiftGroups\(/)
  assert.match(ui, /<details[^>]*pp-test-sequence/)
  assert.doesNotMatch(ui, /PANJAT_V2_TIERS\.map/)
})

test('P19 menu: overlay punya antrean VIP dan reguler, grid padat hanya debug', () => {
  const hud = readFileSync(new URL('../apps/renderer-panjat/hud.ts', import.meta.url), 'utf8')
  const css = readFileSync(new URL('../apps/renderer-panjat/style.css', import.meta.url), 'utf8')
  assert.match(hud, /pp-q-lanes/)
  assert.match(hud, /Jalur VIP/)
  assert.match(hud, /Reguler/)
  assert.match(css, /\.pp-safe-fyp \.pp-gifts/)
  assert.match(css, /\.pp-q-lanes/)
})
