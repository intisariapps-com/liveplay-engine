import test from 'node:test'
import assert from 'node:assert/strict'
import {calmVolume} from '../apps/renderer-warung-bakso/ambience.ts'
import {playback} from '../apps/renderer-warung-bakso/ambience.ts'
import type {Scene} from '../games/warung-bakso/ambience.ts'

// This test file runs in its own Node process. Resolve play() in arbitrary order.
function setup(preview=false){
  const frames=new Map<number, FrameRequestCallback>()
  const tracks:Clip[]=[]
  const button={hidden:true,onclick:()=>{},textContent:''}
  const stage={dataset:{playing:''},append(){}}
  const win={top:{},self:{},addEventListener(){}}
  if(!preview) win.self=win.top
  function deferred(){
    let resolve!:()=>void
    let reject!:(error:Error)=>void
    const promise=new Promise<void>((ok,err)=>{resolve=ok;reject=err})
    return {promise,resolve,reject}
  }
  class Clip {
    volume=0
    paused=true
    calls:ReturnType<typeof deferred>[]=[]
    constructor(){ tracks.push(this) }
    play(){
      const call=deferred()
      this.calls.push(call)
      return call.promise.then(()=>{this.paused=false})
    }
    pause(){this.paused=true}
  }
  let id=0
  Object.assign(globalThis,{
    window:win,Audio:Clip,document:{createElement:()=>button},
    requestAnimationFrame(fn:FrameRequestCallback){frames.set(++id,fn);return id},
    cancelAnimationFrame(i:number){frames.delete(i)}
  })
  const sync=playback(stage as unknown as HTMLElement)
  return {tracks,button,stage,sync,stop:()=>sync(),
    set:(scene:Scene,volume=30)=>sync({mode:scene,scene,volume}),
    async finish(){
      await new Promise(resolve=>setImmediate(resolve))
      for(const [key,fn] of frames){frames.delete(key);fn(performance.now()+1400)}
    }}
}

test('B3 perubahan volume tidak memanggil play ulang saat memuat atau memutar',async()=>{
  const {set,tracks,finish}=setup()
  set('warung');set('warung',60)
  const track=tracks[0]
  assert.equal(track.calls.length,1)
  track.calls[0].resolve()
  await finish()
  assert.equal(track.volume,calmVolume('warung',60))
  set('warung',45)
  await finish()
  assert.equal(track.calls.length,1)
  assert.equal(track.volume,calmVolume('warung',45))
  set('warung',0)
  assert.ok(track.paused)
})

test('B3 play terlambat tidak membunyikan ulang sesi terputus atau mematikan sesi baru',async()=>{
  const {set,stop,tracks,finish,stage}=setup()
  set('angin');stop()
  const track=tracks[0]
  track.calls[0].resolve()
  await finish()
  assert.ok(track.paused)
  set('angin');stop();set('angin')
  assert.equal(tracks.length,1)
  track.calls[2].resolve()
  await finish()
  track.calls[1].resolve()
  await finish()
  assert.equal(stage.dataset.playing,'angin')
  assert.equal(track.paused,false)
  assert.equal(track.volume,calmVolume('angin',30))
})

test('B3 hanya penolakan terbaru menawarkan tombol dan klik ganda tidak menggandakan play',async()=>{
  const {set,button,tracks,finish}=setup()
  set('angin');set('hujan')
  const denied=new DOMException('blocked','NotAllowedError')
  tracks[0].calls[0].reject(denied)
  await finish()
  assert.ok(button.hidden)
  const rain=tracks[1]
  rain.calls[0].reject(denied)
  await finish()
  assert.equal(button.textContent,'Aktifkan suara')
  set('hujan',70)
  assert.equal(button.hidden,false)
  button.onclick();button.onclick()
  assert.equal(rain.calls.length,2)
  rain.calls[1].resolve()
  await finish()
  assert.equal(rain.volume,calmVolume('hujan',70))
})

test('B3 pratinjau tidak membuat elemen audio',()=>{
  const {set,tracks,stage}=setup(true)
  set('warung')
  assert.equal(tracks.length,0)
  assert.equal(stage.dataset.playing,'preview')
})

test('Suara pratinjau opt-in: setPreviewMuted(false) mengaktifkan audio dan setPreviewMuted(true) membisukan kembali',async()=>{
  const {set,tracks,stage,sync,finish}=setup(true)
  set('warung',40)
  assert.equal(tracks.length,0)
  assert.equal(stage.dataset.playing,'preview')

  sync.setPreviewMuted(false)
  assert.equal(tracks.length,1)
  tracks[0].calls[0].resolve()
  await finish()
  assert.equal(stage.dataset.playing,'warung')
  assert.equal(tracks[0].paused,false)
  assert.equal(tracks[0].volume,calmVolume('warung',40))

  sync.setPreviewMuted(true)
  assert.equal(stage.dataset.playing,'preview')
  assert.equal(tracks[0].paused,true)
  assert.equal(tracks[0].volume,0)
})
