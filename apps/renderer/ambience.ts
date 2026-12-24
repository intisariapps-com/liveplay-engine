import type {Scene,Mix} from '../../games/warung-bakso/ambience.ts'

type Sound=Mix & {scene:Scene}

// Playback only. Clips are bundled locally and no media is requested by the dashboard iframe.
export function playback(stage:HTMLElement) {
  if(window.top!==window.self) {
    stage.dataset.playing='preview'
    return (_sound?:Sound)=>{}
  }
  const button=document.createElement('button')
  button.id='enable-sound'
  button.hidden=true
  stage.append(button)
  const tracks=new Map<Scene,HTMLAudioElement>()
  let current:Scene|undefined
  let volume=0
  let request=0
  let fade=0
  stage.dataset.playing='off'

  function silence(){
    request++
    current=undefined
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
    cancelAnimationFrame(fade)
    button.hidden=true
    let track=tracks.get(scene)
    if(!track){
      track=new Audio('/'+scene+'.mp3')
      track.loop=true
      track.volume=0
      tracks.set(scene,track)
    }
    try{
      await track.play()
      if(id!==request) return
      stage.dataset.playing=scene
      transition(track)
    }catch(err){
      if(id!==request) return
      for(const audio of tracks.values()) audio.pause()
      stage.dataset.playing='off'
      button.textContent=err instanceof DOMException && err.name==='NotAllowedError'
        ? 'Aktifkan suara' : 'Coba suara lagi'
      button.hidden=false
    }
  }
  button.onclick=()=>{if(current) void play(current)}
  window.addEventListener('pagehide',silence)
  return (sound?:Sound)=>{
    if(!sound || sound.mode==='off' || !sound.volume){
      if(current) silence()
      return
    }
    if(current===sound.scene && volume===sound.volume/100) return
    current=sound.scene
    volume=sound.volume/100
    void play(current)
  }
}
