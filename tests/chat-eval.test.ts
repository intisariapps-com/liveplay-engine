import assert from 'node:assert/strict'
import {existsSync, mkdtempSync, readFileSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import test from 'node:test'
import {createChatEvaluator, formatEvalSummary, sanitizeCommentText} from '../apps/server/chat-eval.ts'
import {buildServer} from '../apps/server/index.ts'
import {normalizeViewerText} from '../packages/game-sdk/index.ts'

test('sanitizeCommentText menyamarkan mention, merapikan spasi, dan memotong panjang teks', () => {
  assert.equal(
    sanitizeCommentText('  Halo   @Budi_99   minta   bakso urat dong  '),
    'Halo @penonton minta bakso urat dong'
  )
  const longText = 'a '.repeat(150)
  assert.ok(sanitizeCommentText(longText).length <= 200)
})

test('createChatEvaluator mengagregasi top kata kunci anonim tanpa menulis disk saat log nonaktif', () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-chateval-off-'))
  try {
    const evaluator = createChatEvaluator({gameId: 'warung-bakso', logsDir: dir, enabled: false})
    evaluator.record({mode: 'tikfinity', outcome: 'other', text: 'bakso urat dong @Rina'})
    evaluator.record({mode: 'tikfinity', outcome: 'other', text: 'bakso urat satu'})
    evaluator.record({mode: 'tikfinity', outcome: 'accepted', text: 'bakso pedas'})

    const insights = evaluator.insights()
    assert.equal(insights.logging, false)
    assert.equal(insights.totals.other, 2)
    assert.equal(insights.totals.accepted, 1)
    assert.equal(insights.topOtherTerms[0].term, 'bakso')
    assert.equal(insights.topOtherTerms[0].count, 2)
    assert.equal(insights.topOtherTerms[1].term, 'urat')
    assert.equal(insights.topOtherTerms[1].count, 2)
    assert.equal(existsSync(join(dir, 'chat-eval-warung-bakso.jsonl')), false)
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }
})

test('createChatEvaluator menulis JSONL anonim saat opt-in aktif tanpa username atau userId', () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-chateval-on-'))
  try {
    const evaluator = createChatEvaluator({gameId: 'warung-bakso', logsDir: dir, enabled: true})
    evaluator.record({mode: 'tikfinity', outcome: 'other', text: 'es teh manis @Viewer123'})
    const file = join(dir, 'chat-eval-warung-bakso.jsonl')
    assert.equal(existsSync(file), true)
    const lines = readFileSync(file, 'utf8').trim().split(/\r?\n/)
    assert.equal(lines.length, 1)
    const row = JSON.parse(lines[0]) as Record<string, unknown>
    assert.equal(row.gameId, 'warung-bakso')
    assert.equal(row.mode, 'tikfinity')
    assert.equal(row.outcome, 'other')
    assert.equal(row.text, 'es teh manis @penonton')
    assert.equal('username' in row, false)
    assert.equal('userId' in row, false)
    assert.equal('user' in row, false)
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }
})

test('riwayat ucapan menyimpan dialog terpilih dan klip siap terpisah, menghormati eval off dan reset',()=>{
  const dir=mkdtempSync(join(tmpdir(),'liveplay-speech-history-'))
  try {
    const evaluator=createChatEvaluator({gameId:'warung-bakso',logsDir:dir,enabled:true})
    evaluator.recordSpeech({stage:'selected',mode:'simulator',role:'chef',text:'Halo Rani!',category:'JOIN'})
    evaluator.recordSpeech({stage:'clip_ready',mode:'simulator',role:'chef',text:'Halo Rani!'})
    evaluator.resetV5()
    evaluator.setLogging(false)
    evaluator.recordSpeech({stage:'selected',mode:'simulator',role:'chef',text:'Tidak tersimpan'})
    const rows=readFileSync(join(dir,'speech-eval-warung-bakso.jsonl'),'utf8').trim().split('\n').map(line=>JSON.parse(line))
    assert.deepEqual(rows.map(row=>row.stage),['selected','clip_ready'])
    assert.equal(rows[0].text,'Halo Rani!')
    assert.equal(rows[0].category,'JOIN')
    assert.ok(rows.every(row=>!('userId' in row)&&!('eventId' in row)&&!('username' in row)))
  } finally {rmSync(dir,{recursive:true,force:true})}
})

