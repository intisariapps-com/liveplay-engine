import {chromium} from 'playwright'
import {copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, rmSync, statSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {buildServer} from '../apps/server/index.ts'
import {DEFAULT_GAME_ID, getGame, listGames} from '../games/registry.ts'

function parseEvalArgs(argv) {
  let gameId = DEFAULT_GAME_ID
  let durationSec = 12
  for (const raw of argv) {
    const arg = raw.trim()
    if (!arg) continue
    if (arg.startsWith('--game=')) {
      gameId = arg.slice('--game='.length).trim()
    } else if (arg.startsWith('--duration=')) {
      const n = Number(arg.slice('--duration='.length))
      if (Number.isFinite(n)) durationSec = Math.min(45, Math.max(5, Math.round(n)))
    } else if (!arg.startsWith('-')) {
      gameId = arg
    }
  }
  return {gameId, durationSec}
}

const {gameId, durationSec} = parseEvalArgs(process.argv.slice(2))
if (!getGame(gameId)) {
  const valid = listGames().map(g => g.gameId).join(', ')
  console.error(`[record:eval] Game "${gameId}" tidak terdaftar. Pilihan: ${valid}`)
  process.exit(1)
}

const token = randomUUID()
const server = buildServer({token, gameId, autoStart: true})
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
try {
  const op = await post('operator')
  const sessionId = op.sessionId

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

  const script = [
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

  const startMs = Date.now()
  let idx = 0
  while (Date.now() - startMs < durationSec * 1000) {
    const elapsed = Date.now() - startMs
    while (idx < script.length && elapsed >= script[idx][0]) {
      await post('simulate', {sessionId, event: script[idx][1]})
      idx++
    }
    await sleep(200)
  }

  const video = page.video()
  await context.close()
  context = undefined
  if (video) recordedPath = await video.path()

  if (!recordedPath || !existsSync(recordedPath)) {
    throw new Error('Playwright tidak menghasilkan berkas video .webm')
  }

  const latestFile = join(outDir, 'latest-eval.webm')
  const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19)
  const stampedFile = join(outDir, `eval-${stamp}.webm`)
  copyFileSync(recordedPath, latestFile)
  copyFileSync(recordedPath, stampedFile)

  // Pertahankan maksimal 5 arsip eval-*.webm terbaru agar disk tetap hemat
  const archives = readdirSync(outDir)
    .filter(f => /^eval-.*\.webm$/.test(f))
    .sort()
  while (archives.length > 5) {
    const old = archives.shift()
    if (old) rmSync(join(outDir, old), {force: true})
  }

  const sizeKb = Math.round(statSync(latestFile).size / 1024)
  console.log(`[record:eval] OK game=${gameId} duration=${durationSec}s size=${sizeKb}KB -> ${latestFile}`)
} finally {
  await context?.close().catch(() => {})
  await browser?.close().catch(() => {})
  await server.close().catch(() => {})
  rmSync(tempVideoDir, {recursive: true, force: true})
}
