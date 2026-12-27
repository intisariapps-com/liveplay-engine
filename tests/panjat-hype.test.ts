import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createPanjatHypeTank,
  PANJAT_HYPE_RULES_V2,
  panjatLevelThresholdsForWave,
  panjatLikeTargetForWave
} from '../games/panjat-pinang/hype-tank.ts'

test('Panjat V2 Bagian 1: konversi energi (Like, Follow, NAIK, LICIN, Gift 1k=+15⚡) & Zona Sniping 85%-99%', () => {
  assert.equal(PANJAT_HYPE_RULES_V2.coinToEnergy, 15)
  assert.equal(PANJAT_HYPE_RULES_V2.followEnergy, 40)
  assert.equal(PANJAT_HYPE_RULES_V2.naikEnergy, 6)
  assert.equal(PANJAT_HYPE_RULES_V2.licinEnergy, 4)
  assert.deepEqual(panjatLevelThresholdsForWave(1), [100, 300, 700, 1500, 3000])
  assert.deepEqual(panjatLevelThresholdsForWave(2), [112, 336, 784, 1680, 3360])
  assert.equal(panjatLikeTargetForWave(1), 50)
  assert.equal(panjatLikeTargetForWave(2), 73)
  assert.equal(panjatLikeTargetForWave(20), 1000)

  const tank = createPanjatHypeTank()
  assert.deepEqual(tank.addFollow('Dimas'), []) // +40
  assert.deepEqual(tank.addLikes('Sari', 50), []) // +25 -> 65
  for (let i = 0; i < 3; i++) tank.addNaik('Budi') // +18 -> 83
  tank.addLicin('Tono') // +4 -> 87 / 100 (87% >= 85% -> Zona Sniping!)
  const sn = tank.snapshot()
  assert.equal(sn.energy, 87)
  assert.equal(sn.sniping, true)

  const bursts = tank.addGift('Rina', 1) // +15 -> 102 -> Lv.1!
  assert.equal(bursts.length, 1)
  assert.equal(bursts[0].level, 1)
  assert.equal(bursts[0].finisher, 'Rina')
  assert.equal(bursts[0].giftKey, 'jarihati')
  assert.equal(tank.snapshot().lastFinisher?.username, 'Rina')
})

test('Panjat V2 Bagian 1: Overflow Bank (Zero Lost Coins), FINALE_LOCK 6 dtk, Wave Rollover, Drain 160/dtk & Idle Decay', () => {
  const tank = createPanjatHypeTank()
  // Gift 500 koin = +7.500⚡ -> tembus Lv.1..Lv.5 (3.000), sisa 4.500⚡ masuk overflowBank + FINALE_LOCK 6 dtk!
  const bursts = tank.addGift('SultanRaka', 500)
  assert.equal(bursts.length, 5)
  assert.equal(bursts[4].level, 5)
  assert.equal(bursts[4].giftKey, 'galaxy')
  assert.equal(bursts[4].isFinale, true)
  assert.equal(tank.snapshot().finaleLockSec, 6)
  assert.equal(tank.snapshot().overflowBank, 4500)

  // Aksi masuk saat FINALE_LOCK tetap aman di overflowBank
  assert.deepEqual(tank.addFollow('FollowerBaru'), [])
  assert.equal(tank.snapshot().overflowBank, 4540)

  // Lewati 6 detik FINALE_LOCK -> masuk Wave 2!
  tank.tick(6000)
  assert.equal(tank.snapshot().wave, 2)
  assert.equal(tank.snapshot().likeTarget, 73)
  assert.equal(tank.snapshot().energy, 0)

  // Drain bertahap 160⚡/dtk di Wave 2 (hanya saat isClimbing=true)
  assert.deepEqual(tank.tick(1000, false), [], 'saat bukan CLIMBING overflow ditahan aman')
  const drained = tank.tick(1000, true)
  assert.equal(drained.length, 1)
  assert.equal(drained[0].level, 1)
  assert.equal(tank.snapshot().energy, 160)
  assert.equal(tank.snapshot().overflowBank, 4540 - 160)

  // Idle Decay saat sepi 60 dtk pada tangki tanpa overflow
  const t2 = createPanjatHypeTank()
  t2.addGift('A', 200) // 3000 pas -> overflow 0
  t2.tick(6000) // Wave 2, likeTarget 73
  assert.equal(t2.snapshot().likeTarget, 73)
  t2.tick(60000, true) // -20% -> 58
  assert.equal(t2.snapshot().likeTarget, 58)
  t2.tick(60000, true) // floor 50
  assert.equal(t2.snapshot().likeTarget, 50)
})

