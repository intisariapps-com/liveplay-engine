import test from 'node:test'
import assert from 'node:assert/strict'
import {buildServer} from '../apps/server/index.ts'
import type {DisplayHealth,DisplayReport} from '../packages/game-sdk/index.ts'

test('A5 dua layar terisolasi, reset membuang laporan lama dan kontrol tetap privat',async t=>{
  const server=buildServer({token:'test',clock:false})
  t.after(()=>server.close())
  const origin=await server.listen({host:'127.0.0.1',port:0})
  async function post(path:string,body:unknown={},operator=false){
    const headers:Record<string,string>={origin,'content-type':'application/json'}
    if(operator) headers.authorization='Bearer test'
    return fetch(origin+'/api/'+path,{method:'POST',headers,body:JSON.stringify(body)})
  }
  async function state(){
    const response=await post('operator',{},true)
    return await response.json() as {sessionId:string,displays:DisplayHealth[]}
  }
  const {sessionId,displays}=await state()
  assert.deepEqual(displays,[])
  const report:DisplayReport={sessionId,displayId:'main',kind:'game',hidden:false,connected:true,frames:2}
  const preview={...report,displayId:'preview',kind:'preview'}
  for(const body of [report,preview,{...report,connected:false},{...preview,frames:20}]){
    assert.equal((await post('display',body)).status,204)
  }
  const result=await state()
  assert.equal(result.displays.find(d=>d.kind==='game')?.status,'disconnected')
  assert.equal(result.displays.find(d=>d.kind==='preview')?.status,'healthy')
  for(const path of ['operator','session/start','config']) assert.equal((await post(path,report)).status,401)
  assert.equal((await post('session/reset',{},true)).status,200)
  assert.equal((await post('display',report)).status,409)
  const reset=await state()
  assert.notEqual(reset.sessionId,sessionId)
  assert.deepEqual(reset.displays,[])
})
