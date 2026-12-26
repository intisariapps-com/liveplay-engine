import {readdirSync} from 'node:fs'
import {spawnSync} from 'node:child_process'

const CORE_FILES = new Set([
  'cli-args.test.ts',
  'client.test.ts',
  'contract.test.ts',
  'core.test.ts',
  'display.test.ts',
  'game-switcher.test.ts',
  'health.test.ts',
  'local.test.ts',
  'monitor.test.ts',
  'packaging.test.ts',
  'registry.test.ts',
  'server.test.ts',
  'session.test.ts',
  'terminal.test.ts',
  'tikfinity.test.ts',
  'tunnel.test.ts'
])

const target = (process.argv[2] ?? 'all').trim().toLowerCase()
const all = readdirSync('tests').filter(f => f.endsWith('.test.ts')).sort()

const selected =
  target === 'panjat' || target === 'panjat-pinang'
    ? all.filter(f => f.startsWith('panjat-'))
    : target === 'core'
      ? all.filter(f => CORE_FILES.has(f))
      : target === 'warung' || target === 'warung-bakso'
        ? all.filter(f => !f.startsWith('panjat-') && !CORE_FILES.has(f))
        : all

if (!selected.length) {
  console.error(`Tidak ada berkas tes untuk target "${target}". Gunakan: panjat-pinang | warung-bakso | core | all`)
  process.exit(1)
}

console.log(`[test-game] target=${target} (${selected.length} berkas tes)`)
const res = spawnSync(process.execPath, ['--test', ...selected.map(f => 'tests/' + f)], {stdio: 'inherit'})
process.exit(res.status ?? 1)
