import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {defaults, isLiveRules, isPreset} from '../games/warung-bakso/preset.ts'
import {restaurant} from '../games/warung-bakso/play.ts'

test('P0.4 preset & liveRules Warung Bakso mendukung menuStyle (book | ticker-compact | minimal-fyp) tanpa reset', () => {
  assert.equal((defaults as {menuStyle?: string}).menuStyle, 'book')
  assert.equal(isPreset({...defaults, menuStyle: 'ticker-compact'}), true)
  assert.equal(isPreset({...defaults, menuStyle: 'minimal-fyp'}), true)
  assert.equal(isPreset({...defaults, menuStyle: 'invalid-style'}), false)
  assert.equal(isLiveRules({menuStyle: 'minimal-fyp'}), true)

  const game = restaurant(defaults)
  assert.equal((game.snapshot() as {menuStyle?: string}).menuStyle, 'book')
  assert.equal(game.configure?.({menuStyle: 'ticker-compact'}), true)
  assert.equal((game.snapshot() as {menuStyle?: string}).menuStyle, 'ticker-compact')
  assert.equal(game.configure?.({menuStyle: 'minimal-fyp'}), true)
  assert.equal((game.snapshot() as {menuStyle?: string}).menuStyle, 'minimal-fyp')
})

test('P0.4 audit-interactions.mjs menyertakan Anti-Static Gate untuk warung-bakso', () => {
  const src = readFileSync(new URL('../scripts/audit-interactions.mjs', import.meta.url), 'utf8')
  assert.match(src, /record\(report\.warungBakso,\s*'Anti-Static Gate \(3D Diff \+ FYP-Safe HUD\)'/)
})
