import {spawn} from 'node:child_process'
import {existsSync, mkdirSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DEFAULT_GAME_ID} from '../../games/registry.ts'

export const DEFAULT_TIKFINITY_PORT = 21213

export type CliOptions = {
  gameId: string
  tunnel: boolean
  autoStart: boolean
  openDashboard: boolean
  copyTunnel: boolean
  evalChat: boolean
  strictToken: boolean
  rotateToken: boolean
  mode: 'simulator' | 'tikfinity'
  tikPort?: number
  errors: string[]
}

/** Validasi ketat port WebSocket TikFinity lokal (integer 1024-65535; host dikunci 127.0.0.1). */
export function isValidTikFinityPort(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1024 && value <= 65535
}

/** Memilih port TikFinity eksplisit (CLI --tik-port > env TIKFINITY_PORT); mengembalikan undefined bila memakai SQLite/default. */
export function resolveTikFinityPort(cliPort?: number, envRaw = process.env.TIKFINITY_PORT): number | undefined {
  if (isValidTikFinityPort(cliPort)) return cliPort
  if (envRaw !== undefined && envRaw.trim() !== '') {
    const parsed = Number(envRaw.trim())
    if (isValidTikFinityPort(parsed)) return parsed
  }
  return undefined
}

/** Membaca port server dari variabel lingkungan PORT (bawaan 3210; mendukung 0 untuk port acak OS). */
export function resolveServerPort(raw = process.env.PORT, fallback = 3210): number {
  if (raw === undefined || raw.trim() === '') return fallback
  const parsed = Number(raw.trim())
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 65535) return fallback
  return parsed
}

/**
 * Mencoba menyalakan server pada port bawaan; jika port terpakai (EADDRINUSE) dan PORT tidak
 * dipaksa eksplisit lewat env, otomatis mencari port kosong berikutnya (mis. 3210 -> 3211..3220).
 */
export async function listenWithFallback(
  listen: (port: number) => Promise<string>,
  preferredPort: number,
  options: {explicitPort?: boolean; maxAttempts?: number} = {}
): Promise<{origin: string; port: number; fallbackFrom?: number}> {
  const attempts = options.explicitPort || preferredPort === 0 ? 1 : Math.max(1, options.maxAttempts ?? 11)
  let lastError: unknown
  for (let offset = 0; offset < attempts; offset++) {
    const candidate = preferredPort + offset
    if (candidate > 65535) break
    try {
      const origin = await listen(candidate)
      const actualPort = Number(new URL(origin).port) || candidate
      return offset > 0
        ? {origin, port: actualPort, fallbackFrom: preferredPort}
        : {origin, port: actualPort}
    } catch (err) {
      lastError = err
      const code = (err as NodeJS.ErrnoException | undefined)?.code
      if (code !== 'EADDRINUSE' || offset + 1 >= attempts) throw err
    }
  }
  throw lastError
}

export function parseCliArgs(
  argv: readonly string[],
  knownGames: readonly string[],
  defaultGameId = DEFAULT_GAME_ID
): CliOptions {
  const opts: CliOptions = {
    gameId: defaultGameId,
    tunnel: false,
    autoStart: false,
    openDashboard: false,
    copyTunnel: false,
    evalChat: true,
    strictToken: false,
    rotateToken: false,
    mode: 'simulator',
    errors: []
  }

  for (const raw of argv) {
    const arg = raw.trim()
    if (!arg) continue
    const lower = arg.toLowerCase()

    if (lower === '--tunnel' || lower === 'tunnel') {
      opts.tunnel = true
      continue
    }
    if (lower === '--autostart' || lower === '--start' || lower === 'autostart' || lower === 'startgame') {
      opts.autoStart = true
      continue
    }
    if (lower === '--open' || lower === 'open') {
      opts.openDashboard = true
      continue
    }
    if (lower === '--no-open' || lower === 'no-open') {
      opts.openDashboard = false
      continue
    }
    if (lower === '--copy' || lower === 'copy') {
      opts.copyTunnel = true
      continue
    }
    if (lower === '--eval-chat' || lower === 'evalchat') {
      opts.evalChat = true
      continue
    }
    if (lower === '--no-eval-chat' || lower === 'no-eval-chat') {
      opts.evalChat = false
      continue
    }
    if (lower === '--strict-token' || lower === 'strict-token') {
      opts.strictToken = true
      continue
    }
    if (lower === '--rotate-token' || lower === 'rotate-token') {
      opts.rotateToken = true
      continue
    }
    if (lower === 'tikfinity' || lower === '--tikfinity' || lower === '--mode=tikfinity') {
      opts.mode = 'tikfinity'
      continue
    }
    if (lower === 'simulator' || lower === '--simulator' || lower === '--mode=simulator') {
      opts.mode = 'simulator'
      continue
    }
    if (lower.startsWith('--tik-port=') || lower.startsWith('--tikfinity-port=')) {
      const rawPort = arg.slice(arg.indexOf('=') + 1).trim()
      const parsed = Number(rawPort)
      if (rawPort !== '' && isValidTikFinityPort(parsed)) {
        opts.tikPort = parsed
      } else {
        opts.errors.push(`Port TikFinity tidak valid: "${rawPort}". Gunakan angka 1024-65535.`)
      }
      continue
    }
    if (lower.startsWith('--game=')) {
      const candidate = arg.slice('--game='.length).trim()
      if (knownGames.includes(candidate)) {
        opts.gameId = candidate
      } else {
        opts.errors.push(`Game "${candidate}" tidak terdaftar. Pilihan gameId: ${knownGames.join(', ')}`)
      }
      continue
    }
    if (!arg.startsWith('-') && knownGames.includes(arg)) {
      opts.gameId = arg
      continue
    }
    opts.errors.push(`Argumen CLI tidak dikenal: "${arg}"`)
  }

  return opts
}

