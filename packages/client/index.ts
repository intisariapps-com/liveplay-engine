import type {ChefSnapshot} from '../../games/warung-bakso/activity.ts'
import type {Mix,Scene} from '../../games/warung-bakso/ambience.ts'
import type {OrderVariant} from '../../games/warung-bakso/phrases.ts'
import type {VipAnimationKey} from '../../games/warung-bakso/vip.ts'
import {shouldReloadOverlayForGame, type PortalSnapshot, type SessionSnapshot} from '../game-sdk/index.ts'

export type State = {
  chef?:ChefSnapshot
  activity?:{kind:"idle"|"serving",startedAtMs:number,durationMs:number|null}
  ambience?:Mix & {scene:Scene}
  giftMenu?: {key?:string;icon?:string;gift:string;action:string;row?:1|2}[]
  quality?:string
  tables?: {bowls:number,spilled:boolean}[]
  customers: {
    source:string,id:string,username:string,phase:string,seat:number|null,
    emote?:'dance'|'jump'|'thumb'|'spicy',variant?:'spicy'|'jumbo',
    paid?:boolean,served?:boolean,dashAnim?:string,reputationBadge?:'TELADAN'|'NETRAL'|'BURONAN',
    lifetimeOrders?:number,viewerSegment?:'new'|'returning'|'regular'|'sultan',
    vip?:boolean,vipRemainingMs?:number,vipCoins?:number,giftGuest?:boolean
  }[]
  scores: {id:string,username:string,points:number,servedOrders?:number}[]
  effects: {steam:number,lamp:number,rain:number,flower?:number,coffee?:number,party?:number,cheer?:number,turbo?:number}
  thanks?: {kind:'FOLLOW'|'GIFT'|'LIKE'|'SHARE',username:string,giftName?:string,count?:number,eventId?:string}
  giftReceipt?: {eventId:string,username:string,giftName:string,count:number,status:'playing'|'queued'|'compact'|'completed'}
  giftQueue?: {pending:number,compact:number}
  giftScene?: {eventId:string,key:string,kind:'flower'|'coffee'|'party'|'rain',targetSource?:string,targetCustomerId?:string}
  vipAnimation?: {eventId:string,source:string,customerId:string,key:VipAnimationKey,remainingMs:number}
  vipDelivery?: {source:string,customerId:string,seat:number,variant?:OrderVariant,phase?:'prepare'|'delivery',prepareMs?:number,prepareDurationMs?:number,elapsedMs:number,durationMs:number,handedOff?:boolean}
  servingShot?: {id:number,source:string,customerId:string,seat?:number|null,kind:'regular'|'vip',phase?:'prepare'|'pickup'|'handoff'|'follow'|'return',remainingMs:number,dialogueId?:number}
  reminder?: {id:string,source?:string,customerId?:string,seat?:number,username:string,text:string}
  weatherVote?: {scene:Scene,count:number,target:number}
  likeGoal?: {count:number,target:number}
  likeParty?: boolean
  fever?: {pct:number,active:boolean,remainingSec:number}
  giftMode?: 'v4-hype' | 'v3-legacy'
  menuStyle?: 'book' | 'ticker-compact' | 'minimal-fyp'
  crownCoup?: {username:string;prevLeader?:string;eventId:string}
  autoCam?: boolean
  giftPoints?: boolean
  tts?: boolean
  ttsEngine?: 'browser'|'neural-edge'|'azure-tts'
  queueS08?: boolean
  helper?: {id:string,username:string}
  servedTotal?: number
  liveSession?: {durationSec:number,elapsedSec:number,remainingSec:number,phase:'open'|'closing'|'closed',ordersClosed?:boolean,farewell?:boolean}
  closingSpeech?: {stage:'last-call'|'farewell',text:string}
  coinStats?: {totalCoins:number,verifiedCoins:number,giftCount:number,giftEvents:number,topGift?:{name:string,coins:number}}
  dialogue?: {id:number;text:string;reply?:string;category:string;eventId?:string}
  drama?: {id:number;kind:string;title:string;text:string;remainingMs:number;responded:boolean}
  challenge?: {id:number;kind:string;label:string;text:string;progress:number;goal:number;remainingMs:number;status:'active'|'won'|'expired'}
  egoTitles?: {id:string;title:string}[]
  director?: {roomBand:'quiet'|'normal'|'hype';eventsPerMin:number;overload:number;giftCtaCount:number;entertainmentCount:number}
  dramaStats?: {ended:number;responded:number}
}
export type Snapshot = SessionSnapshot<State> & {
  cameraMode?: 'default'|'iso'|'closeup'|'orbit'
  portal?: PortalSnapshot
  ttsClip?: {id:string,url:string,role:'chef'|'customer',text?:string,utteranceId?:string,reminderKey?:string,ownerDisplayId?:string,engine?:'browser'|'neural-edge'|'azure-tts'}
}
type Cursor = Pick<Snapshot,'sessionId'|'seq'|'ttsClip'|'cameraMode'|'portal'>
export function acceptSnapshot(last:Cursor|undefined, next:Cursor) {
  return !last || last.sessionId !== next.sessionId || next.seq > last.seq ||
    (next.seq === last.seq && ((Boolean(next.ttsClip) && next.ttsClip?.id !== last.ttsClip?.id) || next.cameraMode !== last.cameraMode || next.portal?.phase !== last.portal?.phase || next.portal?.remainingMs !== last.portal?.remainingMs))
}

// Only one connection is active. WebSocket preserves order across a session reset.
export function subscribe(onSnapshot:(s:Snapshot)=>void, onConnected:(online:boolean)=>void, onBeforeReload?:()=>void) {
  let socket:WebSocket
  let retry:number|undefined
  let stopped = false
  let delay = 300
  function connect() {
    socket = new WebSocket(new URL('/ws',location.href.replace(/^http/,'ws')))
    let previous:Cursor|undefined
    socket.onmessage = ({data}) => {
      if (stopped) return
      const next:Snapshot = JSON.parse(data)
      if (next.version !== 1) return
      if (typeof location !== 'undefined' && shouldReloadOverlayForGame(location.pathname, next.gameId, 'warung-bakso', location.search)) {
        stopped = true
        socket.close()
        try { onBeforeReload?.() } catch { /* abaikan error dispose */ }
        location.reload()
        return
      }
      if (!acceptSnapshot(previous,next)) return
      if (!previous) onConnected(true)
      previous = next
      delay = 300
      onSnapshot(next)
    }
    socket.onclose = () => {
      if (stopped) return
      onConnected(false)
      retry = window.setTimeout(connect,delay)
      delay = Math.min(5000,delay*2)
    }
  }
  connect()
  return () => {
    stopped = true
    window.clearTimeout(retry)
    socket.close()
  }
}

export function activityOf(snapshot:Snapshot){
  return snapshot.state?.activity?.kind ?? 'idle'
}
