import assert from 'node:assert/strict'
import test from 'node:test'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults, isLiveRules, isPreset} from '../games/warung-bakso/preset.ts'
import {createTts, normalizeSpeechText, type SpeechSynthLike, type SpeechUtteranceLike} from '../apps/renderer-warung-bakso/tts.ts'
import {CHEF_CALLS, CUSTOMER_PRAISES, formatCustomerPraise, formatInspect} from '../games/warung-bakso/phrases.ts'

test('S06 TTS preset dan live configure mempertahankan sesi', () => {
  assert.equal(defaults.tts, false)
  assert.equal(isPreset({...defaults, tts: true}), true)
  assert.equal(isPreset({...defaults, tts: 'yes'}), false)
  assert.equal(isLiveRules({cooldown: 0, tts: true}), true)
  assert.equal(isLiveRules({cooldown: 0, tts: 1}), false)

  const session = createSession({gameId: 'warung-bakso', create: () => restaurant(defaults)})
  session.start()
  const sid = session.snapshot().sessionId
  assert.equal(session.snapshot().state!.tts, false)

  assert.equal(session.configure({cooldown: 0, tts: true}), true)
  assert.equal(session.snapshot().sessionId, sid)
  assert.equal(session.snapshot().state!.tts, true)
})

test('S06 createTts menghormati pratinjau, toggle, jeda, deduplikasi, antrean non-potong, dan dispose', () => {
  const utterances: {text: string; lang: string; volume: number; onend?: (() => void) | null}[] = []
  let cancelled = 0
  const synth: SpeechSynthLike = {
    speaking: false,
    getVoices: () => [{lang: 'id-ID', name: 'ID Voice'}],
    speak(u) {
      utterances.push(u)
    },
    cancel() {
      cancelled++
    }
  }

  // Iframe pratinjau tidak pernah bersuara secara bawaan, tetapi bisa dibuka opt-in lewat setPreviewMuted(false)
  const previewTts = createTts(true, synth)
  previewTts.update(true, true, {kind: 'FOLLOW', username: 'Ayu'})
  assert.equal(utterances.length, 0)
  previewTts.setPreviewMuted(false)
  previewTts.update(true, true, {kind: 'FOLLOW', username: 'Ayu'})
  assert.equal(utterances.length, 1)
  previewTts.setPreviewMuted(true)
  utterances.length = 0
  cancelled = 0

  // Layar game aktif
  const gameTts = createTts(false, synth)
  // Saat tts=false -> tidak bersuara
  gameTts.update(true, false, {kind: 'FOLLOW', username: 'Ayu'})
  assert.equal(utterances.length, 0)

  // Saat tts=true & active=true -> bersuara 1x
  gameTts.update(true, true, {kind: 'FOLLOW', username: 'Ayu'})
  assert.equal(utterances.length, 1)
  assert.match(utterances[0].text, /Ayu/)
  assert.equal(utterances[0].lang, 'id-ID')

  // Snapshot berulang dengan thanks sama -> tidak mengulang ucapan
  gameTts.update(true, true, {kind: 'FOLLOW', username: 'Ayu'})
  assert.equal(utterances.length, 1)

  // Ucapan baru saat ucapan pertama belum selesai (onend belum dipanggil) -> TIDAK memotong/cancel
  const cancelBeforeSecond = cancelled
  gameTts.update(true, true, {kind: 'GIFT', username: 'Budi', giftName: 'Rose', count: 2})
  assert.equal(cancelled, cancelBeforeSecond)
  assert.equal(utterances.length, 1)

  // Setelah ucapan pertama selesai (onend) -> ucapan kedua otomatis dibacakan
  utterances[0].onend?.()
  assert.equal(utterances.length, 2)
  assert.match(utterances[1].text, /Budi.*Rose/)

  // Jeda (active=false) membatalkan suara & antrean
  const beforePauseCancel = cancelled
  gameTts.update(false, true, {kind: 'GIFT', username: 'Budi', giftName: 'Rose', count: 2})
  assert.ok(cancelled > beforePauseCancel)

  // Dispose membatalkan suara
  const beforeDisposeCancel = cancelled
  gameTts.dispose()
  assert.ok(cancelled > beforeDisposeCancel)
})

