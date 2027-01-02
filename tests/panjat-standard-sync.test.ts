import {confirmPanjatPresence} from './helpers/panjat-presence.ts'
import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PANJAT_GIFTS, panjatGiftMenu, panjatGiftSequenceCatalog, resolvePanjatGift} from '../games/panjat-pinang/gifts.ts'
import {classifyGiftTier, simulatorCatalogGift} from '../packages/game-sdk/gift-catalog.ts'
import {parsePanjatGimmick, parsePanjatMenuNumber} from '../games/panjat-pinang/phrases.ts'
import {panjatPinang} from '../games/panjat-pinang/play.ts'
import {panjatDefaults} from '../games/panjat-pinang/preset.ts'
import {createPanjatHypeTank} from '../games/panjat-pinang/hype-tank.ts'

test('PP-GIFT-17AN: menu unggulan 6-Tier Panjat Pinang 100% non-makanan khas 17-an & 46 gift terpetakan ke 14 visual 3D aktif', () => {
  const menu = panjatGiftMenu()
  assert.equal(menu.length, 6, 'Menu kurasi Panjat Pinang wajib 6 item (T1-T6)')
  const names = menu.map(m => m.gift.toLowerCase())
  for (const forbidden of ['cabai', 'donat', 'corgi', 'parfum', 'es krim', 'nasi', 'es teh', 'martabak']) {
    assert.ok(!names.some(n => n.includes(forbidden)), `Menu Panjat Pinang tidak boleh memakai gift makanan/ATM Warung Bakso: ${forbidden}`)
  }

  const valid3dKeys = new Set<string>(PANJAT_GIFTS.map(g => g.key))
  for (const [id, name, coins] of [
    ['nusantara-coin', 'Nusantara Coin', 1],
    ['botol-harapan', 'Botol Harapan', 9],
    ['api-unggun', 'Api Unggun', 388],
    ['fireworks', 'Kembang Api', 1088],
    ['champion', 'Juara', 1500],
    ['bundaran-hi', 'Bundaran HI', 16999],
    ['universe', 'TikTok Universe', 44999]
  ] as const) {
    const mapped = resolvePanjatGift(id, name, coins)
    assert.ok(valid3dKeys.has(mapped.key), `Gift ${name} (${coins}k) wajib terpetakan ke visual 3D aktif, aktual: ${mapped.key}`)
  }
})

test('PP daftar gift berurutan menampilkan animasi dan mengirim ID, tier, serta koin yang cocok', () => {
  const items = panjatGiftSequenceCatalog()
  assert.deepEqual(items.map(item => item.simulatorKey), [
    'nusantara-coin', 'botol-harapan', 'topi', 'confetti', 'fireworks', 'bundaran-hi'
  ])
  assert.deepEqual(items.map(item => item.coins), [1, 9, 99, 100, 1088, 16999])
  assert.equal(new Set(items.map(item => item.animation)).size, 6, 'setiap kartu punya penjelasan visual tersendiri')
  assert.match(items[5].animation, /sama/, 'animasi puncak harus menjelaskan aset yang dipakai bersama')

  for (const item of items) {
    const simulated = simulatorCatalogGift(item.simulatorKey)
    const resolved = resolvePanjatGift(simulated.giftId, item.gift, simulated.coins)
    assert.equal(simulated.coins, item.coins, `${item.gift}: jumlah koin simulator harus sama dengan katalog`)
    assert.equal(simulated.tier, classifyGiftTier(item.coins), `${item.gift}: tier simulator harus sama dengan katalog`)
    assert.equal(resolved.key, item.key, `${item.gift}: event harus memakai visual key Panjat Pinang yang ditampilkan`)
  }
})

test('PP-MENU-1-6: parsePanjatMenuNumber memetakan 1..6 dan parsePanjatGimmick menangkap protes/curang', () => {
  assert.equal(parsePanjatMenuNumber('1'), 'pinang')
  assert.equal(parsePanjatMenuNumber('2'), 'naik')
  assert.equal(parsePanjatMenuNumber('3'), 'licin')
  assert.equal(parsePanjatMenuNumber('4'), 'kapur')
  assert.equal(parsePanjatMenuNumber('5'), 'joget')
  assert.equal(parsePanjatMenuNumber('6'), 'hujan')
  assert.equal(parsePanjatMenuNumber('7'), undefined)

  assert.equal(parsePanjatGimmick('protes wasit!'), 'protes')
  assert.equal(parsePanjatGimmick('curang banget tiangnya'), 'protes')
  assert.equal(parsePanjatGimmick('naik terus'), undefined)
})

