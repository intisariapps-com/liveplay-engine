import test from 'node:test'
import assert from 'node:assert/strict'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'
import {createTts, type AudioClipLike} from '../apps/renderer/tts.ts'
import {resolveSpotlight, formatRankRows} from '../apps/renderer/hud.ts'
import type {Snapshot} from '../packages/client/index.ts'

test('menu menjelaskan efek aktif dan mengikuti filter gift operator', () => {
  const all=createSession({gameId:'warung-bakso',create:restaurant}).snapshot() as Snapshot
  assert.equal(all.state?.giftMenu?.length,3)
  const filtered=createSession({gameId:'warung-bakso',create:()=>restaurant({...defaults,giftId:'5655'})}).snapshot() as Snapshot
  assert.equal(filtered.state?.giftMenu?.length,1)
  assert.match(filtered.state!.giftMenu![0].action,/Bunga/)
})

test('gift tetap terlihat saat meja penuh; peringkat dibatasi tiga baris', () => {
  const snap=createSession({gameId:'warung-bakso',create:restaurant}).snapshot() as Snapshot
  snap.status='running'
  snap.state!.thanks={kind:'GIFT',username:'Budi',giftName:'Rose',count:3}
  snap.state!.tables=[{bowls:3,spilled:true}]
  assert.equal(resolveSpotlight(snap)?.tone,'thanks')
  snap.state!.scores=Array.from({length:8},(_,i)=>({id:String(i),username:'Uji',points:8-i}))
  assert.equal(formatRankRows(snap).length,3)
})

test('subtitle Neural menunggu playing, mengikuti klip dan bersih saat jeda', () => {
  const captions:unknown[]=[]
  const audios:AudioClipLike[]=[]
  const tts=createTts(false,undefined,undefined,src=>{
    const a:AudioClipLike={src,volume:1,paused:false,play:async()=>{},pause(){}}
    audios.push(a);return a
  },caption=>captions.push(caption))
  tts.playClip(true,true,{id:'a',url:'/tts/a.mp3',role:'chef',text:'Makasih Budi!'})
  assert.deepEqual(captions,[])
  audios[0].onplaying?.()
  assert.deepEqual(captions.at(-1),{text:'Makasih Budi!',role:'chef'})
  tts.playClip(true,true,{id:'b',url:'/tts/b.mp3',role:'customer',text:'Enak sekali!'})
  assert.equal(audios.length,1)
  audios[0].onended?.()
  assert.equal(captions.at(-1),null)
  audios[1].onplaying?.()
  assert.deepEqual(captions.at(-1),{text:'Enak sekali!',role:'customer'})
  tts.playClip(false,true)
  assert.equal(captions.at(-1),null)
  audios[1].onplaying?.()
  assert.equal(captions.at(-1),null)
  tts.dispose()
})
