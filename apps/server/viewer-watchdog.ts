import {isFypSafeText} from '../../packages/game-sdk/anti-static.ts'

export type LowViewerStage = {
  afterMinutes: number
  minViewers: number
  enabled: boolean
}

export type LowViewerEndAction = 'next-after-rest' | 'stop-cycle'

export type LowViewerPolicy = {
  enabled: boolean
  stages: [LowViewerStage, LowViewerStage, LowViewerStage]
  staleGraceSec?: number
  recoveryHoldSec?: number
  onEndAction: LowViewerEndAction
  lowViewerRestMinutes?: number
}

export type WatchdogStateKind =
  | 'idle'
  | 'monitoring'
  | 'data_stale'
  | 'warn_1'
  | 'warn_2'
  | 'ending'
  | 'recovered'

export type WatchdogStatus = {
  enabled: boolean
  state: WatchdogStateKind
  currentViewers: number | null
  lastViewerAt: number | null
  elapsedMinutes: number
  firedStages: number[]
  detail: string
}

export type WatchdogAction =
  | {kind: 'tts'; stage: 1 | 2; text: string}
  | {kind: 'end'; stage: 3; text: string}

export const WATCHDOG_TTS_BANKS: Record<1 | 2 | 3, readonly string[]> = {
  1: [
    'Halo teman-teman yang baru mampir! Yuk bantu tap-tap layar dan bagikan siaran ini ke teman biar arena makin ramai dan seru!',
    'Suasana masih hangat nih! Boleh banget bantu tap-tap layar sama share ke kawan ya, lalu ketik perintah di chat supaya makin rame!',
    'Yuk kita ramaikan bareng! Bantu tap-tap layar, share siaran ini ke teman, dan langsung ketik di komentar ya!',
    'Halo sobat LIVE! Jangan lupa tap-tap layar dan bagikan ke teman biar makin banyak yang ikut main bareng di sini!',
    'Ayo sobat yang lagi nonton santai, bantu tap-tap layar dan share ya biar makin meriah suasananya!'
  ],
  2: [
    'Yuk dorongan terakhir teman-teman! Bantu tap-tap layar dan share ke teman sekarang ya, kalau masih sepi sebentar lagi kita istirahat sejenak.',
    'Masih ada waktu buat bikin arena ini pecah! Yuk bantu share dan ketik di chat ya, nanti kalau masih santai kita rehat dulu sebentar.',
    'Teman-teman yang masih standby, yuk bantu tap-tap layar sama bagikan siaran ini ya! Kalau masih sepi, sebentar lagi sesi ini kita istirahatkan dulu.',
    'Ayo gas ramaikan di menit-menit terakhir ini! Bantu share ke teman dan ketik di komentar ya sebelum sesi kita jeda sejenak.',
    'Terima kasih yang masih setia nonton! Yuk bantu share dan tap-tap layar sekali lagi ya, sebentar lagi kita lihat apakah lanjut atau istirahat dulu.'
  ],
  3: [
    'Terima kasih banyak teman-teman yang sudah menemani sesi ini! Jangan lupa follow dan bagikan akun ini ya, kita istirahat sebentar dan ketemu lagi di sesi berikutnya!',
    'Sesi kali ini kita cukupkan dulu ya teman-teman supaya bisa siap lebih seru lagi nanti. Terima kasih sudah mampir, jangan lupa follow dan share!',
    'Makasih banyak buat semua yang sudah hadir dan ikut meramaikan! Kita pamit rehat sejenak dulu ya, sampai jumpa di siaran berikutnya!',
    'Oke teman-teman, kita tutup dulu sesi kali ini dengan manis. Terima kasih sudah nonton, jangan lupa follow biar tidak ketinggalan sesi selanjutnya!',
    'Waktunya istirahat sejenak ya sobat! Terima kasih sudah menemani sampai akhir, bantu follow dan share, sampai ketemu lagi sebentar lagi!'
  ]
}

