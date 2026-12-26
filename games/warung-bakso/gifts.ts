export type GiftKind = 'flower' | 'coffee' | 'party' | 'rain'
export type GiftMapping = {key:string;kind:GiftKind;label:string;action:string}

type GiftEntry = {
  key:string; label:string; simulatorId:string; kind:GiftKind
  aliases?:readonly string[]; primary?:boolean
}

// These are simulator concepts, not verified LIVE IDs or Coin prices.
export const V3_GIFTS = [
  {key:'lightning',label:'Petir',simulatorId:'lightning',kind:'rain',aliases:['petir']},
  {key:'snow',label:'Salju',simulatorId:'snow',kind:'rain',aliases:['salju']},
  {key:'nightparty',label:'Jari Hati',simulatorId:'nightparty',kind:'rain',aliases:['jari hati']},
  {key:'tornado',label:'Donat Topan',simulatorId:'tornado',kind:'rain',aliases:['donat topan']},
  {key:'chili',label:'Cabai Mercon',simulatorId:'chili',kind:'rain',aliases:['cabai mercon']},
  {key:'giantbakso',label:'Bakso Jumbo',simulatorId:'giantbakso',kind:'rain',aliases:['bakso jumbo']},
  {key:'antigrav',label:'Anti-Gravitasi',simulatorId:'antigrav',kind:'rain',aliases:['anti-gravitasi']},
  {key:'corgi',label:'Corgi Pencuri',simulatorId:'corgi',kind:'rain',aliases:['corgi pencuri']},
  {key:'rose',label:'Rose',simulatorId:'5655',kind:'flower',aliases:['mawar','flower','heart','love'],primary:true},
  {key:'coffee',label:'Coffee',simulatorId:'coffee',kind:'coffee',aliases:['kopi','tea','teh','ice cream'],primary:true},
  {key:'drone',label:'Sutradara 360°',simulatorId:'drone',kind:'rain',aliases:['sutradara 360°']},
  {key:'moneygun',label:'Money Gun',simulatorId:'moneygun',kind:'party',aliases:['money gun']},
  {key:'galaxy',label:'Galaxy',simulatorId:'5269',kind:'party',aliases:['universe'],primary:true}
] as const satisfies readonly GiftEntry[]

export type V3GiftKey = typeof V3_GIFTS[number]['key']
export type SimulatorGiftKey = V3GiftKey | 'doughnut'

const ACTION:Record<GiftKind,string>={flower:'Bunga',coffee:'Pusaran',party:'Konfeti',rain:'Hujan bakso'}
const legacyParty=new Set(['lion','unicorn','swan','car','fireworks','5879','6064'])
const norm=(value:string)=>value.trim().toLowerCase().replace(/\s+/g,' ')

function byId(id:string):GiftEntry|undefined {
  return V3_GIFTS.find(g=>norm(g.simulatorId)===id || g.key===id)
}
function byName(name:string):GiftEntry|undefined {
  return V3_GIFTS.find(g=>norm(g.label)===name || g.key===name || g.aliases?.some(alias=>alias===name))
}

export function simulatorGift(key:SimulatorGiftKey):{giftId:string;giftName:string} {
  if(key==='doughnut') return {giftId:'doughnut',giftName:'Doughnut'}
  const entry=V3_GIFTS.find(g=>g.key===key)!
  return {giftId:entry.simulatorId,giftName:entry.label}
}

export function resolveGift(giftId:string,giftName?:string):GiftMapping {
  const id=norm(giftId)
  const name=giftName?norm(giftName):''
  const exact=byId(id)
  if(legacyParty.has(id)) return {key:'legacy-party',kind:'party',label:giftName?.trim()||`Hadiah ${giftId}`,action:ACTION.party}
  const named=exact??(name?byName(name):undefined)??byName(id)
  if(named) return {key:named.key,kind:named.kind,label:exact?.label??giftName?.trim()??named.label,action:ACTION[named.kind]}
  if(name && legacyParty.has(name)) {
    return {key:'legacy-party',kind:'party',label:giftName?.trim()||`Hadiah ${giftId}`,action:ACTION.party}
  }
  return {key:'unknown',kind:'rain',label:giftName?.trim()||`Hadiah ${giftId}`,action:ACTION.rain}
}

/** Public overlay advertises only current effects, never planned V3 choreography or unverified LIVE gifts. */
export function giftMenu(filter='',mode:'simulator'|'tikfinity'='simulator'):{gift:string;action:string}[] {
  if(mode==='tikfinity') return [{gift:'Gift LIVE',action:'Reaksi warung'}]
  if(filter){
    const mapped=resolveGift(filter)
    return [{gift:mapped.key==='unknown'?'Gift '+filter:mapped.label,action:mapped.action}]
  }
  return V3_GIFTS.filter(g=>(g as GiftEntry).primary).map(g=>({gift:g.label,action:ACTION[g.kind]}))
}
