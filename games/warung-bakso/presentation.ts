import type {Customer,Score,TableState} from './types.ts'
import type {Scene} from './ambience.ts'

export function dialogueStateVars(tables:TableState[],customers:Customer[],servedTotal:number,lastGuest:string,scene:Scene){
  const dirtyBowls=tables.reduce((s,t)=>s+t.bowls,0)
  const freeSeats=tables.filter((table,i)=>!table.spilled&&!customers.some(p=>p.seat===i)).length
  const nextMilestone=Math.max(10,(Math.floor(servedTotal/10)+1)*10)
  const weatherNow=scene==='hujan'?'hujan':scene==='malam'?'malam':scene==='angin'?'berangin':'cerah'
  return {freeSeats,dirtyBowls,servedTotal,nextMilestone,toMilestone:nextMilestone-servedTotal,lastGuest,weatherNow}
}

export function egoTier(e:{coins:number;orders:number;likes:number;follow:boolean},scores:Map<string,Score>,id:string){
  const rank=[...scores.values()].sort((a,b)=>b.points-a.points).findIndex(s=>s.id===id)
  return e.coins>=199 || (scores.size>=2 && rank===0) ? 5
    : e.coins>=50 || (scores.size>=3 && rank>=0 && rank<=2) ? 4
    : e.coins>=10 || e.orders>=8 ? 3 : e.likes>=50 || e.orders>=3 ? 2
    : e.follow || e.orders>=2 ? 1 : 0
}
