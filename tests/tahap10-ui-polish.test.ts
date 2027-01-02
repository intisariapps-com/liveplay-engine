import test from 'node:test'
import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'

const ROOT = process.cwd()

test('Tahap 10: style.css menjadikan .chef-bubble dan .spotlight.caption transparan dengan text-shadow kontras', () => {
  const css = fs.readFileSync(path.join(ROOT, 'apps/renderer-warung-bakso/style.css'), 'utf8')
  assert.match(css, /\.chef-bubble\{[^}]*background:transparent/, '.chef-bubble wajib transparan')
  assert.match(css, /\.chef-bubble\{[^}]*text-shadow:/, '.chef-bubble wajib punya text-shadow outline gelap')
  assert.match(css, /\.spotlight\.caption\{[^}]*background:transparent/, '.spotlight.caption wajib transparan')
  assert.match(css, /\.label\[data-title\]::before\{[^}]*1\.0cqw/, 'gelar kepala wajib ukuran mini ~1.0cqw')
  assert.match(css, /\.mb-brand\{/, 'header papan nama permanen .mb-brand wajib tersedia di style.css')
})

test('Tahap 10: menu-book.ts menampilkan papan nama permanen WARUNG BAKSO NUSANTARA di atas menu & board.ts menyembunyikan papan 3D terpotong', () => {
  const menuBook = fs.readFileSync(path.join(ROOT, 'apps/renderer-warung-bakso/menu-book.ts'), 'utf8')
  const board = fs.readFileSync(path.join(ROOT, 'apps/renderer-warung-bakso/board.ts'), 'utf8')
  assert.match(menuBook, /mb-brand/, 'menu-book.ts wajib merender elemen .mb-brand')
  assert.match(menuBook, /WARUNG BAKSO NUSANTARA/, 'menu-book.ts wajib memuat teks WARUNG BAKSO NUSANTARA')
  assert.match(board, /mesh\.visible\s*=\s*false/, 'board.ts wajib menyembunyikan papan 3D atap yang terpotong')
})

test('Tahap 10: index.ts menampilkan Tamu Baru 1 baris ringkas (🍜) dan kelas in-queue untuk antrean', () => {
  const idx = fs.readFileSync(path.join(ROOT, 'apps/renderer-warung-bakso/index.ts'), 'utf8')
  assert.match(idx, /Tamu Baru/, 'index.ts wajib memperlakukan Tamu Baru 1 baris ringkas')
  assert.match(idx, /in-queue/, 'index.ts wajib menambahkan kelas in-queue untuk pelanggan di antrean')
})

test('WB-VIP-SEAT-ALL-6-GIFTS: nameplate memakai formatter VIP MM:SS dan badge angka tabular', () => {
  const idx = fs.readFileSync(path.join(ROOT, 'apps/renderer-warung-bakso/index.ts'), 'utf8')
  const css = fs.readFileSync(path.join(ROOT, 'apps/renderer-warung-bakso/style.css'), 'utf8')
  assert.match(idx, /formatVipTimerLabel\(p\.vipRemainingMs\s*\?\?\s*0\)/, 'nameplate harus membaca saldo VIP snapshot')
  assert.match(css, /\.label\[data-vip\]::after\{[^}]*font-variant-numeric:tabular-nums/, 'timer harus memakai angka tabular')
  assert.match(css, /\.label\[data-vip\]::after\{[^}]*border-radius:999px/, 'timer harus tampil sebagai badge ringkas')
})
