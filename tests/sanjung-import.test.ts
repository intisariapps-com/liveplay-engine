import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {bannedEntriesForRetry} from '../apps/dashboard/components/sanjung-import.ts'
import {DatabaseSync} from 'node:sqlite'
import {createDialogueStore, isSafeDialogueText} from '../games/warung-bakso/dialogue-store.ts'
import {createDialogueEngine} from '../games/warung-bakso/dialogue-engine.ts'

test('izin kata terlarang hanya mengirim ulang entri yang diblokir', () => {
  const entries = [{id: 'ok'}, {id: 'banned'}, {id: 'duplicate'}]
  assert.deepEqual(bannedEntriesForRetry(entries, [
    {id: 'banned', reason: 'Mengandung kata terlarang "pelit"'},
    {id: 'duplicate', reason: 'ID sudah ada di database'}
  ]), [{id: 'banned'}])
})

test('izin kata terlarang tersimpan dan kalimat Warung Bakso dapat diputar', () => {
  const db = new DatabaseSync(':memory:')
  try {
    const store = createDialogueStore(db)
    store.clearAll()
    const entry = {id: 'approved_pelit', category: 'RANDOM_EVENT' as const, subIntent: 'ai_pack', template: 'Kerupuknya jangan pelit, {name}!', weight: 10}
    assert.throws(() => store.addCustom(entry), /kata terlarang/i)
    store.addCustom(entry, {allowBanned: true})
    assert.equal(store.list('RANDOM_EVENT')[0]?.allowBanned, true)
    assert.equal(isSafeDialogueText('Kerupuknya jangan pelit, Budi!'), false)
    assert.equal(createDialogueEngine(store).next('RANDOM_EVENT', {name: 'Budi'})?.text, 'Kerupuknya jangan pelit, Budi!')
  } finally {
    db.close()
  }
})

test('database dialog lama mendapat kolom izin tanpa menghapus entri', () => {
  const db = new DatabaseSync(':memory:')
  try {
    db.exec(`CREATE TABLE dialogue_entries (
      game_id TEXT NOT NULL, id TEXT NOT NULL, category TEXT NOT NULL,
      sub_intent TEXT NOT NULL, speaker TEXT NOT NULL, tone TEXT NOT NULL,
      room_band TEXT NOT NULL, template TEXT NOT NULL, reply_template TEXT,
      weight INTEGER NOT NULL, cooldown_sec INTEGER NOT NULL,
      enabled INTEGER NOT NULL, source TEXT NOT NULL,
      PRIMARY KEY (game_id, id)
    )`)
    db.prepare(`INSERT INTO dialogue_entries
      (game_id,id,category,sub_intent,speaker,tone,room_band,template,weight,cooldown_sec,enabled,source)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)`).run('warung-bakso', 'old_custom', 'RANDOM_EVENT', 'old', 'chef', 'warm', 'any', 'Halo {name}!', 10, 180, 1, 'custom')
    const store = createDialogueStore(db)
    assert.equal(store.list('RANDOM_EVENT').find(row => row.id === 'old_custom')?.allowBanned, false)
    assert.equal(db.prepare('SELECT allow_banned FROM dialogue_entries WHERE id=?').get('old_custom')?.allow_banned, 0)
  } finally {
    db.close()
  }
})

test('konfirmasi Dashboard memakai dialog bersama yang dapat diakses, bukan popup browser', () => {
  const bank = readFileSync('apps/dashboard/components/sanjung-bank-io.tsx', 'utf8')
  const database = readFileSync('apps/dashboard/database-panel.tsx', 'utf8')
  const dialog = readFileSync('apps/dashboard/components/dashboard-confirm-dialog.tsx', 'utf8')
  assert.doesNotMatch(bank, /window\.(?:alert|confirm|prompt)\s*\(/)
  assert.doesNotMatch(database, /window\.(?:alert|confirm|prompt)\s*\(/)
  assert.match(bank, /<DashboardConfirmDialog\b/)
  assert.match(database, /<DashboardConfirmDialog\b/)
  assert.match(dialog, /role="alertdialog"/)
  assert.match(dialog, /aria-modal="true"/)
  assert.match(dialog, /aria-labelledby=/)
})

test('izin kata terlarang mempertahankan pilihan replaceSeed saat retry impor', () => {
  const bank = readFileSync('apps/dashboard/components/sanjung-bank-io.tsx', 'utf8')
  assert.match(bank, /kind: 'allow-banned';[^\n]*replaceSeed: boolean/)
  assert.match(bank, /entries: pending\.entries, allowBanned: true, replaceSeed: pending\.replaceSeed/)
})
