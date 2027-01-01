import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import {createDialogueEngine} from '../games/warung-bakso/dialogue-engine.ts'
import {createDialogueStore,isSafeDialogueText} from '../games/warung-bakso/dialogue-store.ts'
import {defaultMix} from '../games/warung-bakso/ambience.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

test('WB-SANJUNG-INTERACTION: bank SQLite memiliki variasi untuk VIP, drama, tantangan, cuaca, dan bersih',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const store=createDialogueStore(db)
    const expected:{category:string;subIntent:string;minimum:number}[]=[
      {category:'VIP_ACCESS',subIntent:'opened',minimum:3},
      {category:'VIP_ACCESS',subIntent:'extended',minimum:3},
      {category:'VIP_ACCESS_EXPLAIN',subIntent:'optional_access',minimum:100},
      {category:'VIP_ORDER',subIntent:'received',minimum:3},
      {category:'VIP_ORDER',subIntent:'served',minimum:3},
      {category:'VIP_EXIT',subIntent:'expired',minimum:3},
      {category:'MICRO_CHALLENGE',subIntent:'joget_open',minimum:2},
      {category:'MICRO_CHALLENGE',subIntent:'clean_won',minimum:2},
      {category:'MICRO_CHALLENGE',subIntent:'sultan_open',minimum:3},
      {category:'MICRO_CHALLENGE',subIntent:'sultan_won',minimum:2},
      {category:'MICRO_CHALLENGE',subIntent:'sultan_expired',minimum:3},
      {category:'INTERACTION_RESULT',subIntent:'weather_changed',minimum:2},
      {category:'INTERACTION_RESULT',subIntent:'clean_done',minimum:2}
    ]
    for(const item of expected){
      const entries=store.list(item.category as never).filter(entry=>entry.subIntent===item.subIntent && entry.enabled)
      assert.ok(entries.length>=item.minimum,`${item.category}/${item.subIntent} butuh variasi; ada ${entries.length}`)
    }
    assert.equal(store.list('DRAMA_EVENT').some(entry=>entry.enabled && entry.subIntent.startsWith('hungry_corgi_')),false)
    assert.equal(store.list('DRAMA_EVENT').some(entry=>entry.enabled && entry.subIntent.startsWith('sultan_rivalry_')),false)
    assert.equal(store.list('VIP_ACCESS_EXPLAIN').some(entry=>entry.enabled&&/gift satu koin/i.test(entry.template)),false,'CTA VIP harus mencakup enam gift unggulan, bukan hanya Mawar')
    for(const category of ['VIP_ACCESS','VIP_ORDER','VIP_EXIT','MICRO_CHALLENGE','DRAMA_EVENT','INTERACTION_RESULT'] as const)
      for(const entry of store.list(category)) assert.equal(isSafeDialogueText(entry.template),true,`${entry.id} harus lolos batas dan filter FYP-Safe`)
    const engine=createDialogueEngine(store,{random:()=>0})
    const vip=engine.next('VIP_ACCESS',{name:'Budi',seconds:30},'normal',undefined,78,undefined,'opened')
    assert.ok(vip)
    assert.match(vip.text,/Budi/)
    assert.match(vip.text,/30/)
  } finally {db.close()}
})

test('WB-SANJUNG-INTERACTION: seed CTA VIP lama diperbarui tanpa menyentuh kalimat custom operator',()=>{
  const db=new DatabaseSync(':memory:')
  try{
    const store=createDialogueStore(db)
    db.prepare("UPDATE dialogue_entries SET template='Kak {name}, gift satu koin membuka meja VIP.' WHERE game_id='warung-bakso' AND id='vip_access_explain_001' AND source='seed'").run()
    store.addCustom({id:'operator_vip_old',category:'VIP_ACCESS_EXPLAIN',subIntent:'optional_access',speaker:'chef',tone:'warm',template:'Gift satu koin ini boleh dipilih, Kak {name}.',weight:10})
    const migrated=createDialogueStore(db)
    assert.match(migrated.list('VIP_ACCESS_EXPLAIN').find(entry=>entry.id==='vip_access_explain_001')?.template??'',/gift unggulan/)
    assert.match(migrated.list('VIP_ACCESS_EXPLAIN').find(entry=>entry.id==='operator_vip_old')?.template??'',/gift satu koin/i)
  }finally{db.close()}
})

