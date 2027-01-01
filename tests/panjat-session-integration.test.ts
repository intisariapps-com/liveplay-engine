import {createSession} from '../packages/core/index.ts'
import assert from 'node:assert/strict'
import test from 'node:test'
import {panjatPinang} from '../games/panjat-pinang/play.ts'
import {panjatDefaults} from '../games/panjat-pinang/preset.ts'
import {createClimberQueue} from '../games/panjat-pinang/queue.ts'
import type {LiveEvent} from '../packages/game-sdk/index.ts'
let seq = 0
function comment(id: string, message: string): LiveEvent {
  return {id: `c${++seq}`, timestamp: 0, source: 'simulator', type: 'COMMENT', user: {id, username: id}, data: {message}}
}
test('PINANG reserves a participant until their HADIR and countdown, including KELUAR handover', () => {
  const g = panjatPinang({...panjatDefaults, autoDemo: false})
  g.onEvent(comment('a', 'PINANG'))
  assert.equal(g.snapshot().runState, 'CALLING')
  g.onEvent({...comment('b', 'HADIR'), user:{id:'b',username:'a'}})
  assert.equal(g.snapshot().runState, 'CALLING')
  g.onEvent({...comment('a', 'HADIR'), user:{id:'a',username:'Renamed'}})
  assert.equal(g.snapshot().runState, 'COUNTDOWN')
  g.tick?.(3000)
  assert.equal(g.snapshot().climber?.id, 'a')
  g.onEvent(comment('b', 'PINANG'))
  g.onEvent(comment('a', 'KELUAR'))
  assert.equal(g.snapshot().runState, 'HANDOVER')
  g.tick?.(2000)
  assert.equal(g.snapshot().runState, 'CALLING')
})
test('paid reservation retries once after waiting tickets and retains upgrades', () => {
  const q = createClimberQueue()
  q.enqueue({id:'vip',username:'Vip'}, {source:'vip',coins:20, shieldSec:4})
  q.enqueue({id:'free',username:'Free'}, {source:'pinang'})
  q.reserveNext(false)
  q.enqueue({id:'vip',username:'Vip'}, {source:'gift',staminaBonusPct:20})
  q.releaseReservation(true)
  assert.equal(q.reserveNext(false)?.id,'free')
  q.releaseReservation(false)
  assert.equal(q.reserveNext(false)?.id,'vip')
  assert.equal(q.reservedClimber()?.chalkBonusPct,20)
  assert.equal(q.reservedClimber()?.shieldSec,4)
  q.releaseReservation(true)
  assert.equal(q.reserveNext(false),null)
})
test('real completed turns open a break and duplicate likes cannot finish its target twice', () => {
  const g = panjatPinang({...panjatDefaults,sessionBreak:{enabled:true,every:1,mode:'tap',baseTarget:1000,increment:250,tapSec:45,commentTarget:1,commentSec:30}})
  g.onEvent(comment('a','PINANG'))
  g.onEvent(comment('a','HADIR'))
  g.tick?.(3000)
  g.onEvent(comment('a','KELUAR'))
  g.tick?.(2000)
  assert.equal(g.snapshot().runState,'BREAK')
  const like: LiveEvent = {id:'like1',timestamp:0,source:'simulator',type:'LIKE',user:{id:'a',username:'a'},data:{count:500}}
  g.onEvent(like)
  g.onEvent(like)
  assert.equal(g.snapshot().sessionControl?.progress,500)
  g.tick?.(45000)
  assert.equal(g.snapshot().sessionControl?.phase,'break-comments')
  g.onEvent(comment('a','PINANG'))
  assert.equal(g.snapshot().sessionControl?.progress,0)
  g.onEvent(comment('a','Semangat semua'))
  g.tick?.(1)
  assert.equal(g.snapshot().sessionControl?.outcome,'target-met')
  g.tick?.(2000)
  assert.equal(g.snapshot().runState,'CALLING')
})

test('gift, follow, share and fallback all enter presence without advancing physics', () => {
  for (const type of ['GIFT','FOLLOW','SHARE','COMMENT'] as const) {
    const g = panjatPinang({...panjatDefaults, autoDemo:true})
    g.tick?.(100)
    const e = {id:`entry-${type}`, timestamp:0, source:'simulator' as const, user:{id:'a',username:'a'}}
    if (type === 'GIFT') g.onEvent({...e,type,data:{giftId:'rose',giftName:'Rose',count:1,coins:1,streakId:'entry',final:true}})
    else if (type === 'COMMENT') g.onEvent({...e,type,data:{message:'PINANG'}})
    else g.onEvent({...e,type,data:{}})
    assert.equal(g.snapshot().runState,'CALLING',type)
    const height = g.snapshot().heightM
    g.tick?.(1000)
    assert.equal(g.snapshot().heightM,height)
    assert.equal(g.snapshot().turnElapsedSec,0)
    assert.equal('userId' in (g.snapshot().sessionControl ?? {}),false)
  }
})

