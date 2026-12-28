import test, {type TestContext} from 'node:test'
import assert from 'node:assert/strict'
import {buildServer} from '../apps/server/index.ts'
import type {SessionSnapshot} from '../packages/game-sdk/index.ts'
import {invalidTikfinityRawFixtures, tikfinityRawFixtures} from './fixtures/tikfinity-raw.ts'

async function setup(t: TestContext, requestsPerSecond = 100) {
  const app = buildServer({clock:false,token:'test', requestsPerSecond})
  const url = await app.listen({host:'127.0.0.1', port:0})
  t.after(() => app.close())
  async function post(route:string, body:unknown={}, expected=200) {
    const res = await fetch(url + '/api/' + route,{
      method:'POST', body:JSON.stringify(body),
      headers:{authorization:'Bearer test', origin:url, 'content-type':'application/json'}
    })
    assert.equal(res.status, expected)
    return (await res.json() as {result:string}).result
  }
  function viewer() {
    const ws = new WebSocket(url.replace('http:','ws:') + '/ws')
    const snapshots:SessionSnapshot<unknown>[] = []
    let wake: (()=>void)|undefined
    ws.onmessage = msg => {
      snapshots.push(JSON.parse(msg.data))
      wake?.()
    }
    async function next() {
      if (!snapshots.length) await new Promise<void>(resolve => { wake = resolve })
      return snapshots.shift()!
    }
    return {next, close:()=>ws.close()}
  }
  return {viewer, post, url, app}
}

test('live TTS reaches paused viewers and survives reset', {timeout:3000}, async t => {
  const {viewer,post}=await setup(t)
  const screen=viewer()
  t.after(screen.close)
  const initial=await screen.next()
  await post('session/start')
  await screen.next()
  await post('session/pause')
  await screen.next()
  await post('live',{cooldown:0,tts:true})
  const updated=await screen.next()
  assert.equal(updated.sessionId,initial.sessionId)
  assert.equal(updated.status,'paused')
  assert.equal((updated.state as {tts:boolean}).tts,true)
  await post('session/reset')
  assert.equal(((await screen.next()).state as {tts:boolean}).tts,true)
})

test('S04 two viewers, simulation, reconnect, reset and stale input', {timeout:8000}, async t => {
  const {viewer, post} = await setup(t)
  const a = viewer(), b = viewer()
  const initial = await a.next()
  assert.equal(initial.status,'ready')
  assert.deepEqual(await b.next(),initial)
  const payload = {sessionId:initial.sessionId,event:{
    source:'simulator',id:'1',type:'COMMENT',timestamp:0,
    user:{id:'p',username:'Adi'},data:{message:'bakso'}
  }}
  await post('session/pause',{},409)
  await post('session/start')
  const running = await a.next()
  assert.equal(running.seq,1)
  assert.deepEqual(await b.next(),running)
  await post('simulate',{sessionId:initial.sessionId,event:{}},400)
  assert.equal(await post('simulate',payload),'accepted')
  const order = await a.next()
  assert.deepEqual(await b.next(),order)
  assert.match(JSON.stringify(order.state),/Adi/)
  b.close()
  await post('session/pause')
  const paused = await a.next()
  assert.equal(paused.status,'paused')
  await post('simulate',payload,409)
  const c = viewer()
  assert.deepEqual(await c.next(),paused)
  await post('session/resume')
  assert.equal(await post('simulate',payload),'duplicate')
  await post('session/reset')
  assert.equal((await a.next()).status,'running')
  const reset = await a.next()
  assert.equal(reset.seq,0)
  assert.notEqual(reset.sessionId,initial.sessionId)
  assert.equal(await post('simulate',payload,409),'stale')
  a.close()
  c.close()
})

