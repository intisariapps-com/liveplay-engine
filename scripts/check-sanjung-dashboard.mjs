import assert from 'node:assert/strict'
import {chromium} from 'playwright'
import {buildServer} from '../apps/server/index.ts'
import {DatabaseSync} from 'node:sqlite'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {createDialogueStore} from '../games/warung-bakso/dialogue-store.ts'

const dir=mkdtempSync(join(tmpdir(),'sanjung-dashboard-'))
const database=join(dir,'settings.db')
const fixture=new DatabaseSync(database)
const store=createDialogueStore(fixture)
for(const e of store.list('JOIN')) store.setEnabled(e.id,false)
fixture.exec("UPDATE dialogue_fragments SET enabled=0 WHERE category='JOIN'")
fixture.close()
const app=buildServer({token:'local-sanjung-audit',database})
const origin=await app.listen({host:'127.0.0.1',port:0})
const browser=await chromium.launch({args:['--enable-unsafe-swiftshader']})
try {
  const page=await browser.newPage({viewport:{width:1440,height:900}})
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message))
  await page.goto(origin+'/dashboard#token=local-sanjung-audit')
  await page.getByRole('button',{name:'Mulai',exact:true}).click()
  await page.getByRole('tab',{name:/Aturan Live/i}).click()
  const panel=page.getByRole('region',{name:'Interaksi SANJUNG V5'})
  const live=page.waitForResponse(r=>r.url().endsWith('/api/live'))
  await panel.getByLabel('Aktifkan dialog V5').click()
  assert.equal((await live).status(),200)
  await page.waitForFunction(()=>document.querySelector('[aria-label="Interaksi SANJUNG V5"] input[type=checkbox]')?.checked)
  await panel.locator('summary').click()
  await panel.getByLabel(/^Kategori/).selectOption('SOFT_CTA')
  await panel.getByLabel(/^Tujuan ajakan/).selectOption('gift')
  await panel.getByLabel('Ucapan koki').fill('Mawar disambut hangat, Kak {name}!')
  const saved=page.waitForResponse(r=>r.url().endsWith('/api/dialogue') && r.request().postDataJSON()?.action==='add')
  await panel.getByRole('button',{name:'Tambah kalimat'}).click()
  assert.equal((await saved).status(),200)
  await panel.getByText('Mawar disambut hangat, Kak {name}!',{exact:false}).waitFor()
  await panel.getByLabel(/^Kategori/).selectOption('JOIN')
  await panel.getByLabel('Ucapan koki').fill('Uji database baru menyapa Kak {name}!')
  const joinSaved=page.waitForResponse(r=>r.url().endsWith('/api/dialogue') && r.request().postDataJSON()?.action==='add')
  await panel.getByRole('button',{name:'Tambah kalimat'}).click()
  assert.equal((await joinSaved).status(),200)
  const joinLive=page.waitForResponse(r=>r.url().endsWith('/api/live'))
  await panel.getByLabel('Sambut penonton masuk').click()
  assert.equal((await joinLive).status(),200)
  await page.getByRole('tab',{name:/Utama/i}).click()
  const game=await browser.newPage({viewport:{width:540,height:960}})
  await game.goto(origin+'/game')
  await page.getByLabel('Nama penonton',{exact:true}).fill('Rani')
  await page.getByLabel('Perintah (Komentar atau Gift #1–#13)',{exact:true}).fill('/join')
  const simulated=page.waitForResponse(r=>r.url().endsWith('/api/simulate'))
  await page.getByRole('button',{name:'Kirim',exact:true}).click()
  const response=await simulated
  assert.equal((await response.json()).result,'accepted')
  await game.getByText('Uji database baru menyapa Kak Rani!',{exact:false}).waitFor()
  await page.getByRole('tab',{name:/Aturan Live/i}).click()
  const toggle=page.waitForResponse(r=>r.url().endsWith('/api/dialogue') && r.request().postDataJSON()?.action==='toggle')
  await panel.locator('label').filter({hasText:'Uji database baru menyapa Kak {name}!'}).locator('input[type=checkbox]').click()
  assert.equal((await toggle).status(),200)
  const reopened=new DatabaseSync(database)
  assert.ok(createDialogueStore(reopened).list('JOIN').some(e=>e.source==='custom' && !e.enabled && e.template.includes('Uji database baru')))
  reopened.close()
  assert.deepEqual(errors,[])
  console.log('PASS Dashboard: V5 toggle, custom CTA intent, custom JOIN → simulator → rendered game text, disable, persisted SQLite reopen')
} finally {await browser.close();await app.close();rmSync(dir,{recursive:true,force:true})}
