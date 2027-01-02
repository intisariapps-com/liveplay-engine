import {confirmPanjatPresence} from './helpers/panjat-presence.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'
import {parseCrowdCheer, parseLeaveCommand, parseWeatherVote} from '../games/warung-bakso/phrases.ts'
import {resolveSpotlight} from '../apps/renderer-warung-bakso/hud.ts'
import {panjatPinang} from '../games/panjat-pinang/play.ts'
import {panjatDefaults} from '../games/panjat-pinang/preset.ts'
import {
  parsePanjatChatCommand,
  parsePanjatCrowdEmote,
  parsePanjatWeatherVote
} from '../games/panjat-pinang/phrases.ts'

function chat(id: string, userId: string, username: string, message: string, ts = 1) {
  return {
    id,
    source: 'tikfinity' as const,
    timestamp: ts,
    user: {id: userId, username},
    type: 'COMMENT' as const,
    data: {message}
  }
}

test('Warung Bakso v4.2.0: parseLeaveCommand menerima frasa alami & font Unicode dan memicu LEAVING saat EATING', () => {
  for (const ok of ['keluar', '𝙠𝙚𝙡𝙪𝙖𝙧', 'keluar bang', 'udah kenyang keluar', 'selesai makan', 'cabut']) {
    assert.equal(parseLeaveCommand(ok), true, `Harus diterima sebagai keluar: "${ok}"`)
  }
  for (const no of ['halo bang', 'bakso 1', 'mau keluar kota besok']) {
    assert.equal(parseLeaveCommand(no), false, `Harus ditolak: "${no}"`)
  }

  const s = createSession({
    gameId: 'warung-bakso',
    create: () => restaurant({...defaults, maxBowls: 0, autoCleanSec: 0, queueS08: true})
  })
  s.start()
  const sid = s.snapshot().sessionId
  assert.equal(s.dispatch(chat('m1', 'u1', 'Ani', 'bakso', 1), sid), 'accepted')
  for (let i = 0; i < 18; i++) s.tick(1000)
  assert.equal(s.snapshot().state!.customers[0]?.phase, 'EATING')

  // Font Unicode '𝙠𝙚𝙡𝙪𝙖𝙧' saat EATING tanpa BAYAR -> Modul 8 DINE_AND_DASH (3.5d) lalu LEAVING + skor +1
  assert.equal(s.dispatch(chat('m2', 'u1', 'Ani', '𝙠𝙚𝙡𝙪𝙖𝙧', 2), sid), 'accepted')
  assert.equal(s.snapshot().state!.customers[0]?.phase, 'DINE_AND_DASH')
  assert.equal(s.snapshot().state!.scores[0]?.points, 1)
  for (let i = 0; i < 4; i++) s.tick(1000)
  assert.equal(s.snapshot().state!.customers[0]?.phase, 'LEAVING')
})

test('Warung Bakso v4.2.0: vote 6 suasana (pagi/siang/sore/angin/malam/hujan/petir) + indikator progres 1/3 di HUD & sorak non-aktif', () => {
  assert.equal(parseWeatherVote('malam bang'), 'malam')
  assert.equal(parseWeatherVote('bikin malam'), 'malam')
  assert.equal(parseWeatherVote('siang'), 'warung')
  assert.equal(parseWeatherVote('sore'), 'angin')
  assert.equal(parseWeatherVote('angin'), 'angin')
  assert.equal(parseWeatherVote('petir'), 'petir')
  assert.equal(parseWeatherVote('badai'), 'petir')
  assert.equal(parseWeatherVote('hujan deras'), null)

  assert.equal(parseCrowdCheer('semangat bang'), true)
  assert.equal(parseCrowdCheer('joget'), true)
  assert.equal(parseCrowdCheer('bakso'), false)

  const s = createSession({gameId: 'warung-bakso', create: () => restaurant({...defaults, maxBowls: 0, autoCleanSec: 0})})
  s.start()
  const sid = s.snapshot().sessionId

  // 1 voter malam -> langsung memunculkan weatherVote (1/3) dan tampil di resolveSpotlight
  assert.equal(s.dispatch(chat('w1', 'v1', 'V1', 'malam bang', 1), sid), 'accepted')
  const snap1 = s.snapshot()
  assert.deepEqual(snap1.state!.weatherVote, {scene: 'malam', count: 1, target: 3})
  const spot = resolveSpotlight(snap1, false)
  assert.ok(spot && /VOTE MALAM.*1\/3/i.test(spot.title), `Spotlight harus tampilkan progres vote (aktual: ${spot?.title})`)

  // Voter 2 & 3 -> scene berubah ke malam & weatherVote hilang
  assert.equal(s.dispatch(chat('w2', 'v2', 'V2', 'malam', 2), sid), 'accepted')
  assert.equal(s.dispatch(chat('w3', 'v3', 'V3', 'bikin malam', 3), sid), 'accepted')
  assert.equal(s.snapshot().state!.ambience.scene, 'malam')
  assert.equal(s.snapshot().state!.weatherVote, undefined)

  // Penonton non-aktif mengetik 'semangat' -> diterima, cheer > 0, tidak spawn pelanggan hantu, hormati cooldown 5 dtk
  assert.equal(s.dispatch(chat('c1', 'u-cheer1', 'Penonton1', 'semangat bang', 4), sid), 'accepted')
  assert.equal(s.snapshot().state!.customers.length, 0)
  assert.ok((s.snapshot().state!.effects.cheer ?? 0) > 0)
  // Dalam cooldown 5 dtk -> diabaikan agar bebas spam
  assert.equal(s.dispatch(chat('c2', 'u-cheer2', 'Penonton2', 'semangat', 5), sid), 'ignored')
  for (let i = 0; i < 6; i++) s.tick(1000)
  assert.equal(s.dispatch(chat('c3', 'u-cheer3', 'Penonton3', 'joget', 6), sid), 'accepted')
})