test('raw TikFinity-shaped fixture simulation maps through production adapter and stays simulator-only', {timeout:5000}, async t=>{
  const {viewer,post}=await setup(t)
  const screen=viewer()
  t.after(screen.close)
  const initial=await screen.next()
  await post('session/start')
  await screen.next()
  const frame={event:'follow',data:{msgId:'raw-follow-1',userId:'viewer-synthetic-1',uniqueId:'PemirsaUji'}}
  assert.equal(await post('simulate/tikfinity-frame',{sessionId:initial.sessionId,frame}),'accepted')
  const accepted=await screen.next()
  assert.equal((accepted.state as {effects:{lamp:number}}).effects.lamp,10000)
  assert.equal(await post('simulate/tikfinity-frame',{sessionId:initial.sessionId,frame}),'duplicate')
  for(const {name,frame:rawFrame} of tikfinityRawFixtures){
    const result=await post('simulate/tikfinity-frame',{sessionId:initial.sessionId,frame:rawFrame})
    assert.ok(['accepted','ignored','active','duplicate'].includes(result),`${name}: mapped frame reaches shared game dispatch (${result})`)
  }
  for(const {frame:rawFrame} of invalidTikfinityRawFixtures){
    await post('simulate/tikfinity-frame',{sessionId:initial.sessionId,frame:rawFrame},400)
  }
  const liveApp=buildServer({clock:false,token:'live-test',initialMode:'tikfinity'})
  const liveUrl=await liveApp.listen({host:'127.0.0.1',port:0})
  t.after(()=>liveApp.close())
  const liveResponse=await fetch(liveUrl+'/api/simulate/tikfinity-frame',{method:'POST',body:JSON.stringify({sessionId:initial.sessionId,frame}),headers:{authorization:'Bearer live-test',origin:liveUrl,'content-type':'application/json'}})
  assert.equal(liveResponse.status,409)
})

test('S04 Host, Origin, token, payload and rate checks',async t=>{
  const {url, app, post} = await setup(t,1)
  assert.equal((await fetch(url+'/health')).status,200)
  assert.equal((await fetch(url+'/ws',{headers:{origin:'https://example.org'}})).status,403)
  assert.equal((await app.inject({url:'/health',headers:{host:'example.org'}})).statusCode,403)
  assert.equal((await fetch(url+'/api/session/start',{method:'POST'})).status,401)
  await post('simulate',{},400)
  await post('session/start',{},429)
})

test('operator mengatur suara tanpa memulai ulang pesanan', {timeout:8000}, async t=>{
  const {viewer,post,url}=await setup(t)
  const a=viewer()
  const first=await a.next()
  try {
    assert.equal((await fetch(url+'/api/ambience',{method:'POST'})).status,401)
    await post('session/start')
    await a.next()
    await post('ambience',{mode:'bad',volume:42},400)
    await post('ambience',{mode:'auto',volume:101},400)
    await post('ambience',{mode:'hujan',volume:42})
    const next=await a.next()
    assert.equal(next.sessionId,first.sessionId)
    assert.equal(next.seq,2)
    assert.deepEqual((next.state as any).ambience,{mode:'hujan',volume:42,scene:'hujan'})
    await post('session/reset')
    assert.equal(((await a.next()).state as any).ambience.volume,42)
    for(const name of ['warung','hujan','angin']){
      const response=await fetch(url+'/'+name+'.mp3',{headers:{range:'bytes=0-128'}})
      assert.equal(response.status,206)
      assert.match(response.headers.get('content-type')??'',/audio\/mpeg/)
      await response.arrayBuffer()
    }
  } finally {a.close()}
})

