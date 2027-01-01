import type {AutoTimeoutMode} from './payment-policy.ts'
import {isDashAnimationMode, type DashAnimationMode} from './dash-animation-config.ts'

export type TtsEngine = 'browser' | 'neural-edge' | 'azure-tts'
export type GiftMode = 'v4-hype' | 'v3-legacy'
export type HypeOverflowCap = 'cap-1-wave' | 'no-overflow' | 'unlimited'
export type WarungMenuStyle = 'book' | 'ticker-compact' | 'minimal-fyp'
export type BuiltInDialogueStyle = 'heboh-sultan'|'hangat-ramah'|'lucu-tongkrongan'|'tenang'
export type DialogueStyle = BuiltInDialogueStyle | (string & {})
export type NonFollowerOrderLimit = 0 | 2 | 'unlimited'
export const isValidDialogueStyle = (v: unknown): v is DialogueStyle => typeof v === 'string' && /^[a-z0-9][a-z0-9_-]{1,31}$/.test(v)
export type Preset={
  limit:number,cooldown:number,blocked:string,giftId:string,quality:string,
  npc?:boolean,npcCount?:number,maxBowls?:number,autoCleanSec?:number,serveIntervalSec?:number,tts?:boolean,ttsEngine?:TtsEngine,queueS08?:boolean,
  sessionDurationSec?:number,autoKillLiveStudio?:boolean,autoCam?:boolean,giftPoints?:boolean,giftMode?:GiftMode,hypeOverflowCap?:HypeOverflowCap,
  autoTimeoutMode?:AutoTimeoutMode,dashAnimsEnabled?:boolean,dashAnimationMode?:DashAnimationMode,eatDurationSec?:number,nonFollowerOrderLimit?:NonFollowerOrderLimit,menuStyle?:WarungMenuStyle,
  v5Dialogue?:boolean,otherChatReplyEnabled?:boolean,dialogueStyle?:DialogueStyle,dramaEnabled?:boolean,joinEnabled?:boolean,duetEnabled?:boolean,dramaIntervalSec?:number,joinCooldownSec?:number,
  microChallengesEnabled?:boolean,microChallengeIntervalSec?:number
}
export type LiveRules={cooldown?:number,npc?:boolean,npcCount?:number,maxBowls?:number,autoCleanSec?:number,serveIntervalSec?:number,tts?:boolean,ttsEngine?:TtsEngine,queueS08?:boolean,sessionDurationSec?:number,autoKillLiveStudio?:boolean,autoCam?:boolean,giftPoints?:boolean,giftMode?:GiftMode,hypeOverflowCap?:HypeOverflowCap,autoTimeoutMode?:AutoTimeoutMode,dashAnimsEnabled?:boolean,dashAnimationMode?:DashAnimationMode,eatDurationSec?:number,nonFollowerOrderLimit?:NonFollowerOrderLimit,menuStyle?:WarungMenuStyle,v5Dialogue?:boolean,otherChatReplyEnabled?:boolean,dialogueStyle?:DialogueStyle,dramaEnabled?:boolean,joinEnabled?:boolean,duetEnabled?:boolean,dramaIntervalSec?:number,joinCooldownSec?:number,microChallengesEnabled?:boolean,microChallengeIntervalSec?:number}
export const defaults:Preset={limit:30,cooldown:0,blocked:'',giftId:'',quality:'medium',npc:false,npcCount:0,maxBowls:3,autoCleanSec:5,serveIntervalSec:0,tts:false,ttsEngine:'neural-edge',queueS08:false,sessionDurationSec:0,autoKillLiveStudio:false,autoCam:true,giftPoints:true,giftMode:'v4-hype',autoTimeoutMode:'NEUTRAL_LEAVE',dashAnimsEnabled:true,dashAnimationMode:'random',nonFollowerOrderLimit:2,menuStyle:'book',v5Dialogue:false,otherChatReplyEnabled:false,dialogueStyle:'heboh-sultan',dramaEnabled:true,joinEnabled:false,duetEnabled:true,dramaIntervalSec:70,joinCooldownSec:20,microChallengesEnabled:true,microChallengeIntervalSec:120}
const v5Keys=['v5Dialogue','otherChatReplyEnabled','dialogueStyle','dramaEnabled','joinEnabled','duetEnabled','dramaIntervalSec','joinCooldownSec']
const mod8Keys=['autoTimeoutMode','dashAnimsEnabled','dashAnimationMode','eatDurationSec','nonFollowerOrderLimit','menuStyle']
const challengeKeys=['microChallengesEnabled','microChallengeIntervalSec']
const presetKeys=new Set(['limit','cooldown','blocked','giftId','quality','npc','npcCount','maxBowls','autoCleanSec','serveIntervalSec','tts','ttsEngine','queueS08','sessionDurationSec','autoKillLiveStudio','autoCam','giftPoints','giftMode','hypeOverflowCap',...mod8Keys,...v5Keys,...challengeKeys])
const liveKeys=new Set(['cooldown','npc','npcCount','maxBowls','autoCleanSec','serveIntervalSec','tts','ttsEngine','queueS08','sessionDurationSec','autoKillLiveStudio','autoCam','giftPoints','giftMode','hypeOverflowCap',...mod8Keys,...v5Keys,...challengeKeys])

