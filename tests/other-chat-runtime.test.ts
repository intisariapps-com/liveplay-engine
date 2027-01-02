import assert from 'node:assert/strict'
import test from 'node:test'
import {DatabaseSync} from 'node:sqlite'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'
import {createDialogueStore} from '../games/warung-bakso/dialogue-store.ts'
import {simulatorGift} from '../games/warung-bakso/gifts.ts'

test('off-trigger speech is opt-in, respects parser, and throttles repeated viewers',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const store=createDialogueStore(db)
    const make=(enabled:boolean)=>restaurant({...defaults,v5Dialogue:true,otherChatReplyEnabled:enabled,npc:false,npcCount:0,cooldown:0},undefined,undefined,'simulator',store)
    let id=0
    const send=(game:ReturnType<typeof make>,user:string,message:string)=>game.onEvent({id:String(++id),source:'simulator',timestamp:id,user:{id:user,username:user},type:'COMMENT',data:{message}})
    const off=make(false)
    assert.equal(send(off,'andi','es teh'),'ignored')
    assert.notEqual(off.snapshot().dialogue?.category,'OTHER_OFF_MENU')
    const on=make(true)
    assert.equal(send(on,'andi','es teh'),'ignored')
    const first=on.snapshot().dialogue
    assert.equal(first?.category,'OTHER_OFF_MENU')
    assert.equal(send(on,'andi','es teh'),'ignored')
    assert.equal(on.snapshot().dialogue?.id,first?.id)
    assert.ok(on.tick)
    on.tick(5000)
    assert.equal(on.snapshot().dialogue,undefined)
    assert.equal(send(on,'andi','halo'),'ignored')
    assert.equal(on.snapshot().dialogue,undefined)
    assert.equal(send(on,'cici','halo'),'ignored')
    assert.equal(on.snapshot().dialogue,undefined)
    assert.equal(send(on,'budi','BAKSO'),'accepted')
    assert.notEqual(on.snapshot().dialogue?.category,'OTHER_HOW_TO')
  }finally{db.close()}
})

test('off-trigger speech yields to gift presentation',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const game=restaurant({...defaults,v5Dialogue:true,otherChatReplyEnabled:true,npc:false,npcCount:0},undefined,undefined,'simulator',createDialogueStore(db))
    const gift=simulatorGift('rose')
    assert.equal(game.onEvent({id:'gift',source:'simulator',timestamp:1,user:{id:'a',username:'A'},type:'GIFT',data:{...gift,giftName:'Rose',count:1,coins:1,streakId:'gift',final:true}}),'accepted')
    const before=game.snapshot().dialogue?.id
    assert.equal(game.onEvent({id:'comment',source:'simulator',timestamp:2,user:{id:'b',username:'B'},type:'COMMENT',data:{message:'es teh'}}),'ignored')
    assert.equal(game.snapshot().dialogue?.id,before)
  }finally{db.close()}
})