test('V3-2 browser TTS membedakan dua gift identik dari event berbeda',()=>{
  const spoken:{onend?:(()=>void)|null}[]=[]
  const synth:SpeechSynthLike={speaking:false,getVoices:()=>[{lang:'id-ID',name:'ID Voice'}],speak(u){spoken.push(u)},cancel(){}}
  const tts=createTts(false,synth)
  const gift={kind:'GIFT' as const,username:'Ayu',giftName:'Rose',count:1}
  tts.update(true,true,{...gift,eventId:'g1'})
  tts.update(true,true,{...gift,eventId:'g1'})
  tts.update(true,true,{...gift,eventId:'g2'})
  assert.equal(spoken.length,1)
  spoken[0].onend?.()
  assert.equal(spoken.length,2)
  tts.dispose()
})

test('S06 phrases menyediakan 10 variasi unik per kategori dan TTS membacakan reminder serta spilled', async () => {
  const phrases = await import('../games/warung-bakso/phrases.ts')
  for (const list of [
    phrases.followPhrases,
    phrases.giftPhrases,
    phrases.likePhrases,
    phrases.sharePhrases,
    phrases.reminderPhrases,
    phrases.spilledPhrases
  ]) {
    assert.equal(list.length, 10)
    assert.equal(new Set(list).size, 10)
  }

  const utterances: {text: string; onend?: (() => void) | null}[] = []
  const synth: SpeechSynthLike = {
    getVoices: () => [{lang: 'id-ID'}],
    speak: u => utterances.push(u),
    cancel() {}
  }
  const tts = createTts(false, synth)
  tts.update(true, true, undefined, {id: 'u1', username: 'Budi', text: 'Budi, yuk selesaikan'}, false)
  assert.equal(utterances.length, 1)
  assert.match(utterances[0].text, /Budi/)

  // Snapshot sama tidak mengulang teguran
  tts.update(true, true, undefined, {id: 'u1', username: 'Budi', text: 'Budi, yuk selesaikan'}, false)
  assert.equal(utterances.length, 1)

  // Meja penuh (transisi false -> true) masuk antrean lalu dibacakan setelah teguran selesai
  tts.update(true, true, undefined, undefined, true)
  assert.equal(utterances.length, 1)
  utterances[0].onend?.()
  assert.equal(utterances.length, 2)
  tts.update(true, true, undefined, undefined, true)
  assert.equal(utterances.length, 2)
  tts.dispose()
})

test('S15.7 CUSTOMER_PRAISES berisi 6 sahutan pelanggan sopan dan formatCustomerPraise berputar modulo', () => {
  assert.equal(CUSTOMER_PRAISES.length, 6)
  assert.equal(new Set(CUSTOMER_PRAISES).size, 6)
  assert.equal(formatCustomerPraise(0), 'Enak banget baksonya, Pak!')
  assert.equal(formatCustomerPraise(1), 'Makasih Pak, kuah kaldunya mantap!')
  assert.equal(formatCustomerPraise(5), 'Kuahnya gurih banget, terima kasih Pak!')
  assert.equal(formatCustomerPraise(6), CUSTOMER_PRAISES[0])
})

