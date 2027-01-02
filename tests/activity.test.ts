import test from 'node:test'
import assert from 'node:assert/strict'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'
import type {State} from '../packages/client/index.ts'

test('B4 masak dan melayani bersamaan tanpa skor tambahan atau pelanggan tertahan',()=>{
  const game=restaurant({...defaults,autoCleanSec:0})
  const read=():State=>game.snapshot()
  assert.equal(read().chef?.phase,'idle')
  assert.ok(game.hostAction('cook'))
  assert.equal(read().chef?.phase,'prepare')
  const order={type:'COMMENT' as const,source:'simulator' as const,timestamp:0,data:{message:'bakso'}}
  for(let i=0;i<3;i++) {
    const id=String(i)
    assert.equal(game.onEvent({...order,id,user:{id,username:'U'+id}}),'accepted')
  }
  for(let i=1;i<=600;i++){
    game.tick!(100)
    if(i===30) assert.equal(read().chef?.phase,'cook')
    if(i===75){
      assert.equal(read().chef?.phase,'done')
      assert.equal(read().chef?.batches,1)
    }
    if(i===175){
      assert.equal(read().scores.reduce((n,s)=>n+s.points,0),1,'poin masuk ketika mangkuk pertama tersaji')
    }
    if(i===250) assert.ok(game.hostAction('clean'))
  }
  assert.equal(read().chef?.cleanups,1)
  assert.equal(read().chef?.batches,1)
  assert.equal(read().chef?.phase,'idle')
  assert.equal(read().customers.length,0)
  assert.deepEqual(read().scores.map(x=>x.points),[1,1,1])
})
