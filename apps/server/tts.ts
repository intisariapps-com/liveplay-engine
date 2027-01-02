import {randomUUID} from 'node:crypto'
import {
  CHEF_CALLS,
  formatCustomerPraise,
  formatInspect,
  formatPreparationSpeech,
  formatReminder,
  formatSpilled,
  formatServeSpeech,
  formatThanks,
  type ThanksBanner
} from '../../games/warung-bakso/phrases.ts'
import type {SessionSnapshot} from '../../packages/game-sdk/index.ts'

export type ServerTtsEngine = 'neural-edge' | 'azure-tts'
export type ServerTtsState = {
  chef?: {phase?: string}
  tables?: {bowls: number; spilled: boolean}[]
  customers: {source: string; id: string; username: string; phase: string; npc?: boolean; variant?: string}[]
  scores: {id: string; username: string; points: number; servedOrders?: number}[]
  thanks?: ThanksBanner
  reminder?: {id: string; username: string; text: string}
  tts?: boolean
  ttsEngine?: 'browser' | ServerTtsEngine
  servedTotal?: number
  servingShot?: {id:number;source:string;customerId:string;kind:'regular'|'vip';phase?:'prepare'|'pickup'|'handoff'|'follow'|'return';remainingMs:number;dialogueId?:number}
  director?:unknown
  dialogue?: {id:number;text:string;reply?:string;eventId?:string}
  closingSpeech?: {stage:'last-call'|'farewell';text:string}
}

export type TtsRole = 'chef' | 'customer'

export type TtsSynthesizeContext = {
  engine?: ServerTtsEngine
  gameId?: string
  voice?: string
  ratePct?: number
  pitchPct?: number
  style?: string
  cacheable?: boolean
}

export type TtsClip = {
  panjatScope?: string
  category?: string
  id: string
  url: string
  role: TtsRole
  text?: string
  utteranceId?: string
  reminderKey?: string
  ownerDisplayId?: string
  engine?: 'browser' | ServerTtsEngine
  qaQuestion?: string
  qaUsername?: string
  qaIndex?: number
  qaTotal?: number
}

export interface TtsProvider {
  readonly id: string
  synthesize(text: string, role: TtsRole, signal: AbortSignal, context?: TtsSynthesizeContext): Promise<Buffer>
  cacheSalt?(gameId: string, role: TtsRole, engine: ServerTtsEngine): string
}

export type ServerTtsOptions = {
  onClip(clip: TtsClip): void
  timeoutMs?: number
  onError?(error: Error, text: string, role: TtsRole): void
}

const MAX_CACHE_ENTRIES = 64
const MAX_CLIPS = 32
const SERVE_COOLDOWN_MS = 6000
const IDLE_COOLDOWN_MS = 42000
const PRAISE_COOLDOWN_MS = 20000

/** Membersihkan token mentah (1x, Lv.3, underscore, kapital penuh) agar tidak dieja janggal oleh mesin suara. */
export function normalizeSpeechText(text: string): string {
  return text
    .replace(/_/g, ' ')
    .replace(/\blv\.?\s*\d+\b/gi, '')
    .replace(/\b1x\b/gi, '')
    .replace(/\b(\d+)x\b/gi, '$1')
    .replace(/\b[A-Z]{2,}\b/g, word => word.toLowerCase())
    .replace(/\s+([,.!?])/g, '$1')
    .replace(/\s{2,}/g, ' ')
    .trim()
}

function isNpcEntry(c: {npc?: boolean; source?: string}): boolean {
  return Boolean(c.npc) || c.source === 'npc'
}

