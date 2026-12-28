import {reportIntervalMs,type DisplayReport} from '../../packages/game-sdk/index.ts'

export function createDisplayReporter(preview:boolean,post:typeof fetch=fetch, name=''){
  const displayId=preview && /^liveplay-[0-9a-f-]{36}$/.test(name) ? name : crypto.randomUUID()
  let frames=0
  let sending=false
  return {
    displayId,
    rendered(){frames++},
    async report(sessionId:string,connected:boolean,hidden:boolean,shownDialogueId?:number){
      if(!sessionId || sending) return
      const data:DisplayReport={sessionId,displayId,kind:preview?'preview':'game',frames,connected,hidden,
        ...(!preview && connected && !hidden && shownDialogueId!==undefined?{shownDialogueId}:{})}
      sending=true
      try {
        await post('/api/display',{
          method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(data),
          credentials:'omit',mode:'same-origin',redirect:'error',referrerPolicy:'origin',
          signal:AbortSignal.timeout(reportIntervalMs)
        })
      } catch {
        // Diagnostics must not interrupt rendering. Retry only on the next scheduled sample.
      } finally {
        sending=false
      }
    }
  }
}