test('Panjat Pinang v3.2.0: kapur/bersih (-4% oli), keluar/turun (khusus diri sendiri), vote cuaca/waktu & emote warga desa', () => {
  assert.equal(parsePanjatChatCommand('kapur'), 'kapur')
  assert.equal(parsePanjatChatCommand('bersih bang'), 'kapur')
  assert.equal(parsePanjatChatCommand('lap oli'), 'kapur')
  assert.equal(parsePanjatChatCommand('keluar'), 'keluar')
  assert.equal(parsePanjatChatCommand('turun bang'), 'keluar')

  assert.equal(parsePanjatWeatherVote('malam'), 'night')
  assert.equal(parsePanjatWeatherVote('sore'), 'sunset')
  assert.equal(parsePanjatWeatherVote('pagi'), 'day')
  assert.equal(parsePanjatWeatherVote('hujan'), 'storm')
  assert.equal(parsePanjatWeatherVote('badai'), 'storm')

  assert.equal(parsePanjatCrowdEmote('joget'), 'dance')
  assert.equal(parsePanjatCrowdEmote('lompat'), 'jump')
  assert.equal(parsePanjatCrowdEmote('semangat'), 'cheer')
  assert.equal(parsePanjatCrowdEmote('wkwk'), 'laugh')

  const s = createSession({gameId: 'panjat-pinang', create: () => panjatPinang({...panjatDefaults, autoDemo: false})})
  s.start()
  const sid = s.snapshot().sessionId

  // Rizal naik tiang, Sari masuk antrean
  assert.equal(s.dispatch(chat('p1', 'u-rizal', 'Rizal', 'pinang', 1), sid), 'accepted')
  assert.equal(s.dispatch(chat('p2', 'u-sari', 'Sari', 'pinang', 2), sid), 'accepted')
  confirmPanjatPresence(s, 'u-rizal', 'Rizal')
  assert.equal(s.snapshot().state!.climber?.username, 'Rizal')
  assert.equal(s.snapshot().state!.queue[0]?.username, 'Sari')

  // Naikkan oli dulu lalu ketik 'kapur' -> oli turun -4% + lastChatCue.kind === 'kapur'
  s.dispatch(chat('o1', 'u-troll', 'Troll', 'licin', 3), sid)
  const oilBefore = s.snapshot().state!.oilLevel
  assert.equal(s.dispatch(chat('k1', 'u-help', 'Penolong', 'kapur', 4), sid), 'accepted')
  assert.equal(s.snapshot().state!.oilLevel, oilBefore - 4)
  assert.equal(s.snapshot().state!.lastChatCue?.kind, 'kapur')
  // Cooldown 2 dtk kapur
  assert.equal(s.dispatch(chat('k2', 'u-help2', 'Penolong2', 'bersih', 5), sid), 'ignored')

  // Orang asing ketik 'keluar' -> tidak boleh menjatuhkan Rizal (anti-troll)
  assert.equal(s.dispatch(chat('x0', 'u-asing', 'Asing', 'keluar', 6), sid), 'ignored')
  assert.equal(s.snapshot().state!.climber?.username, 'Rizal')

  // Rizal sendiri ketik 'turun' -> langsung handover ke Sari!
  assert.equal(s.dispatch(chat('x1', 'u-rizal', 'Rizal', 'turun', 7), sid), 'accepted')
  assert.equal(s.snapshot().state!.lastChatCue?.kind, 'keluar')
  assert.equal(s.snapshot().state!.runState, 'HANDOVER')
  s.tick(1000)
  s.tick(1000)
  confirmPanjatPresence(s, 'u-sari', 'Sari')
  assert.equal(s.snapshot().state!.climber?.username, 'Sari')

  // Vote cuaca 'malam': 1 voter -> weatherVote 1/3; 3 voter unik -> timeOfDay = 'night'
  assert.equal(s.dispatch(chat('pw1', 'pv1', 'PV1', 'malam', 8), sid), 'accepted')
  assert.deepEqual(s.snapshot().state!.weatherVote, {kind: 'night', count: 1, target: 3})
  assert.equal(s.dispatch(chat('pw2', 'pv2', 'PV2', 'malam', 9), sid), 'accepted')
  assert.equal(s.dispatch(chat('pw3', 'pv3', 'PV3', 'malam', 10), sid), 'accepted')
  assert.equal(s.snapshot().state!.phase.timeOfDay, 'night')
  assert.equal(s.snapshot().state!.weatherOverride?.kind, 'night')
  assert.equal(s.snapshot().state!.weatherVote, undefined)

  // Emote warga desa: 'joget' -> crowdEmote.kind === 'dance' + cooldown 2 dtk
  assert.equal(s.dispatch(chat('pe1', 'peu1', 'Warga1', 'joget', 11), sid), 'accepted')
  assert.equal(s.snapshot().state!.crowdEmote?.kind, 'dance')
  assert.equal(s.snapshot().state!.lastChatCue?.kind, 'emote')
  assert.equal(s.dispatch(chat('pe2', 'peu2', 'Warga2', 'lompat', 12), sid), 'ignored')
  for (let i = 0; i < 3; i++) s.tick(1000)
  assert.equal(s.dispatch(chat('pe3', 'peu3', 'Warga3', 'semangat', 13), sid), 'accepted')
  assert.equal(s.snapshot().state!.crowdEmote?.kind, 'cheer')
})
