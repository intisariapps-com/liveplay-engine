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
  for(const width of [270,591,1080]) {
    const page=await browser.newPage({viewport:{width,height:Math.round(width*16/9)}})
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
        const rect=el=>{const r=el.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height,right:r.right,bottom:r.bottom}}
        const cards=[...document.querySelectorAll('.card')]
        const board=document.querySelector('.gift-board')
        const rows=[...document.querySelectorAll('.gift-row')]
        const chips=[...document.querySelectorAll('.gift-chip')]
        const fever=document.querySelector('.fever-bar')
        const slots=[...document.querySelectorAll('.spotlight,.chef-bubble,.cook-pill')]
        const root=document.querySelector('#root')
        const center=parseFloat(root.style.getPropertyValue('--shop-text-center'))
        const maxWidth=parseFloat(root.style.getPropertyValue('--shop-text-width'))
        const textBoxes=[...document.querySelectorAll('.gift-board,.hype-hud,.spotlight,.chef-bubble,.cook-pill,#call,.boards,.closing-banner,.closed-plaque,.shutter-rail')]
          .filter(el=>getComputedStyle(el).display!=='none' && !el.closest('[hidden]'))
          .map(el=>({className:el.className||el.id,...rect(el)}))
        return {cards:cards.map(rect),board:board?rect(board):null,boardRows:rows.length,chipCount:chips.length,
          center,maxWidth,textBoxes,
          fever:fever?rect(fever):null,
          boardPaused:board?.classList.contains('is-paused')??false,
          slots:slots.map(rect),cta:rect(document.querySelector('#call')),
          font:parseFloat(getComputedStyle(document.querySelector('.card-body')).fontSize),
          overflow:cards.some(el=>el.scrollHeight>el.clientHeight+1),
          messages:slots.map(el=>el.textContent),menu:document.querySelector('.menu').textContent}
      })
      assert.equal(metric.cards.length,1,'Blueprint V3 hanya menampilkan 1 kartu peringkat kanan bawah')
      assert.ok(metric.board && metric.boardRows===3 && metric.chipCount===13,'Blueprint V3 wajib menampilkan daftar 13 gift statis dalam 3 baris rapi')
      for(const box of metric.textBoxes){
        assert.ok(box.x>=metric.center-metric.maxWidth/2-1 && box.bottom>box.y && box.right<=metric.center+metric.maxWidth/2+1,`${box.className} melewati batas proyeksi toko: ${JSON.stringify(box)}`)
      }
      assert.ok(metric.board.y>=width*16/9*0.13,'daftar gift harus di bawah zona aman UI atas TikTok')
      assert.ok(metric.fever && metric.fever.y>=metric.board.bottom-1,'bar fever harus di bawah daftar gift 3 baris tanpa tumpang tindih')
      for(const slot of metric.slots) assert.ok(slot.y>=metric.fever.bottom-1,'slot pesan harus di bawah bar fever tanpa tumpang tindih')
      assert.ok(metric.cta.bottom<metric.cards[0].y,'CTA #call harus berada di atas kartu peringkat: '+JSON.stringify(metric))
      assert.ok(metric.cards[0].bottom<=width*16/9*0.90,'kartu peringkat harus di atas zona aman tombol bawah TikTok (10%): '+JSON.stringify(metric))
      assert.ok(metric.font>=Math.max(10,width*.027)-.5,'font peringkat harus tetap terbaca pada lebar toko')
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
    base.seq++
    socket.send(JSON.stringify({...base,state:{...base.state,giftMode:'v4-hype',likeParty:true,
      hype:{wave:2,energy:300,maxEnergy:3360,nextLevel:2,nextLevelLabel:'Suasana & Komedi',nextLevelIcon:'❄️',nextThreshold:336,
        levelThresholds:[112,336,784,1680,3360],unlockedLevels:[1],overflowBank:450,finaleLockSec:0,sniping:true,likeCount:500,likeTarget:500}}}))
    await page.waitForTimeout(450)
    const v4=await page.evaluate(()=>{
      const root=document.querySelector('#root')
      const center=parseFloat(root.style.getPropertyValue('--shop-text-center'))
      const maxWidth=parseFloat(root.style.getPropertyValue('--shop-text-width'))
      const boxes=[...document.querySelectorAll('.hype-hud,.spotlight,#call,.boards')]
        .filter(el=>!el.hidden && getComputedStyle(el).display!=='none')
        .map(el=>{const r=el.getBoundingClientRect();return {name:el.className||el.id,left:r.left,right:r.right,top:r.top,bottom:r.bottom,width:r.width}})
      return {center,maxWidth,boxes,title:document.querySelector('.spotlight .sp-text b')?.textContent}
    })
    assert.equal(v4.title,'Pesta Like!')
    for(const box of v4.boxes) assert.ok(box.left>=v4.center-v4.maxWidth/2-1 && box.right<=v4.center+v4.maxWidth/2+1,
      `V4 ${width}px ${box.name} melewati batas toko: ${JSON.stringify(box)}`)
    const hypeBox=v4.boxes.find(box=>box.name==='hype-hud')
    const bannerBox=v4.boxes.find(box=>box.name.startsWith('spotlight'))
    assert.ok(hypeBox && bannerBox && hypeBox.bottom<=bannerBox.top+1,
      `V4 ${width}px banner menumpuk header: ${JSON.stringify({hypeBox,bannerBox})}`)
    const v4File=`v4-like-${width}.png`
    await page.screenshot({path:`${out}/${v4File}`})
    images.push(v4File)
    console.log(`OK ${width}px V4 Like`)
    for(const [name,extra] of [
      ['v5-dialogue',{dialogue:{id:1,text:'Kak PelangganNamaPanjang, warung senang kamu mampir!',category:'JOIN'},
        customers:[{id:'v5',source:'simulator',username:'PelangganNamaPanjang',phase:'EATING',seat:0}],egoTitles:[{id:'v5',title:'Sultan Warung'}]}],
      ['v5-drama',{drama:{id:1,kind:'broth-fortune',title:'Ramalan Kuah',text:'Kuah hangat meramal hari cerah!',remainingMs:20000,responded:false}}]
    ]){
      base.seq++
      socket.send(JSON.stringify({...base,state:{...base.state,...extra}}))
      await page.waitForTimeout(450)
      const v5=await page.evaluate(()=>{
        const root=document.querySelector('#root')
        const center=parseFloat(root.style.getPropertyValue('--shop-text-center'))
        const maxWidth=parseFloat(root.style.getPropertyValue('--shop-text-width'))
        const spot=document.querySelector('.spotlight')
        const header=document.querySelector('.hype-hud')
        const label=document.querySelector('.label[data-title]')
        const rect=el=>{const r=el.getBoundingClientRect();return {left:r.left,right:r.right,top:r.top,bottom:r.bottom}}
        return {center,maxWidth,spot:spot?rect(spot):null,header:header?rect(header):null,
          text:spot?.textContent??'',labelFont:label?parseFloat(getComputedStyle(label,'::before').fontSize):null,
          labelTitle:label?.getAttribute('data-title')??null}
      })
      assert.ok(v5.spot && v5.spot.left>=v5.center-v5.maxWidth/2-1 && v5.spot.right<=v5.center+v5.maxWidth/2+1,
        `V5 ${width}px ${name} melewati batas toko: ${JSON.stringify(v5)}`)
      assert.ok(v5.header && v5.spot.top>=v5.header.bottom-1,`V5 ${width}px ${name} menumpuk header`)
      if(name==='v5-dialogue'){
        assert.match(v5.text,/PelangganNamaPanjang/)
        assert.equal(v5.labelTitle,'Sultan Warung')
        assert.ok(v5.labelFont>=7,'gelar harus terbaca pada lebar ponsel')
      } else assert.match(v5.text,/Ramalan Kuah/)
      const file=`${name}-${width}.png`
      await page.screenshot({path:`${out}/${file}`});images.push(file)
      console.log(`OK ${width}px ${name}`)
    }
    base.seq++
    socket.send(JSON.stringify({...base,state:{...base.state,liveSession:{durationSec:60,elapsedSec:60,remainingSec:0,phase:'closed'},servedTotal:12}}))
    await page.waitForTimeout(550)
    const closing=await page.evaluate(()=>{
      const root=document.querySelector('#root')
      const center=parseFloat(root.style.getPropertyValue('--shop-text-center'))
      const maxWidth=parseFloat(root.style.getPropertyValue('--shop-text-width'))
      const boxes=[...document.querySelectorAll('.closed-plaque,.shutter-rail')].map(el=>{
        const r=el.getBoundingClientRect();return {name:el.className,left:r.left,right:r.right}
      })
      return {center,maxWidth,visible:!document.querySelector('.closing-shutter').hidden,boxes}
    })
    assert.equal(closing.visible,true,'plakat tutup harus tampil')
    for(const box of closing.boxes) assert.ok(box.left>=closing.center-closing.maxWidth/2-1 && box.right<=closing.center+closing.maxWidth/2+1,
      `Penutup ${width}px ${box.name} melewati batas toko: ${JSON.stringify(box)}`)
    const closedFile=`closed-${width}.png`
    await page.screenshot({path:`${out}/${closedFile}`})
    images.push(closedFile)
    console.log(`OK ${width}px closed`)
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
