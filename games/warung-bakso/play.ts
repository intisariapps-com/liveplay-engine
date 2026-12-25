import {chefActivity,type ChefSnapshot} from './activity.ts'
import {defaultMix, sceneAt, validMix, type Mix, type Scene} from './ambience.ts'
import {npcSpawner} from './npc.ts'
import {defaults, isLiveRules} from './preset.ts'
import type {GamePlugin} from '../../packages/game-sdk/index.ts'

type Phase = 'SPAWN'|'WALK_TO_QUEUE'|'WAITING'|'ORDERING'|'RECEIVING'|'WALK_TO_SEAT'|'EATING'|'LEAVING'
type Customer = {id:string, source:string, username:string, seat:number|null, phase:Phase, remaining:number, npc?:boolean}
type Score = {id:string, username:string, points:number}
type Restaurant = {
  chef:ChefSnapshot
  activity:{kind:'idle'|'serving',startedAtMs:number,durationMs:null}
  ambience:Mix & {scene:Scene}
  quality:string
  customers: Omit<Customer,'remaining'>[]
  scores: Score[]
  effects: {lamp:number,steam:number,rain:number}
}

export function restaurant(preset=defaults, explain?:(reason:'blocked'|'other'|'cooldown')=>void, mix:Mix=defaultMix):GamePlugin<Restaurant> & {
  hostAction(action:'cook'|'clean'):boolean
} {
  let activePreset={...preset}
  const chef=chefActivity()
  const npc=npcSpawner()
  const blocked=activePreset.blocked.toLowerCase().split(',').map(w=>w.trim()).filter(Boolean)
  let clock=0
  let startedAtMs=0
  const nextOrder=new Map<string,number>()
  const customers:Customer[]=[]
  const scores = new Map<string,Score>()
  const effects = {lamp:0,steam:0,rain:0}
  function advance(c:Customer,phase:Phase,ms:number) {
    c.phase=phase
    c.remaining=ms
  }
  function step(ms:number){
    clock+=ms
    for(const [id,due] of nextOrder) if(due<=clock) nextOrder.delete(id)
    let changed=chef.tick(ms) || sceneAt(clock-ms,mix.mode)!==sceneAt(clock,mix.mode)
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
          if(!c.npc) {
            const {id,username}=c
            scores.set(id,{id,username,points:(scores.get(id)?.points??0)+1})
          }
          c.seat=null
          advance(c,'LEAVING',2000)
          break
        }
        case 'LEAVING':
          customers.splice(customers.indexOf(c),1)
          if(!c.npc && !customers.some(p=>!p.npc)) startedAtMs=clock
          break
      }
      changed=true
    }
    if(!customers.some(c=>c.phase==='ORDERING'||c.phase==='RECEIVING')){
      const first=customers.find(c=>c.phase==='WAITING')
      if(first){advance(first,'ORDERING',2000);changed=true}
    }
    if(activePreset.npc){
      const guest=npc.tick(ms,customers.length>0)
      if(guest){customers.push(guest);changed=true}
    }
    return changed
  }
  return {
    hostAction:chef.start,
    onEvent(e) {
      const text=(e.user.username+' '+(e.type==='COMMENT'?e.data.message:'')).toLowerCase()
      if(blocked.some(w=>text.includes(w))) { explain?.('blocked'); return 'ignored' }
      switch(e.type){
        case 'COMMENT':
          if(!/^bakso(?:\s+1)?$/i.test(e.data.message.trim())) { explain?.('other'); return 'ignored' }
          if(customers.some(p=>p.id===e.user.id)) return 'active'
          if(nextOrder.has(e.user.id)) { explain?.('cooldown'); return 'ignored' }
          if(customers.filter(p=>!p.npc).length>=activePreset.limit) return 'full'
          if(activePreset.cooldown) nextOrder.set(e.user.id,clock+activePreset.cooldown*1000)
          if(!customers.some(p=>!p.npc)) startedAtMs=clock
          npc.onRealOrder()
          customers.push({id:e.user.id,username:e.user.username,source:e.source,phase:'SPAWN',remaining:1000,seat:null})
          return 'accepted'
        case 'LIKE': effects.steam=Math.min(8000,effects.steam+1500+100*e.data.count); break
        case 'FOLLOW': effects.lamp=10000; break
        case 'GIFT':
          if(activePreset.giftId && activePreset.giftId!==e.data.giftId) return 'ignored'
          effects.rain=Math.min(10000,2000+500*e.data.count); break
        default: return 'ignored'
      }
      return 'accepted'
    },
    configure(value){
      if(validMix(value)){mix=value;return true}
      if(isLiveRules(value)){
        activePreset={...activePreset,cooldown:value.cooldown,...(value.npc!==undefined?{npc:value.npc}:{})}
        if(!activePreset.cooldown) nextOrder.clear()
        return true
      }
      return false
    },
    tick:step,
    snapshot:()=>({
      chef:chef.snapshot(),
      activity:{kind:customers.some(p=>!p.npc)?'serving':'idle',startedAtMs,durationMs:null},
      quality:activePreset.quality,
      ambience:{...mix,scene:sceneAt(clock,mix.mode)},
      customers:customers.map(({remaining,...rest})=>rest),
      effects:{...effects},
      scores:[...scores.values()].sort((a,b)=>b.points-a.points).slice(0,30)
    })
  }
}