test('WB-SANJUNG-INTERACTION: cuaca baru diberi ucapan database setelah perubahan berhasil',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const store=createDialogueStore(db)
    const game=restaurant({...defaults,v5Dialogue:true,npc:false,npcCount:0},undefined,defaultMix,'simulator',store)
    const vote=(id:string,userId:string)=>({id,source:'simulator' as const,timestamp:1,user:{id:userId,username:userId},type:'COMMENT' as const,data:{message:'hujan'}})
    game.onEvent(vote('vote-1','viewer-1'))
    game.onEvent(vote('vote-2','viewer-2'))
    assert.notEqual(game.snapshot().dialogue?.category,'INTERACTION_RESULT','dua vote belum mengubah cuaca')
    game.onEvent(vote('vote-3','viewer-3'))
    assert.equal(game.snapshot().dialogue?.category,'INTERACTION_RESULT')
    assert.match(game.snapshot().dialogue?.text??'',/hujan/i)
  } finally {db.close()}
})

test('WB-SANJUNG-INTERACTION: event drama diucapkan dari bank SQLite, bukan teks snapshot langsung',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const store=createDialogueStore(db)
    const game=restaurant({...defaults,v5Dialogue:true,dramaEnabled:true,dramaIntervalSec:60,npc:false,npcCount:0},undefined,defaultMix,'simulator',store)
    let spoken=false
    for(let i=0;i<65;i++){
      game.tick?.(1000)
      if(game.snapshot().dialogue?.category==='DRAMA_EVENT'){spoken=true;break}
    }
    assert.equal(spoken,true)
    assert.ok(store.list('DRAMA_EVENT').some(entry=>entry.enabled && entry.subIntent.endsWith('_open')))
  } finally {db.close()}
})

test('WB-SANJUNG-INTERACTION: tantangan membuka dialog dari bank berdasarkan sub-intent',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const store=createDialogueStore(db)
    const game=restaurant({...defaults,v5Dialogue:true,dramaEnabled:false,npc:false,npcCount:0},undefined,defaultMix,'simulator',store)
    let spoken=false
    for(let i=0;i<45;i++){
      game.tick?.(1000)
      if(game.snapshot().dialogue?.category==='MICRO_CHALLENGE'){spoken=true;break}
    }
    assert.equal(spoken,true)
    assert.ok(store.list('MICRO_CHALLENGE').some(entry=>entry.enabled && entry.subIntent.endsWith('_open')))
  } finally {db.close()}
})

test('WB-SANJUNG-INTERACTION: penonton hanya dipuji setelah animasi bersih benar-benar selesai',()=>{
  const db=new DatabaseSync(':memory:')
  try {
    const store=createDialogueStore(db)
    const game=restaurant({...defaults,v5Dialogue:true,dramaEnabled:false,npc:false,npcCount:0,maxBowls:1,autoCleanSec:0,queueS08:false},undefined,defaultMix,'simulator',store)
    game.onEvent({id:'clean-order',source:'simulator',timestamp:1,user:{id:'customer',username:'Tamu'},type:'COMMENT',data:{message:'mau bakso'}})
    for(let i=0;i<80 && !game.snapshot().tables.some(table=>table.spilled);i++) game.tick?.(500)
    assert.ok(game.snapshot().tables.some(table=>table.spilled),'pesanan harus menghasilkan meja yang perlu dibersihkan')
    assert.equal(game.onEvent({id:'clean-command',source:'simulator',timestamp:2,user:{id:'helper',username:'Rani'},type:'COMMENT',data:{message:'bersih'}}),'accepted')
    assert.notEqual(game.snapshot().dialogue?.category,'INTERACTION_RESULT','jangan sebut berhasil sebelum animasi selesai')
    for(let i=0;i<10;i++) game.tick?.(500)
    assert.equal(game.snapshot().dialogue?.category,'INTERACTION_RESULT')
    assert.match(game.snapshot().dialogue?.text??'',/Rani/)
  } finally {db.close()}
})
