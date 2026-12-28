import assert from 'node:assert/strict'
import test from 'node:test'
import {mapTikFinity} from '../packages/connectors/tikfinity/index.ts'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults, isLiveRules, isPreset} from '../games/warung-bakso/preset.ts'
import {createLiveStudioController, LIVE_STUDIO_PROCESS} from '../apps/server/live-studio.ts'
import {buildServer} from '../apps/server/index.ts'
import {createGameRegistry, defaultRegistry} from '../games/registry.ts'

test('mapTikFinity meneruskan diamondCount asli sebagai coins dan play.ts mengakumulasi coinStats secara jujur', () => {
  const mapped = mapTikFinity({
    event: 'gift',
    data: {
      msgId: 'm1',
      userId: 'u1',
      uniqueId: 'SultanBudi',
      giftId: 5269,
      giftName: 'Galaxy',
      giftType: 0,
      repeatCount: 2,
      diamondCount: 1000
    }
  })
  assert.ok(mapped && mapped.type === 'GIFT')
  assert.equal(mapped.data.coins, 1000)

  const session = createSession({
    gameId: 'warung-bakso',
    create: () => restaurant(defaults, undefined, undefined, 'tikfinity')
  })
  session.start()
  const sid = session.snapshot().sessionId

  assert.equal(session.dispatch(mapped, sid), 'accepted')
  const stats = session.snapshot().state!.coinStats!
  assert.equal(stats.totalCoins, 2000)
  assert.equal(stats.verifiedCoins, 2000)
  assert.equal(stats.giftCount, 2)
  assert.equal(stats.giftEvents, 1)
  assert.deepEqual(stats.topGift, {name: 'Galaxy', coins: 2000})

  // Gift simulator tanpa diamondCount memakai estimasi simulasi lokal (verifiedCoins tetap 0)
  const simSession = createSession({
    gameId: 'warung-bakso',
    create: () => restaurant(defaults, undefined, undefined, 'simulator')
  })
  simSession.start()
  const simSid = simSession.snapshot().sessionId
  assert.equal(
    simSession.dispatch(
      {id: 'sg1', source: 'simulator', timestamp: 1, user: {id: 'u2', username: 'Sari'}, type: 'GIFT', data: {giftId: '5655', giftName: 'Rose', count: 5, streakId: 'sg1', final: true}},
      simSid
    ),
    'accepted'
  )
  const simStats = simSession.snapshot().state!.coinStats!
  assert.equal(simStats.totalCoins, 5)
  assert.equal(simStats.verifiedCoins, 0)
  assert.equal(simStats.giftCount, 5)

  // Reset mengosongkan coinStats
  simSession.reset()
  assert.equal(simSession.snapshot().state!.coinStats!.totalCoins, 0)
})

test('createLiveStudioController mengunci target proses TikTok LIVE Studio.exe dan aman di-mock tanpa menyentuh OS', async () => {
  assert.equal(LIVE_STUDIO_PROCESS, 'TikTok LIVE Studio.exe')

  const calls: {cmd: string; args: string[]}[] = []
  const okCtrl = createLiveStudioController({
    platform: 'win32',
    runner: async (cmd, args) => {
      calls.push({cmd, args})
      return {code: 0, stdout: 'SUCCESS: The process "TikTok LIVE Studio.exe" has been terminated.', stderr: ''}
    }
  })
  const resOk = await okCtrl.stop()
  assert.equal(resOk.ok, true)
  assert.equal(resOk.status, 'stopped')
  assert.equal(calls.length, 1)
  assert.equal(calls[0].cmd, 'taskkill.exe')
  assert.deepEqual(calls[0].args, ['/IM', 'TikTok LIVE Studio.exe', '/T', '/F'])

  // Proses tidak sedang berjalan -> tidak crash, status 'not_running'
  const notRunningCtrl = createLiveStudioController({
    platform: 'win32',
    runner: async () => ({code: 128, stdout: '', stderr: 'ERROR: The process "TikTok LIVE Studio.exe" not found.'})
  })
  const resMissing = await notRunningCtrl.stop()
  assert.equal(resMissing.ok, true)
  assert.equal(resMissing.status, 'not_running')

  // Non-Windows -> status 'unsupported'
  const linuxCtrl = createLiveStudioController({platform: 'linux'})
  const resLinux = await linuxCtrl.stop()
  assert.equal(resLinux.ok, false)
  assert.equal(resLinux.status, 'unsupported')
})

