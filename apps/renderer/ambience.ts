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
  let playing:HTMLAudioElement|undefined
  let volume=0
  let request=0
  let fade=0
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
    cancelAnimationFrame(fade)
    button.hidden=true
    playing=undefined
    let track=tracks.get(scene)
    if(!track){
      track=new Audio('/'+scene+'.mp3')
      track.loop=true
      track.volume=0
      tracks.set(scene,track)
    }
    try{
      await track.play()
      if(id!==request){
        // A resume may already own this same element.
        if(scene!==current) track.pause()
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
  button.onclick=()=>{if(!button.hidden && current) void play(current)}
  window.addEventListener('pagehide',silence)
  return (sound?:Sound)=>{
    if(!sound || sound.mode==='off' || !sound.volume){
      if(current) silence()
      return
    }
    const nextVolume=sound.volume/100
    if(current===sound.scene){
      if(volume===nextVolume) return
      volume=nextVolume
      // A pending play or manual retry will pick up the new volume.
      if(playing) transition(playing)
      return
    }
    current=sound.scene
    volume=nextVolume
    void play(current)
  }
}
