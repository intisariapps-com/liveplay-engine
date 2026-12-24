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
  page.setDefaultTimeout(15000)
  const click=name=>{console.log(name);return page.getByRole('button',{name,exact:true}).click()}
  const game=page.frameLocator('iframe')
  await page.goto(origin+'/dashboard#token='+token)
  await click('Mulai')
  assert.equal(page.url(),origin+'/dashboard')
  await click('Kirim')
  await game.getByText('Budi',{exact:true}).waitFor()
  await click('Suka ×100')
  await click('Hadiah')
  await click('Ikuti')
  await click('Jeda')
  if(process.env.PREVIEW) await page.screenshot({path:process.env.PREVIEW,fullPage:true})
  await click('Lanjutkan')
  await page.getByText('1 poin',{exact:true}).waitFor({timeout:30000})
  await click('Reset')
  await click('Ya, reset')
  await page.getByRole('button',{name:'Mulai'}).waitFor()
  await game.locator('.label').waitFor({state:'detached'})
  assert.deepEqual(errors,[])
  console.log('OK dashboard → WS → WebGL → order → pause → score → reset')
} catch(err) { console.error(err); throw err } finally {
  await browser?.close()
  await server.close()
}