export function createServerTts(provider: TtsProvider, options: ServerTtsOptions) {
  const timeoutMs = options.timeoutMs ?? 10000
  const textCache = new Map<string, Buffer>()
  const clipStore = new Map<string, Buffer>()
  const inFlightKeys = new Set<string>()
  const announcements: Array<{text:string;role:TtsRole}> = []
  let activeRequests = 0
  let disposed = false

  let sessionId = ''
  let lastThanksKey = ''
  let lastReminderKey = ''
  let lastClosingKey = ''
  let lastServeKey = ''
  let lastPrepareKey = ''
  let lastServedTotal = 0
  let wasSpilled = false
  let wasInspecting = false
  let lastServeAt = -Infinity
  let lastIdleAt = -Infinity
  let lastPraiseAt = -Infinity
  let variant = 0
  let inspectVariant = 0
  let idleVariant = 0
  let praiseVariant = 0
  let activeEngine: ServerTtsEngine = 'neural-edge'
  let activeGameId = 'warung-bakso'
  let lastDialogueId = -1
  let epoch = 0

  function setCache(cacheKey: string, audio: Buffer) {
    if (textCache.has(cacheKey)) textCache.delete(cacheKey)
    textCache.set(cacheKey, audio)
    if (textCache.size > MAX_CACHE_ENTRIES) {
      const oldest = textCache.keys().next().value
      if (oldest !== undefined) textCache.delete(oldest)
    }
  }

  function storeClip(audio: Buffer, role: TtsRole, text: string, utteranceId?:string, reminderKey?:string): TtsClip {
    const id = randomUUID()
    clipStore.set(id, audio)
    if (clipStore.size > MAX_CLIPS) {
      const oldest = clipStore.keys().next().value
      if (oldest !== undefined) clipStore.delete(oldest)
    }
    return {id, url: `/tts/${id}.mp3`, role, text, ...(utteranceId?{utteranceId}:{}),...(reminderKey?{reminderKey}:{})}
  }

  function resetTracking(nowMs = -Infinity) {
    epoch++
    announcements.length=0
    lastDialogueId = -1
    lastThanksKey = ''
    lastReminderKey = ''
    lastClosingKey = ''
    lastServeKey = ''
    lastPrepareKey = ''
    lastServedTotal = 0
    wasSpilled = false
    wasInspecting = false
    lastServeAt = -Infinity
    lastIdleAt = nowMs
    lastPraiseAt = -Infinity
  }

  async function emit(rawText: string, role: TtsRole, cacheable = false, utteranceId?:string, reminderKey?:string) {
    if (disposed) return
    const requestedEpoch = epoch
    const text = normalizeSpeechText(rawText).trim()
    if (!text) return
    const salt = provider.cacheSalt?.(activeGameId, role, activeEngine) ?? activeEngine
    const cacheKey = `${salt}:${role}:${text}`
    const cached = textCache.get(cacheKey)
    if (cached) {
      setCache(cacheKey, cached)
      if(requestedEpoch===epoch) options.onClip(storeClip(cached, role, text, utteranceId, reminderKey))
      return
    }
    if (inFlightKeys.has(cacheKey)) return
    inFlightKeys.add(cacheKey)
    activeRequests++
    const ac = new AbortController()
    const timer = setTimeout(() => ac.abort(), timeoutMs)
    if (typeof timer === 'object' && 'unref' in timer) timer.unref()
    try {
      const audio = await provider.synthesize(text, role, ac.signal, {
        engine: activeEngine,
        gameId: activeGameId,
        cacheable
      })
      if (!disposed && requestedEpoch===epoch && Buffer.isBuffer(audio) && audio.length > 0) {
        setCache(cacheKey, audio)
        options.onClip(storeClip(audio, role, text, utteranceId, reminderKey))
      }
    } catch (error) {
      // Fail-soft: kegagalan/timeout provider TTS tidak boleh mengganggu permainan
      options.onError?.(error instanceof Error ? error : new Error(String(error)),text,role)
    } finally {
      clearTimeout(timer)
      inFlightKeys.delete(cacheKey)
      activeRequests = Math.max(0, activeRequests - 1)
    }
  }

  async function inspect(snapshot: SessionSnapshot<ServerTtsState>, nowMs = Date.now()): Promise<void> {
    if (disposed) return
    if (snapshot.sessionId !== sessionId) {
      sessionId = snapshot.sessionId
      resetTracking(nowMs)
    }
    const state = snapshot.state
    const engine = state?.ttsEngine ?? 'neural-edge'
    if (snapshot.status !== 'running' || !state || !state.tts) {
      announcements.length=0
      if(snapshot.status!=='running') epoch++
      return
    }
    activeGameId = snapshot.gameId || 'warung-bakso'

    const announcement=announcements.shift()
    if(announcement){
      if(engine==='browser') options.onClip({id:randomUUID(),url:'',role:announcement.role,text:announcement.text,engine:'browser'})
      else await emit(announcement.text,announcement.role)
      return
    }
    if(engine==='browser') return
    activeEngine=engine

    const jobs: Promise<void>[] = []

    // Closing announcements (last-call & farewell) take priority over routine chatter.
    const cs = state.closingSpeech
    if (cs) {
      const cKey = cs.stage + '|' + cs.text
      if (cKey !== lastClosingKey) {
        lastClosingKey = cKey
        if (cs.stage === 'farewell') epoch++
        await emit(cs.text, 'chef')
        return
      }
    } else {
      lastClosingKey = ''
    }

    // S08 is time sensitive. Cancel queued synthesis and speak the displayed wording.
    const r=state.reminder
    if(r){
      const key=r.id+'|'+r.text
      if(key!==lastReminderKey){
        lastReminderKey=key
        epoch++
        await emit(state.director?r.text:formatReminder(r.username,variant++),'chef',false,undefined,key)
      }
      return
    }
    lastReminderKey=''

    // P1: Thanks (Gift / Follow / Like / Share)
    const t: ThanksBanner | undefined = state.thanks
    const thanksKey = t ? `${t.eventId ?? ''}|${t.kind}|${t.username}|${t.giftName ?? ''}|${t.count ?? 0}` : ''
    const dialogue=state.dialogue
    const dialogueReplacesThanks=Boolean(t && dialogue?.eventId && dialogue.eventId===t.eventId)
    if(t?.kind==='GIFT' && thanksKey!==lastThanksKey) epoch++
    if (t && thanksKey !== lastThanksKey) {
      lastThanksKey = thanksKey
      if(!dialogueReplacesThanks && (!state.director || t.kind==='GIFT')) jobs.push(emit(formatThanks(t, variant++), 'chef'))
    } else if (!t) {
      lastThanksKey = ''
    }

    if(dialogue && dialogue.id!==lastDialogueId && jobs.length===0 && (!state.thanks || dialogueReplacesThanks || (state.director && state.thanks.kind!=='GIFT'))){
      lastDialogueId=dialogue.id
      const duetEpoch=epoch
      jobs.push((async()=>{
        await emit(dialogue.text,'chef',false,snapshot.sessionId+'-'+dialogue.id)
        if(!dialogue.reply || duetEpoch!==epoch) return
        await new Promise<void>(resolve=>setTimeout(resolve,500))
        if(duetEpoch===epoch) await emit(dialogue.reply!,'customer')
      })())
    }

    if(state.director){await Promise.all(jobs);return}

    // P1: Meja tumpah mangkuk
    const spilled = Boolean(state.tables?.some(tbl => tbl.spilled))
    if (spilled && !wasSpilled) {
      jobs.push(emit(formatSpilled(variant++), 'chef'))
    }
    wasSpilled = spilled

    // P1: Cek meja bersih
    const inspecting = state.chef?.phase === 'inspect'
    if (inspecting && !wasInspecting) {
      jobs.push(emit(formatInspect(inspectVariant++), 'chef'))
    }
    wasInspecting = inspecting

    // P2: Sajian sukses, bukan pelanggan yang masih tertahan di RECEIVING.
    const customers = state.customers ?? []
    const shot = state.servingShot
    const target=shot?customers.find(c=>c.id===shot.customerId&&c.source===shot.source&&!isNpcEntry(c as {npc?:boolean;source?:string})):undefined
    const rec = shot?.kind === 'regular' ? target : undefined
    if(target&&shot?.phase==='prepare'&&jobs.length===0){
      const key=`${snapshot.sessionId}:prepare:${shot.id}`
      if(key!==lastPrepareKey){lastPrepareKey=key;jobs.push(emit(formatPreparationSpeech(target.username,target.variant),'chef',false,key))}
    }
    if (rec && (shot?.phase === 'handoff' || shot?.phase === undefined) && jobs.length === 0) {
      const served = state.servedTotal ?? 0
      const servedOrders = (state.scores ?? []).find(s => s.id === rec.id)?.servedOrders ?? 0
      const serveKey = `${snapshot.sessionId}:serve:${shot!.id}:${rec.id}:${served}:${servedOrders}`
      if (serveKey !== lastServeKey && nowMs - lastServeAt >= SERVE_COOLDOWN_MS) {
        lastServeKey = serveKey
        lastServeAt = nowMs
        const msg = formatServeSpeech(rec.username, rec.variant, servedOrders)
        jobs.push(emit(msg, 'chef', false, serveKey))
      }
    }

    // P3: Sahutan pelanggan (Gadis) saat servedTotal bertambah & antrean senggang
    const servedTotal = state.servedTotal ?? 0
    if (servedTotal > lastServedTotal) {
      const prevServed = lastServedTotal
      lastServedTotal = servedTotal
      if (prevServed >= 0 && jobs.length === 0 && activeRequests === 0 && nowMs - lastPraiseAt >= PRAISE_COOLDOWN_MS) {
        lastPraiseAt = nowMs
        jobs.push(emit(formatCustomerPraise(praiseVariant++), 'customer'))
      }
    } else if (servedTotal === 0) {
      lastServedTotal = 0
    }

    // P3: Ajakan hangat saat warung sepi
    const counterBusy = customers.some(c => c.phase === 'ORDERING' || c.phase === 'RECEIVING')
    if (!counterBusy && jobs.length === 0 && activeRequests === 0 && nowMs - lastIdleAt >= IDLE_COOLDOWN_MS) {
      lastIdleAt = nowMs
      jobs.push(emit(CHEF_CALLS[idleVariant++ % CHEF_CALLS.length], 'chef'))
    }

    if (jobs.length > 0) {
      lastIdleAt = nowMs
      await Promise.allSettled(jobs)
    }
  }

  function getClip(id: string): Buffer | undefined {
    return clipStore.get(id)
  }

  function reset() {
    clipStore.clear()
    resetTracking()
  }

  function dispose() {
    disposed = true
    clipStore.clear()
    textCache.clear()
    inFlightKeys.clear()
    announcements.length=0
  }

  function enqueue(text:string,role:TtsRole='chef'):boolean {
    if(disposed) return false
    const clean=normalizeSpeechText(text).trim()
    if(!clean) return false
    announcements.push({text:clean,role})
    if(announcements.length>8) announcements.shift()
    return true
  }

  return {inspect, enqueue, getClip, reset, dispose}
}
