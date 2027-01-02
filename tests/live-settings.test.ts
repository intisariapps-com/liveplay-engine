import assert from 'node:assert/strict'
import {mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {buildServer} from '../apps/server/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'

test('TTS live tersimpan setelah reset dan restart server', async t => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-tts-'))
  t.after(()=>rmSync(dir,{recursive:true,force:true}))
  const database=join(dir,'settings.db')
  const headers={host:'localhost:undefined',authorization:'Bearer test-tts'}
  let app=buildServer({token:'test-tts',database,clock:false})
  const post=(url:string,payload={})=>app.inject({method:'POST',url,headers,payload})
  try {
    assert.equal((await post('/api/session/start')).statusCode,200)
    const before=(await post('/api/operator')).json().sessionId
    assert.equal((await post('/api/live',{cooldown:0,serveIntervalSec:12,tts:true})).statusCode,200)
    const current=(await post('/api/operator')).json()
    assert.equal(current.sessionId,before)
    assert.equal(current.preset.tts,true)
    assert.equal(current.preset.serveIntervalSec,12)
    await post('/api/session/reset')
    assert.equal((await post('/api/operator')).json().preset.tts,true)
    assert.equal((await post('/api/operator')).json().preset.serveIntervalSec,12)
    await app.close()
    app=buildServer({token:'test-tts',database,clock:false})
    assert.equal((await post('/api/operator')).json().preset.tts,true)
    assert.equal((await post('/api/operator')).json().preset.serveIntervalSec,12)
  } finally {await app.close()}
})

test('live configure mengubah cooldown dan npc tanpa reset sesi', () => {
  const game = restaurant()
  // Bawaan npc mati
  for (let i = 0; i < 50; i++) game.tick?.(100)
  assert.equal(game.snapshot().customers.length, 0)

  // Aktifkan npc & set cooldown 10 detik secara live
  assert.equal(game.configure?.({cooldown: 10, npc: true}), true)
  for (let i = 0; i < 45; i++) game.tick?.(100)
  assert.equal(game.snapshot().customers.filter(c => c.npc).length, 1)

  // Kirim pesanan pertama, lalu tunggu NPC dan pelanggan selesai melalui prep dan handoff.
  assert.equal(game.onEvent({
    id: 'e1', source: 'simulator', timestamp: 1,
    user: {id: 'u1', username: 'Budi'}, type: 'COMMENT', data: {message: 'bakso'}
  }), 'accepted')
  for (let i = 0; i < 500; i++) game.tick?.(100)
  assert.equal(game.snapshot().scores[0].points, 1)

  // Matikan cooldown secara live -> pesanan kedua langsung diterima
  assert.equal(game.configure?.({cooldown: 0, npc: false}), true)
  assert.equal(game.onEvent({
    id: 'e2', source: 'simulator', timestamp: 2,
    user: {id: 'u1', username: 'Budi'}, type: 'COMMENT', data: {message: 'bakso'}
  }), 'accepted')
})

