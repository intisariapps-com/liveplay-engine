import assert from 'node:assert/strict'
import test from 'node:test'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {createLiveCycle} from '../apps/server/live-cycle.ts'
import {buildServer} from '../apps/server/index.ts'

test('Simulator LiveCycle: executionMode=simulator menjalankan siklus penuh tanpa memanggil TikTok LIVE Studio', async () => {
  let studioCalls = 0
  let started = false
  let gamePhase: 'open' | 'closing' | 'closed' = 'open'
  const timers: Array<() => void> = []
  const now = 1_700_000_000_000
  const cycle = createLiveCycle({
    getGame: () => ({status: started ? 'running' : 'ready', sessionId: 'sim-s1', livePhase: gamePhase, gameId: 'warung-bakso'}),
    resetGame: () => { started = false; gamePhase = 'open'; return true },
    configureGame: () => true,
    startGame: () => { started = true; return true },
    getTunnel: () => ({status: 'idle'}),
    getLocalHttps: () => ({enabled: false}),
    getStreamStatus: async () => { studioCalls++; return {label: 'unknown'} },
    startLive: async () => { studioCalls++; return {ok: false, detail: 'tidak boleh dipanggil'} },
    endLive: async () => { studioCalls++; return {ok: false, detail: 'tidak boleh dipanggil'} },
    now: () => now,
    setTimer: fn => { timers.push(fn); return setTimeout(() => {}, 1000) },
    clearTimer: t => clearTimeout(t as ReturnType<typeof setTimeout>)
  })

  const armed = await cycle.arm([{liveMinutes: 5, minimumRestMinutes: 2, gameId: 'warung-bakso'}], {
    scheduleMode: 'rest-interval',
    startImmediately: true,
    executionMode: 'simulator',
    lowViewerPolicy: {
      enabled: true,
      stages: [
        {afterMinutes: 1, minViewers: 5, enabled: true},
        {afterMinutes: 2, minViewers: 8, enabled: true},
        {afterMinutes: 3, minViewers: 10, enabled: true}
      ],
      onEndAction: 'stop-cycle'
    }
  })

  assert.equal(armed.phase, 'scheduled')
  assert.equal(armed.executionMode, 'simulator')
  assert.equal(studioCalls, 0, 'Arm mode simulator tidak boleh memanggil LIVE Studio')

  // Jalankan timer mulai sesi
  timers.shift()?.()
  await new Promise(r => setTimeout(r, 20))
  assert.equal(cycle.status().phase, 'live')
  assert.equal(studioCalls, 0, 'Start sesi mode simulator tidak boleh memanggil LIVE Studio')

  // Akhiri sesi game -> siklus selesai bersih tanpa memanggil endLive Studio
  gamePhase = 'closed'
  cycle.observe({status: 'running', sessionId: 'sim-s1', livePhase: 'closed', gameId: 'warung-bakso'})
  await new Promise(r => setTimeout(r, 20))
  assert.equal(cycle.status().phase, 'completed')
  assert.equal(studioCalls, 0, 'Finish sesi mode simulator tidak boleh memanggil LIVE Studio')
})

