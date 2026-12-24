import test from 'node:test'
import assert from 'node:assert/strict'
import {createSession} from '../packages/core/index.ts'
import {bakso} from '../games/warung-bakso/index.ts'

const definition = {gameId:'warung-bakso', create:bakso}
const event = {source:'simulator',type:'COMMENT',timestamp:1,id:'e1',
  user:{id:'1',username:'Budi'},data:{message:'bakso'}}

test('pause menjaga ID, urutan dan antrean', () => {
  const s = createSession(definition)
  const {sessionId:id} = s.snapshot()
  assert.equal(s.dispatch(event,id),'ready')
  assert.equal(s.resume(),false)
  assert.equal(s.start(),true)
  assert.equal(s.start(),false)
  assert.equal(s.pause(),true)
  assert.equal(s.pause(),false)
  assert.equal(s.dispatch(event,id),'paused')
  assert.equal(s.snapshot().seq,2)
  assert.equal(s.resume(),true)
  assert.equal(s.dispatch(event,id),'accepted')
  assert.equal(s.dispatch(event,id),'duplicate')
  assert.equal(s.snapshot().seq,4)
  assert.equal(s.snapshot().state?.length,1)
})

test('reset memisahkan sesi dan menolak kiriman terlambat', () => {
  const s = createSession(definition)
  const old = s.snapshot().sessionId
  s.start()
  s.dispatch(event,old)
  s.pause()
  assert.equal(s.reset(),true)
  const {sessionId:id} = s.snapshot()
  assert.notEqual(id,old)
  assert.deepEqual(s.snapshot(),{version:1,gameId:definition.gameId,sessionId:id,
    status:'ready',seq:0,state:[]})
  s.start()
  assert.equal(s.dispatch(event,old),'stale')
  assert.equal(s.dispatch(event,id),'accepted')
})

test('hook dipanggil sekali dan destroy bersifat final', () => {
  const calls:string[] = []
  const s = createSession({gameId:'probe',create(){
    calls.push('init')
    return {start(){calls.push('start')},pause(){calls.push('pause')},
      resume(){calls.push('resume')},destroy(){calls.push('destroy')},
      snapshot:()=>calls,onEvent:()=>'accepted' as const}
  }})
  s.start()
  s.pause()
  s.resume()
  s.reset()
  s.snapshot().state?.pop()
  assert.equal(s.destroy(),true)
  assert.equal(s.destroy(),false)
  assert.equal(s.start(),false)
  assert.equal(s.reset(),false)
  assert.equal(s.dispatch(event,s.snapshot().sessionId),'destroyed')
  assert.equal(s.snapshot().state,null)
  assert.deepEqual(calls,['init','start','pause','resume','destroy','init','destroy'])
})
