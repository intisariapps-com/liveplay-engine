export type ChallengeKind =
  | 'challenge-joget'
  | 'challenge-pedas'
  | 'challenge-clean'
  | 'challenge-weather'
  | 'challenge-tap-wake'
  | 'challenge-sultan'
  | 'challenge-flash-mission'

export type ChallengeSnapshot = {
  id: number
  kind: ChallengeKind
  label: string
  progress: number
  goal: number
  remainingMs: number
  status: 'active' | 'won' | 'expired'
  text: string
}

export type ChallengeContext = {
  roomBand: 'quiet' | 'normal' | 'hype'
  dirtyBowls: number
  spilledCount?: number
  freeSeats: number
  realCount: number
  weatherAgeMs: number
  quietDurationMs: number
  sultanRivalryReady?: boolean
}

export type ChallengeEvent =
  | {kind: 'EMOTE'; emote: string; username: string}
  | {kind: 'ORDER'; variant?: string; username: string}
  | {kind: 'CLEAN'; username: string}
  | {kind: 'WEATHER'; username: string}
  | {kind: 'LIKE'; count: number; username: string}
  | {kind: 'FOLLOW'; username: string}
  | {kind: 'GIFT'; username: string}
  | {kind: 'COMMENT'; username: string}
  | {kind: 'LEADER_CHANGE'; username: string}

type ChallengeSpeechVars = {name?:string;left?:number;lastGuest?:string;dirtyBowls?:number}
type ChallengeChange = {changed:boolean;speech?:string;speechIntent?:string;speechVars?:ChallengeSpeechVars;wonKind?:ChallengeKind;expiredKind?:ChallengeKind}
const speechIntent=(kind:ChallengeKind,stage:'open'|'progress'|'won'|'expired')=>`${kind.replace('challenge-','')}_${stage}`

const CHALLENGE_DURATION_MS = 30_000
const CHALLENGE_RESULT_MS = 5_000
export const DEFAULT_MICRO_CHALLENGE_INTERVAL_MS = 120_000

const CLEAN_OPENS = [
  (n: number) => `Waduh, ${n} mangkuk kotor numpuk! Siapa pahlawan pertama ketik bersih?`,
  (n: number) => `Meja mulai penuh ${n} mangkuk nih! Bantu koki ketik 5 atau bersih yuk!`,
  (n: number) => `Eh ada ${n} mangkuk belum dicuci! Siapa cepat ketik bersih dapat jempol!`,
  (n: number) => `Tolongin koki dong, ${n} mangkuk kotor nunggu! Ketik bersih sekarang!`
] as const
const CLEAN_EXPIRES = [
  'Koki turun tangan sendiri dulu deh beresin mangkuknya!',
  'Oke koki lap meja sendiri dulu ya, lanjut makan santai!',
  'Siap, koki langsung beresin mangkuknya biar kinclong lagi!',
  'Koki bereskan kilat dulu nih, habis ini pesan lagi ya!'
] as const
let cleanOpenIdx = 0
let cleanExpireIdx = 0