test('S15.7 createTts membedakan karakter suara koki vs pelanggan dan praise hanya berjalan saat senggang dengan cooldown 20 dtk', () => {
  const idVoiceChef = {lang: 'id-ID', name: 'ID Koki'}
  const idVoiceCustomer = {lang: 'id-ID', name: 'ID Pelanggan'}
  const enVoice = {lang: 'en-US', name: 'EN Voice'}
  const spoken: SpeechUtteranceLike[] = []
  let cancelled = 0

  const synth: SpeechSynthLike = {
    getVoices: () => [enVoice, idVoiceChef, idVoiceCustomer],
    speak(u) {
      spoken.push(u)
    },
    cancel() {
      cancelled++
    }
  }

  // Pratinjau tidak pernah bersuara
  const previewTts = createTts(true, synth)
  assert.equal(previewTts.praise(true, true, 'p1', 1000), false)
  assert.equal(spoken.length, 0)

  const tts = createTts(false, synth)
  // Guard dasar praise
  assert.equal(tts.praise(false, true, 'p1', 1000), false)
  assert.equal(tts.praise(true, false, 'p1', 1000), false)
  assert.equal(tts.praise(true, true, '', 1000), false)
  assert.equal(spoken.length, 0)

  // Ucapan koki memakai suara id pertama, pitch 0.96, rate 1.05
  tts.update(true, true, {kind: 'FOLLOW', username: 'Rina'})
  assert.equal(spoken.length, 1)
  assert.equal(spoken[0].voice, idVoiceChef)
  assert.equal(spoken[0].pitch, 0.96)
  assert.equal(spoken[0].rate, 1.05)

  // Saat koki sedang bicara (antrean tidak senggang), praise WAJIB ditolak agar tidak menunda/menggeser ucapan penting
  assert.equal(tts.praise(true, true, 'eat-1', 2000), false)
  assert.equal(spoken.length, 1)

  // Tambahkan GIFT ke antrean koki -> setelah ucapan 1 selesai, ucapan 2 masih berjalan sehingga praise tetap ditolak
  tts.update(true, true, {kind: 'GIFT', username: 'Doni', giftName: 'Bakso', count: 1})
  spoken[0].onend?.()
  assert.equal(spoken.length, 2)
  assert.equal(spoken[1].voice, idVoiceChef)
  assert.equal(tts.praise(true, true, 'eat-1', 3000), false)

  // Setelah antrean benar-benar kosong, pelanggan bisa menyahut dengan suara karakter ke-2
  spoken[1].onend?.()
  assert.equal(tts.praise(true, true, 'eat-1', 5000), true)
  assert.equal(spoken.length, 3)
  assert.equal(spoken[2].voice, idVoiceCustomer)
  assert.equal(spoken[2].pitch, 1.18)
  assert.equal(spoken[2].rate, 1.08)
  assert.equal(spoken[2].text, CUSTOMER_PRAISES[0])
  spoken[2].onend?.()

  // Key sama ditolak meski lewat 20 detik
  assert.equal(tts.praise(true, true, 'eat-1', 30000), false)
  // Key baru namun masih dalam cooldown < 20000ms ditolak
  assert.equal(tts.praise(true, true, 'eat-2', 24999), false)
  assert.equal(spoken.length, 3)

  // Setelah >= 20000ms dengan key baru -> berhasil dengan variasi berikutnya
  assert.equal(tts.praise(true, true, 'eat-2', 25000), true)
  assert.equal(spoken.length, 4)
  assert.equal(spoken[3].voice, idVoiceCustomer)
  assert.equal(spoken[3].pitch, 1.18)
  assert.equal(spoken[3].text, CUSTOMER_PRAISES[1])

  // Jeda / toggle mati saat pelanggan berbicara ikut membatalkan ucapan
  const beforeCancel = cancelled
  tts.update(false, true)
  assert.ok(cancelled > beforeCancel)

  // Fallback jika browser hanya punya 1 suara Indonesia -> tetap memakai idVoices[0] dengan pitch 1.18
  const singleVoiceSpoken: SpeechUtteranceLike[] = []
  const soloSynth: SpeechSynthLike = {
    getVoices: () => [idVoiceChef],
    speak(u) {
      singleVoiceSpoken.push(u)
    },
    cancel() {}
  }
  const soloTts = createTts(false, soloSynth)
  assert.equal(soloTts.praise(true, true, 'solo-1', 1000), true)
  assert.equal(singleVoiceSpoken.length, 1)
  assert.equal(singleVoiceSpoken[0].voice, idVoiceChef)
  assert.equal(singleVoiceSpoken[0].pitch, 1.18)
  assert.equal(singleVoiceSpoken[0].rate, 1.08)
  soloTts.dispose()
})

test('S15.3/S15.7 normalizeSpeechText melunakkan kata kapital penuh, CHEF_CALLS 6 variasi & formatInspect berputar', () => {
  assert.equal(
    normalizeSpeechText('Kuah kaldu segar siap diracik, ketik BAKSO JUMBO!'),
    'Kuah kaldu segar siap diracik, ketik bakso jumbo!'
  )
  assert.equal(
    normalizeSpeechText('Meja penuh! Ketik BERSIH atau KELUAR ya Budi!'),
    'Meja penuh! Ketik bersih atau keluar ya Budi!'
  )
  assert.equal(
    normalizeSpeechText('Terima kasih Kak budi_sultan untuk 1x Mawar Lv.3!'),
    'Terima kasih Kak budi sultan untuk Mawar!'
  )
  assert.equal(
    normalizeSpeechText('Kak LV_MT_EC kirim 5x Mawar Lv.2!'),
    'Kak lv mt ec kirim 5 Mawar!'
  )
  assert.equal(CHEF_CALLS.length, 6)
  assert.equal(new Set(CHEF_CALLS).size, 6)
  assert.match(formatInspect(0), /bersih/i)
  assert.equal(formatInspect(3), formatInspect(0))
})

