import assert from 'node:assert/strict'
import test from 'node:test'
import {createServerTts, type TtsClip, type TtsProvider, type TtsRole} from '../apps/server/tts.ts'
import type {SessionSnapshot} from '../packages/game-sdk/index.ts'
import type {State} from '../packages/client/index.ts'

function snap(
  status: SessionSnapshot<State>['status'],
  extra: Partial<State> = {},
  sessionId = 'sess-1',
  seq = 1
): SessionSnapshot<State> {
  return {
    version: 1,
    gameId: 'warung-bakso',
    sessionId,
    seq,
    status,
    state: {
      customers: [],
      scores: [],
      effects: {steam: 0, lamp: 0, rain: 0},
      tts: true,
      ttsEngine: 'neural-edge',
      ...extra
    }
  }
}

test('V3-2 server TTS membuat dua klip untuk gift identik dengan ID berbeda',async()=>{
  const clips:TtsClip[]=[]
  const engine=createServerTts({id:'mock',async synthesize(text){return Buffer.from(text)}},{onClip:clip=>clips.push(clip)})
  const gift={kind:'GIFT' as const,username:'Ayu',giftName:'Rose',count:1}
  await engine.inspect(snap('running',{thanks:{...gift,eventId:'g1'}}),1000)
  await engine.inspect(snap('running',{thanks:{...gift,eventId:'g1'}}),1100)
  await engine.inspect(snap('running',{thanks:{...gift,eventId:'g2'}}),5000)
  assert.equal(clips.length,2)
  engine.dispose()
})

test('server TTS mengucapkan announcement VoiceRule sekali dan mengirim teks ke browser engine', async () => {
  const calls: {text:string;role:TtsRole}[]=[]
  const clips:TtsClip[]=[]
  const engine=createServerTts({id:'voice-rule-mock',async synthesize(text,role){calls.push({text,role});return Buffer.from(text)}},{onClip:clip=>clips.push(clip)})
  await engine.inspect(snap('running'),500)
  assert.equal(engine.enqueue('Halo Budi, selamat datang lagi!'),true)
  await engine.inspect(snap('running'),1000)
  assert.deepEqual(calls,[{text:'Halo Budi, selamat datang lagi!',role:'chef'}])
  assert.equal(clips.length,1)
  assert.equal(clips[0].text,'Halo Budi, selamat datang lagi!')
  await engine.inspect(snap('running'),1100)
  assert.equal(calls.length,1)

  assert.equal(engine.enqueue('Selamat datang kembali, Rina!'),true)
  await engine.inspect(snap('running',{ttsEngine:'browser'}),1200)
  assert.equal(clips.length,2)
  assert.equal(clips[1].engine,'browser')
  assert.equal(clips[1].text,'Selamat datang kembali, Rina!')
  engine.dispose()
})

test('WB-SERVE-HERO TTS mengirim status persiapan satu kali selama fase 10 detik',async()=>{
  const calls:string[]=[],clips:TtsClip[]=[]
  const engine=createServerTts({id:'prepare-mock',async synthesize(text){calls.push(text);return Buffer.from(text)}},{onClip:clip=>clips.push(clip)})
  const servingShot={id:7,source:'simulator',customerId:'budi',kind:'regular' as const,phase:'prepare' as const,remainingMs:12000}
  const customers=[{source:'simulator',id:'budi',username:'Budi',phase:'RECEIVING',seat:0,variant:'spicy' as const}]
  await engine.inspect(snap('running',{servingShot,customers}),1000)
  await engine.inspect(snap('running',{servingShot,customers},'sess-1',2),1200)
  assert.equal(calls.length,1)
  assert.match(calls[0]??'',/Bakso pedas untuk Budi sedang disiapkan/i)
  assert.equal(clips.length,1)
  engine.dispose()
})

test('server TTS membuang announcement yang tiba saat TTS mati dan melaporkan error provider', async () => {
  const clips:TtsClip[]=[]
  const errors:string[]=[]
  const engine=createServerTts({id:'voice-rule-fail',async synthesize(){throw new Error('network down')}},{onClip:clip=>clips.push(clip),onError:error=>errors.push(error.message)})
  await engine.inspect(snap('running'),500)
  assert.equal(engine.enqueue('Halo Budi!'),true)
  await engine.inspect(snap('running',{tts:false}),1000)
  await engine.inspect(snap('running'),1100)
  assert.equal(clips.length,0)

  assert.equal(engine.enqueue('Halo Siti!'),true)
  await engine.inspect(snap('running'),1200)
  assert.deepEqual(errors,['network down'])
  engine.dispose()
})

