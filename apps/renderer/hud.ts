import type {Snapshot} from '../../packages/client/index.ts'
import {CHEF_CALLS, callToAction, formatPreparationSpeech, formatServeSpeech} from '../../games/warung-bakso/phrases.ts'
import type {SpeechCaption} from './tts.ts'
import {createMenuBook} from './menu-book.ts'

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

export function formatRankRows(snapshot: Snapshot): {name: string; score: string; servedOrders: number}[] {
  const scores = snapshot.state?.scores ?? []
  return scores.slice(0, 3).map((s, idx) => ({
    name: `${idx + 1}. ${clipName(s.username, 11)}`,
    score: `${s.points}p · 🍜${s.servedOrders ?? 0}`,
    servedOrders: s.servedOrders ?? 0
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
  dialogueId?:number
  tone: 'thanks' | 'warn' | 'spilled' | 'tip'
  icon: string
  title: string
  sub: string
}

const IDLE_TIPS: SpotlightCard[] = [
  {tone: 'tip', icon: '💃', title: 'Lagi Antre?', sub: 'Ketik JOGET / LOMPAT / MANTAP di chat!'},
  {tone: 'tip', icon: '🎉', title: 'Pesta Like!', sub: 'Tap layar menuju 500 suka'},
  {tone: 'tip', icon: '🌦️', title: 'Atur Cuaca Warung', sub: '3 orang ketik HUJAN / MALAM / PAGI!'},
  {tone: 'tip', icon: '👑', title: 'Kejar Mahkota Emas', sub: 'Peringkat #1 dapat mahkota di atas kepala!'}
]

export type CookPill = {stage: 'cooking' | 'ready'; badge: string; detail: string}
export type ChefSpeech = {key: string; text: string; kind: 'prepare'|'serve'|'idle'}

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
  if (snapshot.state?.director) return null
  const list = snapshot.state?.customers ?? []
  const shot = snapshot.state?.servingShot
  const preparing=shot?.phase==='prepare'?list.find(c=>c.id===shot.customerId&&c.source===shot.source&&!isNpcEntry(c as {npc?:boolean;source?:string})):undefined
  if(preparing) return {key:`${snapshot.sessionId}:prepare:${shot!.id}`,text:formatPreparationSpeech(preparing.username,(preparing as {variant?:string}).variant),kind:'prepare'}
  const rec = shot?.kind === 'regular' && (shot.phase === 'handoff' || shot.phase === undefined) ? list.find(c => c.id === shot.customerId && c.source === shot.source && !isNpcEntry(c as {npc?: boolean; source?: string})) : undefined
  if (rec) {
    const servedOrders = (snapshot.state?.scores ?? []).find(s => s.id === rec.id)?.servedOrders ?? 0
    const served = snapshot.state?.servedTotal ?? 0
    const variant = (rec as {variant?: string}).variant
    const text = formatServeSpeech(rec.username, variant, servedOrders)
    return {
      key: `${snapshot.sessionId}:serve:${shot!.id}:${rec.id}:${served}:${servedOrders}`,
      text,
      kind: 'serve'
    }
  }
  if (!list.some(c => c.phase === 'ORDERING' || c.phase === 'RECEIVING') && timeSec >= 0) {
    const sec = Math.floor(timeSec)
    const slot = sec % 42
    if (slot >= 7 && slot < 11) {
      const cycle = Math.floor(sec / 42)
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

export type QueueCardRow = {pos: number; name: string; badge: string}

export function formatQueueCardRows(
  customers: readonly {id: string; username: string; phase: string; npc?: boolean; lifetimeOrders?: number; viewerSegment?: string; reputationBadge?: string}[] | undefined
): QueueCardRow[] {
  if (!customers?.length) return []
  const waiting = customers.filter(c => !c.npc && QUEUE_PHASES.has(c.phase))
  return waiting.slice(0, 5).map((c, i) => {
    const orders = c.lifetimeOrders ?? 0
    const rep = c.reputationBadge === 'BURONAN' ? '🚨' : c.reputationBadge === 'TELADAN' ? '⭐' : ''
    const badge = orders >= 2 ? `${orders}×${rep}` : c.viewerSegment === 'sultan' ? '👑' : `Baru${rep}`
    return {pos: i + 1, name: clipName(c.username, 10), badge}
  })
}

export function queueCardView(customers: readonly {id:string;username:string;phase:string;npc?:boolean;lifetimeOrders?:number;viewerSegment?:string;reputationBadge?:string}[]|undefined){
  const rows=formatQueueCardRows(customers)
  const waitingTotal=(customers??[]).filter(c=>!c.npc&&QUEUE_PHASES.has(c.phase)).length
  return {title:`📋 Antre (${waitingTotal})`,rows,emptyText:rows.length?null:'Belum ada antrean'}
}

export function formatQueuePill(customers: readonly {id: string; username: string; phase: string; npc?: boolean}[] | undefined): string | null {
  if (!customers?.length) return null
  const waiting = customers.filter(c => !c.npc && QUEUE_PHASES.has(c.phase))
  if (!waiting.length) return null
  const top = waiting.slice(0, 3).map((c, i) => `#${i + 1} @${clipName(c.username, 11)}`).join(' · ')
  return `📋 Antre (${waiting.length}): ${top}`
}

export function pickCallHint(timeSec: number, _queueS08: boolean, spilled = false): string {
  if (spilled) return 'Meja penuh! Ketik <b>BERSIH</b> bantu koki!'
  const hints = [
    'Mau makan? Ketik <b>1–4</b> atau <b>BAKSO</b>!',
    'Selesai makan? Ketik <b>BAYAR</b> / <b>KELUAR</b>!',
    'Ketik <b>5 / BERSIH</b> atau <b>6 / JOGET</b>!',
    '3× <b>HUJAN</b> / <b>MALAM</b> / <b>PAGI</b>!'
  ]
  const idx = Math.floor(Math.max(0, timeSec) / 5) % hints.length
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
  if(state?.likeParty && !state.reminder && state.dialogue?.category!=='SOFT_CTA' &&
    !state.thanks){
    return {tone:'thanks',icon:'🎉',title:'Pesta Like!',sub:'500 suka terkumpul'}
  }
  if (state?.thanks?.kind === 'GIFT') {
    const t=state.thanks
    const waiting=state.giftQueue?.pending??0
    const who=clipName(t.username,12)
    const sub=(t.count??1)+'× '+clipName(t.giftName||'Hadiah',20)+(waiting?` · ${waiting} antre`:'')
    if (state.giftScene?.key === 'drone') return {tone:'thanks',icon:'🎥',title:`SUTRADARA 360°: ${who}`,sub}
    if (state.giftScene?.key === 'corgi') return {tone:'thanks',icon:'🐶',title:`MALING BAKSO! ${who}`,sub}
    return {tone:'thanks',icon:'🎁',title:'Makasih '+who+'!',sub}
  }
  if (state?.reminder) {
    const who = clipName(state.reminder.username, 16)
    return {tone: 'warn', icon: '⏳', title: 'YUK SELESAIKAN BAKSONYA!', sub: `${who}, teman-teman sudah antre!`}
  }
  if(state?.dialogue?.category==='SOFT_CTA'){
    return {tone:'tip',icon:'💬',title:'Ajakan Warung',sub:clipName(state.dialogue.text,78),dialogueId:state.dialogue.id}
  }
  if (state?.crownCoup) {
    const c = state.crownCoup
    return {tone:'thanks',icon:'👑',title:`TAKHTA BARU: ${clipName(c.username,13)}!`,sub:c.prevLeader?`Menggeser ${clipName(c.prevLeader,14)} dari #1!`:'Pemegang #1 Sultan Bakso!'}
  }
  if (state?.likeParty) {
    return {tone: 'thanks', icon: '🎉', title: 'Pesta Like!', sub: '500 suka terkumpul'}
  }
  if (state?.tables?.some(t => t.spilled)) {
    return {tone: 'spilled', icon: '🍽️', title: 'MEJA PENUH MANGKUK!', sub: 'Ketik BERSIH untuk bantu koki!'}
  }
  if (inspecting) {
    return {tone: 'warn', icon: '✨', title: 'MEJA SUDAH BERSIH', sub: 'Jangan iseng ketik BERSIH ya!'}
  }
  if (state?.drama) return {
    tone:'tip',icon:'🎭',title:state.drama.title,sub:clipName(state.drama.text,72),
    ...(state.dialogue?.category==='RANDOM_EVENT' && state.dialogue.text===state.drama.text
      ? {dialogueId:state.dialogue.id} : {})
  }
  if (state?.challenge) {
    const c = state.challenge
    const secs = Math.max(0, Math.ceil(c.remainingMs / 1000))
    const dialogueId = state.dialogue?.category === 'RANDOM_EVENT' && state.dialogue.text === c.text ? state.dialogue.id : undefined
    if (c.status === 'won') {
      return {tone: 'thanks', icon: '🎉', title: `TANTANGAN BERHASIL! (${c.progress}/${c.goal})`, sub: clipName(c.text, 78), ...(dialogueId ? {dialogueId} : {})}
    }
    if (c.status === 'expired') {
      return {tone: 'warn', icon: '⏰', title: 'TANTANGAN SELESAI', sub: clipName(c.text, 78), ...(dialogueId ? {dialogueId} : {})}
    }
    return {tone: 'tip', icon: '🎯', title: `TANTANGAN: ${c.progress}/${c.goal} ${c.label} · ${secs}d`, sub: clipName(c.text, 78), ...(dialogueId ? {dialogueId} : {})}
  }
  if (state?.dialogue && state.dialogue.category !== 'RANDOM_EVENT') return {tone:'thanks',icon:'💬',title:'Koki Warung',sub:clipName(state.dialogue.text,78),dialogueId:state.dialogue.id}
  if (state?.thanks) {
    const t = state.thanks
    const who = clipName(t.username, 12)
    if (t.kind === 'FOLLOW') return {tone: 'thanks', icon: '⭐', title: `Makasih ${who}!`, sub: 'Sudah follow Warung Bakso!'}
    if (t.kind === 'SHARE') return {tone: 'thanks', icon: '📢', title: `Makasih ${who}!`, sub: 'Sudah bagikan siaran ini!'}
    return {tone: 'thanks', icon: '❤️', title: `Makasih ${who}!`, sub: `${t.count ?? 1} tap-tap layar!`}
  }
  if (state?.weatherVote) {
    const wv = state.weatherVote
    const icons: Record<string, string> = {malam: '🌙', hujan: '🌧️', pagi: '🌅', warung: '☀️', angin: '🍃', petir: '⛈️'}
    const labels: Record<string, string> = {malam: 'MALAM', hujan: 'HUJAN', pagi: 'PAGI', warung: 'SIANG', angin: 'SORE', petir: 'PETIR'}
    const lbl = labels[wv.scene] ?? wv.scene.toUpperCase()
    return {
      tone: 'tip',
      icon: icons[wv.scene] ?? '🌦️',
      title: `VOTE ${lbl} (${wv.count}/${wv.target})`,
      sub: `Ketik ${lbl} bareng untuk ubah suasana warung!`
    }
  }
  return null
}

export function menuPageRows(menu:readonly {gift:string;action:string}[],page:number):string[] {
  const start=Math.max(0,Math.floor(page))*3
  return menu.slice(start,start+3).map(row=>row.gift+' · '+row.action)
}

export function createHud(stage: HTMLElement, onChefSpeech?: (speech: ChefSpeech) => void) {
  const callEl = stage.querySelector<HTMLElement>('#call')
  const boards = document.createElement('div')
  boards.className = 'boards'
  let spotlightEl: HTMLDivElement | null = null
  let cookPillEl: HTMLDivElement | null = null
  let chefBubbleEl: HTMLDivElement | null = null

  // Daftar 13 Gift berbaris statis 3 baris rapi di atas toko (Cuaca 4 | Lucu 4 | Sultan 5)
  const giftBoard = document.createElement('div')
  giftBoard.className = 'gift-board menu'
  const chipEls = new Map<string, HTMLElement>()

  const feverBar = document.createElement('div')
  feverBar.className = 'fever-bar'
  const feverTrack = document.createElement('div')
  feverTrack.className = 'fever-track'
  const feverFill = document.createElement('div')
  feverFill.className = 'fever-fill'
  feverTrack.append(feverFill)
  const feverText = document.createElement('span')
  feverText.className = 'fever-text'
  feverText.textContent = '🔥 FEVER 2× · 0%'
  feverBar.append(feverTrack, feverText)

  const rankCard = document.createElement('div')
  rankCard.className = 'card rank'
  const rankTitle = document.createElement('h2')
  rankTitle.textContent = '👑 Sultan Bakso'
  const rankBody = document.createElement('div')
  rankBody.className = 'card-body'
  rankCard.append(rankTitle, rankBody)

  const queueCard = document.createElement('div')
  queueCard.className = 'queue-card'
  queueCard.hidden = true
  const queueCardTitle = document.createElement('div')
  queueCardTitle.className = 'qc-title'
  const queueCardBody = document.createElement('div')
  queueCardBody.className = 'qc-body'
  queueCard.append(queueCardTitle, queueCardBody)

  boards.append(rankCard)
  stage.append(giftBoard, feverBar, boards, queueCard)
  const menuBook = createMenuBook(stage)

  let lastQueuePill = ''

  let lastMenu = ''
  let lastActiveGiftKey = ''
  let menuSource = ''
  let lastRank = ''
  let lastFever = ''
  let lastSpotlight = ''
  let lastCookPill = ''
  let lastChefBubble = ''
  let lastSpokenKey = ''
  let heldServe: {sessionId: string; key: string; text: string; expiresAtSec: number} | null = null
  let caption:SpeechCaption|null=null
  let shownDialogueId:number|undefined
  let lastTime=0
  let previousSession=''
  let lastSnap: Snapshot | undefined
  let lastOnline = false
  let lastInspecting = false

  function makeGiftRow(
    items: readonly {key?:string;icon?:string;gift:string;action:string}[],
    colClass: string
  ) {
    const row = document.createElement('div')
    row.className = `gift-row ${colClass}`
    for (const item of items) {
      const chip = document.createElement('div')
      chip.className = 'gift-chip'
      const title = document.createElement('span')
      title.className = 'gc-gift'
      title.textContent = `${item.icon ? item.icon + ' ' : ''}${item.gift}`
      const act = document.createElement('span')
      act.className = 'gc-act'
      act.textContent = item.action
      chip.append(title, act)
      if (item.key) chipEls.set(item.key, chip)
      row.append(chip)
    }
    return row
  }

  function syncMenu(snapshot:Snapshot,online:boolean,_timeSec:number){
    const paused = !online || snapshot.status !== 'running'
    giftBoard.classList.toggle('is-paused', paused)
    const menu=snapshot.state?.giftMenu??[]
    const source=JSON.stringify(menu)
    if(source!==menuSource || previousSession!==snapshot.sessionId){
      menuSource=source
      chipEls.clear()
      lastActiveGiftKey=''
      if(!menu.length){
        giftBoard.replaceChildren(makeGiftRow([{icon:'🎁',gift:'Gift LIVE',action:'Reaksi warung'}], 'cols-auto'))
      } else if (menu.length === 13) {
        // Pengelompokan 3 baris rapi sesuai Blueprint V3: Cuaca (4), Lucu (4), Sultan (5)
        giftBoard.replaceChildren(
          makeGiftRow(menu.slice(0, 4), 'cols-4'),
          makeGiftRow(menu.slice(4, 8), 'cols-4'),
          makeGiftRow(menu.slice(8, 13), 'cols-5')
        )
      } else if (menu.length <= 4) {
        giftBoard.replaceChildren(makeGiftRow(menu, 'cols-auto'))
      } else if (menu.length === 6) {
        giftBoard.replaceChildren(
          makeGiftRow(menu.slice(0, 3), 'cols-3'),
          makeGiftRow(menu.slice(3, 6), 'cols-3')
        )
      } else {
        const mid = Math.ceil(menu.length / 2)
        giftBoard.replaceChildren(
          makeGiftRow(menu.slice(0, mid), 'cols-4'),
          makeGiftRow(menu.slice(mid), 'cols-4')
        )
      }
    }
    const rawActiveKey = online && snapshot.status === 'running' ? (snapshot.state?.giftScene?.key ?? '') : ''
    const visualToMenuAlias: Record<string, string> = {giantbakso: 'parfum', tornado: 'donat'}
    const activeKey = chipEls.has(rawActiveKey) ? rawActiveKey : (visualToMenuAlias[rawActiveKey] ?? rawActiveKey)
    if (activeKey !== lastActiveGiftKey) {
      if (lastActiveGiftKey) {
        const prev = chipEls.get(lastActiveGiftKey)
        if (prev) prev.className = 'gift-chip'
      }
      if (activeKey) {
        const next = chipEls.get(activeKey)
        if (next) next.className = 'gift-chip is-active'
      }
      lastActiveGiftKey = activeKey
    }
  }

  function syncSpotlight(snapshot: Snapshot, online: boolean, inspecting: boolean, timeSec: number) {
    lastTime=timeSec
    const warn = !online || snapshot.status !== 'running'
    const spilled = Boolean(snapshot.state?.tables?.some(t => t.spilled))
    const nextMenu = warn
      ? formatMenuStatus(snapshot, online)
      : pickCallHint(timeSec, Boolean(snapshot.state?.queueS08), spilled)
    const isBookMode = snapshot.state?.giftMode === 'v4-hype'
    if (callEl) {
      callEl.hidden = isBookMode
      if (!isBookMode && nextMenu !== lastMenu) {
        callEl.classList.toggle('warn', warn)
        if (warn) callEl.textContent = nextMenu
        else callEl.innerHTML = nextMenu
        lastMenu = nextMenu
      }
    }
    if (isBookMode) {
      const bookFooter = warn
        ? 'Ketik <b>1–4 / BAKSO</b> (Pesan) · <b>BAYAR / KELUAR</b> (Selesai)'
        : nextMenu
      menuBook.update(snapshot, online, bookFooter, !warn && spilled)
    }
    const live=online && snapshot.status==='running'
    const closing=snapshot.state?.liveSession?.phase==='closing'
    const priority=Boolean(snapshot.state?.reminder || snapshot.state?.challenge || snapshot.state?.drama || snapshot.state?.dialogue?.category==='SOFT_CTA' || snapshot.state?.dialogue?.category==='RANDOM_EVENT')
    const spoken=live && !closing && !priority?caption:null
    const spot:SpotlightCard|null = spoken
      ? {
          tone:'thanks',
          icon:'💬',
          title:spoken.role==='chef'?'Koki Warung':'Pelanggan',
          sub:clipName(spoken.text,78),
          ...(snapshot.state?.dialogue && clipName(snapshot.state.dialogue.text,78)===clipName(spoken.text,78)
            ? {dialogueId:snapshot.state.dialogue.id} : {})
        }
      : live && !closing?resolveSpotlight(snapshot, inspecting, timeSec):null
    shownDialogueId=spot?.dialogueId
    const giftCompact = live && !spoken && Boolean(snapshot.state?.giftScene) && snapshot.state?.thanks?.kind === 'GIFT'
    const isDialogue = Boolean(spot && (spoken || spot.title === 'Koki Warung'))
    const sKey = spot ? `${spot.tone}|${spot.icon}|${spot.title}|${spot.sub}|${giftCompact ? 'c' : 'f'}|${isDialogue ? 'd' : 's'}` : ''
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
      spotlightEl.className = `spotlight ${spot.tone}${spoken ? ' caption' : ''}${isDialogue ? ' is-dialogue' : ''}${giftCompact ? ' is-gift-compact' : ''}`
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

    const pill = !isBookMode && !closing && !spot && !resolveChefSpeech(snapshot,online,timeSec) && !heldServe ? resolveCookPill(snapshot, online) : null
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
    if (rawSpeech?.kind === 'serve' || rawSpeech?.kind==='prepare') {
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

    const serverNeural = snapshot.state?.ttsEngine === 'neural-edge' || snapshot.state?.ttsEngine === 'azure-tts'
    const bubble = closing || spot || (snapshot.state?.tts && serverNeural) ? null : rawSpeech?.kind === 'serve'||rawSpeech?.kind==='prepare'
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
    const isV4 = snapshot.state?.giftMode === 'v4-hype'
    giftBoard.hidden = isV4
    feverBar.hidden = isV4
    menuBook.update(snapshot, online)
    if (!isV4) syncMenu(snapshot,online,timeSec)
    if(previousSession!==snapshot.sessionId || !online || snapshot.status!=='running') {caption=null;heldServe=null;lastSpokenKey=''}
    previousSession=snapshot.sessionId
    lastSnap = snapshot
    lastOnline = online
    lastInspecting = inspecting
    syncSpotlight(snapshot, online, inspecting, timeSec)

    const fv = snapshot.state?.fever
    const fPct = Math.max(0, Math.min(100, fv?.pct ?? 0))
    const fActive = Boolean(fv?.active)
    const fRem = fv?.remainingSec ?? 0
    const fKey = `${fPct}|${fActive}|${fRem}|${snapshot.status}`
    if (fKey !== lastFever) {
      lastFever = fKey
      feverBar.className = fActive ? 'fever-bar is-fever' : 'fever-bar'
      if (feverFill.style) feverFill.style.width = `${fActive ? 100 : fPct}%`
      feverText.textContent = fActive
        ? `🔥 FEVER 2× AKTIF · ${fRem}d`
        : `🔥 FEVER 2× · ${fPct}%`
    }

    const rRows = formatRankRows(snapshot)
    const rKey = rRows.map(r => `${r.name}:${r.score}`).join('\n')
    if (rKey !== lastRank) {
      lastRank = rKey
      if (rRows.length === 0) {
        const empty = document.createElement('div')
        empty.className = 'rank-empty'
        empty.textContent = 'Belum ada poin Bakso'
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
          score.title = `${r.score.split('p')[0]} poin Bakso · ${r.servedOrders} pesanan tersaji`
          row.append(name, score)
          return row
        }))
      }
    }

    const queueView=queueCardView(snapshot.state?.customers)
    const {rows:qRows}=queueView
    const qKey = `${queueView.title}|${qRows.map(r => `${r.pos}:${r.name}:${r.badge}`).join(',')}`
    if (qKey !== lastQueuePill) {
      lastQueuePill = qKey
      queueCard.hidden = false
      queueCardTitle.textContent=queueView.title
      if (qRows.length > 0) {
        queueCardBody.replaceChildren(...qRows.map(r => {
          const row = document.createElement('div')
          row.className = 'qc-row'
          const who = document.createElement('span')
          who.className = 'qc-name'
          who.textContent = `#${r.pos} @${r.name}`
          const bdg = document.createElement('span')
          bdg.className = 'qc-badge'
          bdg.textContent = r.badge
          row.append(who, bdg)
          return row
        }))
      } else {
        const empty=document.createElement('div')
        empty.className='qc-empty'
        empty.textContent=queueView.emptyText
        queueCardBody.replaceChildren(empty)
      }
    }
  }

  function tick(timeSec: number) {
    if (lastSnap){syncSpotlight(lastSnap, lastOnline, lastInspecting, timeSec);syncMenu(lastSnap,lastOnline,timeSec)}
  }

  function dispose() {
    menuBook.dispose()
    giftBoard.remove()
    feverBar.remove()
    boards.remove()
    queueCard.remove()
    spotlightEl?.remove()
    cookPillEl?.remove()
    chefBubbleEl?.remove()
  }

  function setCaption(value:SpeechCaption|null) {
    caption=value
    if(lastSnap) syncSpotlight(lastSnap,lastOnline,lastInspecting,lastTime)
  }
  return {update, tick, dispose, setCaption, shownDialogueId:()=>shownDialogueId}
}