test('POST /api/live memperbarui cooldown, npc, durasi makan, dan pose tanpa reset', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-live-'))
  const db = join(dir, 'settings.db')
  const token = 'secret-live-token'
  const app = buildServer({token, database: db})
  const origin = await app.listen({host: '127.0.0.1', port: 0})
  try {
    const auth = {Authorization: 'Bearer ' + token, 'Content-Type': 'application/json'}
    const started = await fetch(origin + '/api/session/start', {method:'POST',headers:auth,body:'{}'})
    assert.equal(started.status,200)
    const sessionBefore = (await (await fetch(origin + '/api/operator', {method:'POST',headers:auth,body:'{}'})).json()).sessionId
    // Tolak tanpa token
    const unauth = await fetch(origin + '/api/live', {
      method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify({cooldown: 5, npc: true})
    })
    assert.equal(unauth.status, 401)

    // Tolak nilai tidak valid
    const bad = await fetch(origin + '/api/live', {
      method: 'POST', headers: auth, body: JSON.stringify({cooldown: 999, npc: true})
    })
    assert.equal(bad.status, 400)

    // Terima saat running
    const ok = await fetch(origin + '/api/live', {
      method: 'POST', headers: auth, body: JSON.stringify({cooldown: 15, npc: true, eatDurationSec: 27, dashAnimationMode: 'SLIP_FALL', nonFollowerOrderLimit: 'unlimited'})
    })
    assert.equal(ok.status, 200)

    const op = await fetch(origin + '/api/operator', {method: 'POST', headers: auth, body: '{}'})
    const data = await op.json() as {sessionId?: string, preset: {cooldown: number, npc?: boolean, eatDurationSec?: number, dashAnimationMode?: string, dashAnimsEnabled?: boolean, nonFollowerOrderLimit?: number|'unlimited'}}
    assert.equal(data.preset.cooldown, 15)
    assert.equal(data.preset.npc, true)
    assert.equal((data.preset as {npcCount?:number}).npcCount,1)
    assert.equal(data.preset.eatDurationSec,27)
    assert.equal(data.preset.dashAnimationMode,'SLIP_FALL')
    assert.equal(data.preset.dashAnimsEnabled,true)
    assert.equal(data.preset.nonFollowerOrderLimit,'unlimited')
    assert.equal(data.sessionId,sessionBefore,'perubahan aturan tidak boleh mereset sesi')
  } finally {
    await app.close()
    rmSync(dir, {recursive: true, force: true})
  }
})

test('POST /api/live menyimpan status micro-challenge OFF agar polling operator tidak mencentang ulang', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-live-challenge-'))
  const db = join(dir, 'settings.db')
  const token = 'secret-live-challenge-token'
  const app = buildServer({token, database: db, clock: false, localHttps: false})
  try {
    const origin = await app.listen({host:'127.0.0.1',port:0})
    const post = async (path:string, payload:unknown) => fetch(origin + '/api/' + path, {
      method:'POST',headers:{Authorization:'Bearer ' + token,'Content-Type':'application/json'},body:JSON.stringify(payload)
    })
    const before = await post('operator',{})
    assert.equal((await before.json()).preset.microChallengesEnabled, true)

    const saved = await post('live',{microChallengesEnabled:false,microChallengeIntervalSec:120})
    assert.equal(saved.status, 200)

    const after = await post('operator',{})
    const body = await after.json()
    assert.equal(body.preset.microChallengesEnabled, false)
    assert.equal(body.preset.microChallengeIntervalSec, 120)
  } finally {
    await app.close()
    rmSync(dir, {recursive: true, force: true})
  }
})

test('POST /api/live menyimpan sakelar balasan chat luar perintah tanpa mengaktifkannya secara bawaan', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-live-chat-reply-'))
  const db = join(dir, 'settings.db')
  const token = 'secret-live-chat-reply-token'
  const app = buildServer({token, database: db, clock: false, localHttps: false})
  try {
    const origin = await app.listen({host:'127.0.0.1',port:0})
    const post = async (path:string, payload:unknown) => fetch(origin + '/api/' + path, {
      method:'POST',headers:{Authorization:'Bearer ' + token,'Content-Type':'application/json'},body:JSON.stringify(payload)
    })
    const before = await post('operator',{})
    assert.equal((await before.json()).preset.otherChatReplyEnabled, false)

    assert.equal((await post('live',{otherChatReplyEnabled:true})).status,200)
    assert.equal((await (await post('operator',{})).json()).preset.otherChatReplyEnabled,true)
    assert.equal((await post('live',{otherChatReplyEnabled:false})).status,200)
    assert.equal((await (await post('operator',{})).json()).preset.otherChatReplyEnabled,false)
  } finally {
    await app.close()
    rmSync(dir, {recursive: true, force: true})
  }
})
