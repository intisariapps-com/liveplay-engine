import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'
import {existsSync} from 'node:fs'
import {setTimeout as wait} from 'node:timers/promises'
import {chromium} from 'playwright'
import {buildServer} from '../apps/server/index.ts'
import {panjatDefaults} from '../games/panjat-pinang/preset.ts'

const token = randomUUID()
const server = buildServer({token, gameId:'panjat-pinang',evalChat:false})
const origin = await server.listen({host:'127.0.0.1',port:0})
const socket = new WebSocket(origin.replace('http','ws')+'/ws')
let latest
socket.onmessage = e => {latest = JSON.parse(String(e.data))}
const post = async (route, body = {}) => {
  const response = await fetch(origin+'/api/'+route,{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify(body)})
  assert.ok(response.ok,`${route}: ${response.status}`)
  return response.json()
}
async function until(check, message) {
  for (let i=0;i<160;i++) {if (check()) return; await wait(50)}
  assert.fail(message)
}
let sequence = 0
async function comment(user, message) {
  return post('simulate',{sessionId:latest.sessionId,event:{id:`browser-${++sequence}`,source:'simulator',timestamp:Date.now(),type:'COMMENT',user:{id:user,username:user},data:{message}}})
}
async function begin(user) {
  await comment(user,'HADIR')
  await until(()=>latest?.state?.climber?.id === user,'countdown should start participant')
}
let browser
try {
  await post('config',{mode:'simulator',preset:{...panjatDefaults,tts:false}})
  browser = await chromium.launch({executablePath:existsSync(chromium.executablePath())?undefined:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader']})
  const page = await browser.newPage({viewport:{width:1280,height:900}})
  const overlay = await browser.newPage({viewport:{width:360,height:640}})
  const errors=[]
  for (const p of [page,overlay]) p.on('pageerror',e=>errors.push(e.message))
  console.log('Opening Dashboard')
  await page.goto(origin+'/dashboard#token='+token)
  await page.getByRole('tab',{name:/3\. Gameplay/}).click()
  console.log('Opening break controls')
  const panel=page.locator('section').filter({has:page.getByRole('heading',{name:'Sesi Istirahat',exact:true})})
  await panel.getByLabel('Aktifkan sesi istirahat').check()
  await panel.getByLabel('Istirahat setiap peserta selesai').fill('1')
  await panel.getByLabel('Batas waktu tap (detik)',{exact:true}).fill('5')
  await panel.getByLabel('Komentar baru dari akun berbeda').fill('2')
  await panel.getByLabel('Batas waktu komentar pengganti (detik)').fill('5')
  await Promise.all([page.waitForResponse(r=>r.url().endsWith('/api/live') && r.ok()), panel.getByRole('button',{name:'Simpan sesi istirahat'}).click()])
  console.log('Saved configuration')
  const operator=await post('operator')
  assert.equal(operator.preset.sessionBreak.enabled,true)
  assert.equal(operator.preset.sessionBreak.every,1)
  await post('session/start')
  await overlay.goto(origin+'/game/panjat-pinang')
  await comment('PesertaA','PINANG')
  await overlay.locator('.pp-banner').filter({hasText:'ketik HADIR'}).waitFor()
  await comment('PesertaB','HADIR')
  assert.equal(latest.state.runState,'CALLING')
  console.log('Checking presence')
  await begin('PesertaA')
  await comment('PesertaA','KELUAR')
  await until(()=>latest?.state?.sessionControl?.phase==='break-tap','first break should begin')
  assert.equal(latest.state.sessionControl.target,1000)
  await overlay.locator('.pp-break-follow').waitFor({state:'visible'})
  await comment('PesertaB','PINANG')
  await post('simulate',{sessionId:latest.sessionId,event:{id:'browser-likes',source:'simulator',timestamp:Date.now(),type:'LIKE',user:{id:'tap',username:'Tap'},data:{count:1000}}})
  await until(()=>latest?.state?.runState==='CALLING','tap completion should call next participant')
  console.log('First tap target completed')
  await begin('PesertaB')
  await comment('PesertaB','KELUAR')
  await until(()=>latest?.state?.sessionControl?.phase==='break-tap','second break should begin')
  assert.equal(latest.state.sessionControl.target,1250)
  await comment('PesertaC','PINANG')
  await until(()=>latest?.state?.sessionControl?.phase==='break-comments','tap deadline should open comment fallback')
  await comment('viewer1','Halo kampung')
  await comment('viewer1','Halo lagi')
  assert.equal(latest.state.sessionControl.progress,1)
  await comment('viewer2','Salam semua')
  await until(()=>latest?.state?.runState==='CALLING','unique comments should resume queue')
  console.log('Comment fallback completed')
  await panel.getByRole('combobox',{name:/Mode istirahat/}).selectOption('read-comments')
  await Promise.all([page.waitForResponse(r=>r.url().endsWith('/api/live') && r.ok()), panel.getByRole('button',{name:'Simpan sesi istirahat'}).click()])
  await begin('PesertaC')
  await comment('PesertaC','KELUAR')
  await until(()=>latest?.state?.sessionControl?.phase==='break-reading','updated mode should apply at next break')
  await comment('viewer3','Salam dari penonton')
  await panel.getByRole('button',{name:'Bacakan',exact:true}).click()
  await until(()=>latest?.state?.sessionControl?.reading?.text==='Salam dari penonton','selected comment should reach overlay')
  const breakId=latest.state.sessionControl.id
  await panel.getByRole('button',{name:'Perpanjang 15 detik'}).click()
  await until(()=>latest?.state?.sessionControl?.remainingMs>60000,'operator extension should update shared state')
  await panel.getByRole('button',{name:'Lanjut antrean',exact:true}).click()
  await until(()=>latest?.state?.sessionControl?.phase==='idle','operator resume should finish break')
  const stale = await fetch(origin+'/api/host',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:JSON.stringify({sessionId:latest.sessionId,requestId:randomUUID(),action:`pp-resume-${breakId}`})})
  assert.equal(stale.status,409)
  assert.deepEqual(errors,[])
  console.log('PASS Dashboard settings, presence, tap increase, unique-comment fallback, reading, extend/resume and stale action')
} catch (error) {
  console.error(error)
  throw error
} finally {
  socket.close()
  await browser?.close()
  await server.close()
}
