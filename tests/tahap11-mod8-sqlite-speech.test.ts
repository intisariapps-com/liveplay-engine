import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {createDialogueStore,isSafeDialogueText} from '../games/warung-bakso/dialogue-store.ts'
import {dialogueCategories, seedDialogueEntries} from '../games/warung-bakso/dialogue-seed.ts'
import {isFypSafePaymentText} from '../games/warung-bakso/payment-policy.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

const MOD8_CATS = ['PAY_HONEST', 'DINE_AND_DASH', 'DASH_RESCUE', 'BURONAN_RETURN', 'BURONAN_REDEEM'] as const

function advanceToEating(game: ReturnType<typeof restaurant>, userId: string, username: string) {
  game.onEvent({id: `ord-${userId}`, source: 'simulator', timestamp: Date.now(), type: 'COMMENT', user: {id: userId, username}, data: {message: '1'}})
  for (let i = 0; i < 60; i++) {
    game.tick?.(500)
    const c = game.snapshot().customers.find(x => x.id === userId)
    if (c?.phase === 'EATING') return c
  }
  return game.snapshot().customers.find(x => x.id === userId)
}

test('Tahap 11: 5 kategori Modul 8 terdaftar di dialogueCategories, ter-seed ke SQLite & 100% FYP-Safe', () => {
  for (const cat of MOD8_CATS) {
    assert.ok((dialogueCategories as readonly string[]).includes(cat), `Kategori ${cat} wajib terdaftar di dialogueCategories`)
    const seeds = seedDialogueEntries.filter(e => e.category === cat)
    assert.ok(seeds.length >= (cat==='PAY_HONEST'?100:3), `Kategori ${cat} wajib memiliki bank yang cukup`)
    if(cat==='PAY_HONEST'){
      assert.ok(new Set(seeds.map(s=>s.template)).size>=100,'Ucapan bayar harus terdiri dari 100 kalimat berbeda')
      assert.ok(seeds.every(s=>isSafeDialogueText(s.template.replace('{name}','N'.repeat(14)))),'Semua ucapan bayar harus lolos batas TTS 78 karakter')
    }
    for (const s of seeds) {
      assert.equal(isFypSafePaymentText(s.template), true, `Kalimat ${s.id} wajib FYP-Safe`)
    }
  }
  const db = new DatabaseSync(':memory:')
  try {
    const store = createDialogueStore(db)
    for (const cat of MOD8_CATS) {
      assert.ok(store.list(cat).length >= 3, `SQLite dialogue_entries wajib memiliki >=3 entri kategori ${cat}`)
    }
    assert.ok(store.list('PAY_HONEST').filter(row=>row.source==='seed').length>=100,'Bank SQLite harus memuat 100+ seed ucapan bayar')
  } finally {
    db.close()
  }
})

test('Tahap 11: Warung Bakso memicu ucapan SQLite PAY_HONEST & DINE_AND_DASH saat pelanggan bayar atau kabur', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const store = createDialogueStore(db)
    const game = restaurant({...defaults, v5Dialogue: true, npcCount: 0, autoCleanSec: 0}, undefined, undefined, 'simulator', store)
    const eater1 = advanceToEating(game, 'u1', 'Budi')
    assert.equal(eater1?.phase, 'EATING')
    game.onEvent({id: 'e2', source: 'simulator', timestamp: Date.now(), type: 'COMMENT', user: {id: 'u1', username: 'Budi'}, data: {message: 'keluar'}})
    const snap1 = game.snapshot()
    assert.equal(snap1.customers.find(c => c.id === 'u1')?.phase, 'DINE_AND_DASH')
    assert.equal(snap1.dialogue?.category, 'DINE_AND_DASH', 'Ucapan kabur wajib datang dari kategori SQLite DINE_AND_DASH')
    assert.ok((snap1.dialogue?.id ?? 0) > 0, 'Ucapan wajib membawa id aktif dari SQLite')

    const game2 = restaurant({...defaults, v5Dialogue: true, npcCount: 0, autoCleanSec: 0}, undefined, undefined, 'simulator', store)
    const eater2 = advanceToEating(game2, 'u2', 'Siti')
    assert.equal(eater2?.phase, 'EATING')
    game2.onEvent({id: 'e3', source: 'simulator', timestamp: Date.now(), type: 'COMMENT', user: {id: 'u2', username: 'Siti'}, data: {message: 'bayar'}})
    const snap2 = game2.snapshot()
    assert.equal(snap2.customers.find(c => c.id === 'u2')?.phase, 'WALK_TO_CHEF')
    game2.tick?.(2000)
    assert.equal(game2.snapshot().customers.find(c => c.id === 'u2')?.phase, 'PAYING')
    assert.equal(game2.snapshot().dialogue?.category, 'PAY_HONEST', 'Ucapan bayar wajib datang dari kategori SQLite PAY_HONEST')
  } finally {
    db.close()
  }
})