test('PP-LIKE-ACCURACY: totalLikes sesi utuh & carry poin Like per penonton (15+20+15=50 -> +1 poin)', () => {
  const game = panjatPinang({...panjatDefaults, giftPoints: true})
  const sendLike = (id: string, count: number) =>
    game.onEvent({id, source: 'simulator', timestamp: Date.now(), type: 'LIKE', user: {id: 'u1', username: 'Nabila17'}, data: {count}})

  sendLike('l1', 15)
  assert.equal(game.snapshot().totalLikes, 15)
  sendLike('l2', 20)
  assert.equal(game.snapshot().totalLikes, 35)
  sendLike('l3', 15)
  const snap = game.snapshot()
  assert.equal(snap.totalLikes, 50)
  const score = snap.sultanBoard?.find(s => s.username === 'Nabila17')?.score ?? 0
  assert.ok(score >= 1, `50 like akumulasi (15+20+15) wajib memberi minimal +1 poin Sultan, aktual: ${score}`)
})

test('PP-SAFE-ZONE: CSS Panjat Pinang mematuhi standar HP 9:19.5 (margin 6%, atas >=13.5%, antrean kanan-bawah >=12%)', () => {
  const css = readFileSync('apps/renderer-panjat-pinang/style.css', 'utf8')
  const phaseTop = Number(css.match(/\.pp-phase\{[^}]*top:(\d+(?:\.\d+)?)%/)?.[1] ?? 0)
  assert.ok(phaseTop >= 13.5, `.pp-phase harus di bawah bar HP TikTok >= 13.5% (aktual: ${phaseTop}%)`)
  assert.match(css, /\.pp-hype-hud\{[^}]*left:6%;right:6%/, '.pp-hype-hud wajib margin samping 6% anti-crop HP')
  assert.match(css, /\.pp-queue\{[^}]*bottom:10\.5%;right:6%;width:46%[^}]*z-index:20/, '.pp-queue wajib sedikit lebih rendah agar tidak menutupi CTA/TTS, tetap di zona aman bawah-kanan, lebar 46% dan di atas HUD lain')
  assert.match(css, /\.pp-meter\{[^}]*right:6%/, '.pp-meter wajib margin kanan 6% anti-crop HP')
})

test('PP-VIP-BUBBLE: komentar VIP di antrean memunculkan vipBubbles (<=42 char & auto-expire), non-VIP tidak', () => {
  const game = panjatPinang({...panjatDefaults, giftMode: 'v2-hype'})
  // Mulai giliran pertama agar ada pemanjat aktif di tiang
  game.onEvent({id: 'c0', source: 'simulator', timestamp: 1000, type: 'COMMENT', user: {id: 'u0', username: 'Pemanjat0'}, data: {message: 'PINANG'}})
  game.tick?.(100)
  // Masukkan 1 VIP ke antrean via Botol Harapan (10k+) dan 1 reguler via PINANG
  game.onEvent({id: 'g1', source: 'simulator', timestamp: 1100, type: 'GIFT', user: {id: 'vip1', username: 'SultanVIP1'}, data: {giftId: 'botol-harapan', giftName: 'Botol Harapan', count: 1, coins: 10, streakId: 's1', final: true}})
  game.onEvent({id: 'c-reg', source: 'simulator', timestamp: 1200, type: 'COMMENT', user: {id: 'reg1', username: 'WargaBiasa'}, data: {message: 'PINANG'}})

  // Non-VIP berkomentar -> tidak boleh masuk vipBubbles
  game.onEvent({id: 'm-reg', source: 'simulator', timestamp: 1300, type: 'COMMENT', user: {id: 'reg1', username: 'WargaBiasa'}, data: {message: 'Semangat bang!'}})
  assert.equal((game.snapshot().vipBubbles ?? []).length, 0, 'Komentar non-VIP tidak boleh muncul di vipBubbles')

  // VIP berkomentar panjang -> masuk vipBubbles & dipotong <= 42 karakter
  const longMsg = 'Gass terus bang jangan sampai jatuh ke lumpur ya semangat!'
  game.onEvent({id: 'm-vip', source: 'simulator', timestamp: 1400, type: 'COMMENT', user: {id: 'vip1', username: 'SultanVIP1'}, data: {message: longMsg}})
  const bubbles = game.snapshot().vipBubbles ?? []
  assert.equal(bubbles.length, 1, 'Komentar VIP di antrean wajib memunculkan 1 vipBubble')
  assert.equal(bubbles[0].userId, 'vip1')
  assert.equal(bubbles[0].username, 'SultanVIP1')
  assert.ok(bubbles[0].text.length <= 42, `Teks gelembung VIP wajib <= 42 char, aktual: ${bubbles[0].text.length}`)

  // Setelah 5 detik (> TTL 4.5s), gelembung VIP wajib hilang otomatis
  game.tick?.(5000)
  assert.equal((game.snapshot().vipBubbles ?? []).length, 0, 'vipBubbles wajib kedaluwarsa setelah TTL')
})

