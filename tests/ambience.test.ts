import {test} from 'node:test'
import assert from 'node:assert/strict'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {validMix} from '../games/warung-bakso/ambience.ts'
import {weatherTarget} from '../apps/renderer-warung-bakso/weather.ts'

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
  assert.equal(scene(),'petir')
  seconds(20)
  assert.equal(scene(),'malam')
  seconds(30)
  assert.equal(scene(),'pagi')
  seconds(30)
  assert.equal(scene(),'warung')
  assert.equal(s.snapshot().seq,9)
})

test('validMix dan weatherTarget mendukung seluruh suasana sinkron',()=>{
  for(const mode of ['auto','pagi','warung','angin','malam','hujan','petir','off']){
    assert.equal(validMix({mode,volume:30}),true)
  }
  assert.equal(validMix({mode:'salju',volume:30}),false)
  assert.equal(weatherTarget('malam').nightLamp,true)
  assert.equal(weatherTarget('warung').nightLamp,false)
  assert.equal(weatherTarget('petir').thunder,true)
  assert.equal(weatherTarget('hujan').rain>0,true)
})
