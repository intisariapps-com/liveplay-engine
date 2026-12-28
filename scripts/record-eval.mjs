import {chromium} from 'playwright'
import Fastify from 'fastify'
import websocket from '@fastify/websocket'
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {buildServer} from '../apps/server/index.ts'
import {DEFAULT_GAME_ID, getGame, listGames} from '../games/registry.ts'
import {defaults as warungDefaults} from '../games/warung-bakso/preset.ts'

function parseEvalArgs(argv) {
  let gameId = DEFAULT_GAME_ID
  let durationSec = 12
  let mockTikfinity = false
  let legacyGifts = false
  let sanjungV5 = false
  let compareV5 = false
  for (const raw of argv) {
    const arg = raw.trim()
    if (!arg) continue
    if (arg.startsWith('--game=')) {
      gameId = arg.slice('--game='.length).trim()
    } else if (arg.startsWith('--duration=')) {
      const n = Number(arg.slice('--duration='.length))
      if (Number.isFinite(n)) durationSec = Math.min(120, Math.max(5, Math.round(n)))
    } else if (arg === '--mock-tikfinity') {
      mockTikfinity = true
    } else if (arg === '--legacy-gifts') {
      legacyGifts = true
    } else if (arg === '--sanjung-v5') {
      sanjungV5 = true
    } else if (arg === '--compare-v5') {
      sanjungV5 = true
      compareV5 = true
    } else if (!arg.startsWith('-')) {
      gameId = arg
    }
  }
  return {gameId, durationSec, mockTikfinity, legacyGifts, sanjungV5,compareV5}
}

const {gameId, durationSec, mockTikfinity, legacyGifts, sanjungV5,compareV5} = parseEvalArgs(process.argv.slice(2))
if (!getGame(gameId)) {
  const valid = listGames().map(g => g.gameId).join(', ')
  console.error(`[record:eval] Game "${gameId}" tidak terdaftar. Pilihan: ${valid}`)
  process.exit(1)
}
if ((mockTikfinity || legacyGifts || sanjungV5) && gameId !== 'warung-bakso') {
  console.error('[record:eval] Mock TikFinity dan gift V3 tersedia untuk warung-bakso')
  process.exit(1)
}
if(sanjungV5 && !mockTikfinity){
  console.error('[record:eval] --sanjung-v5 memerlukan --mock-tikfinity')
  process.exit(1)
}

async function createMockTikFinity() {
  const app = Fastify()
  app.register(websocket)
  app.register(async routes => routes.get('/', {websocket: true}, () => {}))
  const port = Number(new URL(await app.listen({host: '127.0.0.1', port: 0})).port)
  let seq = 0
  return {
    port,
    connected: () => app.websocketServer.clients.size > 0,
    send(event, data) {
      const frame = JSON.stringify({event, data: {msgId: `video-mock-${++seq}`, ...data}})
      for (const client of app.websocketServer.clients) client.send(frame)
    },
    close: () => app.close()
  }
}

const token = randomUUID()
const mock = mockTikfinity ? await createMockTikFinity() : null
const server = buildServer({token, gameId, autoStart: !mockTikfinity && !legacyGifts && !sanjungV5, ...(mock ? {tikPort: mock.port} : {})})
const origin = await server.listen({host: '127.0.0.1', port: 0})
const tempVideoDir = mkdtempSync(join(tmpdir(), 'liveplay-eval-video-'))
const outDir = join(process.cwd(), 'recordings', gameId)
mkdirSync(outDir, {recursive: true})

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms))

async function post(path, body = {}) {
  const res = await fetch(`${origin}/api/${path}`, {
    method: 'POST',
    headers: {authorization: `Bearer ${token}`, 'content-type': 'application/json'},
    body: JSON.stringify(body)
  })
  return res.json()
}

function makeEvent(type, username, extra = {}) {
  const id = randomUUID()
  return {
    id,
    source: 'simulator',
    timestamp: Date.now(),
    user: {id: username.toLowerCase().replace(/\s+/g, '_'), username},
    type,
    data: extra
  }
}

