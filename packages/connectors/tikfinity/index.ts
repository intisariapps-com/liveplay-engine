type TikEvent = {
  id:string
  user:{id:string,username:string,followStatus?:'following'|'not_following'|'unknown'}
  source:'tikfinity'|'simulator'
  timestamp:number
} & (
  | {type:'COMMENT',data:{message:string}}
  | {type:'FOLLOW'|'SHARE'|'JOIN',data:Record<string,never>}
  | {type:'LIKE',data:{count:number}}
  | {type:'GIFT',data:{giftId:string,giftName?:string,count:number,streakId:string,final:true,coins?:number}}
)

function record(value:unknown):value is Record<string,unknown>{
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}
function positive(value:unknown):value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value>0
}
function identifier(value:unknown) {
  if (positive(value)) return String(value)
  return typeof value === 'string' && value.trim() && value.length<=128 ? value : null
}
function followStatus(data:Record<string,unknown>):'following'|'not_following'|'unknown'{
  const role=data.followRole
  const nested=record(data.followInfo)?data.followInfo.followStatus:undefined
  if(role===1 && (nested===1 || nested===undefined)) return 'following'
  if(role===0 && (nested===0 || nested===undefined)) return 'not_following'
  if(role===undefined && nested===1) return 'following'
  if(role===undefined && nested===0) return 'not_following'
  return 'unknown'
}

// Flat TikTok-Live-Connector v1 payloads only. Never synthesize user or message IDs.
export function mapTikFinity(frame: unknown, timestamp=Date.now(), source:'tikfinity'|'simulator'='tikfinity'):TikEvent|null {
  if (!record(frame) || !record(frame.data)) return null
  const d = frame.data
  const id = identifier(d.msgId)
  const userId = identifier(d.userId)
  const username = d.uniqueId
  if (!id || !userId || typeof username !== 'string' || !username.trim() || username.length>64) return null
  const base = {id, timestamp, user:{id:userId,username}, source}
  switch (frame.event) {
    case 'chat':
      if (typeof d.comment !== 'string' || !d.comment.trim() || d.comment.length>280) return null
      return {...base,user:{...base.user,followStatus:followStatus(d)},type:'COMMENT',data:{message:d.comment}}
    case 'follow':
      return {...base,type:'FOLLOW',data:{}}
    case 'share':
      return {...base,type:'SHARE',data:{}}
    case 'member':
      return {...base,type:'JOIN',data:{}}
    case 'like':
      if (!positive(d.likeCount)) return null
      return {...base,type:'LIKE',data:{count:d.likeCount}}
    case 'gift': {
      const giftId = identifier(d.giftId)
      if (!giftId || !positive(d.repeatCount) || d.repeatCount > 10000 || !Number.isSafeInteger(d.giftType)) return null
      const streak = d.giftType === 1
      if (streak && d.repeatEnd !== true) return null
      const streakId = streak ? identifier(d.groupId) : id
      if (!streakId) return null
      const rawName = typeof d.giftName === 'string' ? d.giftName.trim().slice(0, 40) : ''
      const coins = positive(d.diamondCount) && d.diamondCount <= 1000000 ? d.diamondCount : undefined
      return {...base,type:'GIFT',data:{giftId,count:d.repeatCount,streakId,final:true,...(rawName ? {giftName:rawName} : {}),...(coins !== undefined ? {coins} : {})}}
    }
    default: return null
  }
}

export function mapTikFinityViewerCount(frame: unknown): number | null {
  if (!record(frame) || frame.event !== 'roomUser' || !record(frame.data)) return null
  const v = frame.data.viewerCount
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : null
}

export function mapTikFinityTotalLikeCount(frame: unknown): number | null {
  if (!record(frame) || frame.event !== 'like' || !record(frame.data)) return null
  const v = frame.data.totalLikeCount
  return typeof v === 'number' && Number.isSafeInteger(v) && v >= 0 ? v : null
}

export type TikStatus = 'connecting'|'connected'|'retrying'|'stopped'
export function createTikFinity({onEvent,onStatus,onFrame,onViewerCount,onTotalLikeCount,port=21213,retryMs=1000}:{
  onEvent:(event:TikEvent)=>void
  onStatus:(status:TikStatus)=>void
  onFrame?:(chat:boolean,error?:string)=>void
  onViewerCount?:(count:number)=>void
  onTotalLikeCount?:(count:number)=>void
  port?:number
  retryMs?:number
}) {
  if (!positive(port) || port>65535 || !positive(retryMs)) throw new RangeError('Invalid TikFinity options')
  let currentPort = port
  let active = false
  let socket: WebSocket|undefined
  let retry: ReturnType<typeof setTimeout>|undefined
  function connect() {
    if (!active) return
    const ws = new WebSocket('ws://127.0.0.1:'+currentPort+'/')
    socket = ws
    ws.onopen = ()=>{ if (ws===socket) onStatus('connected') }
    ws.onmessage = ({data})=>{
      if (socket!==ws) return
      if (typeof data!=='string' || data.length>262144) {
        onFrame?.(false,'Biner atau terlalu besar')
        return
      }
      let raw:unknown
      try { raw = JSON.parse(data) } catch { onFrame?.(false,'JSON tidak valid'); return }
      const viewers = mapTikFinityViewerCount(raw)
      if (viewers !== null) onViewerCount?.(viewers)
      const totalLikes = mapTikFinityTotalLikeCount(raw)
      if (totalLikes !== null) onTotalLikeCount?.(totalLikes)
      const event = mapTikFinity(raw)
      const chat=record(raw) && raw.event==='chat'
      if(chat && !event){
        // Only report known field names, never keys or values supplied by the viewer.
        const d=record(raw) && record(raw.data)?raw.data:{}
        const fields=[]
        if(!identifier(d.msgId)) fields.push('msgId')
        if(!identifier(d.userId)) fields.push('userId')
        if(typeof d.uniqueId!=='string'||!d.uniqueId.trim()||d.uniqueId.length>64) fields.push('uniqueId')
        if(typeof d.comment!=='string'||!d.comment.trim()||d.comment.length>280) fields.push('comment')
        onFrame?.(true,'Periksa '+fields.join(', ')+(record(d.user)?' (user bertingkat)':''))
      }else onFrame?.(chat)
      if (event) {
        try { onEvent(event) }
        catch { onFrame?.(false, 'Handler event gagal memproses payload') }
      }
    }
    function disconnected() {
      if (socket!==ws) return
      socket = undefined
      retry = setTimeout(connect,retryMs)
      onStatus('retrying')
    }
    ws.onclose = disconnected
    ws.onerror = disconnected
    onStatus('connecting')
  }
  function start() {
    if (active) return
    active = true
    connect()
  }
  function stop() {
    if (!active) return
    active = false
    clearTimeout(retry)
    const old = socket
    socket = undefined
    old?.close()
    onStatus('stopped')
  }
  return {
    start,
    stop,
    getPort() {
      return currentPort
    },
    setPort(nextPort: number) {
      if (!positive(nextPort) || nextPort>65535) throw new RangeError('Invalid TikFinity port')
      if (nextPort === currentPort) return
      const wasActive = active
      currentPort = nextPort
      if (wasActive) {
        stop()
        start()
      }
    }
  }
}
