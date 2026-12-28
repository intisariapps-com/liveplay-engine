import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {buildServer} from '../apps/server/index.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

const dir=mkdtempSync(join(tmpdir(),'s08-proof-'))
const database=join(dir,'settings.db')
const token=randomUUID()
const reminderText='Pemain1, yuk selesaikan baksonya. Teman-teman sudah antre!'
const mp3=spawnSync('ffmpeg',['-v','error','-f','lavfi','-i',`flite=text='${reminderText}':voice=slt`,'-ar','48000','-f','mp3','pipe:1'])
assert.equal(mp3.status,0,mp3.stderr.toString())
const app=buildServer({token,database,evalChat:true,logsDir:join(dir,'logs'),ttsProvider:{
  id:'local-flite',
  async synthesize(text){return text===reminderText?mp3.stdout:Buffer.alloc(0)}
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
      element.addEventListener('ended',()=>{window.proofAudioEnded=true},{once:true})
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
  let firstEating,firstReminder,firstLeaving
  ws.onmessage=e=>{
    latest=JSON.parse(String(e.data))
    const state=latest.state
    const customer=state?.customers.find(c=>c.id==='Pemain1')
    if(customer?.phase==='EATING' && !firstEating) firstEating=Date.now()
    if(state?.reminder?.id==='Pemain1' && !firstReminder) firstReminder={at:Date.now(),state}
    if(customer?.phase==='LEAVING' && !firstLeaving) firstLeaving=Date.now()
  }
  await page.goto(origin+'/game')
  await page.locator('canvas').waitFor()
  await page.evaluate(()=>{
    const el=document.createElement('aside');el.id='proof';el.style.cssText='position:fixed;top:0;right:0;width:36%;height:100%;background:#092b29;color:#fff;padding:24px;box-sizing:border-box;z-index:9999;font:20px system-ui;display:flex;flex-direction:column;gap:16px;border-left:5px solid #f7c967'
    el.innerHTML='<strong>UJI TEGURAN S08</strong><div id="case-title"></div><div id="case-input"></div><div id="case-expected"></div><small>Simulator · jam makan normal · TTS sintetis lokal</small>'
    document.body.append(el)
    const canvas=document.querySelector('#root');canvas.style.width='64%';canvas.style.height='100%'
  })
  const preset={...defaults,v5Dialogue:true,joinEnabled:false,dramaEnabled:false,duetEnabled:false,
    queueS08:true,maxBowls:0,autoCleanSec:0,tts:true,ttsEngine:'neural-edge'}
  assert.equal((await post('config',{mode:'simulator',preset})).result,'accepted')
  await card('S08 aktif','Empat bangku · lima penonton simulator','Cek teguran pada detik ke-8 dan keluar otomatis pada detik ke-15.')
  await wait(9000)
  await post('session/start')
  const sessionId=(await post('operator')).sessionId
  for(let i=1;i<=5;i++){
    const name='Pemain'+i
    const result=await post('simulate',{sessionId,event:{id:randomUUID(),source:'simulator',timestamp:Date.now(),
      user:{id:name,username:name},type:'COMMENT',data:{message:'bakso'}}})
    assert.equal(result.result,'accepted')
  }
  await card('Lima komentar bakso diterima','Asupan sama untuk semua penonton','Empat kursi akan terisi dan satu pemain menunggu.')
  async function until(condition,timeout){
    const end=Date.now()+timeout
    while(Date.now()<end){if(condition()) return;await wait(100)}
    assert.fail('Kondisi S08 belum tercapai')
  }
  await until(()=>firstEating,18000)
  await card('Jam makan berjalan','Pemain1 sudah masuk fase EATING','Teguran menunggu empat bangku terisi dan satu pengantre.')
  await until(()=>firstReminder,15000)
  assert.equal(firstReminder.state.customers.filter(c=>c.seat!==null).length,4)
  assert.equal(firstReminder.state.customers.filter(c=>c.seat===null && c.phase!=='LEAVING').length,1)
  const warnedAt=(firstReminder.at-firstEating)/1000
  assert.ok(warnedAt>=7 && warnedAt<11,`teguran pada ${warnedAt}s`)
  await card('Teguran S08 tampil','4 bangku terisi · 1 pengantre',firstReminder.state.reminder.text)
  await page.waitForFunction(()=>window.proofAudioEnded===true,{},{timeout:15000})
  await until(()=>firstLeaving,12000)
  const leftAt=(firstLeaving-firstEating)/1000
  assert.ok(leftAt>=14 && leftAt<19,`keluar pada ${leftAt}s`)
  report.push({occupied:4,waiting:1,warnedAt,leftAt,playbackEnded:true})
  await card('Bangku dilepas otomatis','Pemain1 keluar tanpa komentar keluar',
    'Teguran sekitar '+warnedAt.toFixed(1)+' detik · keluar sekitar '+leftAt.toFixed(1)+' detik.')
  await wait(32000)
  const audioPath=join(dir,'captured.webm')
  const captured=await page.evaluate(()=>window.stopProofAudio())
  assert.ok(captured.audioStart>videoStart && captured.bytes.length>100)
  const audioOffset=(captured.audioStart-videoStart)/1000
  writeFileSync(audioPath,Buffer.from(captured.bytes))
  ws.close()
  const video=page.video();await context.close()
  const out=join(process.cwd(),'recordings','warung-bakso');mkdirSync(out,{recursive:true})
  const raw=await video.path(),target=join(out,'s08-reminder-proof.webm')
  const mux=spawnSync('ffmpeg',['-v','error','-y','-i',raw,'-itsoffset',String(audioOffset),'-i',audioPath,'-map','0:v','-map','1:a','-c','copy',target],{encoding:'utf8'})
  assert.equal(mux.status,0,mux.stderr)
  const probe=spawnSync('ffprobe',['-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',target],{encoding:'utf8'})
  const duration=Number(probe.stdout.trim());assert.ok(duration>=60&&duration<=120,`duration ${duration}`)
  writeFileSync(join(out,'s08-reminder-proof.json'),JSON.stringify({synthetic:true,duration,audioOffset,steps:report},null,2))
  console.log(`PASS ${duration.toFixed(1)}s ${target} | ${report.length} tahap tercatat`)
} finally {await context.close().catch(()=>{});await browser.close();await app.close();rmSync(dir,{recursive:true,force:true})}
