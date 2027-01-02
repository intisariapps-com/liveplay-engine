import assert from 'node:assert/strict'
import test from 'node:test'
import {readFileSync} from 'node:fs'
import {formatQueuePill, pickCallHint} from '../apps/renderer-warung-bakso/hud.ts'

test('P0.2 pickCallHint mengedukasi alur 2-langkah BAYAR vs KELUAR tanpa perlu queueS08', () => {
  const hints = [0, 6, 12, 18, 24].map(sec => pickCallHint(sec, false, false))
  assert.ok(hints.some(h => /BAYAR/i.test(h) && /KELUAR/i.test(h)), 'harus ada banner BAYAR vs KELUAR')
  assert.ok(hints.some(h => /1–4|1-4/i.test(h) && /BAKSO/i.test(h)), 'harus ada banner angka 1-4 / BAKSO')
})

test('P0.2 formatQueuePill menampilkan urutan #1-#3 pengantre nyata dan null saat kosong', () => {
  assert.equal(formatQueuePill([]), null)
  assert.equal(formatQueuePill([{id: 'npc1', username: 'Raka', phase: 'WAITING', npc: true}]), null)
  assert.equal(formatQueuePill([{id: 'u1', username: 'Sari', phase: 'EATING'}]), null)
  const pill = formatQueuePill([
    {id: 'u1', username: 'Raka', phase: 'ORDERING'},
    {id: 'u2', username: 'Sari', phase: 'WAITING'},
    {id: 'u3', username: 'Budi', phase: 'WALK_TO_QUEUE'},
    {id: 'u4', username: 'Dina', phase: 'SPAWN'}
  ])
  assert.equal(pill, '📋 Antre (4): #1 @Raka · #2 @Sari · #3 @Budi')
})

test('P0.2 Buku Menu & Dashboard Simulator menyertakan teks dan tombol BAYAR', () => {
  const menuSrc = readFileSync(new URL('../apps/renderer-warung-bakso/menu-book.ts', import.meta.url), 'utf8')
  assert.match(menuSrc, /BAYAR.*KELUAR/i)
  const wsSrc = readFileSync(new URL('../apps/dashboard/games/warung-bakso/workspace.tsx', import.meta.url), 'utf8')
  assert.match(wsSrc, /simulate\('COMMENT',\s*targetFor\('leave'\),\s*'bayar'\)/)
})
