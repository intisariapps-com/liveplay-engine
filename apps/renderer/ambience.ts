import type {Scene,Mix} from '../../games/warung-bakso/ambience.ts'

type Sound=Mix & {scene:Scene}
type Clip='warung'|'angin'|'hujan'
const clipFor:Record<Scene,Clip>={pagi:'warung',warung:'warung',angin:'angin',malam:'angin',hujan:'hujan',petir:'hujan'}

// Playback only. Clips are bundled locally and no media is requested by the dashboard iframe.
export function playback(stage:HTMLElement) {
  if(window.top!==window.self) {
    stage.dataset.playing='preview'
    return Object.assign((_sound?:Sound)=>{},{thunder(){}})
  }
  const button=document.createElement('button')
  button.id='enable-sound'
  button.hidden=true
  stage.append(button)
  const tracks=new Map<Clip,HTMLAudioElement>()
  let current:Scene|undefined
  let playing:HTMLAudioElement|undefined
  let volume=0
  let request=0
  let fade=0
  let ctx:AudioContext|undefined
  stage.dataset.playing='off'

  function silence(){
    request++
    current=undefined
    playing=undefined
    volume=0
    cancelAnimationFrame(fade)
    button.hidden=true
    stage.dataset.playing='off'
    for(const track of tracks.values()){
      track.pause()
      track.volume=0
    }
  }

  function transition(to:HTMLAudioElement){
    cancelAnimationFrame(fade)
    const start=performance.now()
    const levels=[...tracks.values()].map(track=>({track,from:track.volume}))
    function update(now:number){
      const weight=Math.max(0,Math.min(1,(now-start)/1200))
      for(const {track,from} of levels){
        const target=track===to ? volume : 0
        track.volume=from*(1-weight)+target*weight
        if(!target && weight===1) track.pause()
      }
      if(weight<1) fade=requestAnimationFrame(update)
    }
    fade=requestAnimationFrame(update)
  }

  async function play(scene:Scene){
    const id=++request
    const clip=clipFor[scene]
    cancelAnimationFrame(fade)
    button.hidden=true
    playing=undefined
    let track=tracks.get(clip)
    if(!track){
      track=new Audio('/'+clip+'.mp3')
      track.loop=true
      track.volume=0
      tracks.set(clip,track)
    }
    try{
      await track.play()
      if(id!==request){
        if(!current || clipFor[current]!==clip) track.pause()
        return
      }
      playing=track
      stage.dataset.playing=scene
      transition(track)
    }catch(err){
      if(id!==request) return
      for(const audio of tracks.values()){audio.pause();audio.volume=0}
      stage.dataset.playing='off'
      button.textContent=err instanceof DOMException && err.name==='NotAllowedError'
        ? 'Aktifkan suara' : 'Coba suara lagi'
      button.hidden=false
    }
  }

  function thunder(){
    if(!current || !volume || !button.hidden) return
    try{
      const AC=window.AudioContext || (window as unknown as {webkitAudioContext?:typeof AudioContext}).webkitAudioContext
      if(!AC) return
      ctx=ctx??new AC()
      if(ctx.state==='suspended') void ctx.resume()
      const len=Math.floor(ctx.sampleRate*1.4)
      const buf=ctx.createBuffer(1,len,ctx.sampleRate)
      const data=buf.getChannelData(0)
      for(let i=0;i<len;i++) data[i]=(Math.random()*2-1)*Math.exp(-i/(ctx.sampleRate*.45))
      const src=ctx.createBufferSource()
      src.buffer=buf
      const filter=ctx.createBiquadFilter()
      filter.type='lowpass'
      filter.frequency.value=160
      const gain=ctx.createGain()
      gain.gain.value=Math.min(1,volume*1.1)
      src.connect(filter).connect(gain).connect(ctx.destination)
      src.start()
    }catch{}
  }

  button.onclick=()=>{if(!button.hidden && current) void play(current)}
  window.addEventListener('pagehide',silence)
  const update=(sound?:Sound)=>{
    if(!sound || sound.mode==='off' || !sound.volume){
      if(current) silence()
      return
    }
    const nextVolume=sound.volume/100
    if(current===sound.scene){
      if(volume===nextVolume) return
      volume=nextVolume
      if(playing) transition(playing)
      return
    }
    current=sound.scene
    volume=nextVolume
    void play(current)
  }
  return Object.assign(update,{thunder})
}
