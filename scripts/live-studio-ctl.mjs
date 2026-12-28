import {createLiveStudioController} from '../apps/server/live-studio.ts'

const action = (process.argv[2] || 'status').trim().toLowerCase()
const keepOpen = process.argv.includes('--no-close')

const ctrl = createLiveStudioController({closeApp: !keepOpen})

if (action === 'status') {
  const st = await ctrl.status?.()
  console.log(JSON.stringify(st, null, 2))
  process.exit(0)
}

if (action === 'start') {
  console.log('[LIVE Studio] Memulai LIVE hanya dari status offline + verifikasi status live...')
  const res = await ctrl.start?.()
  if (!res) {
    console.error('[LIVE Studio] Perintah start tidak tersedia.')
    process.exit(1)
  }
  console.log(JSON.stringify(res, null, 2))
  process.exit(res.ok ? 0 : 1)
}

if (action === 'stop') {
  console.log('[LIVE Studio] Memulai End LIVE resmi via Stream Deck + verifikasi offline...')
  const res = await ctrl.stop()
  console.log(JSON.stringify(res, null, 2))
  process.exit(res.ok ? 0 : 1)
}

console.error('Penggunaan: node scripts/live-studio-ctl.mjs [status|start|stop] [--no-close]')
process.exit(1)
