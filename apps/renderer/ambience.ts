import type {Scene,Mix} from '../../games/warung-bakso/ambience.ts'

type Sound=Mix & {scene:Scene}
type Clip='warung'|'angin'|'hujan'
const clipFor:Record<Scene,Clip>={pagi:'warung',warung:'warung',angin:'angin',malam:'angin',hujan:'hujan',petir:'hujan'}

export const DUCK_FACTOR=0.35
export const THUNDER_MULTIPLIER=0.35
export const THUNDER_MAX_GAIN=0.25

const SCENE_GAIN:Record<Scene,number>={
  pagi:0.6,
  warung:0.65,
  angin:0.8,
  malam:0.7,
  hujan:0.55,
  petir:0.55
}

export function clipGain(scene:Scene):number {
  return SCENE_GAIN[scene]
}

export function calmVolume(scene:Scene,volumePercent:number,ducking=false):number {
  if(!Number.isFinite(volumePercent) || volumePercent<=0) return 0
  const clamped=Math.min(100,volumePercent)
  const base=(clamped/100)*clipGain(scene)
  return ducking ? base*DUCK_FACTOR : base
}

export function thunderGain(volumeRatio:number,ducking=false):number {
  if(!Number.isFinite(volumeRatio) || volumeRatio<=0) return 0
  const clamped=Math.min(1,volumeRatio)
  const peak=Math.min(THUNDER_MAX_GAIN,clamped*THUNDER_MULTIPLIER)
  return ducking ? peak*DUCK_FACTOR : peak
}

export function dingGain(volumePercent:number,ducked=false):number {
  if(!Number.isFinite(volumePercent) || volumePercent<=0) return 0
  const norm=Math.min(100,Math.max(0,volumePercent))/100
  return Math.min(0.14,norm*0.18)*(ducked ? 0.45 : 1)
}

export type PlaybackDeps={
  isPreview?:boolean
  createAudio?:(src:string)=>HTMLAudioElement
  createButton?:()=>HTMLButtonElement
  createAudioContext?:()=>AudioContext|undefined
  raf?:(cb:(now:number)=>void)=>number
  cancelRaf?:(id:number)=>void
  now?:()=>number
  isSpeaking?:()=>boolean
  onPageHide?:(handler:()=>void)=>void
}

