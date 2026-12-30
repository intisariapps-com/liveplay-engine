import type {OrderVariant} from './phrases.ts'

export const VIP_ACCESS_PER_COIN_MS = 30_000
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
