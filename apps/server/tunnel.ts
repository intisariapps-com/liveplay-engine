import {spawn, type ChildProcess} from 'node:child_process'
import {existsSync} from 'node:fs'
import {join} from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'

export function extractTunnelUrl(line: string): string | null {
  const match = line.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i)
  return match ? match[0] : null
}

/** A printed quick-tunnel hostname is not proof that Cloudflare serves the overlay. */
export async function waitForPublicGame(gameUrl: string, opts: {
  attempts?: number
  intervalMs?: number
  deadlineMs?: number
  fetcher?: typeof fetch
  signal?: AbortSignal
} = {}): Promise<boolean> {
  const attempts = opts.attempts ?? 260
  const intervalMs = opts.intervalMs ?? 3000
  const deadline = Date.now() + (opts.deadlineMs ?? 12 * 60_000)
  const fetcher = opts.fetcher ?? fetch
  for (let i = 0; i < attempts; i++) {
    if (opts.signal?.aborted || Date.now() >= deadline) return false
    try {
      const signal = opts.signal
        ? AbortSignal.any([opts.signal, AbortSignal.timeout(Math.min(3500, deadline - Date.now()))])
        : AbortSignal.timeout(Math.min(3500, deadline - Date.now()))
      const res = await fetcher(gameUrl, {signal, cache: 'no-store'})
      if (res.status === 200 && (await res.text()).includes('<div id="root"></div>')) return true
    } catch { /* DNS or edge may still be propagating. */ }
    if (i + 1 < attempts) {
      try { await delay(intervalMs, undefined, {signal: opts.signal}) } catch { return false }
    }
  }
  return false
}

function findBinary(): string {
  const custom = process.env.CLOUDFLARED_PATH
  if (custom && existsSync(custom)) return custom
  if (process.env.LOCALAPPDATA) {
    const local = join(process.env.LOCALAPPDATA, 'cloudflared', 'cloudflared.exe')
    if (existsSync(local)) return local
  }
  return 'cloudflared'
}

export type TunnelHandle = {
  url: () => string | undefined
  stop: () => void
}

/** Starts a local Cloudflare tunnel targeting 127.0.0.1:<port> for /game overlay access. */
export function startTunnel(
  port: number,
  handlers: {
    onUrl: (gameUrl: string) => void
    onError: (message: string) => void
    onStatus?: (message: string, candidateUrl?: string) => void
  },
  opts: {startupTimeoutMs?: number; namedConfig?: {token?: string; url?: string} | null} = {}
): TunnelHandle {
  const bin = findBinary()
  const forceQuick = opts.namedConfig === null
  const useNamed = Boolean(opts.namedConfig?.token?.trim() && opts.namedConfig?.url?.trim())
  const token = forceQuick ? undefined : (useNamed ? opts.namedConfig?.token : process.env.CLOUDFLARED_TOKEN)?.trim()
  const fixedUrl = forceQuick ? undefined : (useNamed ? opts.namedConfig?.url : process.env.LIVEPLAY_TUNNEL_URL)?.trim().replace(/\/+$/, '')
  const args = token ? ['tunnel', 'run', '--token', token] : ['tunnel', '--url', `http://127.0.0.1:${port}`]
  const startupTimeoutMs = opts.startupTimeoutMs ?? 30_000

  let child: ChildProcess | undefined
  let currentUrl: string | undefined
  let stopped = false
  let verifying = false
  let urlSeen = false
  const abort = new AbortController()
  let startupTimer: ReturnType<typeof setTimeout> | undefined

  function clearStartupTimer() {
    if (startupTimer) {
      clearTimeout(startupTimer)
      startupTimer = undefined
    }
  }

  function verify(gameUrl: string) {
    if (stopped || verifying) return
    urlSeen = true
    verifying = true
    clearStartupTimer()
    handlers.onStatus?.(`URL diperoleh (${gameUrl}) — memverifikasi DNS/HTTP publik...`, gameUrl)
    void waitForPublicGame(gameUrl, {signal: abort.signal}).then(ready => {
      if (stopped) return
      if (ready) {
        currentUrl = gameUrl
        handlers.onUrl(gameUrl)
      } else {
        stopped = true
        abort.abort()
        child?.kill()
        handlers.onError(`URL tunnel belum dapat memuat /game setelah verifikasi DNS/HTTP: ${gameUrl}`)
      }
    })
  }

  try {
    child = spawn(bin, args, {stdio: ['ignore', 'pipe', 'pipe']})
  } catch (err) {
    handlers.onError(`cloudflared gagal dijalankan (${String(err)})`)
    return {url: () => undefined, stop() {}}
  }

  if (token && fixedUrl) {
    verify(fixedUrl.endsWith('/game') ? fixedUrl : `${fixedUrl}/game`)
  } else {
    startupTimer = setTimeout(() => {
      if (stopped || urlSeen) return
      stopped = true
      abort.abort()
      if (child && !child.killed) child.kill()
      handlers.onError(`cloudflared tidak menghasilkan URL dalam ${Math.round(startupTimeoutMs / 1000)} detik. Periksa koneksi internet/firewall.`)
    }, startupTimeoutMs)
    startupTimer.unref?.()
  }

  const onChunk = (buf: Buffer) => {
    if (stopped || verifying || currentUrl) return
    for (const line of buf.toString('utf8').split(/\r?\n/)) {
      const found = extractTunnelUrl(line)
      if (found) {
        verify(`${found}/game`)
        break
      }
    }
  }

  child.stdout?.on('data', onChunk)
  child.stderr?.on('data', onChunk)
  child.on('error', err => {
    clearStartupTimer()
    if (!stopped) {
      stopped = true
      abort.abort()
      handlers.onError(`cloudflared tidak ditemukan atau gagal (${err.message})`)
    }
  })
  child.on('exit', code => {
    clearStartupTimer()
    if (!stopped) {
      stopped = true
      abort.abort()
      handlers.onError(`Tunnel berhenti (kode ${code ?? 'unknown'})`)
    }
  })

  return {
    url: () => currentUrl,
    stop() {
      stopped = true
      clearStartupTimer()
      abort.abort()
      if (child && !child.killed) child.kill()
    }
  }
}