test('multi-game registry, autoStart CLI, controlSession, /game/:gameId, dan isolasi SQLite per-gameId', {timeout:6000}, async t => {
  const {mkdtempSync, rmSync} = await import('node:fs')
  const {tmpdir} = await import('node:os')
  const {join} = await import('node:path')
  const {createGameRegistry, getGame} = await import('../games/registry.ts')

  const tempDir = mkdtempSync(join(tmpdir(), 'liveplay-multigame-'))
  const dbPath = join(tempDir, 'multi.db')

  const customRegistry = createGameRegistry([
    getGame('warung-bakso')!,
    {
      gameId: 'kafe-kopi',
      title: 'Kafe Kopi Nusantara',
      defaultPreset: {limit: 7},
      isPreset: (v): v is {limit: number} =>
        Boolean(v && typeof v === 'object' && typeof (v as {limit?: unknown}).limit === 'number'),
      isLiveRules: () => false,
      create: preset => ({
        onEvent: () => 'accepted',
        snapshot: () => ({cupLimit: (preset as {limit: number}).limit})
      })
    }
  ])

  const app1 = buildServer({clock: false, token: 'tok1', database: dbPath, autoStart: true, registry: customRegistry})
  const app2 = buildServer({clock: false, token: 'tok2', database: dbPath, gameId: 'kafe-kopi', registry: customRegistry})
  let ws1: WebSocket | undefined
  try {
    // 1. Server untuk warung-bakso dengan autoStart=true langsung berjalan ('running')
    const url1 = await app1.listen({host: '127.0.0.1', port: 0})

    const opRes1 = await fetch(url1 + '/api/operator', {
      method: 'POST',
      body: '{}',
      headers: {authorization: 'Bearer tok1', origin: url1, 'content-type': 'application/json'}
    })
    assert.equal(opRes1.status, 200)
    const op1 = (await opRes1.json()) as {gameId: string; gameTitle: string; games: {gameId: string; title: string}[]}
    assert.equal(op1.gameId, 'warung-bakso')
    assert.equal(op1.gameTitle, 'Warung Bakso Nusantara')
    assert.equal(op1.games.length, 2)

    // Cek status autoStart via WebSocket & dekorator controlSession terminal
    ws1 = new WebSocket(url1.replace('http:', 'ws:') + '/ws')
    const firstSnap = await new Promise<SessionSnapshot<unknown>>(resolve => {
      ws1!.onmessage = m => resolve(JSON.parse(m.data))
    })
    assert.equal(firstSnap.gameId, 'warung-bakso')
    assert.equal(firstSnap.status, 'running')

    const control = app1.getDecorator<(action: 'start' | 'pause' | 'resume' | 'reset') => boolean>('controlSession')
    const pausedSnapPromise = new Promise<SessionSnapshot<unknown>>(resolve => {
      ws1!.onmessage = m => resolve(JSON.parse(m.data))
    })
    assert.equal(control('pause'), true)
    assert.equal((await pausedSnapPromise).status, 'paused')
    ws1.close()
    ws1 = undefined

    // Alias route /game/:gameId mengizinkan game aktif dan menolak gameId tidak cocok/asing (404)
    const badOverlay = await fetch(url1 + '/game/game-asing')
    assert.equal(badOverlay.status, 404)

    // 2. Server kedua pada DB yang sama memakai gameId='kafe-kopi' tidak menimpa preset warung-bakso
    const url2 = await app2.listen({host: '127.0.0.1', port: 0})

    const saveKafe = await fetch(url2 + '/api/config', {
      method: 'POST',
      body: JSON.stringify({mode: 'simulator', preset: {limit: 19}}),
      headers: {authorization: 'Bearer tok2', origin: url2, 'content-type': 'application/json'}
    })
    assert.equal(saveKafe.status, 200)

    const opRes2 = await fetch(url2 + '/api/operator', {
      method: 'POST',
      body: '{}',
      headers: {authorization: 'Bearer tok2', origin: url2, 'content-type': 'application/json'}
    })
    const op2 = (await opRes2.json()) as {gameId: string; preset: {limit: number}}
    assert.equal(op2.gameId, 'kafe-kopi')
    assert.equal(op2.preset.limit, 19)

    // Preset warung-bakso di app1 tetap utuh (limit default 30, tidak tertimpa {limit: 19})
    const opRes1After = await fetch(url1 + '/api/operator', {
      method: 'POST',
      body: '{}',
      headers: {authorization: 'Bearer tok1', origin: url1, 'content-type': 'application/json'}
    })
    const op1After = (await opRes1After.json()) as {preset: {limit: number}}
    assert.equal(op1After.preset.limit, 30)
  } finally {
    ws1?.close()
    await app2.close()
    await app1.close()
    rmSync(tempDir, {recursive: true, force: true})
  }
})

