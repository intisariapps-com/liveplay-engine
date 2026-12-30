import {normalizeViewerText} from '../../packages/game-sdk/index.ts'
import type {LiveEvent} from '../../packages/game-sdk/index.ts'
import type {ReputationStatus, ViewerStore} from './viewer-store.ts'

export type AutoTimeoutMode = 'NEUTRAL_LEAVE' | 'GRACE_DASH' | 'STRICT_PAY'

export const DASH_ANIMATION_KEYS = [
  'CHEF_LADLE_CHASE',
  'SLIP_FALL',
  'DISHWASH_PENALTY',
  'SNEAK_SPOTLIGHT',
  'LEFT_SHOE_DASH',
  'PET_CHASE'
] as const

export type DashAnimKey = (typeof DASH_ANIMATION_KEYS)[number]

export const MOD8_TTS_TEMPLATES = {
  PAYING: [
    'Mantap {name}, pelanggan teladan bayar tepat waktu! Makasih banyak ya!',
    'Wih {name} lunas tanpa drama, koki kasih hormat dua jempol!'
  ],
  DINE_AND_DASH: [
    'Waduh {name} kabur belum bayar mangkok! Koki langsung ngejar bawa centong!',
    'Hahaha {name} mau kabur jinjit-jinjit, ketahuan lampu sorot warung nih!',
    'Astaga {name} lupa bayar malah lari kenceng, sandalnya sampai ketinggalan satu!'
  ],
  DASH_RESCUE: [
    'Wah {rescuer} baik banget traktir {name}! Kaburnya langsung berubah jadi pesta!',
    'Hore! {name} diselamatkan traktiran dari {rescuer}, warung langsung aman damai!'
  ],
  BURONAN_RETURN: [
    'Eh ada tamu legendaris {name} mampir lagi! Semoga hari ini inget ketik BAYAR ya, haha!'
  ],
  BURONAN_REDEEM: [
    'Luar biasa {name}! Catatan warung resmi bersih kembali, selamat datang di barisan teladan!'
  ]
} as const

const FORBIDDEN_COERCIVE = /\b(?:wajib|harus)\s+(?:gift|koin|kirim|bayar\s+koin|sawer)\b/i

export function isFypSafePaymentText(text: string): boolean {
  return text.trim().length > 0 && !FORBIDDEN_COERCIVE.test(text)
}

export function parsePayCommand(message: string): boolean {
  const text = normalizeViewerText(message).toLowerCase()
  if (!text) return false
  return /\b(?:baya+r+|luna+s+|cash|kasir|bayarin)\b/.test(text)
}

export function parseDashCommand(message: string): boolean {
  const text = normalizeViewerText(message).toLowerCase()
  if (!text) return false
  return /\b(?:kabu+r+|lari+n?|kabur+in)\b/.test(text)
}

export function shouldTimeoutDash(mode: AutoTimeoutMode, rng = Math.random): boolean {
  if (mode === 'STRICT_PAY') return true
  if (mode === 'GRACE_DASH') return rng() < 0.35
  return false
}

export function formatMod8Reminder(username: string): string {
  return `@${username} yuk ketik BAYAR biar sopan—atau ketik KELUAR kalau berani kabur!`
}

export function createPaymentPolicy(viewerStore?: ViewerStore) {
  let lastPlayedAnim: DashAnimKey | '' = ''

  function pickDashAnim(rng = Math.random): DashAnimKey {
    const enabled = viewerStore?.listEnabledDashAnims?.() ?? [...DASH_ANIMATION_KEYS]
    const base = enabled.length ? enabled : [...DASH_ANIMATION_KEYS]
    const pool = base.length > 1 ? base.filter(k => k !== lastPlayedAnim) : base
    const chosen = (pool[Math.floor(rng() * pool.length)] ?? pool[0]) as DashAnimKey
    lastPlayedAnim = chosen
    viewerStore?.markDashAnimPlayed?.(chosen)
    return chosen
  }

  function recordHonestPay(source: LiveEvent['source'], sessionId: string, userId: string, username: string) {
    const res = viewerStore?.recordHonestPay?.('warung-bakso', source, sessionId, userId, username)
    return res ?? {honestPayCount: 1, reputationStatus: 'NETRAL' as ReputationStatus}
  }

  function recordDineDash(source: LiveEvent['source'], sessionId: string, userId: string, username: string, rng = Math.random) {
    const animKey = pickDashAnim(rng)
    const res = viewerStore?.recordDineDash?.('warung-bakso', source, sessionId, userId, username, animKey)
    return {
      animKey,
      dineDashCount: res?.dineDashCount ?? 1,
      unpaidBowls: res?.unpaidBowls ?? 1,
      reputationStatus: (res?.reputationStatus ?? 'NETRAL') as ReputationStatus
    }
  }

  function recordGiftRescue(source: LiveEvent['source'], sessionId: string, targetUserId: string, rescuerUserId: string) {
    viewerStore?.recordPaymentIncident?.('warung-bakso', source, sessionId, targetUserId, 'RESCUED_BY_OTHER', null, rescuerUserId)
  }

  function recordCleanRecord(source: LiveEvent['source'], sessionId: string, userId: string, username: string) {
    const res = viewerStore?.recordCleanRecord?.('warung-bakso', source, sessionId, userId, username)
    return res ?? {unpaidBowls: 0, reputationStatus: 'NETRAL' as ReputationStatus}
  }

  return {
    pickDashAnim,
    recordHonestPay,
    recordDineDash,
    recordGiftRescue,
    recordCleanRecord
  }
}