test('Panjat V2 Bagian 2: integrasi play.ts (Like/Follow/NAIK/LICIN, Rose/VIP + 3 Bypass, Lv.5 Roket Puncak & Hall of Fame permanen)', async () => {
  const {createSession} = await import('../packages/core/index.ts')
  const {panjatPinang} = await import('../games/panjat-pinang/play.ts')
  const {PANJAT_V2_TIERS, PANJAT_SIGNATURE_BYPASS, simulatorPanjatGift} = await import('../games/panjat-pinang/gifts.ts')

  assert.equal(PANJAT_V2_TIERS.length, 4)
  assert.equal(PANJAT_SIGNATURE_BYPASS.length, 3)

  const s = createSession({gameId: 'panjat-pinang', create: () => panjatPinang()})
  s.start()
  const sid = s.snapshot().sessionId
  assert.equal(s.snapshot().state?.giftMode, 'v2-hype')

  // Follow (+40⚡) + Like 50 (+25⚡) + 4x NAIK (+24⚡) -> total 89⚡ (Zona Sniping 89%), Dimas di 2.0m
  assert.equal(s.dispatch({id: 'f1', source: 'simulator', timestamp: 1, user: {id: 'u1', username: 'Dimas'}, type: 'FOLLOW', data: {}}, sid), 'accepted')
  assert.equal(s.dispatch({id: 'l1', source: 'simulator', timestamp: 2, user: {id: 'u2', username: 'Sari'}, type: 'LIKE', data: {count: 50}}, sid), 'accepted')
  for (let i = 0; i < 4; i++) {
    s.dispatch({id: `n${i}`, source: 'simulator', timestamp: 3 + i, user: {id: 'u1', username: 'Dimas'}, type: 'COMMENT', data: {message: 'NAIK'}}, sid)
  }
  assert.equal(s.snapshot().state?.hype?.energy, 89)
  assert.equal(s.snapshot().state?.hype?.sniping, true)
  assert.equal(s.snapshot().state?.climber?.username, 'Dimas')

  // Rose 1k (Sari) masuk antrian + setor +15⚡ -> 104⚡ (tembus Lv.1 Dorongan Kapur +1.5m -> 3.5m!)
  const rose = simulatorPanjatGift('rose')
  s.dispatch({id: 'r1', source: 'simulator', timestamp: 10, user: {id: 'u2', username: 'Sari'}, type: 'GIFT', data: {...rose, count: 1, streakId: 'r1', final: true}}, sid)
  assert.equal(s.snapshot().state?.queue[0]?.username, 'Sari')
  assert.equal(s.snapshot().state?.hype?.energy, 104)
  assert.ok((s.snapshot().state?.heightM ?? 0) >= 3)

  // Signature Bypass Donat (30k = +450⚡) -> oli langsung naik (+30%) & tembus Lv.2 (masuk buffer 0.65d)
  const oilBefore = s.snapshot().state?.oilLevel ?? 0
  const donat = simulatorPanjatGift('donat')
  s.dispatch({id: 'd1', source: 'simulator', timestamp: 11, user: {id: 'u3', username: 'Troll'}, type: 'GIFT', data: {...donat, count: 1, streakId: 'd1', final: true}}, sid)
  assert.ok((s.snapshot().state?.oilLevel ?? 0) > oilBefore)
  assert.ok((s.snapshot().state?.hype?.energy ?? 0) >= 500)

  // Sultan kirim Money Gun 500k (+7.500⚡) -> Lv.5 Roket Puncak -> WIN_SUMMIT + Hall of Fame + overflowBank!
  const mg = simulatorPanjatGift('moneygun')
  s.dispatch({id: 'mg1', source: 'simulator', timestamp: 12, user: {id: 'u4', username: 'SultanRaka'}, type: 'GIFT', data: {...mg, count: 1, streakId: 'mg1', final: true}}, sid)
  const winSt = s.snapshot().state!
  assert.equal(winSt.runState, 'WIN_SUMMIT')
  assert.ok((winSt.hype?.overflowBank ?? 0) > 4000)
  assert.equal(winSt.hallOfFame[0]?.username, 'Dimas')

  // Lewati 7 detik (WIN_SUMMIT 5s + HANDOVER 2s & FINALE_LOCK 6s) -> masuk Wave 2, Hall of Fame TETAP terjaga!
  for (let i = 0; i < 7; i++) s.tick(1000)
  const w2 = s.snapshot().state!
  assert.equal(w2.hype?.wave, 2)
  assert.equal(w2.hallOfFame[0]?.username, 'Dimas')

  // Sakelar live ke v1-legacy tanpa reset sesi
  assert.equal(s.configure({giftMode: 'v1-legacy'}), true)
  assert.equal(s.snapshot().state?.giftMode, 'v1-legacy')
})

