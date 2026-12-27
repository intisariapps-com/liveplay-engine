import {createCipheriv, createDecipheriv, randomBytes} from 'node:crypto'
import {existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'

export const DEFAULT_AZURE_REGION = 'southeastasia'

export const AZURE_SPEECH_REGIONS = [
  'southeastasia',
  'eastasia',
  'japaneast',
  'japanwest',
  'australiaeast',
  'eastus',
  'eastus2',
  'westus',
  'westus2',
  'westeurope',
  'northeurope',
  'koreacentral',
  'centralindia'
] as const

export type AzureEndpointMode = 'regional' | 'custom'

export type AzureSecretConfig = {
  apiKey: string
  region: string
  endpointMode: AzureEndpointMode
  customEndpoint?: string
}

export type AzurePublicStatus = {
  configured: boolean
  source: 'dashboard' | 'env' | 'none'
  maskedKey: string
  region: string
  endpointMode: AzureEndpointMode
  customEndpoint?: string
}

export type SaveAzureSecretInput = {
  apiKey?: string
  region?: string
  endpointMode?: AzureEndpointMode
  customEndpoint?: string
}

const ALLOWED_HOST_SUFFIXES = [
  '.cognitiveservices.azure.com',
  '.tts.speech.microsoft.com',
  '.api.cognitive.microsoft.com'
] as const

export function isValidAzureRegion(value: unknown): value is string {
  return typeof value === 'string' && /^[a-z0-9]{2,32}$/.test(value.trim())
}

export function isValidAzureCustomEndpoint(value: unknown): value is string {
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
  if (!host || host === 'localhost' || /^[\d.]+$/.test(host) || host.includes(':')) return false
  return ALLOWED_HOST_SUFFIXES.some(suffix => host.endsWith(suffix) && host.length > suffix.length)
}

export function maskSecretKey(key: string): string {
  const clean = key.trim()
  if (!clean) return ''
  if (clean.length < 8) return '••••'
  return `••••••${clean.slice(-4)}`
}

type EncryptedEnvelope = {
  v: 1
  iv: string
  tag: string
  data: string
}

function readOrCreateMasterKey(keyFile: string): Buffer {
  if (existsSync(keyFile)) {
    const raw = readFileSync(keyFile, 'utf8').trim()
    const buf = Buffer.from(raw, 'hex')
    if (buf.length === 32) return buf
  }
  const key = randomBytes(32)
  writeFileSync(keyFile, key.toString('hex'), {encoding: 'utf8', mode: 0o600})
  return key
}

function encryptPayload(payload: AzureSecretConfig, key: Buffer): string {
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const plaintext = Buffer.from(JSON.stringify(payload), 'utf8')
  const encrypted = Buffer.concat([cipher.update(plaintext), cipher.final()])
  const tag = cipher.getAuthTag()
  const envelope: EncryptedEnvelope = {
    v: 1,
    iv: iv.toString('base64'),
    tag: tag.toString('base64'),
    data: encrypted.toString('base64')
  }
  return JSON.stringify(envelope)
}

function decryptPayload(raw: string, key: Buffer): AzureSecretConfig | null {
  try {
    const env = JSON.parse(raw) as Partial<EncryptedEnvelope>
    if (env.v !== 1 || typeof env.iv !== 'string' || typeof env.tag !== 'string' || typeof env.data !== 'string') {
      return null
    }
    const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(env.iv, 'base64'))
    decipher.setAuthTag(Buffer.from(env.tag, 'base64'))
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(env.data, 'base64')),
      decipher.final()
    ]).toString('utf8')
    const parsed = JSON.parse(decrypted) as Partial<AzureSecretConfig>
    if (typeof parsed.apiKey !== 'string' || !parsed.apiKey.trim()) return null
    const region = isValidAzureRegion(parsed.region) ? parsed.region.trim() : DEFAULT_AZURE_REGION
    const endpointMode: AzureEndpointMode = parsed.endpointMode === 'custom' ? 'custom' : 'regional'
    const customEndpoint = endpointMode === 'custom' && isValidAzureCustomEndpoint(parsed.customEndpoint)
      ? parsed.customEndpoint.trim().replace(/\/+$/, '')
      : undefined
    return {
      apiKey: parsed.apiKey.trim(),
      region,
      endpointMode: customEndpoint ? 'custom' : 'regional',
      ...(customEndpoint ? {customEndpoint} : {})
    }
  } catch {
    return null
  }
}

export type AzureSecretStore = {
  load(): AzureSecretConfig | null
  save(input: SaveAzureSecretInput): AzurePublicStatus
  clear(): void
  publicStatus(): AzurePublicStatus
}

