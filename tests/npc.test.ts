import assert from 'node:assert/strict'
import test from 'node:test'
import {npcSpawner} from '../games/warung-bakso/npc.ts'
import {npcLabels} from '../games/warung-bakso/phrases.ts'

test('NPC pool memiliki minimal 24 nama pendek unik (<= 12 karakter)', () => {
  assert.ok(npcLabels.length >= 24, `expected >= 24 npcLabels, got ${npcLabels.length}`)
  const unique = new Set(npcLabels)
  assert.equal(unique.size, npcLabels.length)
  for (const name of npcLabels) {
    assert.ok(name.length > 0 && name.length <= 12, `invalid npc name length: "${name}"`)
  }
})

test('npcSpawner menghormati batas 0 (mati) dan maxNpc serta hindari duplikat aktif', () => {
  const spawner = npcSpawner(() => 0.25)
  assert.equal(spawner.tick(2000, false, 0, 0), undefined)
  assert.equal(spawner.tick(2000, false, 15, 15), undefined)

  const seen = new Set<string>()
  for (let i = 0; i < 15; i++) {
    const guest = spawner.tick(1500, false, i, 15, seen)
    assert.ok(guest, `guest ${i} should spawn`)
    assert.equal(guest.source, 'npc')
    assert.equal(guest.npc, true)
    assert.equal(seen.has(guest.username), false, `duplicate active NPC name: ${guest.username}`)
    seen.add(guest.username)
  }
  assert.equal(seen.size, 15)
})

test('npcSpawner mengacak nama sesuai fungsi random yang diberikan', () => {
  const picks = [0.0, 0.5, 0.99]
  let idx = 0
  const spawner = npcSpawner(() => picks[idx++ % picks.length])
  const a = spawner.tick(1500, false, 0, 15)
  const b = spawner.tick(1500, false, 1, 15)
  const c = spawner.tick(1500, false, 2, 15)
  assert.ok(a && b && c)
  assert.equal(new Set([a.username, b.username, c.username]).size, 3)
})
