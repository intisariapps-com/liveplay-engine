import {mkdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

const rootDir = fileURLToPath(new URL('../', import.meta.url))
const certsDir = join(rootDir, 'certs')
const certPath = join(certsDir, 'localhost.pem')
const keyPath = join(certsDir, 'localhost-key.pem')

const probe = spawnSync('mkcert', ['-version'], {stdio: 'pipe', encoding: 'utf8'})
if (probe.error || probe.status !== 0) {
  console.error('[HTTPS Lokal] mkcert belum ditemukan di PATH.')
  console.error('Pasang sekali dengan salah satu perintah berikut:')
  console.error('  winget install FiloSottile.mkcert')
  console.error('  choco install mkcert')
  console.error('Setelah selesai, buka ulang terminal lalu jalankan: npm run setup:https')
  process.exit(1)
}

console.log('[HTTPS Lokal] Memasang Root CA lokal (Windows akan meminta 1x izin Admin/UAC)...')
const installRes = spawnSync('mkcert', ['-install'], {stdio: 'inherit'})
if (installRes.status !== 0) {
  console.error('[HTTPS Lokal] mkcert -install dibatalkan atau gagal.')
  process.exit(installRes.status ?? 1)
}

mkdirSync(certsDir, {recursive: true})
console.log('[HTTPS Lokal] Membuat sertifikat untuk 127.0.0.1 dan localhost...')
const certRes = spawnSync(
  'mkcert',
  ['-cert-file', certPath, '-key-file', keyPath, '127.0.0.1', 'localhost', '::1'],
  {stdio: 'inherit'}
)
if (certRes.status !== 0) {
  console.error('[HTTPS Lokal] Gagal membuat sertifikat lokal.')
  process.exit(certRes.status ?? 1)
}

console.log('')
console.log('[HTTPS Lokal] Setup selesai!')
console.log(`  Sertifikat : ${certPath}`)
console.log(`  Kunci      : ${keyPath}`)
console.log('')
console.log('Jalankan ulang LivePlay seperti biasa:')
console.log('  node apps/server/cli.ts open')
console.log('URL TikTok LIVE Studio lokal:')
console.log('  https://127.0.0.1:3210/game.html')
console.log('  (atau https://127.0.0.1:3210/game)')
console.log('')
console.log('Catatan: Jika suatu saat ingin memaksa HTTP (misal untuk Cloudflare Tunnel),')
console.log('jalankan dengan flag --http atau env LIVEPLAY_LOCAL_HTTPS=0.')
