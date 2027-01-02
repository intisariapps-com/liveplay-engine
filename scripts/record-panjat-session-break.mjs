import assert from 'node:assert/strict'
import {mkdirSync, existsSync, copyFileSync} from 'node:fs'
import {join} from 'node:path'
import {setTimeout as wait} from 'node:timers/promises'
import {chromium} from 'playwright'
import {randomUUID} from 'node:crypto'
import {buildServer} from '../apps/server/index.ts'
import {panjatDefaults} from '../games/panjat-pinang/preset.ts'

const token = randomUUID()
const server = buildServer({token, gameId:'panjat-pinang', evalChat:false})
const origin = await server.listen({host:'127.0.0.1',port:0})
const socket = new WebSocket(origin.replace('http','ws')+'/ws')
let latest
socket.onmessage = e => { latest = JSON.parse(String(e.data)) }
const post = async (route, body = {}) => {
  const response = await fetch(origin+'/api/'+route,{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(body)})
  assert.ok(response.ok,`${route}: ${response.status}`)
  return response.json()
}
async function until(check, message, timeout=15000) {
  for (let i=0;i<timeout/50;i++) { if (check()) return; await wait(50) }
  assert.fail(message)
}
let seq=0
async function comment(user,message) {
  await post('simulate',{sessionId:latest.sessionId,event:{id:`record-${++seq}`,source:'simulator',timestamp:Date.now(),type:'COMMENT',user:{id:user,username:user},data:{message}}})
}

let browser, context
try {
  await post('config',{mode:'simulator',preset:{...panjatDefaults,tts:false,sessionBreak:{enabled:true,every:1,mode:'tap',baseTarget:1000,increment:250,tapSec:30,commentTarget:5,commentSec:20}}})
  browser=await chromium.launch({executablePath:existsSync(chromium.executablePath())?undefined:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
  mkdirSync('/tmp/panjat-break-video',{recursive:true})
  context=await browser.newContext({viewport:{width:720,height:1280},recordVideo:{dir:'/tmp/panjat-break-video',size:{width:720,height:1280}}})
  const page=await context.newPage()
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await post('session/start')
  await page.goto(origin+'/game/panjat-pinang',{waitUntil:'domcontentloaded'})
  await page.locator('canvas').waitFor()
  await wait(3500)
  await comment('PesertaSimulasi','PINANG')
  await page.locator('.pp-banner').filter({hasText:'ketik HADIR'}).waitFor()
  await wait(5500)
  await comment('PesertaSimulasi','HADIR')
  await until(()=>latest?.state?.runState==='CLIMBING','HADIR should start participant')
  await wait(9000)
  await comment('PesertaSimulasi','KELUAR')
  await until(()=>latest?.state?.sessionControl?.phase==='break-tap','rest session should begin')
  assert.equal(latest.state.sessionControl.target,1000)
  await wait(9000)
  await post('simulate',{sessionId:latest.sessionId,event:{id:`record-${++seq}`,source:'simulator',timestamp:Date.now(),type:'LIKE',user:{id:'viewer-a',username:'PenontonA'},data:{count:480}}})
  await until(()=>latest?.state?.sessionControl?.progress===480,'first tap batch should update progress')
  await comment('PesertaBerikutnya','PINANG')
  await wait(11000)
  await post('simulate',{sessionId:latest.sessionId,event:{id:`record-${++seq}`,source:'simulator',timestamp:Date.now(),type:'LIKE',user:{id:'viewer-b',username:'PenontonB'},data:{count:520}}})
  await until(()=>latest?.state?.sessionControl?.phase==='break-result' || latest?.state?.runState==='CALLING','tap target should complete')
  if (latest?.state?.sessionControl?.phase==='break-result') {
    assert.equal(latest.state.sessionControl.outcome,'target-met')
    await until(()=>latest?.state?.runState==='CALLING','completed rest should call next participant',10000)
  }
  await wait(7000)
  await wait(14000)
  assert.deepEqual(errors,[])
  const video=page.video()
  await context.close()
  const raw=await video.path()
  const outDir=join(process.cwd(),'recordings','panjat-pinang')
  mkdirSync(outDir,{recursive:true})
  const output=join(outDir,'sesi-istirahat-simulasi.webm')
  copyFileSync(raw,output)
  console.log(`[record:panjat] OK target=1000 rest=1 output=${output} approx=75s errors=${errors.length}`)
} finally {
  socket.close()
  await context?.close().catch(()=>{})
  await browser?.close().catch(()=>{})
  await server.close()
}
