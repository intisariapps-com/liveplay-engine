import assert from 'node:assert/strict'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {panjatPinang} from '../games/panjat-pinang/play.ts'
import {isPanjatLiveRules, isPanjatPreset, panjatDefaults} from '../games/panjat-pinang/preset.ts'
import {buildServer} from '../apps/server/index.ts'
import {createPanjatClosingOverlay, panjatShutterProgress} from '../apps/renderer-panjat-pinang/closing.ts'
import type {PanjatSnapshot} from '../packages/client/panjat-pinang.ts'

class FakeEl {
  tagName: string
  className = ''
  hidden = false
  textContent = ''
  children: FakeEl[] = []
  parent: FakeEl | null = null
  style: Record<string, string> & {setProperty: (k: string, v: string) => void}

  constructor(tag: string) {
    this.tagName = tag
    const self = this
    this.style = Object.assign({} as Record<string, string>, {
      setProperty(k: string, v: string) {
        self.style[k] = v
      }
    })
  }
  append(...nodes: FakeEl[]) {
    for (const n of nodes) { n.parent = this; this.children.push(n) }
  }
  replaceChildren(...nodes: FakeEl[]) {
    this.children = []
    this.append(...nodes)
  }
  remove() {
    if (!this.parent) return
    this.parent.children = this.parent.children.filter(c => c !== this)
    this.parent = null
  }
}

test('Panjat Pinang liveSession mendukung open -> closing (30d) -> closed, hostAction close-soon, dan mengunci event saat closed', () => {
  assert.equal(isPanjatPreset({...panjatDefaults, sessionDurationSec: 45, autoKillLiveStudio: true}), true)
  assert.equal(isPanjatLiveRules({sessionDurationSec: 1800, autoKillLiveStudio: true}), true)

  const g = panjatPinang({...panjatDefaults, sessionDurationSec: 45, autoDemo: true})
  assert.equal(g.snapshot().liveSession.phase, 'open')
  assert.equal(g.snapshot().liveSession.remainingSec, 45)

  // Maju 16 detik -> sisa 29 detik -> masuk closing + suasana malam
  g.tick?.(16000)
  const closingSnap = g.snapshot()
  assert.equal(closingSnap.liveSession.phase, 'closing')
  assert.equal(closingSnap.liveSession.remainingSec, 29)
  assert.equal(closingSnap.phase.timeOfDay, 'night')

  // Maju 29 detik lagi -> closed -> event baru ditolak
  g.tick?.(29000)
  assert.equal(g.snapshot().liveSession.phase, 'closed')
  assert.equal(g.snapshot().liveSession.remainingSec, 0)
  const blockedRes = g.onEvent({
    id: 'late-1', source: 'simulator', timestamp: 1,
    user: {id: 'u1', username: 'Budi'}, type: 'COMMENT', data: {message: 'NAIK'}
  })
  assert.equal(blockedRes, 'ignored')

  // Uji hostAction('close-soon') pada sesi tanpa batas waktu (sessionDurationSec: 0)
  const g2 = panjatPinang({...panjatDefaults, sessionDurationSec: 0})
  assert.equal(g2.snapshot().liveSession.phase, 'open')
  assert.equal(g2.hostAction?.('close-soon'), true)
  assert.equal(g2.snapshot().liveSession.phase, 'closing')
  assert.equal(g2.snapshot().liveSession.remainingSec, 30)
})

test('Server panjat-pinang mendukung POST /api/session/close dan memicu End LIVE saja (Studio tetap terbuka) saat closed', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-pp-close-'))
  const db = join(dir, 'settings.db')
  const token = 'pp-close-token'
  let endCalls = 0
  let killCalls = 0
  const app = buildServer({
    gameId: 'panjat-pinang',
    token,
    database: db,
    evalChat: false,
    clock: true,
    liveStudioGraceMs: 40,
    liveStudio: {
      endStream: async () => {
        endCalls += 1
        return {ok: true, available: true, alreadyOffline: false, streamStatus: 0, detail: 'Mock end stream'}
      },
      stop: async () => {
        killCalls += 1
        return {ok: true, status: 'stopped', detail: 'Mock stopped'}
      }
    }
  })
  const origin = await app.listen({host: '127.0.0.1', port: 0})
  const auth = {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json'}

  try {
    await (await fetch(origin + '/api/session/start', {method: 'POST', headers: auth, body: '{}'})).text()
    // Aktifkan autoKill + durasi pendek lewat POST /api/live
    const liveRes = await fetch(origin + '/api/live', {
      method: 'POST', headers: auth, body: JSON.stringify({sessionDurationSec: 45, autoKillLiveStudio: true})
    })
    assert.equal(liveRes.status, 200)
    await liveRes.text()

    // Trigger manual Tutup 30d
    const closeRes = await fetch(origin + '/api/session/close', {method: 'POST', headers: auth, body: '{}'})
    assert.equal(closeRes.status, 200)
    const closeBody = await closeRes.json()
    assert.equal(closeBody.result, 'accepted')
    assert.equal(closeBody.liveSession.phase, 'closing')
    assert.equal(closeBody.liveSession.remainingSec, 30)

    // Tes cepat auto-kill dengan mengubah durasi menjadi 1 detik via live rules + menunggu timer
    const fastRes = await fetch(origin + '/api/live', {
      method: 'POST', headers: auth, body: JSON.stringify({sessionDurationSec: 1, autoKillLiveStudio: true})
    })
    assert.equal(fastRes.status, 200)
    await fastRes.text()

    await new Promise(r => setTimeout(r, 1250))
    assert.equal(endCalls, 1, 'End LIVE saja (endStream) harus dipanggil tepat 1 kali setelah closed')
    assert.equal(killCalls, 0, 'Aplikasi TikTok LIVE Studio tidak boleh ditutup paksa (stop=0)')
  } finally {
    await app.close()
    rmSync(dir, {recursive: true, force: true})
  }
})

