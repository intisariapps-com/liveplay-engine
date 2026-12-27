import assert from 'node:assert/strict'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {buildServer} from '../apps/server/index.ts'
import type {AzureVoiceInfo} from '../apps/server/tts-azure.ts'

const TOKEN = 'test-operator-token-s21'
const MOCK_VOICES: AzureVoiceInfo[] = [
  {shortName: 'id-ID-ArdiNeural', displayName: 'Ardi', localName: 'Ardi', gender: 'Male', locale: 'id-ID', group: 'native-id', styles: []},
  {shortName: 'id-ID-GadisNeural', displayName: 'Gadis', localName: 'Gadis', gender: 'Female', locale: 'id-ID', group: 'native-id', styles: []},
  {shortName: 'en-US-AndrewMultilingualNeural', displayName: 'Andrew Multi', localName: 'Andrew', gender: 'Male', locale: 'en-US', group: 'multilingual-id', styles: []},
  {shortName: 'en-US-AvaMultilingualNeural', displayName: 'Ava Multi', localName: 'Ava', gender: 'Female', locale: 'en-US', group: 'multilingual-id', styles: []}
]

test('S21 audio-routes: API Key aman anti-tunnel & write-only, simpan 2 kolom suara, acak, pratinjau duet, dan rotasi saat sesi start', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-audio-routes-'))
  const fakeMp3 = Buffer.from([0x49, 0x44, 0x33, 0x03, 0x00, 0x00, 0x01, 0x02])
  const app = buildServer({
    token: TOKEN,
    database: ':memory:',
    secretsDir: dir,
    cacheDir: join(dir, 'cache', 'tts'),
    clock: false,
    azureClient: {
      async synthesize() {
        return fakeMp3
      },
      async listVoices() {
        return MOCK_VOICES
      }
    },
    ttsProvider: {
      id: 'neural-edge',
      async synthesize() {
        return fakeMp3
      }
    }
  })
  const address = await app.listen({host: '127.0.0.1', port: 0})
  const auth = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${TOKEN}`
  }

  try {
    const secretKey = 'azure-live-secret-9988c4d1'

    // 1. Tanpa token -> 401
    const unauth = await fetch(`${address}/api/audio/azure/config`, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({apiKey: secretKey, region: 'southeastasia'})
    })
    assert.equal(unauth.status, 401)

    // 2. Melalui header tunnel (x-forwarded-proto) -> 403 forbidden
    const tunnelBlocked = await fetch(`${address}/api/audio/azure/config`, {
      method: 'POST',
      headers: {...auth, 'x-forwarded-proto': 'https'},
      body: JSON.stringify({apiKey: secretKey, region: 'southeastasia'})
    })
    assert.equal(tunnelBlocked.status, 403)

    // 3. Simpan API Key + region southeastasia + quota F0 450k -> response tidak boleh mengandung plaintext key!
    const saveRes = await fetch(`${address}/api/audio/azure/config`, {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({
        apiKey: secretKey,
        region: 'southeastasia',
        endpointMode: 'regional',
        monthlySoftCap: 450000,
        autoFallback: true
      })
    })
    assert.equal(saveRes.status, 200)
    const saveText = await saveRes.text()
    assert.equal(saveText.includes(secretKey), false, 'Response tidak boleh membocorkan plaintext API Key')
    const saveJson = JSON.parse(saveText)
    assert.equal(saveJson.ttsAudio.azure.configured, true)
    assert.equal(saveJson.ttsAudio.azure.maskedKey, '••••••c4d1')
    assert.equal(saveJson.ttsAudio.azure.region, 'southeastasia')
    assert.equal(saveJson.ttsAudio.roles.length, 2)

    // 4. POST /api/operator memuat ttsAudio tanpa plaintext API key
    const opRes = await fetch(`${address}/api/operator`, {method: 'POST', headers: auth, body: '{}'})
    assert.equal(opRes.status, 200)
    const opText = await opRes.text()
    assert.equal(opText.includes(secretKey), false)
    const opJson = JSON.parse(opText)
    assert.equal(opJson.ttsAudio.azure.configured, true)
    assert.equal(opJson.ttsAudio.roles.length, 2)

    // 5. Tes koneksi Azure -> memuat 4 suara
    const testRes = await fetch(`${address}/api/audio/azure/test`, {method: 'POST', headers: auth, body: '{}'})
    assert.equal(testRes.status, 200)
    const testJson = await testRes.json()
    assert.equal(testJson.test.ok, true)
    assert.equal(testJson.test.voicesCount, 4)
    assert.equal(testJson.ttsAudio.voices.length, 4)

    // 6. Simpan 2 kolom Manual & uji Pratinjau Duet 2 arah
    const vcRes = await fetch(`${address}/api/audio/voice-config`, {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({
        selectionMode: 'manual',
        presetId: 'custom',
        roles: {
          chef: {voice: 'en-US-AndrewMultilingualNeural', ratePct: 8, pitchPct: 2},
          customer: {voice: 'en-US-AvaMultilingualNeural', ratePct: 6, pitchPct: 4}
        }
      })
    })
    assert.equal(vcRes.status, 200)
    const vcJson = await vcRes.json()
    assert.equal(vcJson.ttsAudio.voiceConfig.roles.chef.voice, 'en-US-AndrewMultilingualNeural')
    assert.equal(vcJson.ttsAudio.voiceConfig.roles.customer.voice, 'en-US-AvaMultilingualNeural')

    const prevRes = await fetch(`${address}/api/audio/tts/preview`, {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({duet: true, engine: 'azure-tts'})
    })
    assert.equal(prevRes.status, 200)
    const prevJson = await prevRes.json()
    assert.equal(prevJson.clips.length, 2)
    const mp3Fetch = await fetch(`${address}${prevJson.clips[0].url}`)
    assert.equal(mp3Fetch.status, 200)
    assert.equal(mp3Fetch.headers.get('content-type'), 'audio/mpeg')

    // 7. Mode Acak otomatis saat sesi dimulai
    await fetch(`${address}/api/audio/voice-config`, {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({selectionMode: 'random-per-session'})
    })
    const beforeStart = (await (await fetch(`${address}/api/audio/tts/status`, {method: 'POST', headers: auth, body: '{}'})).json()).ttsAudio.voiceConfig
    const startRes = await fetch(`${address}/api/session/start`, {method: 'POST', headers: auth, body: '{}'})
    assert.equal(startRes.status, 200)
    const afterStart = (await (await fetch(`${address}/api/audio/tts/status`, {method: 'POST', headers: auth, body: '{}'})).json()).ttsAudio.voiceConfig
    assert.ok(afterStart.lastRandomSignature)
    assert.notEqual(afterStart.lastRandomSignature, beforeStart.lastRandomSignature)

    // 8. Hapus API Key -> otomatis kembali ke neural-edge bila sedang pakai azure-tts
    await fetch(`${address}/api/live`, {
      method: 'POST',
      headers: auth,
      body: JSON.stringify({cooldown: 0, tts: true, ttsEngine: 'azure-tts'})
    })
    const delRes = await fetch(`${address}/api/audio/azure/delete-key`, {method: 'POST', headers: auth, body: '{}'})
    assert.equal(delRes.status, 200)
    const delJson = await delRes.json()
    assert.equal(delJson.ttsAudio.azure.configured, false)
    const opAfterDel = await (await fetch(`${address}/api/operator`, {method: 'POST', headers: auth, body: '{}'})).json()
    assert.equal(opAfterDel.preset.ttsEngine, 'neural-edge')
  } finally {
    await app.close()
    rmSync(dir, {recursive: true, force: true})
  }
})
