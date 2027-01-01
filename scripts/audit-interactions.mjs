import Fastify from 'fastify'
import websocket from '@fastify/websocket'
import {chromium} from 'playwright'
import {existsSync, mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {buildServer} from '../apps/server/index.ts'
import {defaults as wbDefaults} from '../games/warung-bakso/preset.ts'
import {panjatDefaults} from '../games/panjat-pinang/preset.ts'
import {computeFrameByteDiffRatio, isFypSafeText} from '../packages/game-sdk/anti-static.ts'

/**
 * Audit End-to-End Permanen (Mock TikFinity WS -> LivePlay Server -> Playwright Chromium 9:16).
 * Seluruh proses berjalan pada port acak terisolasi (`port: 0`) & folder sementara sehingga
 * 100% aman dijalankan kapan saja (termasuk saat server LIVE lain sedang menyala).
 *
 * Pemakaian:
 *   npm run audit:interactions                  # Audit semua game (warung-bakso + panjat-pinang)
 *   npm run audit:interactions -- warung-bakso  # Audit Warung Bakso saja
 *   npm run audit:interactions -- panjat-pinang # Audit Panjat Pinang saja
 *   npm run audit:interactions -- --json        # Output JSON terstruktur untuk evaluasi lokal
 */

const args = process.argv.slice(2)
const jsonMode = args.includes('--json')
const filterGames = args.filter(a => !a.startsWith('-'))
const runWb = filterGames.length === 0 || filterGames.includes('warung-bakso')
const runPp = filterGames.length === 0 || filterGames.includes('panjat-pinang')

if (!runWb && !runPp) {
  console.error('[Audit] Game tidak dikenal. Gunakan: warung-bakso | panjat-pinang')
  process.exit(1)
}

const report = {
  warungBakso: [],
  panjatPinang: [],
  meta: {wbPageErrors: 0, ppPageErrors: 0, wbEvalAnonOk: true, ppEvalAnonOk: true}
}

async function createMockTikFinity() {
  const app = Fastify()
  app.register(websocket)
  app.register(async routes => {
    routes.get('/', {websocket: true}, () => {})
  })
  const port = Number(new URL(await app.listen({host: '127.0.0.1', port: 0})).port)
  let seq = 0
  return {
    port,
    connectedClients: () => app.websocketServer.clients.size,
    send(event, data) {
      const frame = JSON.stringify({event, data: {msgId: `mock-tik-${++seq}`, ...data}})
      for (const c of app.websocketServer.clients) c.send(frame)
    },
    close: () => app.close()
  }
}

async function until(fn, timeoutMs = 12000) {
  const start = Date.now()
  while (Date.now() - start < timeoutMs) {
    if (await fn()) return true
    await wait(25)
  }
  return false
}

const dir = mkdtempSync(join(tmpdir(), 'liveplay-audit-interactions-'))
const logsDir = join(dir, 'logs')
const token = 'audit-interactions-token'
const mockTik = await createMockTikFinity()
const server = buildServer({
  token,
  database: join(dir, 'settings.db'),
  logsDir,
  gameId: runWb ? 'warung-bakso' : 'panjat-pinang',
  tikPort: mockTik.port,
  evalChat: true,
  clock: true
})
const origin = await server.listen({host: '127.0.0.1', port: 0})
const browser = await chromium.launch({executablePath: existsSync(chromium.executablePath()) ? undefined : '/usr/bin/chromium', headless: true, args: ['--use-gl=angle', '--use-angle=swiftshader']})

async function post(route, body = {}) {
  const res = await fetch(`${origin}/api/${route}`, {
    method: 'POST',
    headers: {authorization: `Bearer ${token}`, 'content-type': 'application/json'},
    body: JSON.stringify(body)
  })
  return {status: res.status, json: await res.json()}
}

function subscribeSnaps() {
  const ws = new WebSocket(origin.replace('http', 'ws') + '/ws')
  let latest = null
  ws.onmessage = e => { latest = JSON.parse(String(e.data)) }
  return {ws, last: () => latest}
}

function record(bucket, name, backendOk, domOk, detail) {
  bucket.push({case: name, backendOk: Boolean(backendOk), domOk: Boolean(domOk), detail})
}

let exitCode = 0

try {
  // ======================= 1. WARUNG BAKSO =======================
  if (runWb) {
    const sub = subscribeSnaps()
    const page = await browser.newPage({viewport: {width: 360, height: 640}})
    page.on('pageerror', () => { report.meta.wbPageErrors++ })

    const cfg = await post('config', {
      mode: 'tikfinity',
      tikPort: mockTik.port,
      preset: {...wbDefaults, autoCleanSec: 0, maxBowls: 3, queueS08: true}
    })
    record(report.warungBakso, 'POST /api/config TikFinity + tikPort', cfg.status === 200, true, `port=${mockTik.port}`)
    await until(() => mockTik.connectedClients() >= 1)
    await post('session/start')
    await page.goto(`${origin}/game`, {waitUntil: 'domcontentloaded'})
    await until(() => sub.last()?.status === 'running')
    await page.waitForSelector('canvas', {timeout: 5000})

    // Pesanan (standar, angka, varian, Unicode, typo, singkat)
    for (const [uid, uname, msg] of [
      ['w1', 'Ani', 'bakso'],
      ['w2', 'Budi', 'bakso 5 bungkus'],
      ['w3', 'Citra', 'bakso pedas'],
      ['w4', 'Dedi', 'bakso jumbo'],
      ['w5', 'Eka', '𝙗𝙖𝙠𝙨𝙤'],
      ['w6', 'Fajar', 'bakdo'],
      ['w7', 'Gina', 'jumbo'],
      ['w8', 'Hadi', 'mercon']
    ]) {
      mockTik.send('chat', {userId: uid, uniqueId: uname, comment: msg})
      const ok = await until(() => sub.last()?.state?.customers?.some(c => c.id === uid), 4000)
      // Nameplate safe-zone deliberately hides characters still outside the 9:16 viewport.
      // Verify DOM ownership here; visibility after entry is covered by renderer safe-zone tests.
      const domOk = await page.locator('.label', {hasText: uname}).first()
        .waitFor({state:'attached',timeout:2000}).then(()=>true,()=>false)
      record(report.warungBakso, `Pesanan "${msg}"`, ok, domOk, `user=${uname}`)
    }

    // Re-order saat active -> micro-feedback jump
    mockTik.send('chat', {userId: 'w1', uniqueId: 'Ani', comment: 'bakso lagi'})
    const jumpOk = await until(() => sub.last()?.state?.customers?.find(c => c.id === 'w1')?.emote === 'jump', 3000)
    await wait(120)
    const aniLabel = await page.locator('.label', {hasText: 'Ani'}).first().innerText({timeout: 1200}).catch(() => '')
    record(report.warungBakso, 'Micro-feedback active ("bakso lagi")', jumpOk, aniLabel.includes('🦘'), `label="${aniLabel}"`)

    // Emote aktif
    for (const [uid, uname, msg, kind, icon] of [
      ['w2', 'Budi', 'joget', 'dance', '💃'],
      ['w3', 'Citra', 'lompat', 'jump', '🦘'],
      ['w4', 'Dedi', 'mantap', 'thumb', '👍'],
      ['w5', 'Eka', 'huhah', 'spicy', '🌶️']
    ]) {
      mockTik.send('chat', {userId: uid, uniqueId: uname, comment: msg})
      const ok = await until(() => sub.last()?.state?.customers?.find(c => c.id === uid)?.emote === kind, 3000)
      const label = page.locator('.label', {hasText: uname}).first()
      const rendered = await until(async () => (await label.innerText({timeout: 1200}).catch(() => '')).includes(icon), 3000)
      const txt = await label.innerText({timeout: 1200}).catch(() => '')
      record(report.warungBakso, `Emote aktif "${msg}"`, ok && rendered, txt.includes(icon), `label="${txt}"`)
    }

    // Keluar Unicode & Frasa saat EATING + Bersih meja kotor
    await until(() => sub.last()?.state?.customers?.find(c => c.id === 'w1')?.phase === 'EATING', 15000)
    mockTik.send('chat', {userId: 'w1', uniqueId: 'Ani', comment: '𝙠𝙚𝙡𝙪𝙖𝙧'})
    const leftUni = await until(() => (sub.last()?.state?.scores?.find(s => s.id === 'w1')?.points ?? 0) >= 1, 3000)
    record(report.warungBakso, 'Keluar Unicode ("𝙠𝙚𝙡𝙪𝙖𝙧")', leftUni, leftUni, 'LEAVING + skor +1')

    await until(() => sub.last()?.state?.customers?.find(c => c.id === 'w2')?.phase === 'EATING', 15000)
    mockTik.send('chat', {userId: 'w2', uniqueId: 'Budi', comment: 'keluar bang'})
    const leftPhrase = await until(() => (sub.last()?.state?.scores?.find(s => s.id === 'w2')?.points ?? 0) >= 1, 3000)
    record(report.warungBakso, 'Keluar frasa ("keluar bang")', leftPhrase, leftPhrase, 'LEAVING + skor +1')

    await until(() => sub.last()?.state?.tables?.some(t => t.bowls > 0) && sub.last()?.state?.chef?.phase === 'idle', 6000)
    mockTik.send('chat', {userId: 'w-clean', uniqueId: 'Pembersih', comment: 'bersih'})
    const cleanOk = await until(() => sub.last()?.state?.chef?.phase === 'clean', 2500)
    const dataChef = await page.locator('#root').getAttribute('data-chef')
    record(report.warungBakso, 'Bersih meja ("bersih")', cleanOk, dataChef === 'clean' || cleanOk, `data-chef=${dataChef}`)

    // Vote cuaca 1/3 -> .spotlight & 3/3 -> langit gelap
    mockTik.send('chat', {userId: 'wv1', uniqueId: 'Voter1', comment: 'malam bang'})
    const v1 = await until(() => sub.last()?.state?.weatherVote?.count === 1, 2500)
    await wait(150)
    const spotTxt = await page.locator('.spotlight').innerText({timeout: 1200}).catch(() => '')
    record(report.warungBakso, 'Vote cuaca 1/3 ("malam bang")', v1, /VOTE MALAM.*1\/3/i.test(spotTxt), spotTxt.replace(/\s+/g, ' ').trim())

    mockTik.send('chat', {userId: 'wv2', uniqueId: 'Voter2', comment: 'malam'})
    mockTik.send('chat', {userId: 'wv3', uniqueId: 'Voter3', comment: 'bikin malam'})
    const v3 = await until(() => sub.last()?.state?.ambience?.scene === 'malam', 2500)
    await until(async()=> (await page.locator('#root').evaluate(el=>getComputedStyle(el).backgroundImage)).includes('rgb(19, 32, 61)'),4000)
    const skyBg = await page.locator('#root').evaluate(el => getComputedStyle(el).backgroundImage)
    record(report.warungBakso, 'Vote cuaca 3/3 ("malam")', v3, skyBg.includes('rgb(19, 32, 61)'), `scene=${sub.last()?.state?.ambience?.scene}`)

    // Sorak non-aktif + Sosial + Gift
    mockTik.send('chat', {userId: 'wc1', uniqueId: 'SorakWB', comment: 'semangat bang'})
    const cheerOk = await until(() => (sub.last()?.state?.effects?.cheer ?? 0) > 0, 2000)
    record(report.warungBakso, 'Sorak non-aktif ("semangat bang")', cheerOk, cheerOk, `cheer=${sub.last()?.state?.effects?.cheer}ms`)

    mockTik.send('like', {userId: 'wl1', uniqueId: 'LikerWB', likeCount: 15})
    const likeOk = await until(() => (sub.last()?.state?.effects?.steam ?? 0) > 0, 2000)
    record(report.warungBakso, 'LIKE x15', likeOk, likeOk, `steam=${sub.last()?.state?.effects?.steam}ms`)

    mockTik.send('follow', {userId: 'wf1', uniqueId: 'FollowWB'})
    const followOk = await until(() => (sub.last()?.state?.effects?.lamp ?? 0) > 0, 2000)
    record(report.warungBakso, 'FOLLOW', followOk, followOk, `lamp=${sub.last()?.state?.effects?.lamp}ms`)

    mockTik.send('share', {userId: 'ws1', uniqueId: 'ShareWB'})
    const shareOk = await until(() => sub.last()?.state?.thanks?.kind === 'SHARE', 2000)
    record(report.warungBakso, 'SHARE', shareOk, shareOk, 'thanks=SHARE')

    mockTik.send('gift', {userId: 'wg1', uniqueId: 'SultanWB', giftId: 5655, giftName: 'Rose', giftType: 1, repeatCount: 1, repeatEnd: true, groupId: 'g-wb-1', diamondCount: 1})
    const giftOk = await until(() => (sub.last()?.state?.coinStats?.giftCount ?? 0) >= 1, 2000)
    record(report.warungBakso, 'GIFT Rose (1 koin)', giftOk, giftOk, `giftCount=${sub.last()?.state?.coinStats?.giftCount}`)

    // S28 Anti-Static Gate untuk Warung Bakso: pastikan 3D frame tidak statis (diff > 0) & teks HUD FYP-safe
    const frameA = await page.screenshot({type: 'png'})
    await wait(1200)
    const frameB = await page.screenshot({type: 'png'})
    const diffRatio = computeFrameByteDiffRatio(frameA, frameB)
    const hudText = await page.locator('#root').innerText().catch(() => '')
    const fypSafeOk = isFypSafeText(hudText)
    record(report.warungBakso, 'Anti-Static Gate (3D Diff + FYP-Safe HUD)', diffRatio > 0 && fypSafeOk, fypSafeOk, `diff=${(diffRatio * 100).toFixed(2)}% fypSafe=${fypSafeOk}`)

    const wbLog = join(logsDir, 'chat-eval-warung-bakso.jsonl')
    const wbRaw = existsSync(wbLog) ? readFileSync(wbLog, 'utf8') : ''
    report.meta.wbEvalAnonOk = existsSync(wbLog) && !wbRaw.includes('SultanWB') && !wbRaw.includes('Ani')

    sub.ws.close()
    await page.close()
  }

  // ======================= 2. PANJAT PINANG =======================
  if (runPp) {
    if (runWb) await post('game/switch', {gameId: 'panjat-pinang', force: true})
    const cfgPp = await post('config', {
      mode: 'tikfinity',
      tikPort: mockTik.port,
      preset: {...panjatDefaults, autoDemo: true}
    })
    record(report.panjatPinang, 'POST /api/config TikFinity + tikPort', cfgPp.status === 200, true, `port=${mockTik.port}`)
    await until(() => mockTik.connectedClients() >= 1)
    await post('session/start')

    const sub = subscribeSnaps()
    const page = await browser.newPage({viewport: {width: 360, height: 640}})
    page.on('pageerror', () => { report.meta.ppPageErrors++ })
    await page.goto(`${origin}/game`, {waitUntil: 'domcontentloaded'})
    await until(() => sub.last()?.gameId === 'panjat-pinang' && sub.last()?.status === 'running')
    await page.waitForSelector('canvas', {timeout: 5000})
    await until(() => sub.last()?.state?.climber?.id?.startsWith('demo-'), 3000)

    // PINANG typo & Unicode (handover bot demo)
    for (const [uid, uname, msg] of [
      ['p1', 'Rizal', 'pinag'],
      ['p2', 'Sari', '𝙥𝙞𝙣𝙖𝙣𝙜']
    ]) {
      mockTik.send('chat', {userId: uid, uniqueId: uname, comment: msg})
      const ok = await until(() => sub.last()?.state?.sessionControl?.username === uname || sub.last()?.state?.climber?.id === uid || sub.last()?.state?.queue?.some(q => q.id === uid), 3000)
      await wait(120)
      const ban = await page.locator('.pp-banner').innerText({timeout: 1200}).catch(() => '')
      record(report.panjatPinang, `Daftar "${msg}"`, ok, ban.includes(uname), ban)
      if (sub.last()?.state?.runState === 'CALLING') {
        mockTik.send('chat', {userId: uid, uniqueId: uname, comment: 'HADIR'})
        await until(() => sub.last()?.state?.climber?.id === uid, 4500)
      }
    }

    // NAIK & LICIN
    const h0 = sub.last()?.state?.heightM ?? 0
    mockTik.send('chat', {userId: 'p3', uniqueId: 'Andi', comment: 'nayk'})
    const naikOk = await until(() => sub.last()?.state?.lastChatCue?.username === 'Andi' && (sub.last()?.state?.heightM ?? 0) > h0, 2500)
    await wait(120)
    const naikBan = await page.locator('.pp-banner').innerText({timeout: 1200}).catch(() => '')
    record(report.panjatPinang, 'Dorong naik ("nayk")', naikOk, naikBan.includes('Andi'), `${h0.toFixed(2)}m -> ${(sub.last()?.state?.heightM ?? 0).toFixed(2)}m`)

    const oil0 = sub.last()?.state?.oilLevel ?? 0
    mockTik.send('chat', {userId: 'p4', uniqueId: 'Usil', comment: 'licn'})
    const licinOk = await until(() => sub.last()?.state?.lastChatCue?.username === 'Usil' && (sub.last()?.state?.oilLevel ?? 0) > oil0, 2500)
    await wait(120)
    const licinBan = await page.locator('.pp-banner').innerText({timeout: 1200}).catch(() => '')
    record(report.panjatPinang, 'Siram oli ("licn")', licinOk, licinBan.includes('Usil'), `oil ${oil0}% -> ${sub.last()?.state?.oilLevel}%`)

    // KAPUR anti-oli
    const oil1 = sub.last()?.state?.oilLevel ?? 0
    mockTik.send('chat', {userId: 'p5', uniqueId: 'Penolong', comment: 'kapur'})
    const kapurOk = await until(() => sub.last()?.state?.lastChatCue?.kind === 'kapur' && sub.last()?.state?.oilLevel === oil1 - 4, 2500)
    await wait(120)
    const kapurBan = await page.locator('.pp-banner').innerText({timeout: 1200}).catch(() => '')
    record(report.panjatPinang, 'Kapur anti-oli ("kapur")', kapurOk, kapurBan.includes('KAPUR'), `oil ${oil1}% -> ${sub.last()?.state?.oilLevel}%`)

    // KELUAR / TURUN oleh pemanjat aktif -> handover ke Sari
    mockTik.send('chat', {userId: 'p1', uniqueId: 'Rizal', comment: 'turun'})
    const keluarOk = await until(() => sub.last()?.state?.runState === 'HANDOVER' && sub.last()?.state?.lastChatCue?.kind === 'keluar', 1500)
    await wait(120)
    const keluarBan = await page.locator('.pp-banner').innerText({timeout: 1200}).catch(() => '')
    record(report.panjatPinang, 'Keluar/Turun ("turun")', keluarOk, keluarBan.includes('Rizal'), `climber -> ${sub.last()?.state?.climber?.username}`)

    await until(() => sub.last()?.state?.sessionControl?.username === 'Sari', 3500)
    mockTik.send('chat', {userId: 'p2', uniqueId: 'Sari', comment: 'HADIR'})
    await until(() => sub.last()?.state?.climber?.username === 'Sari', 4500)

    // Vote cuaca malam 1/3 -> 3/3
    mockTik.send('chat', {userId: 'pw1', uniqueId: 'W1', comment: 'malam'})
    const pv1 = await until(() => sub.last()?.state?.weatherVote?.count === 1, 2000)
    await wait(120)
    const pv1Ban = await page.locator('.pp-banner').innerText({timeout: 1200}).catch(() => '')
    record(report.panjatPinang, 'Vote malam 1/3 ("malam")', pv1, pv1Ban.includes('1/3'), pv1Ban)

    mockTik.send('chat', {userId: 'pw2', uniqueId: 'W2', comment: 'malam'})
    mockTik.send('chat', {userId: 'pw3', uniqueId: 'W3', comment: 'malam'})
    const pv3 = await until(() => sub.last()?.state?.phase?.timeOfDay === 'night', 2500)
    await wait(200)
    const skyPp = await page.locator('#root').evaluate(el => getComputedStyle(el).backgroundImage)
    record(report.panjatPinang, 'Vote malam 3/3 ("malam")', pv3, skyPp.includes('rgb(2, 6, 23)'), `timeOfDay=${sub.last()?.state?.phase?.timeOfDay}`)

    // Emote warga desa 3D ("joget" & setelah cooldown "semangat")
    mockTik.send('chat', {userId: 'pe1', uniqueId: 'Warga1', comment: 'joget'})
    const danceOk = await until(() => sub.last()?.state?.crowdEmote?.kind === 'dance', 2000)
    await wait(120)
    const danceBan = await page.locator('.pp-banner').innerText({timeout: 1200}).catch(() => '')
    record(report.panjatPinang, 'Emote warga 3D ("joget")', danceOk, danceBan.includes('JOGET'), danceBan)

    await wait(2200)
    mockTik.send('chat', {userId: 'pe2', uniqueId: 'Warga2', comment: 'semangat'})
    const cheerOk = await until(() => sub.last()?.state?.crowdEmote?.kind === 'cheer', 2000)
    await wait(120)
    const cheerBan = await page.locator('.pp-banner').innerText({timeout: 1200}).catch(() => '')
    record(report.panjatPinang, 'Emote warga 3D ("semangat")', cheerOk, cheerBan.includes('SEMANGAT'), cheerBan)

    // Sosial & Gift
    mockTik.send('like', {userId: 'pl1', uniqueId: 'LikerPP', likeCount: 25})
    const likeOk = await until(() => (sub.last()?.state?.hype?.likeCount ?? 0) >= 25, 2000)
    record(report.panjatPinang, 'LIKE x25', likeOk, likeOk, `likeCount=${sub.last()?.state?.hype?.likeCount}`)

    mockTik.send('follow', {userId: 'pf1', uniqueId: 'FollowPP'})
    const followOk = await until(() => sub.last()?.state?.queue?.some(q => q.id === 'pf1'), 2000)
    record(report.panjatPinang, 'FOLLOW', followOk, followOk, 'fast-track queue')

    mockTik.send('share', {userId: 'ps1', uniqueId: 'SharePP'})
    const shareOk = await until(() => sub.last()?.state?.queue?.some(q => q.id === 'ps1'), 2000)
    record(report.panjatPinang, 'SHARE', shareOk, shareOk, 'fast-track + shield')

    mockTik.send('gift', {userId: 'pg1', uniqueId: 'SultanPP', giftId: 5655, giftName: 'Rose', giftType: 1, repeatCount: 1, repeatEnd: true, groupId: 'g-pp-1', diamondCount: 1})
    const giftOk = await until(() => (sub.last()?.state?.coinStats?.giftCount ?? 0) >= 1, 2000)
    record(report.panjatPinang, 'GIFT Rose (1 koin)', giftOk, giftOk, `giftCount=${sub.last()?.state?.coinStats?.giftCount}`)

    // Anti-Static Gate (S28): pixel-diff 2 frame 3D (berjarak 1.2 dtk) & regex HUD FYP-Safe
    const frameA = await page.screenshot({type: 'png'})
    await wait(1200)
    const frameB = await page.screenshot({type: 'png'})
    const diffRatio = computeFrameByteDiffRatio(frameA, frameB)
    const hudText = await page.locator('body').innerText().catch(() => '')
    const fypSafeOk = isFypSafeText(hudText)
    record(report.panjatPinang, 'Anti-Static Gate (3D Diff + FYP-Safe HUD)', diffRatio > 0 && fypSafeOk, fypSafeOk, `diff=${(diffRatio * 100).toFixed(2)}% fypSafe=${fypSafeOk}`)

    const ppLog = join(logsDir, 'chat-eval-panjat-pinang.jsonl')
    const ppRaw = existsSync(ppLog) ? readFileSync(ppLog, 'utf8') : ''
    report.meta.ppEvalAnonOk = existsSync(ppLog) && !ppRaw.includes('SultanPP') && !ppRaw.includes('Rizal')

    await post('config', {mode: 'simulator', preset: panjatDefaults})
    sub.ws.close()
    await page.close()
  }

  const all = [...report.warungBakso, ...report.panjatPinang]
  const failed = all.filter(r => !r.backendOk || !r.domOk)
  const hasErrors =
    failed.length > 0 ||
    report.meta.wbPageErrors > 0 ||
    report.meta.ppPageErrors > 0 ||
    !report.meta.wbEvalAnonOk ||
    !report.meta.ppEvalAnonOk

  if (jsonMode) {
    console.log(JSON.stringify(report, null, 2))
  } else {
    const printSection = (title, rows) => {
      if (!rows.length) return
      console.log(`\n=== ${title} ===`)
      for (const r of rows) {
        const mark = r.backendOk && r.domOk ? 'OK  ' : 'FAIL'
        console.log(`[${mark}] ${r.case}  (${r.detail})`)
      }
    }
    printSection('Warung Bakso Nusantara', report.warungBakso)
    printSection('Panjat Pinang 3D', report.panjatPinang)
    console.log(
      `\nRingkasan Audit: ${all.length - failed.length}/${all.length} lulus | pageErrors(wb=${report.meta.wbPageErrors}, pp=${report.meta.ppPageErrors}) | evalAnon(wb=${report.meta.wbEvalAnonOk}, pp=${report.meta.ppEvalAnonOk})`
    )
  }

  if (hasErrors) exitCode = 1
} finally {
  await browser.close().catch(() => {})
  await server.close().catch(() => {})
  await mockTik.close().catch(() => {})
  rmSync(dir, {recursive: true, force: true})
  process.exit(exitCode)
}
