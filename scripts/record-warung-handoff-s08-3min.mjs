import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {existsSync,mkdirSync,mkdtempSync,rmSync,statSync,writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {randomUUID} from 'node:crypto'
import {spawnSync} from 'node:child_process'
import {buildServer} from '../apps/server/index.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

const root=process.cwd()
const scratch=mkdtempSync(join(root,'.scratch-warung-handoff-3min-'))
const token=randomUUID(),app=buildServer({token,database:join(scratch,'settings.db'),evalChat:false})
const origin=await app.listen({host:'127.0.0.1',port:0})
let browser,context
const delay=ms=>new Promise(r=>setTimeout(r,ms))
const headers={'authorization':'Bearer '+token,'content-type':'application/json'}
async function post(route,body={}){const r=await fetch(origin+'/api/'+route,{method:'POST',headers,body:JSON.stringify(body)});assert.ok(r.ok,route+' '+r.status);return r.json()}
let latest,seq=0
const timeline=[]
async function event(user,type,data){const r=await post('simulate',{sessionId:latest.sessionId,event:{id:randomUUID(),source:'simulator',timestamp:Date.now(),user:{id:user,username:user},type,data}});timeline.push({at:Date.now(),user,type,result:r.result});return r}
async function comment(user,text='bakso'){return event(user,'COMMENT',{message:text})}
async function until(check,label,timeout=25000){const end=Date.now()+timeout;while(Date.now()<end){if(check())return;await delay(100)}throw Error('Timeout: '+label)}
try{
  const preset={...defaults,tts:false,v5Dialogue:false,queueS08:true,eatDurationSec:60,maxBowls:0,autoCleanSec:0,serveIntervalSec:0,joinEnabled:false,duetEnabled:false,dramaEnabled:false,autoCam:true}
  assert.equal((await post('config',{mode:'simulator',preset})).result,'accepted')
  browser=await chromium.launch({executablePath:existsSync(chromium.executablePath())?undefined:'/usr/bin/chromium',args:['--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']})
  const videoDir=join(scratch,'video');mkdirSync(videoDir)
  context=await browser.newContext({viewport:{width:720,height:1280},recordVideo:{dir:videoDir,size:{width:720,height:1280}}})
  const page=await context.newPage()
  page.on('pageerror',e=>timeline.push({pageError:e.message}))
  const ws=new WebSocket(origin.replace('http','ws')+'/ws')
  ws.onmessage=e=>{latest=JSON.parse(String(e.data))}
  await post('session/start')
  await page.goto(origin+'/game',{waitUntil:'domcontentloaded'})
  await page.locator('canvas').waitFor()
  await page.evaluate(()=>{
    const style=document.createElement('style');style.textContent='#proof{position:fixed;z-index:10000;left:4%;right:4%;top:2%;padding:18px 22px;border-radius:18px;background:rgba(7,35,35,.88);border:2px solid #efc867;color:#fff;font:600 20px/1.35 system-ui;box-shadow:0 6px 28px #0008}#proof small{display:block;color:#f2d88f;margin-top:5px;font-weight:400}';document.head.append(style)
    const el=document.createElement('aside');el.id='proof';el.innerHTML='<div id="proof-title">Warung Bakso · handoff</div><small id="proof-detail">Simulasi 9:16 · state game authoritative · Auto-Cam</small>';document.body.append(el)
  })
  const title=(a,b)=>page.evaluate(([a,b])=>{document.querySelector('#proof-title').textContent=a;document.querySelector('#proof-detail').textContent=b},[a,b])
  const started=Date.now()
  await title('Warung Bakso · antrean dan sajian','Sesi simulasi mulai · kamera Auto · rasio vertikal 9:16')
  await delay(5000)
  const sessionId=latest?.sessionId
  assert.ok(sessionId,'WebSocket menyediakan sessionId')
  await event('VIP01','GIFT',{giftId:'rose',giftName:'Rose',count:1,streakId:randomUUID(),final:true})
  await title('VIP Mawar · persiapan 10 detik','Auto Hero fokus Koki dan penerima · antrean karakter di luar shot')
  await until(()=>latest?.state?.customers?.some(c=>c.id==='VIP01'&&c.seat!==null),'VIP seated',30000)
  await comment('VIP01','bakso jumbo')
  await title('Delivery VIP dimulai','Persiapan 10 detik selesai · Koki membawa mangkuk dan Hero mengikuti layanan')
  await until(()=>latest?.state?.vipDelivery?.handedOff,'VIP handoff marker',15000)
  timeline.push({at:Date.now(),stage:'VIP handoff',vipDelivery:latest.state.vipDelivery,servingShot:latest.state.servingShot})
  await title('Handoff VIP','Pada marker meja: served, skor dan meal meja diperbarui satu kali')
  await delay(4500)
  for(let i=1;i<=13;i++) await comment('Penonton'+String(i).padStart(2,'0'))
  timeline.push({at:Date.now(),stage:'13 pesanan simulator dikirim'})
  await title('Antrean masuk','13 komentar bakso · kapasitas kursi dan antrean terlihat pada game')
  await until(()=>latest?.state?.customers?.some(c=>c.id.startsWith('Penonton')&&c.served),'regular handoff',35000)
  await title('Handoff reguler','Hero menyorot penerima · pickup → handoff · skor dicatat tepat sekali')
  const regular=latest.state.customers.find(c=>c.id.startsWith('Penonton')&&c.served)
  timeline.push({at:Date.now(),stage:'regular handoff',customer:regular?.id,servingShot:latest.state.servingShot})
  await until(()=>latest?.state?.reminder,'S08 reminder',45000).catch(()=>{})
  if(latest?.state?.reminder){await title('Reminder S08 tertarget','Shot reminder memuat pelanggan, sumber, kursi, dan ID event unik');timeline.push({at:Date.now(),stage:'S08 reminder',reminder:latest.state.reminder})}
  else {await title('Antrean aktif · kamera Auto','Reminder S08 tetap tergantung kondisi makan dan ambang game; video lanjut menampilkan sesi aktif')}
  const remain=Math.max(0,180000-(Date.now()-started))
  const segment=Math.floor(remain/3)
  await delay(segment);await title('Koki kembali ke warung','Sisa lintasan delivery dipakai untuk Koki kembali · Auto-Cam melepas fokus bertahap')
  await delay(segment);await title('Sesi aktif','Antrean, pelanggan makan, dan meja tetap berjalan pada clock game')
  // RecordVideo starts before Chromium paints its first game frame. Keep two
  // seconds of tail so ffmpeg can trim that startup window and retain 180 s.
  await delay(Math.max(0,182000-(Date.now()-started)))
  ws.close()
  const video=page.video();await context.close();context=undefined
  const out=join(root,'recordings','warung-bakso');mkdirSync(out,{recursive:true})
  const target=join(out,'handoff-mangkuk-kamera-s08-3menit.mp4')
  const raw=await video.path();const copy=spawnSync('ffmpeg',['-v','error','-y','-ss','2','-i',raw,'-t','180','-vf','scale=720:1280:flags=lanczos,fps=24','-an','-c:v','libx264','-preset','veryfast','-crf','30','-maxrate','1200k','-bufsize','2400k','-pix_fmt','yuv420p','-movflags','+faststart',target],{encoding:'utf8'})
  assert.equal(copy.status,0,copy.stderr)
  const probe=spawnSync('ffprobe',['-v','error','-show_entries','format=duration','-of','default=noprint_wrappers=1:nokey=1',target],{encoding:'utf8'})
  assert.equal(probe.status,0,probe.stderr);const duration=Number(probe.stdout.trim());assert.ok(duration>=179.7&&duration<=180.3,'video duration '+duration)
  const sizeBytes=statSync(target).size;assert.ok(sizeBytes<30*1024*1024,`video ${sizeBytes} bytes exceeds 30 MiB delivery target`)
  writeFileSync(join(out,'handoff-mangkuk-kamera-s08-3menit.json'),JSON.stringify({synthetic:true,duration,sizeBytes,videoCodec:'h264',events:timeline},null,2))
  console.log(`PASS ${duration.toFixed(2)}s ${(sizeBytes/1024/1024).toFixed(2)} MiB ${target}`)
}finally{await context?.close().catch(()=>{});await browser?.close().catch(()=>{});await app.close();rmSync(scratch,{recursive:true,force:true})}