const isValidTtsEngine = (v: unknown): boolean => v===undefined || v==='browser' || v==='neural-edge' || v==='azure-tts'
const isValidOverflowCap = (v: unknown): boolean => v===undefined || v==='cap-1-wave' || v==='no-overflow' || v==='unlimited'
const isValidTimeoutMode = (v: unknown): boolean => v===undefined || v==='NEUTRAL_LEAVE' || v==='GRACE_DASH' || v==='STRICT_PAY'
const isValidMenuStyle = (v: unknown): boolean => v===undefined || v==='book' || v==='ticker-compact' || v==='minimal-fyp'
const isValidEatDuration = (v: unknown): boolean => v===undefined || (Number.isInteger(v) && Number(v)>=5 && Number(v)<=60)
const isValidNonFollowerOrderLimit = (v: unknown): boolean => v===undefined || v===0 || v===2 || v==='unlimited'
const validV5 = (p:Preset):boolean =>
  (p.v5Dialogue===undefined || typeof p.v5Dialogue==='boolean') &&
  (p.dialogueStyle===undefined || isValidDialogueStyle(p.dialogueStyle)) &&
  (p.otherChatReplyEnabled===undefined || typeof p.otherChatReplyEnabled==='boolean') &&
  (p.dramaEnabled===undefined || typeof p.dramaEnabled==='boolean') &&
  (p.joinEnabled===undefined || typeof p.joinEnabled==='boolean') &&
  (p.duetEnabled===undefined || typeof p.duetEnabled==='boolean') &&
  (p.dramaIntervalSec===undefined || (Number.isInteger(p.dramaIntervalSec) && p.dramaIntervalSec>=60 && p.dramaIntervalSec<=600)) &&
  (p.joinCooldownSec===undefined || (Number.isInteger(p.joinCooldownSec) && p.joinCooldownSec>=5 && p.joinCooldownSec<=120))
  && (p.microChallengesEnabled===undefined || typeof p.microChallengesEnabled==='boolean')
  && (p.microChallengeIntervalSec===undefined || (Number.isInteger(p.microChallengeIntervalSec) && p.microChallengeIntervalSec>=60 && p.microChallengeIntervalSec<=600))

