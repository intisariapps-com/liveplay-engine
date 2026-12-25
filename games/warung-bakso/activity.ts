const duration={idle:0,prepare:2000,cook:5000,clean:4000,done:2000} as const
type Phase=keyof typeof duration
export type ChefSnapshot={
  phase:Phase
  elapsedMs:number
  durationMs:number
  batches:number
  cleanups:number
}

export function chefActivity(){
  let phase:Phase='idle'
  let elapsedMs=0, batches=0, cleanups=0

  function start(action:'cook'|'clean'){
    if(phase!=='idle' || (action!=='cook' && action!=='clean')) return false
    phase=action==='cook'?'prepare':'clean'
    return true
  }

  function tick(ms:number){
    if(phase==='idle' || !Number.isSafeInteger(ms) || ms<=0) return false
    elapsedMs+=ms
    // Carry any remaining simulation time into the next phase.
    while(elapsedMs>=duration[phase]){
      elapsedMs-=duration[phase]
      switch(phase){
        case 'prepare': phase='cook'; break
        case 'cook': batches++; phase='done'; break
        case 'clean': cleanups++; phase='done'; break
        case 'done': phase='idle'; elapsedMs=0; return true
      }
    }
    return true
  }

  return {start,tick,snapshot:():ChefSnapshot=>({phase,elapsedMs,durationMs:duration[phase],batches,cleanups})}
}