export function defaultLowViewerPolicy(preset: '5-10-15' | '10-20-30' | '15-30-45' = '10-20-30'): LowViewerPolicy {
  const mins = preset === '5-10-15' ? [5, 10, 15] : preset === '15-30-45' ? [15, 30, 45] : [10, 20, 30]
  return {
    enabled: false,
    stages: [
      {afterMinutes: mins[0], minViewers: 5, enabled: true},
      {afterMinutes: mins[1], minViewers: 8, enabled: true},
      {afterMinutes: mins[2], minViewers: 10, enabled: true}
    ],
    staleGraceSec: 120,
    recoveryHoldSec: 60,
    onEndAction: 'next-after-rest'
  }
}

function isValidStage(value: unknown): value is LowViewerStage {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const s = value as Record<string, unknown>
  return (
    typeof s.enabled === 'boolean' &&
    typeof s.afterMinutes === 'number' &&
    Number.isInteger(s.afterMinutes) &&
    s.afterMinutes >= 1 &&
    s.afterMinutes <= 720 &&
    typeof s.minViewers === 'number' &&
    Number.isInteger(s.minViewers) &&
    s.minViewers >= 1 &&
    s.minViewers <= 100_000
  )
}

export function isValidLowViewerPolicy(value: unknown): value is LowViewerPolicy {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false
  const p = value as Record<string, unknown>
  if (typeof p.enabled !== 'boolean') return false
  if (!Array.isArray(p.stages) || p.stages.length !== 3) return false
  if (!p.stages.every(isValidStage)) return false
  const [s1, s2, s3] = p.stages as [LowViewerStage, LowViewerStage, LowViewerStage]
  if (!(s1.afterMinutes < s2.afterMinutes && s2.afterMinutes < s3.afterMinutes)) return false
  if (p.enabled && !s3.enabled) return false
  if (p.onEndAction !== 'next-after-rest' && p.onEndAction !== 'stop-cycle') return false
  if (p.staleGraceSec !== undefined && (!Number.isInteger(p.staleGraceSec) || (p.staleGraceSec as number) < 15 || (p.staleGraceSec as number) > 600)) {
    return false
  }
  if (p.recoveryHoldSec !== undefined && (!Number.isInteger(p.recoveryHoldSec) || (p.recoveryHoldSec as number) < 10 || (p.recoveryHoldSec as number) > 600)) {
    return false
  }
  if (p.lowViewerRestMinutes !== undefined && (!Number.isInteger(p.lowViewerRestMinutes) || (p.lowViewerRestMinutes as number) < 1 || (p.lowViewerRestMinutes as number) > 1440)) {
    return false
  }
  return true
}

type Sample = {ts: number; count: number}

const RETENTION_MS = 90 * 60_000
const MIN_SAMPLE_GAP_MS = 5_000

/**
 * Evaluator Auto End LIVE saat Sepi (Viewer Watchdog):
 * - Menyimpan ring buffer jumlah penonton dari TikFinity `roomUser`.
 * - Menjalankan 3 tahap configurable (default 10/20/30 mnt atau 5/10/15 mnt) + TTS ajakan FYP-Safe (LRU).
 * - Memiliki stale-data guard (tidak pernah mematikan LIVE jika data penonton basi/kosong) dan recovery guard.
 */
