import {staleAfterMs,type DisplayReport,type DisplayHealth} from '../../packages/game-sdk/index.ts'

type Entry={
  report:DisplayReport
  received:number
  progressed:number
  advancing:boolean
}

function health(entry:Entry,now:number):DisplayHealth {
  const {report,received,progressed,advancing}=entry
  const {displayId,kind,hidden,connected}=report
  const ageMs=Math.floor(now-received)
  const status=ageMs>=staleAfterMs?'stale'
    : !connected?'disconnected'
    : hidden?'hidden'
    : now-progressed>=staleAfterMs?'stalled'
    : advancing?'healthy':'waiting'
  return {displayId,kind,status,ageMs}
}

// Diagnostic timestamps use server monotonic time even while simulation is paused.
export function displayRegistry(){
  const screens=new Map<string,Entry>()
  function prune(now:number){
    for(const [id,screen] of screens){
      if(now-screen.received>=60000) screens.delete(id)
    }
  }
  return {
    clear(){screens.clear()},
    record(report:DisplayReport,now:number){
      prune(now)
      const old=screens.get(report.displayId)
      if(!old && screens.size>=16) return false
      const prev=old?.report
      if(old && prev && prev.kind===report.kind && prev.connected && !prev.hidden &&
         now-old.received<staleAfterMs && report.frames>=prev.frames){
        if(report.frames>prev.frames){
          old.progressed=now
          old.advancing=true
        }
        old.report=report
        old.received=now
      }else{
        screens.set(report.displayId,{report,received:now,progressed:now,advancing:false})
      }
      return true
    },
    read(now:number){
      prune(now)
      return Array.from(screens.values(),entry=>health(entry,now))
    }
  }
}
