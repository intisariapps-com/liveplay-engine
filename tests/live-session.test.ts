import assert from 'node:assert/strict'
import test from 'node:test'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults, isLiveRules, isPreset} from '../games/warung-bakso/preset.ts'
import {resolveLedText} from '../apps/renderer/board.ts'
import {closingShutterProgress, createClosingOverlay, formatSessionTimer} from '../apps/renderer/closing.ts'
import {buildServer} from '../apps/server/index.ts'
import type {Snapshot} from '../packages/client/index.ts'

test('Timer sesi live valid di preset & liveRules (0 = bebas, 45d..43200d)', () => {
  assert.equal(isPreset({...defaults, sessionDurationSec: 3600}), true)
  assert.equal(isPreset({...defaults, sessionDurationSec: 7200}), true)
  assert.equal(isPreset({...defaults, sessionDurationSec: 0}), true)
  assert.equal(isPreset({...defaults, sessionDurationSec: -1}), false)
  assert.equal(isPreset({...defaults, sessionDurationSec: 99999}), false)

  assert.equal(isLiveRules({cooldown: 0, sessionDurationSec: 3600}), true)
  assert.equal(isLiveRules({cooldown: 0, sessionDurationSec: -5}), false)
})

test('State machine sesi live: open -> closing (30d terakhir) -> closed (tolak pesanan baru), beku saat jeda, dan pulih saat reset', () => {
  const session = createSession({
    gameId: 'warung-bakso',
    create: () => restaurant({...defaults, sessionDurationSec: 45})
  })
  session.start()
  const sid = session.snapshot().sessionId

  // Awal: 45 detik tersisa -> phase 'open'
  let live = session.snapshot().state!.liveSession!
  assert.equal(live.durationSec, 45)
  assert.equal(live.remainingSec, 45)
  assert.equal(live.phase, 'open')

  // Maju 14 detik (sisa 31 detik) -> masih 'open'
  for (let i = 0; i < 140; i++) session.tick(100)
  live = session.snapshot().state!.liveSession!
  assert.equal(live.remainingSec, 31)
  assert.equal(live.phase, 'open')

  // Jeda membekukan waktu sesi
  session.pause()
  for (let i = 0; i < 50; i++) session.tick(100)
  assert.equal(session.snapshot().state!.liveSession!.remainingSec, 31)
  session.resume()

  // Maju 2 detik (sisa 29 detik <= 30) -> masuk 'closing'
  for (let i = 0; i < 20; i++) session.tick(100)
  live = session.snapshot().state!.liveSession!
  assert.equal(live.remainingSec, 29)
  assert.equal(live.phase, 'closing')

  // Saat closing, suasana otomatis beralih ke malam (jika mode auto)
  assert.equal(session.snapshot().state!.ambience.scene, 'malam')

  // Maju 29 detik lagi -> sisa 0 -> 'closed'
  for (let i = 0; i < 290; i++) session.tick(100)
  live = session.snapshot().state!.liveSession!
  assert.equal(live.remainingSec, 0)
  assert.equal(live.phase, 'closed')

  // Saat warung tutup ('closed'), pesanan baru & gift ditolak (ignored) agar rekap skor final terkunci jujur
  const resOrder = session.dispatch(
    {id: 'late-ord', source: 'simulator', timestamp: 1, user: {id: 'u1', username: 'Budi'}, type: 'COMMENT', data: {message: 'bakso'}},
    sid
  )
  assert.equal(resOrder, 'ignored')

  // Reset memulihkan sesi kembali ke 'open' dengan sisa 45 detik
  session.reset()
  live = session.snapshot().state!.liveSession!
  assert.equal(live.phase, 'open')
  assert.equal(live.remainingSec, 45)
})

