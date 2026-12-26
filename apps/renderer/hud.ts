import type {Snapshot} from '../../packages/client/index.ts'
import {CHEF_CALLS, callToAction} from '../../games/warung-bakso/phrases.ts'
import {lampMilestone} from './stage-life.ts'

const QUEUE_PHASES = new Set(['WAITING', 'SPAWN', 'WALK_TO_QUEUE', 'ORDERING', 'RECEIVING'])

function clipName(name: string, max = 14): string {
  const clean = name.trim()
  return clean.length > max ? clean.slice(0, max - 1) + '…' : clean
}

export function formatMenuStatus(snapshot: Snapshot, online: boolean): string {
  if (!online) return 'Koneksi terputus'
  if (snapshot.status === 'paused') return 'Sesi dijeda'
  if (snapshot.status === 'ready') return 'Menunggu mulai'
  return 'Bakso · ketik BAKSO'
}

export function formatQueueRows(snapshot: Snapshot, online: boolean): string[] {
  const list = snapshot.state?.customers ?? []
  const waiting = list.filter(c => QUEUE_PHASES.has(c.phase))
  if (!online) return waiting.length ? ['Koneksi terputus.', `${waiting.length} pesanan tertahan.`] : ['Koneksi terputus.']
  if (snapshot.status === 'paused') return waiting.length ? ['Sesi sedang dijeda.', `${waiting.length} pesanan menunggu.`] : ['Sesi sedang dijeda.']
  if (waiting.length === 0) return ['Belum ada antrean.', 'Pesan langsung masuk!']
  const top = waiting.slice(0, 3).map((c, idx) => {
    const isNpc = Boolean((c as {npc?: boolean}).npc) || c.source === 'npc'
    const raw = c.username.trim()
    const label = clipName(raw || (isNpc ? 'Tamu Warung' : 'Tamu'), isNpc ? 15 : 13)
    return `${idx + 1}. ${label}`
  })
  if (waiting.length > 3) top.push(`+${waiting.length - 3} menunggu`)
  return top
}

export function formatRankRows(snapshot: Snapshot): {name: string; score: string}[] {
  const scores = snapshot.state?.scores ?? []
  return scores.slice(0, 5).map((s, idx) => ({
    name: `${idx + 1}. ${clipName(s.username, 11)}`,
    score: `${s.points} porsi`
  }))
}

export type PlayerBadge = {icon: string; tier: 'vip' | 'hot' | 'star'}

export function playerBadge(id: string, scores: {id: string; points: number}[] = []): PlayerBadge | null {
  if (!scores.length) return null
  if (scores[0].id === id && scores[0].points >= 1) return {icon: '👑', tier: 'vip'}
  const entry = scores.find(s => s.id === id)
  if (!entry) return null
  if (entry.points >= 5) return {icon: '🔥', tier: 'hot'}
  if (entry.points >= 3) return {icon: '⭐', tier: 'star'}
  return null
}

export type SpotlightCard = {
  tone: 'thanks' | 'warn' | 'spilled' | 'tip'
  icon: string
  title: string
  sub: string
}

const IDLE_TIPS: SpotlightCard[] = [
  {tone: 'tip', icon: '💃', title: 'Lagi Antre?', sub: 'Ketik JOGET / LOMPAT / MANTAP di chat!'},
  {tone: 'tip', icon: '🎉', title: 'Pesta 500 Like!', sub: 'Tap-tap layar bareng untuk Mode Pesta!'},
  {tone: 'tip', icon: '🌦️', title: 'Atur Cuaca Warung', sub: '3 orang ketik HUJAN / MALAM / PAGI!'},
  {tone: 'tip', icon: '👑', title: 'Kejar Mahkota Emas', sub: 'Peringkat #1 dapat mahkota di atas kepala!'}
]

export type CookPill = {stage: 'cooking' | 'ready'; badge: string; detail: string}
export type ChefSpeech = {key: string; text: string; kind: 'serve' | 'idle'}

const SERVE_BUBBLE_HOLD_SEC = 3

function isNpcEntry(c: {npc?: boolean; source?: string}): boolean {
  return Boolean(c.npc) || c.source === 'npc'
}

export function resolveCookPill(snapshot: Snapshot, online: boolean): CookPill | null {
  if (!online || snapshot.status !== 'running') return null
  const list = snapshot.state?.customers ?? []
  const pick = (phase: string) =>
    list.find(c => c.phase === phase && !isNpcEntry(c as {npc?: boolean; source?: string})) ??
    list.find(c => c.phase === phase)
  const rec = pick('RECEIVING')
  const ord = rec ? null : pick('ORDERING')
  const target = rec ?? ord
  if (!target) return null
  const isNpc = isNpcEntry(target as {npc?: boolean; source?: string})
  const raw = target.username.trim()
  const who = clipName(raw || (isNpc ? 'Tamu Warung' : 'Tamu'), isNpc ? 16 : 14)
  const variant = (target as {variant?: string}).variant
  const menu = variant === 'spicy' ? 'BAKSO PEDAS' : variant === 'jumbo' ? 'BAKSO JUMBO' : 'BAKSO'
  return rec
    ? {stage: 'ready', badge: 'Baru matang ✓', detail: `${menu} buat ${who}`}
    : {stage: 'cooking', badge: 'Sedang diracik', detail: `${menu} buat ${who}`}
}

