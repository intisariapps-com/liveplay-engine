import test from 'node:test'
import assert from 'node:assert/strict'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

test('B1 masak dan bersihkan hanya atas perintah, hasil dihitung sekali',()=>{
  const game=restaurant({...defaults,autoCleanSec:0})
  const status=()=>game.snapshot().chef
  const idle={phase:'idle',elapsedMs:0,durationMs:0,batches:0,cleanups:0}
  assert.equal(game.tick!(1000),false)
  assert.deepEqual(status(),idle)
  assert.ok(game.hostAction('cook'))
  assert.deepEqual(status(),{...idle,phase:'prepare',durationMs:2000})
  assert.equal(game.hostAction('clean'),false)
  for(const ms of [800,800,600]) assert.ok(game.tick!(ms))
  assert.deepEqual(status(),{...idle,phase:'cook',durationMs:5000,elapsedMs:200})
  assert.equal(game.hostAction('cook'),false)
  for(let n=0;n<4;n++) game.tick!(1000)
  game.tick!(799)
  assert.equal(status().batches,0)
  game.tick!(1)
  assert.deepEqual(status(),{...idle,phase:'done',durationMs:2000,batches:1})
  assert.equal(game.hostAction('clean'),false)
  game.tick!(1000)
  game.tick!(1000)
  assert.deepEqual(status(),{...idle,batches:1})
  assert.equal(game.hostAction('clean'),false)
  assert.equal(game.onEvent({source:'simulator',id:'d1',user:{id:'d1',username:'D1'},timestamp:0,type:'COMMENT',data:{message:'bakso'}}),'accepted')
  for(let n=0;n<26;n++) game.tick!(1000)
  assert.ok(game.hostAction('clean'))
  assert.deepEqual(status(),{...idle,phase:'clean',durationMs:4000,batches:1,targetSeat:0})
  for(let n=0;n<4;n++) game.tick!(1000)
  assert.deepEqual(status(),{...idle,phase:'done',durationMs:2000,batches:1,cleanups:1})
  for(let n=0;n<20;n++) game.tick!(1000)
  assert.deepEqual(status(),{...idle,batches:1,cleanups:1})
  assert.equal(game.snapshot().scores.length,1)
})

test('B1 jeda membekukan pekerjaan koki dan reset membatalkan progres',()=>{
  let game:ReturnType<typeof restaurant>
  const session=createSession({gameId:'warung-bakso',create:()=>game=restaurant()})
  session.start()
  game!.hostAction('cook')
  assert.ok(session.tick(500))
  session.pause()
  const paused=session.snapshot()
  assert.equal(session.tick(1000),false)
  assert.deepEqual(session.snapshot(),paused)
  session.resume()
  session.tick(500)
  assert.equal(session.snapshot().state!.chef.elapsedMs,1000)
  session.reset()
  assert.equal(session.snapshot().state!.chef.phase,'idle')
  assert.equal(session.snapshot().state!.chef.batches,0)
})

test('B1 pesanan tetap FIFO dengan waktu dan skor yang sama selama memasak',()=>{
  const active=restaurant(),baseline=restaurant()
  active.hostAction('cook')
  for(const game of [active,baseline]){
    for(const id of ['a','b','c']){
      assert.equal(game.onEvent({source:'simulator',id,user:{id,username:id},timestamp:0,type:'COMMENT',data:{message:'bakso'}}),'accepted')
    }
  }
  for(let n=0;n<55;n++){
    active.tick!(1000)
    baseline.tick!(1000)
    assert.deepEqual(active.snapshot().customers,baseline.snapshot().customers)
    assert.deepEqual(active.snapshot().scores,baseline.snapshot().scores)
  }
  assert.equal(active.snapshot().chef.batches,1)
  assert.equal(active.snapshot().scores.length,3)
})
