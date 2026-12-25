const duration={idle:0,prepare:2000,cook:5000,clean:4000,inspect:4800,done:2000} as const
type Phase=keyof typeof duration
export type ChefSnapshot={
  phase:Phase
  elapsedMs:number
  durationMs:number
  batches:number
  cleanups:number
  targetSeat?:number
}

export function chefActivity(){
  let phase:Phase='idle'
  let elapsedMs=0, batches=0, cleanups=0
  let targetSeat:number|null=null

  function start(action:'cook'|'clean'|'inspect', seat?:number){
    if(phase!=='idle' || (action!=='cook' && action!=='clean' && action!=='inspect')) return false
    phase=action==='cook'?'prepare':action
    targetSeat=action==='clean' && seat!==undefined ? seat : null
    return true
  }

  function tick(ms:number, onClean?:(seat:number|null)=>void){
    if(phase==='idle' || !Number.isSafeInteger(ms) || ms<=0) return false
    elapsedMs+=ms
    // Carry any remaining simulation time into the next phase.
    while(elapsedMs>=duration[phase]){
      elapsedMs-=duration[phase]
      switch(phase){
        case 'prepare': phase='cook'; break
        case 'cook': batches++; phase='done'; break
        case 'clean': cleanups++; onClean?.(targetSeat); targetSeat=null; phase='done'; break
        case 'inspect': phase='idle'; elapsedMs=0; return true
        case 'done': phase='idle'; elapsedMs=0; return true
      }
    }
    return true
  }

  return {
    start,
    tick,
    snapshot:():ChefSnapshot=>({
      phase,elapsedMs,durationMs:duration[phase],batches,cleanups,
      ...(targetSeat!==null?{targetSeat}:{})
    })
  }
}
