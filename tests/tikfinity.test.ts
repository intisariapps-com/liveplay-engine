import assert from 'node:assert/strict'
import test from 'node:test'
import {setTimeout as wait} from 'node:timers/promises'
import Fastify from 'fastify'
import websocket from '@fastify/websocket'
import {createTikFinity, mapTikFinity} from '../packages/connectors/tikfinity/index.ts'
import {invalidTikfinityRawFixtures, tikfinityRawFixtures} from './fixtures/tikfinity-raw.ts'

const base = {userId:'99999999999999999999',msgId:'42',uniqueId:'Adi'}
const chat = {event:'chat',data:{...base,comment:'bakso'}}
test('TikFinity flat payload preserves IDs and rejects malformed frames',()=>{
  assert.deepEqual(mapTikFinity(chat,123),{
    source:'tikfinity',id:'42',timestamp:123,user:{id:base.userId,username:'Adi',followStatus:'unknown'},
    type:'COMMENT',data:{message:'bakso'}
  })
  assert.equal(mapTikFinity({event:'follow',data:base})?.type,'FOLLOW')
  assert.deepEqual(mapTikFinity({event:'share',data:base},456),{
    source:'tikfinity',id:'42',timestamp:456,user:{id:base.userId,username:'Adi'},
    type:'SHARE',data:{}
  })
  assert.deepEqual(mapTikFinity({event:'like',data:{...base,likeCount:3,totalLikeCount:100}})?.data,{count:3})
  for (const frame of [null,{}, {event:'chat',data:{}}, {event:'like',data:{...base,likeCount:-1}},
    {event:'chat',data:{...chat.data,msgId:1e19}},{event:'subscribe',data:base}]) {
    assert.equal(mapTikFinity(frame),null)
  }
})
test('only final streaks receive credit, group ID stays stable across replays',()=>{
  const gift = {...base,giftId:101,giftType:1,repeatCount:4,groupId:'99'}
  assert.equal(mapTikFinity({event:'gift',data:{...gift,repeatEnd:false}}),null)
  const final = mapTikFinity({event:'gift',data:{...gift,repeatEnd:true}})
  assert.deepEqual(final?.data,{count:4,giftId:'101',streakId:'99',final:true})
  assert.deepEqual(mapTikFinity({event:'gift',data:{...gift,msgId:'43',repeatEnd:true}})?.data,final?.data)
  assert.equal(mapTikFinity({event:'gift',data:{...gift,giftType:0}})?.type,'GIFT')
})
test('synthetic raw LIVE fixtures use the production mapper while retaining simulator isolation',()=>{
  for(const {name,frame} of tikfinityRawFixtures){
    const live=mapTikFinity(frame,1234)
    const simulated=mapTikFinity(frame,1234,'simulator')
    assert.ok(live,`${name}: LIVE fixture should map`)
    assert.ok(simulated,`${name}: simulator fixture should map`)
    assert.equal(live.source,'tikfinity',`${name}: default source remains LIVE`)
    assert.equal(simulated.source,'simulator',`${name}: simulator source is isolated`)
    assert.deepEqual({...simulated,source:live.source},live,`${name}: normalized payload is equivalent`)
  }
  for(const {name,frame} of invalidTikfinityRawFixtures){
    assert.equal(mapTikFinity(frame,1234,'simulator'),null,`${name}: invalid frame is rejected`)
  }
})
test('opt-in loopback socket reconnects and stop cancels any retry',{timeout:5000},async t=>{
  const app = Fastify()
  let connections = 0
  app.register(websocket)
  app.register(async routes=>{
    routes.get('/',{websocket:true},socket=>{
      connections++
      socket.send('bad')
      socket.send(JSON.stringify(chat))
      socket.close()
    })
  })
  const url = await app.listen({host:'127.0.0.1',port:0})
  const events:string[] = []
  const states:string[] = []
  let signal!: () => void
  const secondClose = new Promise<void>(resolve=>{ signal=resolve })
  const bridge = createTikFinity({port:Number(new URL(url).port),retryMs:20,
    onEvent:e=>events.push(e.id),onStatus:s=>{states.push(s);if(s==='retrying' && connections>=2) signal()}})
  t.after(async()=>{bridge.stop();await app.close()})
  assert.equal(connections,0)
  bridge.start()
  bridge.start()
  await secondClose
  bridge.stop()
  await wait(60)
  assert.equal(connections,2)
  assert.deepEqual(events,['42','42'])
  assert.deepEqual(states,['connecting','connected','retrying','connecting','connected','retrying','stopped'])
})

