import assert from 'node:assert/strict'
import test from 'node:test'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

test('Warung Bakso menyajikan gift langsung tanpa tangki Hype bersama', () => {
  const game=restaurant({...defaults,npc:false,npcCount:0})
  const gift={id:'gift-synthetic',source:'simulator' as const,timestamp:1,user:{id:'u1',username:'Budi'},type:'GIFT' as const,data:{giftId:'galaxy',giftName:'Galaxy',count:1,coins:1000,streakId:'gift-synthetic',final:true}}
  assert.equal(game.onEvent(gift),'accepted')
  const state=game.snapshot()
  assert.equal('hype' in state,false)
  assert.equal(state.giftReceipt?.eventId,gift.id)
  assert.equal(state.giftScene?.eventId,undefined,'adegan menunggu pengirim masuk frame')
  assert.equal(state.scores.find(score=>score.id==='u1')?.points,2000)
  for(let i=0;i<8 && !game.snapshot().giftScene;i++) game.tick?.(500)
  assert.equal(game.snapshot().giftScene?.eventId,gift.id)
  game.tick?.(20_000)
  assert.equal('hype' in game.snapshot(),false)
  assert.equal(game.snapshot().giftQueue?.pending,0)
})
