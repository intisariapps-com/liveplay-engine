import {context} from 'esbuild'
import {randomUUID} from 'node:crypto'
import {writeFile} from 'node:fs/promises'
import {buildServer} from '../apps/server/index.ts'

const port = process.env.LIVEPLAY_DASHBOARD_DEV_PORT?.trim() || '3211'
if (!/^\d{1,5}$/.test(port) || Number(port) < 1 || Number(port) > 65535) {
  throw new Error('LIVEPLAY_DASHBOARD_DEV_PORT harus berupa port 1–65535')
}

const key = randomUUID()
const origin = `http://127.0.0.1:${port}`
let serverReady = false
let stopping = false
let watchStarted = false
let watchBuildCompleted = false
let serverListening = false
let reloadTimer
let server
let buildContext
let completeInitialWatchBuild
const initialWatchBuild = new Promise(resolve => { completeInitialWatchBuild = resolve })

async function notifyBrowser() {
  try {
    await fetch(`${origin}/api/dev/dashboard-reload`, {
      method: 'POST',
      headers: {authorization: `Bearer ${key}`}
    })
  } catch {
    // A failed or in-progress build should never stop the watcher.
  }
}

async function stop(exitCode = 0) {
  if (stopping) return
  stopping = true
  clearTimeout(reloadTimer)
  await buildContext?.dispose()
  if (serverListening) await server?.close()
  process.exitCode = exitCode
}

process.once('SIGINT', () => void stop())
process.once('SIGTERM', () => void stop())

try {
  buildContext = await context({
    entryPoints: {
      dashboard: 'apps/dashboard/index.tsx',
      'dashboard-dev': 'apps/dashboard/dev-reload.ts'
    },
    bundle: true,
    minify: false,
    sourcemap: 'inline',
    outdir: 'dist',
    target: 'es2022',
    jsx: 'automatic',
    define: {
      'process.env.NODE_ENV': '"development"',
      'process.env.LIVEPLAY_DASHBOARD_DEV_RELOAD_KEY': JSON.stringify(key)
    },
    plugins: [{
      name: 'dashboard-live-reload',
      setup(build) {
        build.onEnd(result => {
          if (!watchStarted) return
          if (!watchBuildCompleted) {
            watchBuildCompleted = true
            completeInitialWatchBuild()
            return
          }
          if (!serverReady || result.errors.length) return
          clearTimeout(reloadTimer)
          reloadTimer = setTimeout(() => void notifyBrowser(), 150)
        })
      }
    }]
  })
  await buildContext.rebuild()
  await writeFile('dist/dashboard.html', '<!doctype html>\n<html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>LivePlay · Dashboard</title><link rel="stylesheet" href="/dashboard.css"><script defer src="/dashboard.js"></script><script defer src="/dashboard-dev.js"></script></head><body><div id="root"></div></body></html>\n')

  server = buildServer({
    token: key,
    autoLocalAuth: true,
    database: ':memory:',
    localHttps: false,
    dashboardDevReloadKey: key
  })
  await server.listen({host: '127.0.0.1', port: Number(port)})
  serverListening = true
  const routeCheck = await fetch(`${origin}/api/dev/dashboard-reload`, {
    method: 'POST',
    headers: {authorization: `Bearer ${key}`}
  })
  if (!routeCheck.ok) throw new Error('Server dev belum siap memasang kanal reload Dashboard')

  watchStarted = true
  await buildContext.watch()
  await initialWatchBuild
  serverReady = true
  console.log(`Dashboard dev siap: ${origin}/dashboard`)
  console.log('Simpan perubahan pada source Dashboard untuk rebuild dan reload browser otomatis. Ctrl+C untuk berhenti.')
} catch (error) {
  console.error('[Dashboard Dev]', error instanceof Error ? error.message : error)
  await stop(1)
}