import {buildServer} from '../apps/server/index.ts'
import {defaults} from '../games/warung-bakso/preset.ts'
import {isPanjatPreset, panjatDefaults} from '../games/panjat-pinang/preset.ts'
import {readCoreConfig} from '../apps/dashboard/config.ts'
import {existsSync, mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'

test('bridge → server → overlay discards pre-reset connections and duplicate orders',{timeout:10000},async t=>{
  const upstream=Fastify()
  upstream.register(websocket)
  let count=0
  upstream.register(async routes=>{
    routes.get('/',{websocket:true},()=>{ count++ })
  })
  const url=await upstream.listen({host:'127.0.0.1',port:0})
  const logs:string[]=[]
  const server=buildServer({report:line=>logs.push(line),token:'test',clock:false,tikPort:Number(new URL(url).port)})
  const origin=await server.listen({host:'127.0.0.1',port:0})
  const overlay=new WebSocket(origin.replace('http','ws')+'/ws')
  const received:string[]=[]
  overlay.onmessage=e=>received.push(e.data)
  t.after(async()=>{overlay.close();await server.close();await upstream.close()})
  async function post(route:string,body:unknown={}){
    const res=await fetch(origin+'/api/'+route,{method:'POST',body:JSON.stringify(body),
      headers:{authorization:'Bearer test','content-type':'application/json'}})
    assert.equal(res.status,200)
  }
  async function until(check:()=>boolean){
    for(let i=0;i<350;i++){
      if(check()) return
      await wait(10)
    }
    assert.fail('Timed out waiting for test socket')
  }
  await until(()=>received.length>0)
  await post('config',{mode:'tikfinity',preset:defaults})
  await until(()=>count===1)
  const initialDiagnostics=(await (await fetch(origin+'/api/operator',{method:'POST',headers:{authorization:'Bearer test','content-type':'application/json'},body:'{}'})).json()).tikfinityDiagnostics as {
    framesReceived:number;eventsMapped:number;lastFrameAt:number|null;lastEventAt:number|null;lastInvalidFrame:{at:number;detail:string}|null
  }
  assert.deepEqual(initialDiagnostics,{framesReceived:0,eventsMapped:0,lastFrameAt:null,lastEventAt:null,viewerCount:null,lastViewerAt:null,totalLikeCount:null,lastLikeAt:null,lastInvalidFrame:null})
  await post('session/start')
  const busyResponse=await fetch(origin+'/api/config',{method:'POST',body:JSON.stringify({mode:'simulator',preset:defaults}),
    headers:{authorization:'Bearer test','content-type':'application/json'}})
  const busyBody=await busyResponse.json() as {message?:string}
  assert.equal(busyResponse.status,409)
  assert.match(busyBody.message??'',/sesi masih running.*Reset/i)
  for(const client of upstream.websocketServer.clients){
    client.send(JSON.stringify({event:'chat',data:{uniqueId:'PrivateName',comment:'PrivateComment'}}))
    client.send(JSON.stringify(chat))
    client.send(JSON.stringify(chat))
    client.send(JSON.stringify({event:'follow',data:{...base,msgId:'43'}}))
  }
  await until(()=>received.some(s=>s.includes('"lamp":10000')))
  let diagnostics=initialDiagnostics
  for(let attempt=0;attempt<100;attempt++){
    const response=await fetch(origin+'/api/operator',{method:'POST',headers:{authorization:'Bearer test','content-type':'application/json'},body:'{}'})
    diagnostics=(await response.json()).tikfinityDiagnostics as typeof initialDiagnostics
    if(diagnostics?.framesReceived===4&&diagnostics?.eventsMapped===3) break
    await wait(10)
  }
  assert.equal(diagnostics.framesReceived,4)
  assert.equal(diagnostics.eventsMapped,3)
  assert.equal(typeof diagnostics.lastFrameAt,'number')
  assert.equal(typeof diagnostics.lastEventAt,'number')
  assert.match((diagnostics as {lastInvalidFrame:{detail:string}|null}).lastInvalidFrame?.detail??'',/msgId.*userId/)
  assert.doesNotMatch(JSON.stringify(diagnostics),/PrivateName|PrivateComment|Adi|99999999999999999999/)
  const last=JSON.parse(received.at(-1)!)
  const output=logs.join('\n')
  assert.match(output,/TikFinity.*terhubung/)
  assert.match(output,/Sesi.*Berjalan/)
  assert.match(output,/Chat ditolak.*msgId.*userId/)
  assert.match(output,/Pesanan diterima/)
  assert.match(output,/Duplikat/)
  assert.doesNotMatch(output,/PrivateName|PrivateComment|Adi|99999999999999999999|token=|Bearer/)
  assert.equal(last.seq,3)
  assert.equal(last.state.customers.length,1)
  assert.equal(last.state.customers[0].username,'Adi')
  await post('session/reset')
  await until(()=>count===2)
  await until(()=>JSON.parse(received.at(-1)!).status==='ready')
  assert.deepEqual(JSON.parse(received.at(-1)!).state.customers,[])
  await post('config',{mode:'simulator',preset:defaults})
  await until(()=>upstream.websocketServer.clients.size===0)
})

test('D6 TikFinity chat keluar memetakan COMMENT dan memicu keluar pada queueS08', async () => {
  const {createSession} = await import('../packages/core/index.ts')
  const {restaurant} = await import('../games/warung-bakso/play.ts')
  const {defaults} = await import('../games/warung-bakso/preset.ts')
  const session = createSession({
    gameId: 'warung-bakso',
    create: () => restaurant({...defaults, maxBowls: 0, autoCleanSec: 0, queueS08: true})
  })
  session.start()
  const sid = session.snapshot().sessionId
  const evOrder = mapTikFinity({event: 'chat', data: {...base, msgId: 'tk1', comment: 'bakso'}}, 100)!
  assert.equal(session.dispatch(evOrder, sid), 'accepted')
  for (let i = 0; i < 18; i++) session.tick(1000)
  assert.equal(session.snapshot().state!.customers[0]?.phase, 'EATING')
  const evLeave = mapTikFinity({event: 'chat', data: {...base, msgId: 'tk2', comment: 'keluar'}}, 200)!
  assert.equal(session.dispatch(evLeave, sid), 'accepted')
  assert.equal(session.snapshot().state!.customers[0]?.phase, 'DINE_AND_DASH')
  assert.equal(session.snapshot().state!.customers[0]?.seat, null)
  for (let i = 0; i < 4; i++) session.tick(1000)
  assert.equal(session.snapshot().state!.customers[0]?.phase, 'LEAVING')
  assert.equal(session.snapshot().state!.scores[0]?.points, 1)
})

test('readCoreConfig multi-game menjaga skema PanjatPreset bersih tanpa field Warung Bakso (limit/npc/queueS08)', () => {
  const fd = new FormData()
  fd.set('mode', 'tikfinity')
  fd.set('quality', 'high')
  fd.set('blocked', 'spam,kasar')
  fd.set('giftId', '')
  const cfg = readCoreConfig(fd, 'panjat-pinang', panjatDefaults)
  assert.ok(cfg, 'readCoreConfig wajib valid untuk panjat-pinang tanpa field limit')
  assert.equal(cfg.mode, 'tikfinity')
  assert.equal(cfg.preset.quality, 'high')
  assert.equal(cfg.preset.blocked, 'spam,kasar')
  assert.equal('limit' in cfg.preset, false)
  assert.equal('npc' in cfg.preset, false)
  assert.equal('queueS08' in cfg.preset, false)
  assert.equal(isPanjatPreset(cfg.preset), true, 'Preset hasil readCoreConfig wajib lulus isPanjatPreset()')
})

test('TikFinity -> Panjat Pinang end-to-end: simpan mode tikfinity via POST /api/config lalu chat pinag/naik/like/gift langsung memicu game & eval JSONL', {timeout: 10000}, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-tik-pp-'))
  const upstream = Fastify()
  upstream.register(websocket)
  let connections = 0
  upstream.register(async routes => {
    routes.get('/', {websocket: true}, () => { connections++ })
  })
  const upUrl = await upstream.listen({host: '127.0.0.1', port: 0})
  const logsDir = join(dir, 'logs')
  const server = buildServer({
    token: 'test-pp',
    database: join(dir, 'settings.db'),
    logsDir,
    gameId: 'panjat-pinang',
    evalChat: true,
    clock: true,
    tikPort: Number(new URL(upUrl).port)
  })
  const origin = await server.listen({host: '127.0.0.1', port: 0})
  const overlay = new WebSocket(origin.replace('http', 'ws') + '/ws')
  const snaps: Array<{gameId: string; status: string; state: Record<string, unknown> | null}> = []
  overlay.onmessage = e => snaps.push(JSON.parse(String(e.data)))
  t.after(async () => {
    overlay.close()
    await server.close()
    await upstream.close()
    rmSync(dir, {recursive: true, force: true})
  })
  async function post(route: string, body: unknown = {}) {
    const res = await fetch(origin + '/api/' + route, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {authorization: 'Bearer test-pp', 'content-type': 'application/json'}
    })
    return {status: res.status, json: (await res.json()) as Record<string, unknown>}
  }
  async function until(check: () => boolean) {
    for (let i = 0; i < 500; i++) {
      if (check()) return
      await wait(10)
    }
    assert.fail('Timed out waiting for Panjat Pinang TikFinity snapshot')
  }

  await until(() => snaps.length > 0)
  const fd = new FormData()
  fd.set('mode', 'tikfinity')
  fd.set('quality', 'medium')
  fd.set('blocked', '')
  fd.set('giftId', '')
  const cfg = readCoreConfig(fd, 'panjat-pinang', panjatDefaults)!
  const saveRes = await post('config', cfg)
  assert.equal(saveRes.status, 200, 'POST /api/config TikFinity pada panjat-pinang wajib lulus 200')
  assert.equal(saveRes.json.result, 'accepted')
  await until(() => connections === 1)

  const opRes = await post('operator')
  assert.equal(opRes.json.mode, 'tikfinity')
  assert.equal(opRes.json.connection, 'connected')

  assert.equal((await post('session/start')).status, 200)
  for (const client of upstream.websocketServer.clients) {
    client.send(JSON.stringify({event: 'chat', data: {userId: 'u101', msgId: 'm1', uniqueId: 'RizalLive', comment: 'pinag'}}))
    client.send(JSON.stringify({event: 'chat', data: {userId: 'u101', msgId: 'm1-hadir', uniqueId: 'RizalLive', comment: 'HADIR'}}))
    client.send(JSON.stringify({event: 'chat', data: {userId: 'u102', msgId: 'm2', uniqueId: 'DinaLive', comment: 'naik'}}))
    client.send(JSON.stringify({event: 'like', data: {userId: 'u103', msgId: 'm3', uniqueId: 'TonoLive', likeCount: 15}}))
    client.send(JSON.stringify({event: 'gift', data: {userId: 'u104', msgId: 'm4', uniqueId: 'SultanLive', giftId: 5655, giftName: 'Rose', giftType: 1, repeatCount: 1, repeatEnd: true, groupId: 'g1', diamondCount: 1}}))
  }

  await until(() => (snaps.at(-1)?.state as {climber?: {username?: string}} | null)?.climber?.username === 'RizalLive')
  for (const client of upstream.websocketServer.clients) client.send(JSON.stringify({event:'chat', data:{userId:'u102',msgId:'after-countdown',uniqueId:'DinaLive',comment:'naik'}}))
  await until(() => {
    const last = snaps.at(-1)?.state as {climber?: {username?: string}; heightM?: number; coinStats?: {giftCount?: number}} | null
    return last?.climber?.username === 'RizalLive' && (last?.heightM ?? 0) > 1.5 && (last?.coinStats?.giftCount ?? 0) >= 1
  })

  const evalFile = join(logsDir, 'chat-eval-panjat-pinang.jsonl')
  assert.equal(existsSync(evalFile), true, 'Log evaluasi panjat-pinang wajib tertulis otomatis dari TikFinity')
  const raw = readFileSync(evalFile, 'utf8')
  assert.equal(raw.includes('RizalLive'), false, 'Username tidak boleh bocor ke eval JSONL')
  assert.match(raw, /"text":"pinag"/)
  assert.match(raw, /"text":"naik"/)
  assert.match(raw, /"type":"LIKE"/)
  assert.match(raw, /"giftName":"Rose"/)
})