test('POST /api/recording menyimpan WebM evaluasi per-gameId hanya di loopback simulator dan menolak tunnel/LIVE', {timeout:6000}, async () => {
  const {existsSync, mkdtempSync, readFileSync, rmSync} = await import('node:fs')
  const {tmpdir} = await import('node:os')
  const {join} = await import('node:path')

  const recDir = mkdtempSync(join(tmpdir(), 'liveplay-rec-test-'))
  const app = buildServer({clock: false, token: 'rec-secret', recordingsDir: recDir})
  try {
    const url = await app.listen({host: '127.0.0.1', port: 0})
    const validWebm = Buffer.concat([Buffer.from([0x1a, 0x45, 0xdf, 0xa3]), Buffer.alloc(64, 0x42)])

    // 1. Tanpa token -> 401
    const noAuth = await fetch(url + '/api/recording', {
      method: 'POST',
      headers: {origin: url, 'content-type': 'video/webm'},
      body: validWebm
    })
    assert.equal(noAuth.status, 401)

    // 2. Melalui header tunnel HTTPS -> 403
    const viaTunnel = await fetch(url + '/api/recording', {
      method: 'POST',
      headers: {
        authorization: 'Bearer rec-secret',
        'x-forwarded-proto': 'https',
        origin: url.replace('http:', 'https:'),
        'content-type': 'video/webm'
      },
      body: validWebm
    })
    assert.equal(viaTunnel.status, 403)
    const forwarded = await fetch(url + '/api/recording', {
      method: 'POST', headers: {authorization:'Bearer rec-secret', origin:url,
        'x-forwarded-proto':'https', 'content-type':'video/webm'}, body:validWebm
    })
    assert.equal(forwarded.status,403)

    // 3. Payload bukan WebM -> 400
    const badMagic = await fetch(url + '/api/recording', {
      method: 'POST',
      headers: {authorization: 'Bearer rec-secret', origin: url, 'content-type': 'video/webm'},
      body: Buffer.from('not-a-valid-webm-binary-payload-at-all')
    })
    assert.equal(badMagic.status, 400)

    // 4. WebM valid pada mode simulator -> 200 & tersimpan di recordings/warung-bakso/latest-eval.webm
    const okRes = await fetch(url + '/api/recording', {
      method: 'POST',
      headers: {authorization: 'Bearer rec-secret', origin: url, 'content-type': 'video/webm'},
      body: validWebm
    })
    assert.equal(okRes.status, 200)
    const okJson = (await okRes.json()) as {result: string; path: string; bytes: number}
    assert.equal(okJson.result, 'accepted')
    assert.equal(okJson.path, 'recordings/warung-bakso/latest-eval.webm')
    assert.equal(okJson.bytes, validWebm.length)
    const savedFile = join(recDir, 'warung-bakso', 'latest-eval.webm')
    assert.equal(existsSync(savedFile), true)
    assert.equal(readFileSync(savedFile).equals(validWebm), true)

    // 5. Saat mode diganti ke tikfinity -> ditolak 409 demi privasi penonton LIVE
    const opRes = await fetch(url + '/api/operator', {
      method: 'POST',
      headers: {authorization: 'Bearer rec-secret', origin: url, 'content-type': 'application/json'},
      body: '{}'
    })
    const {preset} = (await opRes.json()) as {preset: unknown}
    const cfgRes = await fetch(url + '/api/config', {
      method: 'POST',
      headers: {authorization: 'Bearer rec-secret', origin: url, 'content-type': 'application/json'},
      body: JSON.stringify({mode: 'tikfinity', preset})
    })
    assert.equal(cfgRes.status, 200)

    const liveBlocked = await fetch(url + '/api/recording', {
      method: 'POST',
      headers: {authorization: 'Bearer rec-secret', origin: url, 'content-type': 'video/webm'},
      body: validWebm
    })
    assert.equal(liveBlocked.status, 409)
  } finally {
    await app.close()
    rmSync(recDir, {recursive: true, force: true})
  }
})