const specs: Record<ChallengeKind, {
  label: string
  goal: number
  open: (ctx: ChallengeContext) => string
  progress: (name: string, left: number) => string
  win: (winners: string) => string
  expire: () => string
}> = {
  'challenge-joget': {
    label: 'KETIK JOGET',
    goal: 2,
    open: () => 'Warung sepi! 2 orang ketik JOGET dalam 30d biar koki goyang!',
    progress: (name, left) => `Satu lagi! Makasih ${name}, kurang ${left} orang lagi ketik joget!`,
    win: winners => `Asyik! ${winners} bikin koki dan semua meja joget bareng!`,
    expire: () => 'Yah belum ada yang berani, koki lanjut aduk kuah dulu deh!'
  },
  'challenge-pedas': {
    label: 'BAKSO PEDAS',
    goal: 2,
    open: () => 'Tantangan pedas! 2 orang ketik PEDAS/JUMBO dapat efek ekstra!',
    progress: (name, left) => `Mantap ${name}! Tinggal ${left} porsi pedas atau jumbo lagi!`,
    win: winners => `Gokil! Tantangan pedas tembus berkat ${winners}!`,
    expire: () => 'Belum ada yang kuat pedas nih? Koki simpan sambalnya dulu ya!'
  },
  'challenge-clean': {
    label: 'KETIK BERSIH',
    goal: 1,
    open: ctx => CLEAN_OPENS[cleanOpenIdx++ % CLEAN_OPENS.length](ctx.dirtyBowls),
    progress: (name, left) => `Makasih ${name}, tinggal ${left} lagi!`,
    win: winners => `Kinclong! Makasih ${winners} sudah bantu beresin warung!`,
    expire: () => CLEAN_EXPIRES[cleanExpireIdx++ % CLEAN_EXPIRES.length]
  },
  'challenge-weather': {
    label: 'KETIK HUJAN/MALAM',
    goal: 1,
    open: () => 'Bosan cuaca begini? Ketik hujan atau malam sekarang, langsung berubah!',
    progress: (name, left) => `Makasih ${name}, tinggal ${left} lagi!`,
    win: winners => `Keren ${winners}! Suasana warung langsung berubah sesuai request!`,
    expire: () => 'Cuacanya belum jadi diganti nih, kapan-kapan request lagi ya!'
  },
  'challenge-tap-wake': {
    label: 'TAP / KOMENTAR',
    goal: 10,
    open: () => 'Koki hampir ketiduran nih! Tap-tap layar atau ketik bakso biar koki melek!',
    progress: (name, left) => `Ayo ${name}, kurang ${left} lagi biar koki bangun!`,
    win: winners => `Koki kaget dan melek lagi! Makasih ${winners}!`,
    expire: () => 'Koki nguap dulu ya, tetap temani warung!'
  },
  'challenge-sultan': {
    label: 'SALIP TAKHTA SULTAN',
    goal: 2,
    open: () => 'Papan Sultan berubah! Dua jagoan saling salip—siapa memimpin berikutnya?',
    progress: (name, left) => `Papan kembali berganti! ${name} ikut bikin persaingan seru, kurang ${left} kali salip!`,
    win: winners => `Wuih, dua kali saling salip! Takhta Sultan makin seru berkat ${winners}!`,
    expire: () => 'Cerita rebutan takhta Sultan selesai dulu. Koki pantau papan lagi ya!'
  },
  'challenge-flash-mission': {
    label: 'MISI KILAT',
    goal: 3,
    open: () => 'Misi kilat 30 detik! Ramaikan warung lewat obrolan atau dukungan untuk nyalakan pesta lampu!',
    progress: (name, left) => `Seru ${name}! Kurang ${left} interaksi lagi menuju pesta lampu!`,
    win: winners => `Misi kilat berhasil! Lampu warung berpesta bersama ${winners}!`,
    expire: () => 'Waktu misi kilat usai, warung tetap ceria!'
  }
}

function pickKind(ctx: ChallengeContext, recentKinds: readonly ChallengeKind[], lastKind?: ChallengeKind): ChallengeKind | null {
  const candidates: ChallengeKind[] = []
  const needsClean = ctx.spilledCount !== undefined ? ctx.spilledCount > 0 : ctx.dirtyBowls >= 2
  if (needsClean) candidates.push('challenge-clean')
  if (ctx.sultanRivalryReady) candidates.push('challenge-sultan')
  if (ctx.quietDurationMs >= 90_000) candidates.push('challenge-tap-wake')
  if (ctx.roomBand === 'quiet' && ctx.realCount >= 1) candidates.push('challenge-joget')
  if ((ctx.roomBand === 'quiet' || ctx.roomBand === 'normal') && ctx.freeSeats > 0) candidates.push('challenge-pedas')
  if (ctx.weatherAgeMs >= 120_000) candidates.push('challenge-weather')
  if (ctx.roomBand === 'quiet' || ctx.roomBand === 'normal') candidates.push('challenge-flash-mission')
  if (!candidates.length) return null
  return candidates.find(k => !recentKinds.includes(k)) ?? candidates.find(k => k !== lastKind) ?? candidates[0]
}

