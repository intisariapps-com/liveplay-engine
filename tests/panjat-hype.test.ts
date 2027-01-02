import {confirmPanjatPresence} from './helpers/panjat-presence.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createPanjatHypeTank,
  PANJAT_HYPE_RULES_V2,
  panjatLevelThresholdsForWave,
  panjatLikeTargetForWave
} from '../games/panjat-pinang/hype-tank.ts'

test('Panjat V3 Bagian 1: konversi energi (Like, Follow, Share, PINANG, NAIK/LICIN, Gift 1k=+15⚡) & Zona Sniping 85%-99%', () => {
  assert.equal(PANJAT_HYPE_RULES_V2.coinToEnergy, 15)
  assert.equal(PANJAT_HYPE_RULES_V2.followEnergy, 40)
  assert.equal(PANJAT_HYPE_RULES_V2.shareEnergy, 30)
  assert.equal(PANJAT_HYPE_RULES_V2.pinangEnergy, 6)
  assert.equal(PANJAT_HYPE_RULES_V2.naikEnergy, 4)
  assert.equal(PANJAT_HYPE_RULES_V2.licinEnergy, 4)
  assert.deepEqual(panjatLevelThresholdsForWave(1), [100, 300, 700, 1500, 3000])
  assert.deepEqual(panjatLevelThresholdsForWave(2), [112, 336, 784, 1680, 3360])
  assert.equal(panjatLikeTargetForWave(1), 50)
  assert.equal(panjatLikeTargetForWave(2), 73)
  assert.equal(panjatLikeTargetForWave(20), 1000)

  const tank = createPanjatHypeTank()
  assert.deepEqual(tank.addFollow('Dimas'), []) // +40
  assert.deepEqual(tank.addLikes('Sari', 50), []) // +25 -> 65
  assert.equal(tank.consumeLikeRewards(), 1)
  for (let i = 0; i < 3; i++) tank.addPinang('Budi') // +18 -> 83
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

test('Panjat V3 Fase 3: Dual-Layer play.ts (PINANG/Follow/Share/Like Lap Kapur, Universal Gift Queue, 3 Bypass, Sultan Board, Fatigue & Wave Rollover tanpa reset antrian)', async () => {
  const {createSession} = await import('../packages/core/index.ts')
  const {panjatPinang} = await import('../games/panjat-pinang/play.ts')
  const {panjatDefaults} = await import('../games/panjat-pinang/preset.ts')
  const {PANJAT_V3_TIERS, PANJAT_SIGNATURE_BYPASS, simulatorPanjatGift} = await import('../games/panjat-pinang/gifts.ts')

  assert.equal(PANJAT_V3_TIERS.length, 4)
  assert.deepEqual(PANJAT_SIGNATURE_BYPASS.map(b => b.key), ['cabai', 'donat', 'corgi'])

  const s = createSession({gameId: 'panjat-pinang', create: () => panjatPinang({...panjatDefaults, hypeOverflowCap: 'unlimited'})})
  s.start()
  const sid = s.snapshot().sessionId
  assert.equal(s.snapshot().state?.versionTag, 'v3.0.0')
  assert.equal(s.snapshot().state?.giftMode, 'v2-hype')

  // 1. Follow Dimas (+40⚡, +2🏆, Ikat Kepala +15% stamina -> naik ke tiang)
  assert.equal(s.dispatch({id: 'f1', source: 'simulator', timestamp: 1, user: {id: 'u1', username: 'Dimas'}, type: 'FOLLOW', data: {}}, sid), 'accepted')
  confirmPanjatPresence(s, 'u1', 'Dimas')
  assert.equal(s.snapshot().state?.climber?.username, 'Dimas')
  assert.equal(s.snapshot().state?.climber?.chalkBonusPct, 15)

  // 2. Like 50 oleh Sari (+25⚡ + Lap Kapur: oli -8%, naik +0.5m, TIDAK masuk antrian!)
  const oilBeforeLike = s.snapshot().state!.oilLevel
  const hBeforeLike = s.snapshot().state!.heightM
  assert.equal(s.dispatch({id: 'l1', source: 'simulator', timestamp: 2, user: {id: 'u2', username: 'Sari'}, type: 'LIKE', data: {count: 50}}, sid), 'accepted')
  assert.equal(s.snapshot().state?.queue.length, 0, 'Like tidak boleh masuk antrian')
  assert.ok(s.snapshot().state!.oilLevel < oilBeforeLike)
  assert.ok(s.snapshot().state!.heightM >= hBeforeLike + 0.49)

  // 3. Komentar PINANG (+6⚡, +1🏆, daftar Reguler) vs SHARE (+30⚡, +2🏆, Fast-Track salip PINANG + shield 2 dtk!)
  assert.equal(s.dispatch({id: 'p1', source: 'simulator', timestamp: 3, user: {id: 'u3', username: 'Budi'}, type: 'COMMENT', data: {message: 'PINANG'}}, sid), 'accepted')
  assert.equal(s.dispatch({id: 'sh1', source: 'simulator', timestamp: 4, user: {id: 'u4', username: 'Rina'}, type: 'SHARE', data: {}}, sid), 'accepted')
  // Total: 40 + 25 + 6 + 30 = 101⚡ -> langsung tembus Lv.1! Rina (Share Fast-Track) berada di depan Budi (PINANG)!
  assert.deepEqual(s.snapshot().state?.queue.map(c => c.username), ['Rina', 'Budi'])
  assert.equal(s.snapshot().state?.queue[0]?.shieldSec, 2)

  // 4. NAIK & LICIN (+4⚡) tidak masuk antrian
  assert.equal(s.dispatch({id: 'nk1', source: 'simulator', timestamp: 5, user: {id: 'u9', username: 'Dueler'}, type: 'COMMENT', data: {message: 'NAIK'}}, sid), 'accepted')
  assert.equal(s.snapshot().state?.queue.length, 2)

  // 5. Gift asing 15 koin (>=10k = VIP Tier 2!) otomatis Salip #1 + Shield 4 dtk + Poin Sultan!
  assert.equal(s.dispatch({id: 'g-any', source: 'tikfinity', timestamp: 6, user: {id: 'u5', username: 'TamuVIP'}, type: 'GIFT', data: {giftId: '99999', giftName: 'Kado Asing', coins: 15, count: 1, streakId: 'g-any', final: true}}, sid), 'accepted')
  assert.equal(s.snapshot().state?.queue[0]?.username, 'TamuVIP')
  assert.equal(s.snapshot().state?.queue[0]?.vip, true)
  assert.equal(s.snapshot().state?.queue[0]?.shieldSec, 4)

  // 6. Signature Bypass Cabai (1k = +15⚡, oli +8%, masuk antrian reguler berbayar di atas Fast-Track!)
  const oilBeforeCabai = s.snapshot().state!.oilLevel
  const cabai = simulatorPanjatGift('cabai')
  assert.equal(s.dispatch({id: 'cb1', source: 'simulator', timestamp: 7, user: {id: 'u6', username: 'TrollCabai'}, type: 'GIFT', data: {...cabai, count: 1, streakId: 'cb1', final: true}}, sid), 'accepted')
  assert.ok(s.snapshot().state!.oilLevel > oilBeforeCabai)
  assert.equal(s.snapshot().state?.queue[1]?.username, 'TrollCabai')

  // 7. Sultan kirim Money Gun 500k (+7.500⚡, +1.000🏆) -> Lv.5 Grand Finale Galaxy + FEVER 2× + overflowBank!
  const mg = simulatorPanjatGift('moneygun')
  assert.equal(s.dispatch({id: 'mg1', source: 'simulator', timestamp: 8, user: {id: 'u7', username: 'SultanRaka'}, type: 'GIFT', data: {...mg, count: 1, streakId: 'mg1', final: true}}, sid), 'accepted')
  const stFinale = s.snapshot().state!
  assert.ok((stFinale.hype?.overflowBank ?? 0) > 4000)
  assert.equal(stFinale.phase.scoreMultiplier, 2)
  assert.equal(stFinale.sultanBoard?.[0]?.username, 'SultanRaka')
  assert.equal(stFinale.queue[0]?.username, 'SultanRaka')

  // 8. Lewati 6 detik FINALE_LOCK -> masuk Wave 2! Antrian, Sultan Board, & pemanjat TIDAK di-reset!
  for (let i = 0; i < 6; i++) s.tick(1000)
  const w2 = s.snapshot().state!
  assert.equal(w2.hype?.wave, 2)
  assert.ok(w2.queue.length >= 3, 'Antrian aktif tetap terjaga lintas Wave')
  assert.equal(w2.sultanBoard?.[0]?.username, 'SultanRaka', 'Papan Sultan tetap terjaga lintas Wave')

  // 9. Fatigue Timer Hard Cap 120 dtk mencegah antrian macet (pakai sesi baru yang bersih)
  const sFat = createSession({gameId: 'panjat-pinang', create: () => panjatPinang()})
  sFat.start()
  const fid = sFat.snapshot().sessionId
  sFat.dispatch({id: 'fp1', source: 'simulator', timestamp: 1, user: {id: 'f1', username: 'Lama'}, type: 'COMMENT', data: {message: 'PINANG'}}, fid)
  confirmPanjatPresence(sFat, 'f1', 'Lama')
  // Jaga pemanjat tetap di tengah tiang (< 6m) agar tidak jatuh maupun menang puncak, lalu buktikan hard cap di 120 dtk!
  for (let sec = 1; sec <= 120; sec++) {
    if ((sFat.snapshot().state?.heightM ?? 0) < 6) {
      sFat.dispatch({id: `keep-${sec}`, source: 'simulator', timestamp: sec + 10, user: {id: 'h', username: 'Help'}, type: 'COMMENT', data: {message: 'NAIK'}}, fid)
    }
    sFat.tick(1000)
    if (sFat.snapshot().state?.runState === 'FAIL_SPLASH') break
  }
  assert.equal(sFat.snapshot().state?.runState, 'FAIL_SPLASH')

  // Sakelar live ke v1-legacy tanpa reset sesi
  assert.equal(s.configure({giftMode: 'v1-legacy'}), true)
  assert.equal(s.snapshot().state?.giftMode, 'v1-legacy')
})

test('Panjat V2 Bagian 3: HUD 9:16 2-Baris V2 menggantikan papan 14-chip, toggle v1-legacy, Wave di plakat & dispose 0 leak', async () => {
  const {createSession} = await import('../packages/core/index.ts')
  const {panjatPinang} = await import('../games/panjat-pinang/play.ts')
  const {panjatDefaults} = await import('../games/panjat-pinang/preset.ts')
  const {createPanjatHud} = await import('../apps/renderer-panjat-pinang/hud.ts')
  const {createPanjatClosingOverlay} = await import('../apps/renderer-panjat-pinang/closing.ts')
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
    confirmPanjatPresence(s, 'u1', 'Dimas')
    s.tick(250) // Drain the follow energy deferred during the presence call.
    s.dispatch({id: 'l1', source: 'simulator', timestamp: 2, user: {id: 'u2', username: 'Sari'}, type: 'LIKE', data: {count: 50}}, sid)
    for (let i = 0; i < 4; i++) {
      s.dispatch({id: `p${i}`, source: 'simulator', timestamp: 3 + i, user: {id: `p${i}`, username: `Warga${i}`}, type: 'COMMENT', data: {message: 'PINANG'}}, sid)
    }

    // Mode V3: .pp-hype-hud aktif, .pp-gifts tersembunyi, Zona Sniping aktif, Antrian X/8 & Sultan #1 tampil
    hud.update(s.snapshot() as never, true, 1)
    const hypeRoot = stage.find('pp-hype-hud')!
    const giftBoard = stage.find('pp-gifts')!
    const tank = stage.find('pp-hype-tank')!
    assert.equal(hypeRoot.hidden, false)
    assert.equal(giftBoard.hidden, true)
    assert.ok(tank.className.includes('is-sniping'))
    assert.match(stage.find('pp-q-body')!.textContent, /Antrian 4\/8/)
    assert.match(stage.find('pp-q-hof')!.textContent, /Sultan #1/)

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
