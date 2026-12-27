import assert from 'node:assert/strict'
import {mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {
  DEFAULT_AZURE_REGION,
  createAzureSecretStore,
  isValidAzureCustomEndpoint,
  isValidAzureRegion,
  maskSecretKey
} from '../apps/server/tts-secrets.ts'
import {
  AzureTtsError,
  buildAzureSsml,
  createAzureTtsClient,
  escapeXml,
  filterIndonesianVoices,
  resolveAzureEndpoints
} from '../apps/server/tts-azure.ts'

test('S21 tts-secrets: enkripsi AES-256-GCM lokal, tidak menyimpan plaintext, masking, fallback ENV, dan anti-SSRF', () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-secrets-'))
  try {
    assert.equal(DEFAULT_AZURE_REGION, 'southeastasia')
    assert.equal(isValidAzureRegion('southeastasia'), true)
    assert.equal(isValidAzureRegion('eastus2'), true)
    assert.equal(isValidAzureRegion('south east/bad'), false)

    assert.equal(isValidAzureCustomEndpoint('https://warung-speech.cognitiveservices.azure.com'), true)
    assert.equal(isValidAzureCustomEndpoint('https://southeastasia.tts.speech.microsoft.com'), true)
    assert.equal(isValidAzureCustomEndpoint('http://warung-speech.cognitiveservices.azure.com'), false)
    assert.equal(isValidAzureCustomEndpoint('https://127.0.0.1:8080'), false)
    assert.equal(isValidAzureCustomEndpoint('https://evil.example.com/cognitiveservices.azure.com'), false)

    assert.equal(maskSecretKey('1234567890abcdef9876'), '••••••9876')
    assert.equal(maskSecretKey(''), '')

    // Fallback ENV saat file belum ada
    const envStore = createAzureSecretStore(dir, {
      AZURE_SPEECH_KEY: 'env-secret-key-9911',
      AZURE_SPEECH_REGION: 'eastasia'
    })
    assert.equal(envStore.publicStatus().configured, true)
    assert.equal(envStore.publicStatus().source, 'env')
    assert.equal(envStore.publicStatus().maskedKey, '••••••9911')
    assert.equal(envStore.publicStatus().region, 'eastasia')
    assert.equal('apiKey' in envStore.publicStatus(), false)

    // Simpan dari Dashboard -> terenkripsi di disk (tidak ada plaintext!)
    const store = createAzureSecretStore(dir, {})
    const secret = 'az-liveplay-demo-key-4488a9f2'
    store.save({apiKey: secret, region: 'southeastasia', endpointMode: 'regional'})
    const encRaw = readFileSync(join(dir, 'settings.secrets.enc'), 'utf8')
    assert.equal(encRaw.includes(secret), false, 'File terenkripsi tidak boleh berisi plaintext API key')

    const loaded = store.load()
    assert.equal(loaded?.apiKey, secret)
    assert.equal(loaded?.region, 'southeastasia')
    assert.equal(store.publicStatus().maskedKey, '••••••a9f2')
    assert.equal(store.publicStatus().source, 'dashboard')

    // Update region tanpa mengirim apiKey tetap mempertahankan apiKey tersimpan
    store.save({region: 'japaneast'})
    assert.equal(store.load()?.apiKey, secret)
    assert.equal(store.load()?.region, 'japaneast')

    // Hapus key
    store.clear()
    assert.equal(store.load(), null)
    assert.equal(store.publicStatus().configured, false)
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }
})

