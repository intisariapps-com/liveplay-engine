import {transcodeToBroadcastMp3} from './tts-edge.ts'
import {
  isValidAzureCustomEndpoint,
  isValidAzureRegion,
  type AzureSecretConfig
} from './tts-secrets.ts'

export type AzureTtsErrorCode =
  | 'not_configured'
  | 'auth_error'
  | 'quota_exceeded'
  | 'network_error'
  | 'bad_response'

export class AzureTtsError extends Error {
  readonly code: AzureTtsErrorCode
  readonly status?: number
  constructor(code: AzureTtsErrorCode, message: string, status?: number) {
    super(message)
    this.name = 'AzureTtsError'
    this.code = code
    this.status = status
  }
}

export type AzureVoiceInfo = {
  shortName: string
  displayName: string
  localName: string
  gender: 'Male' | 'Female' | 'Neutral'
  locale: string
  group: 'native-id' | 'multilingual-id'
  styles: string[]
}

export type AzureSynthesizeParams = {
  text: string
  voice: string
  ratePct?: number
  pitchPct?: number
  style?: string
}

export const DEFAULT_AZURE_VOICES_FALLBACK: readonly AzureVoiceInfo[] = [
  {
    shortName: 'id-ID-ArdiNeural',
    displayName: 'Ardi (Indonesia)',
    localName: 'Ardi',
    gender: 'Male',
    locale: 'id-ID',
    group: 'native-id',
    styles: []
  },
  {
    shortName: 'id-ID-GadisNeural',
    displayName: 'Gadis (Indonesia)',
    localName: 'Gadis',
    gender: 'Female',
    locale: 'id-ID',
    group: 'native-id',
    styles: []
  }
]

const AZURE_OUTPUT_FORMAT = 'audio-48khz-192kbitrate-mono-mp3'

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

export function clampPct(value: number | undefined, min = -25, max = 25): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 0
  return Math.max(min, Math.min(max, Math.round(value)))
}

export function formatSignedPct(pct: number, min = -25, max = 45): string {
  const safe = clampPct(pct, min, max)
  return `${safe >= 0 ? '+' : ''}${safe}%`
}

export function isValidVoiceName(voice: string): boolean {
  return /^[a-z]{2,3}-[A-Z]{2}-[A-Za-z0-9:._-]{2,64}$/.test(voice.trim())
}

export function buildAzureSsml(params: AzureSynthesizeParams): string {
  const voice = isValidVoiceName(params.voice) ? params.voice.trim() : 'id-ID-ArdiNeural'
  const rate = formatSignedPct(params.ratePct ?? 0, -25, 45)
  const pitch = formatSignedPct(params.pitchPct ?? 0, -20, 20)
  const safeText = escapeXml(params.text.trim())
  const isNativeId = voice.toLowerCase().startsWith('id-id-')
  let inner = `<prosody rate="${rate}" pitch="${pitch}">${safeText}</prosody>`
  if (!isNativeId) {
    inner = `<lang xml:lang="id-ID">${inner}</lang>`
  }
  const style = typeof params.style === 'string' && /^[a-z-]{2,32}$/.test(params.style.trim())
    ? params.style.trim()
    : ''
  if (style) {
    inner = `<mstts:express-as style="${style}">${inner}</mstts:express-as>`
  }
  const voiceLocale = voice.slice(0, 5)
  return (
    `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" ` +
    `xmlns:mstts="https://www.w3.org/2001/mstts" xml:lang="${voiceLocale}">` +
    `<voice name="${voice}">${inner}</voice>` +
    `</speak>`
  )
}

export function resolveAzureEndpoints(config: AzureSecretConfig): {ttsUrl: string; voicesUrl: string} {
  if (config.endpointMode === 'custom') {
    const custom = config.customEndpoint?.trim().replace(/\/+$/, '') ?? ''
    if (!isValidAzureCustomEndpoint(custom)) {
      throw new AzureTtsError('bad_response', 'Custom Endpoint Azure tidak valid')
    }
    const host = new URL(custom).hostname.toLowerCase()
    if (host.endsWith('.tts.speech.microsoft.com')) {
      return {
        ttsUrl: `${custom}/cognitiveservices/v1`,
        voicesUrl: `${custom}/cognitiveservices/voices/list`
      }
    }
    return {
      ttsUrl: `${custom}/tts/cognitiveservices/v1`,
      voicesUrl: `${custom}/tts/cognitiveservices/voices/list`
    }
  }
  const region = config.region.trim().toLowerCase()
  if (!isValidAzureRegion(region)) {
    throw new AzureTtsError('bad_response', 'Region Azure tidak valid')
  }
  return {
    ttsUrl: `https://${region}.tts.speech.microsoft.com/cognitiveservices/v1`,
    voicesUrl: `https://${region}.tts.speech.microsoft.com/cognitiveservices/voices/list`
  }
}

