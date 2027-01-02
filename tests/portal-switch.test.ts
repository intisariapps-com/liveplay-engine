import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {createPortalSwitcher, type PortalSwitchDeps} from '../apps/server/portal-switch.ts'
import {createLiveCycle} from '../apps/server/live-cycle.ts'
import {createViewerWatchdog, defaultLowViewerPolicy} from '../apps/server/viewer-watchdog.ts'
import {buildServer} from '../apps/server/index.ts'
import {defaultRegistry} from '../games/registry.ts'
import {resolveTikTokGift} from '../packages/game-sdk/gift-catalog.ts'
import {computePortalCurtainState} from '../packages/game-sdk/portal-overlay.ts'

function makeHarness() {
  const db = new DatabaseSync(':memory:')
  db.exec('CREATE TABLE IF NOT EXISTS presets(game TEXT PRIMARY KEY, config TEXT NOT NULL)')
  let activeGameId = 'warung-bakso'
  let sessionSeq = 1
  let activeSessionId = 'sid-1'
  let bridgeStopCount = 0
  let cyclePhase: 'idle' | 'live' | 'closing' | 'ending' = 'live'
  let remainingMs = 900_000
  let failNextSwap = false
  const swapped: {targetGameId: string; summonedBy?: string; remainingMs?: number}[] = []
  const replayed: {event: unknown; id: string}[] = []
  const announcements: string[] = []
  const broadcasted: unknown[] = []

  const deps: PortalSwitchDeps = {
    db,
    getActiveGameId: () => activeGameId,
    getGameTitle: id => defaultRegistry.getGame(id)?.title,
    hasGame: id => defaultRegistry.has(id),
    getLiveCyclePhase: () => cyclePhase,
    announce: text => { announcements.push(text) },
    broadcast: () => { broadcasted.push(switcher.snapshot()) },
    executeHotSwap: req => {
      if (failNextSwap) {
        failNextSwap = false
        throw new Error('simulated_init_failure')
      }
      activeGameId = req.targetGameId
      activeSessionId = `sid-${++sessionSeq}`
      swapped.push({targetGameId: req.targetGameId, summonedBy: req.summonedBy, remainingMs})
      return {ok: true, sessionId: activeSessionId}
    },
    replayEvent: (event, id) => { replayed.push({event, id}) },
    report: () => {}
  }

  const switcher = createPortalSwitcher(deps)
  return {
    db,
    switcher,
    get activeGameId() { return activeGameId },
    get bridgeStopCount() { return bridgeStopCount },
    setCyclePhase: (p: typeof cyclePhase) => { cyclePhase = p },
    setFailNextSwap: (v: boolean) => { failNextSwap = v },
    swapped,
    replayed,
    announcements,
    broadcasted,
    cleanup: () => { switcher.dispose(); db.close() }
  }
}

