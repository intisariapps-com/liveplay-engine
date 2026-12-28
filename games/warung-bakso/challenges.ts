export type ChallengeKind =
  | 'challenge-joget'
  | 'challenge-pedas'
  | 'challenge-clean'
  | 'challenge-weather'
  | 'challenge-tap-wake'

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
  freeSeats: number
  realCount: number
  weatherAgeMs: number
  quietDurationMs: number
}

export type ChallengeEvent =
  | {kind: 'EMOTE'; emote: string; username: string}
  | {kind: 'ORDER'; variant?: string; username: string}
  | {kind: 'CLEAN'; username: string}
  | {kind: 'WEATHER'; username: string}
  | {kind: 'LIKE'; count: number; username: string}
  | {kind: 'COMMENT'; username: string}

const CHALLENGE_DURATION_MS = 30_000
const CHALLENGE_RESULT_MS = 4_000
const DEFAULT_INTERVAL_MS = 65_000

const specs: Record<ChallengeKind, {
  label: string
  goal: number
  open: (ctx: ChallengeContext) => string
  progress: (name: string, left: number) => string
  win: (winners: string) => string
  expire: string
}> = {
  'challenge-joget': {
    label: 'KETIK JOGET',
    goal: 2,
    open: () => 'Warung sepi nih! Butuh 2 orang ketik joget dalam 30 detik biar koki goyang!',
    progress: (name, left) => `Satu lagi! Makasih ${name}, kurang ${left} orang lagi ketik joget!`,
    win: winners => `Asyik! ${winners} bikin koki dan semua meja joget bareng!`,
    expire: 'Yah belum ada yang berani, koki lanjut aduk kuah dulu deh!'
  },
  'challenge-pedas': {
    label: 'BAKSO PEDAS',
    goal: 2,
    open: () => 'Tantangan pedas! 2 orang pertama ketik bakso pedas atau jumbo dapat efek ekstra!',
    progress: (name, left) => `Mantap ${name}! Tinggal ${left} porsi pedas atau jumbo lagi!`,
    win: winners => `Gokil! Tantangan pedas tembus berkat ${winners}!`,
    expire: 'Belum ada yang kuat pedas nih? Koki simpan sambalnya dulu ya!'
  },
  'challenge-clean': {
    label: 'KETIK BERSIH',
    goal: 1,
    open: ctx => `Waduh, ${ctx.dirtyBowls} mangkuk kotor numpuk! Siapa pahlawan pertama ketik bersih?`,
    progress: (name, left) => `Makasih ${name}, tinggal ${left} lagi!`,
    win: winners => `Kinclong! Makasih ${winners} sudah bantu beresin warung!`,
    expire: 'Koki turun tangan sendiri dulu deh beresin mangkuknya!'
  },
  'challenge-weather': {
    label: 'KETIK HUJAN/MALAM',
    goal: 1,
    open: () => 'Bosan cuaca begini? Ketik hujan atau malam sekarang, langsung berubah!',
    progress: (name, left) => `Makasih ${name}, tinggal ${left} lagi!`,
    win: winners => `Keren ${winners}! Suasana warung langsung berubah sesuai request!`,
    expire: 'Cuacanya belum jadi diganti nih, kapan-kapan request lagi ya!'
  },
  'challenge-tap-wake': {
    label: 'TAP / KOMENTAR',
    goal: 10,
    open: () => 'Koki hampir ketiduran nih! Tap-tap layar atau ketik bakso biar koki melek!',
    progress: (name, left) => `Ayo ${name}, kurang ${left} lagi biar koki bangun!`,
    win: winners => `Koki kaget dan melek lagi! Makasih ${winners}!`,
    expire: 'Koki nguap dulu ya, tetap temani warung!'
  }
}

function pickKind(ctx: ChallengeContext, lastKind?: ChallengeKind): ChallengeKind | null {
  const candidates: ChallengeKind[] = []
  if (ctx.dirtyBowls >= 2) candidates.push('challenge-clean')
  if (ctx.quietDurationMs >= 90_000) candidates.push('challenge-tap-wake')
  if (ctx.roomBand === 'quiet' && ctx.realCount >= 1) candidates.push('challenge-joget')
  if ((ctx.roomBand === 'quiet' || ctx.roomBand === 'normal') && ctx.freeSeats > 0) candidates.push('challenge-pedas')
  if (ctx.weatherAgeMs >= 120_000) candidates.push('challenge-weather')
  if (!candidates.length) return null
  return candidates.find(k => k !== lastKind) ?? candidates[0]
}

export function createMicroChallenges(intervalMs = DEFAULT_INTERVAL_MS) {
  let cooldown = 20_000
  let seq = 0
  let active: ChallengeSnapshot | undefined
  let winners: string[] = []
  let lastKind: ChallengeKind | undefined

  function tick(ms: number, ctx: ChallengeContext, giftBusy: boolean): {changed: boolean; speech?: string; expiredKind?: ChallengeKind} {
    if (giftBusy) return {changed: false}
    if (active) {
      active.remainingMs = Math.max(0, active.remainingMs - ms)
      if (active.remainingMs > 0) return {changed: false}
      if (active.status === 'active') {
        const expiredKind = active.kind
        const spec = specs[expiredKind]
        active = {...active, status: 'expired', remainingMs: CHALLENGE_RESULT_MS, text: spec.expire}
        return {changed: true, speech: spec.expire, expiredKind}
      }
      active = undefined
      winners = []
      return {changed: true}
    }
    if (ctx.roomBand === 'hype') return {changed: false}
    cooldown = Math.max(0, cooldown - ms)
    if (cooldown > 0) return {changed: false}
    const kind = pickKind(ctx, lastKind)
    if (!kind) return {changed: false}
    cooldown = intervalMs
    lastKind = kind
    winners = []
    const spec = specs[kind]
    const text = spec.open(ctx)
    active = {id: ++seq, kind, label: spec.label, progress: 0, goal: spec.goal, remainingMs: CHALLENGE_DURATION_MS, status: 'active', text}
    return {changed: true, speech: text}
  }

  function react(ev: ChallengeEvent): {changed: boolean; speech?: string; wonKind?: ChallengeKind} {
    if (!active || active.status !== 'active') return {changed: false}
    let gain = 0
    if (active.kind === 'challenge-joget' && ev.kind === 'EMOTE' && (ev.emote === 'dance' || ev.emote === 'jump' || ev.emote === 'joget' || ev.emote === 'lompat')) gain = 1
    else if (active.kind === 'challenge-pedas' && ev.kind === 'ORDER' && (ev.variant === 'spicy' || ev.variant === 'jumbo')) gain = 1
    else if (active.kind === 'challenge-clean' && ev.kind === 'CLEAN') gain = 1
    else if (active.kind === 'challenge-weather' && ev.kind === 'WEATHER') gain = 1
    else if (active.kind === 'challenge-tap-wake') {
      if (ev.kind === 'LIKE') gain = Math.max(1, ev.count)
      else if (ev.kind === 'COMMENT' || ev.kind === 'ORDER') gain = 5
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
      return {changed: true, speech: winText, wonKind}
    }
    const text = spec.progress(who, active.goal - active.progress)
    active = {...active, text}
    return {changed: true, speech: text}
  }

  function snapshot(): ChallengeSnapshot | undefined {
    return active ? {...active} : undefined
  }

  function reset() {
    cooldown = 20_000
    seq = 0
    active = undefined
    winners = []
    lastKind = undefined
  }

  return {tick, react, snapshot, reset}
}
