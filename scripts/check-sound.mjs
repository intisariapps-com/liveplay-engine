import {chromium} from 'playwright'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {buildServer} from '../apps/server/index.ts'
import {randomUUID} from 'node:crypto'

const token=randomUUID()
const server=buildServer({token,clock:false})
const base=await server.listen({host:'127.0.0.1',port:0})
let browser
try {
  browser=await chromium.launch({
    executablePath:existsSync(chromium.executablePath())?undefined:'/usr/bin/chromium',
    args:['--enable-unsafe-swiftshader','--autoplay-policy=user-gesture-required']
  })
  const context=await browser.newContext({viewport:{width:300,height:540},deviceScaleFactor:0.6})
  const page=await context.newPage()
  page.setDefaultTimeout(25000)
  await page.addInitScript(()=>{
    window.playing=[]
    const play=HTMLMediaElement.prototype.play
    HTMLMediaElement.prototype.play=function(){
      if(!window.playing.includes(this)) window.playing.push(this)
      return play.call(this)
    }
  })
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  const post=async(path,body={})=>{
    const res=await fetch(base+'/api/'+path,{method:'POST',headers:{authorization:'Bearer '+token,
      'content-type':'application/json'},body:JSON.stringify(body)})
    assert.equal(res.status,200)
  }
  await page.goto(base+'/game')
  await page.locator('canvas').waitFor()
  await post('session/start')
  const sound=async (scene,clip=scene)=>{
    await page.locator('[data-playing="'+scene+'"], #enable-sound:not([hidden])').first().waitFor()
    if(await page.locator('#enable-sound').isVisible()) await page.locator('#enable-sound').click()
    await page.locator('[data-playing="'+scene+'"]').waitFor({state:'attached'})
    await page.waitForFunction(name=>window.playing.some(el=>el.src.endsWith(name+'.mp3') &&
      !el.paused && el.volume>0.05 && el.volume<=0.35 && el.currentTime>0),clip)
    console.log('playback',scene)
  }
  await sound('warung')
  for(const mode of ['angin','hujan']){
    await post('ambience',{mode,volume:40})
    await sound(mode)
  }
  await post('ambience',{mode:'petir',volume:40})
  await sound('petir','hujan')
  await post('session/pause')
  await page.locator('[data-playing="off"]').waitFor({state:'attached'})
  await post('session/resume')
  await sound('petir','hujan')
  await post('ambience',{mode:'hujan',volume:0})
  await page.waitForFunction(()=>window.playing.every(el=>el.paused))
  await post('ambience',{mode:'hujan',volume:40})
  await sound('hujan')
  assert.equal(await page.evaluate(()=>window.playing.filter(el=>el.src.endsWith('hujan.mp3')).length),1)
  await post('ambience',{mode:'off',volume:40})
  await page.locator('[data-playing="off"]').waitFor({state:'attached'})
  await post('ambience',{mode:'auto',volume:30})
  await page.goto(base+'/dashboard#token='+token)
  const previewFrame=page.frameLocator('iframe')
  await previewFrame.locator('[data-playing="preview"]').waitFor({state:'attached'})
  await page.getByRole('button',{name:'Suara: Mati',exact:true}).click()
  await previewFrame.locator('[data-playing="warung"], #enable-sound:not([hidden])').first().waitFor()
  if(await previewFrame.locator('#enable-sound').isVisible()) await previewFrame.locator('#enable-sound').click()
  await previewFrame.locator('[data-playing="warung"]').waitFor({state:'attached'})
  const other=await page.context().newPage()
  await other.goto(base+'/game')
  await other.waitForTimeout(1200)
  await other.locator('[data-playing="off"]').waitFor({state:'attached',timeout:5000})
  assert.equal(await other.locator('#enable-sound').isVisible(),false, 'late game must remain muted, not request autoplay')
  await page.getByRole('button',{name:'Suara: Aktif',exact:true}).click()
  await previewFrame.locator('[data-playing="preview"]').waitFor({state:'attached'})
  await other.waitForTimeout(1200)
  await other.locator('[data-playing="warung"], #enable-sound:not([hidden])').first().waitFor()
  await other.close()
  assert.deepEqual(errors,[])
  console.log('OK pause, resume, mute, silent preview default and opt-in preview sound')
} finally {await browser?.close();await server.close()}