function findAppBrowserExecutable(): string | undefined {
  if (process.platform !== 'win32') return undefined
  const roots = [process.env.LOCALAPPDATA, process.env['ProgramFiles(x86)'], process.env.ProgramFiles].filter(
    (v): v is string => Boolean(v)
  )
  const candidates = [
    ['Microsoft', 'Edge', 'Application', 'msedge.exe'],
    ['Google', 'Chrome', 'Application', 'chrome.exe']
  ]
  for (const parts of candidates) {
    for (const root of roots) {
      const full = join(root, ...parts)
      if (existsSync(full)) return full
    }
  }
  return undefined
}

function isSafeLoopbackUrl(url: string): boolean {
  return /^http:\/\/(?:127\.0\.0\.1|localhost):\d+\//.test(url)
}

/** Membuka Dashboard sebagai jendela aplikasi (--app) agar token tidak tampil di address bar, dengan fallback ke browser default. */
/** Membuka dashboard dalam mode --app dan mengembalikan handle proses agar dapat ditutup saat terminal berhenti. */
export function openDashboardAppHandle(url: string): ReturnType<typeof spawn> | null {
  if (!isSafeLoopbackUrl(url)) return null
  const browser = findAppBrowserExecutable()
  if (!browser) {
    openInBrowser(url)
    return null
  }
  try {
    const profileDir = join(tmpdir(), 'liveplay-dashboard-app')
    mkdirSync(profileDir, {recursive: true})
    const child = spawn(browser, [`--user-data-dir=${profileDir}`, '--no-first-run', '--no-default-browser-check', `--app=${url}`], {detached: true, stdio: 'ignore'})
    child.on('error', () => {})
    child.unref()
    return child
  } catch {
    openInBrowser(url)
    return null
  }
}

export function openDashboardApp(url: string): boolean {
  return Boolean(openDashboardAppHandle(url))
}

/** Membuka URL loopback lokal di browser default OS tanpa parsing shell berbahaya. */
export function openInBrowser(url: string): boolean {
  if (!isSafeLoopbackUrl(url)) return false
  try {
    const [cmd, args] =
      process.platform === 'win32'
        ? ['rundll32.exe', ['url.dll,FileProtocolHandler', url]]
        : process.platform === 'darwin'
          ? ['open', [url]]
          : ['xdg-open', [url]]
    const child = spawn(cmd, args, {detached: true, stdio: 'ignore'})
    child.on('error', () => {})
    child.unref()
    return true
  } catch {
    return false
  }
}

/** Menyalin teks ke clipboard Windows (clip.exe) bila tersedia. */
export function copyToClipboard(text: string): Promise<boolean> {
  if (!text || process.platform !== 'win32') return Promise.resolve(false)
  return new Promise(resolve => {
    try {
      const child = spawn('clip', [], {stdio: ['pipe', 'ignore', 'ignore']})
      let settled = false
      const done = (ok: boolean) => {
        if (settled) return
        settled = true
        resolve(ok)
      }
      child.on('error', () => done(false))
      child.on('close', code => done(code === 0))
      child.stdin?.end(text)
    } catch {
      resolve(false)
    }
  })
}
