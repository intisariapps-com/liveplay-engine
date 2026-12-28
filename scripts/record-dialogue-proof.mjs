import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,mkdirSync,copyFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {buildServer} from '../apps/server/index.ts'
import {createDialogueStore} from '../games/warung-bakso/dialogue-store.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

const dir=mkdtempSync(join(tmpdir(),'dialogue-proof-'))
const database=join(dir,'settings.db')
const db=new DatabaseSync(database)
const store=createDialogueStore(db)
for(const category of ['JOIN','LIKE_STREAK','FOLLOW','GIFT_SMALL']){
  for(const entry of store.list(category)) store.setEnabled(entry.id,false)
  db.prepare('UPDATE dialogue_fragments SET enabled=0 WHERE category=?').run(category)
}
db.close()
const token=randomUUID()
const app=buildServer({token,database})
const origin=await app.listen({host:'127.0.0.1',port:0})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
const videoDir=join(dir,'video');mkdirSync(videoDir)
const context=await browser.newContext({viewport:{width:1280,height:720},recordVideo:{dir:videoDir,size:{width:1280,height:720}}})
const page=await context.newPage()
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
async function observed(expected,category){
  const end=Date.now()+3500
  while(Date.now()<end){
    const state=latest?.state
    if(state?.dialogue?.text===expected && state.dialogue.category===category) return state.dialogue
    await wait(80)
  }
  throw Error('Dialog tidak terlihat di snapshot: '+expected)
}
try {
  const ws=new WebSocket(origin.replace('http','ws')+'/ws')
  ws.onmessage=e=>{latest=JSON.parse(String(e.data))}
  await page.goto(origin+'/game')
  await page.locator('canvas').waitFor()
  await page.evaluate(()=>{
    const el=document.createElement('aside');el.id='proof';el.style.cssText='position:fixed;top:0;right:0;width:36%;height:100%;background:#092b29;color:#fff;padding:24px;box-sizing:border-box;z-index:9999;font:20px system-ui;display:flex;flex-direction:column;gap:16px;border-left:5px solid #f7c967'
    el.innerHTML='<strong>UJI KOMENTAR → DATABASE → GAME</strong><div id="case-title"></div><div id="case-input"></div><div id="case-expected"></div><small>Data sintetis · simulator lokal · tanpa audio</small>'
    document.body.append(el)
    const canvas=document.querySelector('#root');canvas.style.width='64%';canvas.style.height='100%'
  })
  const preset={...defaults,v5Dialogue:true,joinEnabled:true,dramaEnabled:false}
  assert.equal((await post('config',{mode:'simulator',preset})).result,'accepted')
  const names={JOIN:'UJI DB: Halo Kak Rani!',LIKE_STREAK:'UJI DB: Like Rani bikin ramai!',FOLLOW:'UJI DB: Rani ikut warung!',GIFT_SMALL:'UJI DB: Mawar Rani disambut!'}
  for(const [category,template] of Object.entries(names)){
    assert.equal((await post('dialogue',{action:'add',entry:{id:'proof_'+category.toLowerCase(),category,subIntent:'proof',template,weight:100}})).result,'accepted')
  }
  await post('session/start')
  const sessionId=(await post('operator')).sessionId
  await card('1. Bank kalimat aktif','JOIN, LIKE_STREAK, FOLLOW, GIFT_SMALL','Empat kalimat UJI DB tersimpan di SQLite')
  await wait(5500)
  const event=async(type,data,label,category,expected)=>{
    await card(label,'Rani mengirim '+(data.message??type), 'Menunggu respons...')
    await wait(1000)
    const result=await post('simulate',{sessionId,event:{id:randomUUID(),source:'simulator',timestamp:Date.now(),user:{id:'rani',username:'Rani'},type,data}})
    assert.equal(result.result,'accepted')
    const dialog=await observed(expected,category)
    await card(label,'Input: '+(data.message??type)+' | diterima','SQLite '+category+' → '+dialog.text)
    report.push({atSec:Math.round((Date.now()-start)/1000),input:data.message??type,result:result.result,category,text:dialog.text})
    await wait(6000)
  }
  const start=Date.now()
  await event('JOIN',{},'2. Penonton masuk','JOIN',names.JOIN)
  await event('LIKE',{count:30},'3. Like ×30','LIKE_STREAK',names.LIKE_STREAK)
  await event('FOLLOW',{},'4. Ikuti warung','FOLLOW',names.FOLLOW)
  await event('GIFT',{giftId:'rose',giftName:'Rose',count:1,streakId:randomUUID(),final:true},'5. Gift Rose','GIFT_SMALL',names.GIFT_SMALL)
  await card('6. Komentar bebas','Rani mengirim: langit biru ungu','Parser harus menolak komentar yang tidak dikenal')
  await wait(1000)
  const ignored=await post('simulate',{sessionId,event:{id:randomUUID(),source:'simulator',timestamp:Date.now(),user:{id:'rani',username:'Rani'},type:'COMMENT',data:{message:'langit biru ungu'}}})
  assert.equal(ignored.result,'ignored');report.push({atSec:Math.round((Date.now()-start)/1000),input:'langit biru ungu',result:'ignored'})
  await card('6. Komentar bebas','Input: langit biru ungu | diabaikan','Database balasan tidak mengubah parser komentar')
  await wait(5500)
  await card('7. Nonaktifkan balasan JOIN','Bank Komentar: proof_join → OFF','Kirim JOIN lain setelah cooldown')
  assert.equal((await post('dialogue',{action:'toggle',id:'proof_join',enabled:false})).result,'accepted')
  await wait(21000)
  const join2=await post('simulate',{sessionId,event:{id:randomUUID(),source:'simulator',timestamp:Date.now(),user:{id:'baru',username:'Baru'},type:'JOIN',data:{}}})
  assert.equal(join2.result,'accepted')
  const current=latest?.state?.dialogue
  assert.notEqual(current?.text,names.JOIN)
  report.push({atSec:Math.round((Date.now()-start)/1000),input:'JOIN Baru',result:'accepted',customDisabled:true})
  await card('7. Nonaktifkan balasan JOIN','JOIN Baru diterima','Kalimat UJI DB: Halo Kak Rani! tidak muncul')
  await wait(6000)
  const reopened=new DatabaseSync(database)
  assert.equal(createDialogueStore(reopened).list('JOIN').find(x=>x.id==='proof_join')?.enabled,false)
  reopened.close()
  await card('8. Pemeriksaan database','SQLite dibuka kembali','proof_join tetap OFF · seluruh langkah tercatat')
  await wait(5000)
  const video=page.video();await context.close()
  const out=join(process.cwd(),'recordings','warung-bakso');mkdirSync(out,{recursive:true})
  const raw=await video.path(),target=join(out,'dialogue-proof.webm')
  copyFileSync(raw,target)
  const probe=spawnSync('ffprobe',['-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',target],{encoding:'utf8'})
  const duration=Number(probe.stdout.trim());assert.ok(duration>=60&&duration<=120,`duration ${duration}`)
  writeFileSync(join(out,'dialogue-proof.json'),JSON.stringify({synthetic:true,duration,steps:report},null,2))
  console.log(`PASS ${duration.toFixed(1)}s ${target} | ${report.length} input tercatat`)
} finally {await context.close().catch(()=>{});await browser.close();await app.close();rmSync(dir,{recursive:true,force:true})}
