import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createDisplayReporter} from '../apps/renderer-warung-bakso/display.ts'
import {isDisplayReport} from '../packages/game-sdk/index.ts'

test('A3 laporan hanya memuat kemajuan frame, koneksi dan visibilitas per dokumen',async()=>{
  const reports:unknown[]=[]
  const post:typeof fetch=async(path,options)=>{
    assert.equal(path,'/api/display')
    assert.equal(options?.credentials,'omit')
    assert.equal(options?.method,'POST')
    assert.deepEqual(options?.headers,{'Content-Type':'application/json'})
    reports.push(JSON.parse(String(options.body)))
    return new Response(null,{status:204})
  }
  const preview=createDisplayReporter(true,post)
  const game=createDisplayReporter(false,post)
  await preview.report('',false,false)
  preview.rendered()
  await preview.report('one',true,false)
  await preview.report('one',true,false)
  await preview.report('one',false,true)
  preview.rendered()
  await preview.report('two',true,false)
  await game.report('one',true,false)
  assert.equal(reports.length,5)
  assert.ok(reports.every(isDisplayReport))
  assert.equal(new Set(reports.slice(0,4).map(r=>r.displayId)).size,1)
  assert.notEqual(reports[0].displayId,reports[4].displayId)
  assert.deepEqual(reports.map(r=>[r.kind,r.sessionId,r.frames,r.connected,r.hidden]),[
    ['preview','one',1,true,false],['preview','one',1,true,false],
    ['preview','one',1,false,true],['preview','two',2,true,false],['game','one',0,true,false]
  ])
})

test('A3 hanya satu permintaan aktif dan pulih dari kegagalan tanpa antrean',async()=>{
  let reject!:(reason:Error)=>void
  const first=new Promise<Response>((_,fail)=>{reject=fail})
  let calls=0
  const game=createDisplayReporter(false,async()=>++calls===1?first:new Response(null,{status:204}))
  const sending=game.report('one',true,false)
  await game.report('one',true,false)
  assert.equal(calls,1)
  reject(Error('offline'))
  await sending
  await game.report('two',true,false)
  assert.equal(calls,2)
})

test('A5 penggantian token memakai kembali identitas pratinjau dashboard',async()=>{
  const ids:string[]=[]
  const post:typeof fetch=async(_,init)=>{
    ids.push(JSON.parse(String(init?.body)).displayId)
    return new Response(null,{status:204})
  }
  const name='liveplay-'+crypto.randomUUID()
  for(const preview of [true,true,false]){
    await createDisplayReporter(preview,post,name).report('session',true,false)
  }
  assert.equal(ids[0],ids[1])
  assert.notEqual(ids[0],ids[2])
})

test('laporan mempertahankan dialog yang sempat dirender sampai server menerima bukti',async()=>{
  const ids:(number|undefined)[]=[]
  const game=createDisplayReporter(false,async(_,options)=>{
    ids.push(JSON.parse(String(options?.body)).shownDialogueId)
    return new Response(null,{status:ids.length===1?429:204})
  })
  game.rendered('one',9)
  game.rendered('one')
  await game.report('one',true,false)
  await game.report('one',true,false)
  await game.report('one',true,false)
  assert.deepEqual(ids,[9,9,undefined])
})