test('S21 tts-azure: escapeXml, SSML native id-ID & Multilingual <lang>, resolveEndpoints, dan filter voice Indonesia', () => {
  assert.equal(escapeXml('A & B <script> "hi" \'ok\''), 'A &amp; B &lt;script&gt; &quot;hi&quot; &apos;ok&apos;')

  const ssmlNative = buildAzureSsml({
    text: 'Halo Kak <Bos> & Sultan!',
    voice: 'id-ID-ArdiNeural',
    ratePct: 10,
    pitchPct: 4
  })
  assert.ok(ssmlNative.includes('voice name="id-ID-ArdiNeural"'))
  assert.ok(ssmlNative.includes('rate="+10%"'))
  assert.ok(ssmlNative.includes('pitch="+4%"'))
  assert.ok(ssmlNative.includes('Halo Kak &lt;Bos&gt; &amp; Sultan!'))
  assert.equal(ssmlNative.includes('<lang xml:lang="id-ID">'), false)

  const ssmlMulti = buildAzureSsml({
    text: 'Mantap banget Kak!',
    voice: 'en-US-AndrewMultilingualNeural',
    ratePct: -4,
    pitchPct: 0
  })
  assert.ok(ssmlMulti.includes('<lang xml:lang="id-ID">'))
  assert.ok(ssmlMulti.includes('rate="-4%"'))

  const regEp = resolveAzureEndpoints({apiKey: 'k', region: 'southeastasia', endpointMode: 'regional'})
  assert.equal(regEp.ttsUrl, 'https://southeastasia.tts.speech.microsoft.com/cognitiveservices/v1')
  assert.equal(regEp.voicesUrl, 'https://southeastasia.tts.speech.microsoft.com/cognitiveservices/voices/list')

  const customEp = resolveAzureEndpoints({
    apiKey: 'k',
    region: 'southeastasia',
    endpointMode: 'custom',
    customEndpoint: 'https://my-speech.cognitiveservices.azure.com/'
  })
  assert.equal(customEp.ttsUrl, 'https://my-speech.cognitiveservices.azure.com/tts/cognitiveservices/v1')
  assert.equal(customEp.voicesUrl, 'https://my-speech.cognitiveservices.azure.com/tts/cognitiveservices/voices/list')

  const voices = filterIndonesianVoices([
    {ShortName: 'en-US-JennyNeural', DisplayName: 'Jenny', Gender: 'Female', Locale: 'en-US'},
    {
      ShortName: 'en-US-AvaMultilingualNeural',
      DisplayName: 'Ava Multilingual',
      Gender: 'Female',
      Locale: 'en-US',
      SecondaryLocaleList: ['id-ID', 'ja-JP'],
      StyleList: ['cheerful']
    },
    {ShortName: 'id-ID-GadisNeural', DisplayName: 'Gadis', Gender: 'Female', Locale: 'id-ID'},
    {ShortName: 'id-ID-ArdiNeural', DisplayName: 'Ardi', Gender: 'Male', Locale: 'id-ID'}
  ])
  assert.equal(voices.length, 3)
  assert.equal(voices[0].group, 'native-id')
  assert.equal(voices[1].group, 'native-id')
  assert.equal(voices[2].shortName, 'en-US-AvaMultilingualNeural')
  assert.equal(voices[2].group, 'multilingual-id')
})

test('S21 tts-azure: klien REST API menangani 200 OK MP3, 401 auth_error, 429 quota_exceeded tanpa membocorkan key', async () => {
  const secretKey = 'super-secret-azure-key-7777'
  let capturedUrl = ''
  let capturedHeaders: Record<string, string> = {}

  const fakeMp3 = Buffer.from([0x49, 0x44, 0x33, 0x04, 0x00, 0x11, 0x22])
  const okClient = createAzureTtsClient({
    fetchImpl: async (url, init) => {
      capturedUrl = String(url)
      capturedHeaders = Object.fromEntries(new Headers(init?.headers).entries())
      if (capturedUrl.endsWith('/voices/list')) {
        return new Response(
          JSON.stringify([{ShortName: 'id-ID-ArdiNeural', DisplayName: 'Ardi', Gender: 'Male', Locale: 'id-ID'}]),
          {status: 200, headers: {'Content-Type': 'application/json'}}
        )
      }
      return new Response(fakeMp3, {status: 200, headers: {'Content-Type': 'audio/mpeg'}})
    },
    transcode: async buf => buf
  })

  const cfg = {apiKey: secretKey, region: 'southeastasia', endpointMode: 'regional' as const}
  const audio = await okClient.synthesize(cfg, {text: 'Halo Sultan!', voice: 'id-ID-ArdiNeural'}, new AbortController().signal)
  assert.deepEqual(audio, fakeMp3)
  assert.equal(capturedUrl, 'https://southeastasia.tts.speech.microsoft.com/cognitiveservices/v1')
  assert.equal(capturedHeaders['ocp-apim-subscription-key'], secretKey)
  assert.equal(capturedHeaders['x-microsoft-outputformat'], 'audio-48khz-192kbitrate-mono-mp3')

  const list = await okClient.listVoices(cfg, new AbortController().signal)
  assert.equal(list.length, 1)
  assert.equal(list[0].shortName, 'id-ID-ArdiNeural')

  // 401 Unauthorized -> auth_error dan pesan tidak mengandung key
  const authClient = createAzureTtsClient({
    fetchImpl: async () => new Response('Unauthorized', {status: 401}),
    transcode: async buf => buf
  })
  await assert.rejects(
    () => authClient.synthesize(cfg, {text: 'Tes', voice: 'id-ID-ArdiNeural'}, new AbortController().signal),
    (err: unknown) =>
      err instanceof AzureTtsError && err.code === 'auth_error' && !err.message.includes(secretKey)
  )

  // 429 Too Many Requests -> quota_exceeded
  const quotaClient = createAzureTtsClient({
    fetchImpl: async () => new Response('Quota exceeded', {status: 429}),
    transcode: async buf => buf
  })
  await assert.rejects(
    () => quotaClient.synthesize(cfg, {text: 'Tes', voice: 'id-ID-ArdiNeural'}, new AbortController().signal),
    (err: unknown) => err instanceof AzureTtsError && err.code === 'quota_exceeded'
  )
})