test('POST /api/session/close langsung memicu hitung mundur penutupan 30 detik bahkan pada sesi tanpa batas', async () => {
  const token = 'test-live-close-token'
  const app = buildServer({token, clock: false, autoStart: true, evalChat: false})
  try {
    const origin = await app.listen({host: '127.0.0.1', port: 0})
    const res = await fetch(`${origin}/api/session/close`, {
      method: 'POST',
      headers: {authorization: `Bearer ${token}`, 'content-type': 'application/json'},
      body: '{}'
    })
    assert.equal(res.status, 200)
    const body = await res.json() as {result: string; liveSession?: {phase: string; remainingSec: number}}
    assert.equal(body.result, 'accepted')
    assert.equal(body.liveSession?.phase, 'closing')
    assert.equal(body.liveSession?.remainingSec, 30)
  } finally {
    await app.close()
  }
})

test('Renderer closing: formatSessionTimer, closingShutterProgress, LED 3D, dan DOM overlay penutupan warung', () => {
  assert.equal(formatSessionTimer(3665), '01:01:05')
  assert.equal(formatSessionTimer(29), '00:29')
  assert.equal(closingShutterProgress({durationSec: 60, elapsedSec: 40, remainingSec: 20, phase: 'closing'}), 0)
  assert.equal(closingShutterProgress({durationSec: 60, elapsedSec: 55, remainingSec: 5, phase: 'closing'}), 0.5)
  assert.equal(closingShutterProgress({durationSec: 60, elapsedSec: 60, remainingSec: 0, phase: 'closed'}), 1)

  const closingSnap: Snapshot = {
    version: 1,
    gameId: 'warung-bakso',
    sessionId: 's1',
    seq: 2,
    status: 'running',
    state: {
      customers: [],
      scores: [{id: 'u1', username: 'Budi', points: 12}],
      servedTotal: 15,
      effects: {steam: 0, lamp: 0, rain: 0},
      liveSession: {durationSec: 3600, elapsedSec: 3575, remainingSec: 25, phase: 'closing'}
    }
  }
  assert.match(resolveLedText(closingSnap, false).text, /TUTUP.*25/)

  const closedSnap: Snapshot = {
    ...closingSnap,
    seq: 3,
    state: {
      ...closingSnap.state!,
      liveSession: {durationSec: 3600, elapsedSec: 3600, remainingSec: 0, phase: 'closed'}
    }
  }
  assert.match(resolveLedText(closedSnap, false).text, /WARUNG TUTUP/)

  // Minimal fake DOM untuk memverifikasi createClosingOverlay & dispose()
  class FakeEl {
    tagName: string
    className = ''
    textContent = ''
    hidden = false
    style: Record<string, string> = {}
    children: FakeEl[] = []
    parent: FakeEl | null = null
    constructor(tag: string) { this.tagName = tag }
    append(...nodes: FakeEl[]) {
      for (const n of nodes) { n.remove(); n.parent = this; this.children.push(n) }
    }
    replaceChildren(...nodes: FakeEl[]) {
      for (const c of this.children) c.parent = null
      this.children = []
      this.append(...nodes)
    }
    remove() {
      if (!this.parent) return
      this.parent.children = this.parent.children.filter(c => c !== this)
      this.parent = null
    }
  }
  const prevDoc = (globalThis as {document?: unknown}).document
  ;(globalThis as {document?: unknown}).document = {createElement: (tag: string) => new FakeEl(tag)}
  try {
    const stage = new FakeEl('div')
    const closing = createClosingOverlay(stage as unknown as HTMLElement)
    closing.update(closedSnap)
    const shutter = stage.children.find(c => c.className.includes('closing-shutter'))
    assert.ok(shutter && !shutter.hidden, 'tirai rolling shutter harus tampil penuh saat closed')
    assert.equal(shutter.style['--shutter'], '1')
    closing.dispose()
    assert.equal(stage.children.length, 0)
  } finally {
    if (prevDoc === undefined) delete (globalThis as {document?: unknown}).document
    else (globalThis as {document?: unknown}).document = prevDoc
  }
})
