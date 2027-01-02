import {
  curatedGiftMenu,
  resolveTikTokGift,
  type GiftTierId
} from '../../packages/game-sdk/gift-catalog.ts'

export type GiftKind = 'flower' | 'coffee' | 'party' | 'rain'
export type GiftMapping = {key:string;kind:GiftKind;label:string;action:string;tier?:GiftTierId;coins?:number;catalogKey?:string}
export type GiftMenuItem = {key?:string;icon?:string;gift:string;action:string;row?:1|2;tier?:GiftTierId;coins?:number}

const WARUNG_TIER_FX: Record<GiftTierId, string> = {
  T1: 'Hujan Mawar',
  T2: 'Bakso Jumbo Jatuh',
  T3: 'Topan Bakso',
  T4: 'Parade Bakso Sultan',
  T5: 'Nebula & Salto (Galaxy)',
  T6: 'Nebula & Salto (Galaxy; scene sama dengan T5)'
}

type GiftEntry = {
  key:string
  icon:string
  label:string
  marqueeGift:string
  fxShort:string
  row:1|2
  simulatorId:string
  ids?:readonly string[]
  kind:GiftKind
  estimateCoins?:number
  points:number
  durationMs:number
  feverGain:number
  aliases?:readonly string[]
  primary?:boolean
}

// Katalog 13 trigger Gift selaras Blueprint Psikologi Warung Bakso Nusantara V3.
// Tanpa klaim harga Koin TikTok di overlay publik /game.
export const V3_GIFTS = [
  {key:'lightning',icon:'⚡',label:'Petir',marqueeGift:'Petir',fxShort:'Hujan Badai',row:1,simulatorId:'lightning',kind:'rain',estimateCoins:1,points:2,durationMs:3500,feverGain:8,aliases:['petir','thunder','tiktok']},
  {key:'snow',icon:'❄️',label:'Salju',marqueeGift:'Es Krim',fxShort:'Badai Salju',row:1,simulatorId:'snow',ids:['5827'],kind:'rain',estimateCoins:1,points:2,durationMs:4500,feverGain:8,aliases:['salju','es krim','ice cream','ice cream cone','snowflake']},
  {key:'nightparty',icon:'🌙',label:'Jari Hati',marqueeGift:'Jari Hati',fxShort:'Malam Lampion',row:1,simulatorId:'nightparty',ids:['5487'],kind:'rain',estimateCoins:5,points:5,durationMs:4500,feverGain:10,aliases:['jari hati','finger heart','heart me']},
  {key:'tornado',icon:'🌪️',label:'Donat Topan',marqueeGift:'Donat',fxShort:'Topan Bakso',row:1,simulatorId:'tornado',kind:'rain',estimateCoins:30,points:15,durationMs:5000,feverGain:18,aliases:['donat topan','donat','doughnut','donut']},
  {key:'chili',icon:'🌶️',label:'Cabai Mercon',marqueeGift:'Cabai',fxShort:'Koki Pedas',row:1,simulatorId:'chili',kind:'rain',estimateCoins:1,points:2,durationMs:3500,feverGain:8,aliases:['cabai mercon','cabai','chili','chilli','gg']},
  {key:'giantbakso',icon:'🏀',label:'Bakso Jumbo',marqueeGift:'Parfum',fxShort:'Bakso Raksasa',row:1,simulatorId:'giantbakso',kind:'rain',estimateCoins:20,points:10,durationMs:4500,feverGain:16,aliases:['bakso jumbo','parfum','perfume','hand heart']},
  {key:'antigrav',icon:'🛸',label:'Anti-Gravitasi',marqueeGift:'Topi',fxShort:'Anti-Gravitasi',row:1,simulatorId:'antigrav',kind:'rain',estimateCoins:99,points:25,durationMs:6000,feverGain:24,aliases:['anti-gravitasi','topi','hat and mustache','cap','ufo']},
  {key:'corgi',icon:'🐶',label:'Corgi Bakso Sultan',marqueeGift:'Corgi',fxShort:'Parade Bakso Sultan',row:2,simulatorId:'corgi',ids:['6267'],kind:'rain',estimateCoins:299,points:40,durationMs:5500,feverGain:32,aliases:['corgi pencuri','dog']},
  {key:'rose',icon:'🌹',label:'Rose',marqueeGift:'Rose',fxShort:'Hujan Mawar',row:2,simulatorId:'5655',kind:'flower',estimateCoins:1,points:2,durationMs:3500,feverGain:8,aliases:['mawar','flower','heart','love'],primary:true},
  {key:'coffee',icon:'☕',label:'Coffee',marqueeGift:'Coffee',fxShort:'Turbo Kopi',row:2,simulatorId:'coffee',kind:'coffee',estimateCoins:1,points:2,durationMs:5000,feverGain:10,aliases:['kopi','tea','teh'],primary:true},
  {key:'drone',icon:'🎥',label:'Sutradara 360°',marqueeGift:'Kacamata',fxShort:'Sutradara 360°',row:2,simulatorId:'drone',kind:'rain',estimateCoins:199,points:30,durationMs:8000,feverGain:35,aliases:['sutradara 360°','kacamata','sunglasses','camera']},
  {key:'moneygun',icon:'💵',label:'Money Gun',marqueeGift:'Money Gun',fxShort:'Hujan Emas',row:2,simulatorId:'moneygun',kind:'party',estimateCoins:500,points:60,durationMs:6000,feverGain:45,aliases:['money gun','money']},
  {key:'galaxy',icon:'🌌',label:'Galaxy',marqueeGift:'Galaxy',fxShort:'Nebula & Salto',row:2,simulatorId:'5269',ids:['11046'],kind:'party',estimateCoins:1000,points:150,durationMs:7000,feverGain:100,aliases:['universe'],primary:true}
] as const satisfies readonly GiftEntry[]

