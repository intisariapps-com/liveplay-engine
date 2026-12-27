import assert from 'node:assert/strict'
import {mkdtempSync, readdirSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import {defaultRegistry} from '../games/registry.ts'
import {AzureTtsError, type AzureVoiceInfo} from '../apps/server/tts-azure.ts'
import {createAzureSecretStore} from '../apps/server/tts-secrets.ts'
import {createVoiceProfileStore, VOICE_PRESETS} from '../apps/server/tts-profiles.ts'
import {createTtsRouter} from '../apps/server/tts-router.ts'

const SAMPLE_VOICES: AzureVoiceInfo[] = [
  {shortName: 'id-ID-ArdiNeural', displayName: 'Ardi', localName: 'Ardi', gender: 'Male', locale: 'id-ID', group: 'native-id', styles: []},
  {shortName: 'id-ID-GadisNeural', displayName: 'Gadis', localName: 'Gadis', gender: 'Female', locale: 'id-ID', group: 'native-id', styles: []},
  {shortName: 'en-US-AndrewMultilingualNeural', displayName: 'Andrew Multi', localName: 'Andrew', gender: 'Male', locale: 'en-US', group: 'multilingual-id', styles: []},
  {shortName: 'en-US-AvaMultilingualNeural', displayName: 'Ava Multi', localName: 'Ava', gender: 'Female', locale: 'en-US', group: 'multilingual-id', styles: []},
  {shortName: 'en-US-BrianMultilingualNeural', displayName: 'Brian Multi', localName: 'Brian', gender: 'Male', locale: 'en-US', group: 'multilingual-id', styles: []},
  {shortName: 'en-US-EmmaMultilingualNeural', displayName: 'Emma Multi', localName: 'Emma', gender: 'Female', locale: 'en-US', group: 'multilingual-id', styles: []}
]

function makeDb() {
  const db = new DatabaseSync(':memory:')
  db.exec('CREATE TABLE IF NOT EXISTS presets(game TEXT PRIMARY KEY, config TEXT NOT NULL)')
  return db
}

test('S21 tts-profiles: isolasi per gameId, 2 kolom Manual & Acak kontras gender, serta rotasi sesi baru', () => {
  const db = makeDb()
  try {
    const store = createVoiceProfileStore(db, defaultRegistry)
    assert.ok(VOICE_PRESETS.length >= 5)

    // Default warung-bakso memiliki 2 kolom sesuai ttsRoles
    const wbDefault = store.getConfig('warung-bakso')
    assert.equal(Object.keys(wbDefault.roles).length, 2)
    assert.equal(wbDefault.roles.chef.voice, 'id-ID-ArdiNeural')
    assert.equal(wbDefault.roles.customer.voice, 'id-ID-GadisNeural')

    // Simpan manual untuk warung-bakso tidak mempengaruhi panjat-pinang
    store.saveConfig('warung-bakso', {
      selectionMode: 'manual',
      presetId: 'custom',
      roles: {
        chef: {voice: 'en-US-AndrewMultilingualNeural', ratePct: 12, pitchPct: 4},
        customer: {voice: 'en-US-AvaMultilingualNeural', ratePct: 6, pitchPct: 2}
      }
    })
    assert.equal(store.getConfig('warung-bakso').roles.chef.voice, 'en-US-AndrewMultilingualNeural')
    assert.equal(store.getConfig('panjat-pinang').roles.chef.voice, 'id-ID-ArdiNeural')

    // Mode Acak: memastikan suara kolom 1 != kolom 2 dan kontras gender
    const r1 = store.randomizeRoles('warung-bakso', SAMPLE_VOICES, 'azure-tts')
    assert.notEqual(r1.roles.chef.voice, r1.roles.customer.voice)
    const vChef1 = SAMPLE_VOICES.find(v => v.shortName === r1.roles.chef.voice)
    const vCust1 = SAMPLE_VOICES.find(v => v.shortName === r1.roles.customer.voice)
    assert.equal(vChef1?.gender, 'Male')
    assert.equal(vCust1?.gender, 'Female')

    // Rotasi sesi baru saat random-per-session aktif menghasilkan signature berbeda
    store.saveConfig('warung-bakso', {selectionMode: 'random-per-session'})
    const sigBefore = store.getConfig('warung-bakso').lastRandomSignature
    const rotated = store.onNewSessionStart('warung-bakso', SAMPLE_VOICES, 'azure-tts')
    assert.ok(rotated)
    assert.notEqual(rotated.lastRandomSignature, sigBefore)
  } finally {
    db.close()
  }
})

test('S21 tts-router: Azure OK + L2 Disk Cache (0 kuota ulang), Quota Guard F0 450k -> fallback Edge, dan Circuit Breaker 401/429', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-router-'))
  const cacheDir = join(dir, 'cache', 'tts')
  const db = makeDb()
  try {
    const secrets = createAzureSecretStore(dir, {})
    secrets.save({apiKey: 'demo-key-f0-12345678', region: 'southeastasia', endpointMode: 'regional'})
    const profiles = createVoiceProfileStore(db, defaultRegistry)

    let azureCalls = 0
    let edgeCalls = 0
    let azureMode: 'ok' | '401' | '429' | 'timeout' = 'ok'
    const azAudio = Buffer.from('AZURE-MP3-DATA')
    const edgeAudio = Buffer.from('EDGE-MP3-DATA')

    const router = createTtsRouter({
      db,
      cacheDir,
      secrets,
      profiles,
      azureClient: {
        async synthesize() {
          azureCalls++
          if (azureMode === '401') throw new AzureTtsError('auth_error', 'Unauthorized', 401)
          if (azureMode === '429') throw new AzureTtsError('quota_exceeded', 'Rate limit', 429)
          if (azureMode === 'timeout') throw new AzureTtsError('network_error', 'Timeout')
          return azAudio
        },
        async listVoices() {
          return SAMPLE_VOICES
        }
      },
      edgeProvider: {
        id: 'neural-edge',
        async synthesize() {
          edgeCalls++
          return edgeAudio
        }
      }
    })

    // 1. Panggilan pertama Azure sukses & mencatat pemakaian karakter
    const text1 = 'Warung Bakso siap melayani semua Sultan hari ini!'
    const out1 = await router.synthesize(text1, 'chef', new AbortController().signal, {
      engine: 'azure-tts',
      gameId: 'warung-bakso',
      cacheable: true
    })
    assert.deepEqual(out1, azAudio)
    assert.equal(azureCalls, 1)
    assert.equal(edgeCalls, 0)
    assert.equal(router.getStatus('warung-bakso').usage.charsUsedMonth, text1.length)
    assert.ok(readdirSync(cacheDir).length >= 1, 'L2 disk cache harus menyimpan file audio')

    // 2. Panggilan kedua teks identik -> Cache Hit (0 panggilan Azure tambahan, 0 tambahan kuota!)
    const out2 = await router.synthesize(text1, 'chef', new AbortController().signal, {
      engine: 'azure-tts',
      gameId: 'warung-bakso',
      cacheable: true
    })
    assert.deepEqual(out2, azAudio)
    assert.equal(azureCalls, 1)
    assert.equal(router.getStatus('warung-bakso').usage.charsUsedMonth, text1.length)

    // 3. Quota Guard F0: jika softCap tercapai -> langsung fallback ke Edge tanpa panggil Azure
    router.updateQuotaPolicy({monthlySoftCap: text1.length, autoFallback: true})
    const outCap = await router.synthesize('Kalimat baru setelah batas kuota F0', 'chef', new AbortController().signal, {
      engine: 'azure-tts',
      gameId: 'warung-bakso'
    })
    assert.deepEqual(outCap, edgeAudio)
    assert.equal(azureCalls, 1)
    assert.equal(edgeCalls, 1)
    assert.equal(router.getStatus('warung-bakso').azureHealth.state, 'quota_cap_reached')

    // 4. Naikkan cap lagi lalu simulasikan 429 -> Circuit Breaker langsung aktif & fallback ke Edge
    router.updateQuotaPolicy({monthlySoftCap: 450000, autoFallback: true})
    azureMode = '429'
    const out429 = await router.synthesize('Tes kena rate limit 429', 'customer', new AbortController().signal, {
      engine: 'azure-tts',
      gameId: 'warung-bakso'
    })
    assert.deepEqual(out429, edgeAudio)
    assert.equal(azureCalls, 2)
    assert.equal(edgeCalls, 2)
    assert.equal(router.getStatus('warung-bakso').azureHealth.state, 'quota_exceeded')

    // Selama circuit breaker terbuka, panggilan berikutnya langsung ke Edge tanpa mengetuk Azure lagi
    const outOpen = await router.synthesize('Saat breaker terbuka', 'customer', new AbortController().signal, {
      engine: 'azure-tts',
      gameId: 'warung-bakso'
    })
    assert.deepEqual(outOpen, edgeAudio)
    assert.equal(azureCalls, 2)
    assert.equal(edgeCalls, 3)

    // 5. Tes koneksi berhasil mereset status kembali ready dan memuat katalog suara
    azureMode = 'ok'
    const testRes = await router.testAzureConnection(new AbortController().signal)
    assert.equal(testRes.ok, true)
    assert.equal(testRes.voicesCount, SAMPLE_VOICES.length)
    assert.equal(router.getStatus('warung-bakso').azureHealth.state, 'ready')
  } finally {
    db.close()
    rmSync(dir, {recursive: true, force: true})
  }
})