test('PP-TURN-LIMIT: batas waktu giliran 60d (warning <=15d, sudden-death <=10d, 0d -> FAIL_SPLASH Waktu Habis)', () => {
  const game = panjatPinang({...panjatDefaults, giftMode: 'v2-hype'})
  game.onEvent({id: 'p1', source: 'simulator', timestamp: 1000, type: 'COMMENT', user: {id: 'u1', username: 'Raka17'}, data: {message: 'PINANG'}})
  confirmPanjatPresence(game, 'u1')
  game.onEvent({id: 'p2', source: 'simulator', timestamp: 1050, type: 'COMMENT', user: {id: 'u2', username: 'Budi17'}, data: {message: 'PINANG'}})
  game.tick?.(100)

  const s0 = game.snapshot()
  assert.equal(s0.turnMaxSec, 60, 'Batas waktu giliran default wajib 60 detik')
  assert.equal(s0.turnUrgency, 'normal')

  // Simulasi duel ketat NAIK agar pemanjat bertahan di tengah tiang hingga sisa 14 detik (46s berlalu)
  for (let i = 0; i < 46; i++) {
    game.onEvent({id: `up-${i}`, source: 'simulator', timestamp: 2000 + i * 1000, type: 'COMMENT', user: {id: `h${i}`, username: `H${i}`}, data: {message: 'NAIK'}})
    game.tick?.(1000)
    if (game.snapshot().heightM > 11) {
      game.onEvent({id: `dn-${i}`, source: 'simulator', timestamp: 2500 + i * 1000, type: 'COMMENT', user: {id: `t${i}`, username: `T${i}`}, data: {message: 'LICIN'}})
    }
  }
  const sWarn = game.snapshot()
  assert.equal(sWarn.runState, 'CLIMBING')
  assert.equal(sWarn.turnUrgency, 'warning', `Sisa <=15d wajib warning, sisa: ${sWarn.turnRemainingSec}`)

  // Lanjut 5 detik -> masuk sudden-death (<=10d)
  for (let i = 0; i < 5; i++) {
    game.onEvent({id: `up2-${i}`, source: 'simulator', timestamp: 60000 + i * 1000, type: 'COMMENT', user: {id: `h2${i}`, username: `H2${i}`}, data: {message: 'NAIK'}})
    game.tick?.(1000)
  }
  assert.equal(game.snapshot().turnUrgency, 'sudden-death', 'Sisa <=10d wajib sudden-death')

  // Lanjut hingga melewati 60 detik -> wajib selesai otomatis FAIL_SPLASH ('Waktu Habis')
  for (let i = 0; i < 11; i++) {
    if (game.snapshot().runState !== 'CLIMBING') break
    game.onEvent({id: `up3-${i}`, source: 'simulator', timestamp: 80000 + i * 1000, type: 'COMMENT', user: {id: `h3${i}`, username: `H3${i}`}, data: {message: 'NAIK'}})
    game.tick?.(1000)
  }
  const sEnd = game.snapshot()
  assert.equal(sEnd.runState, 'FAIL_SPLASH', 'Saat waktu giliran habis (60d), wajib masuk FAIL_SPLASH agar antrean tidak macet')
  assert.equal(sEnd.lastOutcome?.by, 'Waktu Habis')
})

