import {appendFileSync, mkdirSync, statSync} from 'node:fs'
import {join} from 'node:path'

const MAX_TEXT_LENGTH = 200
const MAX_LOG_BYTES = 5 * 1024 * 1024
const STOPWORDS = new Set(['yang', 'dan', 'di', 'ke', 'dari', 'ini', 'itu', 'yg', 'nya', 'ya', 'dong', 'kak', 'bang', 'min'])

export type GiftEvalSummary = {
  giftId: string
  giftName: string
  count: number
  totalCoins: number
}

export type InteractionKind = 'LIKE' | 'FOLLOW' | 'SHARE' | 'JOIN'

export type InteractionEvalBucket = {
  events: number
  accepted: number
  count: number
}

export type InteractionEvalSummary = Record<InteractionKind, InteractionEvalBucket>

export type ChatEvalInsights = {
  gameId: string
  logging: boolean
  logPath: string
  totals: {accepted: number; other: number; active: number; total: number}
  interactions: InteractionEvalSummary
  topOtherTerms: {term: string; count: number}[]
  topAcceptedTerms: {term: string; count: number}[]
  topGifts: GiftEvalSummary[]
  v5?: {dialogueTotal:number;dialogueUnique:number;freshnessRate:number;giftUsers:number;activeUsers:number;repeatOrderUsers:number;dramaEnded:number;dramaResponded:number;meanOverload:number}
}

/** Menyamarkan @mention, merapikan spasi, dan memotong panjang teks agar bebas identitas penonton. */
export function sanitizeCommentText(raw: string): string {
  const cleaned = raw
    .replace(/@[a-zA-Z0-9_.]+/g, '@penonton')
    .replace(/\s+/g, ' ')
    .trim()
  return cleaned.length > MAX_TEXT_LENGTH ? cleaned.slice(0, MAX_TEXT_LENGTH) : cleaned
}

function addTerms(bucket: Map<string, number>, text: string): void {
  const words = text
    .toLowerCase()
    .replace(/@penonton/g, ' ')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(w => w.length >= 2 && !STOPWORDS.has(w))
  for (const w of words) {
    bucket.set(w, (bucket.get(w) ?? 0) + 1)
  }
}

function topTerms(bucket: Map<string, number>, limit = 15): {term: string; count: number}[] {
  return [...bucket.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([term, count]) => ({term, count}))
}

