import {confirmPanjatPresence} from './helpers/panjat-presence.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import {createSession} from '../packages/core/index.ts'
import {panjatPinang} from '../games/panjat-pinang/play.ts'
import {panjatDefaults} from '../games/panjat-pinang/preset.ts'
import {parsePanjatChatCommand} from '../games/panjat-pinang/phrases.ts'

test('Panjat v3.1.1 parsePanjatChatCommand menerima variasi alami & font Unicode untuk PINANG, NAIK, LICIN', () => {
  assert.equal(parsePanjatChatCommand('PINANG'), 'pinang')
  assert.equal(parsePanjatChatCommand('𝙥𝙞𝙣𝙖𝙣𝙜'), 'pinang')
  assert.equal(parsePanjatChatCommand('pinanggg bang'), 'pinang')
  assert.equal(parsePanjatChatCommand('pinag'), 'pinang')
  assert.equal(parsePanjatChatCommand('pinnag bang'), 'pinang')
  assert.equal(parsePanjatChatCommand('pijang'), 'pinang')
  assert.equal(parsePanjatChatCommand('mau ikut panjat'), 'pinang')

  assert.equal(parsePanjatChatCommand('NAIK'), 'naik')
  assert.equal(parsePanjatChatCommand('𝙣𝙖𝙞𝙠'), 'naik')
  assert.equal(parsePanjatChatCommand('naikkk terus'), 'naik')
  assert.equal(parsePanjatChatCommand('nayk bang'), 'naik')
  assert.equal(parsePanjatChatCommand('dorong bang'), 'naik')
  assert.equal(parsePanjatChatCommand('gasss'), 'naik')

  assert.equal(parsePanjatChatCommand('LICIN'), 'licin')
  assert.equal(parsePanjatChatCommand('licinnn'), 'licin')
  assert.equal(parsePanjatChatCommand('licn bang'), 'licin')
  assert.equal(parsePanjatChatCommand('siram oli'), 'licin')

  assert.equal(parsePanjatChatCommand('halo kak apa kabar'), null)
  assert.equal(parsePanjatChatCommand('baik kak'), null)
  assert.equal(parsePanjatChatCommand('pinjam dulu'), null)
})

test('Panjat v3.1.1 penonton nyata ketik PINANG menggantikan bot demo setelah HADIR dan countdown di tiang + emit lastChatCue', () => {
  const s = createSession({gameId: 'panjat-pinang', create: () => panjatPinang({...panjatDefaults, autoDemo: true})})
  s.start()
  const sid = s.snapshot().sessionId

  // Tick 1 detik -> bot demo Warga17an-1 otomatis naik tiang
  s.tick(1000)
  assert.ok(s.snapshot().state?.climber?.id.startsWith('demo-'), 'Bot demo seharusnya sedang di tiang saat sepi')

  // Penonton nyata ketik PINANG -> langsung menggantikan bot demo di tiang tanpa nunggu 2 menit!
  const res = s.dispatch(
    {id: 'p1', source: 'tikfinity', timestamp: 2, user: {id: 'u-budi', username: 'Budi'}, type: 'COMMENT', data: {message: 'pinang'}},
    sid
  )
  assert.equal(res, 'accepted')
  assert.equal(s.snapshot().state?.lastChatCue?.kind, 'pinang')
  assert.equal(s.snapshot().state?.lastChatCue?.username, 'Budi')
  confirmPanjatPresence(s, 'u-budi', 'Budi')
  assert.equal(s.snapshot().state?.climber?.username, 'Budi')
})

test('Panjat v3.1.1 ketik NAIK memberikan dorongan nyata (+0.65m) menang melawan oli dan memicu lastChatCue naik', () => {
  const s = createSession({gameId: 'panjat-pinang', create: () => panjatPinang({...panjatDefaults, autoDemo: true})})
  s.start()
  const sid = s.snapshot().sessionId
  s.tick(1000)
  s.dispatch(
    {id: 'p1', source: 'tikfinity', timestamp: 2, user: {id: 'u-sari', username: 'Sari'}, type: 'COMMENT', data: {message: 'PINANG'}},
    sid
  )
  confirmPanjatPresence(s, 'u-sari', 'Sari')
  const hBefore = s.snapshot().state!.heightM
  assert.equal(
    s.dispatch(
      {id: 'n1', source: 'tikfinity', timestamp: 3, user: {id: 'u-andi', username: 'Andi'}, type: 'COMMENT', data: {message: 'naikkk'}},
      sid
    ),
    'accepted'
  )
  const hAfter = s.snapshot().state!.heightM
  assert.ok(hAfter - hBefore >= 0.6, `NAIK harus menaikkan minimal +0.60m agar menang melawan melorot oli (aktual +${(hAfter - hBefore).toFixed(2)}m)`)
  assert.equal(s.snapshot().state?.lastChatCue?.kind, 'naik')
  assert.equal(s.snapshot().state?.lastChatCue?.username, 'Andi')

  // Setelah 1 detik melorot alami, posisi tetap lebih tinggi daripada sebelum NAIK!
  s.tick(1000)
  assert.ok(s.snapshot().state!.heightM > hBefore + 0.25, 'Setelah 1 detik melorot oli, hasil 1x NAIK harus tetap terasa naik')
})

test('Panjat v3.1.1 ketik PINANG tetap bekerja pada mode v1-legacy dan NAIK saat tiang kosong (autoDemo=false) memanggil pemanjat sebelum mulai', () => {
  const sV1 = createSession({
    gameId: 'panjat-pinang',
    create: () => panjatPinang({...panjatDefaults, giftMode: 'v1-legacy', autoDemo: false})
  })
  sV1.start()
  const sid1 = sV1.snapshot().sessionId
  assert.equal(
    sV1.dispatch({id: 'v1-p', source: 'simulator', timestamp: 1, user: {id: 'u1', username: 'Rina'}, type: 'COMMENT', data: {message: 'PINANG'}}, sid1),
    'accepted'
  )
  confirmPanjatPresence(sV1, 'u1', 'Rina')
  assert.equal(sV1.snapshot().state?.climber?.username, 'Rina')

  const sEmpty = createSession({
    gameId: 'panjat-pinang',
    create: () => panjatPinang({...panjatDefaults, giftMode: 'v2-hype', autoDemo: false})
  })
  sEmpty.start()
  const sid2 = sEmpty.snapshot().sessionId
  assert.equal(
    sEmpty.dispatch({id: 'v3-n', source: 'simulator', timestamp: 1, user: {id: 'u2', username: 'Deni'}, type: 'COMMENT', data: {message: 'NAIK'}}, sid2),
    'accepted'
  )
  confirmPanjatPresence(sEmpty, 'u2', 'Deni')
  assert.equal(sEmpty.snapshot().state?.climber?.username, 'Deni')
})
