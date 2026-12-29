import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {parseDebtCommand, parseMenuNumber} from '../games/warung-bakso/phrases.ts'
import {createDialogueStore, isSafeDialogueText} from '../games/warung-bakso/dialogue-store.ts'
import {createDialogueEngine} from '../games/warung-bakso/dialogue-engine.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

test('S27/WB-MENU: parseMenuNumber memetakan angka 1..6 ke pesanan, bersih, dan joget', () => {
  assert.deepEqual(parseMenuNumber('1'), {kind: 'order', variant: undefined})
  assert.deepEqual(parseMenuNumber('2'), {kind: 'order', variant: 'spicy'})
  assert.deepEqual(parseMenuNumber('3'), {kind: 'order', variant: 'jumbo'})
  assert.deepEqual(parseMenuNumber('4'), {kind: 'order', variant: 'jumbo'})
  assert.deepEqual(parseMenuNumber('5'), {kind: 'clean'})
  assert.deepEqual(parseMenuNumber('6'), {kind: 'emote', emote: 'dance'})
  assert.equal(parseMenuNumber('7'), undefined)
  assert.equal(parseMenuNumber('bakso 2'), undefined)
})

test('S27/WB-NGUTANG: parseDebtCommand menangkap variasi hutang/ngutang/kasbon dengan akurat', () => {
  assert.equal(parseDebtCommand('ngutang dulu bang'), true)
  assert.equal(parseDebtCommand('HUTANG'), true)
  assert.equal(parseDebtCommand('kasbon 1 porsi'), true)
  assert.equal(parseDebtCommand('bayar besok ya'), true)
  assert.equal(parseDebtCommand('bon dulu kak'), true)
  assert.equal(parseDebtCommand('mau bakso pedas'), false)
  assert.equal(parseDebtCommand('mantap banget'), false)
})

test('S27/WB-NGUTANG: database S.A.N.J.U.N.G. memuat seed CHAT_GIMMICK subIntent ngutang yang aman FYP & <=78 char', () => {
  const db = new DatabaseSync(':memory:')
  const store = createDialogueStore(db)
  const list = store.list('CHAT_GIMMICK').filter(e => e.subIntent === 'ngutang' && e.enabled)
  assert.ok(list.length >= 10, `Minimal 10 seed ngutang, aktual: ${list.length}`)
  const engine = createDialogueEngine(store)
  const seen = new Set<string>()
  for (let i = 0; i < 8; i++) {
    const pick = engine.next('CHAT_GIMMICK', {name: 'Raka'}, 'normal', 'comedy', 78, undefined, 'ngutang')
    assert.ok(pick, 'DialogueEngine wajib mengembalikan kalimat ngutang')
    assert.ok(isSafeDialogueText(pick.text), `Kalimat tidak aman/terlalu panjang: ${pick.text}`)
    seen.add(pick.text)
  }
  assert.ok(seen.size >= 6, `Variasi anti-repetisi minimal 6 unik dari 8 panggilan, aktual: ${seen.size}`)
})

test('S27/WB-MENU: restaurant() memproses menu angka 1..6 dan trigger NGUTANG dengan cooldown anti-spam', () => {
  const db = new DatabaseSync(':memory:')
  const store = createDialogueStore(db)
  const game = restaurant({...defaults, v5Dialogue: true, npcCount: 0}, undefined, undefined, 'simulator', store)

  // Angka 2 -> pesanan bakso pedas (spicy)
  game.onEvent({id: 'e1', source: 'simulator', timestamp: 1000, type: 'COMMENT', user: {id: 'raka', username: 'Raka'}, data: {message: '2'}})
  const s1 = game.snapshot()
  const cust = s1.customers.find(c => c.username === 'Raka')
  assert.ok(cust, 'Angka 2 harus memasukkan pelanggan ke antrean')
  assert.equal(cust.variant, 'spicy')

  // Trigger NGUTANG -> memicu dialogueNotice kategori CHAT_GIMMICK
  game.onEvent({id: 'e2', source: 'simulator', timestamp: 2000, type: 'COMMENT', user: {id: 'budi', username: 'Budi'}, data: {message: 'ngutang bang'}})
  const s2 = game.snapshot()
  assert.equal(s2.dialogue?.category, 'CHAT_GIMMICK')
  const firstId = s2.dialogue?.id

  // Spam NGUTANG 1 detik kemudian -> ditahan oleh cooldown 8 detik
  game.tick?.(1000)
  game.onEvent({id: 'e3', source: 'simulator', timestamp: 3000, type: 'COMMENT', user: {id: 'siti', username: 'Siti'}, data: {message: 'kasbon dong'}})
  assert.equal(game.snapshot().dialogue?.id, firstId, 'Cooldown NGUTANG harus menahan spam dalam < 8 detik')
})
