/** Keputusan interaksi V5 hidup di RAM sesi dan memakai waktu game, bukan waktu dinding. */
export type RoomBand = 'quiet' | 'normal' | 'hype'
export type DirectorMetrics = {
  roomBand: RoomBand; eventsPerMin: number; overload: number
  ego: number; entertainment: number; reciprocity: number; novelty: number; social: number
  giftCtaCount: number; entertainmentCount: number; mutedUntilMs: number
}

export function createInteractionDirector() {
  let events: {at:number; kind:string}[] = []
  let speeches: {at:number; cta:boolean; intent:string; ctaIntent?:'gift'|'follow'|'free'}[] = []
  let mutedUntilMs = 0
  let lastJoinMs = -Infinity
  function prune(now:number) {
    events = events.filter(e => now-e.at < 60000)
    speeches = speeches.filter(e => now-e.at < 180000)
  }
  function metrics(now:number):DirectorMetrics {
    prune(now)
    const epm = events.length
    const cta = speeches.filter(s=>s.cta && s.ctaIntent==='gift').length
    const fun = speeches.filter(s=>!s.cta).length
    const repeated = speeches.length > 1 && speeches.at(-1)?.intent === speeches.at(-2)?.intent ? 1 : 0
    const ttsDense = speeches.filter(s=>now-s.at<60000).length > 8 ? 1 : 0
    const overload = Math.min(1,0.45*Math.max(0,cta-2)+0.35*repeated+0.20*ttsDense)
    if(overload >= 0.5) mutedUntilMs = Math.max(mutedUntilMs,now+90000)
    const social = events.some(e=>e.kind==='GIFT'||e.kind==='FOLLOW') ? 1.2 : 1
    return {roomBand:epm<=3?'quiet':epm<=15?'normal':'hype',eventsPerMin:epm,overload,
      ego:Math.min(1,events.filter(e=>e.kind==='LIKE'||e.kind==='GIFT').length/8),
      entertainment:Math.min(1,fun/Math.max(1,speeches.length)),
      reciprocity:Math.min(1,fun/(3*Math.max(1,cta))),
      novelty:repeated?0.5:1,social,giftCtaCount:cta,entertainmentCount:fun,mutedUntilMs}
  }
  function event(kind:string,now:number) { events.push({at:now,kind}); prune(now) }
  function canGiftCta(now:number):boolean {
    const m=metrics(now)
    return now>=mutedUntilMs && m.overload<0.5 && m.entertainmentCount>=3*(m.giftCtaCount+1)
  }
  function speech(intent:string,cta:boolean,now:number,ctaIntent:'gift'|'follow'|'free'='gift'):boolean {
    if(cta && ctaIntent==='gift' && !canGiftCta(now)) return false
    speeches.push({at:now,cta,intent,ctaIntent}); metrics(now)
    return true
  }
  function canJoin(now:number,giftBusy:boolean):boolean {
    if(giftBusy || metrics(now).roomBand==='hype' || now-lastJoinMs<20000) return false
    lastJoinMs=now
    return true
  }
  function reset() { events=[]; speeches=[]; mutedUntilMs=0; lastJoinMs=-Infinity }
  return {event,speech,metrics,canGiftCta,canJoin,reset}
}
