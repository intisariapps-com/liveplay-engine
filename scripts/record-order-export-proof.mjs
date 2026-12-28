import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {mkdtempSync,mkdirSync,copyFileSync,writeFileSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {buildServer} from '../apps/server/index.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

const dir=mkdtempSync(join(tmpdir(),'order-export-proof-'))
const database=join(dir,'settings.db')
const token=randomUUID()
const app=buildServer({token,database,evalChat:true,logsDir:join(dir,'logs')})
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
try {
  const ws=new WebSocket(origin.replace('http','ws')+'/ws')
  ws.onmessage=e=>{latest=JSON.parse(String(e.data))}
  await page.goto(origin+'/game')
  await page.locator('canvas').waitFor()
  await page.evaluate(()=>{
    const el=document.createElement('aside');el.id='proof';el.style.cssText='position:fixed;top:0;right:0;width:36%;height:100%;background:#092b29;color:#fff;padding:24px;box-sizing:border-box;z-index:9999;font:20px system-ui;display:flex;flex-direction:column;gap:16px;border-left:5px solid #f7c967'
    el.innerHTML='<strong>UJI KOMENTAR → KOKI → EKSPOR</strong><div id="case-title"></div><div id="case-input"></div><div id="case-expected"></div><small>Data sintetis · simulator lokal · tanpa audio</small>'
    document.body.append(el)
    const canvas=document.querySelector('#root');canvas.style.width='64%';canvas.style.height='100%'
  })
  const preset={...defaults,v5Dialogue:true,joinEnabled:true,dramaEnabled:false}
  assert.equal((await post('config',{mode:'simulator',preset})).result,'accepted')
  await post('session/start')
  const sessionId=(await post('operator')).sessionId
  await card('Uji pesanan ulang','Simulator Warung Bakso · V5 aktif','Pesanan → tanggapan Koki → ekspor JSONL')
  await wait(12000)
  const submit=async(message,id='rani')=>post('simulate',{sessionId,event:{
    id:randomUUID(),source:'simulator',timestamp:Date.now(),user:{id,username:id==='rani'?'Rani':'Budi'},type:'COMMENT',data:{message}
  }})
  await card('1. Pesanan pertama','Rani: bakso','Satu pelanggan masuk ke antrean.')
  assert.equal((await submit('bakso')).result,'accepted')
  await wait(1200)
  await card('2. Pesanan ulang','Rani: bakso jumbo','Pesanan yang sama sedang aktif.')
  assert.equal((await submit('bakso jumbo')).result,'active')
  await page.waitForTimeout(400)
  const active=latest.state.dialogue
  assert.equal(active.category,'ORDER_ACTIVE')
  assert.equal(latest.state.customers.filter(c=>c.id==='rani').length,1)
  assert.equal((await submit('bakso pedas')).result,'active')
  assert.equal(latest.state.dialogue.id,active.id)
  await card('2. Pesanan ulang','Hasil: active · satu pelanggan',active.text)
  await wait(15000)
  await card('3. Pesanan berangka','Budi: pak bakso 5','Aturan permainan: satu porsi.')
  assert.equal((await submit('pak bakso 5','budi')).result,'accepted')
  await page.waitForTimeout(400)
  assert.equal(latest.state.dialogue.category,'ORDER_ONE')
  await card('3. Pesanan berangka','Hasil: accepted · satu pelanggan baru',latest.state.dialogue.text)
  await wait(10000)
  const output=spawnSync(process.execPath,['scripts/viewer-data.mjs','export','simulator'],{
    env:{...process.env,LIVEPLAY_DB:database},encoding:'utf8'
  })
  assert.equal(output.status,0,output.stderr)
  const rows=output.stdout.trim().split('\n').map(line=>JSON.parse(line))
  const repeat=rows.find(row=>row.text==='bakso jumbo')
  assert.equal(repeat.outcome,'active')
  assert.equal(repeat.cook_speech.category,'ORDER_ACTIVE')
  assert.equal(rows.find(row=>row.text==='bakso pedas').cook_speech,null)
  assert.equal(rows.find(row=>row.text==='pak bakso 5').cook_speech.category,'ORDER_ONE')
  report.push(...rows)
  await card('4. Ekspor JSONL','bakso jumbo → active → ORDER_ACTIVE',
    repeat.viewer_ref+' · tahap '+repeat.cook_speech.stage+' · pesanan ulang tidak membuat dialog kedua')
  await wait(24000)
  ws.close()
  const video=page.video();await context.close()
  const out=join(process.cwd(),'recordings','warung-bakso');mkdirSync(out,{recursive:true})
  const raw=await video.path(),target=join(out,'order-export-proof.webm')
  copyFileSync(raw,target)
  const probe=spawnSync('ffprobe',['-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',target],{encoding:'utf8'})
  const duration=Number(probe.stdout.trim());assert.ok(duration>=60&&duration<=120,`duration ${duration}`)
  writeFileSync(join(out,'order-export-proof.json'),JSON.stringify({synthetic:true,duration,steps:report},null,2))
  console.log(`PASS ${duration.toFixed(1)}s ${target} | ${report.length} input tercatat`)
} finally {await context.close().catch(()=>{});await browser.close();await app.close();rmSync(dir,{recursive:true,force:true})}
