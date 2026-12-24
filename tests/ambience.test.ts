import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'

test('suasana mengikuti jam sesi tanpa memerlukan pelanggan',()=>{
  const s=createSession({gameId:'bakso',create:restaurant})
  const scene=()=>s.snapshot().state!.ambience.scene
  function seconds(n:number){for(let i=0;i<n;i++)s.tick(1000)}
  s.start()
  seconds(59)
  assert.equal(scene(),'warung')
  s.pause()
  seconds(2)
  assert.equal(scene(),'warung')
  s.resume()
  seconds(1)
  assert.equal(scene(),'angin')
  seconds(30)
  assert.equal(scene(),'hujan')
  seconds(30)
  assert.equal(scene(),'warung')
  assert.equal(s.snapshot().seq,6)
})