test('Panjat V2 Bagian 3: HUD 9:16 2-Baris V2 menggantikan papan 14-chip, toggle v1-legacy, Wave di plakat & dispose 0 leak', async () => {
  const {createSession} = await import('../packages/core/index.ts')
  const {panjatPinang} = await import('../games/panjat-pinang/play.ts')
  const {panjatDefaults} = await import('../games/panjat-pinang/preset.ts')
  const {createPanjatHud} = await import('../apps/renderer-panjat/hud.ts')
  const {createPanjatClosingOverlay} = await import('../apps/renderer-panjat/closing.ts')
  const {simulatorPanjatGift} = await import('../games/panjat-pinang/gifts.ts')

  class FakeEl {
    tagName: string
    className = ''
    textContent = ''
    innerHTML = ''
    hidden = false
    style: Record<string, unknown> = {
      setProperty(this: Record<string, unknown>, k: string, v: string) { this[k] = v }
    }
    children: FakeEl[] = []
    parent: FakeEl | null = null
    classList = {
      toggle: (cls: string, force?: boolean) => {
        const set = new Set(this.className.split(/\s+/).filter(Boolean))
        if (force === undefined ? !set.has(cls) : force) set.add(cls)
        else set.delete(cls)
        this.className = [...set].join(' ')
      }
    }
    constructor(tag: string) { this.tagName = tag.toUpperCase() }
    append(...nodes: FakeEl[]) {
      for (const n of nodes) { n.parent = this; this.children.push(n) }
    }
    replaceChildren(...nodes: FakeEl[]) {
      this.children = []
      this.append(...nodes)
    }
    remove() {
      if (!this.parent) return
      const i = this.parent.children.indexOf(this)
      if (i >= 0) this.parent.children.splice(i, 1)
      this.parent = null
    }
    find(cls: string): FakeEl | undefined {
      if (this.className.split(/\s+/).includes(cls)) return this
      for (const c of this.children) {
        const hit = c.find(cls)
        if (hit) return hit
      }
      return undefined
    }
  }

  const prevDoc = (globalThis as {document?: unknown}).document
  ;(globalThis as {document?: unknown}).document = {createElement: (tag: string) => new FakeEl(tag)}
  try {
    const stage = new FakeEl('div')
    const hud = createPanjatHud(stage as unknown as HTMLElement)
    const closing = createPanjatClosingOverlay(stage as unknown as HTMLElement)
    const s = createSession({gameId: 'panjat-pinang', create: () => panjatPinang({...panjatDefaults, sessionDurationSec: 60})})
    s.start()
    const sid = s.snapshot().sessionId

    s.dispatch({id: 'f1', source: 'simulator', timestamp: 1, user: {id: 'u1', username: 'Dimas'}, type: 'FOLLOW', data: {}}, sid)
    s.dispatch({id: 'l1', source: 'simulator', timestamp: 2, user: {id: 'u2', username: 'Sari'}, type: 'LIKE', data: {count: 50}}, sid)
    for (let i = 0; i < 4; i++) {
      s.dispatch({id: `n${i}`, source: 'simulator', timestamp: 3 + i, user: {id: 'u1', username: 'Dimas'}, type: 'COMMENT', data: {message: 'NAIK'}}, sid)
    }

    // Mode V2: .pp-hype-hud aktif, .pp-gifts tersembunyi, Zona Sniping aktif
    hud.update(s.snapshot() as never, true, 1)
    const hypeRoot = stage.find('pp-hype-hud')!
    const giftBoard = stage.find('pp-gifts')!
    const tank = stage.find('pp-hype-tank')!
    assert.equal(hypeRoot.hidden, false)
    assert.equal(giftBoard.hidden, true)
    assert.ok(tank.className.includes('is-sniping'))

    // Rose memicu Lv.1 -> banner menampilkan PENENTU LEDAKAN
    const rose = simulatorPanjatGift('rose')
    s.dispatch({id: 'r1', source: 'simulator', timestamp: 10, user: {id: 'u2', username: 'Sari'}, type: 'GIFT', data: {...rose, count: 1, streakId: 'r1', final: true}}, sid)
    hud.update(s.snapshot() as never, true, 2)
    assert.match(stage.find('pp-banner')!.textContent, /PENENTU LEDAKAN: @Sari/)

    // Toggle live ke v1-legacy -> .pp-hype-hud sembunyi, .pp-gifts kembali muncul
    s.configure({giftMode: 'v1-legacy'})
    hud.update(s.snapshot() as never, true, 3)
    assert.equal(hypeRoot.hidden, true)
    assert.equal(giftBoard.hidden, false)

    // Plakat tutup menyertakan Wave
    s.configure({giftMode: 'v2-hype', sessionDurationSec: 5})
    for (let i = 0; i < 5; i++) s.tick(1000)
    closing.update(s.snapshot() as never)
    assert.match(stage.find('pp-closed-stats')!.textContent, /Wave 1/)

    hud.dispose()
    closing.dispose()
    assert.equal(stage.children.length, 0)
  } finally {
    ;(globalThis as {document?: unknown}).document = prevDoc
  }
})

