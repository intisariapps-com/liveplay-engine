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

export type ChatEvalInsights = {
  logging: boolean
  logPath: string
  totals: {accepted: number; other: number; active: number; total: number}
  topOtherTerms: {term: string; count: number}[]
  topAcceptedTerms: {term: string; count: number}[]
  topGifts: GiftEvalSummary[]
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
  const otherTerms = new Map<string, number>()
  const acceptedTerms = new Map<string, number>()
  const giftBucket = new Map<string, GiftEvalSummary>()
  const safeId = gameId.replace(/[^a-z0-9-]/gi, '') || 'default'
  const logFile = join(logsDir, `chat-eval-${safeId}.jsonl`)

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

  function record(entry: {mode: 'simulator' | 'tikfinity'; outcome: string; text: string}): void {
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
      gameId: safeId,
      mode: entry.mode,
      outcome: entry.outcome,
      text
    })
  }

  /** S19: Mencatat metadata gift secara 100% anonim (tanpa username/userId) untuk pemetaan gift LIVE nyata. */
  function recordGift(entry: {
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

  return {
    record,
    recordGift,
    setLogging(next: boolean) {
      logging = next
    },
    insights(): ChatEvalInsights {
      const topGifts = [...giftBucket.values()]
        .sort((a, b) => b.totalCoins - a.totalCoins || b.count - a.count || a.giftName.localeCompare(b.giftName))
        .slice(0, 20)
        .map(g => ({...g}))
      return {
        logging,
        logPath: `logs/chat-eval-${safeId}.jsonl`,
        totals: {...totals},
        topOtherTerms: topTerms(otherTerms),
        topAcceptedTerms: topTerms(acceptedTerms),
        topGifts
      }
    }
  }
}