export function createViewerWatchdog(opts?: {now?: () => number}) {
  const now = opts?.now ?? Date.now
  let policy: LowViewerPolicy | undefined
  let activeSessionId = ''
  let startedAt = 0
  let samples: Sample[] = []
  let lastViewerCount: number | null = null
  let lastViewerAt: number | null = null
  let firedStages = new Set<1 | 2 | 3>()
  let state: WatchdogStateKind = 'idle'
  let detail = 'Auto End LIVE saat sepi nonaktif.'
  let healthySince: number | null = null
  const lruIndex: Record<1 | 2 | 3, number> = {1: 0, 2: 0, 3: 0}

  function pickLine(stage: 1 | 2 | 3): string {
    const bank = WATCHDOG_TTS_BANKS[stage]
    const idx = lruIndex[stage] % bank.length
    lruIndex[stage] = (idx + 1) % bank.length
    const line = bank[idx]
    return isFypSafeText(line) ? line : 'Terima kasih sudah menemani siaran hari ini!'
  }

  function configure(next?: LowViewerPolicy) {
    policy = next ? {...next, stages: [{...next.stages[0]}, {...next.stages[1]}, {...next.stages[2]}]} : undefined
    if (!policy?.enabled) {
      state = 'idle'
      detail = 'Auto End LIVE saat sepi nonaktif.'
    }
  }

  function startSession(sessionId: string, at = now()) {
    activeSessionId = sessionId
    startedAt = at
    samples = []
    lastViewerCount = null
    lastViewerAt = null
    firedStages = new Set()
    healthySince = null
    if (policy?.enabled) {
      state = 'monitoring'
      detail = `Memantau penonton (cek ${policy.stages.map(s => s.afterMinutes).join('/')} mnt).`
    } else {
      state = 'idle'
      detail = 'Auto End LIVE saat sepi nonaktif.'
    }
  }

  function rebindSession(sessionId: string) {
    if (!activeSessionId) return
    activeSessionId = sessionId
  }

  function stopSession() {
    activeSessionId = ''
    startedAt = 0
    samples = []
    firedStages = new Set()
    healthySince = null
    state = 'idle'
    detail = policy?.enabled ? 'Menunggu sesi LIVE aktif.' : 'Auto End LIVE saat sepi nonaktif.'
  }

  function recordViewerCount(count: number, at = now()) {
    if (!Number.isFinite(count) || count < 0) return
    const safeCount = Math.floor(count)
    lastViewerCount = safeCount
    lastViewerAt = at
    if (!activeSessionId) return
    const last = samples.at(-1)
    if (last && at - last.ts < MIN_SAMPLE_GAP_MS) {
      last.ts = at
      last.count = safeCount
    } else {
      samples.push({ts: at, count: safeCount})
    }
    const cutoff = at - RETENTION_MS
    while (samples.length > 0 && samples[0].ts < cutoff) samples.shift()
  }

  function avgInWindow(fromTs: number, toTs: number): number {
    let sum = 0
    let count = 0
    for (const s of samples) {
      if (s.ts >= fromTs && s.ts <= toTs) {
        sum += s.count
        count++
      }
    }
    if (count > 0) return sum / count
    return lastViewerCount ?? 0
  }

  function evaluate(at = now()): WatchdogAction | null {
    if (!policy?.enabled || !activeSessionId || startedAt <= 0 || state === 'ending') return null
    const staleMs = (policy.staleGraceSec ?? 120) * 1000
    const recoveryMs = (policy.recoveryHoldSec ?? 60) * 1000
    if (lastViewerCount === null || lastViewerAt === null || at - lastViewerAt > staleMs) {
      state = 'data_stale'
      detail = 'Menunggu data jumlah penonton TikFinity (Auto End ditahan agar aman).'
      return null
    }

    const elapsedMs = Math.max(0, at - startedAt)
    const elapsedMin = elapsedMs / 60_000

    // Tentukan tahap aktif berikutnya untuk evaluasi recovery
    const nextIdx = ([0, 1, 2] as const).find(i => (i === 2 || policy!.stages[i].enabled) && !firedStages.has((i + 1) as 1 | 2 | 3))
    if (nextIdx === undefined) return null
    const nextStage = policy.stages[nextIdx]

    if (lastViewerCount >= nextStage.minViewers) {
      if (healthySince === null) healthySince = at
      if (at - healthySince >= recoveryMs) {
        state = firedStages.size > 0 ? 'recovered' : 'monitoring'
        detail = firedStages.size > 0
          ? `Penonton pulih (${lastViewerCount} >= ${nextStage.minViewers}); Auto End dibatalkan.`
          : `Penonton sehat (${lastViewerCount} penonton).`
      }
      return null
    }
    healthySince = null

    for (const idx of [0, 1, 2] as const) {
      const stageNum = (idx + 1) as 1 | 2 | 3
      const stage = policy.stages[idx]
      if (idx < 2 && !stage.enabled) continue
      if (firedStages.has(stageNum)) continue
      if (elapsedMin < stage.afterMinutes) break

      const windowStartMin = idx === 0 ? 0 : policy.stages[idx - 1].afterMinutes
      const avg = avgInWindow(startedAt + windowStartMin * 60_000, at)
      if (avg < stage.minViewers && lastViewerCount < stage.minViewers) {
        firedStages.add(stageNum)
        const text = pickLine(stageNum)
        if (stageNum === 3) {
          state = 'ending'
          detail = `Menit ke-${stage.afterMinutes}: rata-rata ${avg.toFixed(1)} penonton (< ${stage.minViewers}). Memutar TTS pamit & menutup LIVE.`
          return {kind: 'end', stage: 3, text}
        }
        state = stageNum === 1 ? 'warn_1' : 'warn_2'
        detail = `Menit ke-${stage.afterMinutes}: rata-rata ${avg.toFixed(1)} penonton (< ${stage.minViewers}). TTS ajakan tahap ${stageNum} dikirim.`
        return {kind: 'tts', stage: stageNum, text}
      }
    }

    if (state === 'data_stale') {
      state = firedStages.has(2) ? 'warn_2' : firedStages.has(1) ? 'warn_1' : 'monitoring'
      detail = `Memantau penonton (${lastViewerCount} penonton, menit ke-${Math.floor(elapsedMin)}).`
    }
    return null
  }

  function status(at = now()): WatchdogStatus {
    const elapsedMinutes = activeSessionId && startedAt > 0 ? Math.max(0, Math.floor((at - startedAt) / 60_000)) : 0
    return {
      enabled: Boolean(policy?.enabled),
      state,
      currentViewers: lastViewerCount,
      lastViewerAt,
      elapsedMinutes,
      firedStages: [...firedStages],
      detail
    }
  }

  return {
    configure,
    startSession,
    rebindSession,
    stopSession,
    recordViewerCount,
    evaluate,
    status,
    getPolicy: () => policy
  }
}