test('PP-HUD-17AN-CLEAN: hype-hud.ts 100% bebas label makanan/hewan sisa Warung Bakso', () => {
  const src = readFileSync('apps/renderer-panjat-pinang/hype-hud.ts', 'utf8')
  for (const forbidden of ['Corgi', 'Donat', 'Parfum', 'Es Krim', 'Cabai', '🐶']) {
    assert.ok(!src.includes(forbidden), `hype-hud.ts tidak boleh mengandung label sisa Warung Bakso: ${forbidden}`)
  }
})

test('PP-LIKE-MICRO-FUEL: tap Like memberi dorongan mikro (+0.08m per 5 tap, cap <=0.48m/dtk) & memicu likeFuelPulse', async () => {
  const {createPanjatLikeFuel} = await import('../games/panjat-pinang/like-fuel.ts')
  const fuel = createPanjatLikeFuel()
  assert.equal(fuel.consume(2, 1000), 0, '2 tap belum cukup 1 batch (5 tap)')
  assert.equal(fuel.consume(3, 1100), 0.08, 'Akumulasi 2+3=5 tap wajib menghasilkan +0.08m')
  // Spam 100 tap dalam 1 detik yang sama harus dibatasi cap <= 0.48m total per detik
  const capped = fuel.consume(100, 1200)
  assert.ok(capped > 0 && Number((0.08 + capped).toFixed(2)) <= 0.48, `Cap per detik wajib <= 0.48m, aktual: ${0.08 + capped}`)

  // Integrasi di play.ts: LIKE 10x saat CLIMBING langsung menaikkan heightM & emit likeFuelPulse
  const game = panjatPinang({...panjatDefaults, giftMode: 'v2-hype'})
  game.onEvent({id: 'p-lf', source: 'simulator', timestamp: 1000, type: 'COMMENT', user: {id: 'u1', username: 'Raka17'}, data: {message: 'PINANG'}})
  confirmPanjatPresence(game, 'u1')
  game.tick?.(100)
  const beforeH = game.snapshot().heightM
  game.onEvent({id: 'lf-1', source: 'simulator', timestamp: 1500, type: 'LIKE', user: {id: 'v1', username: 'PenontonTap'}, data: {count: 10}})
  const after = game.snapshot()
  assert.ok(after.heightM > beforeH, `Tap Like 10x wajib menaikkan heightM secara mikro (${beforeH} -> ${after.heightM})`)
  assert.ok(after.likeFuelPulse && after.likeFuelPulse.boostM > 0, 'likeFuelPulse wajib terisi saat Like memberi dorongan mikro')
})

test('PP-MULTI-MENU-STYLE: giftBoardStyle mendukung book-17an (default), ticker-compact, minimal-fyp tanpa reset', async () => {
  const {isPanjatLiveRules} = await import('../games/panjat-pinang/preset.ts')
  assert.equal(isPanjatLiveRules({giftBoardStyle: 'book-17an'}), true)
  assert.equal(isPanjatLiveRules({giftBoardStyle: 'ticker-compact'}), true)
  assert.equal(isPanjatLiveRules({giftBoardStyle: 'minimal-fyp'}), true)
  assert.equal(isPanjatLiveRules({giftBoardStyle: 'invalid-style'}), false)

  const game = panjatPinang({...panjatDefaults})
  assert.equal(game.snapshot().giftBoardStyle, 'book-17an', 'Default gaya daftar menu wajib Gaya A (book-17an)')
  game.configure?.({giftBoardStyle: 'ticker-compact'})
  assert.equal(game.snapshot().giftBoardStyle, 'ticker-compact')
  game.configure?.({giftBoardStyle: 'minimal-fyp'})
  assert.equal(game.snapshot().giftBoardStyle, 'minimal-fyp')
})