test('Panjat V2 Bagian 4: POST /api/live mengganti giftMode v2-hype <-> v1-legacy secara live tanpa reset sesi', async () => {
  const {mkdtempSync, rmSync} = await import('node:fs')
  const {tmpdir} = await import('node:os')
  const {join} = await import('node:path')
  const {buildServer} = await import('../apps/server/index.ts')

  const dir = mkdtempSync(join(tmpdir(), 'pp-v2-live-'))
  const token = 'pp-v2-token'
  const app = buildServer({gameId: 'panjat-pinang', token, database: join(dir, 's.db'), evalChat: false})
  const base = await app.listen({host: '127.0.0.1', port: 0})
  const h = {'content-type': 'application/json', Authorization: `Bearer ${token}`}
  try {
    const rStart = await fetch(`${base}/api/session/start`, {method: 'POST', headers: h, body: '{}'})
    assert.equal(rStart.status, 200)
    await rStart.text()

    const rOp0 = await fetch(`${base}/api/operator`, {method: 'POST', headers: h, body: '{}'})
    assert.equal(rOp0.status, 200)
    const op0 = await rOp0.json() as {preset: {giftMode?: string}}
    assert.equal(op0.preset.giftMode, 'v2-hype')

    const rLive = await fetch(`${base}/api/live`, {method: 'POST', headers: h, body: JSON.stringify({giftMode: 'v1-legacy'})})
    assert.equal(rLive.status, 200)
    await rLive.text()
    const rOp1 = await fetch(`${base}/api/operator`, {method: 'POST', headers: h, body: '{}'})
    const op1 = await rOp1.json() as {preset: {giftMode?: string}}
    assert.equal(op1.preset.giftMode, 'v1-legacy')

    const rBack = await fetch(`${base}/api/live`, {method: 'POST', headers: h, body: JSON.stringify({giftMode: 'v2-hype'})})
    assert.equal(rBack.status, 200)
    await rBack.text()
    const rOp2 = await fetch(`${base}/api/operator`, {method: 'POST', headers: h, body: '{}'})
    const op2 = await rOp2.json() as {preset: {giftMode?: string}}
    assert.equal(op2.preset.giftMode, 'v2-hype')
  } finally {
    await app.close()
    rmSync(dir, {recursive: true, force: true})
  }
})
