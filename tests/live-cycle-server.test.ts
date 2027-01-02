import test from 'node:test'
import assert from 'node:assert/strict'
import {buildServer} from '../apps/server/index.ts'

function localMinute(ms:number):string {
  const d=new Date(ms)
  const pad=(n:number)=>String(n).padStart(2,'0')
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

test('P18 API loop privat: arm menerima jadwal terbatas, menunggu slot, dan stop membatalkan', async()=>{
  let starts=0
  const app=buildServer({
    token:'live-cycle-api-token',clock:false,autoStart:true,evalChat:false,
    tunnel:{status:()=>({status:'ready',url:'https://same.example/game'}),control:()=>true},
    liveStudio:{
      async status(){return {available:true,streamStatus:0,label:'offline'}},
      async start(){starts++;return {ok:true,available:true,alreadyLive:false,streamStatus:2,detail:'live'}},
      async endStream(){return {ok:true,available:true,alreadyOffline:false,streamStatus:0,detail:'offline'}},
      async stop(){return {ok:true,status:'stopped',detail:'legacy'}}
    }
  })
  try{
    const origin=await app.listen({host:'127.0.0.1',port:0})
    const headers={authorization:'Bearer live-cycle-api-token','content-type':'application/json'}
    const plan=[
      {startAt:localMinute(Date.now()+120_000),liveMinutes:60,minimumRestMinutes:30},
      {startAt:localMinute(Date.now()+92*60_000),liveMinutes:60,minimumRestMinutes:60}
    ]
    const missingConfirm=await fetch(`${origin}/api/live-cycle/arm`,{method:'POST',headers,body:JSON.stringify({plan})})
    assert.equal(missingConfirm.status,400)
    const tunnel=await fetch(`${origin}/api/live-cycle/arm`,{method:'POST',headers:{...headers,'x-forwarded-proto':'https'},body:JSON.stringify({confirm:true,plan})})
    assert.equal(tunnel.status,403)
    const armed=await fetch(`${origin}/api/live-cycle/arm`,{method:'POST',headers,body:JSON.stringify({confirm:true,plan})})
    assert.equal(armed.status,200)
    const armedBody=await armed.json() as {liveCycle:{phase:string;round:number;total:number}}
    assert.equal(armedBody.liveCycle.phase,'scheduled')
    assert.equal(armedBody.liveCycle.round,1)
    assert.equal(armedBody.liveCycle.total,2)
    assert.equal(starts,0)
    const manualStart=await fetch(`${origin}/api/live-studio/start`,{method:'POST',headers,body:'{"confirm":true}'})
    assert.equal(manualStart.status,409)
    const legacyClose=await fetch(`${origin}/api/live-studio/stop`,{method:'POST',headers,body:'{"confirm":true}'})
    assert.equal(legacyClose.status,409)
    const stop=await fetch(`${origin}/api/live-cycle/stop`,{method:'POST',headers,body:'{"confirm":true}'})
    assert.equal(stop.status,200)
    const stopBody=await stop.json() as {liveCycle:{phase:string}}
    assert.equal(stopBody.liveCycle.phase,'stopped')
    assert.equal(starts,0)
  }finally{await app.close()}
})

test('S19.8 API mengantre saat LIVE aktif dan mengizinkan End LIVE manual tanpa mengakhiri antrean', async () => {
  let stream: 'live' | 'offline' = 'live'
  let starts = 0
  let ends = 0
  const app = buildServer({
    token: 's198-queue-token', clock: false, autoStart: true, evalChat: false,
    tunnel: {status: () => ({status: 'ready', url: 'https://same.example/game'}), control: () => true},
    liveStudio: {
      async status() { return {available: true, streamStatus: stream === 'live' ? 2 : 0, label: stream} },
      async start() { starts++; stream = 'live'; return {ok: true, available: true, alreadyLive: false, streamStatus: 2, detail: 'live'} },
      async endStream() { ends++; stream = 'offline'; return {ok: true, available: true, alreadyOffline: false, streamStatus: 0, detail: 'offline'} },
      async stop() { return {ok: true, status: 'stopped', detail: 'legacy'} }
    }
  })
  try {
    const origin = await app.listen({host: '127.0.0.1', port: 0})
    const headers = {authorization: 'Bearer s198-queue-token', 'content-type': 'application/json'}
    const plan = [
      {startAt: localMinute(Date.now() + 120_000), liveMinutes: 60, minimumRestMinutes: 30},
      {startAt: localMinute(Date.now() + 92 * 60_000), liveMinutes: 60, minimumRestMinutes: 60}
    ]
    const queued = await fetch(`${origin}/api/live-cycle/arm`, {method: 'POST', headers, body: JSON.stringify({confirm: true, plan})})
    assert.equal(queued.status, 200)
    const body = await queued.json() as {liveCycle: {phase: string}}
    assert.equal(body.liveCycle.phase, 'waiting_offline')
    assert.equal(starts, 0)
    const manualEnd = await fetch(`${origin}/api/live-studio/end`, {method: 'POST', headers, body: '{"confirm":true}'})
    assert.equal(manualEnd.status, 200)
    assert.equal(ends, 1)
    const cancelled = await fetch(`${origin}/api/live-cycle/stop`, {method: 'POST', headers, body: '{"confirm":true}'})
    assert.equal((await cancelled.json() as {liveCycle: {phase: string}}).liveCycle.phase, 'stopped')
  } finally { await app.close() }
})

test('P18 API loop menolak jumlah dan jadwal yang tidak aman', async()=>{
  const app=buildServer({
    token:'live-cycle-invalid-token',clock:false,autoStart:true,evalChat:false,
    tunnel:{status:()=>({status:'ready',url:'https://same.example/game'}),control:()=>true},
    liveStudio:{async status(){return {available:true,streamStatus:0,label:'offline'}},async start(){return {ok:true,available:true,alreadyLive:false,streamStatus:2,detail:'live'}},async endStream(){return {ok:true,available:true,alreadyOffline:false,streamStatus:0,detail:'offline'}},async stop(){return {ok:true,status:'stopped',detail:'legacy'}}}
  })
  try{
    const origin=await app.listen({host:'127.0.0.1',port:0})
    const response=await fetch(`${origin}/api/live-cycle/arm`,{method:'POST',headers:{authorization:'Bearer live-cycle-invalid-token','content-type':'application/json'},body:JSON.stringify({confirm:true,plan:[{startAt:'bad',liveMinutes:60,minimumRestMinutes:30}]})})
    assert.equal(response.status,409)
    assert.equal((await response.json() as {liveCycle:{phase:string}}).liveCycle.phase,'fault')
    const latePlan=[
      {startAt:localMinute(Date.now()+60_000),liveMinutes:60,minimumRestMinutes:30},
      {startAt:localMinute(Date.now()+8*24*60*60_000),liveMinutes:60,minimumRestMinutes:30}
    ]
    const horizon=await fetch(`${origin}/api/live-cycle/arm`,{method:'POST',headers:{authorization:'Bearer live-cycle-invalid-token','content-type':'application/json'},body:JSON.stringify({confirm:true,plan:latePlan})})
    assert.equal(horizon.status,409)
    const badSource=await fetch(`${origin}/api/live-cycle/arm`,{method:'POST',headers:{authorization:'Bearer live-cycle-invalid-token','content-type':'application/json'},body:JSON.stringify({confirm:true,plan:latePlan,source:'ftp'})})
    assert.equal(badSource.status,400)
  }finally{await app.close()}
})


test('S25 Kontrol LIVE Studio & Siklus LIVE bekerja seragam pada gameId non-warung (panjat-pinang)', async () => {
  let starts = 0
  let ends = 0
  const app = buildServer({
    gameId: 'panjat-pinang',
    token: 'panjat-live-cycle-token',
    clock: false,
    autoStart: true,
    evalChat: false,
    tunnel: {status: () => ({status: 'ready', url: 'https://panjat.example/game'}), control: () => true},
    liveStudio: {
      async status() { return {available: true, streamStatus: 0, label: 'offline'} },
      async start() { starts++; return {ok: true, available: true, alreadyLive: false, streamStatus: 2, detail: 'live'} },
      async endStream() { ends++; return {ok: true, available: true, alreadyOffline: false, streamStatus: 0, detail: 'offline'} },
      async stop() { return {ok: true, status: 'stopped', detail: 'legacy'} }
    }
  })
  try {
    const origin = await app.listen({host: '127.0.0.1', port: 0})
    const headers = {authorization: 'Bearer panjat-live-cycle-token', 'content-type': 'application/json'}
    const cycleRes = await fetch(`${origin}/api/live-cycle/status`, {method: 'POST', headers, body: '{}'})
    assert.equal(cycleRes.status, 200)
    const startRes = await fetch(`${origin}/api/live-studio/start`, {method: 'POST', headers, body: '{"confirm":true}'})
    assert.equal(startRes.status, 200)
    assert.equal(starts, 1)
    const endRes = await fetch(`${origin}/api/live-studio/end`, {method: 'POST', headers, body: '{"confirm":true}'})
    assert.equal(endRes.status, 200)
    assert.equal(ends, 1)
  } finally {
    await app.close()
  }
})


test('DRIFT-02: /api/game/switch dan /api/config ditolak (409 cycle_active) selama Siklus LIVE aktif', async () => {
  const app = buildServer({
    token: 'drift02-lock-token',
    clock: false,
    autoStart: true,
    evalChat: false,
    tunnel: {status: () => ({status: 'ready', url: 'https://same.example/game'}), control: () => true},
    liveStudio: {
      async status() { return {available: true, streamStatus: 0, label: 'offline'} },
      async start() { return {ok: true, available: true, alreadyLive: false, streamStatus: 2, detail: 'live'} },
      async endStream() { return {ok: true, available: true, alreadyOffline: false, streamStatus: 0, detail: 'offline'} },
      async stop() { return {ok: true, status: 'stopped', detail: 'legacy'} }
    }
  })
  try {
    const origin = await app.listen({host: '127.0.0.1', port: 0})
    const headers = {authorization: 'Bearer drift02-lock-token', 'content-type': 'application/json'}
    const plan = [
      {startAt: localMinute(Date.now() + 120_000), liveMinutes: 60, minimumRestMinutes: 30},
      {startAt: localMinute(Date.now() + 92 * 60_000), liveMinutes: 60, minimumRestMinutes: 60}
    ]
    const armed = await fetch(`${origin}/api/live-cycle/arm`, {method: 'POST', headers, body: JSON.stringify({confirm: true, plan})})
    assert.equal(armed.status, 200)
    const sw = await fetch(`${origin}/api/game/switch`, {method: 'POST', headers, body: JSON.stringify({gameId: 'panjat-pinang', force: true})})
    assert.equal(sw.status, 409)
    const cfg = await fetch(`${origin}/api/config`, {method: 'POST', headers, body: JSON.stringify({mode: 'simulator', preset: {}})})
    assert.equal(cfg.status, 409)
    await fetch(`${origin}/api/live-cycle/stop`, {method: 'POST', headers, body: '{"confirm":true}'})
  } finally {
    await app.close()
  }
})

test('API /api/live-cycle/arm mendukung mode rest-interval, operatingWindow, lowViewerPolicy & /api/simulate/tikfinity-frame menerima roomUser', async () => {
  const app = buildServer({
    token: 'flexible-cycle-token',
    clock: false,
    autoStart: true,
    evalChat: false,
    tunnel: {status: () => ({status: 'ready', url: 'https://same.example/game'}), control: () => true},
    liveStudio: {
      async status() { return {available: true, streamStatus: 0, label: 'offline'} },
      async start() { return {ok: true, available: true, alreadyLive: false, streamStatus: 2, detail: 'live'} },
      async endStream() { return {ok: true, available: true, alreadyOffline: false, streamStatus: 0, detail: 'offline'} },
      async stop() { return {ok: true, status: 'stopped', detail: 'legacy'} }
    }
  })
  try {
    const origin = await app.listen({host: '127.0.0.1', port: 0})
    const headers = {authorization: 'Bearer flexible-cycle-token', 'content-type': 'application/json'}

    // Tolak scheduleMode tidak dikenal
    const badMode = await fetch(`${origin}/api/live-cycle/arm`, {
      method: 'POST', headers,
      body: JSON.stringify({confirm: true, scheduleMode: 'random', plan: [{liveMinutes: 60, minimumRestMinutes: 30}]})
    })
    assert.equal(badMode.status, 400)

    // Tolak lowViewerPolicy urutan menit salah
    const badPolicy = await fetch(`${origin}/api/live-cycle/arm`, {
      method: 'POST', headers,
      body: JSON.stringify({
        confirm: true,
        scheduleMode: 'rest-interval',
        startImmediately: true,
        plan: [{liveMinutes: 60, minimumRestMinutes: 120}],
        lowViewerPolicy: {
          enabled: true,
          stages: [
            {afterMinutes: 20, minViewers: 5, enabled: true},
            {afterMinutes: 10, minViewers: 8, enabled: true},
            {afterMinutes: 30, minViewers: 10, enabled: true}
          ],
          onEndAction: 'next-after-rest'
        }
      })
    })
    assert.equal(badPolicy.status, 409)

    // Terima mode rest-interval + 1 sesi + lowViewerPolicy preset 5/10/15
    const armed = await fetch(`${origin}/api/live-cycle/arm`, {
      method: 'POST', headers,
      body: JSON.stringify({
        confirm: true,
        scheduleMode: 'rest-interval',
        startImmediately: true,
        plan: [{liveMinutes: 60, minimumRestMinutes: 120}],
        operatingWindow: {enabled: false, openTime: '08:00', closeTime: '23:00', outsideAction: 'stop'},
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
    })
    assert.equal(armed.status, 200)
    const body = await armed.json() as {liveCycle: {phase: string; scheduleMode: string; lowViewerPolicy?: {enabled: boolean}}}
    assert.equal(body.liveCycle.phase, 'scheduled')
    assert.equal(body.liveCycle.scheduleMode, 'rest-interval')
    assert.equal(body.liveCycle.lowViewerPolicy?.enabled, true)

    await fetch(`${origin}/api/live-cycle/stop`, {method: 'POST', headers, body: '{"confirm":true}'})

    // Uji injeksi roomUser di /api/simulate/tikfinity-frame
    const opRes = await fetch(`${origin}/api/operator`, {method: 'POST', headers, body: '{}'})
    const opBody = await opRes.json() as {session?: {sessionId?: string}; snapshot?: {sessionId?: string}}
    const sid = opBody.session?.sessionId ?? opBody.snapshot?.sessionId ?? ''
    if (sid) {
      const simRes = await fetch(`${origin}/api/simulate/tikfinity-frame`, {
        method: 'POST', headers,
        body: JSON.stringify({sessionId: sid, frame: {event: 'roomUser', data: {viewerCount: 4}}})
      })
      assert.equal(simRes.status, 200)
      const simBody = await simRes.json() as {result: string; viewerCount: number}
      assert.equal(simBody.result, 'accepted')
      assert.equal(simBody.viewerCount, 4)
    }
  } finally {
    await app.close()
  }
})