test('PP-LIVE-RULES-EXTENDED: turnLimitSec, oilScale, vipShieldSec, vipBubblesEnabled, autoCam & interaction berlaku live tanpa reset', async () => {
  const {isPanjatLiveRules} = await import('../games/panjat-pinang/preset.ts')
  assert.equal(isPanjatLiveRules({turnLimitSec: 45, oilScale: 1.4, vipShieldSec: 6, vipBubblesEnabled: false, autoCam: false}), true)
  assert.equal(isPanjatLiveRules({interaction: {mcEnabled: false, turnWarningTts: false, mcStyle: 'kompor', idleCallSec: 25, queueCueCooldownSec: 12}}), true)
  assert.equal(isPanjatLiveRules({turnLimitSec: 10}), false, 'turnLimitSec < 30 wajib ditolak')
  assert.equal(isPanjatLiveRules({oilScale: 5}), false, 'oilScale di luar rentang wajib ditolak')

  const game = panjatPinang({...panjatDefaults, giftMode: 'v2-hype'})
  game.onEvent({id: 'p1', source: 'simulator', timestamp: 1000, type: 'COMMENT', user: {id: 'u1', username: 'Raka17'}, data: {message: 'PINANG'}})
  confirmPanjatPresence(game, 'u1')
  game.tick?.(100)
  game.onEvent({id: 'g1', source: 'simulator', timestamp: 1100, type: 'GIFT', user: {id: 'vip1', username: 'SultanVIP1'}, data: {giftId: 'botol-harapan', giftName: 'Botol Harapan', count: 1, coins: 10, streakId: 's1', final: true}})

  // Ubah live tanpa reset: turnLimitSec=45 & vipBubblesEnabled=false
  assert.equal(game.configure?.({turnLimitSec: 45, oilScale: 1.4, vipShieldSec: 6, vipBubblesEnabled: false}), true)
  assert.equal(game.snapshot().turnMaxSec, 45)
  assert.equal(game.snapshot().vipBubblesEnabled, false)

  // Saat vipBubblesEnabled=false, komentar VIP tidak memunculkan gelembung chat
  game.onEvent({id: 'm1', source: 'simulator', timestamp: 1200, type: 'COMMENT', user: {id: 'vip1', username: 'SultanVIP1'}, data: {message: 'Halo semua!'}})
  assert.equal((game.snapshot().vipBubbles ?? []).length, 0)
})

test('PP-SANJUNG-DB: createPanjatDialogueStore menyimpan bank kalimat SQLite game_id=panjat-pinang & anti-jenuh LRU', async () => {
  const {DatabaseSync} = await import('node:sqlite')
  const {createPanjatDialogueStore} = await import('../games/panjat-pinang/dialogue-store.ts')
  const db = new DatabaseSync(':memory:')
  try {
    const store = createPanjatDialogueStore(db)
    const total = store.count()
    assert.ok(total >= 32, `Bank kalimat Panjat Pinang di SQLite wajib >= 32 entri, aktual: ${total}`)

    // Ambil 3 kalimat berturut-turut pada kategori MC_FAIL -> tidak boleh mengulang ID yang sama berurutan
    const a = store.pick('MC_FAIL', {climber: 'Raka', by: 'Waktu Habis'}, 'heboh')
    const b = store.pick('MC_FAIL', {climber: 'Budi', by: 'Oli'}, 'heboh')
    const c = store.pick('MC_FAIL', {climber: 'Siti', by: 'Topi'}, 'heboh')
    assert.ok(a && b && c, 'pick() wajib mengembalikan entri valid')
    assert.notEqual(a.id, b.id, 'Anti-jenuh LRU tidak boleh mengulang ID kalimat berurutan')
    assert.notEqual(b.id, c.id, 'Anti-jenuh LRU tidak boleh mengulang ID kalimat berurutan')
    assert.ok(a.text.includes('Raka'), `Slot {climber} wajib terisi: ${a.text}`)
  } finally {
    db.close()
  }
})