test('server-tts mensintesis dialog P1/P2/P3 dengan role Ardi/Gadis, cache LRU, dan cooldown', async () => {
  const calls: {text: string; role: TtsRole}[] = []
  const clips: TtsClip[] = []
  const provider: TtsProvider = {
    id: 'mock-neural',
    async synthesize(text, role) {
      calls.push({text, role})
      return Buffer.from(`MP3:${role}:${text}`)
    }
  }

  const engine = createServerTts(provider, {
    onClip: clip => clips.push(clip),
    timeoutMs: 1000
  })

  // 1. P1: FOLLOW thanks -> chef role, teks ternormalisasi
  await engine.inspect(
    snap('running', {thanks: {kind: 'FOLLOW', username: 'Budi'}}),
    1000
  )
  assert.equal(calls.length, 1)
  assert.equal(calls[0].role, 'chef')
  assert.equal(clips.length, 1)
  assert.equal(clips[0].text, calls[0].text)
  assert.match(clips[0].url, /^\/tts\/[a-f0-9-]{36}\.mp3$/)
  assert.ok(engine.getClip(clips[0].id))

  // Snapshot sama tidak mengulang sintesis
  await engine.inspect(
    snap('running', {thanks: {kind: 'FOLLOW', username: 'Budi'}}),
    1100
  )
  assert.equal(calls.length, 1)

  // 2. P1: Spilled -> cache statis: jika muncul lagi di sesi berikut, provider TIDAK dipanggil ulang
  await engine.inspect(
    snap('running', {tables: [{bowls: 3, spilled: true}, {bowls: 0, spilled: false}, {bowls: 0, spilled: false}, {bowls: 0, spilled: false}]}),
    2000
  )
  assert.equal(calls.length, 2)
  assert.equal(calls[1].text.includes('BERSIH'), false)

  // 3. P2: Serve hanya setelah event sajian sukses -> hormati cooldown.
  await engine.inspect(snap('running',{customers:[{source:'simulator',id:'u1',username:'Rina',phase:'RECEIVING',seat:null,variant:'spicy'}]}),2500)
  assert.equal(calls.length,2,'RECEIVING yang tertahan belum boleh memicu TTS sajian')
  await engine.inspect(
    snap('running', {
      customers: [{source: 'simulator', id: 'u1', username: 'Rina', phase: 'WALK_TO_SEAT', seat: 0, variant: 'spicy'}],
      servingShot:{id:1,source:'simulator',customerId:'u1',kind:'regular',remainingMs:3000}
    }),
    3000
  )
  assert.equal(calls.length, 3)
  assert.equal(calls[2].role, 'chef')
  assert.match(calls[2].text, /Rina/)

  // Serve terlalu cepat (< 4.5s) ditolak
  await engine.inspect(
    snap('running', {
      customers: [{source: 'simulator', id: 'u2', username: 'Doni', phase: 'WALK_TO_SEAT', seat: 1}],
      servingShot:{id:2,source:'simulator',customerId:'u2',kind:'regular',remainingMs:3000}
    }),
    5000
  )
  assert.equal(calls.length, 3)

  // 4. P3: Customer praise saat servedTotal naik dan antrean server senggang -> role 'customer'
  await engine.inspect(
    snap('running', {
      servedTotal: 1,
      scores: [{id: 'u1', username: 'Rina', points: 1}]
    }),
    9000
  )
  assert.equal(calls.length, 4)
  assert.equal(calls[3].role, 'customer')

  // 5. Reset membersihkan store klip aktif sementara LRU cache teks tetap hemat biaya
  const firstId = clips[0].id
  engine.reset()
  assert.equal(engine.getClip(firstId), undefined)

  engine.dispose()
})

test('server-tts fail-soft saat provider error atau timeout dan tidak aktif saat ttsEngine=browser', async () => {
  let called = 0
  const failingProvider: TtsProvider = {
    id: 'failing',
    async synthesize() {
      called++
      throw new Error('network down')
    }
  }
  const clips: TtsClip[] = []
  const engine = createServerTts(failingProvider, {onClip: c => clips.push(c), timeoutMs: 50})

  // Saat ttsEngine='browser', server TIDAK memanggil provider sama sekali
  await engine.inspect(
    snap('running', {ttsEngine: 'browser', thanks: {kind: 'FOLLOW', username: 'Siti'}}),
    1000
  )
  assert.equal(called, 0)
  assert.equal(clips.length, 0)

  // Saat provider gagal -> fail-soft tanpa throw
  await engine.inspect(
    snap('running', {ttsEngine: 'neural-edge', thanks: {kind: 'FOLLOW', username: 'Siti'}}),
    2000
  )
  assert.equal(called, 1)
  assert.equal(clips.length, 0)
  engine.dispose()
})

test('tts-edge memakai prosodi natural tanpa pitch-shift DSP, menormalisasi ke 48kHz stereo, dan fallback aman tanpa ffmpeg', async () => {
  const {readFileSync} = await import('node:fs')
  const {defaults} = await import('../games/warung-bakso/preset.ts')
  const {transcodeToBroadcastMp3} = await import('../apps/server/tts-edge.ts')

  assert.equal(defaults.ttsEngine, 'neural-edge')
  const src = readFileSync('apps/server/tts-edge.ts', 'utf8')
  assert.equal(src.includes('-2Hz'), false)
  assert.equal(src.includes('+4Hz'), false)
  assert.match(src, /48000/)

  // Fallback aman jika binary ffmpeg tidak tersedia -> mengembalikan buffer MP3 asli tanpa throw
  const sample = Buffer.from([0x49, 0x44, 0x33, 0x04, 0x00, 0x00])
  const fallback = await transcodeToBroadcastMp3(sample, 'ffmpeg-binary-yang-tidak-ada-12345', AbortSignal.timeout(2000))
  assert.equal(fallback.equals(sample), true)
})

test('tts-edge cleanup file sementara tetap fail-soft saat EPERM/EBUSY dan saat AbortSignal aktif', async () => {
  const ttsEdge = await import('../apps/server/tts-edge.ts')
  assert.equal(typeof ttsEdge.safeRemoveTempFile, 'function')

  // Simulasikan Windows EPERM saat file handle masih dikunci proses anak yang baru di-abort
  assert.doesNotThrow(() => {
    ttsEdge.safeRemoveTempFile('C:\\temp\\locked.mp3', () => {
      throw Object.assign(new Error('EPERM: operation not permitted'), {code: 'EPERM', syscall: 'rm'})
    })
  })

  // AbortSignal yang sudah dibatalkan tidak boleh memicu uncaught exception
  const provider = ttsEdge.createEdgeTtsProvider('python-yang-tidak-ada-12345')
  const ac = new AbortController()
  ac.abort(new Error('aborted'))
  await assert.rejects(() => provider.synthesize('Halo', 'chef', ac.signal))
})
