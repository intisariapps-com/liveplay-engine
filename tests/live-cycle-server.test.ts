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
