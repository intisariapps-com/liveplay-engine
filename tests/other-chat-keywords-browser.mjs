import assert from 'node:assert/strict'
import {existsSync} from 'node:fs'
import {chromium} from 'playwright'
import {buildServer} from '../apps/server/index.ts'

const token='browser-keyword-test'
const server=buildServer({token,clock:false,localHttps:false})
const origin=await server.listen({host:'127.0.0.1',port:0})
const browser=await chromium.launch({headless:true,...(existsSync('/usr/bin/chromium')?{executablePath:'/usr/bin/chromium',args:['--no-sandbox']}: {})})
try{
  const page=await browser.newPage()
  const errors=[]
  page.on('pageerror',error=>errors.push(error.message))
  await page.goto(`${origin}/dashboard#token=${token}`)
  await page.getByRole('tab',{name:/Dialog & Reaksi/}).click()
  await page.getByText(/Aturan keyword chat luar perintah/).click()
  await page.getByLabel('Keyword (2–40 karakter, maks 5 kata)').fill('teh tarik')
  await page.locator('details.sanjung-bank').filter({hasText:'Aturan keyword chat luar perintah'}).locator('select').first().selectOption('OTHER_OFF_MENU')
  await page.getByRole('button',{name:'Tambah keyword'}).click()
  const row=page.locator('label.sim-toggle').filter({hasText:'teh tarik'})
  await row.waitFor()
  assert.equal(await row.locator('input[type=checkbox]').isChecked(),true)
  await row.locator('input[type=checkbox]').click()
  await page.waitForFunction(()=>{
    const rule=[...document.querySelectorAll('label.sim-toggle')].find(node=>node.textContent?.includes('teh tarik'))
    return rule?.querySelector('input[type=checkbox]')?.checked===false
  })
  assert.equal(await row.locator('input[type=checkbox]').isChecked(),false)
  await page.getByRole('button',{name:'Hapus keyword teh tarik'}).click()
  await page.getByRole('button',{name:'Hapus keyword',exact:true}).click()
  await row.waitFor({state:'detached'})
  assert.deepEqual(errors,[])
  console.log('Keyword Dashboard: tambah, nonaktifkan, hapus, tanpa error browser')
}finally{
  await browser.close()
  await server.close()
}
