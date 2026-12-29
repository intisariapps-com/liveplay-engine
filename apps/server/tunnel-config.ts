import {createCipheriv, createDecipheriv, randomBytes} from 'node:crypto'
import {existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'

export type TunnelMode = 'local-https' | 'quick' | 'named'

export type TunnelConfig = {
  mode: TunnelMode
  url?: string
  token?: string
}

export type TunnelPublicConfig = {
  mode: TunnelMode
  url: string
  hasToken: boolean
  maskedToken: string
  source: 'dashboard' | 'env' | 'none'
}

export type SaveTunnelConfigInput = {
  mode?: TunnelMode
  url?: string
  token?: string
}

type EncryptedEnvelope = {v: 1; iv: string; tag: string; data: string}

export function isValidNamedTunnelUrl(value: unknown): value is string {
  if (typeof value !== 'string') return false
  const raw = value.trim()
  if (!raw || raw.length > 256) return false
  let parsed: URL
  try {
    parsed = new URL(raw)
  } catch {
    return false
  }
  if (parsed.protocol !== 'https:') return false
  if (parsed.username || parsed.password || parsed.search || parsed.hash) return false
  const host = parsed.hostname.toLowerCase()
  if (!host || host === 'localhost' || /^[\d.]+$/.test(host) || host.includes(':') || !host.includes('.')) return false
  return true
}

function normalizeTunnelUrl(url: string): string {
  return url.trim().replace(/\/+$/, '').replace(/\/game$/i, '')
}

export function coerceNamedTunnelUrl(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined
  const raw = value.trim()
  if (!raw) return undefined
  const withScheme = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(raw) ? raw : `https://${raw}`
  return isValidNamedTunnelUrl(withScheme) ? normalizeTunnelUrl(withScheme) : undefined
}

export function extractTunnelToken(value: unknown): string {
  if (typeof value !== 'string') return ''
  const raw = value.trim()
  if (!raw) return ''
  const flagMatch = raw.match(/(?:--token|-t)\s+['"]?([^\s'"]+)['"]?/i)
  if (flagMatch?.[1]) return flagMatch[1].trim()
  const svcMatch = raw.match(/\bservice\s+install\s+['"]?([^\s'"]+)['"]?/i)
  if (svcMatch?.[1]) return svcMatch[1].trim()
  return raw.replace(/^['"]|['"]$/g, '').trim()
}

function maskToken(token?: string): string {
  const clean = (token ?? '').trim()
  if (!clean) return ''
  return clean.length < 10 ? '••••' : `••••••${clean.slice(-4)}`
}

function readOrCreateMasterKey(keyFile: string): Buffer {
  if (existsSync(keyFile)) {
    const buf = Buffer.from(readFileSync(keyFile, 'utf8').trim(), 'hex')
    if (buf.length === 32) return buf
  }
  const key = randomBytes(32)
  writeFileSync(keyFile, key.toString('hex'), {encoding: 'utf8', mode: 0o600})
  return key
}

function encrypt(payload: TunnelConfig, key: Buffer): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const data = Buffer.concat([cipher.update(Buffer.from(JSON.stringify(payload), 'utf8')), cipher.final()])
  const env: EncryptedEnvelope = {v: 1, iv: iv.toString('base64'), tag: cipher.getAuthTag().toString('base64'), data: data.toString('base64')}
  return JSON.stringify(env)
}

function decrypt(raw: string, key: Buffer): TunnelConfig | null {
  try {
    const env = JSON.parse(raw) as Partial<EncryptedEnvelope>
    if (env.v !== 1 || typeof env.iv !== 'string' || typeof env.tag !== 'string' || typeof env.data !== 'string') return null
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(env.iv, 'base64'))
    decipher.setAuthTag(Buffer.from(env.tag, 'base64'))
    const text = Buffer.concat([decipher.update(Buffer.from(env.data, 'base64')), decipher.final()]).toString('utf8')
    const parsed = JSON.parse(text) as Partial<TunnelConfig>
    const mode: TunnelMode = parsed.mode === 'named' ? 'named' : parsed.mode === 'local-https' ? 'local-https' : 'quick'
    const url = typeof parsed.url === 'string' && isValidNamedTunnelUrl(parsed.url) ? normalizeTunnelUrl(parsed.url) : undefined
    const token = typeof parsed.token === 'string' && parsed.token.trim() ? parsed.token.trim() : undefined
    return {mode, ...(url ? {url} : {}), ...(token ? {token} : {})}
  } catch {
    return null
  }
}

export type TunnelConfigStore = ReturnType<typeof createTunnelConfigStore>

export function createTunnelConfigStore(baseDir: string, env: Record<string, string | undefined> = process.env) {
  const encFile = join(baseDir, 'tunnel.secrets.enc')
  const keyFile = join(baseDir, 'settings.secrets.key')

  function readDashboard(): TunnelConfig | null {
    if (!existsSync(encFile) || !existsSync(keyFile)) return null
    try {
      const key = Buffer.from(readFileSync(keyFile, 'utf8').trim(), 'hex')
      if (key.length !== 32) return null
      return decrypt(readFileSync(encFile, 'utf8'), key)
    } catch {
      return null
    }
  }

  function readEnv(): TunnelConfig | null {
    const token = extractTunnelToken(env.CLOUDFLARED_TOKEN)
    const rawUrl = env.LIVEPLAY_TUNNEL_URL?.trim()
    if (!token && !rawUrl) return null
    const url = coerceNamedTunnelUrl(rawUrl)
    return {mode: token && url ? 'named' : 'quick', ...(url ? {url} : {}), ...(token ? {token} : {})}
  }

  function load(): TunnelConfig {
    return readDashboard() ?? readEnv() ?? {mode: 'quick'}
  }

  function publicStatus(): TunnelPublicConfig {
    const dash = readDashboard()
    if (dash) {
      return {mode: dash.mode, url: dash.url ?? '', hasToken: Boolean(dash.token), maskedToken: maskToken(dash.token), source: 'dashboard'}
    }
    const fromEnv = readEnv()
    if (fromEnv) {
      return {mode: fromEnv.mode, url: fromEnv.url ?? '', hasToken: Boolean(fromEnv.token), maskedToken: maskToken(fromEnv.token), source: 'env'}
    }
    return {mode: 'quick', url: '', hasToken: false, maskedToken: '', source: 'none'}
  }

  function save(input: SaveTunnelConfigInput): TunnelPublicConfig {
    const existing = load()
    const mode: TunnelMode = input.mode === 'named' ? 'named' : input.mode === 'local-https' ? 'local-https' : input.mode === 'quick' ? 'quick' : existing.mode
    const rawUrl = typeof input.url === 'string' ? input.url.trim() : existing.url ?? ''
    const coercedUrl = coerceNamedTunnelUrl(rawUrl)
    let url: string | undefined
    if (mode === 'named') {
      if (!coercedUrl) {
        throw new Error('URL subdomain wajib HTTPS valid (contoh: https://bakso.domainkamu.com)')
      }
      url = coercedUrl
    } else if (coercedUrl) {
      url = coercedUrl
    }
    const extractedToken = extractTunnelToken(input.token)
    const token = extractedToken || existing.token
    if (mode === 'named' && (!token || token.length > 2048)) {
      throw new Error('Token Cloudflare Tunnel wajib diisi untuk mode Subdomain Tetap')
    }
    mkdirSync(baseDir, {recursive: true})
    const key = readOrCreateMasterKey(keyFile)
    const next: TunnelConfig = {mode, ...(url ? {url} : {}), ...(token ? {token} : {})}
    writeFileSync(encFile, encrypt(next, key), {encoding: 'utf8', mode: 0o600})
    return publicStatus()
  }

  function clear(): TunnelPublicConfig {
    try { rmSync(encFile, {force: true}) } catch { /* ignore */ }
    return publicStatus()
  }

  return {load, save, clear, publicStatus}
}
