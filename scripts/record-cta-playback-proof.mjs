import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {buildServer} from '../apps/server/index.ts'
import {DatabaseSync} from 'node:sqlite'
import {createDialogueStore} from '../games/warung-bakso/dialogue-store.ts'
import {createGameRegistry,defaultRegistry} from '../games/registry.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

const dir=mkdtempSync(join(tmpdir(),'cta-playback-proof-'))
const database=join(dir,'settings.db')
const token=randomUUID()
const ctaText='Kalau mau, satu Mawar bantu Hype!'
const db=new DatabaseSync(database)
const store=createDialogueStore(db)
for(const row of store.list('SOFT_CTA')) store.setEnabled(row.id,false)
store.addCustom({id:'proof_cta',category:'SOFT_CTA',subIntent:'demo',ctaIntent:'gift',template:ctaText,weight:1})
db.close()
const mp3=spawnSync('ffmpeg',['-v','error','-f','lavfi','-i',`flite=text='${ctaText}':voice=slt`,'-ar','48000','-f','mp3','pipe:1'])
assert.equal(mp3.status,0,mp3.stderr.toString())
const entry=defaultRegistry.getGame('warung-bakso')
let jumpTo=135000
const registry=createGameRegistry([{...entry,create(...args){
  const plugin=entry.create(...args)
  let elapsed=0
  return {...plugin,tick(ms){
    let changed=false
    while(elapsed<jumpTo){
      changed=plugin.tick(ms)||changed
      elapsed+=ms
    }
    elapsed+=ms
    return plugin.tick(ms)||changed
  }}
}}])
const app=buildServer({token,database,registry,evalChat:true,logsDir:join(dir,'logs'),ttsProvider:{
  id:'local-flite',
  async synthesize(text){
    if(text!==ctaText) return Buffer.alloc(0)
    await new Promise(resolve=>setTimeout(resolve,2200))
    return mp3.stdout
  }
}})
const origin=await app.listen({host:'127.0.0.1',port:0})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']})
const videoDir=join(dir,'video');mkdirSync(videoDir)
const context=await browser.newContext({viewport:{width:1280,height:720},recordVideo:{dir:videoDir,size:{width:1280,height:720}}})
const videoStart=Date.now()
const page=await context.newPage()
await page.addInitScript(()=>{
  const ctx=new AudioContext()
  const capture=ctx.createMediaStreamDestination()
  const chunks=[]
  const recorder=new MediaRecorder(capture.stream,{mimeType:'audio/webm;codecs=opus'})
  recorder.ondataavailable=e=>chunks.push(e.data)
  let audioStart
  void ctx.resume()
  const audio=window.Audio
  window.Audio=new Proxy(audio,{construct(target,args){
    const element=Reflect.construct(target,args)
    if(typeof args[0]==='string' && args[0].startsWith('/tts/')){
      const source=ctx.createMediaElementSource(element)
      source.connect(capture)
      source.connect(ctx.destination)
      element.addEventListener('playing',()=>{
        if(audioStart!==undefined) return
        audioStart=Date.now()
        recorder.start()
      },{once:true})
    }
    return element
  }})
  window.stopProofAudio=()=>new Promise(resolve=>{
    recorder.onstop=async()=>resolve({audioStart,bytes:Array.from(new Uint8Array(await new Blob(chunks).arrayBuffer()))})
    recorder.stop()
  })
})
const report=[]
const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms))
async function post(route,body={}){const res=await fetch(origin+'/api/'+route,{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(body)});assert.equal(res.status,200,route);return res.json()}
async function card(title,detail,expected=''){
  await page.evaluate(({title,detail,expected})=>{
    document.querySelector('#case-title').textContent=title
    document.querySelector('#case-input').textContent=detail
    document.querySelector('#case-expected').textContent=expected
  },{title,detail,expected})
}
let latest
try {
  const ws=new WebSocket(origin.replace('http','ws')+'/ws')
  ws.onmessage=e=>{latest=JSON.parse(String(e.data))}
  await page.goto(origin+'/game')
  await page.locator('canvas').waitFor()
  await page.evaluate(()=>{
    const el=document.createElement('aside');el.id='proof';el.style.cssText='position:fixed;top:0;right:0;width:36%;height:100%;background:#092b29;color:#fff;padding:24px;box-sizing:border-box;z-index:9999;font:20px system-ui;display:flex;flex-direction:column;gap:16px;border-left:5px solid #f7c967'
    el.innerHTML='<strong>UJI CTA GIFT · RASIO 3:1</strong><div id="case-title"></div><div id="case-input"></div><div id="case-expected"></div><small>Simulator · waktu dipercepat di awal · TTS sintetis lokal</small>'
    document.body.append(el)
    const canvas=document.querySelector('#root');canvas.style.width='64%';canvas.style.height='100%'
  })
  const preset={...defaults,v5Dialogue:true,joinEnabled:true,dramaEnabled:false,duetEnabled:false,tts:true,ttsEngine:'neural-edge'}
  assert.equal((await post('config',{mode:'simulator',preset})).result,'accepted')
  await card('Syarat ajakan gift','Tiga hiburan perlu tampil atau mulai diputar.','Jam simulator dipercepat menuju dua titik pemeriksaan.')
  await wait(6500)
  await post('session/start')
  const sessionId=(await post('operator')).sessionId
  const send=async(type,user='Rani',data={})=>post('simulate',{sessionId,event:{
    id:randomUUID(),source:'simulator',timestamp:Date.now(),user:{id:user,username:user},type,data
  }})
  await wait(500)
  for(const [index,type] of ['JOIN','FOLLOW','SHARE'].entries()){
    await card(`Hiburan ${index+1} dari 3`,`Simulator mengirim ${type}`,'Menunggu laporan tampilan dari Chromium.')
    assert.equal((await send(type)).result,'accepted')
    await wait(4600)
    assert.equal(latest.state.director.entertainmentCount,index+1)
    await card(`Hiburan ${index+1} terbukti tampil`,`Hitungan hiburan: ${index+1} · Ajakan gift: 0`,'Laporan duplikat tidak menambah hitungan.')
    await wait(900)
  }
  await card('Konteks ruang ramai','Kirim 18 komentar sintetis tanpa perintah.','Menunggu kesempatan CTA pada menit ketiga.')
  for(let i=0;i<18;i++) await send('COMMENT','Tamu'+i,{message:'suasana ramai'})
  const readRows=()=>readFileSync(join(dir,'logs','speech-eval-warung-bakso.jsonl'),'utf8').trim().split('\n').map(line=>JSON.parse(line))
  jumpTo=180000
  const deadline=Date.now()+12000
  while(Date.now()<deadline && !readRows().some(row=>row.intent==='gift' && row.stage==='selected')) await wait(100)
  const selected=readRows().find(row=>row.intent==='gift' && row.stage==='selected')
  assert.ok(selected,JSON.stringify(latest?.state?.director))
  assert.equal(selected.context,'hype')
  await card('Ajakan gift dipilih',selected.text,'Cocokkan tampilan, awal, dan akhir playback.')
  const playbackDeadline=Date.now()+10000
  while(Date.now()<playbackDeadline && !readRows().some(row=>row.utterance_id===selected.utterance_id && row.stage==='playback_finished')) await wait(100)
  const output=spawnSync(process.execPath,['scripts/viewer-data.mjs','export','simulator'],{
    env:{...process.env,LIVEPLAY_DB:database},encoding:'utf8'
  })
  assert.equal(output.status,0,output.stderr)
  const rows=output.stdout.trim().split('\n').map(line=>JSON.parse(line)).filter(row=>row.utterance_id===selected.utterance_id)
  const stages=rows.map(row=>row.stage)
  assert.deepEqual(stages,['selected','shown','playback_started','playback_finished'])
  assert.equal(latest.state.director.giftCtaCount,1)
  report.push(...rows)
  await card('Ekspor JSONL · satu ID ucapan',stages.join(' → '),'Hitungan ajakan gift: 1, walau dilaporkan tampil dan diputar.')
  await wait(36000)
  const audioPath=join(dir,'captured.webm')
  const captured=await page.evaluate(()=>window.stopProofAudio())
  assert.ok(captured.audioStart>videoStart && captured.bytes.length>100)
  const audioOffset=(captured.audioStart-videoStart)/1000
  writeFileSync(audioPath,Buffer.from(captured.bytes))
  ws.close()
  const video=page.video();await context.close()
  const out=join(process.cwd(),'recordings','warung-bakso');mkdirSync(out,{recursive:true})
  const raw=await video.path(),target=join(out,'cta-playback-proof.webm')
  const mux=spawnSync('ffmpeg',['-v','error','-y','-i',raw,'-itsoffset',String(audioOffset),'-i',audioPath,'-map','0:v','-map','1:a','-c','copy',target],{encoding:'utf8'})
  assert.equal(mux.status,0,mux.stderr)
  const probe=spawnSync('ffprobe',['-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',target],{encoding:'utf8'})
  const duration=Number(probe.stdout.trim());assert.ok(duration>=60&&duration<=120,`duration ${duration}`)
  writeFileSync(join(out,'cta-playback-proof.json'),JSON.stringify({synthetic:true,duration,audioOffset,steps:report},null,2))
  console.log(`PASS ${duration.toFixed(1)}s ${target} | ${report.length} tahap tercatat`)
} finally {await context.close().catch(()=>{});await browser.close();await app.close();rmSync(dir,{recursive:true,force:true})}
