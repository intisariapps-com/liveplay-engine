import {test} from 'node:test'
import assert from 'node:assert/strict'
import {activityOf,type Snapshot} from '../packages/client/index.ts'
import {isDisplayReport} from '../packages/game-sdk/index.ts'

test('A1 Beta 4 dan aktivitas warung baru memakai snapshot v1',()=>{
  const beta:Snapshot={version:1,gameId:'warung-bakso',sessionId:'s',seq:1,status:'running',
    state:{customers:[],scores:[],effects:{steam:0,lamp:0,rain:0}}}
  assert.equal(activityOf(beta),'idle')
  assert.equal(activityOf({...beta,state:null}),'idle')
  assert.equal(activityOf({...beta,seq:2,state:{...beta.state!,activity:{kind:'serving',startedAtMs:100,durationMs:null}}}),'serving')
})
test('A1 laporan layar memiliki skema tertutup dan hitungan aman',()=>{
  const report={sessionId:'abc',displayId:'screen-1',kind:'game',frames:5,hidden:false,connected:true}
  assert.ok(isDisplayReport(report))
  assert.ok(isDisplayReport({...report,kind:'preview',frames:0}))
  assert.ok(isDisplayReport({...report,playback:[{utteranceId:'s-1',stage:'playback_failed',reason:'play_rejected'}]}))
  assert.equal(isDisplayReport({...report,playback:[{utteranceId:'s-1',stage:'playback_failed',reason:'raw browser exception'}]}),false)
  for(const invalid of [null,{},...[{frames:-1},{frames:Infinity},{kind:'dashboard'},{hidden:0},{displayId:'a'.repeat(65)},{sessionId:''},{token:'bad'}].map(x=>({...report,...x}))]){
    assert.equal(isDisplayReport(invalid),false)
  }
})
