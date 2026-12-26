import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync,writeFileSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {buildServer} from '../apps/server/index.ts'
import {giftMenu} from '../games/warung-bakso/gifts.ts'

// Synthetic renderer fixtures: no LIVE connection or viewer records.
const token=randomUUID()
const app=buildServer({token,evalChat:false})
const origin=await app.listen({host:'127.0.0.1',port:0})
const out='recordings/ui-symmetry'
mkdirSync(out,{recursive:true})
let browser
try {
  browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
  const images=[]
  for(const width of [270,1080]) {
    const page=await browser.newPage({viewport:{width,height:width*16/9}})
    const errors=[]
    page.on('pageerror',e=>errors.push(e.message))
    let socket
    await page.routeWebSocket('**/ws',ws=>{socket=ws})
    await page.goto(origin+'/game')
    await page.waitForFunction(()=>!!document.querySelector('canvas'))
    const base={version:1,gameId:'warung-bakso',sessionId:'layout-test',seq:1,status:'running',state:{
      customers:[],scores:[{id:'a',username:'Budi',points:8},{id:'b',username:'Sari',points:6},{id:'c',username:'Rian',points:4}],
      effects:{steam:0,lamp:0,rain:0},giftMenu:giftMenu(),tts:false,quality:'medium'
    }}
    const cases=[
      ['idle',{}],
      ['gift',{thanks:{kind:'GIFT',username:'Budi',giftName:'Rose',count:3},effects:{steam:0,lamp:0,rain:0,flower:2500}}],
      ['serving',{customers:[{id:'long',source:'simulator',username:'PelangganNamaSangatPanjang',phase:'RECEIVING',seat:0,variant:'spicy'}]}],
      ['busy',{customers:Array.from({length:8},(_,i)=>({id:String(i),source:'simulator',username:'Pemain '+i,phase:i<4?'EATING':'WAITING',seat:i<4?i:null})),thanks:{kind:'GIFT',username:'NamaPendukungSangatPanjang',giftName:'Galaxy',count:999},giftQueue:{pending:2,compact:0},tables:[{bowls:3,spilled:true},{bowls:0,spilled:false},{bowls:0,spilled:false},{bowls:0,spilled:false}]}],
      ['paused',{}]
    ]
    for(const [name,extra] of cases){
      base.seq++
      socket.send(JSON.stringify({...base,status:name==='paused'?'paused':'running',state:{...base.state,...extra}}))
      await page.waitForTimeout(450)
      const metric=await page.evaluate(()=>{
        const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,bottom:r.bottom}}
        const cards=[...document.querySelectorAll('.card')]
        const board=document.querySelector('.gift-board')
        const rows=[...document.querySelectorAll('.gift-row')]
        const chips=[...document.querySelectorAll('.gift-chip')]
        const fever=document.querySelector('.fever-bar')
        const slots=[...document.querySelectorAll('.spotlight,.chef-bubble,.cook-pill')]
        return {cards:cards.map(rect),board:board?rect(board):null,boardRows:rows.length,chipCount:chips.length,
          fever:fever?rect(fever):null,
          boardPaused:board?.classList.contains('is-paused')??false,
          slots:slots.map(rect),cta:rect(document.querySelector('#call')),
          font:parseFloat(getComputedStyle(document.querySelector('.card-body')).fontSize),
          overflow:cards.some(el=>el.scrollHeight>el.clientHeight+1),
          messages:slots.map(el=>el.textContent),menu:document.querySelector('.menu').textContent}
      })
      assert.equal(metric.cards.length,1,'Blueprint V3 hanya menampilkan 1 kartu peringkat kanan bawah')
      assert.ok(metric.board && metric.boardRows===3 && metric.chipCount===13,'Blueprint V3 wajib menampilkan daftar 13 gift statis dalam 3 baris rapi')
      assert.ok(metric.board.y>=width*16/9*0.13,'daftar gift harus di bawah zona aman UI atas TikTok')
      assert.ok(metric.fever && metric.fever.y>=metric.board.bottom-1,'bar fever harus di bawah daftar gift 3 baris tanpa tumpang tindih')
      assert.ok(metric.cta.bottom<metric.cards[0].y,'CTA #call harus berada di atas kartu peringkat: '+JSON.stringify(metric))
      assert.ok(metric.cards[0].bottom<=width*16/9*0.90,'kartu peringkat harus di atas zona aman tombol bawah TikTok (10%): '+JSON.stringify(metric))
      assert.ok(metric.font>=11*width/270)
      assert.equal(metric.overflow,false,'card text overflows')
      assert.ok(metric.slots.length<=1,'multiple competing messages')
      assert.match(metric.menu,/Rose.*Hujan Mawar/)
      if(name==='paused') assert.equal(metric.boardPaused,true,'daftar gift harus meredup saat sesi dijeda')
      if(name==='busy') {assert.match(metric.messages.join(' '),/999× Galaxy/);assert.match(metric.messages.join(' '),/2 antre/)}
      if(name==='paused') assert.equal(metric.slots.length,0)
      const file=`${name}-${width}.png`
      await page.screenshot({path:`${out}/${file}`})
      images.push(file)
      console.log(`OK ${width}px ${name}`)
    }
    if(width===270){
      assert.equal(await page.locator('.gift-row').count(),3,'wajib 3 baris statis (Cuaca 4, Lucu 4, Sultan 5)')
      assert.equal(await page.locator('.gift-chip').count(),13,'seluruh 13 gift wajib tampil utuh sekaligus')
      console.log('OK 270px static 3-row gift board renders all 13 gifts cleanly')
    }
    assert.deepEqual(errors,[])
    await page.close()
  }
  const dashboard=await browser.newPage()
  await dashboard.goto(origin+'/dashboard#token='+token)
  await dashboard.waitForSelector('.gift-grid button')
  assert.equal(await dashboard.locator('.gift-grid button').count(),13)
  assert.match(await dashboard.locator('.gift-catalog').innerText(),/belum.*tersedia|belum diverifikasi/i)
  await dashboard.getByRole('button',{name:'Mulai',exact:true}).click()
  await dashboard.locator('.gift-grid button').first().waitFor({state:'visible'})
  const response=dashboard.waitForResponse(r=>r.url().endsWith('/api/simulate'))
  await dashboard.locator('.gift-grid button').filter({hasText:'Petir'}).click()
  const giftResponse=await response
  assert.equal(giftResponse.request().postDataJSON().event.data.giftId,'lightning')
  assert.equal((await giftResponse.json()).result,'accepted')
  console.log('OK dashboard 13 konsep simulator')
  await dashboard.close()
  writeFileSync(`${out}/index.html`,`<!doctype html><html lang="id"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Hasil layout LivePlay</title><style>body{font:16px system-ui;background:#173d35;color:#fffbe8;margin:24px}main{display:flex;flex-wrap:wrap;gap:20px}figure{margin:0}img{width:270px;height:480px}figcaption{padding:8px 0}a{color:#ffe899}</style><h1>LivePlay · hasil layout</h1><p>Render Chromium dengan data sintetis. Bukan tangkapan TikTok LIVE. Klik gambar untuk ukuran asli.</p><main>${images.map(f=>`<figure><a href="${f}"><img src="${f}" alt="${f}"></a><figcaption>${f}</figcaption></figure>`).join('')}</main></html>`)
} finally {await browser?.close();await app.close()}