test('Switch game dari warung-bakso (mode tikfinity) ke panjat-pinang tetap menyambungkan TikFinity dan memproses chat pinang setelah Mulai', {timeout: 10000}, async t => {
  const upstream = Fastify()
  upstream.register(websocket)
  let connections = 0
  upstream.register(async routes => {
    routes.get('/', {websocket: true}, () => { connections++ })
  })
  const upUrl = await upstream.listen({host: '127.0.0.1', port: 0})
  const server = buildServer({
    token: 'test-sw',
    gameId: 'warung-bakso',
    initialMode: 'tikfinity',
    clock: true,
    tikPort: Number(new URL(upUrl).port)
  })
  const origin = await server.listen({host: '127.0.0.1', port: 0})
  const overlay = new WebSocket(origin.replace('http', 'ws') + '/ws')
  const snaps: Array<{gameId: string; status: string; state: Record<string, unknown> | null}> = []
  overlay.onmessage = e => snaps.push(JSON.parse(String(e.data)))
  t.after(async () => {
    overlay.close()
    await server.close()
    await upstream.close()
  })
  async function post(route: string, body: unknown = {}) {
    const res = await fetch(origin + '/api/' + route, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {authorization: 'Bearer test-sw', 'content-type': 'application/json'}
    })
    assert.equal(res.status, 200)
  }
  async function until(check: () => boolean) {
    for (let i = 0; i < 500; i++) {
      if (check()) return
      await wait(10)
    }
    assert.fail('Timed out waiting for switch game TikFinity snapshot')
  }

  await until(() => connections >= 1 && snaps.length > 0)
  await post('game/switch', {gameId: 'panjat-pinang', force: true})
  await until(() => connections >= 2 && snaps.at(-1)?.gameId === 'panjat-pinang')
  await post('session/start')
  for (const client of upstream.websocketServer.clients) {
    client.send(JSON.stringify({event: 'chat', data: {userId: 'u201', msgId: 'msw1', uniqueId: 'LinaSwitch', comment: 'pinang'}}))
    client.send(JSON.stringify({event: 'chat', data: {userId: 'u201', msgId: 'msw1-hadir', uniqueId: 'LinaSwitch', comment: 'HADIR'}}))
  }
  await until(() => {
    const st = snaps.at(-1)?.state as {climber?: {username?: string}} | null
    return snaps.at(-1)?.gameId === 'panjat-pinang' && st?.climber?.username === 'LinaSwitch'
  })
})

