import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {buildServer} from '../apps/server/index.ts'

test('C1 aksi operator mengikuti sesi dan jam game, idempotensi tidak memengaruhi skor',()=>{
  const game=createSession({gameId:'warung-bakso',create:restaurant})
  const {sessionId}=game.snapshot()
  const send=(id:string)=>game.hostAction('cook',id,sessionId)
  assert.equal(send('one'),'ready')
  game.start()
  assert.equal(send('one'),'accepted')
  assert.equal(send('two'),'busy')
  assert.equal(game.snapshot().seq,2)
  game.tick(500)
  game.pause()
  const atPause=game.snapshot()
  assert.equal(send('two'),'paused')
  assert.equal(game.tick(500),false)
  assert.deepEqual(game.snapshot(),atPause)
  game.resume()
  for(let i=0;i<10;i++) game.tick(1000)
  assert.equal(send('one'),'duplicate')
  assert.equal(game.snapshot().state?.chef.batches,1)
  assert.equal(send('two'),'accepted')
  game.reset()
  assert.equal(send('three'),'stale')
  assert.equal(game.snapshot().state?.chef.batches,0)
})

test('C2 REST operator memerlukan akses, sesi tepat dan aksi valid',async t=>{
  const server=buildServer({token:'test',clock:false})
  t.after(()=>server.close())
  const origin=await server.listen({host:'127.0.0.1',port:0})
  const post=(path:string,body:unknown,privateAccess=true)=>fetch(origin+'/api/'+path,{
    method:'POST',headers:{origin,'content-type':'application/json',authorization:privateAccess?'Bearer test':''},body:JSON.stringify(body)})
  const {sessionId}=await (await post('operator',{})).json() as {sessionId:string}
  const action={sessionId,action:'clean',requestId:'job1'}
  assert.equal((await post('host',action,false)).status,401)
  assert.equal((await post('host',action)).status,409)
  assert.equal((await post('session/start',{})).status,200)
  for(const data of [null,[],{...action,action:'other'},{...action,requestId:''},{...action,price:1}]){
    assert.equal((await post('host',data)).status,400)
  }
  const a=await post('host',action)
  assert.equal(a.status,200)
  assert.deepEqual(await a.json(),{result:'accepted'})
  const duplicate=await post('host',action)
  assert.equal(duplicate.status,409)
  assert.deepEqual(await duplicate.json(),{result:'duplicate'})
  assert.deepEqual(await (await post('host',{...action,requestId:'job2'})).json(),{result:'busy'})
  await post('session/reset',{})
  assert.deepEqual(await (await post('host',action)).json(),{result:'stale'})
})