export type PaymentPolicy = ReturnType<typeof createPaymentPolicy>

export function computeLiveSessionState(sessionDurationMs: number, clock: number, closingWindowMs = 30000, farewellSec = 14) {
  const durationSec = Math.round(sessionDurationMs / 1000)
  const elapsedSec = Math.floor(clock / 1000)
  if (sessionDurationMs <= 0) return {durationSec: 0, elapsedSec, remainingSec: 0, phase: 'open' as const}
  const remainingMs = Math.max(0, sessionDurationMs - clock)
  const remainingSec = Math.ceil(remainingMs / 1000)
  const phase = remainingMs <= 0 ? ('closed' as const) : remainingMs <= closingWindowMs ? ('closing' as const) : ('open' as const)
  const ordersClosed = phase !== 'open'
  const farewell = phase === 'closing' && remainingSec <= farewellSec
  return {durationSec, elapsedSec, remainingSec, phase, ...(ordersClosed ? {ordersClosed: true} : {}), ...(farewell ? {farewell: true} : {})}
}

export function buildWarungFarewellText(top1Username: string | undefined, servedTotal: number): string {
  if (top1Username && servedTotal > 0) {
    return `Terima kasih semuanya! ${servedTotal} mangkok tersaji, selamat Kak ${top1Username} jadi Sultan Warung. Sampai jumpa di live berikutnya!`
  }
  if (servedTotal > 0) {
    return `Terima kasih semuanya! ${servedTotal} mangkok tersaji hari ini. Sampai jumpa di live berikutnya!`
  }
  return 'Terima kasih sudah mampir di Warung Bakso! Sampai jumpa di live berikutnya!'
}

export function findDirtyTable(
  tables: readonly {bowls: number; spilled: boolean}[],
  customers: readonly {seat: number | null}[]
): number {
  let best = -1
  let bestSpilled = false
  let bestBowls = 0
  for (let i = 0; i < tables.length; i++) {
    if (customers.some(c => c.seat === i)) continue
    const t = tables[i]
    if (!t.spilled && t.bowls <= 0) continue
    if (best < 0 || (t.spilled && !bestSpilled) || (t.spilled === bestSpilled && t.bowls > bestBowls)) {
      best = i; bestSpilled = t.spilled; bestBowls = t.bowls
    }
  }
  return best
}

export const REPEAT_ORDER_CTA_COOLDOWN_MS = 90_000

/**
 * Tangga Konversi Repeat Order -> Soft CTA Gift Personal (100% FYP-Safe):
 * - Beli ke-1 & ke-2: 0 CTA Gift (fokus pelayanan & sapaan loyal).
 * - Beli ke-3+ & belum pernah gift (gifts===0, totalCoins<10): picu Soft CTA Gift personal
 *   hanya jika director.canGiftCta (rasio 3:1) lolos & di luar cooldown personal >= 90 dtk.
 * - Segmen Sultan (gifts>=1 atau totalCoins>=10): 0 spam CTA Gift personal.
 */
export function shouldTriggerRepeatOrderGiftCta(input: {
  totalOrders: number
  gifts: number
  totalCoins: number
  lastCtaAt: number
  nowMs: number
  canGiftCta: boolean
}): boolean {
  if (!input.canGiftCta) return false
  if (input.gifts >= 1 || input.totalCoins >= 10) return false
  if (input.totalOrders < 3) return false
  if (input.lastCtaAt > 0 && input.nowMs - input.lastCtaAt < REPEAT_ORDER_CTA_COOLDOWN_MS) return false
  return true
}

export function resolveCustomerViewerMeta(
  prof: {orders?: number; visits?: number; gifts?: number; totalCoins?: number} | null | undefined,
  egoOrders: number
): {lifetimeOrders: number; viewerSegment: 'new' | 'returning' | 'regular' | 'sultan'} {
  const lifetimeOrders = Math.max(prof?.orders ?? 0, egoOrders)
  const viewerSegment = prof
    ? (prof.gifts && prof.gifts >= 1) || (prof.totalCoins && prof.totalCoins >= 10)
      ? 'sultan'
      : (prof.visits && prof.visits >= 5) || lifetimeOrders >= 5
        ? 'regular'
        : (prof.visits && prof.visits >= 2) || lifetimeOrders >= 2
          ? 'returning'
          : 'new'
    : lifetimeOrders >= 2 ? 'returning' : 'new'
  return {lifetimeOrders, viewerSegment}
}



