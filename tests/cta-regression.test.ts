import test from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {createDialogueStore} from '../games/warung-bakso/dialogue-store.ts'
import {createDialogueEngine} from '../games/warung-bakso/dialogue-engine.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'
import {buildServer} from '../apps/server/index.ts'

test('CTA intent matches text, all random choices, and existing database rows',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    let store=createDialogueStore(db)
    for(const e of store.list('SOFT_CTA')) {
      assert.equal(e.ctaIntent,/\b(?:gift|mawar|rose|sawer|hadiah|koin)\b/i.test(e.template)?'gift':/\b(?:ikuti|follow|langganan)\b/i.test(e.template)?'follow':'free')
    }
    db.exec("UPDATE dialogue_entries SET cta_intent=NULL WHERE source='seed'")
    store=createDialogueStore(db)
    assert.ok(store.list('SOFT_CTA').every(e=>e.ctaIntent))
    for(const intent of ['gift','follow','free'] as const){
      const engine=createDialogueEngine(store,{random:()=>0.9})
      const lines=[]
      for(let i=0;i<200;i++){const line=engine.next('SOFT_CTA',{},'normal',undefined,78,intent);if(!line)break;lines.push(line)}
      assert.ok(lines.length>0)
      assert.ok(lines.every(line=>line.ctaIntent===intent))
      assert.equal(new Set(lines.map(line=>line.text)).size,lines.length)
      assert.equal(engine.next('SOFT_CTA',{},'normal',undefined,78,intent),null)
    }
    assert.throws(()=>store.addCustom({id:'bad_cta',category:'SOFT_CTA',subIntent:'test',template:'Halo!',weight:10}))
  } finally {db.close()}
})

test('operator API retains custom CTA intent through add/list/import and rejects invalid intents',async t=>{
  const app=buildServer({token:'cta-test',clock:false})
  t.after(()=>app.close())
  const base=await app.listen({host:'127.0.0.1',port:0})
  const post=(body:unknown)=>fetch(base+'/api/dialogue',{method:'POST',headers:{authorization:'Bearer cta-test','content-type':'application/json'},body:JSON.stringify(body)})
  const entry={id:'custom_cta',category:'SOFT_CTA',subIntent:'gift',template:'Mawar bikin warung ceria!',weight:10,ctaIntent:'gift'}
  assert.equal((await post({action:'add',entry})).status,200)
  const list=await (await post({action:'export'})).json() as {entries:{id:string;ctaIntent?:string}[]}
  assert.equal(list.entries.find(e=>e.id===entry.id)?.ctaIntent,'gift')
  assert.equal((await post({action:'import',entries:[{...entry,id:'import_cta',ctaIntent:'follow'}]})).status,200)
  assert.equal((await post({action:'add',entry:{...entry,id:'invalid_cta',ctaIntent:'invalid'}})).status,400)
})

test('10 minutes game-time: database dialogue appears with V5 ON, OFF preserves game scores/customers',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const store=createDialogueStore(db)
    const on=restaurant({...defaults,v5Dialogue:true,dramaEnabled:false},undefined,undefined,'simulator',store)
    const off=restaurant({...defaults,v5Dialogue:false},undefined,undefined,'simulator',store)
    let lines=0,last=0,ctas=0
    for(let sec=0;sec<600;sec++){
      if(sec%40===0){
        const event={id:'order-'+sec,source:'simulator' as const,timestamp:sec*1000,user:{id:'rani',username:'Rani'},type:'COMMENT' as const,data:{message:'bakso pedas'}}
        assert.equal(on.onEvent(event),off.onEvent(event))
      }
      on.tick!(1000);off.tick!(1000)
      const state=on.snapshot(),legacy=off.snapshot()
      assert.equal(legacy.dialogue,undefined)
      assert.deepEqual(state.scores,legacy.scores)
      assert.deepEqual(state.customers,legacy.customers)
      if(state.dialogue && state.dialogue.id!==last){last=state.dialogue.id;lines++;if(state.dialogue.category==='SOFT_CTA')ctas++}
    }
    assert.ok(lines>10)
    assert.ok(ctas>0)
  } finally {db.close()}
})
