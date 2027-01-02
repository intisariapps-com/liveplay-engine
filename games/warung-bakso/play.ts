import {chefActivity,type ChefSnapshot} from './activity.ts'
import {defaultMix, sceneAt, validMix, type Mix, type Scene} from './ambience.ts'
import {npcSpawner} from './npc.ts'
import {resolveGift,giftMenu,estimateGiftCoins,giftDurationMs,giftFeverGain,type GiftKind} from './gifts.ts'
import {createHypeSpeechBridge,createLikeScoreTracker} from './hype-speech.ts'
import {formatReminder, hasOrderQuantity, isBaksoOrder, mentionsBakso, parseChatGimmick, parseCleanCommand, parseCrowdCheer, parseEmote, parseLeaveCommand, parseMenuNumber, parseVariant, parseWeatherVote, type EmoteKind, type OrderVariant, type WeatherVote} from './phrases.ts'
import {defaults, isLiveRules} from './preset.ts'
import type {GamePlugin} from '../../packages/game-sdk/index.ts'
import {createInteractionDirector, type DirectorMetrics} from './director.ts'
import {createRandomEvents} from './random-events.ts'
import {createMicroChallenges, type ChallengeEvent, type ChallengeSnapshot} from './challenges.ts'
import {createDialogueEngine, type DialogueResult, type DialogueVars} from './dialogue-engine.ts'
import type {DialogueCategory} from './dialogue-seed.ts'
import type {DialogueStore} from './dialogue-store.ts'
import type {ViewerStore} from './viewer-store.ts'
import {buildWarungFarewellText, computeLiveSessionState, createPaymentPolicy, eatReminderThresholdMs, findDirtyTable, formatMod8Reminder, parseDashCommand, parsePayCommand, resolveCustomerViewerMeta, shouldTimeoutDash, shouldTriggerRepeatOrderGiftCta} from './payment-policy.ts'
import type {DashAnimationMode} from './dash-animation-config.ts'
import type {Customer, Phase, Restaurant, Score, TableState} from './types.ts'
import {appendVipOrder,applyVipFromLike,applyVipGift,nextVipDelivery,resetVipCustomer,tickVipAccess,tickVipAnimation,tickVipDelivery,vipAccessTierForGift,vipCustomerFor,vipMenuLabel} from './vip.ts'
import {createOrderGate,nextWaitingOrder,resolveOrderFollowStatus} from './order-gate.ts'
import {createServingShot} from './serving-shot.ts'
import {dialogueStateVars,egoTier} from './presentation.ts'
import {classifyOtherChat} from '../../packages/game-sdk/other-chat-router.ts'
const EGO_TITLES = ['Tamu Baru','Warga Warung','Jempol Sakti','Juragan Kuah','Bos Muda','Sultan Warung'] as const
export const SEAT_COUNT = 12
const SEAT_INDICES: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]
export function restaurant(preset=defaults, explain?:(reason:'blocked'|'other'|'cooldown')=>void, mix:Mix=defaultMix, sourceMode:'simulator'|'tikfinity'='simulator', dialogueStore?:DialogueStore, viewerStore?:ViewerStore):GamePlugin<Restaurant> & {
  hostAction(action:'cook'|'clean'|'close-soon'|'clear-gifts'):boolean
} {
  let activePreset={...preset}
  const eatDurationSec=()=>activePreset.eatDurationSec ?? (activePreset.queueS08?15:5)
  const dashAnimationMode=():DashAnimationMode=>activePreset.dashAnimationMode ?? (activePreset.dashAnimsEnabled===false?'off':'random')
  const orderGate=createOrderGate(viewerStore),paymentPolicy=createPaymentPolicy(viewerStore)
  const followSpeechAt=new Map<string,number>()
  const otherSpeechAt=new Map<string,number>()
  let lastOtherSpeechAt=-Infinity
  const chef=chefActivity(),npc=npcSpawner()
  const blocked=activePreset.blocked.toLowerCase().split(',').map(w=>w.trim()).filter(Boolean)
  const director=createInteractionDirector(true),dramas=createRandomEvents(Math.max(60,activePreset.dramaIntervalSec??70)*1000)
  const challenges=createMicroChallenges((activePreset.microChallengeIntervalSec??120)*1000)
  let lastWeatherChangeAt=0,quietSinceAt=0,pendingCleanChallenge=false,sultanRivalryPending=false,spilledSpeechAt=-Infinity
  let cleanCredit:string|undefined,lastDramaSpeechKey='',lastDramaId=0,lastCtaAt=0,lastIdleDialogueAt=0,idleTurn=0,nextIdleDelayMs=16000,lastSpeechAt=-Infinity,lastServedName='teman-teman'
  const speakChallenge=(text?:string,wonKind?:string,force=false,intent?:string,vars:DialogueVars={})=>{
    if(!text || (!force && (dialogueNotice?.category==='SOFT_CTA'||dialogueNotice?.category==='VIP_ACCESS_EXPLAIN'))) return
    if(activePreset.v5Dialogue && intent) say('MICRO_CHALLENGE',vars,undefined,undefined,undefined,intent,force)
    if(wonKind==='challenge-joget'){effects.lamp=Math.max(effects.lamp,5000);effects.cheer=Math.max(effects.cheer,5000)}
    else if(wonKind==='challenge-sultan'){effects.lamp=Math.max(effects.lamp,5000);effects.cheer=Math.max(effects.cheer,5000)}
    else if(wonKind==='challenge-pedas' || wonKind==='challenge-tap-wake') effects.cheer=Math.max(effects.cheer,4000)
    else if(wonKind==='challenge-clean') effects.lamp=Math.max(effects.lamp,4000)
    else if(wonKind==='challenge-flash-mission'){effects.lamp=Math.max(effects.lamp,6000);effects.party=Math.max(effects.party,6000);effects.cheer=Math.max(effects.cheer,4000)}
  }
  const onChallenge=(ev:ChallengeEvent)=>{
    if(!activePreset.v5Dialogue) return
    const r=challenges.react(ev)
    if(r.changed) speakChallenge(r.speech,r.wonKind,Boolean(r.wonKind),r.speechIntent,r.speechVars)
  }
  const dialogueEngine=dialogueStore?createDialogueEngine(dialogueStore,{blocked}):undefined
  let dialogueSessionId:string|undefined
  const scores=new Map<string,Score & {servedOrders:number}>((viewerStore?.baksoScores('warung-bakso',sourceMode)??[]).map(s=>[s.id,s]))
  let currentLeaderId = '', currentLeaderName = '', crownCoupMs = 0, hypeEventSeq = 0
  let crownCoup: {username:string;prevLeader?:string;eventId:string} | undefined
  const ego=new Map<string,{likes:number;orders:number;coins:number;gifts:number;lastCtaAt:number;follow:boolean;tier:number}>()
  const returningViewers=new Map<string,boolean>()
  const greetedViewers=new Set<string>()
  let dialogueNotice:Restaurant['dialogue'], dialogueSeq=0, dialogueMs=0
  const recentServedNames: string[]=[]
  const stateVars=()=>dialogueStateVars(tables,customers,servedTotal,lastServedName,weatherOverride&&mix.mode==='auto'?weatherOverride.scene:sceneAt(clock,mix.mode))
  function egoFor(id:string){
    let stats=ego.get(id)
    if(!stats){
      let p: ReturnType<ViewerStore['find']> = null
      try { p = viewerStore?.find('warung-bakso', sourceMode, id) ?? null } catch { /* abaikan error baca DB */ }
      stats={likes:p?.totalLikes??0,orders:p?.orders??0,coins:p?.totalCoins??0,gifts:p?.gifts??0,lastCtaAt:p?.lastCtaAt??0,follow:(p?.follows??0)>0,tier:0}
      ego.set(id,stats)
    }
    return stats
  }
  function updateEgo(id:string){const e=egoFor(id);e.tier=Math.max(e.tier,egoTier(e,scores,id))}
  const ROUTINE_MS=55000, S08_COOLDOWN_MS=20000
  let routineAfter=0, lastReminderAt=-Infinity, reminderVariant=0, reminderSeq=0, batchLikes=0, batchOrders=0, ctaExpires=0, lastDebtAt=-Infinity
  let nextNonGiftCta:'follow'|'free'='follow'
  function say(category:DialogueCategory, vars:Parameters<NonNullable<typeof dialogueEngine>['next']>[1],eventId?:string, ctaIntent?:'gift'|'follow'|'free', ctaContext?:NonNullable<Restaurant['dialogue']>['ctaContext'], subIntent?:string, priority=false){
    if((!activePreset.v5Dialogue&&category!=='PAY_HONEST'&&category!=='JOIN'&&category!=='JOIN_RETURN') || !dialogueEngine) return false
    const isCta=category==='SOFT_CTA'||category==='VIP_ACCESS_EXPLAIN';if(!priority && !isCta && (dialogueNotice?.category==='SOFT_CTA'||dialogueNotice?.category==='VIP_ACCESS_EXPLAIN')) return false
    if(category!=='CROWN_COUP' && dialogueNotice?.category==='CROWN_COUP') return false
    const tone = activePreset.dialogueStyle==='tenang' ? 'warm'
      : activePreset.dialogueStyle==='hangat-ramah' ? 'flattery'
      : activePreset.dialogueStyle==='lucu-tongkrongan' ? 'comedy'
      : !activePreset.dialogueStyle || activePreset.dialogueStyle==='heboh-sultan' ? 'hype'
      : activePreset.dialogueStyle
    const speechVars=vars??{},band=director.metrics(clock).roomBand,selectedSubIntent=category==='ROUTINE_SUMMARY'?(Number(speechVars.orders??0)>0?(Number(speechVars.count??0)>0?'mixed':'orders_only'):'likes_only'):subIntent
    const reservation=dialogueEngine.reserve(category,vars,band,tone,band==='hype'?55:78,ctaIntent,selectedSubIntent),selected:DialogueResult|undefined=reservation?.result
    if(!reservation || !selected || !director.speech(category,isCta,clock,selected.ctaIntent,dialogueSeq+1) || !reservation.commit()) return false
    dialogueNotice={id:++dialogueSeq,text:selected.text,category,
      ...(selected.ctaIntent && ctaContext?{ctaIntent:selected.ctaIntent,ctaContext}:{}),
      ...(activePreset.duetEnabled && selected.reply ? {reply:selected.reply}: {}),...(eventId?{eventId}:{})}
    dialogueMs=isCta?8000:4200;lastSpeechAt=clock
    if(isCta) ctaExpires=clock+20000
    return true
  }
  let clock=0
  function rejectFollow(source:string,userId:string,username:string,eventId:string){
    const key=JSON.stringify([source,userId])
    if(clock<(followSpeechAt.get(key)??-Infinity)) return
    if(say('BAKSO_FOLLOW_REQUIRED',{name:username},eventId,undefined,undefined,undefined,true)) followSpeechAt.set(key,clock+15000)
  }
  const CLOSING_WINDOW_MS = 30000, CLOSING_FAREWELL_SEC = 14
  let sessionDurationMs = Math.max(0, (activePreset.sessionDurationSec ?? 0) * 1000)
  let lastCallSpoken = false, farewellSpoken = false
  let closingSpeech: Restaurant['closingSpeech']
  const liveSessionState = (): NonNullable<Restaurant['liveSession']> =>
    computeLiveSessionState(sessionDurationMs, clock, CLOSING_WINDOW_MS, CLOSING_FAREWELL_SEC)
  const buildFarewellText = () =>
    buildWarungFarewellText([...scores.values()].sort((a,b)=>b.points-a.points)[0]?.username, servedTotal)
  function syncClosingSpeech(live: NonNullable<Restaurant['liveSession']>): boolean {
    if (live.phase === 'open') { const had = Boolean(closingSpeech); lastCallSpoken = false; farewellSpoken = false; closingSpeech = undefined; return had }
    if (live.phase === 'closing' && live.farewell && !farewellSpoken) { lastCallSpoken = true; farewellSpoken = true; closingSpeech = {stage: 'farewell', text: buildFarewellText()}; return true }
    if (live.phase === 'closing' && !lastCallSpoken) { lastCallSpoken = true; closingSpeech = {stage: 'last-call', text: '30 detik terakhir ya Kak! Pesanan baru sudah tutup, kita selesaikan bakso di meja terakhir!'}; return true }
    return false
  }
  let startedAtMs=0, nextSeat=0, autoCleanMs=0;const nextOrder=new Map<string,number>(),customers:Customer[]=[],servingShot=createServingShot()
  const initialLeader=[...scores.values()].sort((a,b)=>b.points-a.points)[0];if(initialLeader){currentLeaderId=initialLeader.id;currentLeaderName=initialLeader.username}
  let vipAnimation:Restaurant['vipAnimation'],vipDelivery:Restaurant['vipDelivery']
  const customerFor=(source:string,id:string)=>vipCustomerFor(customers,source,id)
  function clearVip(c:Customer){
    resetVipCustomer(c)
    if(vipDelivery?.customerId===c.id && vipDelivery.source===c.source) vipDelivery=undefined
    if(vipAnimation?.customerId===c.id && vipAnimation.source===c.source) vipAnimation=undefined
    servingShot.cancel(c.source,c.id)
  }
  function leaveVip(c:Customer){
    say('VIP_EXIT',{name:c.username},undefined,undefined,undefined,'manual',true)
    const keepForGift=hasGiftSceneFor(c)
    clearVip(c)
    c.seat=null
    if(keepForGift){c.giftGuest=true;advance(c,'WAITING',0)}else advance(c,'LEAVING',3000)
  }
  const startVipDelivery=()=>{if(servingShot.snapshot()) return;const previous=vipDelivery;vipDelivery=nextVipDelivery(customers,vipDelivery);if(!previous&&vipDelivery){const target=customerFor(vipDelivery.source,vipDelivery.customerId);if(target) servingShot.start(target,'vip',vipDelivery.seat)}}
  const tables:TableState[]=SEAT_INDICES.map(()=>({bowls:0,spilled:false}))
  const effects = {lamp:0,steam:0,rain:0,flower:0,coffee:0,party:0,cheer:0,turbo:0}
  const LIKE_TARGET = 500, FEVER_DURATION_MS = 15000
  const likeTracker = createLikeScoreTracker(50)
  const hypeSpeech = createHypeSpeechBridge(say)
  let feverPct = 0, feverRemainingMs = 0, likeProgress = 0, likePartyMs = 0
  function addFever(delta: number) {
    if (delta <= 0) return
    if (feverRemainingMs > 0) { if (delta >= 100) feverRemainingMs = FEVER_DURATION_MS; return }
    feverPct = Math.min(100, feverPct + delta)
    if (feverPct >= 100) { feverPct = 100; feverRemainingMs = FEVER_DURATION_MS; hypeSpeech.onFeverStarted(clock) }
  }
  function addScore(id: string, username: string, basePoints: number, source:string='simulator', servedOrders=0, feverMultiplier=true) {
    if (basePoints <= 0) return
    const gained = basePoints * (feverMultiplier && feverRemainingMs > 0 ? 2 : 1)
    let updated:Score|undefined
    const storeSource=source==='tikfinity'?'tikfinity':'simulator'
    try { updated=viewerStore?.addBaksoScore('warung-bakso',storeSource,id,username,gained,servedOrders) ?? undefined } catch { /* skor sesi tetap berjalan bila penyimpanan lokal gagal */ }
    const previous=scores.get(id)
    const nextPts = updated?.points ?? ((previous?.points ?? 0) + gained)
    scores.set(id, {id,username,points:nextPts,servedOrders:updated?.servedOrders??((previous?.servedOrders??0)+servedOrders)})
    updateEgo(id)
    const top = [...scores.values()].sort((a, b) => b.points - a.points)[0]
    if (top && top.id !== currentLeaderId) {
      if (currentLeaderId) {
        crownCoup = {username: top.username, prevLeader: currentLeaderName, eventId: `coup-${++hypeEventSeq}`}
        crownCoupMs = 4500
        hypeSpeech.onCrownCoup(clock, top.username, currentLeaderName, top.points)
        if(activePreset.v5Dialogue){
          if(challenges.snapshot()?.kind==='challenge-sultan') onChallenge({kind:'LEADER_CHANGE',username:top.username})
          else sultanRivalryPending=true
        }
      }
      currentLeaderId = top.id; currentLeaderName = top.username
    }
  }
  function enqueueGiftScene(scene: GiftScene) {
    if (!giftActive && giftPending.length===0 && giftTargetReady(scene)) {
      if (thanks && thanks.kind !== 'GIFT') deferredSocial = thanks
      startGift(scene)
    } else if (giftPending.length < 20) {
      giftPending.push(scene)
    } else {
      giftCompact++
      finishGiftGuest(scene)
      if (giftReceipt) { giftReceipt.status = 'compact'; giftReceiptMs = 5000 }
    }
  }
  function giftTargetReady(scene:GiftScene) {const target=scene.targetCustomerId?customers.find(c=>c.id===scene.targetCustomerId&&(!scene.targetSource||c.source===scene.targetSource)&&!c.npc):undefined;return !scene.targetCustomerId||Boolean(target&&target.phase!=='SPAWN'&&target.phase!=='WALK_TO_QUEUE'&&target.phase!=='WALK_TO_SEAT')}
  function startNextGift() {const next=giftPending[0];if(giftActive||!next||!giftTargetReady(next))return;giftPending.shift();if(thanks&&thanks.kind!=='GIFT')deferredSocial=thanks;startGift(next)}
  function finishGiftGuest(scene:GiftScene) {const guest=customers.find(c=>c.giftGuest&&c.id===scene.targetCustomerId&&c.source===scene.targetSource);if(guest&&!(giftActive?.targetCustomerId===guest.id&&giftActive.targetSource===guest.source)&&!giftPending.some(s=>s.targetCustomerId===guest.id&&s.targetSource===guest.source))advance(guest,'LEAVING',2000)}
  function hasGiftSceneFor(c:Customer){const matches=(scene:GiftScene|undefined)=>scene?.targetCustomerId===c.id&&scene.targetSource===c.source;return matches(giftActive)||giftPending.some(matches)}
  const weatherVotes = new Map<string,WeatherVote>()
  let weatherOverride: {scene:WeatherVote, remainingMs:number} | null = null
  let weatherVoteBanner: {scene:WeatherVote, count:number, target:number} | undefined
  let weatherVoteBannerMs = 0
  let weatherCooldownMs = 0
  let crowdCheerCooldownMs = 0
  let thanks: Restaurant['thanks']
  let thanksMs=0
  type GiftScene = {thanks:NonNullable<Restaurant['thanks']>,key:string,kind:GiftKind,durationMs:number,remainingMs:number,targetSource?:string,targetCustomerId?:string}
  let giftActive:GiftScene|undefined;const giftPending:GiftScene[]=[];let giftCompact=0,giftReceipt:Restaurant['giftReceipt'],giftReceiptMs=0
  let deferredSocial:NonNullable<Restaurant['thanks']>|undefined
  function showSocial(message:NonNullable<Restaurant['thanks']>){
    if(giftActive){deferredSocial=message;return}
    thanks=message
    thanksMs=3500
  }
  function startGift(scene:GiftScene){
    giftActive=scene
    thanks=scene.thanks
    thanksMs=0
    effects[scene.kind]=Math.max(effects[scene.kind],scene.durationMs)
    effects.cheer=Math.max(effects.cheer,2500)
    if(scene.key==='coffee') effects.turbo=Math.max(effects.turbo,5000)
    if(giftReceipt && giftReceipt.eventId===scene.thanks.eventId){giftReceipt.status='playing';giftReceiptMs=0}
  }
  let reminder: Restaurant['reminder']
  let reminderMs=0
  let likeCooldown=0
  let helper: Restaurant['helper']
  let helperMs = 0
  let servedTotal = 0
  let totalCoins = 0
  let verifiedCoins = 0
  let giftCount = 0
  let giftEvents = 0
  let topGift: {name:string;coins:number} | undefined
  function advance(c:Customer,phase:Phase,ms:number) {
    c.phase=phase
    c.remaining=ms
  }
  function assignVipSeat(c:Customer){
    if(!c.vip||c.seat!==null||!['SPAWN','WALK_TO_QUEUE','WAITING'].includes(c.phase)) return false
    const chefSnap=chef.snapshot()
    if(chefSnap.phase==='inspect') return false
    const cleaningSeat=chefSnap.phase==='clean'&&chefSnap.targetSeat!==undefined?chefSnap.targetSeat:-1
    const free=SEAT_INDICES.filter(i=>!tables[i].spilled&&i!==cleaningSeat&&!customers.some(p=>p.seat===i))
    if(!free.length) return false
    const minBowls=Math.min(...free.map(i=>tables[i].bowls))
    const best=free.filter(i=>tables[i].bowls===minBowls)
    const seat=SEAT_INDICES.map(o=>(nextSeat+o)%SEAT_COUNT).find(i=>best.includes(i))!
    c.seat=seat
    nextSeat=(seat+1)%SEAT_COUNT
    advance(c,'WALK_TO_SEAT',2000)
    return true
  }
  function addBowlAtSeat(seat:number|null){
    const maxBowls=activePreset.maxBowls??0
    if(maxBowls>0 && seat!==null){
      const t=tables[seat]; const wasSpilled=t.spilled; t.bowls+=1
      if(t.bowls>=maxBowls){
        t.spilled=true
        if(!wasSpilled && activePreset.v5Dialogue && !giftActive && !reminder && clock-spilledSpeechAt>=15000){
          spilledSpeechAt=clock
          speakChallenge('Meja penuh mangkuk kotor! Siapa cepat ketik bersih bantu koki?',undefined,true,'clean_open',{dirtyBowls:t.bowls})
        }
      }
    }
  }
  function releaseSeatOnly(c:Customer){
    c.seat=null
    if(reminder?.customerId===c.id&&reminder.source===c.source){reminder=undefined;reminderMs=0}
  }
  function releaseSeatAndBowl(c:Customer){addBowlAtSeat(c.seat);releaseSeatOnly(c)}
  function finishEating(c:Customer) {
    if(c.phase!=='EATING') return false
    releaseSeatAndBowl(c)
    advance(c,'LEAVING',3000)
    return true
  }
  function startPaying(c:Customer) {
    if(c.phase!=='EATING') return false
    c.paid=true
    const res=paymentPolicy.recordHonestPay(sourceMode,'live',c.id,c.username)
    c.reputationBadge=res.reputationStatus
    if(c.vip) clearVip(c);releaseSeatAndBowl(c);advance(c,'WALK_TO_CHEF',2000);return true
  }
  function startDineDash(c:Customer) {
    if(c.phase!=='EATING') return false
    const mode=dashAnimationMode()
    if(mode==='off') return finishEating(c)
    const res=paymentPolicy.recordDineDash(sourceMode,'live',c.id,c.username,Math.random,mode)
    c.dashAnim=res.animKey
    c.reputationBadge=res.reputationStatus
    if(c.vip) clearVip(c)
    releaseSeatAndBowl(c)
    advance(c,'DINE_AND_DASH',3500)
    say('DINE_AND_DASH',{name:c.username},undefined,undefined,undefined,undefined,true)
    return true
  }
  function finishRegularHandoff(c:Customer){
    if(c.phase!=='RECEIVING'||c.seat===null||c.served) return false; c.served=true
    if(!c.npc){
      servedTotal+=1;addScore(c.id,c.username,1,c.source,1,false)
      const dialogueBefore=dialogueSeq,st=egoFor(c.id);st.orders++;updateEgo(c.id);lastServedName=c.username
      try { viewerStore?.touchSessionQuota?.('warung-bakso',sourceMode,'live',c.id,1) } catch {}
      if(!recentServedNames.includes(c.username)) recentServedNames.push(c.username);if(recentServedNames.length>4) recentServedNames.shift()
      if(activePreset.v5Dialogue){
        const nowMs=Date.now()
        if(shouldTriggerRepeatOrderGiftCta({totalOrders:st.orders,gifts:st.gifts,totalCoins:st.coins,lastCtaAt:st.lastCtaAt,nowMs,canGiftCta:director.canGiftCta(clock)}) && say('VIP_ACCESS_EXPLAIN',{name:c.username,orders:st.orders},undefined,'gift','interaction','optional_access')){
          st.lastCtaAt=nowMs;routineAfter=clock+ROUTINE_MS
          try { viewerStore?.markViewerCtaAt?.('warung-bakso',sourceMode,c.id,nowMs) } catch {}
        }else if(clock>=routineAfter&&!dialogueNotice&&!giftActive&&!reminder&&!batchLikes&&!batchOrders&&say(st.orders>=2?'SERVE_LOYAL':'SERVE',{name:c.username,menu:c.variant||'Bakso'})) routineAfter=clock+ROUTINE_MS
        else batchOrders=Math.min(999,batchOrders+1)
        if(dialogueSeq>dialogueBefore&&(dialogueNotice?.category==='SERVE'||dialogueNotice?.category==='SERVE_LOYAL')) servingShot.handoff(c.source,c.id,dialogueNotice.id)
      }
    }
    servingShot.served(clock,!c.npc);advance(c,'WALK_TO_SEAT',2000);return true
  }
  function step(ms:number){
    const prevLive = liveSessionState();clock+=ms;const shotTick=servingShot.tick(ms)
    if(shotTick.handoff){const shot=servingShot.snapshot(),target=shot?.kind==='regular'?customers.find(c=>c.source===shot.source&&c.id===shot.customerId):undefined;if(target) finishRegularHandoff(target)}
    let dramaChanged=false,noticeChanged=false
    const isClosingOrClosed = prevLive.phase !== 'open'
    if(!activePreset.v5Dialogue&&dialogueNotice?.category==='PAY_HONEST'&&dialogueMs>0){dialogueMs=Math.max(0,dialogueMs-ms);if(dialogueMs===0){dialogueNotice=undefined;noticeChanged=true}}
    if(activePreset.v5Dialogue){
      const ctaCovered=(dialogueNotice?.category==='SOFT_CTA'||dialogueNotice?.category==='VIP_ACCESS_EXPLAIN') && Boolean(giftActive || reminder)
      if(dialogueMs>0){
        if(!ctaCovered || clock>=ctaExpires) dialogueMs=Math.max(0,dialogueMs-ms)
        if(dialogueMs===0 || (ctaCovered && clock>=ctaExpires)){dialogueNotice=undefined;dialogueMs=0;noticeChanged=true}
      }
      if(!isClosingOrClosed && activePreset.dramaEnabled){
        dramaChanged=dramas.tick(ms,Boolean(giftActive),director.metrics(clock).overload)
        const drama=dramas.snapshot()
        if(drama && drama.id!==lastDramaId){
          lastDramaId=drama.id
          effects.cheer=Math.max(effects.cheer,1800)
        }
        if(drama){
          const stage=drama.stage==='ending'?(drama.responded?'success':'ending'):'open'
          const intent=`${drama.kind.replaceAll('-','_')}_${stage}`
          const speechKey=`${drama.id}:${intent}`
          if(lastDramaSpeechKey!==speechKey){lastDramaSpeechKey=speechKey;if(dialogueNotice?.category!=='SOFT_CTA'&&dialogueNotice?.category!=='VIP_ACCESS_EXPLAIN')say('DRAMA_EVENT',{},undefined,undefined,undefined,intent)}
        }
      }
      if(!isClosingOrClosed && clock-lastCtaAt>=180000 && !giftActive && !reminder){
        const metrics=director.metrics(clock)
        const intent=director.canGiftCta(clock) && (metrics.roomBand==='hype' || metrics.ego>=0.5) ? 'gift' : nextNonGiftCta
        const context=intent==='gift' ? (metrics.roomBand==='hype'?'hype':'interaction') : 'periodic'
        if(say(intent==='gift'?'VIP_ACCESS_EXPLAIN':'SOFT_CTA',{name:'Kak'},undefined,intent,context,intent==='gift'?'optional_access':undefined) ||
          (intent!=='follow' && say('SOFT_CTA',{name:'Kak'},undefined,'follow','periodic')) ||
          (intent!=='free' && say('SOFT_CTA',{name:'Kak'},undefined,'free','periodic'))){
          lastCtaAt=clock
          if(dialogueNotice?.ctaIntent==='follow') nextNonGiftCta='free'
          if(dialogueNotice?.ctaIntent==='free') nextNonGiftCta='follow'
          noticeChanged=true
        }
      }
      if(!isClosingOrClosed && clock>=routineAfter && (batchLikes || batchOrders) && !dialogueNotice && !giftActive && !reminder && !dramas.snapshot()){
        const namesBatch=recentServedNames.slice(-2).join(' dan ') || 'teman-teman'
        if(say('ROUTINE_SUMMARY',{count:batchLikes,orders:batchOrders,namesBatch})){
          batchLikes=0
          batchOrders=0
          recentServedNames.length=0
          routineAfter=clock+ROUTINE_MS
          noticeChanged=true
        }
      }
      if(activePreset.microChallengesEnabled===false){
        if(challenges.snapshot() || pendingCleanChallenge){challenges.cancel();pendingCleanChallenge=false;noticeChanged=true}
        sultanRivalryPending=false
      } else if(isClosingOrClosed){
        if(challenges.snapshot()){challenges.cancel();pendingCleanChallenge=false;noticeChanged=true}
        sultanRivalryPending=false
      } else if(!giftActive && !reminder){
        const band=director.metrics(clock).roomBand
        if(band==='quiet'){if(!quietSinceAt) quietSinceAt=clock} else quietSinceAt=0
        const sv=stateVars()
        const blockNewChallenge=!challenges.snapshot() && ((dialogueNotice?.category==='SOFT_CTA'||dialogueNotice?.category==='VIP_ACCESS_EXPLAIN') || Boolean(dramas.snapshot()))
        const ch=challenges.tick(ms,{roomBand:band,dirtyBowls:sv.dirtyBowls,spilledCount:tables.filter(t=>t.spilled).length,freeSeats:sv.freeSeats,realCount:customers.filter(c=>!c.npc&&!c.giftGuest).length,weatherAgeMs:clock-lastWeatherChangeAt,quietDurationMs:quietSinceAt?clock-quietSinceAt:0,sultanRivalryReady:sultanRivalryPending},Boolean(giftActive || blockNewChallenge))
        if(ch.changed){
          if(ch.speechIntent==='sultan_open') sultanRivalryPending=false
          speakChallenge(ch.speech,undefined,Boolean(ch.expiredKind),ch.speechIntent,ch.speechVars)
          if(ch.expiredKind==='challenge-clean'){
            const dirty=dirtyTable()
            if(dirty>=0){
              if(chef.start('clean',dirty)) autoCleanMs=0
              else pendingCleanChallenge=true
            }
          }
          noticeChanged=true
        }
      }
      if(!isClosingOrClosed && director.metrics(clock).roomBand==='quiet' && clock-lastIdleDialogueAt>=nextIdleDelayMs && !dialogueNotice && !giftActive && !reminder && !dramas.snapshot() && !challenges.snapshot()){
        lastIdleDialogueAt=clock
        nextIdleDelayMs=14000+Math.floor(((clock*31+idleTurn*977)%11001))
        const vars={name:'Kak',...stateVars()}
        if(vars.dirtyBowls>=3 || vars.toMilestone<=5) say('IDLE_FUN',vars)
        else if(idleTurn++%2===0) say('SOFT_CTA',vars,undefined,'free','periodic')
        else say('IDLE_FUN',vars)
      }
    }
    if(sessionDurationMs > 0 && clock > sessionDurationMs) clock = sessionDurationMs
    const nextLive = liveSessionState()
    if(syncClosingSpeech(nextLive)) noticeChanged = true
    for(const [id,due] of nextOrder) if(due<=clock) nextOrder.delete(id)
    const chefStepMs = effects.turbo > 0 ? ms * 2 : ms
    const priorCleanups=chef.snapshot().cleanups
    const chefChanged=chef.tick(chefStepMs,seat=>{
      if(seat!==null && tables[seat]){
        const side=seat%2
        for(let i=side;i<tables.length;i+=2) if(i===seat || !customers.some(c=>c.seat===i)){tables[i].bowls=0;tables[i].spilled=false}
      }
    })
    if(cleanCredit && chef.snapshot().cleanups>priorCleanups){say('INTERACTION_RESULT',{name:cleanCredit},undefined,undefined,undefined,'clean_done',true);cleanCredit=undefined}
    let changed=dramaChanged || noticeChanged || chefChanged || sceneAt(clock-ms,mix.mode)!==sceneAt(clock,mix.mode)
      || prevLive.remainingSec !== nextLive.remainingSec
      || prevLive.phase !== nextLive.phase
    if(feverRemainingMs>0){
      const prevSec=Math.ceil(feverRemainingMs/1000)
      feverRemainingMs=Math.max(0,feverRemainingMs-ms)
      if(feverRemainingMs===0){feverPct=0;changed=true}
      else if(Math.ceil(feverRemainingMs/1000)!==prevSec) changed=true
    }
    if(crownCoupMs>0){
      crownCoupMs=Math.max(0,crownCoupMs-ms)
      if(crownCoupMs===0){crownCoup=undefined;changed=true}
    }
    if(likeCooldown>0) likeCooldown=Math.max(0,likeCooldown-ms)
    if(crowdCheerCooldownMs>0) crowdCheerCooldownMs=Math.max(0,crowdCheerCooldownMs-ms)
    if(weatherVoteBannerMs>0){
      weatherVoteBannerMs=Math.max(0,weatherVoteBannerMs-ms)
      if(weatherVoteBannerMs===0){weatherVoteBanner=undefined;changed=true}
    }
    if(thanksMs>0){
      thanksMs=Math.max(0,thanksMs-ms)
      if(thanksMs===0){thanks=undefined;changed=true}
    }
    if(giftReceiptMs>0){
      giftReceiptMs=Math.max(0,giftReceiptMs-ms)
      if(giftReceiptMs===0){giftReceipt=undefined;changed=true}
    }
    if(reminderMs>0){
      reminderMs=Math.max(0,reminderMs-ms)
      if(reminderMs===0){reminder=undefined;changed=true}
    }
    if(helperMs>0){
      helperMs=Math.max(0,helperMs-ms)
      if(helperMs===0){helper=undefined;changed=true}
    }
    if(likePartyMs>0){
      likePartyMs=Math.max(0,likePartyMs-ms)
      if(likePartyMs===0) changed=true
    }
    if(weatherCooldownMs>0) weatherCooldownMs=Math.max(0,weatherCooldownMs-ms)
    if(weatherOverride){
      weatherOverride.remainingMs=Math.max(0,weatherOverride.remainingMs-ms)
      if(weatherOverride.remainingMs===0){weatherOverride=null;changed=true}
    }
    for(const name of ['steam','lamp','rain','flower','coffee','party','cheer','turbo'] as const) {
      if(effects[name]>0) {
        effects[name]=Math.max(0,effects[name]-ms)
        changed=true
      }
    }
    const animationTick=tickVipAnimation(vipAnimation,ms)
    vipAnimation=animationTick.value
    changed ||= animationTick.changed
    if(giftActive){
      giftActive.remainingMs=Math.max(0,giftActive.remainingMs-ms)
      if(giftActive.remainingMs===0){
        if(giftReceipt && giftReceipt.eventId===giftActive.thanks.eventId){giftReceipt.status='completed';giftReceiptMs=5000}
        const completed=giftActive;giftActive=undefined
        startNextGift()
        finishGiftGuest(completed)
        if(!giftActive && deferredSocial){const social=deferredSocial;deferredSocial=undefined;showSocial(social)}
        else if(!giftActive) thanks=undefined
        changed=true
      }
    }
    const waitingCount=customers.filter(p=>p.phase==='WAITING'&&!p.giftGuest).length
    const rushMult=waitingCount>=5?4:waitingCount>=3?2:1
    for(const c of customers) assignVipSeat(c)
    for(const c of [...customers]) {
      if(c.emoteMs && c.emoteMs>0){c.emoteMs=Math.max(0,c.emoteMs-ms);if(c.emoteMs===0){c.emote=undefined;changed=true}}
      if(c.phase==='EATING' && activePreset.queueS08 && !c.npc) c.eatMs=(c.eatMs??0)+ms
      if(c.vip && c.phase==='EATING'){
        const access=tickVipAccess(c,ms)
        changed ||= access.changed
        if(access.expired){say('VIP_EXIT',{name:c.username},undefined,undefined,undefined,'expired',true);const keepForGift=hasGiftSceneFor(c);clearVip(c);releaseSeatOnly(c);if(keepForGift){c.giftGuest=true;advance(c,'WAITING',0)}else advance(c,'LEAVING',3000);changed=true;continue}
      }
      if(c.phase==='PAYING'&&dialogueNotice?.category!=='PAY_HONEST')say('PAY_HONEST',{name:c.username},undefined,undefined,undefined,undefined,true);const phaseStep=(c.phase==='ORDERING'||c.phase==='RECEIVING')?ms*Math.max(effects.turbo>0?2:1,rushMult):ms
      c.remaining=Math.max(0,c.remaining-phaseStep)
      if(c.remaining>0 || c.phase==='WAITING') continue
      switch(c.phase){
        case 'SPAWN': advance(c,'WALK_TO_QUEUE',2000); break
        case 'WALK_TO_QUEUE': advance(c,'WAITING',0); break
        case 'ORDERING': advance(c,'RECEIVING',1000); break
        case 'RECEIVING': {
          const chefSnap=chef.snapshot()
          if(chefSnap.phase==='inspect'||!servingShot.canServe(clock,activePreset.serveIntervalSec??0,c.npc)) continue
          const cleaningSeat=chefSnap.phase==='clean'&&chefSnap.targetSeat!==undefined?chefSnap.targetSeat:-1
          if(servingShot.snapshot()) continue
          const free=SEAT_INDICES.filter(i=>!tables[i].spilled && i!==cleaningSeat && !customers.some(p=>p.seat===i))
          if(!free.length) continue
          const minBowls=Math.min(...free.map(i=>tables[i].bowls))
          const best=free.filter(i=>tables[i].bowls===minBowls)
          const seat=SEAT_INDICES.map(o=>(nextSeat+o)%SEAT_COUNT).find(i=>best.includes(i))!
          c.seat=seat
          nextSeat=(seat+1)%SEAT_COUNT
          if(servingShot.start(c,'regular',seat)){if(!c.npc&&activePreset.v5Dialogue) say('ORDER_ACTIVE',{name:c.username},undefined,undefined,undefined,undefined,true)}
          else c.seat=null
          break
        }
        case 'WALK_TO_SEAT':
          c.eatMs=0
          c.warned=false
          advance(c,'EATING',(c.npc?5:eatDurationSec())*1000)
          break
        case 'WALK_TO_CHEF':
          advance(c,'PAYING',1800)
          say('PAY_HONEST',{name:c.username},undefined,undefined,undefined,undefined,true)
          break
        case 'EATING':
          if(c.vip){c.remaining=5000;break}
          if(!c.npc && !c.paid && dashAnimationMode()!=='off' && shouldTimeoutDash(activePreset.autoTimeoutMode ?? 'NEUTRAL_LEAVE')) startDineDash(c)
          else finishEating(c)
          break
        case 'PAYING':
        case 'DINE_AND_DASH':
          advance(c,'LEAVING',3000)
          break
        case 'LEAVING':
          customers.splice(customers.indexOf(c),1)
          if(!c.npc && !customers.some(p=>!p.npc&&!p.giftGuest)) startedAtMs=clock
          break
      }
      changed=true
    }
    startNextGift();const deliveryBefore=vipDelivery;const deliveryTick=tickVipDelivery(vipDelivery,customers,ms,active=>{
      active.remaining=Math.max(active.remaining,5000);servedTotal+=1;addScore(active.id,active.username,1,active.source,1,false)
      const stats=egoFor(active.id);stats.orders++;updateEgo(active.id);lastServedName=active.username
      try { viewerStore?.touchSessionQuota?.('warung-bakso',sourceMode,'live',active.id,1) } catch {}
      const before=dialogueSeq;say('VIP_ORDER',{name:active.username,menu:vipMenuLabel(active.variant)},undefined,undefined,undefined,'served',true)
      if(dialogueSeq>before&&dialogueNotice?.category==='VIP_ORDER') servingShot.handoff(active.source,active.id,dialogueNotice.id)
    })
    vipDelivery=deliveryTick.value
    if(deliveryBefore&&!vipDelivery) servingShot.finish(deliveryBefore.source,deliveryBefore.customerId)
    changed ||= deliveryTick.changed
    startVipDelivery()
    if(!customers.some(c=>c.phase==='ORDERING'||c.phase==='RECEIVING')){
      const first=nextWaitingOrder(customers.filter(c=>!c.vip))
      if(first){advance(first,'ORDERING',2000);changed=true}
    }
    if(activePreset.queueS08){
      if(nextLive.phase!=='open'){
        if(reminder){reminder=undefined;reminderMs=0;changed=true}
      } else {
        const chefSnap=chef.snapshot()
        const cleaningSeat=chefSnap.phase==='clean'&&chefSnap.targetSeat!==undefined?chefSnap.targetSeat:-1
        const usable=SEAT_INDICES.filter(i=>!tables[i].spilled&&i!==cleaningSeat),freeCount=usable.filter(i=>!customers.some(p=>p.seat===i)).length
        const realSeated=usable.filter(i=>customers.some(p=>!p.npc&&p.seat===i)).length,waitingReal=customers.filter(p=>!p.npc&&!p.giftGuest&&['SPAWN','WALK_TO_QUEUE','WAITING','ORDERING','RECEIVING'].includes(p.phase)).length
        const allSeatsTakenByReal=usable.length>0&&freeCount===0&&realSeated>=usable.length
        if(reminder && (!allSeatsTakenByReal || waitingReal===0)){reminder=undefined;reminderMs=0;changed=true}
        const activeWarned=customers.filter(p=>p.phase==='EATING' && !p.npc && p.warned).length
        if(!reminder&&allSeatsTakenByReal&&waitingReal>activeWarned&&clock-lastReminderAt>=S08_COOLDOWN_MS&&clock-lastSpeechAt>=3500){
          const target=customers.filter(p=>p.phase==='EATING'&&!p.npc&&!p.warned&&(p.eatMs??0)>=eatReminderThresholdMs(eatDurationSec())&&p.remaining>0).sort((a,b)=>(b.eatMs??0)-(a.eatMs??0))[0]
          if(target){
            target.warned=true;lastReminderAt=clock
            const label=target.username.replace(/[\r\n\t]+/g,' ').trim().slice(0,20)||'Kak',text=dashAnimationMode()==='off'?formatReminder(label,reminderVariant++):formatMod8Reminder(label)
            reminder={id:`reminder-${++reminderSeq}`,source:target.source,customerId:target.id,seat:target.seat??undefined,username:target.username,text};reminderMs=4000;changed=true
          }
        }
      }
    }
    const maxNpc=activePreset.npcCount||(activePreset.npc?1:0)
    if(maxNpc>0 && nextLive.phase==='open'){
      const realCount=customers.filter(c=>!c.npc&&!c.giftGuest).length
      const npcCount=customers.length-realCount
      const busyWithReal=realCount>=SEAT_COUNT-1 || SEAT_INDICES.every(i=>tables[i].spilled || customers.some(p=>p.seat===i))
      const activeNpcNames=new Set(customers.filter(c=>c.npc).map(c=>c.username))
      const guest=npc.tick(ms,busyWithReal,npcCount,maxNpc,activeNpcNames)
      if(guest){customers.push(guest);changed=true}
    }
    if(pendingCleanChallenge && chef.snapshot().phase==='idle'){
      const dirty=dirtyTable()
      if(dirty>=0 && chef.start('clean',dirty)){
        pendingCleanChallenge=false
        autoCleanMs=0
        changed=true
      } else if(dirty<0){
        pendingCleanChallenge=false
      }
    }
    const holdAutoClean=challenges.snapshot()?.kind==='challenge-clean' && challenges.snapshot()?.status==='active'
    const autoSec=activePreset.autoCleanSec??0
    if(autoSec<=0 || holdAutoClean){
      autoCleanMs=0
    } else if(chef.snapshot().phase==='idle'){
      const dirty=dirtyTable()
      if(dirty>=0){
        autoCleanMs+=ms
        if(autoCleanMs>=autoSec*1000 && chef.start('clean',dirty)){
          autoCleanMs=0
          changed=true
        }
      } else {
        autoCleanMs=0
      }
    }
    return changed
  }
  const dirtyTable=()=>findDirtyTable(tables,customers)
  return {
    setSessionId(id){if(dialogueSessionId!==id){dialogueEngine?.reset();servingShot.reset();dialogueSessionId=id}orderGate.setSessionId(id);followSpeechAt.clear();otherSpeechAt.clear();lastOtherSpeechAt=-Infinity},
    acknowledgeDialogue(id:number){return Boolean(activePreset.v5Dialogue && director.acknowledge(id,clock))},
    hostAction(action:'cook'|'clean'|'close-soon'|'clear-gifts'){
      if(action==='clear-gifts'){
        const hasAny = Boolean(giftActive || giftPending.length > 0 || giftCompact > 0 || thanks?.kind === 'GIFT' ||
          effects.rain > 0 || effects.flower > 0 || effects.coffee > 0 || effects.party > 0 || effects.turbo > 0 || effects.cheer > 0)
        if(!hasAny) return false
        giftActive = undefined; giftPending.length = 0; giftCompact = 0
        giftReceipt = undefined; giftReceiptMs = 0; deferredSocial = undefined
        if(thanks?.kind === 'GIFT'){ thanks = undefined; thanksMs = 0 }
        effects.rain = 0; effects.flower = 0; effects.coffee = 0; effects.party = 0; effects.turbo = 0; effects.cheer = 0
        return true
      }
      if(action==='close-soon'){
        if(liveSessionState().phase==='closed') return false
        sessionDurationMs = clock + CLOSING_WINDOW_MS
        syncClosingSpeech(liveSessionState())
        return true
      }
      if(action==='clean'){
        const dirty=dirtyTable()
        if(dirty<0) return false
        const started=chef.start('clean',dirty)
        if(started) autoCleanMs=0
        return started
      }
      return chef.start(action)
    },
    onEvent(e) {
      if(liveSessionState().phase==='closed') return 'ignored'
      const text=(e.user.username+' '+(e.type==='COMMENT'?e.data.message:e.type==='GIFT'?e.data.giftName??'':'')).toLowerCase()
      if(blocked.some(w=>text.includes(w))) { explain?.('blocked'); return 'ignored' }
      const viewerKey=JSON.stringify([e.source,e.user.id])
      if(!returningViewers.has(viewerKey)){
        let previousVisits=0
        try {previousVisits=viewerStore?.find('warung-bakso',e.source,e.user.id)?.visits??0} catch { /* Database read must not stop the live game. */ }
        returningViewers.set(viewerKey,previousVisits>0)
      }
      if(activePreset.v5Dialogue && e.type!=='JOIN') director.event(e.type,clock)
      switch(e.type){
        case 'JOIN':
          if(!activePreset.joinEnabled || !director.canJoin(clock,Boolean(giftActive),(activePreset.joinCooldownSec??10)*1000)) return 'ignored'
          director.event('JOIN',clock)
          egoFor(e.user.id)
          {
            const returning=!greetedViewers.has(viewerKey) && returningViewers.get(viewerKey)===true
            greetedViewers.add(viewerKey)
            say(returning?'JOIN_RETURN':'JOIN',{name:e.user.username},e.id)
          }
          return 'accepted'
        case 'COMMENT': {
          const gimmick = parseChatGimmick(e.data.message)
          if(gimmick){
            if(clock - lastDebtAt < 8000) return 'ignored'
            lastDebtAt = clock
            say('CHAT_GIMMICK',{name:e.user.username},e.id,undefined,undefined,gimmick)
            return 'accepted'
          }
          const menuNum=parseMenuNumber(e.data.message)
          if(parsePayCommand(e.data.message)){
            const eating=customerFor(e.source,e.user.id)
            if(eating?.vip){
              if(eating.phase==='EATING') return startPaying(eating)?'accepted':'ignored'
              leaveVip(eating);return 'accepted'
            }
            const seated=eating?.phase==='EATING'?eating:undefined
            return seated && startPaying(seated) ? 'accepted' : 'ignored'
          }
          if(parseLeaveCommand(e.data.message) || parseDashCommand(e.data.message)){
            const eating=customerFor(e.source,e.user.id)
            if(eating?.vip){leaveVip(eating);return 'accepted'}
            if(!eating) return 'ignored'
            if(eating.phase!=='EATING') return 'ignored'
            if(!eating.paid && dashAnimationMode()!=='off') return startDineDash(eating) ? 'accepted' : 'ignored'
            return finishEating(eating) ? 'accepted' : 'ignored'
          }
          if(menuNum?.kind==='clean' || parseCleanCommand(e.data.message)){
            const dirty=dirtyTable()
            if(dirty<0) return 'ignored'
            const started=chef.start('clean',dirty)
            if(started){
              cleanCredit=e.user.username
              onChallenge({kind:'CLEAN',username:e.user.username})
              autoCleanMs=0
              return 'accepted'
            }
            if(challenges.snapshot()?.kind==='challenge-clean' && challenges.snapshot()?.status==='active'){
              cleanCredit=e.user.username
              pendingCleanChallenge=true
              onChallenge({kind:'CLEAN',username:e.user.username})
              return 'accepted'
            }
            return 'ignored'
          }
          const emote=menuNum?.kind==='emote' ? menuNum.emote : parseEmote(e.data.message)
          if(emote && !(activePreset.v5Dialogue && emote==='spicy' && mentionsBakso(e.data.message))){
            const activeCustomer=customerFor(e.source,e.user.id)
            if(activeCustomer){
              onChallenge({kind:'EMOTE',emote,username:e.user.username})
              activeCustomer.emote=emote
              activeCustomer.emoteMs=3000
              return 'accepted'
            }
            if((emote==='dance' || emote==='jump') && challenges.snapshot()?.kind==='challenge-joget'){
              onChallenge({kind:'EMOTE',emote,username:e.user.username})
              effects.cheer=Math.max(effects.cheer,2200)
              return 'accepted'
            }
          }
          const wVote=parseWeatherVote(e.data.message)
          if(wVote && mix.mode==='auto'){
            if(weatherCooldownMs>0) return 'ignored'
            const vip=customerFor(e.source,e.user.id)
            if(vip?.vip && vip.phase==='EATING' && (vip.vipRemainingMs??0)>0){
              weatherOverride={scene:wVote,remainingMs:30000}
              say('INTERACTION_RESULT',{name:e.user.username,weatherNow:wVote},e.id,undefined,undefined,'weather_changed',true)
              weatherCooldownMs=45000
              weatherVotes.clear()
              weatherVoteBanner={scene:wVote,count:1,target:1}
              weatherVoteBannerMs=6000
              onChallenge({kind:'WEATHER',username:e.user.username})
              lastWeatherChangeAt=clock
              return 'accepted'
            }
            const isWeatherChallenge=challenges.snapshot()?.kind==='challenge-weather' && challenges.snapshot()?.status==='active'
            weatherVotes.set(e.user.id,wVote)
            onChallenge({kind:'WEATHER',username:e.user.username})
            lastWeatherChangeAt=clock
            let tally=0
            for(const v of weatherVotes.values()) if(v===wVote) tally++
            if(tally>=3 || isWeatherChallenge){
              weatherOverride={scene:wVote,remainingMs:30000}
              say('INTERACTION_RESULT',{name:e.user.username,weatherNow:wVote},e.id,undefined,undefined,'weather_changed',true)
              weatherCooldownMs=45000
              weatherVotes.clear()
              weatherVoteBanner=undefined
              weatherVoteBannerMs=0
            } else {
              weatherVoteBanner={scene:wVote,count:tally,target:3}
              weatherVoteBannerMs=6000
            }
            return 'accepted'
          }
          if(menuNum?.kind!=='order' && !isBaksoOrder(e.data.message)) {
            if((challenges.snapshot()?.kind==='challenge-tap-wake' || challenges.snapshot()?.kind==='challenge-flash-mission') && challenges.snapshot()?.status==='active'){
              onChallenge({kind:'COMMENT',username:e.user.username})
            }
            if(parseCrowdCheer(e.data.message)){
              if(crowdCheerCooldownMs>0) return 'ignored'
              crowdCheerCooldownMs=5000
              effects.cheer=Math.max(effects.cheer,2200)
              addFever(1)
              return 'accepted'
            }
            if(activePreset.v5Dialogue && activePreset.otherChatReplyEnabled && liveSessionState().phase==='open' &&
              !giftActive && !giftPending.length && !dialogueNotice && !reminder && !dramas.snapshot() && !challenges.snapshot()){
              const category=classifyOtherChat(e.data.message,dialogueStore?.activeOtherChatKeywords())
              const key=JSON.stringify([e.source,e.user.id])
              if(category!=='DROP_SILENT' && clock-lastOtherSpeechAt>=18000 && clock-(otherSpeechAt.get(key)??-Infinity)>=45000 &&
                say(category,{name:e.user.username},e.id)){
                lastOtherSpeechAt=clock
                otherSpeechAt.set(key,clock)
              }
            }
            explain?.('other')
            return 'ignored'
          }
          const existing=customerFor(e.source,e.user.id)
          if(existing){
            existing.giftGuest=false
            if(existing.vip){
              const nextQueue=appendVipOrder(existing.vipOrderQueue??[],menuNum?.kind==='order'?menuNum.variant:parseVariant(e.data.message))
              if(!nextQueue) return 'full'
              const status=resolveOrderFollowStatus(e,viewerStore)
              const gate=orderGate.accept(e.source,e.user.id,status,activePreset.nonFollowerOrderLimit??2)
              if(gate!=='accepted'){
                if(gate==='follow_required') rejectFollow(e.source,e.user.id,e.user.username,e.id)
                return 'ignored'
              }
              existing.vipOrderQueue=nextQueue
              existing.followStatus=status??'unknown'
              say('VIP_ORDER',{name:e.user.username,menu:vipMenuLabel(menuNum?.kind==='order'?menuNum.variant:parseVariant(e.data.message))},e.id,undefined,undefined,'received',true)
              startVipDelivery()
              return 'accepted'
            }
            if(!existing.npc && !existing.emote){
              existing.emote='jump'
              existing.emoteMs=1800
            }
            if(!existing.npc && !giftActive && !dialogueNotice && clock >= (existing.orderReplyAt ?? 0)){
              const previous=dialogueSeq
              say('ORDER_ACTIVE',{name:e.user.username},e.id)
              if(dialogueSeq!==previous) existing.orderReplyAt=clock+20000
            }
            return 'active'
          }
          if(liveSessionState().phase==='closing') return 'ignored'
          if(nextOrder.has(e.user.id)) { explain?.('cooldown'); return 'ignored' }
          if(customers.filter(p=>!p.npc&&!p.giftGuest).length>=activePreset.limit) return 'full'
          const status=resolveOrderFollowStatus(e,viewerStore)
          const gate=orderGate.accept(e.source,e.user.id,status,activePreset.nonFollowerOrderLimit??2)
          if(gate!=='accepted'){
            if(gate==='follow_required') rejectFollow(e.source,e.user.id,e.user.username,e.id)
            return 'ignored'
          }
          if(activePreset.cooldown) nextOrder.set(e.user.id,clock+activePreset.cooldown*1000)
          if(!customers.some(p=>!p.npc&&!p.giftGuest)) startedAtMs=clock
          npc.onRealOrder()
          const variant=menuNum?.kind==='order' ? menuNum.variant : parseVariant(e.data.message)
          customers.push({
            id:e.user.id,username:e.user.username,source:e.source,phase:'SPAWN',remaining:1000,seat:null,served:false,followStatus:status??'unknown',
            ...(variant?{variant}:{})
          })
          if(activePreset.v5Dialogue) dramas.react('COMMENT')
          onChallenge({kind:'ORDER',variant,username:e.user.username})
          if(!giftActive && !dialogueNotice && hasOrderQuantity(e.data.message)){
            say('ORDER_ONE',{name:e.user.username},e.id)
          }
          egoFor(e.user.id)
          addFever(6)
          return 'accepted'
        }
        case 'LIKE': {
          const liked = likeTracker.add(e.user.id, e.data.count)
          if(activePreset.v5Dialogue) dramas.react('LIKE')
          onChallenge({kind:'LIKE',count:e.data.count,username:e.user.username})
          if(activePreset.v5Dialogue){egoFor(e.user.id).likes=liked.userTotal;updateEgo(e.user.id)}
          helper={id:e.user.id,username:e.user.username}; helperMs=7000
          effects.steam=Math.min(8000,effects.steam+1500+100*e.data.count)
          likeProgress+=e.data.count
          if(likeProgress>=LIKE_TARGET){likeProgress%=LIKE_TARGET;effects.party=Math.max(effects.party,15000);effects.cheer=Math.max(effects.cheer,4000);likePartyMs=4000}
          applyVipFromLike(customers,viewerStore,orderGate.getSessionId(),e.source,e.user.id,e.user.username,e.data.count,liveSessionState().phase!=='closing',c=>{c.phase='SPAWN';c.remaining=1000;c.seat=null;c.paid=false})
          if(activePreset.v5Dialogue){
            if(clock>=routineAfter && !dialogueNotice && !giftActive && !reminder && !batchLikes && !batchOrders &&
              say(liked.userTotal>=30?'LIKE_STREAK':'LIKE',{name:e.user.username,count:e.data.count,totalLikes:liked.totalLikes,userLikes:liked.userTotal},e.id)){
              routineAfter=clock+ROUTINE_MS
            } else batchLikes=Math.min(999999,batchLikes+e.data.count)
          }
          if(likeCooldown<=0){showSocial({kind:'LIKE',username:e.user.username,count:e.data.count,...(activePreset.v5Dialogue?{eventId:e.id}:{})});likeCooldown=6000}
          break
        }
        case 'FOLLOW':
          if(e.source==='simulator'){const customer=customerFor(e.source,e.user.id);if(customer) customer.followStatus='following'}
          if(activePreset.v5Dialogue) dramas.react('FOLLOW')
          onChallenge({kind:'FOLLOW',username:e.user.username})
          if(activePreset.v5Dialogue){egoFor(e.user.id).follow=true;updateEgo(e.user.id);say('FOLLOW',{name:e.user.username},e.id)}
          effects.lamp=10000
          showSocial({kind:'FOLLOW',username:e.user.username,...(activePreset.v5Dialogue?{eventId:e.id}:{})})
          break
        case 'SHARE':
          if(activePreset.v5Dialogue) dramas.react('SHARE')
          say('SHARE',{name:e.user.username},e.id)
          showSocial({kind:'SHARE',username:e.user.username,...(activePreset.v5Dialogue?{eventId:e.id}:{})})
          break
        case 'GIFT': {
          if(activePreset.giftId && activePreset.giftId!==e.data.giftId) return 'ignored'
          const dashingTarget=customers.find(p=>p.phase==='DINE_AND_DASH' && !p.npc && p.id!==e.user.id)
          if(dashingTarget){ dashingTarget.paid=true; paymentPolicy.recordGiftRescue(sourceMode,'live',dashingTarget.id,e.user.id); advance(dashingTarget,'LEAVING',3000); say('DASH_RESCUE',{name:dashingTarget.username,rescuer:e.user.username},e.id) }
          const selfEating=customers.find(p=>p.id===e.user.id && !p.npc && p.phase==='EATING')
          if(selfEating) selfEating.paid=true
          if(viewerStore?.find('warung-bakso',sourceMode,e.user.id)?.reputationStatus==='BURONAN'){ paymentPolicy.recordCleanRecord(sourceMode,'live',e.user.id,e.user.username); say('BURONAN_REDEEM',{name:e.user.username},e.id) }
          const mapped=resolveGift(e.data.giftId,e.data.giftName,e.data.coins)
          if(activePreset.v5Dialogue) dramas.react('GIFT')
          onChallenge({kind:'GIFT',username:e.user.username})
          const eventCoins = (typeof e.data.coins === 'number' ? e.data.coins : estimateGiftCoins(mapped.key)) * e.data.count
          if(activePreset.giftPoints ?? true) addScore(e.user.id,e.user.username,eventCoins*2,e.source)
          const gSt=egoFor(e.user.id); gSt.coins+=eventCoins; gSt.gifts+=e.data.count
          if(activePreset.v5Dialogue) updateEgo(e.user.id)
          if(activePreset.v5Dialogue && activePreset.duetEnabled && Math.random()<0.30 && dialogueNotice?.eventId===e.id && dialogueEngine){
            const bonus=dialogueEngine.next('PANTUN',{name:e.user.username},director.metrics(clock).roomBand,undefined,68)
            if(bonus) dialogueNotice.reply=bonus.text
          }
          totalCoins += eventCoins; giftCount += e.data.count; giftEvents += 1
          if(e.source === 'tikfinity' && typeof e.data.coins === 'number') verifiedCoins += eventCoins
          const displayGiftName=e.data.giftName?.trim()||mapped.label;if(!topGift||eventCoins>topGift.coins) topGift={name:displayGiftName,coins:eventCoins}
          const accessTier=vipAccessTierForGift(mapped.catalogKey,mapped.tier)
          const vipGift=applyVipGift(customers,e.source,e.user.id,e.user.username,e.data.count,eventCoins,accessTier,liveSessionState().phase==='open',c=>{
            clearVip(c);c.seat=null;advance(c,'SPAWN',1000)
          })
          const {accessMsAdded,customer:activeVip,milestone}=vipGift
          if(activeVip&&accessMsAdded>0) assignVipSeat(activeVip)
          if(activePreset.v5Dialogue){if(accessMsAdded>0)say('VIP_ACCESS',{name:e.user.username,seconds:Math.ceil(accessMsAdded/1000)},e.id,undefined,undefined,activeVip?.vipRemainingMs===accessMsAdded?'opened':'extended',true);else if(dialogueNotice?.category!=='CROWN_COUP')say(eventCoins>=100?'GIFT_SULTAN':eventCoins>=10?'GIFT_MID':'GIFT_SMALL',{name:e.user.username,gift:e.data.giftName??mapped.label},e.id)}
          const giftCustomer=activeVip??customers.find(c=>!c.npc&&c.source===e.source&&c.id===e.user.id)??(customers.push({id:e.user.id,source:e.source,username:e.user.username,seat:null,phase:'SPAWN',remaining:1000,served:false,giftGuest:true}),customers.at(-1)!)
          if(activeVip&&milestone) vipAnimation={eventId:e.id,source:activeVip.source,customerId:activeVip.id,key:milestone,remainingMs:giftDurationMs(milestone,e.data.count)}
          const sceneKind=mapped.kind
          const durationMs=giftDurationMs(mapped.key,e.data.count)
          if(mapped.key==='coffee') effects.turbo=Math.max(effects.turbo,5000)
          addFever(giftFeverGain(mapped.key))
          const scene:GiftScene={thanks:{kind:'GIFT',eventId:e.id,username:e.user.username,giftName:accessMsAdded>0?`${displayGiftName} · VIP +${Math.ceil(accessMsAdded/1000)}s`:displayGiftName,count:e.data.count},key:mapped.key,kind:sceneKind,durationMs,remainingMs:durationMs,targetSource:e.source,targetCustomerId:giftCustomer.id}
          giftReceipt={eventId:e.id,username:e.user.username,giftName:displayGiftName,count:e.data.count,status:'queued'};giftReceiptMs=0
          enqueueGiftScene(scene)
          break
        }
        default: return 'ignored'
      }
      return 'accepted'
    },
    configure(value){
      if(validMix(value)){mix=value;return true}
      if(isLiveRules(value)){
        activePreset={
          ...activePreset,
          ...(value.cooldown!==undefined?{cooldown:value.cooldown}:{}),...(value.serveIntervalSec!==undefined?{serveIntervalSec:value.serveIntervalSec}:{}),
          ...(value.npc!==undefined?{npc:value.npc}:{}),
          ...(value.npcCount!==undefined?{npcCount:value.npcCount}:value.npc!==undefined?{npcCount:value.npc?1:0}:{}),
          ...(value.maxBowls!==undefined?{maxBowls:value.maxBowls}:{}),
          ...(value.autoCleanSec!==undefined?{autoCleanSec:value.autoCleanSec}:{}),
          ...(value.tts!==undefined?{tts:value.tts}:{}),
          ...(value.ttsEngine!==undefined?{ttsEngine:value.ttsEngine}:{}),
          ...(value.queueS08!==undefined?{queueS08:value.queueS08}:{}),
          ...(value.sessionDurationSec!==undefined?{sessionDurationSec:value.sessionDurationSec}:{}),
          ...(value.autoKillLiveStudio!==undefined?{autoKillLiveStudio:value.autoKillLiveStudio}:{}),
          ...(value.autoCam!==undefined?{autoCam:value.autoCam}:{}),
          ...(value.giftPoints!==undefined?{giftPoints:value.giftPoints}:{}),
          ...(value.giftMode!==undefined?{giftMode:value.giftMode}:{}),
          ...(value.autoTimeoutMode!==undefined?{autoTimeoutMode:value.autoTimeoutMode}:{}),
          ...(value.dashAnimsEnabled!==undefined && value.dashAnimationMode===undefined?{dashAnimsEnabled:value.dashAnimsEnabled,dashAnimationMode:value.dashAnimsEnabled?'random':'off'}:{}),
          ...(value.dashAnimationMode!==undefined?{dashAnimationMode:value.dashAnimationMode,dashAnimsEnabled:value.dashAnimationMode!=='off'}:{}),
          ...(value.eatDurationSec!==undefined?{eatDurationSec:value.eatDurationSec}:{}),
          ...(value.nonFollowerOrderLimit!==undefined?{nonFollowerOrderLimit:value.nonFollowerOrderLimit}:{}),
          ...(value.menuStyle!==undefined?{menuStyle:value.menuStyle}:{}),
          ...(value.v5Dialogue!==undefined?{v5Dialogue:value.v5Dialogue}:{}),
          ...(value.otherChatReplyEnabled!==undefined?{otherChatReplyEnabled:value.otherChatReplyEnabled}:{}),
          ...(value.dialogueStyle!==undefined?{dialogueStyle:value.dialogueStyle}:{}),
          ...(value.dramaEnabled!==undefined?{dramaEnabled:value.dramaEnabled}:{}),
          ...(value.joinEnabled!==undefined?{joinEnabled:value.joinEnabled}:{}),
          ...(value.joinCooldownSec!==undefined?{joinCooldownSec:value.joinCooldownSec}:{}),
          ...(value.duetEnabled!==undefined?{duetEnabled:value.duetEnabled}:{}),
          ...(value.dramaIntervalSec!==undefined?{dramaIntervalSec:value.dramaIntervalSec}:{}),
          ...(value.microChallengesEnabled!==undefined?{microChallengesEnabled:value.microChallengesEnabled}:{}),
          ...(value.microChallengeIntervalSec!==undefined?{microChallengeIntervalSec:value.microChallengeIntervalSec}:{})
        }
        if(value.sessionDurationSec!==undefined) sessionDurationMs=Math.max(0,value.sessionDurationSec*1000)
        if(value.dramaIntervalSec!==undefined) dramas.setIntervalMs(value.dramaIntervalSec*1000)
        if(value.microChallengeIntervalSec!==undefined) challenges.setMinIntervalMs(value.microChallengeIntervalSec*1000)
        if(value.microChallengesEnabled===false){challenges.cancel();pendingCleanChallenge=false;sultanRivalryPending=false}
        if(value.dramaEnabled===false){dramas.reset();lastDramaId=0;lastDramaSpeechKey=''}
        if(value.v5Dialogue===false){nextNonGiftCta='follow';batchLikes=0;batchOrders=0;routineAfter=clock;dialogueNotice=undefined;dialogueMs=0;dramas.reset();challenges.cancel();pendingCleanChallenge=false;sultanRivalryPending=false;director.reset();lastDramaId=0;lastDramaSpeechKey='';lastCtaAt=clock;lastIdleDialogueAt=clock}
        if(!activePreset.cooldown) nextOrder.clear()
        if(!activePreset.maxBowls) for(const t of tables){t.bowls=0;t.spilled=false}
        if(!activePreset.autoCleanSec || !activePreset.maxBowls) autoCleanMs=0
        return true
      }
      return false
    },
    tick:step,
    snapshot:()=>{
      const liveSession = liveSessionState()
      const baseScene = weatherOverride && mix.mode==='auto' ? weatherOverride.scene : sceneAt(clock,mix.mode)
      const scene = (liveSession.phase==='closing' || liveSession.phase==='closed') && mix.mode==='auto' ? 'malam' : baseScene
      return {
      autoTimeoutMode: activePreset.autoTimeoutMode ?? 'NEUTRAL_LEAVE',
      dashAnimationMode: dashAnimationMode(),
      eatDurationSec: eatDurationSec(),
      menuStyle: activePreset.menuStyle ?? 'book',
      chef:chef.snapshot(),
      activity:{kind:customers.some(p=>!p.npc&&!p.giftGuest)?'serving':'idle',startedAtMs,durationMs:null},
      quality:activePreset.quality,
      giftMenu:giftMenu(activePreset.giftId,sourceMode),
      ambience:{...mix,scene},
      tables:tables.map(({bowls,spilled})=>({bowls,spilled})),
      customers:customers.map(({remaining,eatMs,warned,emoteMs,orderReplyAt,followStatus,...rest})=>rest.npc?rest:{...rest,...resolveCustomerViewerMeta(viewerStore?.find?.('warung-bakso',sourceMode,rest.id),ego.get(rest.id)?.orders??0)}),
      effects:{
        lamp:effects.lamp, steam:effects.steam, rain:effects.rain,
        ...(effects.flower>0?{flower:effects.flower}:{}), ...(effects.coffee>0?{coffee:effects.coffee}:{}),
        ...(effects.party>0?{party:effects.party}:{}), ...(effects.cheer>0?{cheer:effects.cheer}:{}),
        ...(effects.turbo>0?{turbo:effects.turbo}:{})
      },
      likeGoal:{count:likeProgress,target:LIKE_TARGET}, totalLikes:likeTracker.total(),
      ...(likePartyMs>0?{likeParty:true}:{}),
      fever:{pct:feverRemainingMs>0?100:Math.round(feverPct),active:feverRemainingMs>0,remainingSec:Math.ceil(feverRemainingMs/1000)},
      giftMode:activePreset.giftMode??'v4-hype', ...(crownCoup?{crownCoup}:{}),
      autoCam:activePreset.autoCam??true, giftPoints:activePreset.giftPoints??true,
      tts:activePreset.tts??false, ttsEngine:activePreset.ttsEngine??'neural-edge',
      ...(activePreset.queueS08?{queueS08:true}:{}), ...(thanks?{thanks}:{}), ...(giftReceipt?{giftReceipt}:{}),
      giftQueue:{pending:giftPending.length,compact:giftCompact},
      ...(giftActive?{giftScene:{eventId:giftActive.thanks.eventId??'',key:giftActive.key,kind:giftActive.kind,...(giftActive.targetCustomerId?{targetCustomerId:giftActive.targetCustomerId,targetSource:giftActive.targetSource}:{})}}:{}),
      ...(vipAnimation?{vipAnimation:{...vipAnimation}}:{}), ...(vipDelivery?{vipDelivery:{...vipDelivery}}:{}), ...(servingShot.snapshot()?{servingShot:servingShot.snapshot()}:{}),
      ...(reminder?{reminder}:{}), ...(weatherVoteBanner?{weatherVote:weatherVoteBanner}:{}), ...(helper?{helper}:{}),
      servedTotal, liveSession, ...(closingSpeech?{closingSpeech}:{}),
      coinStats:{totalCoins,verifiedCoins,giftCount,giftEvents,...(topGift?{topGift}:{})},
      ...(activePreset.v5Dialogue||dialogueNotice?.category==='PAY_HONEST'||dialogueNotice?.category==='JOIN'||dialogueNotice?.category==='JOIN_RETURN'?{
        ...(dialogueNotice?{dialogue:dialogueNotice}:{}),
        ...(activePreset.dramaEnabled && dramas.snapshot()?{drama:dramas.snapshot()}:{}),
        ...(challenges.snapshot()?{challenge:challenges.snapshot()}:{}),
        egoTitles:customers.filter(c=>!c.npc&&!c.giftGuest).map(c=>({id:c.id,title:EGO_TITLES[egoFor(c.id).tier]})),
        director:director.metrics(clock), dramaStats:dramas.stats()
      }:{}),
      scores:[...scores.values()].sort((a,b)=>b.points-a.points).slice(0,30)
    }}
  }
}
export const warungBakso = restaurant