export function isPreset(input:unknown):input is Preset {
  const p=input as Preset
  if(!p || typeof p!=='object' || Array.isArray(p)) return false
  const keys=Object.keys(p)
  return keys.length>=5 && keys.every(k=>presetKeys.has(k)) &&
    Number.isInteger(p.limit) && p.limit>=1 && p.limit<=30 &&
    Number.isInteger(p.cooldown) && p.cooldown>=0 && p.cooldown<=120 &&
    typeof p.blocked==='string' && p.blocked.length<=500 &&
    typeof p.giftId==='string' && p.giftId.length<=64 &&
    ['low','medium','high'].includes(p.quality) &&
    (p.npc===undefined || typeof p.npc==='boolean') &&
    (p.npcCount===undefined || (Number.isInteger(p.npcCount) && p.npcCount>=0 && p.npcCount<=15)) &&
    (p.maxBowls===undefined || (Number.isInteger(p.maxBowls) && p.maxBowls>=0 && p.maxBowls<=15)) &&
    (p.autoCleanSec===undefined || (Number.isInteger(p.autoCleanSec) && p.autoCleanSec>=0 && p.autoCleanSec<=60)) &&
    (p.serveIntervalSec===undefined || (Number.isInteger(p.serveIntervalSec) && p.serveIntervalSec>=0 && p.serveIntervalSec<=120)) &&
    (p.tts===undefined || typeof p.tts==='boolean') &&
    isValidTtsEngine(p.ttsEngine) &&
    (p.queueS08===undefined || typeof p.queueS08==='boolean') &&
    (p.sessionDurationSec===undefined || (Number.isInteger(p.sessionDurationSec) && p.sessionDurationSec>=0 && p.sessionDurationSec<=43200)) &&
    (p.autoKillLiveStudio===undefined || typeof p.autoKillLiveStudio==='boolean') &&
    (p.autoCam===undefined || typeof p.autoCam==='boolean') &&
    (p.giftPoints===undefined || typeof p.giftPoints==='boolean') &&
    (p.giftMode===undefined || p.giftMode==='v4-hype' || p.giftMode==='v3-legacy') &&
    isValidOverflowCap(p.hypeOverflowCap) && isValidTimeoutMode(p.autoTimeoutMode) && isValidMenuStyle(p.menuStyle) && isDashAnimationMode(p.dashAnimationMode ?? 'random') && isValidEatDuration(p.eatDurationSec) && isValidNonFollowerOrderLimit(p.nonFollowerOrderLimit) &&
    (p.dashAnimsEnabled===undefined || typeof p.dashAnimsEnabled==='boolean') && validV5(p)
}

export function isLiveRules(input:unknown):input is LiveRules {
  const r=input as LiveRules
  if(!r || typeof r!=='object' || Array.isArray(r)) return false
  const keys=Object.keys(r)
  return keys.length>=1 && keys.every(k=>liveKeys.has(k)) &&
    (r.cooldown===undefined || (Number.isInteger(r.cooldown) && r.cooldown>=0 && r.cooldown<=120)) &&
    (r.npc===undefined || typeof r.npc==='boolean') &&
    (r.npcCount===undefined || (Number.isInteger(r.npcCount) && r.npcCount>=0 && r.npcCount<=15)) &&
    (r.maxBowls===undefined || (Number.isInteger(r.maxBowls) && r.maxBowls>=0 && r.maxBowls<=15)) &&
    (r.autoCleanSec===undefined || (Number.isInteger(r.autoCleanSec) && r.autoCleanSec>=0 && r.autoCleanSec<=60)) &&
    (r.serveIntervalSec===undefined || (Number.isInteger(r.serveIntervalSec) && r.serveIntervalSec>=0 && r.serveIntervalSec<=120)) &&
    (r.tts===undefined || typeof r.tts==='boolean') &&
    isValidTtsEngine(r.ttsEngine) &&
    (r.queueS08===undefined || typeof r.queueS08==='boolean') &&
    (r.sessionDurationSec===undefined || (Number.isInteger(r.sessionDurationSec) && r.sessionDurationSec>=0 && r.sessionDurationSec<=43200)) &&
    (r.autoKillLiveStudio===undefined || typeof r.autoKillLiveStudio==='boolean') &&
    (r.autoCam===undefined || typeof r.autoCam==='boolean') &&
    (r.giftPoints===undefined || typeof r.giftPoints==='boolean') &&
    (r.giftMode===undefined || r.giftMode==='v4-hype' || r.giftMode==='v3-legacy') &&
    isValidOverflowCap(r.hypeOverflowCap) && isValidTimeoutMode(r.autoTimeoutMode) && isValidMenuStyle(r.menuStyle) && (r.dashAnimationMode===undefined || isDashAnimationMode(r.dashAnimationMode)) && isValidEatDuration(r.eatDurationSec) && isValidNonFollowerOrderLimit(r.nonFollowerOrderLimit) &&
    (r.dashAnimsEnabled===undefined || typeof r.dashAnimsEnabled==='boolean') && validV5(r as Preset)
}
