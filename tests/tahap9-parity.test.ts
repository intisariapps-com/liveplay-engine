import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()

test('Tahap 9: Dashboard Panjat Pinang menyediakan tombol Reset Kuota Sesi (/api/viewer/quota/reset)', () => {
  const src = fs.readFileSync(path.join(ROOT, 'apps/dashboard/games/panjat-pinang/workspace.tsx'), 'utf8')
  assert.match(src, /viewer\/quota\/reset/, 'workspace Panjat Pinang wajib memanggil endpoint viewer/quota/reset')
  assert.match(src, /Reset Kuota Sesi/, 'workspace Panjat Pinang wajib menampilkan label Reset Kuota Sesi')
})

test('Tahap 9: Dashboard Warung Bakso menyediakan Panel Tes SFX di Tab Audio & Cuaca', () => {
  const src = fs.readFileSync(path.join(ROOT, 'apps/dashboard/games/warung-bakso/workspace.tsx'), 'utf8')
  assert.match(src, /Tes Cepat SFX Warung Bakso/, 'workspace Warung Bakso wajib menampilkan panel Tes Cepat SFX')
  assert.match(src, /playWarungSfxTest/, 'tombol tes SFX wajib terhubung ke handler pemutar audio lokal')
})

test('Tahap 9: Panjat Pinang HUD & VIP Crowd mendukung Badge Reputasi & Julukan 3D (Ratu Oli, Pahlawan Kapur, Setia)', async () => {
  const mod = await import('../apps/renderer-panjat-pinang/hud.ts')
  assert.equal(typeof mod.resolvePanjatReputationBadge, 'function', 'resolvePanjatReputationBadge wajib diekspor')
  assert.equal(mod.resolvePanjatReputationBadge('u1', {sultanBoard: [{id: 'u1', username: 'SultanA', score: 500}]} as never), '👑 Sultan')
  assert.equal(mod.resolvePanjatReputationBadge('u2', {lastChatCue: {userId: 'u2', username: 'OliQueen', kind: 'licin', detail: ''}} as never), '🛢️ Ratu Oli')
  assert.equal(mod.resolvePanjatReputationBadge('u3', {lastChatCue: {userId: 'u3', username: 'KapurHero', kind: 'kapur', detail: ''}} as never), '🛡️ Pahlawan Kapur')
  assert.equal(mod.resolvePanjatReputationBadge('u4', {climber: {id: 'u4', username: 'SetiaBro', vip: true}} as never), '⭐ Setia')
})
