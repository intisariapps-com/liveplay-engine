export type TtsEngine = 'browser' | 'neural-edge' | 'azure-tts'
export type GiftMode = 'v4-hype' | 'v3-legacy'
export type Preset={
  limit:number,cooldown:number,blocked:string,giftId:string,quality:string,
  npc?:boolean,npcCount?:number,maxBowls?:number,autoCleanSec?:number,tts?:boolean,ttsEngine?:TtsEngine,queueS08?:boolean,
  sessionDurationSec?:number,autoKillLiveStudio?:boolean,autoCam?:boolean,giftPoints?:boolean,giftMode?:GiftMode
}
export type LiveRules={cooldown:number,npc?:boolean,npcCount?:number,maxBowls?:number,autoCleanSec?:number,tts?:boolean,ttsEngine?:TtsEngine,queueS08?:boolean,sessionDurationSec?:number,autoKillLiveStudio?:boolean,autoCam?:boolean,giftPoints?:boolean,giftMode?:GiftMode}
export const defaults:Preset={limit:30,cooldown:0,blocked:'',giftId:'',quality:'medium',npc:false,npcCount:0,maxBowls:3,autoCleanSec:5,tts:false,ttsEngine:'neural-edge',queueS08:false,sessionDurationSec:0,autoKillLiveStudio:false,autoCam:true,giftPoints:true,giftMode:'v4-hype'}
const presetKeys=new Set(['limit','cooldown','blocked','giftId','quality','npc','npcCount','maxBowls','autoCleanSec','tts','ttsEngine','queueS08','sessionDurationSec','autoKillLiveStudio','autoCam','giftPoints','giftMode'])
const liveKeys=new Set(['cooldown','npc','npcCount','maxBowls','autoCleanSec','tts','ttsEngine','queueS08','sessionDurationSec','autoKillLiveStudio','autoCam','giftPoints','giftMode'])

const isValidTtsEngine = (v: unknown): boolean => v===undefined || v==='browser' || v==='neural-edge' || v==='azure-tts'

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
    (p.tts===undefined || typeof p.tts==='boolean') &&
    isValidTtsEngine(p.ttsEngine) &&
    (p.queueS08===undefined || typeof p.queueS08==='boolean') &&
    (p.sessionDurationSec===undefined || (Number.isInteger(p.sessionDurationSec) && p.sessionDurationSec>=0 && p.sessionDurationSec<=43200)) &&
    (p.autoKillLiveStudio===undefined || typeof p.autoKillLiveStudio==='boolean') &&
    (p.autoCam===undefined || typeof p.autoCam==='boolean') &&
    (p.giftPoints===undefined || typeof p.giftPoints==='boolean') &&
    (p.giftMode===undefined || p.giftMode==='v4-hype' || p.giftMode==='v3-legacy')
}

export function isLiveRules(input:unknown):input is LiveRules {
  const r=input as LiveRules
  if(!r || typeof r!=='object' || Array.isArray(r)) return false
  const keys=Object.keys(r)
  return keys.length>=1 && keys.every(k=>liveKeys.has(k)) &&
    Number.isInteger(r.cooldown) && r.cooldown>=0 && r.cooldown<=120 &&
    (r.npc===undefined || typeof r.npc==='boolean') &&
    (r.npcCount===undefined || (Number.isInteger(r.npcCount) && r.npcCount>=0 && r.npcCount<=15)) &&
    (r.maxBowls===undefined || (Number.isInteger(r.maxBowls) && r.maxBowls>=0 && r.maxBowls<=15)) &&
    (r.autoCleanSec===undefined || (Number.isInteger(r.autoCleanSec) && r.autoCleanSec>=0 && r.autoCleanSec<=60)) &&
    (r.tts===undefined || typeof r.tts==='boolean') &&
    isValidTtsEngine(r.ttsEngine) &&
    (r.queueS08===undefined || typeof r.queueS08==='boolean') &&
    (r.sessionDurationSec===undefined || (Number.isInteger(r.sessionDurationSec) && r.sessionDurationSec>=0 && r.sessionDurationSec<=43200)) &&
    (r.autoKillLiveStudio===undefined || typeof r.autoKillLiveStudio==='boolean') &&
    (r.autoCam===undefined || typeof r.autoCam==='boolean') &&
    (r.giftPoints===undefined || typeof r.giftPoints==='boolean') &&
    (r.giftMode===undefined || r.giftMode==='v4-hype' || r.giftMode==='v3-legacy')
}
