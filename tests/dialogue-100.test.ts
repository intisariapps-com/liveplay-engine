import {test} from 'node:test'
import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import {createDialogueStore} from '../games/warung-bakso/dialogue-store.ts'
import {createDialogueEngine} from '../games/warung-bakso/dialogue-engine.ts'
import {isSafeDialogueText} from '../games/warung-bakso/dialogue-store.ts'

test('setiap kategori S.A.N.J.U.N.G. memiliki sedikitnya 100 kalimat unik aktif di SQLite', () => {
  const store = createDialogueStore(new DatabaseSync(':memory:'))
  for (const category of store.categories) {
    const entries = store.list(category).filter(entry => entry.enabled)
    const unique = new Set(entries.map(entry => entry.template)).size
    assert.ok(unique >= 100, `${category}: ${unique} kalimat unik`)
    for (const tone of ['warm', 'flattery', 'comedy', 'hype']) {
      assert.ok(entries.filter(entry => entry.tone === tone).length >= 25, `${category}: tone ${tone} kurang dari 25`)
    }
    for (const entry of entries.filter(entry => entry.id.startsWith('variety_'))) {
      const rendered = entry.template.replace(/\{(\w+)\}/g, (_,slot:string) => 'X'.repeat(({name:14,rescuer:14,gift:20,menu:20,namesBatch:24}[slot as 'name'] ?? 10)))
      assert.ok(isSafeDialogueText(rendered), `${entry.id}: teks melewati batas atau filter`)
    }
  }
})

test('setiap kategori dapat mengeluarkan 100 teks unik berurutan untuk konteks luas',()=>{
  const db=new DatabaseSync(':memory:')
  try{
    const store=createDialogueStore(db)
    const engine=createDialogueEngine(store,{random:()=>0.5})
    for(const category of store.categories){
      engine.reset()
      const spoken:string[]=[]
      for(let i=0;i<100;i++){
        const result=engine.next(category,{name:'Rani',gift:'Mawar',menu:'Bakso',dirtyBowls:5},'normal')
        assert.ok(result,`${category}: pool habis setelah ${i} ucapan`)
        spoken.push(result.text)
      }
      assert.equal(new Set(spoken).size,100,`${category}: ada teks render berulang`)
    }
  }finally{db.close()}
})

test('gaya koki memilih nada yang sesuai dari bank baru', () => {
  const store = createDialogueStore(new DatabaseSync(':memory:'))
  for (const tone of ['warm', 'flattery', 'comedy', 'hype'] as const) {
    const engine = createDialogueEngine(store, {random: () => 0.5})
    const result = engine.next('ORDER_ONE', {name: 'Rina'}, 'normal', tone)
    assert.ok(result)
    assert.equal(store.list('ORDER_ONE').find(entry => entry.id === result.entryId)?.tone, tone)
    const vip = engine.next('VIP_ACCESS', {name: 'Rina',seconds:30}, 'normal', tone, 78, undefined, 'opened')
    assert.ok(vip)
    assert.match(vip.text, /30/)
    assert.equal(store.list('VIP_ACCESS').find(entry => entry.id === vip.entryId)?.tone, tone)
  }
})

test('rotasi memakai 100 template tanpa pengulangan lalu berhenti sampai engine direset',()=>{
  const db=new DatabaseSync(':memory:')
  try{
    const store=createDialogueStore(db)
    db.prepare("UPDATE dialogue_entries SET enabled=0 WHERE game_id='warung-bakso' AND category='ORDER_ONE'").run()
    db.prepare("UPDATE dialogue_fragments SET enabled=0 WHERE game_id='warung-bakso' AND category='ORDER_ONE'").run()
    for(let i=1;i<=100;i++){
      const suffix=String(i).padStart(3,'0')
      store.addCustom({id:`rotate_${suffix}`,category:'ORDER_ONE',subIntent:`slot_${suffix}`,template:`Dialog rotasi nomor ${suffix}.`,weight:10})
    }
    const engine=createDialogueEngine(store,{random:()=>0.5})
    const spoken=Array.from({length:100},()=>engine.next('ORDER_ONE')?.text)
    assert.ok(spoken.every(Boolean))
    assert.equal(new Set(spoken).size,100)
    assert.equal(engine.next('ORDER_ONE'),null)
    engine.reset()
    assert.ok(engine.next('ORDER_ONE'))
  }finally{db.close()}
})

test('rotasi tetap memakai lintas tone setelah 25 kandidat tone pilihan habis',()=>{
  const db=new DatabaseSync(':memory:')
  try{
    const store=createDialogueStore(db)
    db.prepare("UPDATE dialogue_entries SET enabled=0 WHERE game_id='warung-bakso' AND category='ORDER_ONE'").run()
    db.prepare("UPDATE dialogue_fragments SET enabled=0 WHERE game_id='warung-bakso' AND category='ORDER_ONE'").run()
    const tones=['warm','flattery','comedy','hype'] as const
    for(let i=1;i<=100;i++){
      const suffix=String(i).padStart(3,'0')
      store.addCustom({id:`tone_${suffix}`,category:'ORDER_ONE',subIntent:`tone_${suffix}`,
        template:`Dialog gaya ${suffix}.`,weight:10,tone:tones[Math.floor((i-1)/25)]})
    }
    const engine=createDialogueEngine(store,{random:()=>0.5})
    const spoken=Array.from({length:100},()=>engine.next('ORDER_ONE',{},'normal','warm')?.text)
    assert.ok(spoken.every(Boolean))
    assert.equal(new Set(spoken).size,100)
    assert.equal(engine.next('ORDER_ONE',{},'normal','warm'),null)
  }finally{db.close()}
})