test('server V5 menulis dialog JOIN terpilih dari simulator ke riwayat lokal',async()=>{
  const dir=mkdtempSync(join(tmpdir(),'liveplay-speech-server-'))
  const app=buildServer({token:'speech-test',database:join(dir,'settings.db'),logsDir:join(dir,'logs'),evalChat:true,clock:false})
  try {
    const origin=await app.listen({host:'127.0.0.1',port:0})
    const post=async(route:string,body:unknown)=>{
      const res=await fetch(origin+'/api/'+route,{method:'POST',headers:{authorization:'Bearer speech-test','content-type':'application/json'},body:JSON.stringify(body)})
      assert.equal(res.status,200,route)
      return res.json() as Promise<{result:string;sessionId?:string}>
    }
    const config=await post('config',{mode:'simulator',preset:{limit:30,cooldown:0,blocked:'',giftId:'',quality:'medium',v5Dialogue:true,joinEnabled:true}})
    assert.equal(config.result,'accepted')
    await post('session/start',{})
    const op=await post('operator',{})
    await post('simulate',{sessionId:op.sessionId,event:{id:'join-1',source:'simulator',timestamp:0,user:{id:'u1',username:'Rani'},type:'JOIN',data:{}}})
    const file=join(dir,'logs','speech-eval-warung-bakso.jsonl')
    const rows=readFileSync(file,'utf8').trim().split('\n').map(line=>JSON.parse(line))
    assert.equal(rows[0].stage,'selected')
    assert.equal(rows[0].category,'JOIN')
    assert.match(rows[0].text,/Rani/)
    assert.equal(rows[0].mode,'simulator')
  } finally {await app.close();rmSync(dir,{recursive:true,force:true})}
})

test('normalizeViewerText di game-sdk menormalisasi font Unicode TikTok secara global', () => {
  assert.equal(normalizeViewerText('  𝙗𝙖𝙠𝙨𝙤   𝟏𝟎  '), 'bakso 10')
  assert.equal(normalizeViewerText('  𝙣𝙖𝙞𝙠  '), 'naik')
})

test('createChatEvaluator mencatat LIKE/FOLLOW/SHARE/JOIN anonim dan formatEvalSummary mencetak gameId + gift + interaksi', () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-chateval-global-'))
  try {
    const evaluator = createChatEvaluator({gameId: 'panjat-pinang', logsDir: dir, enabled: true})
    evaluator.record({mode: 'tikfinity', outcome: 'accepted', text: 'naik'})
    evaluator.record({mode: 'tikfinity', outcome: 'other', text: 'semangat terus'})
    evaluator.recordGift({mode: 'tikfinity', outcome: 'accepted', giftId: '5655', giftName: 'Rose', count: 2, coins: 2})
    evaluator.recordInteraction({mode: 'tikfinity', type: 'LIKE', outcome: 'accepted', count: 15})
    evaluator.recordInteraction({mode: 'tikfinity', type: 'FOLLOW', outcome: 'accepted'})
    evaluator.recordInteraction({mode: 'tikfinity', type: 'SHARE', outcome: 'accepted'})
    evaluator.recordInteraction({mode: 'tikfinity', type: 'JOIN', outcome: 'ignored'})

    const info = evaluator.insights()
    assert.equal(info.gameId, 'panjat-pinang')
    assert.equal(info.interactions.LIKE.events, 1)
    assert.equal(info.interactions.LIKE.count, 15)
    assert.equal(info.interactions.FOLLOW.count, 1)
    assert.equal(info.interactions.SHARE.count, 1)
    assert.equal(info.interactions.JOIN.events, 1)
    assert.equal(info.interactions.JOIN.accepted, 0)

    const lines = readFileSync(join(dir, 'chat-eval-panjat-pinang.jsonl'), 'utf8').trim().split(/\r?\n/)
    assert.equal(lines.length, 7)
    const likeRow = JSON.parse(lines[3]) as Record<string, unknown>
    assert.equal(likeRow.kind, 'interaction')
    assert.equal(likeRow.type, 'LIKE')
    assert.equal(likeRow.count, 15)
    assert.equal(likeRow.gameId, 'panjat-pinang')
    assert.equal('username' in likeRow, false)
    assert.equal('userId' in likeRow, false)

    const summary = formatEvalSummary(info).join('\n')
    assert.match(summary, /panjat-pinang/)
    assert.match(summary, /Like 15/)
    assert.match(summary, /Follow 1/)
    assert.match(summary, /Share 1/)
    assert.match(summary, /Rose\(2x\/2 koin\)/)
  } finally {
    rmSync(dir, {recursive: true, force: true})
  }
})

