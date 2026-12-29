import assert from 'node:assert/strict'
import test from 'node:test'
import {DatabaseSync} from 'node:sqlite'
import {createDialogueStore} from '../games/warung-bakso/dialogue-store.ts'
import {createDialogueEngine} from '../games/warung-bakso/dialogue-engine.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

const BANNED_FILLER = /yuk senyum dulu|temani kami lagi|panci menyapa|kalau berkenan|semoga harimu cerah/i

test('WB-DIALOG-V6: seed baru bebas filler pasif dan migrasi menonaktifkan seed filler lama', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const store = createDialogueStore(db)
    const activeIdleAndCta = [...store.list('IDLE_FUN'), ...store.list('SOFT_CTA')].filter(e => e.enabled)
    assert.ok(activeIdleAndCta.length > 0)
    for (const entry of activeIdleAndCta) {
      assert.doesNotMatch(entry.template, BANNED_FILLER, `${entry.id}: ${entry.template}`)
    }
    // Simulasikan seed lama tersimpan di DB & custom operator dengan teks serupa
    db.prepare("UPDATE dialogue_entries SET template='Panci menyapa, yuk senyum dulu!', enabled=1 WHERE game_id='warung-bakso' AND id='idle_fun_001' AND source='seed'").run()
    store.addCustom({id: 'custom_keep', category: 'IDLE_FUN', subIntent: 'custom', template: 'Panci menyapa khusus operator!', weight: 10})
    const reopened = createDialogueStore(db)
    assert.equal(reopened.list('IDLE_FUN').find(e => e.id === 'idle_fun_001')?.enabled, false)
    assert.equal(reopened.list('IDLE_FUN').find(e => e.id === 'custom_keep')?.enabled, true)
  } finally {
    db.close()
  }
})

test('WB-DIALOG-V6: token state-aware tersubstitusi dan kapitalisasi setelah ?/! diperbaiki', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const store = createDialogueStore(db)
    const engine = createDialogueEngine(store, {random: () => 0})
    const customId = 'v6_state_test'
    store.addCustom({
      id: customId,
      category: 'IDLE_FUN',
      subIntent: 'state_test',
      template: 'Suka kuah? ada {freeSeats} kursi dan {dirtyBowls} mangkuk, target {toMilestone}!',
      weight: 100
    })
    // Nonaktifkan yang lain supaya deterministik
    for (const e of store.list('IDLE_FUN')) store.setEnabled(e.id, e.id === customId)
    const res = engine.next('IDLE_FUN', {freeSeats: 3, dirtyBowls: 5, toMilestone: 4, namesBatch: 'Joko dan Eka', weatherNow: 'hujan', lastGuest: 'Rani'})
    assert.ok(res)
    assert.equal(res.text, 'Suka kuah? Ada 3 kursi dan 5 mangkuk, target 4!')
  } finally {
    db.close()
  }
})

test('WB-DIALOG-V6: ruang sepi menghasilkan ucapan state-aware dengan jeda bervariasi (non-metronom)', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const store = createDialogueStore(db)
    const game = restaurant({...defaults, v5Dialogue: true}, undefined, undefined, 'simulator', store)
    const seenAt: number[] = []
    let lastId = 0
    for (let t = 0; t < 180_000; t += 1000) {
      game.tick!(1000)
      const d = game.snapshot().dialogue
      if (d && d.id !== lastId) {
        lastId = d.id
        seenAt.push(t)
        assert.doesNotMatch(d.text, BANNED_FILLER, `filler muncul: ${d.text}`)
      }
    }
    assert.ok(seenAt.length >= 6, `ucapan sepi terlalu sedikit: ${seenAt.length}`)
    const gaps = seenAt.slice(1).map((at, i) => at - seenAt[i])
    for (const g of gaps) assert.ok(g >= 3500, `jeda terlalu rapat: ${g}ms`)
    assert.ok(new Set(gaps).size > 1, `jeda masih metronom seragam: ${gaps.join(',')}`)
  } finally {
    db.close()
  }
})