test('Persistensi SQLite: POST /api/live-cycle/save menyimpan konfigurasi & bertahan lintas restart server', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'liveplay-lc-save-'))
  const dbPath = path.join(dir, 'settings.db')
  const token = 'tok-save-test'
  const payload = {
    source: 'local-https',
    scheduleMode: 'rest-interval',
    startImmediately: true,
    executionMode: 'simulator',
    plan: [
      {liveMinutes: 10, minimumRestMinutes: 5, gameId: 'warung-bakso'},
      {liveMinutes: 10, minimumRestMinutes: 5, gameId: 'panjat-pinang'}
    ],
    lowViewerPolicy: {
      enabled: true,
      stages: [
        {afterMinutes: 1, minViewers: 5, enabled: true},
        {afterMinutes: 2, minViewers: 8, enabled: true},
        {afterMinutes: 3, minViewers: 10, enabled: true}
      ],
      onEndAction: 'next-after-rest'
    }
  }

  let app = buildServer({database: dbPath, token, clock: false, evalChat: false})
  try {
    const origin = await app.listen({host: '127.0.0.1', port: 0})
    const resSave = await fetch(`${origin}/api/live-cycle/save`, {
      method: 'POST',
      headers: {authorization: `Bearer ${token}`, 'content-type': 'application/json'},
      body: JSON.stringify(payload)
    })
    assert.equal(resSave.status, 200)
    const bodySave = await resSave.json() as {result: string; savedConfig?: {executionMode?: string; plan?: unknown[]}}
    assert.equal(bodySave.result, 'accepted')
    assert.equal(bodySave.savedConfig?.executionMode, 'simulator')
    assert.equal(bodySave.savedConfig?.plan?.length, 2)
  } finally {
    await app.close()
  }

  // Restart server dengan SQLite yang sama -> savedConfig wajib terbaca di /api/live-cycle/status
  app = buildServer({database: dbPath, token, clock: false, evalChat: false})
  try {
    const origin = await app.listen({host: '127.0.0.1', port: 0})
    const resStat = await fetch(`${origin}/api/live-cycle/status`, {
      method: 'POST',
      headers: {authorization: `Bearer ${token}`, 'content-type': 'application/json'},
      body: '{}'
    })
    assert.equal(resStat.status, 200)
    const bodyStat = await resStat.json() as {savedConfig?: {executionMode?: string; lowViewerPolicy?: {enabled?: boolean}}}
    assert.equal(bodyStat.savedConfig?.executionMode, 'simulator')
    assert.equal(bodyStat.savedConfig?.lowViewerPolicy?.enabled, true)
  } finally {
    await app.close()
    fs.rmSync(dir, {recursive: true, force: true})
  }
})

test('S19.8 antrean runtime disarmed setelah restart sementara konfigurasinya tetap tersimpan', async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'liveplay-lc-queue-restart-'))
  const dbPath = path.join(dir, 'settings.db')
  const token = 'tok-queue-restart-test'
  let starts = 0
  let ends = 0
  const liveStudio = {
    async status() { return {available: true, streamStatus: 2 as const, label: 'live' as const} },
    async start() { starts++; return {ok: true, available: true, alreadyLive: false, streamStatus: 2 as const, detail: 'live'} },
    async endStream() { ends++; return {ok: true, available: true, alreadyOffline: false, streamStatus: 0 as const, detail: 'offline'} },
    async stop() { return {ok: true, status: 'stopped' as const, detail: 'legacy'} }
  }
  const payload = {
    confirm: true,
    source: 'tunnel',
    scheduleMode: 'rest-interval',
    startImmediately: true,
    executionMode: 'live-studio',
    plan: [{liveMinutes: 10, minimumRestMinutes: 5, gameId: 'warung-bakso'}]
  }

  const serverOptions = {
    database: dbPath, token, clock: false, evalChat: false, liveStudio,
    tunnel: {status: () => ({status: 'ready' as const, url: 'https://same.example/game'}), control: () => true}
  }
  let app = buildServer(serverOptions)
  try {
    const origin = await app.listen({host: '127.0.0.1', port: 0})
    const headers = {authorization: `Bearer ${token}`, 'content-type': 'application/json'}
    const arm = await fetch(`${origin}/api/live-cycle/arm`, {method: 'POST', headers, body: JSON.stringify(payload)})
    assert.equal(arm.status, 200)
    assert.equal((await arm.json() as {liveCycle: {phase: string}}).liveCycle.phase, 'waiting_offline')
    assert.equal(starts, 0)
    assert.equal(ends, 0)
  } finally {
    await app.close()
  }

  app = buildServer(serverOptions)
  try {
    const origin = await app.listen({host: '127.0.0.1', port: 0})
    const res = await fetch(`${origin}/api/live-cycle/status`, {
      method: 'POST',
      headers: {authorization: `Bearer ${token}`, 'content-type': 'application/json'},
      body: '{}'
    })
    assert.equal(res.status, 200)
    const body = await res.json() as {liveCycle: {phase: string}; savedConfig?: {executionMode?: string; plan?: unknown[]}}
    assert.equal(body.liveCycle.phase, 'idle')
    assert.equal(body.savedConfig?.executionMode, 'live-studio')
    assert.equal(body.savedConfig?.plan?.length, 1)
    assert.equal(starts, 0)
    assert.equal(ends, 0)
  } finally {
    await app.close()
    fs.rmSync(dir, {recursive: true, force: true})
  }
})
