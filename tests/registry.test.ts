import assert from 'node:assert/strict'
import test from 'node:test'
import {DEFAULT_GAME_ID, createGameRegistry, getGame, isValidGameId, listGames} from '../games/registry.ts'

test('registry bawaan memuat warung-bakso sebagai DEFAULT_GAME_ID dengan metadata lengkap', () => {
  assert.equal(DEFAULT_GAME_ID, 'warung-bakso')
  assert.equal(isValidGameId('warung-bakso'), true)
  assert.equal(isValidGameId('game-2'), true)
  assert.equal(isValidGameId('Warung_Bakso'), false)
  assert.equal(isValidGameId('../secret'), false)

  const entry = getGame('warung-bakso')
  assert.ok(entry)
  assert.equal(entry.gameId, 'warung-bakso')
  assert.equal(entry.title, 'Warung Bakso Nusantara')
  assert.equal(entry.isPreset(entry.defaultPreset), true)
  assert.equal(entry.isLiveRules({cooldown: 5}), true)

  const plugin = entry.create(entry.defaultPreset)
  assert.ok(Array.isArray((plugin.snapshot() as {customers: unknown[]}).customers))

  const games = listGames()
  assert.ok(games.some(g => g.gameId === 'warung-bakso' && g.title === 'Warung Bakso Nusantara'))
  assert.equal(getGame('game-tidak-ada'), undefined)
})

test('createGameRegistry mendukung pendaftaran lebih dari satu game dengan ID terisolasi', () => {
  const reg = createGameRegistry([
    getGame('warung-bakso')!,
    {
      gameId: 'kafe-kopi',
      title: 'Kafe Kopi Nusantara',
      defaultPreset: {limit: 10},
      isPreset: (v): v is {limit: number} =>
        Boolean(v && typeof v === 'object' && typeof (v as {limit?: unknown}).limit === 'number'),
      isLiveRules: () => false,
      create: preset => ({
        onEvent: () => 'accepted',
        snapshot: () => ({cupLimit: (preset as {limit: number}).limit})
      })
    }
  ])

  assert.deepEqual(reg.listGames(), [
    {gameId: 'warung-bakso', title: 'Warung Bakso Nusantara', version: '4.1.1'},
    {gameId: 'kafe-kopi', title: 'Kafe Kopi Nusantara'}
  ])
  const second = reg.getGame('kafe-kopi')
  assert.ok(second)
  assert.deepEqual(second.create({limit: 12}).snapshot(), {cupLimit: 12})
})