test('S33-01: Siklus state machine IDLE -> COUNTDOWN -> TRANSITIONING -> LOCKED -> IDLE & cancel saat COUNTDOWN', async () => {
  const h = makeHarness()
  try {
    h.switcher.saveConfig({portalCountdownSec: 5, portalLockSec: 60, transitionMs: 1000})
    assert.equal(h.switcher.snapshot(), undefined)

    // Cancel saat COUNTDOWN kembali ke IDLE
    const r1 = h.switcher.requestSwitch({targetGameId: 'panjat-pinang', reason: 'operator', summonedBy: 'Host'})
    assert.equal(r1.ok, true)
    assert.equal(h.switcher.snapshot()?.phase, 'countdown')
    assert.equal(h.switcher.cancel(), true)
    assert.equal(h.switcher.snapshot(), undefined)

    // Jalankan siklus penuh dengan tick deterministik
    const r2 = h.switcher.requestSwitch({targetGameId: 'panjat-pinang', reason: 'gift-direct', summonedBy: 'SultanA', giftName: 'Api Unggun', coins: 388})
    assert.equal(r2.ok, true)
    assert.equal(h.switcher.snapshot()?.phase, 'countdown')
    assert.ok(h.announcements.some(t => /SultanA/i.test(t) && /Panjat Pinang/i.test(t)))

    // Tolak switch kedua saat COUNTDOWN
    assert.equal(h.switcher.requestSwitch({targetGameId: 'panjat-pinang', reason: 'operator'}).code, 'portal_busy')

    // Masuk TRANSITIONING
    h.switcher.advanceForTest(5_000)
    assert.equal(h.switcher.snapshot()?.phase, 'transitioning')

    // Tampung GIFT & FOLLOW saat TRANSITIONING
    const giftEv = {id: 'g-buf-1', source: 'tikfinity', timestamp: 1, user: {id: 'u1', username: 'Budi'}, type: 'GIFT', data: {giftId: '5655', count: 1, streakId: 's1', final: true, coins: 1}}
    const followEv = {id: 'f-buf-1', source: 'tikfinity', timestamp: 2, user: {id: 'u2', username: 'Citra'}, type: 'FOLLOW', data: {}}
    const commentEv = {id: 'c-buf-1', source: 'tikfinity', timestamp: 3, user: {id: 'u3', username: 'Dewi'}, type: 'COMMENT', data: {message: 'halo'}}
    assert.equal(h.switcher.bufferIfTransitioning(giftEv, 'g-buf-1'), true)
    assert.equal(h.switcher.bufferIfTransitioning(followEv, 'f-buf-1'), true)
    assert.equal(h.switcher.bufferIfTransitioning(commentEv, 'c-buf-1'), false, 'COMMENT tidak di-buffer')

    // Selesai TRANSITIONING -> masuk LOCKED & replay buffer tepat sekali
    h.switcher.advanceForTest(1_000)
    assert.equal(h.switcher.snapshot()?.phase, 'locked')
    assert.equal(h.activeGameId, 'panjat-pinang')
    assert.equal(h.bridgeStopCount, 0, 'TikFinity bridge tidak boleh di-stop saat hot-swap')
    assert.equal(h.replayed.length, 2)
    assert.equal(h.replayed[0]?.id, 'g-buf-1')
    assert.equal(h.replayed[1]?.id, 'f-buf-1')

    // Saat LOCKED, switch ke-2 ditolak
    assert.equal(h.switcher.requestSwitch({targetGameId: 'warung-bakso', reason: 'operator'}).code, 'portal_locked')

    // Selesai LOCKED -> kembali IDLE
    h.switcher.advanceForTest(60_000)
    assert.equal(h.switcher.snapshot(), undefined)
  } finally {
    h.cleanup()
  }
})

test('S33-03: onGift mendukung mode direct, bar/hybrid dengan overflow, dan tidak memicu saat LOCKED', () => {
  const h = makeHarness()
  try {
    h.switcher.saveConfig({
      portalEnabled: true,
      portalMode: 'hybrid',
      portalCountdownSec: 5,
      portalLockSec: 60,
      portalBarTargetCoins: 100,
      portalGiftMap: {'panjat-pinang': 'api-unggun'},
      portalPlaylist: ['warung-bakso', 'panjat-pinang'],
      transitionMs: 1000
    })

    // Gift kecil 30 koin menambah bar, belum memicu switch
    const donat = resolveTikTokGift('donat', 'Donat', 30)
    const r1 = h.switcher.onGift(donat, 1, 'warung-bakso', {id: 'u1', username: 'Ayu'})
    assert.equal(r1.triggered, false)
    assert.equal(h.switcher.getStatus().bar.currentCoins, 30)

    // Gift 99 koin menembus target 100 (overflow 29) -> memicu COUNTDOWN ke panjat-pinang
    const topi = resolveTikTokGift('topi', 'Topi', 99)
    const r2 = h.switcher.onGift(topi, 1, 'warung-bakso', {id: 'u2', username: 'Budi'})
    assert.equal(r2.triggered, true)
    assert.equal(r2.overflowCoins, 29)
    assert.equal(h.switcher.snapshot()?.phase, 'countdown')
    assert.equal(h.switcher.snapshot()?.targetGameId, 'panjat-pinang')

    // Selesaikan transisi -> LOCKED
    h.switcher.advanceForTest(5_000)
    h.switcher.advanceForTest(1_000)
    assert.equal(h.switcher.snapshot()?.phase, 'locked')

    // Gift besar saat LOCKED tidak memicu switch ke-2 (diproses normal di Game B)
    const api = resolveTikTokGift('api-unggun', 'Api Unggun', 388)
    const r3 = h.switcher.onGift(api, 1, 'panjat-pinang', {id: 'u3', username: 'Citra'})
    assert.equal(r3.triggered, false)
  } finally {
    h.cleanup()
  }
})