export function resolveChefSpeech(snapshot: Snapshot, online: boolean, timeSec = -1): ChefSpeech | null {
  if (!online || snapshot.status !== 'running') return null
  const list = snapshot.state?.customers ?? []
  const rec = list.find(c => c.phase === 'RECEIVING' && !isNpcEntry(c as {npc?: boolean; source?: string}))
  if (rec) {
    const who = clipName(rec.username, 14)
    const points = (snapshot.state?.scores ?? []).find(s => s.id === rec.id)?.points ?? 0
    const served = snapshot.state?.servedTotal ?? 0
    const variant = (rec as {variant?: string}).variant
    const menuLabel = variant === 'spicy' ? 'Bakso pedas' : variant === 'jumbo' ? 'Bakso jumbo' : 'Bakso hangat'
    const text = points >= 3 ? `Siap ${who}, langganan balik lagi!` : `${menuLabel} buat ${who}, monggo!`
    return {
      key: `${snapshot.sessionId}:serve:${rec.id}:${served}:${points}`,
      text,
      kind: 'serve'
    }
  }
  if (!list.some(c => c.phase === 'ORDERING' || c.phase === 'RECEIVING') && timeSec >= 0) {
    const sec = Math.floor(timeSec)
    const slot = sec % 18
    if (slot >= 7 && slot < 11) {
      const cycle = Math.floor(sec / 18)
      return {
        key: `${snapshot.sessionId}:idle:${cycle}`,
        text: CHEF_CALLS[cycle % CHEF_CALLS.length],
        kind: 'idle'
      }
    }
  }
  return null
}

export function resolveChefBubble(snapshot: Snapshot, online: boolean, timeSec = -1): string | null {
  return resolveChefSpeech(snapshot, online, timeSec)?.text ?? null
}

export function pickCallHint(timeSec: number, queueS08: boolean): string {
  const hints = queueS08
    ? [callToAction, 'Coba: <b>BAKSO PEDAS</b> 🌶️ / <b>JUMBO</b>!', 'Sudah selesai? Ketik <b>KELUAR</b>!']
    : [callToAction, 'Coba: <b>BAKSO PEDAS</b> 🌶️ / <b>JUMBO</b>!', callToAction]
  const idx = Math.floor(Math.max(0, timeSec) / 6) % hints.length
  return hints[idx]
}

export function pickIdleTip(timeSec: number): SpotlightCard | null {
  if (timeSec < 0) return null
  const sec = Math.floor(timeSec)
  const slot = sec % 16
  if (slot >= 5) return null
  return IDLE_TIPS[Math.floor(sec / 16) % IDLE_TIPS.length]
}

export function resolveSpotlight(snapshot: Snapshot, inspecting = false, timeSec = -1): SpotlightCard | null {
  const state = snapshot.state
  if (state?.likeParty) {
    return {tone: 'thanks', icon: '🎉', title: 'PESTA LIKE TERCAPAI!', sub: 'Target 500 Like tembus! Warung berpesta!'}
  }
  if (state?.tables?.some(t => t.spilled)) {
    return {tone: 'spilled', icon: '🍽️', title: 'MEJA PENUH MANGKUK!', sub: 'Ketik BERSIH untuk bantu koki!'}
  }
  if (inspecting) {
    return {tone: 'warn', icon: '✨', title: 'MEJA SUDAH BERSIH', sub: 'Jangan iseng ketik BERSIH ya!'}
  }
  if (state?.reminder) {
    const who = clipName(state.reminder.username, 16)
    return {tone: 'warn', icon: '⏳', title: 'YUK SELESAIKAN BAKSONYA!', sub: `${who}, teman-teman sudah antre!`}
  }
  if (state?.thanks) {
    const t = state.thanks
    const who = clipName(t.username, 16)
    if (t.kind === 'GIFT') {
      return {tone: 'thanks', icon: '🎁', title: `Makasih ${who}!`, sub: `${t.count ?? 1}x ${clipName(t.giftName || 'Hadiah', 20)}`}
    }
    if (t.kind === 'FOLLOW') return {tone: 'thanks', icon: '⭐', title: `Makasih ${who}!`, sub: 'Sudah follow Warung Bakso!'}
    if (t.kind === 'SHARE') return {tone: 'thanks', icon: '📢', title: `Makasih ${who}!`, sub: 'Sudah bagikan siaran ini!'}
    return {tone: 'thanks', icon: '❤️', title: `Makasih ${who}!`, sub: `${t.count ?? 1} tap-tap layar!`}
  }
  if (timeSec >= 0 && snapshot.status === 'running') {
    return pickIdleTip(timeSec)
  }
  return null
}

