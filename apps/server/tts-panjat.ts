import {randomUUID} from 'node:crypto'
import type {PanjatSnapshot} from '../../packages/client/panjat-pinang.ts'
import {
  formatPanjatCliffhanger,
  formatPanjatCrowdReaction,
  formatPanjatFailSplash,
  formatPanjatGiftCallout,
  formatPanjatIdleCall,
  panjatIdleDelayMs,
  formatPanjatQueueVoiceCue,
  formatPanjatSultanCoup,
  formatPanjatWinSummit,
  normalizePanjatSpeech
} from '../../games/panjat-pinang/phrases.ts'
import type {PanjatDialogueCategory, PanjatDialogueStore} from '../../games/panjat-pinang/dialogue-store.ts'
import type {ServerTtsOptions, TtsClip, TtsProvider, TtsRole} from './tts.ts'

export type PanjatServerTtsOptions = ServerTtsOptions & {
  dialogueStore?: PanjatDialogueStore
}

const MAX_CACHE_ENTRIES = 64
const MAX_CLIPS = 32
const P1_COOLDOWN_MS = 2200
const GIFT_COOLDOWN_MS = 3200
const CLIFF_COOLDOWN_MS = 4500
const QUEUE_CUE_COOLDOWN_MS = 8500
const CROWD_COOLDOWN_MS = 10000
const OPTIONAL_SPEECH_LIMIT = 8

/**
 * Inspektor Server Neural TTS khusus Panjat Pinang 3D (v3.1.0):
 * - Priority Queue: P1 (Jatuh Nyebur, Juara Puncak, Kudeta Sultan) > P2 (Cliffhanger, Gift/Burst) > P3 (Sahutan Warga, Ajakan Sepi).
 * - Cooldown per kategori anti-spam saat FYP + LRU cache + fail-soft saat provider gagal/timeout.
 */
