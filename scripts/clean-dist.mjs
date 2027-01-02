import {existsSync, readdirSync, rmSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
const distDir = join(root, 'dist')

const PROTECTED_BUNDLES = new Set([
  'dashboard.html',
  'dashboard.js',
  'dashboard.css',
  'favicon.ico',
  'game.html',
  'game.js',
  'game.css',
  'game-panjat-pinang.html',
  'game-panjat-pinang.js',
  'game-panjat-pinang.css'
])

if (!existsSync(distDir)) {
  console.log('[clean:dist] Folder dist/ belum ada — tidak ada yang perlu dibersihkan.')
  process.exit(0)
}

let removed = 0
for (const entry of readdirSync(distDir, {withFileTypes: true})) {
  if (entry.isFile() && PROTECTED_BUNDLES.has(entry.name)) continue
  const target = join(distDir, entry.name)
  rmSync(target, {recursive: true, force: true, maxRetries: 5})
  console.log(`[clean:dist] Dihapus: dist/${entry.name}`)
  removed++
}

if (removed === 0) {
  console.log('[clean:dist] dist/ sudah bersih — hanya berisi 9 bundle web inti.')
} else {
  console.log(`[clean:dist] Selesai. ${removed} item lama dihapus; 9 bundle inti tetap aman.`)
}