test('reading controls are tied to the active break and accept moderated fresh comments', () => {
  const g = panjatPinang({...panjatDefaults,blocked:'forbidden',sessionBreak:{enabled:true,every:1,mode:'read-comments',baseTarget:1000,increment:250,tapSec:45,commentTarget:5,commentSec:30}})
  g.onEvent(comment('a','PINANG'))
  g.onEvent(comment('a','HADIR'))
  g.tick?.(3000)
  g.onEvent(comment('a','KELUAR'))
  g.tick?.(2000)
  const id = g.snapshot().sessionControl!.id
  g.onEvent(comment('b','forbidden'))
  g.onEvent(comment('b','Halo kampung'))
  const candidate = g.snapshot().sessionControl!.comments[0]
  assert.equal(g.snapshot().sessionControl!.comments.length,1)
  assert.equal(g.hostAction(`pp-read-${id}-${candidate.id}`),true)
  assert.equal(g.hostAction(`pp-read-${id}-${candidate.id}`),false)
  assert.equal(g.hostAction(`pp-extend-${id}`),true)
  assert.equal(g.snapshot().sessionControl?.remainingMs,75000)
  assert.equal(g.hostAction(`pp-resume-${id}`),true)
  assert.equal(g.hostAction(`pp-resume-${id}`),false)
  assert.equal(g.snapshot().sessionControl?.reading,undefined)
})

test('VIP no-show waits one handover and gets exactly one retry; session closure cancels it', () => {
  const g = panjatPinang({...panjatDefaults,sessionDurationSec:120})
  g.onEvent({id:'vip',source:'simulator',timestamp:0,type:'GIFT',user:{id:'vip',username:'Vip'},data:{giftId:'vip',giftName:'Gift',count:1,coins:20,streakId:'vip',final:true}})
  g.tick?.(15000)
  assert.equal(g.snapshot().runState,'HANDOVER')
  g.tick?.(2000)
  assert.equal(g.snapshot().runState,'CALLING')
  g.tick?.(15000)
  g.tick?.(2000)
  assert.equal(g.snapshot().runState,'CLIMBING')
  assert.equal(g.snapshot().climber,null)
  g.onEvent(comment('a','PINANG'))
  g.hostAction('close-soon')
  g.tick?.(30000)
  assert.equal(g.snapshot().liveSession?.phase,'closed')
  assert.equal(g.snapshot().sessionControl?.phase,'closed')
  assert.equal(g.onEvent(comment('a','HADIR')),'ignored')
})

test('new VIP tickets cannot indefinitely postpone an existing paid retry', () => {
  const q = createClimberQueue()
  q.enqueue({id:'old',username:'Old'}, {source:'vip',coins:20})
  q.enqueue({id:'waiting',username:'Waiting'}, {source:'pinang'})
  q.reserveNext(false)
  q.releaseReservation(true)
  q.enqueue({id:'new',username:'New'}, {source:'vip',coins:100})
  assert.equal(q.reserveNext(false)?.id,'new')
  q.releaseReservation(false)
  assert.equal(q.reserveNext(false)?.id,'waiting')
  q.releaseReservation(false)
  q.enqueue({id:'newer',username:'Newer'}, {source:'vip',coins:1000})
  assert.equal(q.reserveNext(false)?.id,'old')
})

test('pause freezes presence timing and reset rejects host actions from the old session', () => {
  const s = createSession({gameId:'panjat-pinang',create:()=>panjatPinang()})
  s.start()
  const sessionId = s.snapshot().sessionId
  s.dispatch(comment('a','PINANG'),sessionId)
  const before = s.snapshot().state!.sessionControl!.remainingMs
  s.pause()
  assert.equal(s.tick(1000),false)
  assert.equal(s.snapshot().state!.sessionControl!.remainingMs,before)
  s.resume()
  s.tick(1000)
  assert.equal(s.snapshot().state!.sessionControl!.remainingMs,before-1000)
  s.reset()
  s.start()
  assert.equal(s.hostAction('pp-resume-1','old-action',sessionId),'stale')
  assert.equal(s.snapshot().state!.sessionControl!.phase,'idle')
})

test('a tier-one gift buffered during countdown preserves its V3 nudge amount', () => {
  const g = panjatPinang()
  g.onEvent(comment('a','PINANG'))
  g.onEvent(comment('a','HADIR'))
  g.onEvent({id:'countdown-gift',source:'simulator',timestamp:0,type:'GIFT',user:{id:'b',username:'B'},data:{giftId:'rose',giftName:'Rose',count:1,coins:1,streakId:'countdown-gift',final:true}})
  assert.equal(g.snapshot().giftBufferCount,1)
  g.tick?.(3000)
  const before=g.snapshot().heightM
  g.tick?.(1)
  const delta=g.snapshot().heightM-before
  assert.ok(delta>0.24 && delta<=0.25)
})
