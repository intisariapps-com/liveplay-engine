import assert from 'node:assert/strict'
import test from 'node:test'
import {mapTikFinity} from '../packages/connectors/tikfinity/index.ts'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults, isLiveRules, isPreset} from '../games/warung-bakso/preset.ts'
import {createLiveStudioController, LIVE_STUDIO_PROCESS} from '../apps/server/live-studio.ts'
import {buildServer} from '../apps/server/index.ts'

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

test('POST /api/live-studio/stop menolak tunnel HTTPS & tanpa confirm, serta autoKillLiveStudio berjalan saat sesi tutup', async () => {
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