export type V3GiftKey = typeof V3_GIFTS[number]['key']
export type SimulatorGiftKey = V3GiftKey | 'doughnut'

/** 4 Tier Dampak Koin V4.1 (menggantikan 13 kartu kaku pada mode Akumulasi Energi). */
export const V4_COIN_TIERS = [
  {key: 'receh', icon: '🌹', label: 'Booster Receh', range: '1–9 koin', sampleCoins: 1, sampleGiftKey: 'rose' as V3GiftKey, fxShort: 'Sniping +15⚡'},
  {key: 'lompat', icon: '🍩', label: 'Lompat Level', range: '10–49 koin', sampleCoins: 30, sampleGiftKey: 'tornado' as V3GiftKey, fxShort: 'Tembus Lv +450⚡'},
  {key: 'chain', icon: '🎥', label: 'Chain Reaction', range: '50–299 koin', sampleCoins: 199, sampleGiftKey: 'drone' as V3GiftKey, fxShort: 'Beruntun +2.985⚡'},
  {key: 'overdrive', icon: '💵', label: 'Sultan Overdrive', range: '300–1000+ koin', sampleCoins: 500, sampleGiftKey: 'moneygun' as V3GiftKey, fxShort: 'Finale +7.500⚡'}
] as const

/** 3 Signature Bypass V4.1: efek instan langsung + tetap setor energi penuh ke Tangki. */
export const V4_SIGNATURE_BYPASS = [
  {key: 'chili' as V3GiftKey, icon: '🌶️', label: 'Cabai', coins: 1, fxShort: 'Koki Pedas +15⚡'},
  {key: 'drone' as V3GiftKey, icon: '🎥', label: 'Kacamata', coins: 199, fxShort: 'Kamera 360° +2.985⚡'},
  {key: 'corgi' as V3GiftKey, icon: '🐶', label: 'Corgi', coins: 299, fxShort: 'Parade Bakso Sultan +4.485⚡'}
] as const

const SIGNATURE_KEYS = new Set<string>(V4_SIGNATURE_BYPASS.map(s => s.key))

export function isSignatureBypassKey(key: string): boolean {
  return SIGNATURE_KEYS.has(key)
}

const ACTION:Record<GiftKind,string>={flower:'Bunga',coffee:'Pusaran',party:'Konfeti',rain:'Hujan bakso'}
const legacyParty=new Set(['lion','unicorn','swan','car','fireworks','5879','6064'])
const norm=(value:string)=>value.trim().toLowerCase().replace(/\s+/g,' ')

function byId(id:string):GiftEntry|undefined {
  return V3_GIFTS.find(g=>norm(g.simulatorId)===id || g.key===id || ('ids' in g && g.ids.some(x=>norm(x)===id)))
}
function byName(name:string):GiftEntry|undefined {
  return V3_GIFTS.find(g=>norm(g.label)===name || norm(g.marqueeGift)===name || g.key===name || g.aliases?.some(alias=>alias===name))
}

export function simulatorGift(key:SimulatorGiftKey):{giftId:string;giftName:string} {
  if(key==='doughnut') return {giftId:'doughnut',giftName:'Doughnut'}
  const entry=V3_GIFTS.find(g=>g.key===key)!
  return {giftId:entry.simulatorId,giftName:entry.label}
}

