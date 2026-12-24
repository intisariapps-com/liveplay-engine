import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtempSync,rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {buildServer} from '../apps/server/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {createSession} from '../packages/core/index.ts'

const preset={limit:1,cooldown:60,blocked:'spam,iklan',giftId:'123',quality:'low' as const}

test('preset SQLite bertahan, mode LIVE harus dipilih ulang dan simulator terisolasi',async t=>{
  const folder=mkdtempSync(join(tmpdir(),'lp-'))
  t.after(()=>rmSync(folder,{force:true,recursive:true}))
  for(const first of [true,false]){
    const app=buildServer({token:'operator',database:join(folder,'preset.db'),tikPort:65000})
    try {
      const origin=await app.listen({host:'127.0.0.1',port:0})
      function post(route:string,body:unknown={}){
        return fetch(origin+'/api/'+route,{method:'POST',headers:{authorization:'Bearer operator',
          'content-type':'application/json'},body:JSON.stringify(body)})
      }
      const state=await (await post('operator')).json() as {mode:string,preset:unknown}
      assert.equal(state.mode,'simulator')
      if(!first) {assert.deepEqual(state.preset,preset);continue}
      assert.equal((await post('simulate',{sessionId:'x',event:{source:'tikfinity'}})).status,400)
      assert.equal((await post('config',{mode:'simulator',preset:{...preset,limit:31}})).status,400)
      assert.equal((await post('config',{mode:'tikfinity',preset})).status,200)
      assert.equal((await post('session/start')).status,200)
      assert.equal((await post('config',{mode:'simulator',preset})).status,409)
      assert.equal((await post('simulate',{sessionId:'x',event:{source:'simulator'}})).status,409)
    } finally {await app.close()}
  }
})
test('moderasi, batas pesanan, gift dan cooldown mengikuti jam simulasi',()=>{
  const s=createSession({gameId:'warung-bakso',create:()=>restaurant(preset)})
  s.start()
  let n=0
  const send=(id:string,type='COMMENT',data:unknown={message:'bakso'})=>s.dispatch({
    id:String(n++),source:'tikfinity',type,user:{id,username:id},timestamp:0,data
  },s.snapshot().sessionId)
  assert.equal(send('SpamBaru'),'ignored')
  assert.equal(send('Ali'),'accepted')
  assert.equal(send('Bob'),'full')
  assert.equal(send('Ali','GIFT',{giftId:'bad',streakId:'1',count:2,final:true}),'ignored')
  for(let i=0;i<20;i++) s.tick(1000)
  assert.equal(send('Ali'),'ignored')
  for(let i=0;i<40;i++) s.tick(1000)
  assert.equal(send('Ali'),'accepted')
})
