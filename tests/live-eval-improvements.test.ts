import assert from 'node:assert/strict'
import {existsSync, mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {
  isBaksoOrder,
  normalizeChatText,
  parseCleanCommand,
  parseEmote,
  parseVariant,
  parseWeatherVote
} from '../games/warung-bakso/phrases.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {createChatEvaluator} from '../apps/server/chat-eval.ts'
import {monitor} from '../apps/server/monitor.ts'
import {createServerTts, type TtsClip} from '../apps/server/tts.ts'
import type {SessionSnapshot} from '../packages/game-sdk/index.ts'
import type {State} from '../packages/client/index.ts'

test('S19 normalizeChatText dan isBaksoOrder menerima font Unicode, bakso berangka, typo bakdo, dan varian singkat', () => {
  assert.equal(normalizeChatText('  𝙗𝙖𝙠𝙨𝙤  '), 'bakso')
  assert.equal(normalizeChatText('𝐁𝐀𝐊𝐒𝐎 𝟏𝟎'), 'BAKSO 10')

  for (const ok of [
    'bakso 2',
    'bakso 5',
    'bakso 10 ya pak di bungkus',
    'mau bakso 30 porsi',
    '𝙗𝙖𝙠𝙨𝙤',
    'bakdo',
    'jumbo',
    'mercon 5 bang',
    'pedas'
  ]) {
    assert.equal(isBaksoOrder(ok), true, `Seharusnya diterima sebagai pesanan: "${ok}"`)
  }
  for (const no of ['halo bang', 'es teh 1', 'mau mie ayam', 'antek antek asing', 'aku']) {
    assert.equal(isBaksoOrder(no), false, `Seharusnya ditolak: "${no}"`)
  }

  assert.equal(parseVariant('bakso beranak'), 'jumbo')
  assert.equal(parseVariant('bakso lvl 100'), 'spicy')
  assert.equal(parseCleanCommand('aku mau bantu bersih bersih'), true)
  assert.equal(parseCleanCommand('berish'), true)
  assert.equal(parseWeatherVote('hujan hujaan hujan'), 'hujan')
  assert.equal(parseWeatherVote('hujab'), 'hujan')
  assert.equal(parseEmote('enak banget'), 'thumb')
  assert.equal(parseEmote('sudah enak sekali bintang 5'), 'thumb')
  assert.equal(parseEmote('mantap mang,enak'), 'thumb')
})

test('S19 pemain active mengetik bakso lagi tetap mengembalikan active namun memicu micro-feedback jump', () => {
  const game = restaurant()
  let seq = 0
  const send = (id: string, message: string) =>
    game.onEvent({
      id: 'ev-' + (++seq),
      source: 'simulator',
      timestamp: seq,
      user: {id, username: id},
      type: 'COMMENT',
      data: {message}
    })

  assert.equal(send('budi', 'bakso 5'), 'accepted')
  assert.equal(game.snapshot().customers.length, 1)
  assert.equal(send('budi', 'bakso lagi bang'), 'active')
  assert.equal(game.snapshot().customers.length, 1)
  assert.equal(game.snapshot().customers[0].emote, 'jump')
})

test('S19 server TTS memakai jeda idle 42 detik agar koki tidak cerewet saat sepi', async () => {
  const clips: TtsClip[] = []
  const engine = createServerTts(
    {id: 'mock', async synthesize(text) { return Buffer.from(text) }},
    {onClip: clip => clips.push(clip)}
  )
  const idleSnap: SessionSnapshot<State> = {
    version: 1,
    gameId: 'warung-bakso',
    sessionId: 'sess-idle',
    seq: 1,
    status: 'running',
    state: {
      customers: [],
      scores: [],
      effects: {steam: 0, lamp: 0, rain: 0},
      tts: true,
      ttsEngine: 'neural-edge'
    }
  }
  await engine.inspect(idleSnap, 1000)
  // 20 detik kemudian belum boleh bicara lagi (dulu 14 detik sudah bicara!)
  await engine.inspect({...idleSnap, seq: 2}, 21000)
  assert.equal(clips.length, 0)
  // Setelah >= 42 detik baru menyapa hangat 1 kali
  await engine.inspect({...idleSnap, seq: 3}, 44000)
  assert.equal(clips.length, 1)
  engine.dispose()
})

test('S19 chatEval mencatat gift secara anonim tanpa username/userId dan monitor meredam spam Like saat TikFinity LIVE', () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-gifteval-'))
  try {
    const evaluator = createChatEvaluator({gameId: 'warung-bakso', logsDir: dir, enabled: true})
    evaluator.recordGift({
      mode: 'tikfinity',
      outcome: 'accepted',
      giftId: '5655',
      giftName: 'Rose',
      count: 3,
      coins: 3
    })
    evaluator.recordGift({
      mode: 'tikfinity',
      outcome: 'accepted',
      giftId: '7934',
      giftName: 'Kopi Susu',
      count: 1,
      coins: 5
    })
    const insights = evaluator.insights()
    assert.equal(insights.topGifts.length, 2)
    assert.equal(insights.topGifts[0].giftName, 'Kopi Susu')
    assert.equal(insights.topGifts[0].totalCoins, 5)

    const raw = readFileSync(join(dir, 'chat-eval-warung-bakso.jsonl'), 'utf8').trim().split(/\r?\n/)
    assert.equal(raw.length, 2)
    const row = JSON.parse(raw[0]) as Record<string, unknown>
    assert.equal(row.kind, 'gift')
    assert.equal(row.giftId, '5655')
    assert.equal('username' in row, false)
    assert.equal('userId' in row, false)
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }

  // Monitor pada mode TikFinity tidak mencetak baris detail per-tap Like, tapi tetap merangkum di [15 dtk]
  const lines: string[] = []
  const log = monitor(line => lines.push(line))
  log.source(true)
  log.session('running')
  for (let i = 0; i < 20; i++) log.event({type: 'LIKE', data: {count: 15}}, 'accepted')
  log.event({type: 'GIFT', data: {count: 2, giftName: 'Kopi Susu'}}, 'accepted')
  assert.equal(lines.some(l => /Like x15/.test(l)), false, 'Like per-tap saat TikFinity LIVE tidak boleh membanjiri terminal')
  assert.equal(lines.some(l => /Gift x2.*Kopi Susu/.test(l)), true, 'Gift diterima wajib menampilkan nama gift anonim')
  log.summary()
  assert.match(lines.join(' '), /like 300.*gift 2/)
})

test('S19 launcher Start LivePlay (Admin).cmd tersedia dengan auto-elevasi UAC', () => {
  const adminCmd = 'packaging/Start LivePlay (Admin).cmd'
  assert.equal(existsSync(adminCmd), true)
  const content = readFileSync(adminCmd, 'utf8')
  assert.match(content, /Start-Process/i)
  assert.match(content, /RunAs/i)
  assert.match(content, /apps\\server\\cli\.ts/i)
})