let browser
let context
let recordedPath = ''
let evidenceSocket
const evidence={off:[],on:[]}
let phase=compareV5?'off':'on'
try {
  if (mock || legacyGifts || sanjungV5) {
    const config = await post('config', {
      mode: mock ? 'tikfinity' : 'simulator',
      ...(mock ? {tikPort: mock.port} : {}),
      preset: {...warungDefaults, ...(legacyGifts ? {giftMode: 'v3-legacy'} : {}),
        ...(sanjungV5 ? {v5Dialogue:!compareV5,joinEnabled:true,duetEnabled:true} : {})}
    })
    if (config.result !== 'accepted') throw new Error(`Konfigurasi rekaman gagal: ${config.result}`)
  }
  if (mock) {
    const connected = await Promise.race([
      (async () => {while (!mock.connected()) await sleep(50); return true})(),
      sleep(10000).then(() => false)
    ])
    if (!connected) throw new Error('Konektor TikFinity tidak terhubung ke server tiruan')
  }
  if (mock || legacyGifts) await post('session/start')
  const op = await post('operator')
  const sessionId = op.sessionId
  if(compareV5){
    evidenceSocket=new WebSocket(origin.replace('http','ws')+'/ws')
    evidenceSocket.onmessage=e=>{
      const text=JSON.parse(String(e.data))?.state?.dialogue?.text
      if(text && !evidence[phase].includes(text)) evidence[phase].push(text)
    }
  }

  browser = await chromium.launch({
    executablePath: existsSync(chromium.executablePath()) ? undefined : '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader']
  })
  context = await browser.newContext({
    viewport: {width: 540, height: 960},
    deviceScaleFactor: 1,
    recordVideo: {dir: tempVideoDir, size: {width: 540, height: 960}}
  })
  const page = await context.newPage()
  await page.goto(`${origin}/game/${gameId}`)
  await page.locator('canvas').waitFor({timeout: 20000})
  const label=async text=>page.evaluate(text=>{
    let el=document.getElementById('evaluation-mode')
    if(!el){el=document.createElement('div');el.id='evaluation-mode';el.style.cssText='position:fixed;bottom:0;left:0;right:0;background:#152c28;color:white;font:14px sans-serif;padding:8px;z-index:9999;text-align:center';document.body.append(el)}
    el.textContent=text
  },text)
  if(compareV5) await label('MOCK TIKFINITY · V5 OFF · dialog lama')

  const simulatorScript = [
    [300, makeEvent('COMMENT', 'RakaPratama', {message: 'bakso pedas mercon'})],
    [700, makeEvent('COMMENT', 'SitiAulia', {message: 'bakso jumbo komplit'})],
    [1100, makeEvent('COMMENT', 'DimasKurnia', {message: 'beli bakso 1'})],
    [1600, makeEvent('LIKE', 'NabilaPutri', {count: 120})],
    [2300, makeEvent('COMMENT', 'FajarSidik', {message: 'mau baso pedes'})],
    [3200, makeEvent('FOLLOW', 'CitraLestari', {})],
    [4500, makeEvent('COMMENT', 'RakaPratama', {message: 'joget'})],
    [5800, makeEvent('GIFT', 'BagasSaputra', {giftId: '5655', giftName: 'Rose', count: 2, streakId: randomUUID(), final: true})],
    [7500, makeEvent('COMMENT', 'SitiAulia', {message: 'mantap'})]
  ]
  const mockScript = [
    ...(sanjungV5 ? [[100, 'member', {userId:'mj1',uniqueId:'TamuBaru'}]] : []),
    [300, 'chat', {userId: 'm1', uniqueId: 'RakaPratama', comment: 'bakso pedas'}],
    [900, 'chat', {userId: 'm2', uniqueId: 'SitiAulia', comment: 'bakso jumbo'}],
    [1600, 'chat', {userId: 'm3', uniqueId: 'DimasKurnia', comment: 'bakso'}],
    [2700, 'like', {userId: 'ml1', uniqueId: 'NabilaPutri', likeCount: 120}],
    [4000, 'like', {userId: 'ml2', uniqueId: 'FajarSidik', likeCount: 120}],
    [5100, 'like', {userId: 'ml3', uniqueId: 'CitraLestari', likeCount: 120}],
    [6200, 'like', {userId: 'ml4', uniqueId: 'BagasSaputra', likeCount: 120}],
    [7500, 'like', {userId: 'ml5', uniqueId: 'AyuNabila', likeCount: 120}],
    [9000, 'follow', {userId: 'mf1', uniqueId: 'CitraLestari'}],
    [10500, 'gift', {userId: 'mg1', uniqueId: 'BagasSaputra', giftId: 5655, giftName: 'Rose', giftType: 1, repeatCount: 2, repeatEnd: true, groupId: 'video-rose', diamondCount: 1}],
    [13000, 'chat', {userId: 'm1', uniqueId: 'RakaPratama', comment: 'joget'}],
    [15500, 'chat', {userId: 'm4', uniqueId: 'LailaPutri', comment: 'bakso jumbo'}],
    [18000, 'chat', {userId: 'm5', uniqueId: 'BimaSaputra', comment: 'bakso pedas'}],
    [21000, 'like', {userId: 'ml6', uniqueId: 'NabilaPutri', likeCount: 80}],
    [23500, 'follow', {userId: 'mf2', uniqueId: 'DewiMawar'}],
    [26500, 'gift', {userId: 'mg2', uniqueId: 'RizkyAdi', giftId: 5655, giftName: 'Rose', giftType: 1, repeatCount: 1, repeatEnd: true, groupId: 'video-rose-2', diamondCount: 1}]
  ]
  const script = mock ? mockScript : simulatorScript

  const startMs = Date.now()
  let idx = 0
  let phaseStart=startMs
  let switched=false
  while (Date.now() - startMs < durationSec * 1000) {
    if(compareV5 && !switched && Date.now()-startMs>=durationSec*500){
      await post('session/reset')
      const result=await post('live',{cooldown:0,v5Dialogue:true,joinEnabled:true})
      if(result.result!=='accepted') throw Error('V5 comparison toggle failed')
      await post('session/start')
      phase='on';switched=true;phaseStart=Date.now();idx=0
      await label('MOCK TIKFINITY · V5 ON · database dialog')
    }
    const elapsed = Date.now() - phaseStart
    while (idx < script.length && elapsed >= script[idx][0]) {
      if (mock) mock.send(script[idx][1], script[idx][2])
      else await post('simulate', {sessionId, event: script[idx][1]})
      idx++
    }
    await sleep(200)
  }
  if(compareV5){
    if(evidence.off.length || evidence.on.length===0) throw Error('Comparison evidence failed: OFF must have no V5 dialogue, ON must have database dialogue')
    writeFileSync(join(outDir,'comparison-v5.json'),JSON.stringify({synthetic:true,durationSec,...evidence},null,2))
  }

  const video = page.video()
  await context.close()
  context = undefined
  if (video) recordedPath = await video.path()

  if (!recordedPath || !existsSync(recordedPath)) {
    throw new Error('Playwright tidak menghasilkan berkas video .webm')
  }

  const latestFile = join(outDir, sanjungV5 ? 'latest-sanjung-v5.webm' : mock ? 'latest-mock-tikfinity.webm' : 'latest-eval.webm')
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
  const stampedFile = join(outDir, `${sanjungV5 ? 'sanjung-v5' : mock ? 'mock-tikfinity' : 'eval'}-${stamp}.webm`)
  if (mock) {
    const probe = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'default=noprint_wrappers=1:nokey=1', recordedPath], {encoding: 'utf8'})
    const rawDuration = Number(probe.stdout?.trim())
    if (probe.status !== 0 || !Number.isFinite(rawDuration) || rawDuration < durationSec) {
      throw new Error('ffprobe diperlukan untuk memotong rekaman Mock TikFinity tepat sesuai durasi')
    }
    const offset = Math.max(0, rawDuration - durationSec).toFixed(3)
    const trim = spawnSync('ffmpeg', [
      '-y', '-ss', offset, '-i', recordedPath, '-t', String(durationSec), '-an',
      '-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '8', '-b:v', '1800k',
      latestFile, '-loglevel', 'error'
    ], {encoding: 'utf8'})
    if (trim.status !== 0) throw new Error(`ffmpeg gagal memotong video Mock TikFinity: ${trim.stderr?.trim() || trim.error?.message || trim.status}`)
  } else {
    copyFileSync(recordedPath, latestFile)
  }
  copyFileSync(latestFile, stampedFile)

  // Pertahankan maksimal 5 arsip eval-*.webm terbaru agar disk tetap hemat
  const archives = readdirSync(outDir)
    .filter(f => /^eval-.*\.webm$/.test(f))
    .sort()
  while (archives.length > 5) {
    const old = archives.shift()
    if (old) rmSync(join(outDir, old), {force: true})
  }

  const sizeKb = Math.round(statSync(latestFile).size / 1024)
  console.log(`[record:eval] OK game=${gameId} source=${mock ? 'mock-tikfinity' : 'simulator'} duration=${durationSec}s size=${sizeKb}KB -> ${latestFile}`)
} finally {
  evidenceSocket?.close()
  await context?.close().catch(() => {})
  await browser?.close().catch(() => {})
  await server.close().catch(() => {})
  await mock?.close().catch(() => {})
  rmSync(tempVideoDir, {recursive: true, force: true})
}