test('GET /tts/:id.mp3 menyajikan klip neural MP3 melalui localhost & tunnel dan POST /api/live menerima ttsEngine', {timeout:6000}, async t => {
  const {randomUUID} = await import('node:crypto')
  const clipId = randomUUID()
  const mockMp3 = Buffer.from([0x49, 0x44, 0x33, 0x03, 0x00, 0x00, 0x00, 0x00, 0x00, 0x00])
  const app = buildServer({
    clock: false,
    token: 'tts-secret',
    ttsProvider: {
      id: 'mock-edge',
      async synthesize() {
        return mockMp3
      }
    }
  })
  const url = await app.listen({host: '127.0.0.1', port: 0})
  t.after(() => app.close())

  // 1. Aktifkan TTS + ttsEngine='neural-edge' via POST /api/live tanpa reset sesi
  const liveRes = await fetch(url + '/api/live', {
    method: 'POST',
    headers: {authorization: 'Bearer tts-secret', origin: url, 'content-type': 'application/json'},
    body: JSON.stringify({cooldown: 0, tts: true, ttsEngine: 'neural-edge'})
  })
  assert.equal(liveRes.status, 200)

  // 2. Uji route GET /tts/:id.mp3 -> 404 untuk ID asing / format tidak valid
  const missing = await fetch(url + `/tts/${clipId}.mp3`)
  assert.equal(missing.status, 404)
  const badId = await fetch(url + '/tts/not-a-uuid.mp3')
  assert.equal(badId.status, 404)

  // 3. Setelah sesi dimulai dan event FOLLOW dikirim, server menyintesis klip dan menyajikannya via /tts/:id.mp3 (termasuk lewat tunnel HTTPS)
  await fetch(url + '/api/session/start', {
    method: 'POST',
    headers: {authorization: 'Bearer tts-secret', origin: url, 'content-type': 'application/json'},
    body: '{}'
  })
  const opRes = await fetch(url + '/api/operator', {
    method: 'POST',
    headers: {authorization: 'Bearer tts-secret', origin: url, 'content-type': 'application/json'},
    body: '{}'
  })
  const {sessionId} = (await opRes.json()) as {sessionId: string}

  const ws = new WebSocket(url.replace('http:', 'ws:') + '/ws')
  t.after(() => ws.close())
  const clipPromise = new Promise<string>(resolve => {
    ws.onmessage = m => {
      const msg = JSON.parse(m.data) as {ttsClip?: {url: string}}
      if (msg.ttsClip?.url) resolve(msg.ttsClip.url)
    }
  })

  await fetch(url + '/api/simulate', {
    method: 'POST',
    headers: {authorization: 'Bearer tts-secret', origin: url, 'content-type': 'application/json'},
    body: JSON.stringify({
      sessionId,
      event: {id: 'f-tts-1', source: 'simulator', timestamp: 1, user: {id: 'u1', username: 'Budi'}, type: 'FOLLOW', data: {}}
    })
  })

  const clipUrl = await clipPromise
  const localClip = await fetch(url + clipUrl)
  assert.equal(localClip.status, 200)
  assert.match(localClip.headers.get('content-type') ?? '', /audio\/mpeg/)
  assert.equal(Buffer.from(await localClip.arrayBuffer()).equals(mockMp3), true)

  // Simulasi akses dari Cloudflare Tunnel (x-forwarded-proto: https) wajib diizinkan
  const tunnelClip = await app.inject({
    url: clipUrl,
    headers: {host: 'demo.trycloudflare.com', 'x-forwarded-proto': 'https'}
  })
  assert.equal(tunnelClip.statusCode, 200)
  assert.match(String(tunnelClip.headers['content-type'] ?? ''), /audio\/mpeg/)

  // 4. Bila ada >= 2 layar 'game' aktif melapor ke /api/display, server menetapkan satu ownerDisplayId tunggal
  for (const id of ['disp-chrome', 'disp-obs']) {
    for (const frames of [1, 30]) {
      const rep = await fetch(url + '/api/display', {
        method: 'POST',
        headers: {origin: url, 'content-type': 'application/json'},
        body: JSON.stringify({sessionId, displayId: id, kind: 'game', frames, hidden: false, connected: true})
      })
      assert.equal(rep.status, 204)
    }
  }
  const secondClipPromise = new Promise<{url: string; ownerDisplayId?: string}>(resolve => {
    ws.onmessage = m => {
      const msg = JSON.parse(m.data) as {ttsClip?: {url: string; ownerDisplayId?: string}}
      if (msg.ttsClip?.url && msg.ttsClip.url !== clipUrl) resolve(msg.ttsClip)
    }
  })
  await fetch(url + '/api/simulate', {
    method: 'POST',
    headers: {authorization: 'Bearer tts-secret', origin: url, 'content-type': 'application/json'},
    body: JSON.stringify({
      sessionId,
      event: {id: 'f-tts-2', source: 'simulator', timestamp: 2, user: {id: 'u2', username: 'Siti'}, type: 'SHARE', data: {}}
    })
  })
  const secondClip = await secondClipPromise
  assert.ok(secondClip.ownerDisplayId === 'disp-obs' || secondClip.ownerDisplayId === 'disp-chrome')
})