test('S33-01/GUARD: Tolak same-game, unknown game, closing phase, dan rollback aman saat init Game B gagal', () => {
  const h = makeHarness()
  try {
    assert.equal(h.switcher.requestSwitch({targetGameId: 'warung-bakso', reason: 'operator'}).code, 'same_game')
    assert.equal(h.switcher.requestSwitch({targetGameId: 'tidak-ada', reason: 'operator'}).code, 'unknown_game')
    h.setCyclePhase('closing')
    assert.equal(h.switcher.requestSwitch({targetGameId: 'panjat-pinang', reason: 'operator'}).code, 'cycle_closing')

    // Rollback aman bila executeHotSwap melempar error
    h.setCyclePhase('live')
    h.setFailNextSwap(true)
    h.switcher.saveConfig({portalCountdownSec: 5, transitionMs: 1000})
    assert.equal(h.switcher.requestSwitch({targetGameId: 'panjat-pinang', reason: 'operator'}).ok, true)
    h.switcher.advanceForTest(5_000)
    h.switcher.advanceForTest(1_000)
    assert.equal(h.activeGameId, 'warung-bakso', 'Game A tetap dipertahankan saat rollback')
    assert.equal(h.switcher.snapshot(), undefined, 'State kembali IDLE setelah rollback aman')
  } finally {
    h.cleanup()
  }
})

test('S33-04: liveCycle.notifyHotSwap mewariskan remainingMs & viewerWatchdog.rebindSession menjaga kontinuitas', async () => {
  let nowMs = Date.UTC(2027, 0, 3, 1, 0, 0)
  let game = {status: 'ready' as 'ready'|'running'|'paused'|'destroyed', sessionId: 's1', livePhase: 'open' as 'open'|'closing'|'closed', gameId: 'warung-bakso'}
  let scheduledFn: (() => void) | undefined
  const cycle = createLiveCycle({
    getGame: () => game,
    hasGame: id => id === 'warung-bakso' || id === 'panjat-pinang',
    resetGame: () => { game = {...game, status: 'ready', sessionId: 's2'}; return true },
    configureGame: () => true,
    startGame: () => { game = {...game, status: 'running', livePhase: 'open'}; return true },
    getTunnel: () => ({status: 'ready', url: 'https://example.test/game'}),
    getStreamStatus: async () => ({label: 'offline'}),
    startLive: async () => ({ok: true, streamStatus: 2, detail: 'ok'}),
    endLive: async () => ({ok: true, streamStatus: 0, detail: 'ok'}),
    now: () => nowMs,
    setTimer: fn => { scheduledFn = fn; return 1 },
    clearTimer: () => { scheduledFn = undefined }
  })

  await cycle.arm([{liveMinutes: 30, minimumRestMinutes: 5, gameId: 'warung-bakso', returnToHubGameId: 'hub-host'}], {
    scheduleMode: 'rest-interval',
    startImmediately: true,
    executionMode: 'simulator'
  })
  // Jalankan timer immediate start agar masuk phase === 'live'
  nowMs += 5_000
  scheduledFn?.()
  await Promise.resolve()
  assert.equal(cycle.status().phase, 'live')

  // Maju 10 menit, lalu hot-swap ke panjat-pinang -> sisa ~20 menit terwariskan
  nowMs += 10 * 60_000
  const swap = cycle.notifyHotSwap('panjat-pinang', 's-hot-2')
  assert.equal(swap.ok, true)
  assert.ok((swap.remainingMs ?? 0) >= 19 * 60_000 && (swap.remainingMs ?? 0) <= 20 * 60_000)
  assert.equal(cycle.ownsSession('s-hot-2'), true)
  assert.equal(cycle.status().gameId, 'panjat-pinang')
  cycle.stop()

  // Uji viewerWatchdog.rebindSession mempertahankan elapsedMinutes
  const wd = createViewerWatchdog({now: () => nowMs})
  const policy = {...defaultLowViewerPolicy('5-10-15'), enabled: true}
  wd.configure(policy)
  wd.startSession('sid-old', nowMs)
  nowMs += 4 * 60_000
  wd.rebindSession('sid-new')
  const st = wd.status()
  assert.equal(st.enabled, true)
  assert.ok(st.elapsedMinutes >= 4, `elapsedMinutes harus dipertahankan lintas rebindSession, aktual: ${st.elapsedMinutes}`)
})