export function createMicroChallenges(intervalMs = DEFAULT_MICRO_CHALLENGE_INTERVAL_MS) {
  let minIntervalMs = intervalMs
  let sinceLastStartMs = 0
  let hasStarted = false
  let seq = 0
  let active: ChallengeSnapshot | undefined
  let winners: string[] = []
  let lastKind: ChallengeKind | undefined
  let recentKinds: ChallengeKind[] = []

  function tick(ms: number, ctx: ChallengeContext, giftBusy: boolean): ChallengeChange {
    if (giftBusy) return {changed: false}
    sinceLastStartMs += ms
    if (active) {
      active.remainingMs = Math.max(0, active.remainingMs - ms)
      if (active.remainingMs > 0) return {changed: false}
      if (active.status === 'active') {
        const expiredKind = active.kind
        const spec = specs[expiredKind]
        const expireText = spec.expire()
        active = {...active, status: 'expired', remainingMs: CHALLENGE_RESULT_MS, text: expireText}
        return {changed: true, speech: expireText, speechIntent:speechIntent(expiredKind,'expired'), expiredKind}
      }
      active = undefined
      winners = []
      return {changed: true}
    }
    if (ctx.roomBand === 'hype') return {changed: false}
    const waitMs = hasStarted ? minIntervalMs : 20_000
    if (sinceLastStartMs < waitMs) return {changed: false}
    const kind = pickKind(ctx, recentKinds, lastKind)
    if (!kind) return {changed: false}
    sinceLastStartMs = 0
    hasStarted = true
    if (recentKinds.includes(kind)) recentKinds = []
    recentKinds.push(kind)
    lastKind = kind
    winners = []
    const spec = specs[kind]
    const text = spec.open(ctx)
    active = {id: ++seq, kind, label: spec.label, progress: 0, goal: spec.goal, remainingMs: CHALLENGE_DURATION_MS, status: 'active', text}
    return {changed: true, speech: text, speechIntent:speechIntent(kind,'open'), speechVars:kind==='challenge-clean'?{dirtyBowls:ctx.dirtyBowls}:{}}
  }

  function react(ev: ChallengeEvent): ChallengeChange {
    if (!active || active.status !== 'active') return {changed: false}
    let gain = 0
    if (active.kind === 'challenge-joget' && ev.kind === 'EMOTE' && (ev.emote === 'dance' || ev.emote === 'jump' || ev.emote === 'joget' || ev.emote === 'lompat')) gain = 1
    else if (active.kind === 'challenge-pedas' && ev.kind === 'ORDER' && (ev.variant === 'spicy' || ev.variant === 'jumbo')) gain = 1
    else if (active.kind === 'challenge-clean' && ev.kind === 'CLEAN') gain = 1
    else if (active.kind === 'challenge-weather' && ev.kind === 'WEATHER') gain = 1
    else if (active.kind === 'challenge-sultan' && ev.kind === 'LEADER_CHANGE') gain = 1
    else if (active.kind === 'challenge-tap-wake') {
      if (ev.kind === 'LIKE') gain = Math.max(1, ev.count)
      else if (ev.kind === 'COMMENT' || ev.kind === 'ORDER') gain = 5
    } else if (active.kind === 'challenge-flash-mission') {
      if (ev.kind === 'LIKE' || ev.kind === 'FOLLOW' || ev.kind === 'GIFT' || ev.kind === 'COMMENT' || ev.kind === 'ORDER') gain = 1
    }
    if (gain <= 0) return {changed: false}
    const who = ev.username.replace(/[\r\n\t<>]/g, ' ').trim().slice(0, 14) || 'Kak'
    if (!winners.includes(who)) winners.push(who)
    active.progress = Math.min(active.goal, active.progress + gain)
    const spec = specs[active.kind]
    if (active.progress >= active.goal) {
      const wonKind = active.kind
      const winText = spec.win(winners.slice(0, 2).join(' dan '))
      active = {...active, status: 'won', remainingMs: CHALLENGE_RESULT_MS, text: winText}
      return {changed: true, speech: winText, speechIntent:speechIntent(wonKind,'won'), speechVars:{lastGuest:winners.slice(0,2).join(' dan ')}, wonKind}
    }
    const text = spec.progress(who, active.goal - active.progress)
    active = {...active, text}
    return {changed: true, speech: text, speechIntent:speechIntent(active.kind,'progress'), speechVars:{name:who,left:active.goal-active.progress}}
  }

  function snapshot(): ChallengeSnapshot | undefined {
    return active ? {...active} : undefined
  }

  function reset() {
    sinceLastStartMs = 0
    hasStarted = false
    seq = 0
    active = undefined
    winners = []
    lastKind = undefined
    recentKinds = []
  }

  function cancel() {
    sinceLastStartMs = 0
    hasStarted = true
    active = undefined
    winners = []
  }

  function setMinIntervalMs(value: number) {
    minIntervalMs = value
  }

  return {tick, react, snapshot, reset, cancel, setMinIntervalMs}
}
