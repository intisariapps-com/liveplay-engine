import test from 'node:test'
import assert from 'node:assert/strict'
import {stripVTControlCharacters} from 'node:util'
import {terminal} from '../apps/server/terminal.ts'

const origin='http://127.0.0.1:3210'
const token='x'.repeat(40)
const link=origin+'/dashboard#token='+token
test('tautan pribadi berdiri sendiri, terpisah dari OBS dan bisa dipanggil lagi',()=>{
  const ui=terminal(origin,token,true)
  const banner=stripVTControlCharacters(ui.start('test'))
  const rows=banner.split('\n')
  assert.ok(rows.includes(link))
  assert.equal(banner.split(token).length,2)
  assert.ok(rows.includes(origin+'/game'))
  assert.ok(rows.every(row=>row.length<=80))
  assert.match(banner,/PRIBADI.*\n.*#token=/)
  assert.match(banner,/OBS.*\n.*\/game/)
  assert.ok(ui.link().split('\n').includes(link))
  assert.doesNotMatch(ui.help(),/token=/)
  for(const cmd of ['mulai','jeda','lanjut','reset']) assert.match(ui.help(),new RegExp('\\b'+cmd+'\\b'))
  assert.ok(ui.help().split('\n').every(row=>row.length<=80))
})
test('output yang diarahkan ke berkas tidak memuat tautan rahasia',()=>{
  const ui=terminal(origin,token,false)
  assert.doesNotMatch(ui.start('test')+ui.link(),/token=|xxxxxxxx/)
  assert.match(ui.link(),/terminal/)
})
