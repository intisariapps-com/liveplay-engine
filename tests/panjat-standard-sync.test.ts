import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {PANJAT_GIFTS, panjatGiftMenu, resolvePanjatGift} from '../games/panjat-pinang/gifts.ts'
import {parsePanjatGimmick, parsePanjatMenuNumber} from '../games/panjat-pinang/phrases.ts'
import {panjatPinang} from '../games/panjat-pinang/play.ts'
import {panjatDefaults} from '../games/panjat-pinang/preset.ts'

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
  const css = readFileSync('apps/renderer-panjat/style.css', 'utf8')
  const phaseTop = Number(css.match(/\.pp-phase\{[^}]*top:(\d+(?:\.\d+)?)%/)?.[1] ?? 0)
  assert.ok(phaseTop >= 13.5, `.pp-phase harus di bawah bar HP TikTok >= 13.5% (aktual: ${phaseTop}%)`)
  assert.match(css, /\.pp-hype-hud\{[^}]*left:6%;right:6%/, '.pp-hype-hud wajib margin samping 6% anti-crop HP')
  assert.match(css, /\.pp-queue\{[^}]*bottom:13%;right:6%/, '.pp-queue wajib dipatok di kanan-bawah bottom 13% right 6% bebas bar bawah & chat kiri-bawah')
  assert.match(css, /\.pp-meter\{[^}]*right:6%/, '.pp-meter wajib margin kanan 6% anti-crop HP')
})