test('PP-MONITOR-15S: monitor.ts menampilkan metrik Panjat Pinang (tinggi/oli/antre/juara) bukan kursi Warung Bakso', async () => {
  const {monitor} = await import('../apps/server/monitor.ts')
  const lines: string[] = []
  const m = monitor(line => lines.push(line))
  m.game?.('panjat-pinang')
  m.panjatActivity?.({heightM: 4.5, oilLevel: 25, queueCount: 3, wins: 1})
  m.status()
  const joined = lines.join('\n')
  assert.ok(joined.includes('tinggi 4.5m'), `Status Panjat Pinang wajib menampilkan tinggi: ${joined}`)
  assert.ok(joined.includes('oli 25%'), `Status Panjat Pinang wajib menampilkan oli: ${joined}`)
  assert.ok(joined.includes('antre 3'), `Status Panjat Pinang wajib menampilkan antre: ${joined}`)
  assert.ok(!joined.includes('kursi 0'), `Status Panjat Pinang tidak boleh menampilkan 'kursi 0': ${joined}`)
  m.comment('accepted')
  assert.ok(lines[lines.length - 1].includes('Aksi diterima'), `Chat Panjat Pinang wajib mencetak 'Aksi diterima', aktual: ${lines[lines.length - 1]}`)
})

test('PP-OVERFLOW-CAP: hypeOverflowCap opsional (cap-1-wave default aman LIVE, no-overflow, unlimited) tanpa kurangi totalCoins', () => {
  const game = panjatPinang({...panjatDefaults, giftMode: 'v2-hype'})
  game.onEvent({id: 'p1', source: 'simulator', timestamp: 1000, type: 'COMMENT', user: {id: 'u1', username: 'Budi17'}, data: {message: 'PINANG'}})
  confirmPanjatPresence(game, 'u1')
  game.tick?.(100)

  // Default cap-1-wave: Bundaran HI 16.999k -> totalCoins utuh 16.999, tapi overflowBank ter-clamp <= 1 wave (~3360)
  game.onEvent({id: 'g-sultan', source: 'simulator', timestamp: 1100, type: 'GIFT', user: {id: 's1', username: 'SultanRI'}, data: {giftId: 'bundaran-hi', giftName: 'Bundaran HI', count: 1, coins: 16999, streakId: 'st1', final: true}})
  const sCap = game.snapshot()
  assert.equal(sCap.coinStats.totalCoins, 16999, 'totalCoins wajib tetap 100% utuh')
  assert.ok((sCap.hype?.overflowBank ?? 0) <= 4000, `Mode cap-1-wave wajib batasi overflowBank <= 1 wave, aktual: ${sCap.hype?.overflowBank}`)

  // Ubah live ke no-overflow -> overflowBank langsung 0
  assert.equal(game.configure?.({hypeOverflowCap: 'no-overflow'}), true)
  assert.equal(game.snapshot().hype?.overflowBank, 0, 'Mode no-overflow wajib kosongkan overflowBank')

  // Ubah live ke unlimited -> gift besar masuk penuh tanpa cap
  assert.equal(game.configure?.({hypeOverflowCap: 'unlimited'}), true)
  game.onEvent({id: 'g-sultan2', source: 'simulator', timestamp: 1200, type: 'GIFT', user: {id: 's2', username: 'Sultan2'}, data: {giftId: 'bundaran-hi', giftName: 'Bundaran HI', count: 1, coins: 16999, streakId: 'st2', final: true}})
  assert.ok((game.snapshot().hype?.overflowBank ?? 0) > 100000, 'Mode unlimited wajib izinkan overflow penuh untuk demo/pesta')
})

test('PP no-overflow mengeluarkan satu ledakan level tertinggi per gift tanpa ledakan susulan', () => {
  const tank = createPanjatHypeTank()
  tank.setOverflowMode('no-overflow')

  const bursts = tank.addGift('Sultan17', 500)
  assert.equal(bursts.length, 1, 'satu gift yang menembus banyak level hanya boleh mengeluarkan satu ledakan')
  assert.equal(bursts[0].level, 5, 'ledakan tunggal mewakili level tertinggi yang dicapai')
  assert.equal(bursts[0].isFinale, true)
  assert.deepEqual(tank.snapshot().unlockedLevels, [1, 2, 3, 4, 5], 'level yang dilompati tetap tercatat terbuka')
  assert.equal(tank.snapshot().overflowBank, 0, 'energi sisa tidak dibawa ke wave berikutnya')

  assert.deepEqual(tank.tick(6000), [], 'pergantian wave tidak boleh memicu ledakan susulan dari gift yang sama')
  assert.equal(tank.snapshot().wave, 2)
  assert.equal(tank.snapshot().overflowBank, 0)
})