test('apps/renderer-panjat-pinang/closing.ts mengelola Opening Curtain (ready->running), Closing Shutter (10d->0d), Plakat Hall of Fame & dispose', () => {
  assert.equal(panjatShutterProgress(undefined), 0)
  assert.equal(panjatShutterProgress({durationSec: 60, elapsedSec: 10, remainingSec: 50, phase: 'open'}), 0)
  assert.equal(panjatShutterProgress({durationSec: 60, elapsedSec: 45, remainingSec: 15, phase: 'closing'}), 0)
  assert.equal(panjatShutterProgress({durationSec: 60, elapsedSec: 55, remainingSec: 5, phase: 'closing'}), 0.5)
  assert.equal(panjatShutterProgress({durationSec: 60, elapsedSec: 60, remainingSec: 0, phase: 'closed'}), 1)

  const prevDoc = (globalThis as {document?: unknown}).document
  ;(globalThis as {document?: unknown}).document = {
    createElement: (tag: string) => new FakeEl(tag)
  }
  try {
    const stage = new FakeEl('div')
    const overlay = createPanjatClosingOverlay(stage as unknown as HTMLElement)
    const makeSnap = (status: 'ready' | 'running', liveSession: NonNullable<PanjatSnapshot['state']>['liveSession']): PanjatSnapshot => ({
      version: 1,
      gameId: 'panjat-pinang',
      sessionId: 's1',
      seq: 1,
      status,
      state: {
        versionTag: 'v1.0.0',
        quality: 'medium',
        runState: 'CLIMBING',
        stateRemainingSec: 0,
        heightM: 2,
        maxHeightM: 15,
        oilLevel: 15,
        cliffhanger: {active: false, remainingSec: 0, rescuesNeeded: 3},
        climber: null,
        queue: [],
        giftBufferCount: 0,
        phase: {id: 'warmup', label: 'Fase 1', timeOfDay: 'day', scoreMultiplier: 1, wave: 1, elapsedSec: 0, totalSec: 3600},
        hallOfFame: [{username: 'SariMelati', wins: 3, bestPrize: 'Sepeda 17-an'}],
        totalWins: 3,
        giftMenu: [],
        coinStats: {totalCoins: 100, verifiedCoins: 0, giftCount: 5, giftEvents: 5},
        liveSession
      }
    })

    // ready -> running memicu opening curtain
    overlay.update(makeSnap('ready', {durationSec: 60, elapsedSec: 0, remainingSec: 60, phase: 'open'}))
    overlay.update(makeSnap('running', {durationSec: 60, elapsedSec: 1, remainingSec: 59, phase: 'open'}))
    const openEl = stage.children.find(c => c.className.includes('pp-opening'))
    assert.ok(openEl && openEl.className.includes('is-opening'), 'transisi ready -> running harus memicu animasi Buka Tirai')

    // closed -> tirai menutup penuh 100% + tampilkan Hall of Fame
    overlay.update(makeSnap('running', {durationSec: 60, elapsedSec: 60, remainingSec: 0, phase: 'closed'}))
    const shutter = stage.children.find(c => c.className.includes('pp-curtain'))
    assert.ok(shutter && shutter.className.includes('is-closed'))
    assert.equal(shutter.style['--shutter'], '1')

    overlay.dispose()
    assert.equal(stage.children.length, 0)
  } finally {
    ;(globalThis as {document?: unknown}).document = prevDoc
  }
})
