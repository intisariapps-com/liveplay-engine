import assert from 'node:assert/strict'
import test from 'node:test'
import {classifyOtherChat} from '../packages/game-sdk/other-chat-router.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'

test('Warung parser handles commands before any other-chat route',()=>{
  const reasons:string[]=[]
  const game=restaurant({...defaults,npc:false,npcCount:0,cooldown:0},reason=>reasons.push(reason))
  const send=(id:string,message:string)=>game.onEvent({id,source:'simulator',timestamp:1,user:{id,username:id},type:'COMMENT',data:{message}})
  assert.equal(send('a','BAKSO'),'accepted')
  assert.deepEqual(reasons,[])
  assert.equal(send('b','mie ayam'),'accepted','existing CHAT_GIMMICK keeps priority')
  assert.deepEqual(reasons,[])
  assert.equal(send('c','es teh'),'ignored')
  assert.deepEqual(reasons,['other'])
  assert.equal(send('d','halo'),'ignored')
  assert.deepEqual(reasons,['other','other'])
})

test('other-chat classifier returns only an intent or drop',()=>{
  const samples: Array<[string,string]> = [
    ['mie ayam','OTHER_OFF_MENU'],
    ['mau ikut','OTHER_HOW_TO'],
    ['halo kak','OTHER_GREET_BYE'],
    ['makasih ya','OTHER_PRAISE'],
    ['cihuy','OTHER_RANDOM_SAFE'],
    ['?','DROP_SILENT'],
    ['123456','DROP_SILENT'],
    ['q','DROP_SILENT'],
    ['buka https://example.com','DROP_SILENT'],
    ['wajib gift dulu','DROP_SILENT']
  ]
  for(const [input,expected] of samples) assert.equal(classifyOtherChat(input),expected,input)
})

test('classifier supports scoped keyword rules without leaking raw chat',()=>{
  const rules=[{bucket:'OTHER_OFF_MENU' as const,keyword:'seblak',matchMode:'word' as const}]
  assert.equal(classifyOtherChat('ada seblak?',rules),'OTHER_OFF_MENU')
  assert.equal(classifyOtherChat('perseblakan',rules),'OTHER_RANDOM_SAFE')
  assert.equal(classifyOtherChat('topik rahasia',[{bucket:'DROP_SILENT',keyword:'rahasia',matchMode:'word'}]),'DROP_SILENT')
  assert.equal(classifyOtherChat('rahasiaan',[{bucket:'DROP_SILENT',keyword:'rahasia',matchMode:'word'}]),'OTHER_RANDOM_SAFE')
  assert.equal(classifyOtherChat('   '),'DROP_SILENT')
})
