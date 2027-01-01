import {chromium} from 'playwright'
import {buildServer} from '../apps/server/index.ts'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'

const token = randomUUID()
let streamStatus = 0
let closeCalls = 0
const liveStudio = {
  async status() {
    return {available: true, streamStatus, label: streamStatus === 2 ? 'live' : streamStatus === 1 ? 'paused' : 'offline'}
  },
  async start() {
    if (streamStatus !== 0) return {ok: false, available: true, alreadyLive: streamStatus === 2, streamStatus, detail: 'status tidak offline'}
    streamStatus = 2
    return {ok: true, available: true, alreadyLive: false, streamStatus: 2, detail: 'LIVE terverifikasi'}
  },
  async endStream() {
    if (streamStatus !== 2) return {ok: false, available: true, alreadyOffline: streamStatus === 0, streamStatus, detail: 'status bukan live'}
    streamStatus = 0
    return {ok: true, available: true, alreadyOffline: false, streamStatus: 0, detail: 'LIVE berakhir; Studio tetap terbuka'}
  },
  async stop() {
    closeCalls++
    return {ok: true, status: 'stopped', detail: 'Studio ditutup'}
  }
}
const server = buildServer({token, liveStudio, tunnel:{status:()=>({status:'ready',url:'https://same.example/game'}),control:()=>true}})
const origin = await server.listen({host:'127.0.0.1',port:0})
let browser
try {
  browser = await chromium.launch({
    executablePath:existsSync(chromium.executablePath())?undefined:'/usr/bin/chromium',
    args:['--enable-unsafe-swiftshader']
  })
  const page = await browser.newPage({deviceScaleFactor:0.5,viewport:{width:1140,height:720}})
  const errors=[]
  page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
  page.setDefaultTimeout(45000)
  const click=name=>{console.log(name);const button=page.getByRole('button',{name,exact:true});return name==='Hadiah'?button.click({force:true}):button.click()}
  const game=page.frameLocator('iframe')
  const settings=page.getByText('Sumber & pengaturan',{exact:false}).first()
  const start=page.getByRole('button',{name:'Mulai',exact:true})
  for(const suffix of ['', '#token=expired']){
    await page.goto(origin+'/dashboard'+suffix)
    await page.locator('.access').getByText(suffix?/kedaluwarsa/:/pribadi diperlukan/).waitFor()
    await page.locator('.access kbd',{hasText:'link'}).waitFor()
    await settings.waitFor()
    assert.ok(await start.isDisabled())
    assert.equal(page.url(),origin+'/dashboard')
  }
  await page.goto(origin+'/dashboard#token='+token)
  await settings.waitFor()
  await page.locator('select[name=mode]').waitFor({state:'attached'})
  console.log('OK pengaturan terkunci → tautan baru di tab yang sama')
  await page.getByRole('tab',{name:'Pengaturan Aplikasi'}).click()
  await page.getByRole('heading',{name:'Pengaturan Aplikasi',level:1}).waitFor()
  await page.getByRole('radio',{name:/Gelap/}).click()
  assert.equal(await page.locator('html').getAttribute('data-liveplay-theme'),'dark')
  assert.equal(await page.locator('body').evaluate(element=>getComputedStyle(element).backgroundColor),'rgb(16, 24, 22)')
  assert.equal(await page.locator('.app-settings-card').first().evaluate(element=>getComputedStyle(element).backgroundColor),'rgb(24, 37, 32)')
  assert.equal(await page.frameLocator('iframe').locator('html').getAttribute('data-liveplay-theme'),null,'tema Dashboard tidak boleh masuk ke halaman game iframe')
  await page.reload()
  assert.equal(await page.locator('html').getAttribute('data-liveplay-theme'),'dark','tema pilihan harus pulih setelah reload')
  await page.getByRole('tab',{name:'Pengaturan Aplikasi'}).click()
  await page.getByRole('radio',{name:/Terang/}).click()
  assert.equal(await page.locator('html').getAttribute('data-liveplay-theme'),'light')
  assert.equal(await page.locator('.app-settings-card').first().evaluate(element=>getComputedStyle(element).backgroundColor),'rgb(255, 254, 249)')
  console.log('OK tab Pengaturan Aplikasi: tema Terang/Gelap tersimpan lintas reload dan tidak mengubah game iframe')
  await page.getByRole('tab',{name:/6\. Simulator & Pantau/}).click()
  await click('Mulai')
  assert.equal(page.url(),origin+'/dashboard')
  await page.getByRole('tab',{name:/2\. Siaran LIVE/}).click()
  await page.getByRole('region',{name:'Kontrol siaran TikTok LIVE'}).getByText('Offline',{exact:true}).waitFor()
  await page.getByText('Siklus LIVE: OFF',{exact:false}).waitFor()
  await page.getByRole('button',{name:'Mulai LIVE',exact:true}).click()
  await page.getByRole('button',{name:'Konfirmasi mulai',exact:true}).click()
  await page.getByText('LIVE terdeteksi',{exact:true}).waitFor()
  await page.getByRole('button',{name:'Akhiri LIVE saja',exact:true}).click()
  await page.getByRole('button',{name:'Konfirmasi akhiri',exact:true}).click()
  await page.getByRole('region',{name:'Kontrol siaran TikTok LIVE'}).getByText('Offline',{exact:true}).waitFor()
  assert.equal(closeCalls,0)
  console.log('OK Dashboard LIVE status → start/end terkonfirmasi; loop OFF; Studio tidak ditutup')
  await page.getByRole('button',{name:'Atur jadwal loop…',exact:true}).click()
  await page.getByRole('dialog',{name:'Jadwalkan sesi LIVE'}).waitFor()
  await page.getByRole('combobox',{name:'Jumlah sesi LIVE'}).selectOption('3')
  await page.getByText('LIVE sesi 3',{exact:true}).waitFor()
  await page.getByRole('button',{name:'▶ Simpan & Uji Simulator',exact:true}).click()
  await page.getByText(/Siklus LIVE: TERJADWAL/).waitFor()
  await page.getByRole('button',{name:'Hentikan loop',exact:true}).click()
  await page.getByRole('alertdialog',{name:'Konfirmasi hentikan loop'}).getByRole('button',{name:'Konfirmasi hentikan'}).click()
  await page.getByText(/Siklus LIVE: DIHENTIKAN/).waitFor()
  assert.equal(closeCalls,0)
  console.log('OK popup jadwal jam lokal 2–12 sesi; arm menunggu slot; stop-loop membatalkan start')
  await page.getByRole('tab',{name:/6\. Simulator & Pantau/}).click()
  const followChoice=page.getByRole('combobox',{name:'Status follow (simulator)'})
  const simulatedComments=[]
  page.on('request',request=>{if(request.url().endsWith('/api/simulate') && request.method()==='POST'){
    const event=request.postDataJSON()?.event
    if(event?.type==='COMMENT') simulatedComments.push(event)
  }})
  await followChoice.selectOption('following')
  assert.equal(await followChoice.inputValue(),'following')
  await click('Kirim')
  assert.equal(simulatedComments.at(-1)?.user?.followStatus,'following')
  await followChoice.selectOption('not_following')
  await followChoice.selectOption('unknown')
  await game.getByText(/Budi/).first().waitFor()
  await click('Suka ×100')
  await click('Hadiah')
  await click('Ikuti')
  await click('Jeda')
  if(process.env.PREVIEW) await page.screenshot({path:process.env.PREVIEW,fullPage:true})
  await click('Lanjutkan')
  await page.getByRole('button',{name:'Jeda',exact:true}).waitFor()
  console.log('OK simulator, pause, and resume')
  await click('Reset')
  await click('Ya, reset')
  await page.getByRole('button',{name:'Mulai'}).waitFor()
  await game.locator('.label').waitFor({state:'detached'})
  await page.getByRole('tab',{name:/4\. Dialog & Reaksi/}).click()
  await page.locator('.sanjung-bank select').first().selectOption('FOLLOW')
  const clearBank=page.getByRole('button',{name:/Kosongkan Bank/})
  await clearBank.click()
  let bankDialog=page.getByRole('alertdialog',{name:'Kosongkan bank dialog?'})
  await bankDialog.waitFor()
  assert.equal(await bankDialog.getByRole('button',{name:'Batal',exact:true}).evaluate(button=>document.activeElement===button),true,'fokus awal berada di aksi aman')
  await page.keyboard.press('Escape')
  await bankDialog.waitFor({state:'detached'})
  assert.equal(await page.getByText(/kalimat dalam kategori/).count()>0,true,'batal mempertahankan panel bank')
  await clearBank.click()
  bankDialog=page.getByRole('alertdialog',{name:'Kosongkan bank dialog?'})
  await bankDialog.getByRole('button',{name:'Kosongkan bank',exact:true}).click()
  await page.locator('.sanjung-bank-body output').getByText(/dikosongkan/).waitFor()
  await page.getByRole('tab',{name:/3\. Gameplay/}).click()
  assert.equal(await page.getByRole('region',{name:'Impor bank S.A.N.J.U.N.G.'}).count(),0,'Gameplay tidak menampilkan bagian khusus impor')
  assert.equal(await page.getByRole('button',{name:/Impor JSON dari Teks/}).count(),0,'Gameplay tidak menyediakan tombol impor bank')
  const orderLimit=page.locator('select[name="nonFollowerOrderLimit"]')
  assert.deepEqual(await orderLimit.locator('option').evaluateAll(options=>options.map(option=>option.value)),['0','2','unlimited'],'Gameplay menyediakan tiga mode order tanpa mengubah kontrol prioritas antrean')
  const serveInterval=page.locator('input[name="serveIntervalSec"]')
  assert.equal(await serveInterval.inputValue(),'0','jeda sajian bawaan tidak mengubah pacing lama')
  await serveInterval.fill('12')
  const gameplayForm=serveInterval.locator('xpath=ancestor::form')
  await gameplayForm.getByRole('button',{name:'Simpan aturan gameplay'}).click()
  await gameplayForm.getByRole('status').getByText('Tersimpan').waitFor()
  const savedInterval=await page.evaluate(async token=>{
    const response=await fetch('/api/operator',{method:'POST',headers:{authorization:'Bearer '+token,'content-type':'application/json'},body:'{}'})
    return (await response.json()).preset.serveIntervalSec
  },token)
  assert.equal(savedInterval,12,'form Gameplay langsung menyimpan jeda sajian pada operator')
  console.log('OK Jeda antar penyajian tampil dan tersimpan tanpa reset')
  await page.getByRole('tab',{name:/4\. Dialog & Reaksi/}).click()
  await page.locator('.sanjung-bank select').first().selectOption('FOLLOW')
  assert.equal(await page.getByRole('button',{name:/Impor JSON dari Teks/}).count(),0,'tab Dialog & Reaksi tetap hanya mengelola bank')
  console.log('OK panel impor S.A.N.J.U.N.G. tidak tampil pada Gameplay maupun Dialog & Reaksi')
  console.log('OK popup bank S.A.N.J.U.N.G. bermerek: Escape membatalkan, konfirmasi menjalankan aksi')
  await page.getByRole('tab',{name:'Database Penonton'}).click()
  await page.getByRole('region',{name:'Database penonton'}).waitFor()
  await page.getByRole('tab',{name:'Profil penonton'}).waitFor()
  await page.getByRole('tab',{name:'Leaderboard Poin Bakso · Simulator'}).click()
  await page.getByRole('tabpanel',{name:'Leaderboard Poin Bakso · Simulator'}).waitFor()
  assert.equal(await page.getByRole('tabpanel',{name:'Profil penonton'}).count(),0)
  assert.equal(await page.locator('.database-stats').count(),0)
  const actionRects=await page.locator('.database-actions button').evaluateAll(buttons=>buttons.map(button=>{
    const rect=button.getBoundingClientRect();return {x:rect.x,y:rect.y,width:rect.width,height:rect.height}
  }))
  assert.equal(actionRects.length,3)
  assert.ok(actionRects.every(rect=>Math.abs(rect.y-actionRects[0].y)<1&&Math.abs(rect.width-actionRects[0].width)<1&&Math.abs(rect.height-actionRects[0].height)<1),'tombol data sejajar dan berukuran sama')
  const backupRect=await page.getByRole('button',{name:'Unduh Backup SQLite'}).evaluate(button=>{
    const rect=button.getBoundingClientRect();return {x:rect.x,width:rect.width,height:rect.height}
  })
  assert.ok(Math.abs(backupRect.x-actionRects[2].x)<1&&Math.abs(backupRect.width-actionRects[2].width)<1&&Math.abs(backupRect.height-actionRects[2].height)<1,'tombol backup sejajar dan berukuran sama dengan kolom kanan')
  await page.getByRole('button',{name:'Impor sumber JSON'}).waitFor()
  await page.getByRole('button',{name:'Hapus data sumber'}).waitFor()
  await page.getByRole('button',{name:'🔄 Reset Kuota Sesi Penonton',exact:true}).click()
  const quotaDialog=page.getByRole('alertdialog',{name:'Reset kuota sesi penonton?'})
  await quotaDialog.waitFor()
  await quotaDialog.getByRole('button',{name:'Batal',exact:true}).click()
  await quotaDialog.waitFor({state:'detached'})
  console.log('OK konfirmasi Database Penonton memakai popup Dashboard bersama')
  const sourceDownload=page.waitForEvent('download')
  await page.getByRole('button',{name:'Ekspor sumber JSON'}).click()
  assert.match((await sourceDownload).suggestedFilename(),/liveplay-warung-bakso-simulator-.*\.json/)
  await page.getByRole('region',{name:'Database penonton'}).getByRole('combobox',{name:'Sumber'}).selectOption('tikfinity')
  await page.getByRole('tab',{name:'Leaderboard Poin Bakso · TikFinity'}).waitFor()
  await page.getByRole('tab',{name:'Profil penonton'}).click()
  await page.getByRole('tabpanel',{name:'Profil penonton'}).waitFor()
  console.log('OK Database: kontrol ekspor/impor/hapus mengikuti sumber terpilih')
  // Verify standalone /game heartbeat updates header status pill without leaking private headers.
  const standalone=await browser.newPage({viewport:{width:270,height:480},deviceScaleFactor:.5})
  let privateHeaders=false
  await standalone.route('**/api/display',route=>{
    if(route.request().headers().authorization) privateHeaders=true
    return route.continue()
  })
  await standalone.goto(origin+'/game')
  await page.getByText('LIVE Studio aktif',{exact:true}).waitFor({timeout:30000})
  assert.equal(privateHeaders,false)
  await click('Sembunyikan')
  await page.getByText('Pratinjau 3D disembunyikan (hemat CPU/GPU).').waitFor()
  await click('Tampilkan')
  await standalone.close()
  console.log('OK standalone LIVE Studio status & preview toggle')
  await page.getByRole('tab',{name:/1\. Koneksi & Link/}).click()
  await settings.waitFor()
  const configResult=await page.evaluate(async ({token})=>{
    const headers={authorization:'Bearer '+token,'content-type':'application/json'}
    const current=await fetch('/api/operator',{method:'POST',headers,body:'{}'}).then(response=>response.json())
    const response=await fetch('/api/config',{method:'POST',headers,body:JSON.stringify({mode:'tikfinity',tikPort:65000,preset:current.preset})})
    return response.status
  },{token})
  assert.equal(configResult,200)
  await page.getByText('Mencoba ulang :65000…',{exact:true}).waitFor()
  await page.getByText('Frame masuk: 0 · event valid: 0',{exact:true}).waitFor()
  await page.getByText(/WebSocket belum tersambung.*port 65000/).waitFor()
  console.log('OK diagnostik TikFinity membedakan socket retrying dari frame/event masuk')
  assert.deepEqual(errors,[])
  console.log('OK dashboard → WS → WebGL → order → pause → reset')
} catch(err) { console.error(err); throw err } finally {
  await browser?.close()
  await server.close()
}
