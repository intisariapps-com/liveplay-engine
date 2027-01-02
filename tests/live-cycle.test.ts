import test from 'node:test'
import assert from 'node:assert/strict'
import {createLiveCycle, isValidLiveCyclePlan, type LiveCyclePlan} from '../apps/server/live-cycle.ts'

type Phase = 'open' | 'closing' | 'closed'

function localMinute(ms:number):string {
  const d=new Date(ms)
  const pad=(n:number)=>String(n).padStart(2,'0')
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function rig() {
  let phase: Phase = 'open'
  let gameStatus: 'ready' | 'running' | 'paused' = 'ready'
  let sessionId = 'game-1'
  let stream: 'offline' | 'live' | 'paused' | 'unknown' = 'offline'
  let streamSequence: Array<'offline' | 'live' | 'paused' | 'unknown'> = []
  let tunnelUrl = 'https://same.example/game'
  let starts = 0
  let ends = 0
  let resets = 0
  let durations: number[] = []
  let now = 0
  const timers = new Map<number, () => void>()
  let timerId = 0
  const controller = createLiveCycle({
    getGame: () => ({status: gameStatus, sessionId, livePhase: phase}),
    resetGame: () => { resets++; sessionId = `game-${resets + 1}`; gameStatus = 'ready'; phase = 'open'; return true },
    configureGame: minutes => { durations.push(minutes); return true },
    startGame: () => { gameStatus = 'running'; return true },
    getTunnel: () => ({status: 'ready', url: tunnelUrl}),
    getStreamStatus: async () => ({label: streamSequence.shift() ?? stream}),
    startLive: async () => { starts++; stream = 'live'; return {ok: true, streamStatus: 2, detail: 'live'} },
    endLive: async () => { ends++; stream = 'offline'; return {ok: true, streamStatus: 0, detail: 'offline'} },
    now: () => now,
    setTimer: callback => { const id = ++timerId; timers.set(id, callback); return id },
    clearTimer: id => { timers.delete(id as number) }
  })
  return {
    controller,
    update: (next: {phase?: Phase; status?: 'ready' | 'running' | 'paused'; tunnel?: string}) => {
      if (next.phase) phase = next.phase
      if (next.status) gameStatus = next.status
      if (next.tunnel) tunnelUrl = next.tunnel
      controller.observe({status: gameStatus, sessionId, livePhase: phase})
    },
    advance: async (ms: number) => {
      now += ms
      const callbacks = [...timers.values()]
      timers.clear()
      for (const callback of callbacks) callback()
      await new Promise(resolve => setImmediate(resolve))
    },
    counts: () => ({starts, ends, resets, durations, pending: timers.size}),
    setStream: (value: 'offline' | 'live' | 'paused' | 'unknown') => { stream = value },
    setStreamSequence: (values: Array<'offline' | 'live' | 'paused' | 'unknown'>) => { streamSequence = [...values] }
  }
}

const twoRounds: LiveCyclePlan = [
  {startAt: localMinute(60_000), liveMinutes: 60, minimumRestMinutes: 30},
  {startAt: localMinute(91 * 60_000), liveMinutes: 60, minimumRestMinutes: 60}
]

test('P18 Fase 2 plan membatasi jumlah sesi dan nilai menit', () => {
  assert.equal(isValidLiveCyclePlan(twoRounds), true)
  assert.equal(isValidLiveCyclePlan([{startAt:twoRounds[0].startAt,liveMinutes:0,minimumRestMinutes:1},{...twoRounds[1]}]), false)
  assert.equal(isValidLiveCyclePlan(Array.from({length:13},(_,i)=>({startAt:localMinute((i+1)*60_000),liveMinutes:60,minimumRestMinutes:30}))), false)
  assert.equal(isValidLiveCyclePlan([{...twoRounds[0],minimumRestMinutes:30.5},{...twoRounds[1]}]), false)
  assert.equal(isValidLiveCyclePlan([{...twoRounds[0]},{...twoRounds[1],startAt:localMinute(90*60_000)}]), false)
})

test('S19.8 antrean LIVE menunggu dua pembacaan offline dan tidak menyentuh sesi aktif', async () => {
  const r = rig()
  r.setStream('live')
  const queued = await r.controller.arm(twoRounds)
  assert.equal(queued.phase, 'waiting_offline')
  assert.deepEqual(r.counts(), {starts: 0, ends: 0, resets: 0, durations: [], pending: 1})

  r.setStream('offline')
  await r.advance(3_000)
  assert.equal(r.controller.status().phase, 'waiting_offline', 'satu hasil offline belum cukup')
  assert.equal(r.counts().resets, 0)
  await r.advance(3_000)
  assert.equal(r.controller.status().phase, 'scheduled')
  assert.equal(r.counts().resets, 0)
  r.controller.stop()
})

test('S19.8 menolak antrean saat status Studio unknown atau paused', async () => {
  for (const label of ['unknown', 'paused'] as const) {
    const r = rig()
    r.setStream(label)
    const rejected = await r.controller.arm(twoRounds)
    assert.equal(rejected.phase, 'fault', label)
    assert.match(rejected.detail, /status LIVE harus offline/i)
    assert.equal(r.counts().pending, 0)
  }
})

test('S19.8 preflight status LIVE berjalan sebelum game di-reset pada slot', async () => {
  const r = rig()
  await r.controller.arm(twoRounds)
  r.setStream('live')
  await r.advance(60_000)
  assert.equal(r.controller.status().phase, 'fault')
  assert.equal(r.counts().resets, 0)
  assert.equal(r.counts().starts, 0)
})

test('S19.8 pemeriksaan kedua mencegah Start LIVE jika Studio berubah saat game disiapkan', async () => {
  const r = rig()
  await r.controller.arm(twoRounds)
  r.setStreamSequence(['offline', 'live'])
  await r.advance(60_000)
  assert.equal(r.controller.status().phase, 'fault')
  assert.equal(r.counts().resets, 1, 'game sudah disiapkan setelah preflight offline pertama')
  assert.equal(r.counts().starts, 0, 'perintah Start LIVE tidak dikirim setelah perubahan status')
})

test('S19.8 antrean tidak melanjutkan jika pembacaan offline kedua datang setelah horizon 7 hari', async () => {
  const r = rig()
  r.setStream('live')
  await r.controller.arm([{liveMinutes: 60, minimumRestMinutes: 30}], {scheduleMode: 'rest-interval', startImmediately: true})
  r.setStream('offline')
  await r.advance(3_000)
  await r.advance(7 * 24 * 60 * 60_000 - 3_000)
  assert.equal(r.controller.status().phase, 'fault')
  assert.match(r.controller.status().detail, /7 hari/i)
  assert.equal(r.counts().resets, 0)
  assert.equal(r.counts().starts, 0)
})

test('P18 Fase 3 menunggu jam slot, mengikuti closing, jeda minimum dan mulai sesi berikutnya di slotnya', async () => {
  const r = rig()
  const armed = await r.controller.arm(twoRounds)
  assert.equal(armed.phase, 'scheduled')
  assert.equal(armed.round, 1)
  assert.deepEqual(r.counts(), {starts: 0, ends: 0, resets: 0, durations: [], pending: 1})
  assert.equal((await r.controller.arm([{...twoRounds[0]}])).phase,'scheduled')
  assert.equal(r.counts().pending,1)

  await r.advance(60_000)
  assert.equal(r.controller.status().phase, 'live')
  assert.deepEqual(r.counts(), {starts: 1, ends: 0, resets: 1, durations: [60], pending: 0})

  r.update({phase: 'closing'})
  assert.equal(r.controller.status().phase, 'closing')
  r.update({phase: 'closed'})
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(r.controller.status().phase, 'scheduled')
  assert.equal(r.counts().ends, 1)

  await r.advance(90 * 60_000)
  assert.equal(r.controller.status().phase, 'live')
  assert.equal(r.controller.status().round, 2)
  assert.deepEqual(r.counts(), {starts: 2, ends: 1, resets: 2, durations: [60, 60], pending: 0})

  r.update({phase: 'closing'})
  r.update({phase: 'closed'})
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(r.controller.status().phase, 'completed')
  assert.equal(r.counts().ends, 2)
})

test('P18 tidak start saat status LIVE unknown dan tunnel berubah', async () => {
  const unknown = rig()
  unknown.setStream('unknown')
  assert.equal((await unknown.controller.arm(twoRounds)).phase, 'fault')
  assert.equal(unknown.counts().starts, 0)

  const changed = rig()
  await changed.controller.arm(twoRounds)
  await changed.advance(60_000)
  assert.equal(changed.controller.status().phase, 'live')
  changed.update({phase: 'closing'})
  changed.update({phase: 'closed'})
  await new Promise(resolve => setImmediate(resolve))
  changed.update({tunnel: 'https://different.example/game'})
  await changed.advance(90 * 60_000)
  assert.equal(changed.controller.status().phase, 'fault')
  assert.equal(changed.counts().starts, 1)
})

test('P18 melewati slot berikut yang terlewat saat sesi LIVE sebelumnya berjalan terlalu lama',async()=>{
  const r=rig()
  await r.controller.arm(twoRounds)
  await r.advance(60_000)
  r.update({phase:'closing'})
  await r.advance(92*60_000)
  r.update({phase:'closed'})
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(r.controller.status().phase,'fault')
  assert.equal(r.counts().starts,1)
  assert.equal(r.counts().ends,1)
})

test('P18 menghormati jeda minimum bila LIVE berakhir beberapa detik setelah slot rencana',async()=>{
  const r=rig()
  await r.controller.arm(twoRounds)
  await r.advance(60_000)
  await r.advance(60*60_000+10_000)
  r.update({phase:'closing'})
  r.update({phase:'closed'})
  await new Promise(resolve=>setImmediate(resolve))
  assert.equal(r.controller.status().phase,'scheduled')
  assert.equal(r.controller.status().remainingMs,30*60_000)
  assert.equal(r.counts().ends,1)
  assert.equal(r.counts().starts,1)
})

test('P18 stop-loop pada jadwal membatalkan start berikutnya; stop saat LIVE menunggu closing aman', async () => {
  const r = rig()
  await r.controller.arm(twoRounds)
  assert.equal(r.controller.stop().phase, 'stopped')
  await r.advance(60_000)
  assert.equal(r.counts().starts, 0)

  const scheduled = rig()
  await scheduled.controller.arm(twoRounds)
  await scheduled.advance(60_000)
  scheduled.update({phase: 'closing'})
  scheduled.update({phase: 'closed'})
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(scheduled.controller.status().phase, 'scheduled')
  assert.equal(scheduled.controller.stop().phase, 'stopped')
  await scheduled.advance(90 * 60_000)
  assert.equal(scheduled.counts().starts, 1)

  const live = rig()
  await live.controller.arm(twoRounds)
  await live.advance(60_000)
  assert.equal(live.controller.stop().stopAfterRound, true)
  live.update({phase: 'closing'})
  live.update({phase: 'closed'})
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(live.controller.status().phase, 'stopped')
  assert.equal(live.counts().ends, 1)
})

test('S20 mode local-https dapat arm dan mulai sesi tanpa tunnel ready', async () => {
  let stream: 'offline' | 'live' = 'offline'
  let sessionId = 'local-1'
  let status: 'ready' | 'running' = 'ready'
  let starts = 0
  let now = 0
  const timers = new Map<number, () => void>()
  let timerId = 0
  const controller = createLiveCycle({
    getGame: () => ({status, sessionId, livePhase: 'open'}),
    resetGame: () => { sessionId = 'local-2'; status = 'ready'; return true },
    configureGame: () => true,
    startGame: () => { status = 'running'; return true },
    getTunnel: () => ({status: 'off'}),
    getLocalHttps: () => ({enabled: true, url: 'https://127.0.0.1:3210/game.html'}),
    getStreamStatus: async () => ({label: stream}),
    startLive: async () => { starts++; stream = 'live'; return {ok: true, streamStatus: 2, detail: 'live'} },
    endLive: async () => { stream = 'offline'; return {ok: true, streamStatus: 0, detail: 'offline'} },
    now: () => now,
    setTimer: cb => { const id = ++timerId; timers.set(id, cb); return id },
    clearTimer: id => { timers.delete(id as number) }
  })
  const armed = await controller.arm(twoRounds, {source: 'local-https'})
  assert.equal(armed.phase, 'scheduled')
  assert.equal(armed.source, 'local-https')
  now += 60_000
  for (const cb of [...timers.values()]) cb()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(controller.status().phase, 'live')
  assert.equal(starts, 1)
})

test('S20 mode local-https menolak arm ketika HTTPS lokal belum aktif', async () => {
  const controller = createLiveCycle({
    getGame: () => ({status: 'ready', sessionId: 'local-1', livePhase: 'open'}),
    resetGame: () => true,
    configureGame: () => true,
    startGame: () => true,
    getTunnel: () => ({status: 'ready', url: 'https://same.example/game'}),
    getLocalHttps: () => ({enabled: false}),
    getStreamStatus: async () => ({label: 'offline'}),
    startLive: async () => ({ok: true, streamStatus: 2, detail: 'live'}),
    endLive: async () => ({ok: true, streamStatus: 0, detail: 'offline'}),
    now: () => 0,
    setTimer: () => 1,
    clearTimer: () => {}
  })
  const rejected = await controller.arm(twoRounds, {source: 'local-https'})
  assert.equal(rejected.phase, 'fault')
  assert.match(rejected.detail, /HTTPS lokal/i)
})

test('Tahap 4: rotasi jadwal Siklus LIVE multi-game beda gameId menjalankan switchGame -> configureGame -> startGame -> startLive', async () => {
  const multiPlan = [
    {startAt: twoRounds[0].startAt, liveMinutes: 60, minimumRestMinutes: 30, gameId: 'warung-bakso'},
    {startAt: twoRounds[1].startAt, liveMinutes: 45, minimumRestMinutes: 30, gameId: 'panjat-pinang'}
  ]
  assert.equal(isValidLiveCyclePlan(multiPlan), true)
  assert.equal(isValidLiveCyclePlan([
    {startAt: twoRounds[0].startAt, liveMinutes: 60, minimumRestMinutes: 30, gameId: 'INVALID GAME!'},
    {startAt: twoRounds[1].startAt, liveMinutes: 45, minimumRestMinutes: 30}
  ]), false)

  let now = 0
  let timerId = 0
  const timers = new Map<number, () => void>()
  let activeGameId = 'warung-bakso'
  let sessionSeq = 0
  let status: 'ready' | 'running' = 'ready'
  let livePhase: 'open' | 'closing' | 'closed' = 'open'
  let stream: 'offline' | 'live' = 'offline'
  const log: string[] = []

  const controller = createLiveCycle({
    getGame: () => ({status, sessionId: `${activeGameId}-${sessionSeq}`, livePhase, gameId: activeGameId}),
    hasGame: id => id === 'warung-bakso' || id === 'panjat-pinang',
    switchGame: id => {
      log.push(`switch:${id}`)
      activeGameId = id
      sessionSeq++
      status = 'ready'
      livePhase = 'open'
      return true
    },
    resetGame: () => { log.push('reset'); sessionSeq++; status = 'ready'; livePhase = 'open'; return true },
    configureGame: m => { log.push(`cfg:${activeGameId}:${m}`); return true },
    startGame: () => { log.push(`startGame:${activeGameId}`); status = 'running'; livePhase = 'open'; return true },
    getTunnel: () => ({status: 'ready', url: 'https://same.example/game'}),
    getStreamStatus: async () => ({label: stream}),
    startLive: async () => { log.push(`startLive:${activeGameId}`); stream = 'live'; return {ok: true, streamStatus: 2, detail: 'live'} },
    endLive: async () => { log.push(`endLive:${activeGameId}`); stream = 'offline'; return {ok: true, streamStatus: 0, detail: 'offline'} },
    now: () => now,
    setTimer: cb => { const id = ++timerId; timers.set(id, cb); return id },
    clearTimer: id => { timers.delete(id as number) }
  })

  const armed = await controller.arm(multiPlan)
  assert.equal(armed.phase, 'scheduled')
  assert.equal(armed.gameId, 'warung-bakso')

  // Slot 1: warung-bakso (sudah aktif -> tidak perlu switchGame)
  now += 60_000
  for (const cb of [...timers.values()]) cb()
  timers.clear()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(controller.status().phase, 'live')
  assert.equal(controller.status().gameId, 'warung-bakso')

  // Tutup Slot 1 -> masuk jeda -> mulai Slot 2 (panjat-pinang -> wajib switchGame!)
  livePhase = 'closing'
  controller.observe({status, sessionId: `${activeGameId}-${sessionSeq}`, livePhase, gameId: activeGameId})
  livePhase = 'closed'
  controller.observe({status, sessionId: `${activeGameId}-${sessionSeq}`, livePhase, gameId: activeGameId})
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(controller.status().phase, 'scheduled')
  assert.equal(controller.status().gameId, 'panjat-pinang')

  now += 90 * 60_000
  for (const cb of [...timers.values()]) cb()
  timers.clear()
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(controller.status().phase, 'live')
  assert.equal(controller.status().gameId, 'panjat-pinang')
  assert.ok(log.includes('switch:panjat-pinang'), `Slot 2 wajib memanggil switchGame('panjat-pinang'): ${log.join(',')}`)
  assert.ok(log.indexOf('switch:panjat-pinang') < log.indexOf('cfg:panjat-pinang:45'))
  assert.ok(log.indexOf('cfg:panjat-pinang:45') < log.indexOf('startGame:panjat-pinang'))
  assert.ok(log.indexOf('startGame:panjat-pinang') < log.indexOf('startLive:panjat-pinang'))
})

test('Mode rest-interval mendukung 1 sesi mulai langsung, jeda beberapa jam (mis. 150 mnt), dan jeda khusus saat Auto End sepi', async () => {
  const single = [{liveMinutes: 60, minimumRestMinutes: 90}]
  assert.equal(isValidLiveCyclePlan(single, {scheduleMode: 'rest-interval', startImmediately: true}), true)
  assert.equal(isValidLiveCyclePlan(single, {scheduleMode: 'fixed-clock'}), false)

  // 1 sesi mulai langsung
  const r1 = rig()
  const armed1 = await r1.controller.arm(single, {scheduleMode: 'rest-interval', startImmediately: true})
  assert.equal(armed1.phase, 'scheduled')
  assert.equal(armed1.scheduleMode, 'rest-interval')
  assert.equal(armed1.remainingMs, 5_000)
  await r1.advance(5_000)
  assert.equal(r1.controller.status().phase, 'live')
  r1.update({phase: 'closing'})
  r1.update({phase: 'closed'})
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(r1.controller.status().phase, 'completed')
  assert.equal(r1.counts().ends, 1)

  // 2 sesi jeda 150 menit (2 jam 30 menit), tapi sesi 1 diakhiri Auto End sepi dengan jeda khusus 15 menit
  const r2 = rig()
  const twoRest = [
    {liveMinutes: 60, minimumRestMinutes: 150},
    {liveMinutes: 60, minimumRestMinutes: 120}
  ]
  await r2.controller.arm(twoRest, {
    scheduleMode: 'rest-interval',
    startImmediately: true,
    lowViewerPolicy: {
      enabled: true,
      stages: [
        {afterMinutes: 5, minViewers: 5, enabled: true},
        {afterMinutes: 10, minViewers: 8, enabled: true},
        {afterMinutes: 15, minViewers: 10, enabled: true}
      ],
      onEndAction: 'next-after-rest',
      lowViewerRestMinutes: 15
    }
  })
  await r2.advance(5_000)
  assert.equal(r2.controller.status().phase, 'live')
  // Simulasikan Watchdog menandai sesi 1 berakhir karena sepi di menit 15
  await r2.advance(15 * 60_000)
  assert.equal(r2.controller.markLowViewerEnd('game-2'), true)
  r2.update({phase: 'closing'})
  r2.update({phase: 'closed'})
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(r2.controller.status().phase, 'scheduled')
  assert.equal(r2.controller.status().round, 2)
  assert.equal(r2.controller.status().remainingMs, 15 * 60_000)
})

test('Auto End LIVE saat sepi dengan onEndAction=stop-cycle menghentikan seluruh siklus setelah LIVE offline', async () => {
  const r = rig()
  await r.controller.arm([
    {liveMinutes: 60, minimumRestMinutes: 30},
    {liveMinutes: 60, minimumRestMinutes: 30}
  ], {
    scheduleMode: 'rest-interval',
    startImmediately: true,
    lowViewerPolicy: {
      enabled: true,
      stages: [
        {afterMinutes: 10, minViewers: 5, enabled: true},
        {afterMinutes: 20, minViewers: 8, enabled: true},
        {afterMinutes: 30, minViewers: 10, enabled: true}
      ],
      onEndAction: 'stop-cycle'
    }
  })
  await r.advance(5_000)
  assert.equal(r.controller.status().phase, 'live')
  assert.equal(r.controller.markLowViewerEnd('game-2'), true)
  r.update({phase: 'closing'})
  r.update({phase: 'closed'})
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(r.controller.status().phase, 'stopped')
  assert.equal(r.counts().ends, 1)
  assert.equal(r.counts().starts, 1)
})

test('operatingWindow pada mode rest-interval menahan hingga openTime (wait-open) atau berhenti aman (stop)', async () => {
  // Gunakan jam lokal 22:30 (di luar 08:00–22:00)
  const baseDate = new Date(2026, 5, 10, 22, 30, 0, 0).getTime()
  const makeAt = (initialNow: number) => {
    let now = initialNow
    let stream: 'offline' | 'live' = 'offline'
    const timers = new Map<number, () => void>()
    let timerId = 0
    const controller = createLiveCycle({
      getGame: () => ({status: 'running', sessionId: 's1', livePhase: 'open'}),
      resetGame: () => true,
      configureGame: () => true,
      startGame: () => true,
      getTunnel: () => ({status: 'ready', url: 'https://same.example/game'}),
      getStreamStatus: async () => ({label: stream}),
      startLive: async () => { stream = 'live'; return {ok: true, streamStatus: 2, detail: 'live'} },
      endLive: async () => { stream = 'offline'; return {ok: true, streamStatus: 0, detail: 'offline'} },
      now: () => now,
      setTimer: cb => { const id = ++timerId; timers.set(id, cb); return id },
      clearTimer: id => { timers.delete(id as number) }
    })
    return {controller}
  }

  // outsideAction = 'stop' -> langsung completed
  const stopRig = makeAt(baseDate)
  const stopArmed = await stopRig.controller.arm([{liveMinutes: 60, minimumRestMinutes: 30}], {
    scheduleMode: 'rest-interval',
    startImmediately: true,
    operatingWindow: {enabled: true, openTime: '08:00', closeTime: '22:00', outsideAction: 'stop'}
  })
  assert.equal(stopArmed.phase, 'completed')

  // outsideAction = 'wait-open' -> dijadwalkan besok 08:00
  const waitRig = makeAt(baseDate)
  const waitArmed = await waitRig.controller.arm([{liveMinutes: 60, minimumRestMinutes: 30}], {
    scheduleMode: 'rest-interval',
    startImmediately: true,
    operatingWindow: {enabled: true, openTime: '08:00', closeTime: '22:00', outsideAction: 'wait-open'}
  })
  assert.equal(waitArmed.phase, 'scheduled')
  assert.equal(waitArmed.startAt, '2026-06-11T08:00')
})
