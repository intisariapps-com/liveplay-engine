import type {OrderVariant} from './phrases.ts'
import type {GiftTierId} from '../../packages/game-sdk/gift-catalog.ts'
import type {Customer, Restaurant} from './types.ts'
import type {ViewerStore} from './viewer-store.ts'

export const VIP_ACCESS_MS_BY_TIER:Readonly<Record<GiftTierId,number>>={T1:30_000,T2:60_000,T3:90_000,T4:180_000,T5:300_000,T6:600_000}
export const VIP_ACCESS_MAX_MS = 1_800_000
export const VIP_ACCESS_BASE_MS = 30_000
export const VIP_LIKES_PER_ENERGY = 10
export const VIP_ENERGY_COST = 15
export const VIP_ORDER_QUEUE_LIMIT = 3
export const VIP_MILESTONES = [
  {coins:1,key:'rose'},
  {coins:20,key:'giantbakso'},
  {coins:30,key:'tornado'},
  {coins:100,key:'drone'},
  {coins:500,key:'moneygun'},
  {coins:10_000,key:'galaxy'}
] as const

export type VipAnimationKey = typeof VIP_MILESTONES[number]['key']
export type VipOrderQueue = (OrderVariant|undefined)[]
export const vipMenuLabel=(variant?:OrderVariant)=>variant==='spicy'?'Bakso Pedas':variant==='jumbo'?'Bakso Jumbo':'Bakso'

const VIP_SEQUENTIAL_GIFT_TIERS:Readonly<Record<string,GiftTierId>>={rose:'T1',parfum:'T2',donat:'T3',corgi:'T4',galaxy:'T5',universe:'T6'}
export function vipAccessTierForGift(catalogKey:string|undefined,tier:GiftTierId|undefined):GiftTierId|undefined {
  if(!catalogKey||!tier||VIP_SEQUENTIAL_GIFT_TIERS[catalogKey]!==tier) return undefined
  return tier
}

export function vipAnimationCrossed(previousCoins:number,nextCoins:number):VipAnimationKey|undefined {
  let crossed:VipAnimationKey|undefined
  for(const milestone of VIP_MILESTONES){
    if(previousCoins<milestone.coins && nextCoins>=milestone.coins) crossed=milestone.key
  }
  return crossed
}

export function appendVipOrder(queue:VipOrderQueue,variant:OrderVariant|undefined):VipOrderQueue|null {
  if(queue.length>=VIP_ORDER_QUEUE_LIMIT) return null
  return [...queue,variant]
}