test('S15.7 createTts: chefSay berprioritas P2/P3, inspecting P1, synth.resume(), dan real-time ducking onSpeakingChange', () => {
  const spoken: SpeechUtteranceLike[] = []
  const duckEvents: boolean[] = []
  let resumed = 0
  const synth: SpeechSynthLike = {
    paused: true,
    getVoices: () => [{lang: 'id-ID', name: 'ID Koki'}],
    resume() {
      resumed++
      this.paused = false
    },
    speak(u) {
      spoken.push(u)
    },
    cancel() {}
  }

  const tts = createTts(false, synth, active => duckEvents.push(active))

  // 1. P3 (idle) berjalan saat antrean kosong, memulihkan synth.paused, menormalisasi kapital, dan menyalakan ducking
  assert.equal(
    tts.chefSay(true, true, {key: 's1:idle:0', text: 'Kuah kaldu segar, ketik BAKSO!', kind: 'idle'}, 1000),
    true
  )
  assert.equal(resumed, 1)
  assert.equal(spoken.length, 1)
  assert.equal(spoken[0].text, 'Kuah kaldu segar, ketik bakso!')
  assert.deepEqual(duckEvents, [true])

  // Deduplikasi key yang sama & penolakan P3 saat sedang berbicara
  assert.equal(
    tts.chefSay(true, true, {key: 's1:idle:0', text: 'Kuah kaldu segar, ketik BAKSO!', kind: 'idle'}, 20000),
    false
  )
  assert.equal(
    tts.chefSay(true, true, {key: 's1:idle:1', text: 'Ajakan kedua', kind: 'idle'}, 20000),
    false
  )

  // 2. P2 (serve) boleh masuk 1 slot antrean di belakang ucapan yang sedang berjalan (queue kosong)
  assert.equal(
    tts.chefSay(true, true, {key: 's1:serve:u1:0:0', text: 'Bakso PEDAS buat Rina, monggo!', kind: 'serve'}, 2000),
    true
  )
  // P2 kedua saat queue sudah terisi ditolak agar tidak menumpuk saat burst
  assert.equal(
    tts.chefSay(true, true, {key: 's1:serve:u2:1:0', text: 'Bakso buat Doni, monggo!', kind: 'serve'}, 7000),
    false
  )

  // 3. P1 (inspecting) tetap diterima ke dalam antrean (MAX_QUEUE = 2)
  tts.update(true, true, undefined, undefined, false, true)

  // Transisi kalimat ke-1 -> ke-2 -> ke-3 menjaga ducking tetap true tanpa berkedip false di tengah
  spoken[0].onend?.()
  assert.equal(spoken.length, 2)
  assert.equal(spoken[1].text, 'Bakso pedas buat Rina, monggo!')
  assert.deepEqual(duckEvents, [true])

  spoken[1].onend?.()
  assert.equal(spoken.length, 3)
  assert.match(spoken[2].text, /bersih|mangkuk/i)
  assert.equal(spoken[2].text.includes('BERSIH'), false)
  assert.deepEqual(duckEvents, [true])

  // Setelah seluruh antrean selesai -> ducking otomatis mati (false)
  spoken[2].onend?.()
  assert.deepEqual(duckEvents, [true, false])

  // 4. Cooldown P2 (4,5 dtk) & P3 (14 dtk)
  assert.equal(
    tts.chefSay(true, true, {key: 's1:serve:u3:2:0', text: 'Bakso hangat buat Budi!', kind: 'serve'}, 6499),
    false
  )
  assert.equal(
    tts.chefSay(true, true, {key: 's1:serve:u3:2:0', text: 'Bakso hangat buat Budi!', kind: 'serve'}, 6500),
    true
  )
  assert.deepEqual(duckEvents, [true, false, true])

  // Jeda sesi (active=false) membatalkan ucapan sekaligus langsung mematikan ducking
  tts.update(false, true)
  assert.deepEqual(duckEvents, [true, false, true, false])

  // Uji cooldown P3 (14 dtk sejak t=1000 -> sebelum 15000 ditolak, pada 15000 diterima)
  assert.equal(
    tts.chefSay(true, true, {key: 's1:idle:2', text: 'Mampir kak!', kind: 'idle'}, 14999),
    false
  )
  assert.equal(
    tts.chefSay(true, true, {key: 's1:idle:2', text: 'Mampir kak!', kind: 'idle'}, 15000),
    true
  )
  tts.dispose()
  assert.deepEqual(duckEvents, [true, false, true, false, true, false])
})

