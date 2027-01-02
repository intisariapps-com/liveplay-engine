/** Keputusan interaksi V5 hidup di RAM sesi dan memakai waktu game, bukan waktu dinding. */
export type RoomBand = 'quiet' | 'normal' | 'hype'
export type DirectorMetrics = {
  roomBand: RoomBand; eventsPerMin: number; overload: number
  ego: number; entertainment: number; reciprocity: number; novelty: number; social: number
  giftCtaCount: number; entertainmentCount: number; mutedUntilMs: number
}

export function createInteractionDirector(requireEvidence=false) {
  let events: {at:number; kind:string}[] = []
  let speeches: {at:number; cta:boolean; intent:string; ctaIntent?:'gift'|'follow'|'free';id?:number;deliveredAt?:number;durationMs?:number}[] = []
  let mutedUntilMs = 0
  let lastJoinMs = -Infinity
  function prune(now:number) {
    events = events.filter(e => now-e.at < 60000)
    speeches = speeches.filter(e => now-(e.deliveredAt??e.at) < 180000)
  }
  function metrics(now:number):DirectorMetrics {
    prune(now)
    const epm = events.length
    const delivered=speeches.filter(s=>s.deliveredAt!==undefined)
    const cta = delivered.filter(s=>s.cta && s.ctaIntent==='gift').length
    const fun = delivered.filter(s=>!s.cta).length
    const repeated = delivered.length > 1 && delivered.at(-1)?.intent === delivered.at(-2)?.intent ? 1 : 0
    const recentTts = delivered.filter(s=>now-s.deliveredAt!<60000)
    const recentDurationMs = recentTts.reduce((sum,s)=>sum+(s.durationMs??0),0)
    const ttsDense = (recentTts.length > 8 || recentDurationMs > 25000) ? 1 : 0
    const overload = Math.min(1,0.45*Math.max(0,cta-2)+0.35*repeated+0.20*ttsDense)
    if(overload >= 0.5) mutedUntilMs = Math.max(mutedUntilMs,now+90000)
    const social = events.some(e=>e.kind==='GIFT'||e.kind==='FOLLOW') ? 1.2 : 1
    return {roomBand:epm<=3?'quiet':epm<=15?'normal':'hype',eventsPerMin:epm,overload,
      ego:Math.min(1,events.filter(e=>e.kind==='LIKE'||e.kind==='GIFT').length/8),
      entertainment:Math.min(1,fun/Math.max(1,delivered.length)),
      reciprocity:Math.min(1,fun/(3*Math.max(1,cta))),
      novelty:repeated?0.5:1,social,giftCtaCount:cta,entertainmentCount:fun,mutedUntilMs}
  }
  function event(kind:string,now:number) { events.push({at:now,kind}); prune(now) }
  function canGiftCta(now:number):boolean {
    const m=metrics(now)
    // Reserve the budget while a selected gift appeal can still reach the display.
    const pending=speeches.filter(s=>s.cta && s.ctaIntent==='gift' && s.deliveredAt===undefined).length
    if(now<mutedUntilMs || m.overload>=0.5) return false
    // Di ruang quiet, izinkan CTA gift pertama setelah minimal 1 ucapan hiburan agar tidak mati suri.
    if(m.roomBand==='quiet' && m.giftCtaCount===0 && pending===0) return m.entertainmentCount>=1
    return m.entertainmentCount>=3*(m.giftCtaCount+pending+1)
  }
  function speech(intent:string,cta:boolean,now:number,ctaIntent:'gift'|'follow'|'free'='gift',id?:number,durationMs?:number):boolean {
    if(cta && ctaIntent==='gift' && !canGiftCta(now)) return false
    speeches.push({at:now,cta,intent,ctaIntent,id,durationMs,...(!requireEvidence?{deliveredAt:now}:{})}); metrics(now)
    return true
  }
  function acknowledge(id:number,now:number):boolean {
    prune(now)
    const speech=speeches.find(s=>s.id===id)
    if(!speech || speech.deliveredAt!==undefined) return false
    speech.deliveredAt=now
    metrics(now)
    return true
  }
  function canJoin(now:number,giftBusy:boolean,cooldownMs=10000):boolean {
    if(giftBusy || metrics(now).roomBand==='hype' || now-lastJoinMs<cooldownMs) return false
    lastJoinMs=now
    return true
  }
  function reset() { events=[]; speeches=[]; mutedUntilMs=0; lastJoinMs=-Infinity }
  return {event,speech,acknowledge,metrics,canGiftCta,canJoin,reset}
}