export function createAzureSecretStore(
  baseDir: string,
  env: Record<string, string | undefined> = process.env
): AzureSecretStore {
  const encFile = join(baseDir, 'settings.secrets.enc')
  const keyFile = join(baseDir, 'settings.secrets.key')

  function readDashboardSecret(): AzureSecretConfig | null {
    if (!existsSync(encFile) || !existsSync(keyFile)) return null
    try {
      const key = Buffer.from(readFileSync(keyFile, 'utf8').trim(), 'hex')
      if (key.length !== 32) return null
      return decryptPayload(readFileSync(encFile, 'utf8'), key)
    } catch {
      return null
    }
  }

  function readEnvSecret(): AzureSecretConfig | null {
    const apiKey = env.AZURE_SPEECH_KEY?.trim()
    if (!apiKey) return null
    const rawRegion = env.AZURE_SPEECH_REGION?.trim().toLowerCase()
    const region = isValidAzureRegion(rawRegion) ? rawRegion : DEFAULT_AZURE_REGION
    const rawEndpoint = env.AZURE_SPEECH_ENDPOINT?.trim()
    const customEndpoint = rawEndpoint && isValidAzureCustomEndpoint(rawEndpoint)
      ? rawEndpoint.replace(/\/+$/, '')
      : undefined
    return {
      apiKey,
      region,
      endpointMode: customEndpoint ? 'custom' : 'regional',
      ...(customEndpoint ? {customEndpoint} : {})
    }
  }

  function load(): AzureSecretConfig | null {
    return readDashboardSecret() ?? readEnvSecret()
  }

  function publicStatus(): AzurePublicStatus {
    const fromDashboard = readDashboardSecret()
    if (fromDashboard) {
      return {
        configured: true,
        source: 'dashboard',
        maskedKey: maskSecretKey(fromDashboard.apiKey),
        region: fromDashboard.region,
        endpointMode: fromDashboard.endpointMode,
        ...(fromDashboard.customEndpoint ? {customEndpoint: fromDashboard.customEndpoint} : {})
      }
    }
    const fromEnv = readEnvSecret()
    if (fromEnv) {
      return {
        configured: true,
        source: 'env',
        maskedKey: maskSecretKey(fromEnv.apiKey),
        region: fromEnv.region,
        endpointMode: fromEnv.endpointMode,
        ...(fromEnv.customEndpoint ? {customEndpoint: fromEnv.customEndpoint} : {})
      }
    }
    return {
      configured: false,
      source: 'none',
      maskedKey: '',
      region: DEFAULT_AZURE_REGION,
      endpointMode: 'regional'
    }
  }

  function save(input: SaveAzureSecretInput): AzurePublicStatus {
    const existing = readDashboardSecret() ?? readEnvSecret()
    const nextKey = typeof input.apiKey === 'string' && input.apiKey.trim()
      ? input.apiKey.trim()
      : existing?.apiKey ?? ''
    if (!nextKey || nextKey.length > 256) {
      throw new Error('API Key Azure wajib diisi (1–256 karakter)')
    }
    const rawRegion = typeof input.region === 'string' ? input.region.trim().toLowerCase() : existing?.region ?? DEFAULT_AZURE_REGION
    if (!isValidAzureRegion(rawRegion)) {
      throw new Error('Region Azure tidak valid (contoh: southeastasia)')
    }
    const endpointMode: AzureEndpointMode = input.endpointMode === 'custom'
      ? 'custom'
      : input.endpointMode === 'regional'
        ? 'regional'
        : existing?.endpointMode ?? 'regional'
    let customEndpoint: string | undefined
    if (endpointMode === 'custom') {
      const candidate = typeof input.customEndpoint === 'string' ? input.customEndpoint.trim() : existing?.customEndpoint ?? ''
      if (!isValidAzureCustomEndpoint(candidate)) {
        throw new Error('Custom Endpoint harus HTTPS domain resmi Azure (*.cognitiveservices.azure.com)')
      }
      customEndpoint = candidate.replace(/\/+$/, '')
    }
    mkdirSync(baseDir, {recursive: true})
    const key = readOrCreateMasterKey(keyFile)
    const nextConfig: AzureSecretConfig = {
      apiKey: nextKey,
      region: rawRegion,
      endpointMode,
      ...(customEndpoint ? {customEndpoint} : {})
    }
    writeFileSync(encFile, encryptPayload(nextConfig, key), {encoding: 'utf8', mode: 0o600})
    return publicStatus()
  }

  function clear(): void {
    try {
      rmSync(encFile, {force: true})
    } catch {
      // Abaikan jika file sudah tidak ada
    }
  }

  return {load, save, clear, publicStatus}
}
