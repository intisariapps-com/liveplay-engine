import {spawn} from 'node:child_process'
import {DEFAULT_GAME_ID} from '../../games/registry.ts'

export type CliOptions = {
  gameId: string
  tunnel: boolean
  autoStart: boolean
  openDashboard: boolean
  copyTunnel: boolean
  mode: 'simulator' | 'tikfinity'
  errors: string[]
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
    if (lower === '--copy' || lower === 'copy') {
      opts.copyTunnel = true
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

/** Membuka URL loopback lokal di browser default OS tanpa parsing shell berbahaya. */
export function openInBrowser(url: string): boolean {
  if (!/^http:\/\/(?:127\.0\.0\.1|localhost):\d+\//.test(url)) return false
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