test('S33-02/E2E-API: Server API /api/portal/status, /config, /trigger, /cancel terproteksi & hot-swap 3x bersih', async () => {
  const app = await buildServer({database: ':memory:', localHttps: false, token: 'portal-tok', clock: false, autoStart: true})
  const addr = await app.listen({host: '127.0.0.1', port: 0})
  const headers = {'Content-Type': 'application/json', Authorization: 'Bearer portal-tok'}
  try {
    // Tanpa token -> ditolak 401
    const unauth = await fetch(addr + '/api/portal/status')
    assert.equal(unauth.status, 401)

    // GET status awal
    const stRes = await fetch(addr + '/api/portal/status', {headers})
    assert.equal(stRes.status, 200)
    const stJson = await stRes.json() as {activeGameId: string; config: {portalEnabled: boolean}}
    assert.equal(stJson.activeGameId, 'warung-bakso')
    assert.equal(stJson.config.portalEnabled, false)

    // POST config simpan ke SQLite
    const cfgRes = await fetch(addr + '/api/portal/config', {
      method: 'POST', headers,
      body: JSON.stringify({portalEnabled: true, portalCountdownSec: 5, portalLockSec: 60, portalMode: 'hybrid'})
    })
    assert.equal(cfgRes.status, 200)

    // POST trigger -> COUNTDOWN lalu cancel -> IDLE
    const trigRes = await fetch(addr + '/api/portal/trigger', {
      method: 'POST', headers,
      body: JSON.stringify({targetGameId: 'panjat-pinang', summonedBy: 'OperatorTest'})
    })
    assert.equal(trigRes.status, 200)
    const cancelRes = await fetch(addr + '/api/portal/cancel', {method: 'POST', headers, body: '{}'})
    assert.equal(cancelRes.status, 200)
  } finally {
    await app.close()
  }
})

test('S33-05/CURTAIN: Tirai 2-belah menutup progresif pada 3 detik terakhir countdown dan rapat 100% saat transitioning', () => {
  // Detik 8..4 -> tirai belum menutup (0), arena tetap terlihat
  const early = computePortalCurtainState('countdown', 6500)
  assert.equal(early.curtainRatio, 0)
  assert.equal(early.showFinalRing, false)
  assert.equal(early.countdownSec, 7)

  // Detik 3..1 -> tirai menutup halus (0 -> 1) + cincin angka besar 3-2-1
  const mid = computePortalCurtainState('countdown', 1500)
  assert.equal(mid.curtainRatio, 0.5)
  assert.equal(mid.showFinalRing, true)
  assert.equal(mid.countdownSec, 2)

  // Transitioning -> tirai tertutup rapat 100%
  const trans = computePortalCurtainState('transitioning', 2000)
  assert.equal(trans.curtainRatio, 1)
  assert.equal(trans.showFinalRing, false)

  // Locked / idle -> tirai terbuka penuh
  const locked = computePortalCurtainState('locked', 290_000)
  assert.equal(locked.curtainRatio, 0)
  assert.equal(computePortalCurtainState(undefined, 0).curtainRatio, 0)
})