function visualKeyForResolved(resolved: ReturnType<typeof resolveTikTokGift>): V3GiftKey {
  if (resolved.tier === 'T6') return 'galaxy'
  if (resolved.tier === 'T5') return resolved.coins >= 1000 ? 'galaxy' : 'moneygun'
  if (resolved.tier === 'T4') {
    if (resolved.key === 'corgi') return 'corgi'
    if (resolved.key === 'kacamata' || resolved.key === 'drone') return 'drone'
    return 'moneygun'
  }
  if (resolved.tier === 'T3') return resolved.coins >= 50 ? 'antigrav' : 'tornado'
  if (resolved.tier === 'T2') return resolved.coins >= 10 ? 'giantbakso' : 'nightparty'
  if (resolved.key === 'kopi' || resolved.key === 'es-teh' || resolved.key === 'es-jeruk') return 'coffee'
  if (resolved.key === 'cabai') return 'chili'
  if (resolved.key === 'eskrim') return 'snow'
  if (resolved.key === 'petir') return 'lightning'
  return 'rose'
}

export function resolveGift(giftId:string,giftName?:string,explicitCoins?:number):GiftMapping {
  const id=norm(giftId)
  const name=giftName?norm(giftName):''
  const exact=byId(id)
  if(legacyParty.has(id)) {
    const resolved=resolveTikTokGift(giftId,giftName,explicitCoins)
    return {key:'legacy-party',kind:'party',label:giftName?.trim()||resolved.name,action:ACTION.party,tier:resolved.tier,coins:resolved.coins,catalogKey:resolved.known?resolved.key:undefined}
  }
  const named=exact??(name?byName(name):undefined)??byName(id)
  if(named) {
    const resolved=resolveTikTokGift(giftId,giftName??named.label,explicitCoins)
    return {key:named.key,kind:named.kind,label:exact?.label??giftName?.trim()??named.label,action:ACTION[named.kind],tier:resolved.tier,coins:resolved.coins,catalogKey:resolved.known?resolved.key:undefined}
  }
  if(name && legacyParty.has(name)) {
    const resolved=resolveTikTokGift(giftId,giftName,explicitCoins)
    return {key:'legacy-party',kind:'party',label:giftName?.trim()||resolved.name,action:ACTION.party,tier:resolved.tier,coins:resolved.coins,catalogKey:resolved.known?resolved.key:undefined}
  }
  const resolved=resolveTikTokGift(giftId,giftName,explicitCoins)
  if (!resolved.known && explicitCoins === undefined) {
    return {key:'unknown',kind:'rain',label:giftName?.trim()||`Hadiah ${giftId}`,action:ACTION.rain,tier:resolved.tier,coins:resolved.coins,catalogKey:undefined}
  }
  const visualKey = visualKeyForResolved(resolved)
  const v3 = V3_GIFTS.find(g => g.key === visualKey)!
  return {key:v3.key,kind:v3.kind,label:giftName?.trim()||resolved.name,action:ACTION[v3.kind],tier:resolved.tier,coins:resolved.coins,catalogKey:resolved.known?resolved.key:undefined}
}

export function estimateGiftCoins(key:string):number {
  const entry = V3_GIFTS.find(g => g.key === key)
  if (entry?.estimateCoins) return entry.estimateCoins
  return resolveTikTokGift(key).coins
}

export function giftPointsFor(key:string):number {
  const entry = V3_GIFTS.find(g => g.key === key)
  if (entry?.points) return entry.points
  return resolveTikTokGift(key).points
}

export function giftDurationMs(key:string, count = 1):number {
  const entry = V3_GIFTS.find(g => g.key === key)
  const base = entry?.durationMs ?? resolveTikTokGift(key).durationMs
  const scaled = 2000 + 500 * Math.max(1, count)
  return Math.max(base, Math.min(10000, scaled))
}

export function giftFeverGain(key:string):number {
  const entry = V3_GIFTS.find(g => g.key === key)
  if (entry?.feverGain) return entry.feverGain
  return resolveTikTokGift(key).feverGain
}

/** Menu Gift Kurasi 6-Tier Psikologi Saweran (FYP-Safe, berbasis daftar-gift-tiktok-koin.md). */
export function giftMenu(filter='',_mode:'simulator'|'tikfinity'='simulator'):GiftMenuItem[] {
  if(filter){
    const mapped=resolveGift(filter)
    const entry=V3_GIFTS.find(g=>g.key===mapped.key)
    if(entry) return [{key:entry.key,icon:entry.icon,gift:entry.marqueeGift,action:entry.fxShort,row:entry.row}]
    return [{icon:'🎁',gift:mapped.key==='unknown'?'Gift '+filter:mapped.label,action:mapped.action,row:1}]
  }
  return curatedGiftMenu(WARUNG_TIER_FX).map(item => ({
    key: item.key,
    icon: item.icon,
    gift: item.gift,
    action: item.action,
    row: item.row,
    tier: item.tier,
    coins: item.coins
  }))
}
