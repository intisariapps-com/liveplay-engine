import test from 'node:test'
import assert from 'node:assert/strict'
import {observe} from '../scripts/diagnostic.ts'
import {mapTikFinity} from '../packages/connectors/tikfinity/index.ts'

test('laporan membedakan chat ditolak, komentar biasa dan pesanan tanpa identitas',()=>{
  const d=observe(mapTikFinity)
  const data={msgId:'23',userId:'42',uniqueId:'NamaRahasia',comment:'Bakso 1'}
  for(const entry of [null,{},data,{...data,msgId:null},{...data,comment:'PesanRahasia'}])
    d.chat(JSON.stringify({event:'chat',data:entry}))
  d.chat('bad')
  d.game(JSON.stringify({version:1,status:'running',state:{customers:[{source:'simulator',username:data.uniqueId}]}}))
  d.game(JSON.stringify({version:1,status:'paused',state:{customers:[]}}))
  const report=d.result()
  assert.equal(report.orders,1)
  assert.equal(report.invalidChat,3)
  assert.equal(report.chat,5)
  assert.equal(report.peak,1)
  assert.equal(report.session,'paused')
  assert.doesNotMatch(JSON.stringify(report),/Rahasia/)
})