export function createPanjatServerTts(provider: TtsProvider, options: PanjatServerTtsOptions) {
  const timeoutMs = options.timeoutMs ?? 10000
  const dialogueStore = options.dialogueStore
  const textCache = new Map<string, Buffer>()
  const clipStore = new Map<string, Buffer>()
  const inFlightKeys = new Set<string>()
  let activeRequests = 0
  let disposed = false

  let sessionId = ''
  let activeScope = ''
  let audioContext = ''
  let generation = 0
  let lastSpecial = ''
  let prevRunState = ''
  let prevCoupId = ''
  let prevGiftId = ''
  let prevQueueCueId = ''
  let prevJoinSeq = 0
  let wasCliff = false
  let wasTurnWarn = false
  let introSpoken = false
  let lastP1At = -Infinity
  let lastGiftAt = -Infinity
  let lastQueueCueAt = -Infinity
  let lastCliffAt = -Infinity
  let lastCrowdAt = -Infinity
  let lastIdleAt = -Infinity
  let recentSpeech: number[] = []
  let variant = 0
  let activeEngine: 'neural-edge' | 'azure-tts' = 'neural-edge'

  function setCache(cacheKey: string, audio: Buffer) {
    if (textCache.has(cacheKey)) textCache.delete(cacheKey)
    textCache.set(cacheKey, audio)
    if (textCache.size > MAX_CACHE_ENTRIES) {
      const oldest = textCache.keys().next().value
      if (oldest !== undefined) textCache.delete(oldest)
    }
  }

  function storeClip(audio: Buffer, role: TtsRole, text: string, meta?: {category?: string; entryId?: string}): TtsClip {
    const id = randomUUID()
    clipStore.set(id, audio)
    if (clipStore.size > MAX_CLIPS) {
      const oldest = clipStore.keys().next().value
      if (oldest !== undefined) clipStore.delete(oldest)
    }
    return {
      id,
      url: `/tts/${id}.mp3`,
      role,
      text,
      ...(meta?.category ? {category: meta.category} : {}),
      ...(meta?.entryId && sessionId ? {utteranceId: `${sessionId}-${meta.entryId}`} : {})
    }
  }

  function resetTracking(nowMs = -Infinity) {
    prevRunState = ''
    prevCoupId = ''
    prevGiftId = ''
    prevQueueCueId = ''
    prevJoinSeq = 0
    wasCliff = false
    wasTurnWarn = false
    introSpoken = false
    lastP1At = -Infinity
    lastGiftAt = -Infinity
    lastQueueCueAt = -Infinity
    lastCliffAt = -Infinity
    lastCrowdAt = -Infinity
    lastIdleAt = nowMs
    recentSpeech = []
  }

  async function emit(rawText: string, role: TtsRole, cacheable = false, meta?: {category?: string; entryId?: string}) {
    if (disposed) return
    const requestedScope = activeScope
    const requestedGeneration = generation
    const text = normalizePanjatSpeech(rawText).trim()
    if (!text) return
    const salt = provider.cacheSalt?.('panjat-pinang', role, activeEngine) ?? activeEngine
    const cacheKey = `pp:${salt}:${role}:${text}`
    const cached = textCache.get(cacheKey)
    if (cached) {
      setCache(cacheKey, cached)
      options.onClip({...storeClip(cached, role, text, meta), panjatScope: requestedScope})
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
        gameId: 'panjat-pinang',
        cacheable
      })
      if (!disposed && requestedScope === activeScope && requestedGeneration === generation && Buffer.isBuffer(audio) && audio.length > 0) {
        setCache(cacheKey, audio)
        options.onClip({...storeClip(audio, role, text, meta), panjatScope: requestedScope})
      }
    } catch {
      // Fail-soft: kegagalan/timeout provider TTS tidak boleh mengganggu permainan
    } finally {
      clearTimeout(timer)
      inFlightKeys.delete(cacheKey)
      activeRequests = Math.max(0, activeRequests - 1)
    }
  }

  function pickDbOr(
    cat: PanjatDialogueCategory,
    slots: Record<string, string | number | undefined>,
    tone: 'heboh' | 'santai' | 'kompor',
    fallback: string
  ): {text: string; category: string; entryId?: string} {
    const row = dialogueStore?.pick(cat, slots, tone)
    return row ? {text: row.text, category: row.category, entryId: row.id} : {text: fallback, category: cat}
  }

  async function inspect(snapshot: PanjatSnapshot, nowMs = Date.now()): Promise<void> {
    if (disposed) return
    if (snapshot.sessionId !== sessionId) {
      sessionId = snapshot.sessionId
      resetTracking(nowMs)
    }
    const st = snapshot.state
    const audio = st?.audio
    const engine = audio?.ttsEngine ?? 'neural-edge'
    const c = st?.sessionControl
    activeScope = c ? `${snapshot.sessionId}:${c.id}:${c.phase}:${c.reading?.id ?? 0}` : ''
    const nextContext = `${activeScope}:${snapshot.status}:${audio?.tts}:${engine}:${st?.interaction?.mcEnabled}:${st?.liveSession?.phase}`
    if (audioContext !== nextContext) {generation++; audioContext = nextContext}
    if (snapshot.status === 'running' && st && audio?.tts && st.liveSession?.phase !== 'closed' && st.interaction?.mcEnabled !== false && c && c.phase !== 'idle') {
      const specialKey = activeScope
      if (specialKey !== lastSpecial) {
        lastSpecial = specialKey
        const category = c.phase === 'calling' ? 'MC_CALL' : c.phase === 'break-comments' ? 'MC_BREAK_COMMENTS'
          : c.phase === 'break-reading' && c.reading ? 'MC_READ_COMMENT'
          : c.phase === 'break-reading' || c.phase === 'break-tap' ? 'MC_BREAK' : null
        const row = category ? dialogueStore?.pick(category, {username: c.reading?.username ?? c.username, comment: c.reading?.text, target: c.target}, st.interaction?.mcStyle ?? 'heboh') : null
        if (row) {
          if (engine === 'browser') options.onClip({id: randomUUID(), url: '', text: row.text, role: 'chef', engine: 'browser', panjatScope: activeScope, category: row.category, utteranceId: `${snapshot.sessionId}-${row.id}`})
          else {activeEngine = engine; await emit(row.text, 'chef', false, {category: row.category, entryId: row.id})}
        }
      }
      return
    }
    if (snapshot.status !== 'running' || !st || st.liveSession?.phase === 'closed' || !audio?.tts || engine === 'browser' || st.interaction?.mcEnabled === false) {
      return
    }
    activeEngine = engine

    const jobs: Promise<void>[] = []
    const mcStyle = st.interaction?.mcStyle ?? 'heboh'
    recentSpeech = recentSpeech.filter(at => nowMs - at < 60000)
    const optionalSpeechAvailable = () => recentSpeech.length + jobs.length < OPTIONAL_SPEECH_LIMIT
    const hasRealClimber = Boolean(st.climber && !st.climber.id.startsWith('demo-'))
    const idleMs = panjatIdleDelayMs(st.interaction?.idleCallSec ?? 12, hasRealClimber)
    const queueCueMs = st.interaction?.queueCueCooldownSec && st.interaction.queueCueCooldownSec !== 8
      ? Math.max(5, Math.min(60, st.interaction.queueCueCooldownSec)) * 1000
      : QUEUE_CUE_COOLDOWN_MS

    // P1: Penjelasan alur permainan otomatis 1x pada 15 detik pertama sesi baru (`MC_INTRO_RULES`)
    if (!introSpoken && st.runState === 'CLIMBING' && !st.activeGift && !st.queueVoiceCue && !st.hype?.crownCoup && (st.liveSession?.elapsedSec ?? 0) <= 15) {
      introSpoken = true
      const line = pickDbOr('MC_INTRO_RULES', {}, mcStyle, 'Selamat datang di Lomba Panjat Pinang tujuh belasan! Ketik PINANG buat antre memanjat, tap layar atau ketik NAIK buat bantu dorong sampai puncak lima belas meter!')
      jobs.push(emit(line.text, 'chef', false, line))
    }

    // P1: Peringatan 15 detik terakhir batas giliran
    if (st.interaction?.turnWarningTts !== false && st.runState === 'CLIMBING' && st.turnUrgency === 'warning' && !wasTurnWarn && st.climber) {
      wasTurnWarn = true
      const line = pickDbOr('MC_FOMO_15S', {climber: st.climber.username}, mcStyle, `15 detik terakhir buat ${st.climber.username}! Ayo ketik NAIK atau kirim gift sebelum waktu habis!`)
      jobs.push(emit(line.text, 'chef', false, line))
    } else if (st.runState !== 'CLIMBING' || st.turnUrgency === 'normal') {
      wasTurnWarn = false
    }

    if (st.runState === 'FAIL_SPLASH' && prevRunState !== 'FAIL_SPLASH') {
      const isDemoBot = Boolean(st.climber?.id?.startsWith('demo-'))
      const failCooldown = isDemoBot ? 25000 : P1_COOLDOWN_MS
      if (nowMs - lastP1At >= failCooldown) {
        lastP1At = nowMs
        const climber = st.lastOutcome?.climber ?? st.climber?.username ?? 'Pemanjat'
        const line = pickDbOr('MC_FAIL', {climber, by: st.lastOutcome?.by ?? 'oli tiang'}, mcStyle, formatPanjatFailSplash(climber, st.lastOutcome?.by, variant++))
        jobs.push(emit(line.text, 'chef', false, line))
        if (!isDemoBot && optionalSpeechAvailable() && nowMs - lastCrowdAt >= CROWD_COOLDOWN_MS) {
          lastCrowdAt = nowMs
          const w = pickDbOr('WARGA_SORAK', {climber}, mcStyle, formatPanjatCrowdReaction('fail', variant++))
          jobs.push(emit(w.text, 'customer', false, w))
        }
      }
    } else if (st.runState === 'WIN_SUMMIT' && prevRunState !== 'WIN_SUMMIT') {
      if (nowMs - lastP1At >= P1_COOLDOWN_MS) {
        lastP1At = nowMs
        const climber = st.lastOutcome?.climber ?? st.climber?.username ?? 'Pemanjat'
        const line = pickDbOr('MC_WIN', {climber, prize: st.lastOutcome?.prize ?? 'hadiah puncak'}, mcStyle, formatPanjatWinSummit(climber, st.lastOutcome?.prize, variant++))
        jobs.push(emit(line.text, 'chef', false, line))
        if (optionalSpeechAvailable() && nowMs - lastCrowdAt >= CROWD_COOLDOWN_MS) {
          lastCrowdAt = nowMs
          const w = pickDbOr('WARGA_SORAK', {climber}, mcStyle, formatPanjatCrowdReaction('win', variant++))
          jobs.push(emit(w.text, 'customer', false, w))
        }
      }
    }
    prevRunState = st.runState

    // P1: Kudeta Takhta Sultan Pinang #1
    const coup = st.hype?.crownCoup
    if (coup && coup.eventId !== prevCoupId) {
      prevCoupId = coup.eventId
      if (jobs.length === 0 && nowMs - lastP1At >= P1_COOLDOWN_MS) {
        lastP1At = nowMs
        const line = pickDbOr('MC_VIP_WELCOME', {username: coup.username}, mcStyle, formatPanjatSultanCoup(coup.username, coup.prevLeader, variant++))
        jobs.push(emit(line.text, 'chef', false, line))
      }
    }

    // P2: Cliffhanger 1 tangan
    const cliff = Boolean(st.cliffhanger?.active)
    if (cliff && !wasCliff && jobs.length === 0 && nowMs - lastCliffAt >= CLIFF_COOLDOWN_MS) {
      lastCliffAt = nowMs
      const line = pickDbOr('MC_CLIFFHANGER', {climber: st.climber?.username ?? 'Pemanjat'}, mcStyle, formatPanjatCliffhanger(st.climber?.username ?? 'Pemanjat', variant++))
      jobs.push(emit(line.text, 'chef', false, line))
    }
    wasCliff = cliff

    // P0: Gift besar / Signature Bypass / Ledakan Level Tangki (SQLite GIFT_CALLOUT S32-03)
    const gift = st.activeGift
    if (gift && gift.eventId !== prevGiftId) {
      prevGiftId = gift.eventId
      const notable = gift.eventId.startsWith('pp-hype-') || ['corgi', 'donat', 'cabai', 'topi', 'petir', 'galaxy', 'moneygun'].includes(gift.key)
      if (notable && jobs.length === 0 && nowMs - lastGiftAt >= GIFT_COOLDOWN_MS) {
        lastGiftAt = nowMs
        const line = pickDbOr(
          'GIFT_CALLOUT',
          {username: gift.username, gift: gift.giftName},
          mcStyle,
          formatPanjatGiftCallout(gift.username, gift.giftName, gift.key, variant++)
        )
        jobs.push(emit(line.text, 'chef', false, line))
      }
    }

    // P1: Sapaan penonton masuk (JOIN_NEW / JOIN_RETURNING dari SQLite S32-01, mengalahkan P2 & P3)
    const joinCue = st.lastJoinCue
    if (joinCue && joinCue.seq > prevJoinSeq) {
      prevJoinSeq = joinCue.seq
      if (jobs.length === 0 && !gift && st.interaction?.joinEnabled !== false) {
        const joinCat: PanjatDialogueCategory = joinCue.kind === 'returning' ? 'JOIN_RETURNING' : 'JOIN_NEW'
        const line = pickDbOr(
          joinCat,
          {username: joinCue.username},
          mcStyle,
          joinCue.kind === 'returning'
            ? `Wah ${joinCue.username} balik lagi meramaikan lomba panjat pinang!`
            : `Selamat datang ${joinCue.username} di arena tujuh belasan! Boleh ketik PINANG buat ikut antre!`
        )
        jobs.push(emit(line.text, 'chef', false, line))
      }
    }

    // P2: Soft-gift antre ke-2+, spam antre, & apresiasi (berbasis SQLite S27 LRU)
    const qCue = st.queueVoiceCue
    if (qCue && qCue.eventId !== prevQueueCueId) {
      prevQueueCueId = qCue.eventId
      if (jobs.length === 0 && nowMs - lastQueueCueAt >= queueCueMs) {
        lastQueueCueAt = nowMs
        const cueCat: PanjatDialogueCategory = qCue.kind === 'soft-gift-2nd'
          ? 'QUEUE_CUE_2ND'
          : qCue.kind === 'soft-gift-3rd'
            ? 'QUEUE_CUE_3RD'
            : 'QUEUE_CUE_DUP'
        const line = pickDbOr(
          cueCat,
          {username: qCue.username, attempt: Math.max(2, qCue.attempt)},
          mcStyle,
          formatPanjatQueueVoiceCue(qCue.kind, qCue.username, qCue.attempt, variant++)
        )
        jobs.push(emit(line.text, 'chef', false, line))
      }
    }

    // P3: Context-Aware Moderator Fokus Pemanjat (70% fokus pemanjat aktif {climber}, 30% rotasi SOFT_CTA umum)
    if (jobs.length === 0 && optionalSpeechAvailable() && activeRequests === 0 && !gift && st.runState === 'CLIMBING' && nowMs - lastIdleAt >= idleMs) {
      lastIdleAt = nowMs
      const activeClimber = hasRealClimber ? st.climber?.username : undefined
      const topVip = st.queue.find(q => q.vip)?.username
      const cycle = variant++
      let cat: PanjatDialogueCategory = 'SOFT_CTA'
      if (activeClimber && cycle % 3 !== 2) {
        if (st.heightM >= 10) cat = 'MC_CLIMB_NEAR'
        else if (st.oilLevel >= 30) cat = 'MC_CLIMB_OIL'
        else if (topVip && cycle % 2 === 1) cat = 'MC_CLIMB_RIVAL'
        else cat = 'MC_CLIMB'
      }
      const line = pickDbOr(
        cat,
        {climber: activeClimber ?? 'Pemanjat', height: st.heightM.toFixed(1), oil: st.oilLevel, vipName: topVip},
        mcStyle,
        formatPanjatIdleCall(cycle)
      )
      jobs.push(emit(line.text, 'chef', false, line))
    }

    if (jobs.length > 0) {
      lastIdleAt = nowMs
      recentSpeech.push(...jobs.map(() => nowMs))
      await Promise.allSettled(jobs)
    }
  }

  async function synthesizeQaClip(
    rawText: string,
    meta: {qaQuestion: string; qaUsername: string; qaIndex: number; qaTotal: number}
  ): Promise<TtsClip | null> {
    if (disposed) return null
    const text = normalizePanjatSpeech(rawText).trim()
    if (!text) return null
    const requestedSessionId = sessionId
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), timeoutMs)
    if (typeof timer === 'object' && 'unref' in timer) timer.unref()
    try {
      const audio = await provider.synthesize(text, 'chef', ctrl.signal, {
        engine: activeEngine,
        gameId: 'panjat-pinang',
        cacheable: false
      })
      if (disposed || (requestedSessionId && requestedSessionId !== sessionId)) return null
      return {
        ...storeClip(audio, 'chef', text, {category: 'MC_QA'}),
        ...meta
      }
    } catch {
      return null
    } finally {
      clearTimeout(timer)
    }
  }

  async function emitLocalEntertain(tone: 'heboh' | 'santai' | 'kompor' = 'heboh'): Promise<boolean> {
    if (disposed || !dialogueStore) return false
    const row = dialogueStore.pick('MC_ENTERTAIN_IDLE', {}, tone)
    if (!row) return false
    await emit(row.text, 'chef', false, {category: row.category, entryId: row.id})
    return true
  }

  return {
    inspect,
    synthesizeQaClip,
    emitLocalEntertain,
    getClip: (id: string) => clipStore.get(id),
    reset() {
      clipStore.clear()
      activeScope = ''
      generation++
      lastSpecial = ''
      resetTracking()
    },
    dispose() {
      activeScope = ''
      generation++
      disposed = true
      clipStore.clear()
      textCache.clear()
      inFlightKeys.clear()
    }
  }
}
