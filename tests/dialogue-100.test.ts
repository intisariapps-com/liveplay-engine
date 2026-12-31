import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {createDialogueStore} from '../games/warung-bakso/dialogue-store.ts'
import {createDialogueEngine} from '../games/warung-bakso/dialogue-engine.ts'
import {isSafeDialogueText} from '../games/warung-bakso/dialogue-store.ts'

test('setiap kategori S.A.N.J.U.N.G. memiliki sedikitnya 100 kalimat unik aktif di SQLite', () => {
  const store = createDialogueStore(new DatabaseSync(':memory:'))
  for (const category of store.categories) {
    const entries = store.list(category).filter(entry => entry.enabled)
    const unique = new Set(entries.map(entry => entry.template)).size
    assert.ok(unique >= 100, `${category}: ${unique} kalimat unik`)
    for (const tone of ['warm', 'flattery', 'comedy', 'hype']) {
      assert.ok(entries.filter(entry => entry.tone === tone).length >= 25, `${category}: tone ${tone} kurang dari 25`)
    }
    for (const entry of entries.filter(entry => entry.id.startsWith('variety_'))) {
      const rendered = entry.template.replace(/\{(\w+)\}/g, (_,slot:string) => 'X'.repeat(({name:14,rescuer:14,gift:20,menu:20,namesBatch:24}[slot as 'name'] ?? 10)))
      assert.ok(isSafeDialogueText(rendered), `${entry.id}: teks melewati batas atau filter`)
    }
  }
})

test('gaya koki memilih nada yang sesuai dari bank baru', () => {
  const store = createDialogueStore(new DatabaseSync(':memory:'))
  for (const tone of ['warm', 'flattery', 'comedy', 'hype'] as const) {
    const engine = createDialogueEngine(store, {random: () => 0.5})
    const result = engine.next('ORDER_ONE', {name: 'Rina'}, 'normal', tone)
    assert.ok(result)
    assert.equal(store.list('ORDER_ONE').find(entry => entry.id === result.entryId)?.tone, tone)
    const vip = engine.next('VIP_ACCESS', {name: 'Rina',seconds:30}, 'normal', tone, 78, undefined, 'opened')
    assert.ok(vip)
    assert.match(vip.text, /30/)
    assert.equal(store.list('VIP_ACCESS').find(entry => entry.id === vip.entryId)?.tone, tone)
  }
})