test('server global otomatis merekam COMMENT, GIFT, LIKE, FOLLOW, SHARE untuk panjat-pinang & setelah switch game tanpa identitas penonton', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'liveplay-server-eval-pp-'))
  const dbPath = join(dir, 'settings.db')
  const logsDir = join(dir, 'logs')
  const token = 'test-token-eval-global-123'
  const app = buildServer({
    token,
    database: dbPath,
    logsDir,
    gameId: 'panjat-pinang',
    autoStart: true,
    evalChat: true,
    clock: false
  })
  try {
    const addr = await app.listen({host: '127.0.0.1', port: 0})
    const headers = {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json'
    }
    const getSessionId = async () => {
      const res = await fetch(`${addr}/api/operator`, {method: 'POST', headers, body: '{}'})
      assert.equal(res.status, 200)
      const data = (await res.json()) as {sessionId: string}
      return data.sessionId
    }
    let sessionId = await getSessionId()
    let seq = 0
    const postSim = async (username: string, type: string, data: Record<string, unknown>) => {
      const res = await fetch(`${addr}/api/simulate`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          sessionId,
          event: {
            id: `ev-${++seq}`,
            source: 'simulator',
            timestamp: Date.now() + seq,
            user: {id: username.toLowerCase(), username},
            type,
            data
          }
        })
      })
      assert.equal(res.status, 200)
    }
    await postSim('BudiReal', 'COMMENT', {message: 'naik'})
    await postSim('SitiReal', 'COMMENT', {message: 'halo min'})
    await postSim('RinaReal', 'LIKE', {count: 10})
    await postSim('RinaReal', 'FOLLOW', {})
    await postSim('RinaReal', 'SHARE', {})
    await postSim('SultanReal', 'GIFT', {giftId: '5655', giftName: 'Rose', count: 1, streakId: 'st-1', final: true, coins: 1})

    const ppFile = join(logsDir, 'chat-eval-panjat-pinang.jsonl')
    assert.equal(existsSync(ppFile), true)
    const raw = readFileSync(ppFile, 'utf8')
    for (const secret of ['BudiReal', 'SitiReal', 'RinaReal', 'SultanReal']) {
      assert.equal(raw.includes(secret), false, `Identitas ${secret} tidak boleh bocor ke JSONL`)
    }

    const evalRes = await fetch(`${addr}/api/eval-chat`, {method: 'POST', headers, body: '{}'})
    assert.equal(evalRes.status, 200)
    const info = (await evalRes.json()) as ReturnType<ReturnType<typeof createChatEvaluator>['insights']>
    assert.equal(info.gameId, 'panjat-pinang')
    assert.equal(info.totals.accepted, 1)
    assert.equal(info.totals.other, 1)
    assert.equal(info.interactions.LIKE.count, 10)
    assert.equal(info.interactions.FOLLOW.count, 1)
    assert.equal(info.interactions.SHARE.count, 1)
    assert.equal(info.topGifts[0]?.giftName, 'Rose')

    // Switch game ke warung-bakso -> evaluasi otomatis berganti ke chat-eval-warung-bakso.jsonl
    const swRes = await fetch(`${addr}/api/game/switch`, {
      method: 'POST',
      headers,
      body: JSON.stringify({gameId: 'warung-bakso', force: true})
    })
    assert.equal(swRes.status, 200)
    const stRes = await fetch(`${addr}/api/session/start`, {method: 'POST', headers, body: '{}'})
    assert.equal(stRes.status, 200)
    sessionId = await getSessionId()
    await postSim('DediReal', 'LIKE', {count: 5})

    const wbFile = join(logsDir, 'chat-eval-warung-bakso.jsonl')
    assert.equal(existsSync(wbFile), true)
    const wbEvalRes = await fetch(`${addr}/api/eval-chat`, {method: 'POST', headers, body: '{}'})
    const wbInfo = (await wbEvalRes.json()) as ReturnType<ReturnType<typeof createChatEvaluator>['insights']>
    assert.equal(wbInfo.gameId, 'warung-bakso')
    assert.equal(wbInfo.interactions.LIKE.count, 5)
  } finally {
    await app.close()
    rmSync(dir, {recursive: true, force: true})
  }
})
