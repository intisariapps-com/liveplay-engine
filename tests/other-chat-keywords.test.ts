import assert from 'node:assert/strict'
import test from 'node:test'
import {DatabaseSync} from 'node:sqlite'
import {buildServer} from '../apps/server/index.ts'
import {classifyOtherChat} from '../packages/game-sdk/other-chat-router.ts'
import {createDialogueStore} from '../games/warung-bakso/dialogue-store.ts'
import {createOtherChatKeywordStore} from '../games/warung-bakso/other-chat-keywords.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

test('keyword rules persist, preserve disabled state, and affect Warung without reset',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const store=createDialogueStore(db)
    const game=restaurant({...defaults,v5Dialogue:true,otherChatReplyEnabled:true,dramaEnabled:false,npc:false},undefined,undefined,'simulator',store)
    const drop=store.addOtherChatKeyword({keyword:'es teh',bucket:'DROP_SILENT',matchMode:'word'})
    store.addOtherChatKeyword({keyword:'bakso',bucket:'DROP_SILENT',matchMode:'word'})
    assert.equal(classifyOtherChat('ada es teh?',store.activeOtherChatKeywords()),'DROP_SILENT')
    assert.equal(game.onEvent({id:'one',source:'simulator',timestamp:1,user:{id:'a',username:'A'},type:'COMMENT',data:{message:'ada es teh?'}}),'ignored')
    assert.equal(game.snapshot().dialogue,undefined)
    assert.equal(store.setOtherChatKeywordEnabled(drop.id,false),true)
    assert.equal(classifyOtherChat('ada es teh?',store.activeOtherChatKeywords()),'OTHER_OFF_MENU')
    const reopened=createDialogueStore(db)
    assert.equal(reopened.listOtherChatKeywords().find(r=>r.id===drop.id)?.enabled,false)
    assert.equal(reopened.setOtherChatKeywordEnabled(drop.id,true),true)
    assert.equal(game.onEvent({id:'two',source:'simulator',timestamp:2,user:{id:'b',username:'B'},type:'COMMENT',data:{message:'ada es teh?'}}),'ignored')
    assert.equal(game.snapshot().dialogue,undefined)
    assert.equal(reopened.deleteOtherChatKeyword(drop.id),true)
    assert.equal(game.onEvent({id:'three',source:'simulator',timestamp:3,user:{id:'c',username:'C'},type:'COMMENT',data:{message:'ada es teh?'}}),'ignored')
    assert.equal(game.snapshot().dialogue?.category,'OTHER_OFF_MENU')
    assert.equal(game.onEvent({id:'order',source:'simulator',timestamp:4,user:{id:'order',username:'Order'},type:'COMMENT',data:{message:'BAKSO'}}),'accepted')
  }finally{db.close()}
})

test('keyword validation rejects partial matches, duplicates, unsafe text and excess rules',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const store=createDialogueStore(db)
    const first=store.addOtherChatKeyword({keyword:'seblak',bucket:'OTHER_OFF_MENU',matchMode:'word'})
    assert.equal(classifyOtherChat('perseblakan',store.activeOtherChatKeywords()),'OTHER_RANDOM_SAFE')
    assert.equal(classifyOtherChat('makan seblak',store.activeOtherChatKeywords()),'OTHER_OFF_MENU')
    assert.throws(()=>store.addOtherChatKeyword({keyword:' SEBLAK ',bucket:'OTHER_OFF_MENU',matchMode:'word'}),/sudah ada/i)
    for(const keyword of ['a','https://x.id','<script>','baris\nbaru','kata'.repeat(11)]) {
      assert.throws(()=>store.addOtherChatKeyword({keyword,bucket:'DROP_SILENT',matchMode:'word'}))
    }
    assert.throws(()=>store.addOtherChatKeyword({keyword:'aman',bucket:'OTHER_PRAISE',matchMode:'substring'}))
    assert.throws(()=>store.addOtherChatKeyword({keyword:'aman',bucket:'BOGUS',matchMode:'word'}))
    assert.equal(store.setOtherChatKeywordEnabled(first.id+999,false),false)
    assert.equal(store.deleteOtherChatKeyword(first.id+999),false)
    assert.equal(createOtherChatKeywordStore(db,'panjat-pinang').list().length,0)
    for(let i=0;i<99;i++) store.addOtherChatKeyword({keyword:`kata ${i}`,bucket:'OTHER_RANDOM_SAFE',matchMode:'word'})
    assert.equal(store.listOtherChatKeywords().length,100)
    assert.throws(()=>store.addOtherChatKeyword({keyword:'kelebihan',bucket:'DROP_SILENT',matchMode:'word'}),/maksimal 100/i)
  }finally{db.close()}
})

test('keyword API requires operator auth and is scoped to Warung',async t=>{
  const app=buildServer({token:'keyword-test',clock:false})
  const url=await app.listen({host:'127.0.0.1',port:0})
  t.after(()=>app.close())
  const post=(body:unknown,token='keyword-test')=>fetch(url+'/api/dialogue',{method:'POST',headers:{authorization:`Bearer ${token}`,'content-type':'application/json'},body:JSON.stringify(body)})
  assert.equal((await post({action:'keyword-list',gameId:'warung-bakso'},'bad')).status,401)
  assert.equal((await post({action:'keyword-add',gameId:'panjat-pinang',rule:{keyword:'halo',bucket:'DROP_SILENT',matchMode:'word'}})).status,400)
  assert.equal((await post({action:'keyword-list',gameId:'panjat-pinang'})).status,400)
  const added=await post({action:'keyword-add',gameId:'warung-bakso',rule:{keyword:'teh tarik',bucket:'OTHER_OFF_MENU',matchMode:'word'}})
  assert.equal(added.status,200)
  const list=await (await post({action:'keyword-list',gameId:'warung-bakso'})).json() as {rules:{id:number;keyword:string;enabled:boolean}[]}
  const rule=list.rules.find(r=>r.keyword==='teh tarik')
  assert.ok(rule)
  assert.equal((await post({action:'keyword-toggle',gameId:'warung-bakso',id:rule.id,enabled:false})).status,200)
  assert.equal((await post({action:'keyword-delete',gameId:'warung-bakso',id:rule.id})).status,200)
  assert.equal((await post({action:'keyword-delete',gameId:'warung-bakso',id:rule.id})).status,404)
})