export function vipCustomerFor(customers:Customer[],source:string,id:string){return customers.find(c=>!c.npc&&c.source===source&&c.id===id)}
export function resetVipCustomer(c:Customer){c.vip=false;c.vipRemainingMs=0;c.vipCoins=0;c.vipOrderQueue=[]}
const VIP_PREPARATION_MS=10_000
export function nextVipDelivery(customers:Customer[],current:Restaurant['vipDelivery']):Restaurant['vipDelivery']{
  if(current) return current
  const c=customers.find(p=>p.vip&&p.phase==='EATING'&&p.seat!==null&&p.vipOrderQueue?.length)
  if(!c||c.seat===null) return undefined
  const variant=c.vipOrderQueue?.shift()
  return {source:c.source,customerId:c.id,seat:c.seat,...(variant?{variant}:{}),phase:'prepare',prepareMs:0,prepareDurationMs:VIP_PREPARATION_MS,elapsedMs:0,durationMs:4000,handedOff:false}
}
export function tickVipAnimation(current:Restaurant['vipAnimation'],ms:number){
  if(!current) return {value:current,changed:false}
  current.remainingMs=Math.max(0,current.remainingMs-ms)
  return {value:current.remainingMs===0?undefined:current,changed:current.remainingMs===0}
}
export function tickVipAccess(c:Customer,ms:number){
  const previousSeconds=Math.ceil((c.vipRemainingMs??0)/1000)
  c.vipRemainingMs=Math.max(0,(c.vipRemainingMs??0)-ms)
  return {changed:Math.ceil(c.vipRemainingMs/1000)!==previousSeconds,expired:c.vipRemainingMs===0}
}
export function tickVipDelivery(current:Restaurant['vipDelivery'],customers:Customer[],ms:number,onHandoff:(c:Customer)=>void){
  if(!current) return {value:current,changed:false}
  const active=vipCustomerFor(customers,current.source,current.customerId)
  if(!active?.vip||active.phase!=='EATING'||active.seat!==current.seat) return {value:undefined,changed:true}
  let deliveryMs=ms
  if(current.phase==='prepare'){
    const needed=Math.max(0,(current.prepareDurationMs??VIP_PREPARATION_MS)-(current.prepareMs??0))
    const prepMs=Math.min(ms,needed);current.prepareMs=(current.prepareMs??0)+prepMs;deliveryMs=ms-prepMs
    if(current.prepareMs>=(current.prepareDurationMs??VIP_PREPARATION_MS)) current.phase='delivery'
    if(current.phase==='prepare'||deliveryMs===0) return {value:current,changed:ms>0}
  }
  current.elapsedMs=Math.min(current.durationMs,current.elapsedMs+deliveryMs)
  if(!current.handedOff&&current.elapsedMs>=current.durationMs*5/11){
    current.handedOff=true
    active.variant=current.variant
    active.served=true
    onHandoff(active)
  }
  if(current.elapsedMs>=current.durationMs) return {value:undefined,changed:true}
  return {value:current,changed:ms>0}
}
export function applyVipGift(customers:Customer[],source:string,id:string,username:string,count:number,eventCoins:number,tier:GiftTierId|undefined,liveOpen:boolean,reopen:(c:Customer)=>void){
  let customer=vipCustomerFor(customers,source,id)
  let accessMsAdded=0
  if(tier&&liveOpen){
    if(customer?.phase==='LEAVING'){reopen(customer);customer=vipCustomerFor(customers,source,id)}
    if(!customer){customer={id,source,username,seat:null,phase:'SPAWN',remaining:1000,served:false};customers.push(customer)}
    if(!customer.vip){customer.vip=true;customer.vipCoins=0;customer.vipRemainingMs=0;customer.vipOrderQueue=[]}
    customer.giftGuest=false
    const units=Number.isSafeInteger(count)?Math.max(1,count):1
    accessMsAdded=Math.min(VIP_ACCESS_MS_BY_TIER[tier]*units,Math.max(0,VIP_ACCESS_MAX_MS-(customer.vipRemainingMs??0)))
    customer.vipRemainingMs=(customer.vipRemainingMs??0)+accessMsAdded
  }
  const active=customer?.vip?customer:undefined
  const previousCoins=active?.vipCoins??0
  if(active) active.vipCoins=previousCoins+eventCoins
  return {accessMsAdded,customer:active,milestone:active?vipAnimationCrossed(previousCoins,active.vipCoins??previousCoins):undefined}
}

export function applyVipFromLike(
  customers:Customer[],
  store:ViewerStore|undefined,
  sessionId:string,
  source:'simulator'|'tikfinity',
  id:string,
  username:string,
  likeCount:number,
  liveOpen:boolean,
  reopen:(c:Customer)=>void
){
  if(!store||!liveOpen||likeCount<=0) return {unlockedCount:0,customer:undefined as Customer|undefined}
  try{
    store.addUserLikesForEnergy('warung-bakso',source,sessionId,id,likeCount,VIP_LIKES_PER_ENERGY)
    const existing=vipCustomerFor(customers,source,id)
    const remainingCapacity=Math.floor(Math.max(0,VIP_ACCESS_MAX_MS-(existing?.vipRemainingMs??0))/VIP_ACCESS_BASE_MS)
    const consumed=store.consumeUserEnergyForVip('warung-bakso',source,sessionId,id,VIP_ENERGY_COST,remainingCapacity)
    if(consumed.unlockedCount<=0) return {unlockedCount:0,customer:undefined as Customer|undefined}
    let customer=existing
    if(customer?.phase==='LEAVING'){reopen(customer);customer=vipCustomerFor(customers,source,id)}
    if(!customer){customer={id,source,username,seat:null,phase:'SPAWN',remaining:1000};customers.push(customer)}
    if(!customer.vip){customer.vip=true;customer.vipCoins=0;customer.vipRemainingMs=0;customer.vipOrderQueue=[]}
    customer.giftGuest=false
    customer.vipRemainingMs=(customer.vipRemainingMs??0)+VIP_ACCESS_BASE_MS*consumed.unlockedCount
    return {unlockedCount:consumed.unlockedCount,customer}
  }catch{
    return {unlockedCount:0,customer:undefined as Customer|undefined}
  }
}