test('P18 endStream hanya mengakhiri siaran dan tidak pernah menjalankan perintah proses Studio', async () => {
  const commands: string[] = []
  let endCalls = 0
  const controller = createLiveStudioController({
    platform: 'win32',
    runner: async cmd => { commands.push(cmd); return {code: 1, stdout: '', stderr: ''} },
    streamDeck: {
      async checkStatus() { return {available: true, streamStatus: 2, label: 'live'} },
      async endLive() {
        endCalls++
        return {ok: true, available: true, alreadyOffline: false, streamStatus: 0, detail: 'offline terverifikasi'}
      },
      async startLive() { return {ok: false, available: true, alreadyLive: false, detail: 'tidak dipakai'} }
    }
  })

  const result = await controller.endStream?.()
  assert.equal(result?.ok, true)
  assert.equal(result?.streamStatus, 0)
  assert.equal(endCalls, 1)
  assert.deepEqual(commands, [])
})

test('P18 endpoint end memerlukan konfirmasi, menolak tunnel, dan tidak memanggil close-app', async () => {
  let endCalls = 0
  let stopCalls = 0
  let startCalls = 0
  const app = buildServer({
    token: 'end-only-token', clock: false, autoStart: true, evalChat: false,
    liveStudio: {
      async endStream() {
        endCalls++
        return {ok: true, available: true, alreadyOffline: false, streamStatus: 0, detail: 'offline verified'}
      },
      async stop() {
        stopCalls++
        return {ok: true, status: 'stopped' as const, detail: 'close app'}
      },
      async start() {
        startCalls++
        return {ok: true, available: true, alreadyLive: false, streamStatus: 2, detail: 'live verified'}
      }
    }
  })
  try {
    const origin = await app.listen({host: '127.0.0.1', port: 0})
    const noConfirm = await fetch(`${origin}/api/live-studio/end`, {
      method: 'POST', headers: {authorization: 'Bearer end-only-token', 'content-type': 'application/json'}, body: '{}'
    })
    assert.equal(noConfirm.status, 400)
    const tunnel = await fetch(`${origin}/api/live-studio/end`, {
      method: 'POST', headers: {authorization: 'Bearer end-only-token', 'content-type': 'application/json', 'x-forwarded-proto': 'https'}, body: '{"confirm":true}'
    })
    assert.equal(tunnel.status, 403)
    const local = await fetch(`${origin}/api/live-studio/end`, {
      method: 'POST', headers: {authorization: 'Bearer end-only-token', 'content-type': 'application/json'}, body: '{"confirm":true}'
    })
    assert.equal(local.status, 200)
    assert.equal(endCalls, 1)
    assert.equal(stopCalls, 0)
    const start = await fetch(`${origin}/api/live-studio/start`, {
      method: 'POST', headers: {authorization: 'Bearer end-only-token', 'content-type': 'application/json'}, body: '{"confirm":true}'
    })
    assert.equal(start.status, 200)
    assert.equal(startCalls, 1)
    const closeGame = await fetch(`${origin}/api/session/close`, {
      method: 'POST', headers: {authorization: 'Bearer end-only-token', 'content-type': 'application/json'}, body: '{}'
    })
    assert.equal(closeGame.status, 200)
    const startDuringClosing = await fetch(`${origin}/api/live-studio/start`, {
      method: 'POST', headers: {authorization: 'Bearer end-only-token', 'content-type': 'application/json'}, body: '{"confirm":true}'
    })
    assert.equal(startDuringClosing.status, 409)
    assert.equal(startCalls, 1)
  } finally {
    await app.close()
  }
})