test('createTikFinity.setPort melakukan rebind dinamis ke port WebSocket baru tanpa restart', {timeout: 8000}, async t => {
  const srv1 = Fastify()
  srv1.register(websocket)
  srv1.register(async routes => {
    routes.get('/', {websocket: true}, sock => {
      sock.send(JSON.stringify({event: 'chat', data: {...base, msgId: 'p1-msg', comment: 'dari-port-1'}}))
    })
  })
  const srv2 = Fastify()
  srv2.register(websocket)
  srv2.register(async routes => {
    routes.get('/', {websocket: true}, sock => {
      sock.send(JSON.stringify({event: 'chat', data: {...base, msgId: 'p2-msg', comment: 'dari-port-2'}}))
    })
  })
  const port1 = Number(new URL(await srv1.listen({host: '127.0.0.1', port: 0})).port)
  const port2 = Number(new URL(await srv2.listen({host: '127.0.0.1', port: 0})).port)

  const received: string[] = []
  const bridge = createTikFinity({
    port: port1,
    retryMs: 20,
    onStatus: () => {},
    onEvent: e => { if (e.type === 'COMMENT') received.push(e.data.message) }
  })
  t.after(async () => {
    bridge.stop()
    await srv1.close()
    await srv2.close()
  })

  assert.equal(bridge.getPort(), port1)
  bridge.start()
  for (let i = 0; i < 200 && !received.includes('dari-port-1'); i++) await wait(10)
  assert.ok(received.includes('dari-port-1'))

  bridge.setPort(port2)
  assert.equal(bridge.getPort(), port2)
  for (let i = 0; i < 200 && !received.includes('dari-port-2'); i++) await wait(10)
  assert.ok(received.includes('dari-port-2'))
})

