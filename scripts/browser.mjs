import {chromium} from 'playwright'
import {buildServer} from '../apps/server/index.ts'
import {existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {randomUUID} from 'node:crypto'

const token = randomUUID()
const server = buildServer({token})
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
  const click=name=>{console.log(name);return page.getByRole('button',{name,exact:true}).click()}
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
  const host=name=>page.getByRole('button',{name,exact:true})
  const cook=host('Masak bakso')
  const clean=host('Bersihkan meja')
  await cook.waitFor()
  assert.ok(await cook.isDisabled())
  await click('Mulai')
  assert.equal(page.url(),origin+'/dashboard')
  // Collect transitions even if Chromium paints slowly on a software GPU.
  await game.locator('[data-chef]').evaluate(root=>{
    window.phases=[]
    new MutationObserver(()=>window.phases.push(root.dataset.chef))
      .observe(root,{attributes:true,attributeFilter:['data-chef']})
  })
  await click('Masak bakso')
  await page.locator('[data-batches="1"]').waitFor()
  assert.equal(await page.getByText('1 poin',{exact:true}).count(),0)
  await click('Bersihkan meja')
  await click('Kirim')
  await game.getByText('Budi',{exact:true}).waitFor()
  await click('Suka ×100')
  await click('Hadiah')
  await click('Ikuti')
  await click('Jeda')
  if(process.env.PREVIEW) await page.screenshot({path:process.env.PREVIEW,fullPage:true})
  assert.equal(await page.locator('[data-kind="preview"]').count(),1)
  assert.ok(await cook.isDisabled() && await clean.isDisabled())
  await click('Lanjutkan')
  await page.getByText('1 poin',{exact:true}).waitFor({timeout:30000})
  await page.locator('[data-batches="1"][data-cleanups="1"]').waitFor()
  const phases=await game.locator('[data-chef]').evaluate(()=>window.phases)
  for(const phase of ['prepare','cook','done','clean']) assert.ok(phases.includes(phase),phase)
  console.log('OK host, chef progress, concurrent order and score')
  await click('Reset')
  await click('Ya, reset')
  await page.getByRole('button',{name:'Mulai'}).waitFor()
  await game.locator('.label').waitFor({state:'detached'})
  await page.locator('[data-batches="0"][data-cleanups="0"]').waitFor()
  // An active preview cannot substitute for a standalone game's heartbeat.
  const standalone=await browser.newPage({viewport:{width:270,height:480},deviceScaleFactor:.5})
  let dropReports=false
  let privateHeaders=false
  await standalone.route('**/api/display',route=>{
    if(route.request().headers().authorization) privateHeaders=true
    return dropReports ? route.abort() : route.continue()
  })
  await standalone.goto(origin+'/game')
  const display=(kind,status)=>page.locator('[data-kind="'+kind+'"][data-status="'+status+'"]').first()
  const healthy=display('game','healthy')
  await healthy.waitFor({state:'attached',timeout:30000})
  await display('preview','healthy').waitFor({state:'attached',timeout:30000})
  await click('Mulai')
  await click('Jeda')
  dropReports=true
  await display('game','stale').waitFor({state:'attached',timeout:30000})
  assert.equal(await healthy.count(),0)
  assert.ok(await display('preview','healthy').count())
  dropReports=false
  await healthy.waitFor({state:'attached',timeout:30000})
  assert.equal(privateHeaders,false)
  await standalone.close()
  console.log('OK preview healthy while game reports lost → recovery during pause')
  assert.deepEqual(errors,[])
  console.log('OK dashboard → WS → WebGL → order → pause → score → reset')
} catch(err) { console.error(err); throw err } finally {
  await browser?.close()
  await server.close()
}