/** Mencatat agregat kata kunci komentar & gift secara anonim dan opsional menulis JSONL lokal. */
export function createChatEvaluator({
  gameId,
  logsDir,
  enabled = false
}: {
  gameId: string
  logsDir: string
  enabled?: boolean
}) {
  let logging = enabled
  let totals = {accepted: 0, other: 0, active: 0, total: 0}
  const interactions: InteractionEvalSummary = {
    LIKE: {events: 0, accepted: 0, count: 0},
    FOLLOW: {events: 0, accepted: 0, count: 0},
    SHARE: {events: 0, accepted: 0, count: 0},
    JOIN: {events: 0, accepted: 0, count: 0}
  }
  const otherTerms = new Map<string, number>()
  const acceptedTerms = new Map<string, number>()
  const giftBucket = new Map<string, GiftEvalSummary>()
  const v5Lines=new Set<string>()
  const v5Users=new Set<string>()
  const v5Gifters=new Set<string>()
  const v5Orders=new Map<string,number>()
  let v5DialogueTotal=0,v5OverloadSum=0,v5OverloadSamples=0,v5DramaEnded=0,v5DramaResponded=0
  const safeId = gameId.replace(/[^a-z0-9-]/gi, '') || 'default'
  const logFile = join(logsDir, `chat-eval-${safeId}.jsonl`)
  const speechFile = join(logsDir, `speech-eval-${safeId}.jsonl`)
  const animFile = join(logsDir, `anim-eval-${safeId}.jsonl`)

  function appendJsonl(payload: Record<string, unknown>) {
    if (!logging) return
    try {
      mkdirSync(logsDir, {recursive: true})
      if (statSync(logFile, {throwIfNoEntry: false})?.size && statSync(logFile).size >= MAX_LOG_BYTES) return
      appendFileSync(logFile, JSON.stringify(payload) + '\n', 'utf8')
    } catch {
      // Fail-soft agar error I/O lokal tidak mengganggu siaran
    }
  }

  function record(entry: {sessionId?: string; mode: 'simulator' | 'tikfinity'; outcome: string; text: string}): void {
    const text = sanitizeCommentText(entry.text)
    if (!text) return
    totals.total++
    if (entry.outcome === 'accepted') {
      totals.accepted++
      addTerms(acceptedTerms, text)
    } else if (entry.outcome === 'active') {
      totals.active++
    } else if (entry.outcome === 'other') {
      totals.other++
      addTerms(otherTerms, text)
    }
    appendJsonl({
      ts: new Date().toISOString(),
      ...(entry.sessionId ? {sessionId: entry.sessionId} : {}),
      gameId: safeId,
      mode: entry.mode,
      outcome: entry.outcome,
      text
    })
  }

  /** S19: Mencatat metadata gift secara 100% anonim (tanpa username/userId) untuk pemetaan gift LIVE nyata. */
  function recordGift(entry: {
    sessionId?: string
    mode: 'simulator' | 'tikfinity'
    outcome: string
    giftId?: string
    giftName?: string
    count?: number
    coins?: number
  }): void {
    const giftId = sanitizeCommentText(String(entry.giftId ?? '')).slice(0, 64)
    const giftName = sanitizeCommentText(String(entry.giftName ?? '')).slice(0, 64)
    if (!giftId && !giftName) return
    const count = typeof entry.count === 'number' && Number.isFinite(entry.count) && entry.count > 0 ? Math.trunc(entry.count) : 1
    const coins = typeof entry.coins === 'number' && Number.isFinite(entry.coins) && entry.coins >= 0 ? Math.trunc(entry.coins) : 0
    const key = `${giftId || 'id'}|${giftName.toLowerCase()}`
    const prev = giftBucket.get(key)
    if (prev) {
      prev.count += count
      prev.totalCoins += coins
    } else {
      giftBucket.set(key, {giftId: giftId || '-', giftName: giftName || giftId || 'Gift', count, totalCoins: coins})
    }
    appendJsonl({
      ts: new Date().toISOString(),
      ...(entry.sessionId ? {sessionId: entry.sessionId} : {}),
      kind: 'gift',
      gameId: safeId,
      mode: entry.mode,
      outcome: entry.outcome,
      giftId: giftId || '-',
      giftName: giftName || giftId || 'Gift',
      count,
      coins
    })
  }

  /** Mencatat event interaksi sosial (LIKE/FOLLOW/SHARE/JOIN) secara 100% anonim lintas semua game. */
  function recordInteraction(entry: {
    sessionId?: string
    mode: 'simulator' | 'tikfinity'
    type: InteractionKind
    outcome: string
    count?: number
  }): void {
    const bucket = interactions[entry.type]
    if (!bucket) return
    const count =
      typeof entry.count === 'number' && Number.isFinite(entry.count) && entry.count > 0
        ? Math.trunc(entry.count)
        : 1
    bucket.events += 1
    if (entry.outcome === 'accepted') bucket.accepted += 1
    bucket.count += count
    appendJsonl({
      ts: new Date().toISOString(),
      ...(entry.sessionId ? {sessionId: entry.sessionId} : {}),
      kind: 'interaction',
      gameId: safeId,
      mode: entry.mode,
      type: entry.type,
      outcome: entry.outcome,
      count
    })
  }

  return {
    record,
    recordGift,
    recordInteraction,
    recordAnim(input:{sessionId:string;mode:'simulator'|'tikfinity';animId:string;cameraMode:string}){
      if(!logging) return
      const row={ts:new Date().toISOString(),gameId:safeId,sessionId:input.sessionId,mode:input.mode,animId:input.animId,cameraMode:input.cameraMode}
      try {
        mkdirSync(logsDir,{recursive:true})
        const line=JSON.stringify(row)+'\n'
        if((statSync(animFile,{throwIfNoEntry:false})?.size??0)+Buffer.byteLength(line)>MAX_LOG_BYTES) return
        appendFileSync(animFile,line,'utf8')
      } catch { /* Logging never interrupts the live session. */ }
    },
    recordSpeech(input:{sessionId?:string;stage:'selected'|'shown'|'clip_ready'|'playback_started'|'playback_finished'|'playback_failed';mode:'simulator'|'tikfinity';role:'chef'|'customer';text:string;category?:string;utteranceId?:string;intent?:string;context?:string;reason?:string}){
      if(!logging) return
      const text=sanitizeCommentText(input.text)
      if(!text) return
      const row={ts:new Date().toISOString(),...(input.sessionId?{sessionId:input.sessionId}:{}),gameId:safeId,mode:input.mode,stage:input.stage,role:input.role,text,
        ...(input.category?{category:input.category}:{}),
        ...(input.utteranceId?{utterance_id:input.utteranceId}:{}),
        ...(input.intent?{intent:input.intent}:{}),...(input.context?{context:input.context}:{}),...(input.reason?{reason:input.reason}:{})}
      try {
        mkdirSync(logsDir,{recursive:true})
        const line=JSON.stringify(row)+'\n'
        if((statSync(speechFile,{throwIfNoEntry:false})?.size??0)+Buffer.byteLength(line)>MAX_LOG_BYTES) return
        appendFileSync(speechFile,line,'utf8')
      } catch { /* Logging never interrupts the live session. */ }
    },
    resetV5(){
      v5Lines.clear();v5Users.clear();v5Gifters.clear();v5Orders.clear()
      v5DialogueTotal=0;v5OverloadSum=0;v5OverloadSamples=0;v5DramaEnded=0;v5DramaResponded=0
    },
    /** ID penonton hanya dipakai dalam memori untuk agregat; tidak masuk log JSONL. */
    recordV5(input:{userId?:string;kind:'dialogue'|'gift'|'order'|'active'|'overload'|'drama-end';text?:string;overload?:number;responded?:boolean}){
      if(input.userId) v5Users.add(input.userId)
      if(input.kind==='dialogue' && input.text){v5DialogueTotal++;v5Lines.add(input.text)}
      if(input.kind==='gift' && input.userId) v5Gifters.add(input.userId)
      if(input.kind==='order' && input.userId) v5Orders.set(input.userId,(v5Orders.get(input.userId)??0)+1)
      if(input.kind==='overload' && typeof input.overload==='number'){v5OverloadSum+=input.overload;v5OverloadSamples++}
      if(input.kind==='drama-end'){v5DramaEnded++;if(input.responded) v5DramaResponded++}
    },
    setLogging(next: boolean) {
      logging = next
    },
    insights(): ChatEvalInsights {
      const topGifts = [...giftBucket.values()]
        .sort((a, b) => b.totalCoins - a.totalCoins || b.count - a.count || a.giftName.localeCompare(b.giftName))
        .slice(0, 20)
        .map(g => ({...g}))
      return {
        gameId: safeId,
        logging,
        logPath: `logs/chat-eval-${safeId}.jsonl`,
        totals: {...totals},
        interactions: {
          LIKE: {...interactions.LIKE},
          FOLLOW: {...interactions.FOLLOW},
          SHARE: {...interactions.SHARE},
          JOIN: {...interactions.JOIN}
        },
        topOtherTerms: topTerms(otherTerms),
        topAcceptedTerms: topTerms(acceptedTerms),
        topGifts,
        v5:{dialogueTotal:v5DialogueTotal,dialogueUnique:v5Lines.size,freshnessRate:v5DialogueTotal?v5Lines.size/v5DialogueTotal:0,
          giftUsers:v5Gifters.size,activeUsers:v5Users.size,repeatOrderUsers:[...v5Orders.values()].filter(n=>n>=2).length,
          dramaEnded:v5DramaEnded,dramaResponded:v5DramaResponded,meanOverload:v5OverloadSamples?v5OverloadSum/v5OverloadSamples:0}
      }
    }
  }
}

/** Memformat ringkasan evaluasi global (chat, interaksi sosial, dan top gift) untuk perintah terminal `eval`. */
export function formatEvalSummary(info: ChatEvalInsights): string[] {
  const topOther = info.topOtherTerms.slice(0, 8).map(t => `${t.term}(${t.count})`).join(', ') || 'belum ada'
  const topGift = info.topGifts.slice(0, 5).map(g => `${g.giftName}(${g.count}x/${g.totalCoins} koin)`).join(', ') || 'belum ada'
  const i = info.interactions
  return [
    `[Eval Global] Game: ${info.gameId} | Log JSONL: ${info.logging ? 'aktif' : 'mati'} (${info.logPath})`,
    `              Chat: Total ${info.totals.total} | Diterima ${info.totals.accepted} | Bukan perintah ${info.totals.other}`,
    `              Interaksi: Like ${i.LIKE.count} (${i.LIKE.events}x) | Follow ${i.FOLLOW.count} | Share ${i.SHARE.count} | Join ${i.JOIN.count}`,
    `              Top gift: ${topGift}`,
    `              Top bukan perintah: ${topOther}`
  ]
}
