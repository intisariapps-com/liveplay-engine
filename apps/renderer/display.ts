import {reportIntervalMs,type DisplayReport,type PlaybackReport} from '../../packages/game-sdk/index.ts'

export function createDisplayReporter(preview:boolean,post:typeof fetch=fetch, name=''){
  const displayId=preview && /^liveplay-[0-9a-f-]{36}$/.test(name) ? name : crypto.randomUUID()
  let frames=0
  let sending=false
  const playback:PlaybackReport[]=[]
  return {
    displayId,
    rendered(){frames++},
    playback(report:PlaybackReport){
      if(preview) return
      playback.push(report)
      if(playback.length>24) playback.shift()
    },
    async report(sessionId:string,connected:boolean,hidden:boolean,shownDialogueId?:number){
      if(!sessionId || sending) return
      const pending=playback.filter(item=>item.utteranceId.startsWith(sessionId+'-')).slice(0,4)
      for(let i=playback.length-1;i>=0;i--) if(!playback[i].utteranceId.startsWith(sessionId+'-')) playback.splice(i,1)
      const data:DisplayReport={sessionId,displayId,kind:preview?'preview':'game',frames,connected,hidden,
        ...(!preview && connected && !hidden && shownDialogueId!==undefined?{shownDialogueId}:{}),...(connected && pending.length?{playback:pending}:{})}
      sending=true
      try {
        const response=await post('/api/display',{
          method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),
          credentials:'omit',mode:'same-origin',redirect:'error',referrerPolicy:'origin',
          signal:AbortSignal.timeout(reportIntervalMs)
        })
        if(response.ok) for(const item of pending){
          const index=playback.indexOf(item)
          if(index>=0 && data.playback) playback.splice(index,1)
        }
      } catch {
        // Diagnostics must not interrupt rendering. Retry only on the next scheduled sample.
      } finally {
        sending=false
      }
    }
  }
}