test('POST /api/operator menyertakan status tunnel dan POST /api/tunnel mengontrol tunnel secara aman', async () => {
  let tunnelState: {status: 'off' | 'connecting' | 'ready' | 'error'; url?: string; error?: string} = {status: 'off'}
  const app = buildServer({
    clock: false,
    token: 'tunnel-secret',
    tunnel: {
      status: () => tunnelState,
      control: action => {
        if (action === 'start') {
          tunnelState = {status: 'ready', url: 'https://demo-live.trycloudflare.com/game'}
          return true
        }
        tunnelState = {status: 'off'}
        return true
      }
    }
  })
  try {
    const url = await app.listen({host: '127.0.0.1', port: 0})

    // 1. POST /api/operator awal -> tunnel off
    const op1 = await fetch(url + '/api/operator', {
      method: 'POST',
      headers: {authorization: 'Bearer tunnel-secret', origin: url, 'content-type': 'application/json'},
      body: '{}'
    })
    assert.equal(op1.status, 200)
    assert.deepEqual(((await op1.json()) as {tunnel?: unknown}).tunnel, {status: 'off'})

    // 2. POST /api/tunnel tanpa token -> 401; via proxy HTTPS -> 403
    const unauth = await fetch(url + '/api/tunnel', {
      method: 'POST',
      headers: {origin: url, 'content-type': 'application/json'},
      body: JSON.stringify({action: 'start'})
    })
    assert.equal(unauth.status, 401)
    const viaProxy = await fetch(url + '/api/tunnel', {
      method: 'POST',
      headers: {
        authorization: 'Bearer tunnel-secret',
        origin: 'https://demo-live.trycloudflare.com',
        host: 'demo-live.trycloudflare.com',
        'x-forwarded-proto': 'https',
        'content-type': 'application/json'
      },
      body: JSON.stringify({action: 'start'})
    })
    assert.equal(viaProxy.status, 403)

    // 3. POST /api/tunnel start -> 200 dan /api/operator mengembalikan URL tunnel aktif
    const startRes = await fetch(url + '/api/tunnel', {
      method: 'POST',
      headers: {authorization: 'Bearer tunnel-secret', origin: url, 'content-type': 'application/json'},
      body: JSON.stringify({action: 'start'})
    })
    assert.equal(startRes.status, 200)
    const startBody = (await startRes.json()) as {result: string; tunnel?: {status: string; url?: string}}
    assert.equal(startBody.result, 'accepted')
    assert.equal(startBody.tunnel?.status, 'ready')
    assert.equal(startBody.tunnel?.url, 'https://demo-live.trycloudflare.com/game')

    const op2 = await fetch(url + '/api/operator', {
      method: 'POST',
      headers: {authorization: 'Bearer tunnel-secret', origin: url, 'content-type': 'application/json'},
      body: '{}'
    })
    assert.deepEqual(((await op2.json()) as {tunnel?: unknown}).tunnel, {
      status: 'ready',
      url: 'https://demo-live.trycloudflare.com/game'
    })
  } finally {
    await app.close()
  }
})

test('POST /api/eval-chat mengembalikan ringkasan kata kunci anonim lokal dan menolak tunnel HTTPS', async () => {
  const app = buildServer({clock: false, token: 'eval-secret', autoStart: true})
  try {
    const url = await app.listen({host: '127.0.0.1', port: 0})
    const opRes = await fetch(url + '/api/operator', {
      method: 'POST',
      headers: {authorization: 'Bearer eval-secret', origin: url, 'content-type': 'application/json'},
      body: '{}'
    })
    const {sessionId} = (await opRes.json()) as {sessionId: string}

    await fetch(url + '/api/simulate', {
      method: 'POST',
      headers: {authorization: 'Bearer eval-secret', origin: url, 'content-type': 'application/json'},
      body: JSON.stringify({
        sessionId,
        event: {id: 'e-1', source: 'simulator', timestamp: 1, user: {id: 'u1', username: 'RahasiaNama'}, type: 'COMMENT', data: {message: 'es teh manis dingin'}}
      })
    })

    // Ditolak jika melalui tunnel HTTPS
    const proxyRes = await fetch(url + '/api/eval-chat', {
      method: 'POST',
      headers: {
        authorization: 'Bearer eval-secret',
        origin: 'https://demo.trycloudflare.com',
        host: 'demo.trycloudflare.com',
        'x-forwarded-proto': 'https',
        'content-type': 'application/json'
      },
      body: '{}'
    })
    assert.equal(proxyRes.status, 403)

    // Diizinkan di loopback dengan token valid dan bebas identitas penonton
    const okRes = await fetch(url + '/api/eval-chat', {
      method: 'POST',
      headers: {authorization: 'Bearer eval-secret', origin: url, 'content-type': 'application/json'},
      body: '{}'
    })
    assert.equal(okRes.status, 200)
    const raw = await okRes.text()
    assert.equal(raw.includes('RahasiaNama'), false)
    const body = JSON.parse(raw) as {result: string; totals: {other: number}; topOtherTerms: {term: string; count: number}[]}
    assert.equal(body.result, 'accepted')
    assert.equal(body.totals.other, 1)
    assert.ok(body.topOtherTerms.some(t => t.term === 'teh' && t.count === 1))
  } finally {
    await app.close()
  }
})