export function filterIndonesianVoices(raw: unknown): AzureVoiceInfo[] {
  if (!Array.isArray(raw)) return []
  const result: AzureVoiceInfo[] = []
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue
    const rec = item as Record<string, unknown>
    const shortName = typeof rec.ShortName === 'string' ? rec.ShortName.trim() : ''
    const locale = typeof rec.Locale === 'string' ? rec.Locale.trim() : ''
    if (!shortName || !locale) continue
    const secondary = Array.isArray(rec.SecondaryLocaleList)
      ? rec.SecondaryLocaleList.filter((v): v is string => typeof v === 'string')
      : []
    const isNative = locale.toLowerCase() === 'id-id'
    const isMultilingual = !isNative && secondary.some(loc => loc.toLowerCase() === 'id-id')
    if (!isNative && !isMultilingual) continue
    const rawGender = typeof rec.Gender === 'string' ? rec.Gender : ''
    const gender: AzureVoiceInfo['gender'] =
      rawGender === 'Male' ? 'Male' : rawGender === 'Female' ? 'Female' : 'Neutral'
    const displayName = typeof rec.DisplayName === 'string' && rec.DisplayName.trim()
      ? rec.DisplayName.trim()
      : shortName
    const localName = typeof rec.LocalName === 'string' && rec.LocalName.trim()
      ? rec.LocalName.trim()
      : displayName
    const styles = Array.isArray(rec.StyleList)
      ? rec.StyleList.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      : []
    result.push({
      shortName,
      displayName,
      localName,
      gender,
      locale,
      group: isNative ? 'native-id' : 'multilingual-id',
      styles
    })
  }
  result.sort((a, b) => {
    if (a.group !== b.group) return a.group === 'native-id' ? -1 : 1
    return a.displayName.localeCompare(b.displayName)
  })
  return result
}

function classifyHttpError(status: number, context: string): AzureTtsError {
  if (status === 401 || status === 403) {
    return new AzureTtsError('auth_error', `Azure ${context} ditolak (HTTP ${status}) — periksa API Key dan Region.`, status)
  }
  if (status === 429) {
    return new AzureTtsError('quota_exceeded', `Kuota / rate-limit Azure tercapai (HTTP 429).`, status)
  }
  return new AzureTtsError('bad_response', `Azure ${context} gagal (HTTP ${status}).`, status)
}

export type AzureTtsClientOptions = {
  fetchImpl?: typeof fetch
  transcode?: (rawMp3: Buffer, ffmpegBin?: string, signal?: AbortSignal) => Promise<Buffer>
}

export type AzureTtsClient = {
  synthesize(config: AzureSecretConfig, params: AzureSynthesizeParams, signal: AbortSignal): Promise<Buffer>
  listVoices(config: AzureSecretConfig, signal: AbortSignal): Promise<AzureVoiceInfo[]>
}

export function createAzureTtsClient(options: AzureTtsClientOptions = {}): AzureTtsClient {
  const fetchImpl = options.fetchImpl ?? fetch
  const transcode = options.transcode ?? transcodeToBroadcastMp3

  async function synthesize(
    config: AzureSecretConfig,
    params: AzureSynthesizeParams,
    signal: AbortSignal
  ): Promise<Buffer> {
    if (!config.apiKey.trim()) {
      throw new AzureTtsError('not_configured', 'API Key Azure belum diatur.')
    }
    const {ttsUrl} = resolveAzureEndpoints(config)
    const ssml = buildAzureSsml(params)
    let res: Response
    try {
      res = await fetchImpl(ttsUrl, {
        method: 'POST',
        headers: {
          'Ocp-Apim-Subscription-Key': config.apiKey,
          'Content-Type': 'application/ssml+xml',
          'X-Microsoft-OutputFormat': AZURE_OUTPUT_FORMAT,
          'User-Agent': 'LivePlayEngine/1.0'
        },
        body: ssml,
        signal
      })
    } catch {
      throw new AzureTtsError('network_error', 'Gagal terhubung ke layanan Azure AI Speech (jaringan/timeout).')
    }
    if (!res.ok) {
      throw classifyHttpError(res.status, 'TTS')
    }
    const raw = Buffer.from(await res.arrayBuffer())
    if (raw.length === 0) {
      throw new AzureTtsError('bad_response', 'Azure TTS mengembalikan audio kosong.')
    }
    return transcode(raw, undefined, signal)
  }

  async function listVoices(config: AzureSecretConfig, signal: AbortSignal): Promise<AzureVoiceInfo[]> {
    if (!config.apiKey.trim()) {
      throw new AzureTtsError('not_configured', 'API Key Azure belum diatur.')
    }
    const {voicesUrl} = resolveAzureEndpoints(config)
    let res: Response
    try {
      res = await fetchImpl(voicesUrl, {
        method: 'GET',
        headers: {
          'Ocp-Apim-Subscription-Key': config.apiKey,
          'User-Agent': 'LivePlayEngine/1.0'
        },
        signal
      })
    } catch {
      throw new AzureTtsError('network_error', 'Gagal memuat daftar suara Azure (jaringan/timeout).')
    }
    if (!res.ok) {
      throw classifyHttpError(res.status, 'Voices List')
    }
    let parsed: unknown
    try {
      parsed = await res.json()
    } catch {
      throw new AzureTtsError('bad_response', 'Respons daftar suara Azure bukan JSON valid.')
    }
    return filterIndonesianVoices(parsed)
  }

  return {synthesize, listVoices}
}
