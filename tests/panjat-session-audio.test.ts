import assert from 'node:assert/strict'
import {DatabaseSync} from 'node:sqlite'
import test from 'node:test'
import {createPanjatDialogueStore} from '../games/panjat-pinang/dialogue-store.ts'
import {panjatPinang} from '../games/panjat-pinang/play.ts'
import {panjatDefaults} from '../games/panjat-pinang/preset.ts'
import {createPanjatServerTts} from '../apps/server/tts-panjat.ts'
import type {TtsClip} from '../apps/server/tts.ts'
import type {PanjatSnapshot, PanjatState} from '../packages/client/panjat-pinang.ts'

const snapshot = (state: PanjatState): PanjatSnapshot => ({version:1,sessionId:'test-session',gameId:'panjat-pinang',status:'running',seq:1,state})
test('presence uses the editable SQLite bank and late synthesis is cancelled after confirmation', async () => {
  const db = new DatabaseSync(':memory:')
  try {
    const bank = createPanjatDialogueStore(db)
    let resolve!: (value: Buffer) => void
    const clips: TtsClip[] = []
    const audio = createPanjatServerTts({id:'test',synthesize: () => new Promise(done => {resolve = done})}, {dialogueStore:bank,onClip:c=>clips.push(c)})
    const g = panjatPinang()
    g.onEvent({id:'p',source:'simulator',timestamp:0,type:'COMMENT',user:{id:'a',username:'Sari'},data:{message:'PINANG'}})
    const pending = audio.inspect(snapshot(g.snapshot()))
    assert.ok(resolve)
    g.onEvent({id:'h',source:'simulator',timestamp:0,type:'COMMENT',user:{id:'a',username:'Sari'},data:{message:'HADIR'}})
    await audio.inspect(snapshot(g.snapshot()))
    resolve(Buffer.from('fake-tts'))
    await pending
    assert.equal(clips.length,0)
    audio.dispose()
  } finally {db.close()}
})
test('browser announcements use database templates once per phase and disabled audio remains silent', async () => {
  const db = new DatabaseSync(':memory:')
  try {
    const bank = createPanjatDialogueStore(db)
    const clips: TtsClip[] = []
    const audio = createPanjatServerTts({id:'test',async synthesize(){throw new Error('browser should use text')}}, {dialogueStore:bank,onClip:c=>clips.push(c)})
    const g = panjatPinang({...panjatDefaults,ttsEngine:'browser'})
    g.onEvent({id:'p',source:'simulator',timestamp:0,type:'COMMENT',user:{id:'a',username:'Sari'},data:{message:'PINANG'}})
    await audio.inspect(snapshot(g.snapshot()))
    await audio.inspect(snapshot(g.snapshot()))
    assert.equal(clips.length,1)
    assert.equal(clips[0].engine,'browser')
    assert.equal(clips[0].category,'MC_CALL')
    assert.match(clips[0].text!,/Sari/)
    assert.ok(clips[0].panjatScope)
    g.configure?.({tts:false})
    await audio.inspect(snapshot(g.snapshot()))
    assert.equal(clips.length,1)
    audio.dispose()
  } finally {db.close()}
})