test('P18 Warung Bakso auto-end setelah closing tidak menutup aplikasi LIVE Studio', async () => {
  const base = defaultRegistry.getGame('warung-bakso')!
  const registry = createGameRegistry([{
    ...base,
    defaultPreset: {...defaults, sessionDurationSec: 1, autoKillLiveStudio: true}
  }])
  let endCalls = 0
  let stopCalls = 0
  const reports: string[] = []
  const app = buildServer({
    token: 'auto-end-token', clock: true, autoStart: true, evalChat: false,
    registry, report: text => reports.push(text), liveStudioGraceMs: 10,
    liveStudio: {
      async stop() { stopCalls++; return {ok: true, status: 'stopped' as const, detail: 'closed'} },
      async endStream() {
        endCalls++
        return {ok: true, available: true, alreadyOffline: false, streamStatus: 0, detail: 'offline verified'}
      }
    }
  })
  try {
    await app.listen({host: '127.0.0.1', port: 0})
    for (let attempt=0;attempt<30&&endCalls===0;attempt++) await new Promise(resolve => setTimeout(resolve, 100))
    assert.equal(endCalls, 1)
    assert.equal(stopCalls, 0)
    assert.ok(reports.some(line => line.includes('aplikasi Studio tetap terbuka')))
  } finally {
    await app.close()
  }
})

test('P18 endpoint start/end tidak mengubah perilaku game Panjat Pinang', async () => {
  let controls = 0
  const app = buildServer({
    token: 'panjat-no-p18-token', gameId: 'panjat-pinang', clock: false, autoStart: true, evalChat: false,
    liveStudio: {
      async stop() { return {ok: true, status: 'stopped' as const, detail: 'legacy'} },
      async endStream() { controls++; return {ok: true, available: true, alreadyOffline: false, streamStatus: 0, detail: 'end'} },
      async start() { controls++; return {ok: true, available: true, alreadyLive: false, streamStatus: 2, detail: 'start'} }
    }
  })
  try {
    const origin = await app.listen({host: '127.0.0.1', port: 0})
    for (const action of ['start', 'end']) {
      const response = await fetch(`${origin}/api/live-studio/${action}`, {
        method: 'POST', headers: {authorization: 'Bearer panjat-no-p18-token', 'content-type': 'application/json'}, body: '{"confirm":true}'
      })
      assert.equal(response.status, 409)
    }
    assert.equal(controls, 0)
  } finally {
    await app.close()
  }
})

test('POST /api/live-studio/stop legacy menolak tunnel HTTPS dan tanpa confirm', async () => {
  assert.equal(isPreset({...defaults, autoKillLiveStudio: true}), true)
  assert.equal(isLiveRules({cooldown: 0, autoKillLiveStudio: true}), true)

  let stopCount = 0
  const mockLiveStudio = {
    async stop() {
      stopCount++
      return {ok: true, status: 'stopped' as const, detail: 'TikTok LIVE Studio dihentikan (mock).'}
    }
  }

  const token = 'test-kill-token'
  const app = buildServer({
    token,
    clock: false,
    autoStart: true,
    evalChat: false,
    liveStudio: mockLiveStudio,
    liveStudioGraceMs: 20
  })

  try {
    const origin = await app.listen({host: '127.0.0.1', port: 0})

    // 1. Ditolak 403 dari tunnel HTTPS
    const tunnelRes = await fetch(`${origin}/api/live-studio/stop`, {
      method: 'POST',
      headers: {
        authorization: `Bearer ${token}`,
        'content-type': 'application/json',
        'x-forwarded-proto': 'https'
      },
      body: JSON.stringify({confirm: true})
    })
    assert.equal(tunnelRes.status, 403)

    // 2. Ditolak 400 tanpa confirm: true
    const noConfirmRes = await fetch(`${origin}/api/live-studio/stop`, {
      method: 'POST',
      headers: {authorization: `Bearer ${token}`, 'content-type': 'application/json'},
      body: JSON.stringify({})
    })
    assert.equal(noConfirmRes.status, 400)

    // 3. Sukses 200 dengan confirm: true di loopback lokal
    const okRes = await fetch(`${origin}/api/live-studio/stop`, {
      method: 'POST',
      headers: {authorization: `Bearer ${token}`, 'content-type': 'application/json'},
      body: JSON.stringify({confirm: true})
    })
    assert.equal(okRes.status, 200)
    assert.equal(stopCount, 1)
  } finally {
    await app.close()
  }
})