test('POST /api/config tikPort dinamis: validasi ketat, rebind langsung ke port baru, persisten per game & readCoreConfig bersih', {timeout: 10000}, async t => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-tikport-dyn-'))
  const srvA = Fastify()
  srvA.register(websocket)
  let connA = 0
  srvA.register(async routes => { routes.get('/', {websocket: true}, () => { connA++ }) })
  const srvB = Fastify()
  srvB.register(websocket)
  let connB = 0
  srvB.register(async routes => { routes.get('/', {websocket: true}, () => { connB++ }) })
  const portA = Number(new URL(await srvA.listen({host: '127.0.0.1', port: 0})).port)
  const portB = Number(new URL(await srvB.listen({host: '127.0.0.1', port: 0})).port)

  // Uji readCoreConfig dengan tikPort untuk panjat-pinang & penolakan port invalid
  const fdOk = new FormData()
  fdOk.set('mode', 'tikfinity')
  fdOk.set('tikPort', String(portB))
  fdOk.set('quality', 'medium')
  fdOk.set('blocked', '')
  fdOk.set('giftId', '')
  const parsed = readCoreConfig(fdOk, 'panjat-pinang', panjatDefaults)
  assert.ok(parsed)
  assert.equal(parsed.tikPort, portB)
  assert.equal('tikPort' in parsed.preset, false, 'tikPort tidak boleh mengotori skema preset game')

  const fdBad = new FormData()
  fdBad.set('mode', 'tikfinity')
  fdBad.set('tikPort', '80')
  fdBad.set('quality', 'medium')
  fdBad.set('blocked', '')
  fdBad.set('giftId', '')
  assert.equal(readCoreConfig(fdBad, 'panjat-pinang', panjatDefaults), null)

  const server = buildServer({
    token: 'tok-dyn',
    database: join(dir, 'settings.db'),
    gameId: 'panjat-pinang',
    clock: true
  })
  const origin = await server.listen({host: '127.0.0.1', port: 0})
  const overlay = new WebSocket(origin.replace('http', 'ws') + '/ws')
  const snaps: Array<{gameId: string; state: Record<string, unknown> | null}> = []
  overlay.onmessage = e => snaps.push(JSON.parse(String(e.data)))
  t.after(async () => {
    overlay.close()
    await server.close()
    await srvA.close()
    await srvB.close()
    rmSync(dir, {recursive: true, force: true})
  })

  const post = async (route: string, body: unknown = {}) => {
    const res = await fetch(origin + '/api/' + route, {
      method: 'POST',
      body: JSON.stringify(body),
      headers: {authorization: 'Bearer tok-dyn', 'content-type': 'application/json'}
    })
    return {status: res.status, json: (await res.json()) as Record<string, unknown>}
  }
  const until = async (check: () => boolean) => {
    for (let i = 0; i < 500; i++) {
      if (check()) return
      await wait(10)
    }
    assert.fail('Timed out waiting for dynamic tikPort')
  }

  // Port awal bawaan 21213
  assert.equal((await post('operator')).json.tikPort, 21213)

  // Port invalid (80, string, 70000) wajib ditolak 400
  for (const badPort of [80, -1, 70000, '21214']) {
    const badRes = await post('config', {mode: 'tikfinity', tikPort: badPort, preset: panjatDefaults})
    assert.equal(badRes.status, 400, `Port invalid ${String(badPort)} wajib ditolak 400`)
  }

  // Simpan portB untuk panjat-pinang -> langsung tersambung ke srvB (bukan srvA)
  const saveB = await post('config', parsed)
  assert.equal(saveB.status, 200)
  await until(() => connB === 1)
  assert.equal(connA, 0)
  assert.equal((await post('operator')).json.tikPort, portB)

  assert.equal((await post('session/start')).status, 200)
  for (const client of srvB.websocketServer.clients) {
    client.send(JSON.stringify({event: 'chat', data: {userId: 'u-b', msgId: 'mb1', uniqueId: 'PortBUser', comment: 'pinang'}}))
    client.send(JSON.stringify({event: 'chat', data: {userId: 'u-b', msgId: 'mb1-hadir', uniqueId: 'PortBUser', comment: 'HADIR'}}))
  }
  await until(() => (snaps.at(-1)?.state as {climber?: {username?: string}} | null)?.climber?.username === 'PortBUser')

  // Switch ke warung-bakso -> punya port terpisah (default 21213), simpan portA -> tersambung ke srvA
  assert.equal((await post('game/switch', {gameId: 'warung-bakso', force: true})).status, 200)
  assert.equal((await post('operator')).json.tikPort, 21213)
  assert.equal((await post('config', {mode: 'tikfinity', tikPort: portA, preset: defaults})).status, 200)
  await until(() => connA === 1)

  // Kembali ke panjat-pinang -> otomatis memuat ulang portB yang tersimpan di SQLite!
  assert.equal((await post('game/switch', {gameId: 'panjat-pinang', force: true})).status, 200)
  assert.equal((await post('operator')).json.tikPort, portB)
  await until(() => connB >= 2)
  // Matikan mode tikfinity agar cleanup cepat
  assert.equal((await post('config', {mode: 'simulator', preset: panjatDefaults})).status, 200)
})
