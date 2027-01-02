import {chromium} from 'playwright'
import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {randomUUID} from 'node:crypto'
import {buildServer} from '../apps/server/index.ts'
import {giftMenu} from '../games/warung-bakso/gifts.ts'

// Pratinjau sintetis terisolasi; tidak memakai data penonton atau koneksi LIVE.
const app=buildServer({token:randomUUID(),evalChat:false})
const origin=await app.listen({host:'127.0.0.1',port:0})
const out='recordings/ui-symmetry'
mkdirSync(out,{recursive:true})
let browser
try {
  browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
  for(const width of [270,591,1080]) {
    const page=await browser.newPage({viewport:{width,height:Math.round(width*16/9)}})
    const errors=[]
    page.on('pageerror',error=>errors.push(error.message))
    let socket
    await page.routeWebSocket('**/ws',ws=>{socket=ws})
    await page.goto(origin+'/game')
    await page.waitForFunction(()=>Boolean(document.querySelector('canvas')))
    const base={version:1,gameId:'warung-bakso',sessionId:'layout-test',seq:1,status:'running',state:{
      customers:[],scores:[{id:'a',username:'Budi',points:8}],effects:{steam:0,lamp:0,rain:0},
      giftMenu:giftMenu(),giftMode:'v4-hype',menuStyle:'book',tts:false,quality:'medium',
      fever:{pct:0,active:false,remainingSec:0},likeGoal:{count:0,target:500},totalLikes:0
    }}
    socket.send(JSON.stringify(base))
    await page.locator('.menu-book-wrap').waitFor({state:'visible'})
    const menu=page.locator('.menu-book-wrap')
    const box=await menu.boundingBox()
    assert.ok(box && box.x>=0 && box.x+box.width<=width+1,`Buku Menu terpotong pada ${width}px`)
    assert.doesNotMatch(await page.locator('#root').innerText(),/Tangki Hype|Batas Overflow Hype|Penentu Ledakan/i)
    assert.equal(await page.locator('.hype-hud').count(),0)
    assert.deepEqual(errors,[])
    await page.screenshot({path:`${out}/warung-bakso-${width}.png`})
    socket.send(JSON.stringify({...base,seq:2,state:{...base.state,giftMode:'v3-legacy'}}))
    await page.locator('.gift-board').waitFor({state:'visible'})
    assert.equal(await page.locator('.gift-chip').count(),giftMenu().length,'mode legacy mempertahankan daftar gift kurasi')
    assert.equal(await page.locator('.menu-book-wrap').isVisible(),false)
    console.log(`OK Warung Bakso ${width}px: Buku Menu tanpa Tangki Hype`)
    await page.close()
  }
} finally {
  await browser?.close()
  await app.close()
}