export function createHud(stage: HTMLElement, onChefSpeech?: (speech: ChefSpeech) => void) {
  const callEl = stage.querySelector<HTMLElement>('#call')
  const boards = document.createElement('div')
  boards.className = 'boards'
  let spotlightEl: HTMLDivElement | null = null
  let likeBarEl: HTMLDivElement | null = null
  let lampGoalEl: HTMLDivElement | null = null
  let cookPillEl: HTMLDivElement | null = null
  let chefBubbleEl: HTMLDivElement | null = null
  const queueCard = document.createElement('div')
  queueCard.className = 'card queue'
  const queueTitle = document.createElement('h2')
  queueTitle.textContent = 'BERIKUTNYA'
  const queueBody = document.createElement('div')
  queueBody.className = 'card-body'
  queueCard.append(queueTitle, queueBody)

  const rankCard = document.createElement('div')
  rankCard.className = 'card rank'
  const rankTitle = document.createElement('h2')
  rankTitle.textContent = 'PORSI TERBANYAK'
  const rankBody = document.createElement('div')
  rankBody.className = 'card-body'
  rankCard.append(rankTitle, rankBody)

  boards.append(queueCard, rankCard)
  stage.append(boards)

  let lastMenu = ''
  let lastQueue = ''
  let lastRank = ''
  let lastSpotlight = ''
  let lastLike = ''
  let lastLampGoal = ''
  let lastCookPill = ''
  let lastChefBubble = ''
  let lastSpokenKey = ''
  let heldServe: {sessionId: string; key: string; text: string; expiresAtSec: number} | null = null
  let lastSnap: Snapshot | undefined
  let lastOnline = false
  let lastInspecting = false

  function syncSpotlight(snapshot: Snapshot, online: boolean, inspecting: boolean, timeSec: number) {
    const warn = !online || snapshot.status !== 'running'
    const nextMenu = warn ? formatMenuStatus(snapshot, online) : pickCallHint(timeSec, !!snapshot.state?.queueS08)
    if (callEl && nextMenu !== lastMenu) {
      callEl.classList.toggle('warn', warn)
      if (warn) callEl.textContent = nextMenu
      else callEl.innerHTML = nextMenu
      lastMenu = nextMenu
    }
    const spot = resolveSpotlight(snapshot, inspecting, online ? timeSec : -1)
    const sKey = spot ? `${spot.tone}|${spot.icon}|${spot.title}|${spot.sub}` : ''
    if (!spot) {
      if (spotlightEl) {
        spotlightEl.remove()
        spotlightEl = null
        lastSpotlight = ''
      }
    } else if (sKey !== lastSpotlight) {
      lastSpotlight = sKey
      if (!spotlightEl) {
        spotlightEl = document.createElement('div')
        stage.append(spotlightEl)
      }
      spotlightEl.className = `spotlight ${spot.tone}`
      const icon = document.createElement('span')
      icon.className = 'sp-icon'
      icon.textContent = spot.icon
      const textWrap = document.createElement('div')
      textWrap.className = 'sp-text'
      const title = document.createElement('b')
      title.textContent = spot.title
      const sub = document.createElement('span')
      sub.textContent = spot.sub
      textWrap.append(title, sub)
      spotlightEl.replaceChildren(icon, textWrap)
    }

    const showLampGoal = online && snapshot.status === 'running' && !spot
    const ms = showLampGoal ? lampMilestone(snapshot.state?.servedTotal ?? 0) : null
    const totalServed = snapshot.state?.servedTotal ?? 0
    const lampKey = ms ? `${ms.celebrating ? '1' : '0'}|${ms.label}|${totalServed}` : ''
    if (!ms) {
      if (lampGoalEl) {
        lampGoalEl.remove()
        lampGoalEl = null
        lastLampGoal = ''
      }
    } else if (lampKey !== lastLampGoal) {
      lastLampGoal = lampKey
      if (!lampGoalEl) {
        lampGoalEl = document.createElement('div')
        stage.append(lampGoalEl)
      }
      lampGoalEl.className = ms.celebrating ? 'lamp-goal full' : 'lamp-goal'
      lampGoalEl.textContent = ms.celebrating
        ? `💡 ${ms.label} (${totalServed} porsi)`
        : `💡 ${ms.label}`
    }

    const pill = resolveCookPill(snapshot, online)
    const pKey = pill ? `${pill.stage}|${pill.badge}|${pill.detail}` : ''
    if (!pill) {
      if (cookPillEl) {
        cookPillEl.remove()
        cookPillEl = null
        lastCookPill = ''
      }
    } else if (pKey !== lastCookPill) {
      lastCookPill = pKey
      if (!cookPillEl) {
        cookPillEl = document.createElement('div')
        stage.append(cookPillEl)
      }
      cookPillEl.className = `cook-pill ${pill.stage}`
      const badge = document.createElement('b')
      badge.textContent = pill.badge
      const detail = document.createElement('span')
      detail.textContent = pill.detail
      cookPillEl.replaceChildren(badge, detail)
    }

    if (!online || snapshot.status !== 'running') {
      heldServe = null
    } else if (heldServe && (heldServe.sessionId !== snapshot.sessionId || timeSec >= heldServe.expiresAtSec)) {
      heldServe = null
    }

    const rawSpeech = resolveChefSpeech(snapshot, online, online ? timeSec : -1)
    let activeSpeech: ChefSpeech | null = rawSpeech
    if (rawSpeech?.kind === 'serve') {
      if (!heldServe || heldServe.key !== rawSpeech.key) {
        heldServe = {
          sessionId: snapshot.sessionId,
          key: rawSpeech.key,
          text: rawSpeech.text,
          expiresAtSec: Math.max(0, timeSec) + SERVE_BUBBLE_HOLD_SEC
        }
      }
    } else if (heldServe) {
      // Selama balon sajian masih ditahan 3 detik, jangan timpa visual/suara dengan ajakan idle
      activeSpeech = null
    }

    if (activeSpeech && activeSpeech.key !== lastSpokenKey) {
      lastSpokenKey = activeSpeech.key
      onChefSpeech?.(activeSpeech)
    }

    const bubble = rawSpeech?.kind === 'serve'
      ? rawSpeech.text
      : heldServe
        ? heldServe.text
        : rawSpeech?.text ?? null

    if (!bubble) {
      if (chefBubbleEl) {
        chefBubbleEl.remove()
        chefBubbleEl = null
        lastChefBubble = ''
      }
    } else if (bubble !== lastChefBubble) {
      lastChefBubble = bubble
      if (!chefBubbleEl) {
        chefBubbleEl = document.createElement('div')
        chefBubbleEl.className = 'chef-bubble'
        stage.append(chefBubbleEl)
      }
      chefBubbleEl.textContent = bubble
    }
  }

  function update(snapshot: Snapshot, online: boolean, inspecting = false, timeSec = 0) {
    lastSnap = snapshot
    lastOnline = online
    lastInspecting = inspecting
    syncSpotlight(snapshot, online, inspecting, timeSec)

    const qRows = formatQueueRows(snapshot, online)
    const qKey = qRows.join('\n')
    if (qKey !== lastQueue) {
      lastQueue = qKey
      queueBody.replaceChildren(...qRows.map(line => {
        const row = document.createElement('div')
        row.textContent = line
        return row
      }))
    }

    const rRows = formatRankRows(snapshot)
    const rKey = rRows.map(r => `${r.name}:${r.score}`).join('\n')
    if (rKey !== lastRank) {
      lastRank = rKey
      if (rRows.length === 0) {
        const empty = document.createElement('div')
        empty.className = 'rank-empty'
        empty.textContent = 'Belum ada porsi selesai'
        rankBody.replaceChildren(empty)
      } else {
        rankBody.replaceChildren(...rRows.map(r => {
          const row = document.createElement('div')
          row.className = 'rank-row'
          const name = document.createElement('span')
          name.className = 'rank-name'
          name.textContent = r.name
          const score = document.createElement('span')
          score.textContent = r.score
          row.append(name, score)
          return row
        }))
      }
    }

    const goal = snapshot.state?.likeGoal
    const likeText = goal && goal.count > 0 ? `❤️ Like ${goal.count}/${goal.target} → Pesta` : ''
    if (!likeText) {
      if (likeBarEl) {
        likeBarEl.remove()
        likeBarEl = null
        lastLike = ''
      }
    } else if (likeText !== lastLike) {
      lastLike = likeText
      if (!likeBarEl) {
        likeBarEl = document.createElement('div')
        likeBarEl.className = 'like-bar'
        stage.append(likeBarEl)
      }
      likeBarEl.textContent = likeText
    }
  }

  function tick(timeSec: number) {
    if (lastSnap) syncSpotlight(lastSnap, lastOnline, lastInspecting, timeSec)
  }

  function dispose() {
    boards.remove()
    spotlightEl?.remove()
    likeBarEl?.remove()
    lampGoalEl?.remove()
    cookPillEl?.remove()
    chefBubbleEl?.remove()
  }

  return {update, tick, dispose}
}