test('PP-MODERATOR-FOCUS: context-aware MC memilih MC_CLIMB_NEAR (>=10m), MC_CLIMB_OIL (>=30%), dan MC_CLIMB menyebut nama pemanjat', async () => {
  const {DatabaseSync} = await import('node:sqlite')
  const {createPanjatDialogueStore} = await import('../games/panjat-pinang/dialogue-store.ts')
  const db = new DatabaseSync(':memory:')
  try {
    const store = createPanjatDialogueStore(db)
    const near = store.pick('MC_CLIMB_NEAR', {climber: 'Budi', height: '12.4'}, 'heboh')
    assert.ok(near && near.text.includes('Budi'), `MC_CLIMB_NEAR wajib menyebut nama pemanjat: ${near?.text}`)
    const oil = store.pick('MC_CLIMB_OIL', {climber: 'Budi', oil: 45}, 'heboh')
    assert.ok(oil && oil.text.includes('Budi'), `MC_CLIMB_OIL wajib menyebut nama pemanjat: ${oil?.text}`)
    const rival = store.pick('MC_CLIMB_RIVAL', {climber: 'Budi', vipName: 'SultanVIP1'}, 'kompor')
    assert.ok(rival && rival.text.includes('Budi') && rival.text.includes('SultanVIP1'), `MC_CLIMB_RIVAL wajib menyebut pemanjat & VIP: ${rival?.text}`)
  } finally {
    db.close()
  }
})

test('PP-ANTI-LOOP-TTS: bank kalimat Panjat Pinang >= 55 entri & 8 panggilan MC_FAIL(heboh) hasilkan >= 6 ID unik', async () => {
  const {DatabaseSync} = await import('node:sqlite')
  const {createPanjatDialogueStore} = await import('../games/panjat-pinang/dialogue-store.ts')
  const db = new DatabaseSync(':memory:')
  try {
    const store = createPanjatDialogueStore(db)
    const total = store.count()
    assert.ok(total >= 55, `Bank kalimat Panjat Pinang wajib >= 55 entri, aktual: ${total}`)
    const ids = new Set<string>()
    for (let i = 0; i < 8; i++) {
      const picked = store.pick('MC_FAIL', {climber: `Pemain${i}`, by: 'Oli'}, 'heboh')
      assert.ok(picked, 'pick MC_FAIL wajib mengembalikan hasil')
      ids.add(picked.id)
    }
    assert.ok(ids.size >= 6, `8 panggilan MC_FAIL(heboh) wajib hasilkan >= 6 ID unik, aktual: ${ids.size}`)
  } finally {
    db.close()
  }
})

test('PP-NATURAL-BOT: pemanjat demo queue.ts memakai nama natural Indonesia tanpa Warga17an-*', async () => {
  const {createClimberQueue} = await import('../games/panjat-pinang/queue.ts')
  const q = createClimberQueue()
  const names = new Set<string>()
  for (let i = 0; i < 12; i++) {
    const c = q.popNext(true)
    assert.ok(c, 'popNext(true) wajib mengembalikan pemanjat demo')
    assert.ok(c.id.startsWith('demo-'), `ID demo wajib diawali demo-, aktual: ${c.id}`)
    assert.ok(!/^Warga17an-\d+$/i.test(c.username), `Nama bot demo tidak boleh Warga17an-N: ${c.username}`)
    assert.ok(!/\d/.test(c.username), `Nama bot demo wajib natural tanpa angka: ${c.username}`)
    names.add(c.username)
  }
  assert.ok(names.size >= 8, `Pool nama demo wajib variatif, aktual unik: ${names.size}`)
})

