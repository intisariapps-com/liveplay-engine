import type {ChefSnapshot} from './activity.ts'
import type {Mix, Scene} from './ambience.ts'
import type {ChallengeSnapshot} from './challenges.ts'
import type {DialogueCategory} from './dialogue-seed.ts'
import type {DirectorMetrics} from './director.ts'
import type {GiftKind} from './gifts.ts'
import type {EmoteKind, OrderVariant} from './phrases.ts'
import type {AutoTimeoutMode, DashAnimKey, DashAnimationMode} from './payment-policy.ts'
import type {WarungMenuStyle} from './preset.ts'
import type {ReputationStatus} from './viewer-store.ts'
import type {VipAnimationKey} from './vip.ts'

export type Phase = 'SPAWN'|'WALK_TO_QUEUE'|'WAITING'|'ORDERING'|'RECEIVING'|'WALK_TO_SEAT'|'EATING'|'WALK_TO_CHEF'|'PAYING'|'DINE_AND_DASH'|'LEAVING'
export type Customer = {
  id:string, source:string, username:string, seat:number|null, phase:Phase, remaining:number,
  orderReplyAt?:number, npc?:boolean, eatMs?:number, warned?:boolean, emote?:EmoteKind, emoteMs?:number, variant?:OrderVariant,
  paid?:boolean, dashAnim?:DashAnimKey, reputationBadge?:ReputationStatus,
  lifetimeOrders?:number, viewerSegment?:'new'|'returning'|'regular'|'sultan',
  vip?:boolean, vipRemainingMs?:number, vipCoins?:number, vipOrderQueue?:(OrderVariant|undefined)[]
  giftGuest?:boolean, served?:boolean
  followStatus?:'following'|'not_following'|'unknown'
}
export type Score = {id:string, username:string, points:number, servedOrders?:number}
export type TableState = {bowls:number, spilled:boolean}
export type Restaurant = {
  autoTimeoutMode?: AutoTimeoutMode
  dashAnimationMode?: DashAnimationMode
  eatDurationSec?: number
  menuStyle?: WarungMenuStyle
  chef:ChefSnapshot
  activity:{kind:'idle'|'serving',startedAtMs:number,durationMs:null}
  ambience:Mix & {scene:Scene}
  giftMenu?: {key?:string;icon?:string;gift:string;action:string;row?:1|2}[]
  quality:string
  tables: TableState[]
  customers: Omit<Customer,'remaining'|'eatMs'|'warned'|'emoteMs'|'orderReplyAt'|'vipOrderQueue'|'followStatus'>[]
  scores: Score[]
  effects: {lamp:number,steam:number,rain:number,flower?:number,coffee?:number,party?:number,cheer?:number,turbo?:number}
  thanks?: {kind:'FOLLOW'|'GIFT'|'LIKE'|'SHARE',username:string,giftName?:string,count?:number,eventId?:string}
  giftReceipt?: {eventId:string,username:string,giftName:string,count:number,status:'playing'|'queued'|'compact'|'completed'}
  giftQueue?: {pending:number,compact:number}
  giftScene?: {eventId:string,key:string,kind:GiftKind,username?:string,targetSource?:string,targetCustomerId?:string}
  vipAnimation?: {eventId:string,source:string,customerId:string,key:VipAnimationKey,remainingMs:number}
  vipDelivery?: {source:string,customerId:string,seat:number,variant?:OrderVariant,phase?:'prepare'|'delivery',prepareMs?:number,prepareDurationMs?:number,elapsedMs:number,durationMs:number,handedOff?:boolean}
  servingShot?: {id:number,source:string,customerId:string,seat?:number|null,kind:'regular'|'vip',phase?:'prepare'|'pickup'|'handoff'|'follow'|'return',remainingMs:number,dialogueId?:number}
  reminder?: {id:string,source?:string,customerId?:string,seat?:number,username:string,text:string}
  weatherVote?: {scene:Scene,count:number,target:number}
  likeGoal?: {count:number,target:number}
  totalLikes?: number
  likeParty?: boolean
  fever?: {pct:number,active:boolean,remainingSec:number}
  giftMode?: 'v4-hype' | 'v3-legacy'
  crownCoup?: {username:string;prevLeader?:string;eventId:string}
  autoCam?: boolean
  giftPoints?: boolean
  tts?: boolean
  queueS08?: boolean
  helper?: {id:string,username:string}
  servedTotal?: number
  liveSession?: {durationSec:number,elapsedSec:number,remainingSec:number,phase:'open'|'closing'|'closed',ordersClosed?:boolean,farewell?:boolean}
  closingSpeech?: {stage:'last-call'|'farewell',text:string}
  coinStats?: {totalCoins:number,verifiedCoins:number,giftCount:number,giftEvents:number,topGift?:{name:string,coins:number}}
  dialogue?: {id:number;text:string;reply?:string;category:DialogueCategory;eventId?:string;ctaIntent?:'gift'|'follow'|'free';ctaContext?:'hype'|'interaction'|'periodic'}
  drama?: {id:number;kind:string;title:string;text:string;remainingMs:number;responded:boolean}
  challenge?: ChallengeSnapshot
  egoTitles?: {id:string;title:string}[]
  director?: DirectorMetrics
  dramaStats?: {ended:number;responded:number}
}