test('S06 mode neural-edge memutar ttsClip MP3 berurutan, hormat previewMuted/jeda, dan memicu ducking', () => {
  type FakeAudio = {
    src: string
    volume: number
    paused: boolean
    onended: (() => void) | null
    onerror: (() => void) | null
    play(): Promise<void>
    pause(): void
  }
  const audios: FakeAudio[] = []
  const duckEvents: boolean[] = []

  const createAudio = (src: string): FakeAudio => {
    const el: FakeAudio = {
      src,
      volume: 1,
      paused: true,
      onended: null,
      onerror: null,
      async play() {
        el.paused = false
      },
      pause() {
        el.paused = true
      }
    }
    audios.push(el)
    return el
  }

  const tts = createTts(true, undefined, active => duckEvents.push(active), createAudio)

  // Saat pratinjau bisu -> tidak memutar klip
  tts.playClip(true, true, {id: 'c1', url: '/tts/11111111-1111-1111-1111-111111111111.mp3', role: 'chef'})
  assert.equal(audios.length, 0)

  // Buka suara pratinjau -> klip 1 diputar & ducking aktif
  tts.setPreviewMuted(false)
  tts.playClip(true, true, {id: 'c1', url: '/tts/11111111-1111-1111-1111-111111111111.mp3', role: 'chef'})
  assert.equal(audios.length, 1)
  assert.equal(audios[0].paused, false)
  assert.deepEqual(duckEvents, [true])

  // ID klip sama tidak diulang
  tts.playClip(true, true, {id: 'c1', url: '/tts/11111111-1111-1111-1111-111111111111.mp3', role: 'chef'})
  assert.equal(audios.length, 1)

  // Klip ke-2 masuk antrean non-potong sampai klip 1 selesai
  tts.playClip(true, true, {id: 'c2', url: '/tts/22222222-2222-2222-2222-222222222222.mp3', role: 'customer'})
  assert.equal(audios.length, 1)

  audios[0].onended?.()
  assert.equal(audios.length, 2)
  assert.deepEqual(duckEvents, [true])

  audios[1].onended?.()
  assert.deepEqual(duckEvents, [true, false])

  // Jeda (active=false) membatalkan pemutaran & mematikan ducking
  tts.playClip(true, true, {id: 'c3', url: '/tts/33333333-3333-3333-3333-333333333333.mp3', role: 'chef'})
  assert.equal(audios.length, 3)
  assert.deepEqual(duckEvents, [true, false, true])
  tts.playClip(false, true)
  assert.equal(audios[2].paused, true)
  assert.deepEqual(duckEvents, [true, false, true, false])
  tts.dispose()
})

test('S06 acceptSnapshot menerima ttsClip baru pada seq sama dan tetap menolak duplikat/seq lama', async () => {
  const {acceptSnapshot} = await import('../packages/client/index.ts')
  const base = {sessionId: 's1', seq: 3}
  assert.equal(acceptSnapshot(base, {sessionId: 's1', seq: 3}), false)
  assert.equal(acceptSnapshot(base, {sessionId: 's1', seq: 2, ttsClip: {id: 'c1', url: '/tts/c1.mp3', role: 'chef'}}), false)
  assert.equal(acceptSnapshot(base, {sessionId: 's1', seq: 3, ttsClip: {id: 'c1', url: '/tts/c1.mp3', role: 'chef'}}), true)
  const withClip = {sessionId: 's1', seq: 3, ttsClip: {id: 'c1', url: '/tts/c1.mp3', role: 'chef' as const}}
  assert.equal(acceptSnapshot(withClip, {sessionId: 's1', seq: 3, ttsClip: {id: 'c1', url: '/tts/c1.mp3', role: 'chef'}}), false)
  assert.equal(acceptSnapshot(withClip, {sessionId: 's1', seq: 3, ttsClip: {id: 'c2', url: '/tts/c2.mp3', role: 'customer'}}), true)
})