export type ViewerWatchdog = ReturnType<typeof createViewerWatchdog>

export function executeWatchdogAction(
  action: WatchdogAction,
  deps: {
    sessionId: string
    gameId: string
    synthesize: (text: string) => Promise<Buffer>
    storeClip: (audio: Buffer) => string
    emitClip: (clip: {id: string; url: string; role: 'chef'; text: string; utteranceId: string; category: string}) => void
    onEndSession: (sessionId: string) => void
    report?: (line: string) => void
    farewellDelayMs?: number
  }
) {
  const category = action.kind === 'end' ? 'WATCHDOG_FAREWELL' : `WATCHDOG_CTA_${action.stage}`
  deps.report?.(`[Watchdog] Tahap ${action.stage}/3 (${action.kind === 'end' ? 'Auto End LIVE' : 'TTS Ajakan'}): ${action.text}`)
  void deps.synthesize(action.text).then(audio => {
    const id = deps.storeClip(audio)
    deps.emitClip({
      id,
      url: `/tts/${id}.mp3`,
      role: 'chef',
      text: action.text,
      utteranceId: `${deps.sessionId}-wd-${action.stage}-${Date.now()}`,
      category
    })
  }).catch(() => {
    deps.report?.(`[Watchdog] Sintesis TTS tahap ${action.stage} gagal; lanjutkan alur aman.`)
  })
  if (action.kind === 'end') {
    const delay = deps.farewellDelayMs ?? 6000
    setTimeout(() => deps.onEndSession(deps.sessionId), delay).unref()
  }
}

export function startWatchdogLoop(
  watchdog: ViewerWatchdog,
  deps: {
    getSnapshot: () => {status: string; sessionId: string}
    isCycleLive: () => boolean
    getGameId: () => string
    synthesize: (text: string) => Promise<Buffer>
    storeClip: (audio: Buffer) => string
    emitClip: (clip: {id: string; url: string; role: 'chef'; text: string; utteranceId: string; category: string}) => void
    onEndSession: (sessionId: string) => void
    report?: (line: string) => void
  }
) {
  return setInterval(() => {
    const snap = deps.getSnapshot()
    if (snap.status !== 'running' || !deps.isCycleLive()) return
    const act = watchdog.evaluate()
    if (!act) return
    executeWatchdogAction(act, {
      sessionId: snap.sessionId,
      gameId: deps.getGameId(),
      synthesize: deps.synthesize,
      storeClip: deps.storeClip,
      emitClip: deps.emitClip,
      onEndSession: deps.onEndSession,
      report: deps.report
    })
  }, 5000).unref()
}


