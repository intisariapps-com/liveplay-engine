import type {GamePlugin} from '../../packages/game-sdk/index.ts'

type Phase = 'SPAWN'|'WALK_TO_QUEUE'|'WAITING'|'ORDERING'|'RECEIVING'|'WALK_TO_SEAT'|'EATING'|'LEAVING'
type Customer = {id:string, source:string, username:string, seat:number|null, phase:Phase, remaining:number}
type Score = {id:string, username:string, points:number}
type Restaurant = {
  customers: Omit<Customer,'remaining'>[]
  scores: Score[]
  effects: {lamp:number,steam:number,rain:number}
}

export function restaurant():GamePlugin<Restaurant> {
  const customers:Customer[]=[]
  const scores = new Map<string,Score>()
  const effects = {lamp:0,steam:0,rain:0}
  function advance(c:Customer,phase:Phase,ms:number) {
    c.phase=phase
    c.remaining=ms
  }
  function step(ms:number){
    let changed=false
    for(const name of ['steam','lamp','rain'] as const) {
      if(effects[name]>0) {
        effects[name]=Math.max(0,effects[name]-ms)
        changed=true
      }
    }
    for(const c of [...customers]) {
      c.remaining=Math.max(0,c.remaining-ms)
      if(c.remaining>0 || c.phase==='WAITING') continue
      switch(c.phase){
        case 'SPAWN': advance(c,'WALK_TO_QUEUE',2000); break
        case 'WALK_TO_QUEUE': advance(c,'WAITING',0); break
        case 'ORDERING': advance(c,'RECEIVING',1000); break
        case 'RECEIVING': {
          const seat=[0,1,2,3].find(i=>!customers.some(p=>p.seat===i))
          if(seat===undefined) continue
          c.seat=seat
          advance(c,'WALK_TO_SEAT',2000)
          break
        }
        case 'WALK_TO_SEAT': advance(c,'EATING',5000); break
        case 'EATING': {
          const {id,username}=c
          scores.set(id,{id,username,points:(scores.get(id)?.points??0)+1})
          c.seat=null
          advance(c,'LEAVING',2000)
          break
        }
        case 'LEAVING': customers.splice(customers.indexOf(c),1); break
      }
      changed=true
    }
    if(!customers.some(c=>c.phase==='ORDERING'||c.phase==='RECEIVING')){
      const first=customers.find(c=>c.phase==='WAITING')
      if(first){advance(first,'ORDERING',2000);changed=true}
    }
    return changed
  }
  return {
    onEvent(e) {
      switch(e.type){
        case 'COMMENT':
          if(!/^bakso(?:\s+1)?$/i.test(e.data.message.trim())) return 'ignored'
          if(customers.some(p=>p.id===e.user.id)) return 'active'
          if(customers.length>=30) return 'full'
          customers.push({id:e.user.id,username:e.user.username,source:e.source,phase:'SPAWN',remaining:1000,seat:null})
          return 'accepted'
        case 'LIKE': effects.steam=Math.min(8000,effects.steam+1500+100*e.data.count); break
        case 'FOLLOW': effects.lamp=10000; break
        case 'GIFT': effects.rain=Math.min(10000,2000+500*e.data.count); break
        default: return 'ignored'
      }
      return 'accepted'
    },
    tick:step,
    snapshot:()=>({
      customers:customers.map(({remaining,...rest})=>rest),
      effects:{...effects},
      scores:[...scores.values()].sort((a,b)=>b.points-a.points).slice(0,30)
    })
  }
}
