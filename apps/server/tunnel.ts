import {spawn, type ChildProcess} from 'node:child_process'
import {existsSync} from 'node:fs'
import {join} from 'node:path'

export function extractTunnelUrl(line: string): string | null {
  const match = line.match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i)
  return match ? match[0] : null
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
  handlers: {onUrl: (gameUrl: string) => void; onError: (message: string) => void}
): TunnelHandle {
  const bin = findBinary()
  const token = process.env.CLOUDFLARED_TOKEN?.trim()
  const fixedUrl = process.env.LIVEPLAY_TUNNEL_URL?.trim().replace(/\/+$/, '')
  const args = token ? ['tunnel', 'run', '--token', token] : ['tunnel', '--url', `http://127.0.0.1:${port}`]

  let child: ChildProcess | undefined
  let currentUrl: string | undefined
  let stopped = false

  try {
    child = spawn(bin, args, {stdio: ['ignore', 'pipe', 'pipe']})
  } catch (err) {
    handlers.onError(`cloudflared gagal dijalankan (${String(err)})`)
    return {url: () => undefined, stop() {}}
  }

  if (token && fixedUrl) {
    currentUrl = fixedUrl.endsWith('/game') ? fixedUrl : `${fixedUrl}/game`
    handlers.onUrl(currentUrl)
  }

  const onChunk = (buf: Buffer) => {
    if (stopped || currentUrl) return
    for (const line of buf.toString('utf8').split(/\r?\n/)) {
      const found = extractTunnelUrl(line)
      if (found) {
        currentUrl = `${found}/game`
        handlers.onUrl(currentUrl)
        break
      }
    }
  }

  child.stdout?.on('data', onChunk)
  child.stderr?.on('data', onChunk)
  child.on('error', err => {
    if (!stopped) handlers.onError(`cloudflared tidak ditemukan atau gagal (${err.message})`)
  })
  child.on('exit', code => {
    if (!stopped && code) handlers.onError(`Tunnel berhenti (kode ${code})`)
  })

  return {
    url: () => currentUrl,
    stop() {
      stopped = true
      if (child && !child.killed) child.kill()
    }
  }
}
