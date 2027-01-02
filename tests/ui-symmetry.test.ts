import test from 'node:test'
import assert from 'node:assert/strict'
import {createSession} from '../packages/core/index.ts'
import {restaurant} from '../games/warung-bakso/play.ts'
import {defaults} from '../games/warung-bakso/preset.ts'
import {createTts, type AudioClipLike} from '../apps/renderer-warung-bakso/tts.ts'
import {resolveSpotlight, formatRankRows, menuPageRows} from '../apps/renderer-warung-bakso/hud.ts'
import type {Snapshot} from '../packages/client/index.ts'

test('menu menjelaskan efek aktif dan mengikuti filter gift operator', () => {
  const all=createSession({gameId:'warung-bakso',create:restaurant}).snapshot() as Snapshot
  assert.equal(all.state?.giftMenu?.length,6)
  const filtered=createSession({gameId:'warung-bakso',create:()=>restaurant({...defaults,giftId:'5655'})}).snapshot() as Snapshot
  assert.equal(filtered.state?.giftMenu?.length,1)
  assert.match(filtered.state!.giftMenu![0].action,/Mawar|Bunga/)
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

test('V3-3 menu lebih dari tiga entri dipaginasi tanpa memotong label',()=>{
  const items=Array.from({length:7},(_,i)=>({gift:'Gift '+i,action:'Aksi '+i}))
  assert.deepEqual(menuPageRows(items,0),['Gift 0 · Aksi 0','Gift 1 · Aksi 1','Gift 2 · Aksi 2'])
  assert.deepEqual(menuPageRows(items,1),['Gift 3 · Aksi 3','Gift 4 · Aksi 4','Gift 5 · Aksi 5'])
  assert.deepEqual(menuPageRows(items,2),['Gift 6 · Aksi 6'])
})

test('V3-3 spotlight gift menunjukkan antrean aktif tanpa menutupi ucapan',()=>{
  const snap=createSession({gameId:'warung-bakso',create:restaurant}).snapshot() as Snapshot
  snap.status='running'
  snap.state!.thanks={kind:'GIFT',username:'Budi',giftName:'Rose',count:3,eventId:'g1'}
  snap.state!.giftQueue={pending:2,compact:1}
  snap.state!.giftReceipt={eventId:'g3',username:'Sari',giftName:'Coffee',count:1,status:'queued'}
  const card=resolveSpotlight(snap)!
  assert.match(card.title,/Budi/)
  assert.match(card.sub,/Rose/)
  assert.match(card.sub,/2 antre/)
  assert.doesNotMatch(card.sub,/1 diringkas/)
})