test('PP-NATURAL-TYPO: parsePanjatChatCommand menerima ikut, mau ikut, baik, nail, aik, nalk, alnaik, kicin, kapu', async () => {
  const {parsePanjatChatCommand} = await import('../games/panjat-pinang/phrases.ts')
  assert.equal(parsePanjatChatCommand('ikut'), 'pinang')
  assert.equal(parsePanjatChatCommand('mau ikut'), 'pinang')
  assert.equal(parsePanjatChatCommand('baik'), 'naik')
  assert.equal(parsePanjatChatCommand('nail'), 'naik')
  assert.equal(parsePanjatChatCommand('aik'), 'naik')
  assert.equal(parsePanjatChatCommand('nalk'), 'naik')
  assert.equal(parsePanjatChatCommand('alnaik'), 'naik')
  assert.equal(parsePanjatChatCommand('kicin'), 'licin')
  assert.equal(parsePanjatChatCommand('kapu'), 'kapur')
})

test('PP-NO-ENGAGEMENT-BAIT: menu-book.ts & pickPanjatCallHint bebas teks eksplisit Follow/Share/Fast-Track', async () => {
  const {readFileSync} = await import('node:fs')
  const {pickPanjatCallHint} = await import('../apps/renderer-panjat-pinang/hud.ts')
  const menuBookSrc = readFileSync(new URL('../apps/renderer-panjat-pinang/menu-book.ts', import.meta.url), 'utf8')
  const baitRe = /\b(?:follow|share|fast-?track)\b/i
  assert.ok(!baitRe.test(menuBookSrc), 'menu-book.ts tidak boleh memuat teks engagement bait Follow/Share/Fast-Track')
  for (let t = 0; t < 36; t += 6) {
    const hV2 = pickPanjatCallHint(t, false, true)
    const hV1 = pickPanjatCallHint(t, false, false)
    assert.ok(!baitRe.test(hV2), `pickPanjatCallHint(v2) bebas bait: ${hV2}`)
    assert.ok(!baitRe.test(hV1), `pickPanjatCallHint(v1) bebas bait: ${hV1}`)
  }
})

test('PP-AUTOCAM-DIRECTOR: createPanjatCameraRig merotasi 4 sudut depan halus (termasuk summitHero) tanpa orbit360 otomatis saat autoCam=true', async () => {
  const T = await import('three')
  const {createPanjatCameraRig} = await import('../apps/renderer-panjat-pinang/camera.ts')
  const cam = new T.PerspectiveCamera(44, 9 / 16, 0.1, 200)
  const rig = createPanjatCameraRig(cam)
  let minZ = Infinity
  // 0..10s -> fase climberFollow (z ~ 21.5)
  for (let i = 0; i < 20; i++) { rig.step(0.5, 5, 'CLIMBING', null, false, undefined, true); minZ = Math.min(minZ, cam.position.z) }
  const zFollow = cam.position.z
  // 10..20s -> melewati 12 detik masuk fase widePole (z mendekati 25.2)
  for (let i = 0; i < 20; i++) { rig.step(0.5, 5, 'CLIMBING', null, false, undefined, true); minZ = Math.min(minZ, cam.position.z) }
  const zWide = cam.position.z
  // 20..30s -> melewati 24 detik masuk fase closeupHero (z mendekati 13.6, tetap di depan)
  for (let i = 0; i < 20; i++) { rig.step(0.5, 5, 'CLIMBING', null, false, undefined, true); minZ = Math.min(minZ, cam.position.z) }
  const zCloseup = cam.position.z
  assert.ok(zWide - zFollow >= 2.0, `Auto-Director wajib pindah sudut dari climberFollow (z=${zFollow.toFixed(2)}) ke widePole (z=${zWide.toFixed(2)}) setelah 12 dtk`)
  assert.ok(zFollow - zCloseup >= 5.0, `Auto-Director wajib pindah ke closeupHero (z=${zCloseup.toFixed(2)}) setelah 24 dtk`)
  assert.ok(minZ > 10, `Auto-Director tidak boleh memutar ke belakang tiang (minZ=${minZ.toFixed(2)})`)
})