// Playback only. Clips are bundled locally and no media is requested by the dashboard iframe unless unmuted opt-in.
export function playback(stage:HTMLElement,deps?:PlaybackDeps) {
  const isPreview=deps?.isPreview ?? (window.top!==window.self)
  let previewMuted=isPreview
  const createButton=deps?.createButton ?? (()=>document.createElement('button'))
  const createAudio=deps?.createAudio ?? ((src:string)=>new Audio(src))
  const raf=deps?.raf ?? ((cb:(now:number)=>void)=>requestAnimationFrame(cb))
  const cancelRaf=deps?.cancelRaf ?? ((id:number)=>cancelAnimationFrame(id))
  const nowFn=deps?.now ?? (()=>performance.now())
  const createAudioContext=deps?.createAudioContext ?? (()=>{
    const AC=window.AudioContext || (window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext
    return AC ? new AC() : undefined
  })
  const onPageHide=deps?.onPageHide ?? ((handler:()=>void)=>window.addEventListener('pagehide',handler))

  let button:HTMLButtonElement|undefined
  function ensureButton():HTMLButtonElement {
    if(!button){
      button=createButton()
      button.id='enable-sound'
      button.hidden=true
      button.onclick=()=>{if(button && !button.hidden && current && !previewMuted) void play(current)}
      stage.append(button)
    }
    return button
  }
  const tracks=new Map<Clip,HTMLAudioElement>()
  let desiredSound:Sound|undefined
  let current:Scene|undefined
  let playing:HTMLAudioElement|undefined
  let volumePercent=0
  let lastTargetVolume=0
  let manualDucking=false
  let request=0
  let fade=0
  let lastDingAt=-Infinity
  let ctx:AudioContext|undefined
  stage.dataset.playing=previewMuted?'preview':'off'

  function isDucking():boolean {
    if(manualDucking) return true
    if(deps?.isSpeaking) return deps.isSpeaking()
    return typeof window!=='undefined' && Boolean(window.speechSynthesis?.speaking)
  }

  function effectiveVolume(scene=current):number {
    if(!scene || volumePercent<=0) return 0
    return calmVolume(scene,volumePercent,isDucking())
  }

  function silence(){
    request++
    current=undefined
    playing=undefined
    volumePercent=0
    lastTargetVolume=0
    cancelRaf(fade)
    if(button) button.hidden=true
    stage.dataset.playing=previewMuted && isPreview ? 'preview' : 'off'
    for(const track of tracks.values()){
      track.pause()
      track.volume=0
    }
  }

  function transition(to:HTMLAudioElement){
    cancelRaf(fade)
    const start=nowFn()
    const targetLevel=effectiveVolume(current)
    const levels=[...tracks.values()].map(track=>({track,from:track.volume}))
    function update(now:number){
      const weight=Math.max(0,Math.min(1,(now-start)/1200))
      for(const {track,from} of levels){
        const target=track===to ? targetLevel : 0
        track.volume=from*(1-weight)+target*weight
        if(!target && weight===1) track.pause()
      }
      if(weight<1) fade=raf(update)
    }
    fade=raf(update)
  }

  async function play(scene:Scene){
    const id=++request
    const clip=clipFor[scene]
    const btn=ensureButton()
    cancelRaf(fade)
    btn.hidden=true
    playing=undefined
    let track=tracks.get(clip)
    if(!track){
      track=createAudio('/'+clip+'.mp3')
      track.loop=true
      track.volume=0
      tracks.set(clip,track)
    }
    try{
      await track.play()
      if(id!==request || previewMuted){
        if(previewMuted || !current || clipFor[current]!==clip) track.pause()
        return
      }
      playing=track
      stage.dataset.playing=scene
      lastTargetVolume=effectiveVolume(scene)
      transition(track)
    }catch(err){
      if(id!==request || previewMuted) return
      for(const audio of tracks.values()){audio.pause();audio.volume=0}
      stage.dataset.playing='off'
      btn.textContent=err instanceof DOMException && err.name==='NotAllowedError'
        ? 'Aktifkan suara' : 'Coba suara lagi'
      btn.hidden=false
    }
  }

  function thunder(){
    if(previewMuted || !current || volumePercent<=0 || (button && !button.hidden)) return
    const peak=thunderGain(volumePercent/100,isDucking())
    if(peak<=0) return
    try{
      ctx=ctx??createAudioContext()
      if(!ctx) return
      if(ctx.state==='suspended') void ctx.resume()
      const len=Math.floor(ctx.sampleRate*1.4)
      const buf=ctx.createBuffer(1,len,ctx.sampleRate)
      const data=buf.getChannelData(0)
      const attackSamples=Math.max(1,Math.floor(ctx.sampleRate*0.08))
      for(let i=0;i<len;i++){
        const attack=Math.min(1,i/attackSamples)
        const decay=Math.exp(-i/(ctx.sampleRate*0.45))
        data[i]=(Math.random()*2-1)*attack*decay
      }
      const src=ctx.createBufferSource()
      src.buffer=buf
      const filter=ctx.createBiquadFilter()
      filter.type='lowpass'
      filter.frequency.value=120
      const gain=ctx.createGain()
      gain.gain.value=peak
      src.connect(filter).connect(gain).connect(ctx.destination)
      src.start()
    }catch{}
  }

  function setDucking(active:boolean){
    if(manualDucking===active) return
    manualDucking=active
    if(current && playing && volumePercent>0){
      lastTargetVolume=effectiveVolume(current)
      transition(playing)
    }
  }

  function ding(nowMs=Date.now()):boolean {
    if(previewMuted || !current || volumePercent<=0 || (button && !button.hidden)) return false
    if(nowMs-lastDingAt<2500) return false
    const peak=dingGain(volumePercent,isDucking())
    if(peak<=0) return false
    try{
      ctx=ctx??createAudioContext()
      if(!ctx) return false
      if(ctx.state==='suspended') void ctx.resume()
      if(typeof ctx.createOscillator==='function'){
        const t0=typeof ctx.currentTime==='number' ? ctx.currentTime : 0
        const gain=ctx.createGain()
        gain.gain.value=peak
        gain.gain.setValueAtTime?.(peak,t0)
        gain.gain.exponentialRampToValueAtTime?.(0.0001,t0+0.18)
        gain.connect(ctx.destination)
        const osc=ctx.createOscillator()
        osc.type='sine'
        osc.frequency.value=880
        osc.frequency.setValueAtTime?.(880,t0)
        osc.frequency.setValueAtTime?.(1320,t0+0.06)
        osc.connect(gain)
        osc.start(t0)
        osc.stop(t0+0.18)
      }else{
        const len=Math.max(1,Math.floor(ctx.sampleRate*0.18))
        const buf=ctx.createBuffer(1,len,ctx.sampleRate)
        const data=buf.getChannelData(0)
        for(let i=0;i<len;i++){
          const t=i/ctx.sampleRate
          const env=Math.exp(-t/0.06)
          data[i]=(0.65*Math.sin(2*Math.PI*880*t)+0.35*Math.sin(2*Math.PI*1320*t))*env
        }
        const src=ctx.createBufferSource()
        src.buffer=buf
        const gain=ctx.createGain()
        gain.gain.value=peak
        src.connect(gain).connect(ctx.destination)
        src.start()
      }
      lastDingAt=nowMs
      return true
    }catch{
      return false
    }
  }

  onPageHide(silence)
  const update=(sound?:Sound)=>{
    desiredSound=sound
    if(previewMuted){
      stage.dataset.playing=isPreview ? 'preview' : 'off'
      return
    }
    if(!sound || sound.mode==='off' || sound.volume<=0){
      if(current || playing || volumePercent>0) silence()
      return
    }
    const nextTarget=calmVolume(sound.scene,sound.volume,isDucking())
    if(current===sound.scene){
      if(volumePercent===sound.volume && Math.abs(lastTargetVolume-nextTarget)<1e-6) return
      volumePercent=sound.volume
      lastTargetVolume=nextTarget
      if(playing) transition(playing)
      return
    }
    current=sound.scene
    volumePercent=sound.volume
    lastTargetVolume=nextTarget
    void play(current)
  }
  function setPreviewMuted(muted:boolean){
    if(previewMuted===muted) return
    previewMuted=muted
    if(muted){
      silence()
      stage.dataset.playing=isPreview ? 'preview' : 'off'
      return
    }
    stage.dataset.playing='off'
    if(desiredSound) update(desiredSound)
  }
  return Object.assign(update,{thunder,setDucking,ding,setPreviewMuted})
}