test('S06 playClip menghormati ownerDisplayId pada layar mandiri untuk mencegah comb-filtering multi-layar', () => {
  const played: string[] = []
  const tts = createTts(false, undefined, undefined, src => ({
    src,
    volume: 1,
    paused: true,
    onended: null,
    onerror: null,
    async play() {
      this.paused = false
      played.push(src)
    },
    pause() {
      this.paused = true
    }
  }))

  // Klip milik layar lain ('disp-obs') diabaikan oleh 'disp-chrome'
  tts.playClip(
    true,
    true,
    {id: 'c-other', url: '/tts/other.mp3', role: 'chef', ownerDisplayId: 'disp-obs'},
    'disp-chrome'
  )
  assert.equal(played.length, 0)

  // Klip milik layar ini ('disp-obs') diputar
  tts.playClip(
    true,
    true,
    {id: 'c-mine', url: '/tts/mine.mp3', role: 'chef', ownerDisplayId: 'disp-obs'},
    'disp-obs'
  )
  assert.equal(played.length, 1)
  assert.equal(played[0], '/tts/mine.mp3')
  tts.dispose()
})

test('TTS browser melaporkan mulai dan selesai dengan ID ucapan yang sama',()=>{
  const utterances:SpeechUtteranceLike[]=[]
  const synth:SpeechSynthLike={getVoices:()=>[],speak:u=>utterances.push(u),cancel(){}}
  const stages:string[]=[]
  const tts=createTts(false,synth,undefined,undefined,undefined,event=>stages.push(event.utteranceId+':'+event.stage))
  const update=(id:number)=>tts.update(true,true,undefined,undefined,false,false,{id,text:'Bakso siap'},'session')
  update(1)
  const first=utterances[0]
  first.onstart?.()
  first.onstart?.()
  first.onend?.()
  update(2)
  utterances[1].onstart?.()
  tts.update(false,false)
  utterances[1].onend?.()
  assert.deepEqual(stages,['session-1:playback_started','session-1:playback_finished','session-2:playback_started'])
  tts.dispose()
})

test('TTS browser memutar announcement server VoiceRule tanpa meminta MP3',()=>{
  const utterances:SpeechUtteranceLike[]=[]
  const synth:SpeechSynthLike={getVoices:()=>[],speak:u=>utterances.push(u),cancel(){}}
  const stages:string[]=[]
  const tts=createTts(false,synth,undefined,undefined,undefined,event=>stages.push(event.utteranceId+':'+event.stage))
  tts.playClip(true,true,{id:'voice-rule-1',url:'',role:'chef',text:'Halo Budi, selamat datang lagi!',engine:'browser',utteranceId:'voice-rule-1'})
  assert.equal(utterances.length,1)
  assert.equal(utterances[0].text,'Halo Budi, selamat datang lagi!')
  utterances[0].onstart?.()
  utterances[0].onend?.()
  assert.deepEqual(stages,['voice-rule-1:playback_started','voice-rule-1:playback_finished'])
  tts.dispose()
})

test('TTS melaporkan kegagalan autoplay klip dengan ID ucapan',async()=>{
  const reports:{utteranceId:string;stage:string;reason?:string}[]=[]
  const tts=createTts(false,undefined,undefined,src=>({src,volume:1,paused:true,
    play:()=>Promise.reject(new Error('NotAllowedError')),pause(){},onplaying:null,onended:null,onerror:null
  }),undefined,report=>reports.push(report))
  tts.playClip(true,true,{id:'clip-1',url:'/tts/clip.mp3',role:'chef',utteranceId:'session-1'},'display-1')
  await Promise.resolve()
  assert.deepEqual(reports,[{utteranceId:'session-1',stage:'playback_failed',reason:'play_rejected'}])
  tts.dispose()
})

test('S08 memotong dialog rutin dan membacakan teguran sekali ketika pacing V5 aktif',()=>{
  const spoken:SpeechUtteranceLike[]=[]
  let cancellations=0
  const synth:SpeechSynthLike={getVoices:()=>[],speak:u=>spoken.push(u),cancel:()=>{cancellations++}}
  const tts=createTts(false,synth)
  tts.setPaced(true)
  const dialogue={id:1,text:'Terima kasih untuk semua like!'}
  tts.update(true,true,undefined,undefined,false,false,dialogue)
  const reminder={id:'u1',username:'Rani',text:'Rani, yuk selesaikan baksonya.'}
  tts.update(true,true,undefined,reminder,false,false,dialogue)
  tts.update(true,true,undefined,reminder,false,false,dialogue)
  assert.equal(cancellations,1)
  assert.deepEqual(spoken.map(u=>u.text),[dialogue.text,reminder.text])
  tts.dispose()
})
