import type {PanjatGiftMenuItem, PanjatSnapshot} from '../../packages/client/panjat-pinang.ts'
import {createPanjatHypeHud} from './hype-hud.ts'
import {createPanjatMenuBook} from './menu-book.ts'

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
}

export function pickPanjatCallHint(timeSec: number, cliffhanger: boolean, isV2 = false): string {
  if (cliffhanger) return '⚠️ SELAMATKAN! Ketik <b>NAIK</b> (3×) rame-rame sekarang!'
  const hints = isV2
    ? [
        'Ketik <b>PINANG</b> ikut antre · <b>NAIK</b> / <b>LICIN</b> duel tiang!',
        '🎋 Lomba 17-an Interaktif · Ketik <b>1–6</b> atau <b>KAPUR</b> bantu lap oli!',
        'Ayo ketik <b>NAIK</b> bareng biar pemanjat tembus puncak 15m!'
      ]
    : [
        'Ketik <b>NAIK</b> bantu dorong · <b>LICIN</b> bikin tiang licin!',
        'Ketik <b>PINANG</b> untuk ikut antre manjat puncak 15m!',
        'Ketik <b>KAPUR</b> atau <b>NAIK</b> rame-rame biar juara tujuh belasan!'
      ]
  return hints[Math.floor(Math.max(0, timeSec) / 6) % hints.length]
}

/**
 * HUD Mobile-First 9:16 Panjat Pinang 3D:
 * - Daftar 14 Gift V1 dalam 4 baris kolom rapi (3+3 Helper + 4+4 Troll) + sorotan `.is-active`
 * - HUD V2 Akumulasi Energi + daftar opsi gift 3 baris × 3 kolom rapi
 * - Kartu Juara & Sultan #1 terpisah di kiri-tengah (`.pp-hof-card`, aman di atas zona chat)
 * - Kartu Antrian diperpanjang di kanan-bawah (`.pp-queue`, tampilkan hingga 8 antrian vertikal)
 * - Bar Fase Makro, Meteran Oli 0-100%, Meteran Vertikal 0-15m kanan, Banner Dinamis, CTA rotasi
 */
/** Menentukan badge reputasi & julukan 3D dinamis untuk pemanjat / VIP bundaran Panjat Pinang. */
export function resolvePanjatReputationBadge(
  userId: string | undefined,
  st: Partial<NonNullable<PanjatSnapshot['state']>> | undefined
): string {
  if (!userId || !st) return ''
  const topSultan = st.sultanBoard?.[0] as {id?: string; username: string} | undefined
  if (topSultan && (topSultan.id === userId || (st.climber?.id === userId && topSultan.username === st.climber.username))) return '👑 Sultan'
  const cue = st.lastChatCue as {userId?: string; username?: string; kind?: string} | undefined
  if (cue && (cue.userId === userId || (st.climber?.id === userId && cue.username === st.climber.username))) {
    if (cue.kind === 'licin') return '🛢️ Ratu Oli'
    if (cue.kind === 'kapur' || cue.kind === 'naik') return '🛡️ Pahlawan Kapur'
  }
  if (st.activeGift?.username && st.climber?.id === userId && st.activeGift.username === st.climber.username) {
    return st.activeGift.side === 'troll' ? '🛢️ Ratu Oli' : '🛡️ Pahlawan Kapur'
  }
  if (st.climber?.id === userId && st.climber.vip) return '⭐ Setia'
  if (st.queue?.some(q => q.id === userId && q.vip)) return '⭐ Setia'
  return ''
}

export function createPanjatHud(stage: HTMLElement) {
  const params = typeof location !== 'undefined' ? new URLSearchParams(location.search) : null
  const showGiftGrid = params?.get('showGiftGrid') === '1'
  const facecamSafe = params?.get('facecam') === '1'
  stage.classList?.toggle?.('pp-safe-fyp', !showGiftGrid)
  stage.classList?.toggle?.('pp-facecam-safe', facecamSafe)

  const phaseBar = document.createElement('div')
  phaseBar.className = 'pp-phase'

  const giftBoard = document.createElement('div')
  giftBoard.className = 'pp-gifts'
  const chipMap = new Map<string, {el: HTMLElement; side: 'helper' | 'troll'}>()

  const oilBar = document.createElement('div')
  oilBar.className = 'pp-oil'
  const oilFill = document.createElement('div')
  oilFill.className = 'pp-oil-fill'
  const oilText = document.createElement('span')
  oilText.className = 'pp-oil-text'
  oilBar.append(oilFill, oilText)

  const banner = document.createElement('div')
  const followInvite = document.createElement('div')
  followInvite.className = 'pp-break-follow'
  followInvite.hidden = true
  followInvite.textContent = 'Belum follow? Follow akun ini untuk LIVE berikutnya.'

  const boostFeedEl = document.createElement('div')
  boostFeedEl.className = 'pp-boost-feed'
  boostFeedEl.hidden = true

  banner.className = 'pp-banner'
  banner.hidden = true

  const meter = document.createElement('div')
  meter.className = 'pp-meter'
  const turnTimerEl = document.createElement('span')
  turnTimerEl.className = 'pp-turn-timer'
  turnTimerEl.hidden = true
  const meterTrack = document.createElement('div')
  meterTrack.className = 'pp-meter-track'
  const meterPin = document.createElement('div')
  meterPin.className = 'pp-meter-pin'
  const meterVal = document.createElement('span')
  meterVal.className = 'pp-meter-val'
  meterTrack.append(meterPin)
  meter.append(turnTimerEl, meterVal, meterTrack)

  const callEl = document.createElement('div')
  callEl.className = 'pp-call'

  // Kartu Juara & Sultan #1 khusus di kiri tengah (terpisah dari Antrian)
  const hofCard = document.createElement('div')
  hofCard.className = 'pp-hof-card'
  const hofTitle = document.createElement('div')
  hofTitle.className = 'pp-hof-head'
  hofTitle.textContent = '🏆 JUARA & SULTAN'
  const hofLine = document.createElement('div')
  hofLine.className = 'pp-q-hof'
  const hofRows = document.createElement('div')
  hofRows.className = 'pp-hof-rows'
  hofCard.append(hofTitle, hofLine, hofRows)

  // Kartu Antrian diperpanjang di kanan bawah (hingga 8 slot vertikal)
  const queueCard = document.createElement('div')
  queueCard.className = 'pp-queue'
  const queueTitle = document.createElement('div')
  queueTitle.className = 'pp-q-head'
  const queueList = document.createElement('div')
  queueList.className = 'pp-q-body'
  const queueRows = document.createElement('div')
  queueRows.className = 'pp-q-rows'
  queueCard.append(queueTitle, queueList, queueRows)

  stage.append(phaseBar, giftBoard, oilBar, banner, boostFeedEl, followInvite, meter, hofCard, callEl, queueCard)
  const hypeHud = createPanjatHypeHud(stage)
  const menuBook = createPanjatMenuBook(stage)

  let menuSource = ''
  let lastActiveKey = ''
  let lastCall = ''
  let lastQueueRowsKey = ''
  let lastHofRowsKey = '__init__'
  let lastBoostFeedKey = ''

  function makeRow(items: readonly PanjatGiftMenuItem[], colsClass: string) {
    const row = document.createElement('div')
    row.className = `pp-gift-row ${colsClass}`
    for (const item of items) {
      const chip = document.createElement('div')
      chip.className = `pp-chip ${item.side}`
      const t1 = document.createElement('span')
      t1.className = 'pp-g-name'
      t1.textContent = `${item.icon} ${item.gift}`
      const t2 = document.createElement('span')
      t2.className = 'pp-g-fx'
      t2.textContent = item.action
      chip.append(t1, t2)
      chipMap.set(item.key, {el: chip, side: item.side})
      row.append(chip)
    }
    return row
  }

  function syncMenu(items: readonly PanjatGiftMenuItem[], activeKey: string, paused: boolean) {
    giftBoard.classList.toggle('is-paused', paused)
    const src = JSON.stringify(items)
    if (src !== menuSource) {
      menuSource = src
      chipMap.clear()
      lastActiveKey = ''
      const helpers = items.filter(g => g.side === 'helper')
      const trolls = items.filter(g => g.side === 'troll')
      const rows: HTMLElement[] = []
      // Susun 4 baris kolom rapi: Helper 3+3 (tidak lagi sempit cols-6) + Troll 4+4
      if (helpers.length > 3) {
        const mid = Math.ceil(helpers.length / 2)
        rows.push(makeRow(helpers.slice(0, mid), 'cols-3'))
        rows.push(makeRow(helpers.slice(mid), 'cols-3'))
      } else if (helpers.length) {
        rows.push(makeRow(helpers, 'cols-3'))
      }
      if (trolls.length > 4) {
        rows.push(makeRow(trolls.slice(0, 4), 'cols-4'))
        rows.push(makeRow(trolls.slice(4), 'cols-4'))
      } else if (trolls.length) {
        rows.push(makeRow(trolls, 'cols-4'))
      }
      giftBoard.replaceChildren(...rows)
    }
    const visualToMenuAlias: Record<string, string> = {
      donat: 'topi',
      corgi: 'confetti',
      kacamata: 'confetti',
      jarihati: 'parfum',
      coffee: 'rose',
      cabai: 'rose',
      petir: 'rose',
      eskrim: 'rose'
    }
    const resolvedKey = activeKey && !chipMap.has(activeKey) ? (visualToMenuAlias[activeKey] ?? activeKey) : activeKey
    if (resolvedKey !== lastActiveKey) {
      if (lastActiveKey) {
        const prev = chipMap.get(lastActiveKey)
        if (prev) prev.el.className = `pp-chip ${prev.side}`
      }
      if (resolvedKey) {
        const next = chipMap.get(resolvedKey)
        if (next) next.el.className = `pp-chip ${next.side} is-active`
      }
      lastActiveKey = resolvedKey
    }
  }

  function update(snapshot: PanjatSnapshot, online: boolean, timeSec = 0) {
    const st = snapshot.state
    const live = online && snapshot.status === 'running'
    if (!st) return

    const rem = Math.max(0, st.phase.totalSec - st.phase.elapsedSec)
    const multTag = st.phase.scoreMultiplier > 1 ? ` · ${st.phase.scoreMultiplier}×` : ''
    phaseBar.textContent = `${st.phase.label}${multTag} · ⏱ ${formatClock(rem)}`

    const isV2 = st.giftMode === 'v2-hype' && Boolean(st.hype)
    menuBook.update(snapshot, timeSec)
    hypeHud.update(snapshot, online)
    giftBoard.hidden = isV2
    if (!isV2) {
      syncMenu(st.giftMenu, live ? (st.activeGift?.key ?? '') : '', !live)
    }

    // Meteran Kadar Oli 0-100%
    const oilZone = st.oilLevel > 70 ? 'high' : st.oilLevel > 30 ? 'mid' : 'low'
    oilBar.className = `pp-oil ${oilZone}`
    if (oilFill.style) oilFill.style.width = `${st.oilLevel}%`
    oilText.textContent = `🛢️ Kadar Oli Tiang: ${st.oilLevel}% (${oilZone === 'high' ? 'Banjir Oli!' : oilZone === 'mid' ? 'Licin' : 'Kesat'})`

    followInvite.hidden = !live || st.runState !== 'BREAK'
    // Meteran Vertikal 0-15m
    const pct = Math.max(0, Math.min(100, (st.heightM / st.maxHeightM) * 100))
    if (meterPin.style) meterPin.style.bottom = `${pct}%`
    meterVal.textContent = `${st.heightM.toFixed(1)}m`

    // Banner Dinamis (Penutup Sesi / Cliffhanger / Gift Aktif)
    if (!live) {
      banner.hidden = false
      banner.className = 'pp-banner warn'
      banner.textContent = !online ? 'Koneksi terputus — menyambung ulang…' : snapshot.status === 'paused' ? '⏸️ Sesi Dijeda' : '🎋 Siap Dimulai — Tekan Mulai di Dashboard'
    } else if (st.runState === 'CALLING' || st.runState === 'COUNTDOWN' || st.runState === 'BREAK') {
      const c = st.sessionControl
      banner.hidden = false
      banner.className = 'pp-banner info'
      const seconds = Math.ceil((c?.remainingMs ?? 0) / 1000)
      if (st.runState === 'CALLING') banner.textContent = `@${c?.username ?? 'Peserta'}, ketik HADIR atau TAP LAYAR · ${seconds} detik`
      else if (st.runState === 'COUNTDOWN') banner.textContent = `@${c?.username ?? 'Peserta'} · ${seconds}`
      else if (c?.phase === 'break-tap') banner.textContent = `Istirahat · Tap layar ${c.progress.toLocaleString('id-ID')} / ${c.target.toLocaleString('id-ID')} · ${seconds} detik`
      else if (c?.phase === 'break-comments') banner.textContent = `Kirim komentar baru · ${c.progress} / ${c.target} akun · ${seconds} detik`
      else if (c?.phase === 'break-reading') banner.textContent = c.reading ? `${c.reading.username} · ${c.reading.text}` : `Istirahat · Membaca komentar · ${seconds} detik`
      else if (c?.phase === 'break-qa') banner.textContent = `Istirahat · Tanya Jawab MC · ${seconds} detik`
      else banner.textContent = c?.outcome === 'timeout' ? `Waktu komentar habis · ${c.progress} / ${c.target} · Antrean segera lanjut` : 'Target tercapai · Antrean segera lanjut'
    } else if (st.runState === 'FAIL_SPLASH') {
      banner.hidden = false
      banner.className = 'pp-banner fail'
      const by = st.lastOutcome?.by ? ` Dikerjain @${st.lastOutcome.by}` : ''
      banner.textContent = `💀 @${st.lastOutcome?.climber ?? 'Pemanjat'} NYEBUR!${by}`
    } else if (st.runState === 'WIN_SUMMIT') {
      banner.hidden = false
      banner.className = 'pp-banner win'
      banner.textContent = `🏆 @${st.lastOutcome?.climber ?? 'Pemanjat'} JUARA PUNCAK! Hadiah: ${st.lastOutcome?.prize ?? 'Hadiah 17-an'}`
    } else if (st.runState === 'HANDOVER') {
      banner.hidden = false
      banner.className = 'pp-banner info'
      banner.textContent = st.sessionControl?.lastMissed ? `@${st.sessionControl.lastMissed} ${st.sessionControl.lastMissedFinal ? 'tiket terlewat' : 'belum merespons'} · Panggilan berikutnya segera dimulai` : `🔄 ${st.climber ? "@" + st.climber.username + " selesai · " : ""}Pergantian Pemanjat… (${st.stateRemainingSec.toFixed(1)}d)`
    } else if (st.cliffhanger.active) {
      banner.hidden = false
      banner.className = 'pp-banner cliff'
      banner.textContent = `⚠️ PEGANGAN 1 TANGAN! ${st.cliffhanger.remainingSec.toFixed(1)}d · Ketik NAIK (${st.cliffhanger.rescuesNeeded}×)!`
    } else if (st.activeGift?.eventId.startsWith('pp-hype-')) {
      banner.hidden = false
      banner.className = 'pp-banner hype'
      banner.textContent = `⚡ PENENTU LEDAKAN: @${st.activeGift.username} · ${st.activeGift.giftName}!`
    } else if (st.hype?.crownCoup) {
      banner.hidden = false
      banner.className = 'pp-banner coup'
      banner.textContent = `👑 TAKHTA BARU: @${st.hype.crownCoup.username}! Menggeser @${st.hype.crownCoup.prevLeader}!`
    } else if (st.activeGift) {
      banner.hidden = false
      banner.className = `pp-banner ${st.activeGift.side}`
      banner.textContent = `${st.activeGift.side === 'helper' ? '💚' : '🔥'} @${st.activeGift.username} kirim ${st.activeGift.count}× ${st.activeGift.giftName}!`
    } else if (st.lastChatCue) {
      banner.hidden = false
      const cue = st.lastChatCue
      const iconMap: Record<string, string> = {
        pinang: '🎋',
        naik: '⬆️',
        licin: '🛢️',
        kapur: '🤍',
        keluar: '🏳️',
        weather: '🌦️',
        emote: st.crowdEmote?.kind === 'dance' ? '💃' : st.crowdEmote?.kind === 'jump' ? '🦘' : st.crowdEmote?.kind === 'laugh' ? '😂' : '📣'
      }
      const icon = iconMap[cue.kind] ?? '💬'
      banner.className = cue.kind === 'naik' || cue.kind === 'kapur' ? 'pp-banner helper' : cue.kind === 'licin' ? 'pp-banner troll' : 'pp-banner info'
      banner.textContent = `${icon} @${cue.username} ${cue.detail}`
    } else if (st.weatherVote) {
      banner.hidden = false
      const wv = st.weatherVote
      const labels: Record<string, string> = {day: 'PAGI', sunset: 'SORE', night: 'MALAM', storm: 'HUJAN BADAI'}
      banner.className = 'pp-banner info'
      banner.textContent = `🌦️ VOTE ${labels[wv.kind] ?? wv.kind}: ${wv.count}/${wv.target} — ketik ${labels[wv.kind] ?? wv.kind}!`
    } else {
      banner.hidden = true
    }

    // Feed Multi-Pendorong Simultan (hingga 4 pil ringan sekaligus — PP-ANTISTATIC-V2)
    const feedItems = live && st.runState === 'CLIMBING' ? (st.boostFeed ?? []) : []
    const feedKey = feedItems.map(i => `${i.id}:${i.count}:${i.boostM ?? ''}`).join('|')
    if (feedKey !== lastBoostFeedKey) {
      lastBoostFeedKey = feedKey
      boostFeedEl.hidden = feedItems.length === 0
      if (feedItems.length > 0) {
        const nodes = feedItems.map(item => {
          const pill = document.createElement('div')
          const tone = item.kind === 'licin' ? 'troll' : item.kind === 'self-tap' ? 'self' : 'helper'
          pill.className = `pp-boost-pill ${tone}`
          const icon = item.kind === 'self-tap' ? '💪' : item.kind === 'tap' ? '❤️' : item.kind === 'naik' ? '⬆️' : item.kind === 'kapur' ? '🤍' : '🛢️'
          const detail = item.kind === 'self-tap'
            ? `+${(item.boostM ?? 0.15).toFixed(2)}m (Tap Sendiri!)`
            : item.kind === 'tap'
              ? `bantu dorong (${item.count} tap)`
              : item.kind === 'naik'
                ? 'dorong NAIK!'
                : item.kind === 'kapur'
                  ? 'gosok KAPUR'
                  : 'siram LICIN!'
          pill.textContent = `${icon} @${item.username} ${detail}`
          return pill
        })
        boostFeedEl.replaceChildren(...nodes)
      } else {
        boostFeedEl.replaceChildren()
      }
    }

    // CTA Rotasi
    const nextCall = !live
      ? (!online ? 'Menyambung ulang…' : 'Siap dimulai')
      : pickPanjatCallHint(timeSec, st.cliffhanger.active, isV2)
    if (nextCall !== lastCall) {
      lastCall = nextCall
      callEl.className = live ? (st.cliffhanger.active ? 'pp-call danger' : 'pp-call') : 'pp-call warn'
      if (live) callEl.innerHTML = nextCall
      else callEl.textContent = nextCall
    }

    // Widget Antrian Diperpanjang (kanan bawah, tampilkan hingga 8 baris vertikal)
    const repBadge = resolvePanjatReputationBadge(st.climber?.id, st)
    const climberLabel = st.climber ? `${repBadge ? repBadge + ' · ' : st.climber.vip ? '👑 ' : ''}@${st.climber.username}` : 'Ketik PINANG / Follow'
    const bufTag = st.giftBufferCount > 0 ? ` · ⏳ Buffer ${st.giftBufferCount}` : ''
    queueTitle.textContent = `🧗 ${climberLabel}${bufTag}`
    if (st.queue.length === 0) {
      queueList.textContent = isV2
        ? '📋 Antrian 0/8 — ketik PINANG / Follow!'
        : '📋 Antrian kosong — ketik PINANG!'
      if (lastQueueRowsKey !== 'empty') {
        lastQueueRowsKey = 'empty'
        queueRows.replaceChildren()
      }
    } else {
      if (isV2 && st.queueMeta) {
        const poolTag = st.queueMeta.poolCount > 0 ? ` (+${st.queueMeta.poolCount} Pool)` : ''
        queueList.textContent = `📋 Antrian ${st.queueMeta.activeCount}/${st.queueMeta.maxSlots} · ⏳ ~${st.queueMeta.estWaitMin} mnt${poolTag}`
      } else {
        queueList.textContent = `📋 Antrian (${st.queue.length} pemanjat)`
      }
      const visibleQ = st.queue.slice(0, 8)
      const extraCount = Math.max(0, st.queue.length - visibleQ.length)
      const qKey = visibleQ.map(c => `${c.vip ? 'V' : ''}${c.username}`).join('|') + `|${extraCount}`
      if (qKey !== lastQueueRowsKey) {
        lastQueueRowsKey = qKey
        const els: HTMLElement[] = visibleQ.map((c, i) => {
          const item = document.createElement('div')
          item.className = c.vip ? 'pp-q-item is-vip' : 'pp-q-item'
          item.textContent = `#${i + 1} ${c.vip ? '👑 ' : ''}@${c.username} · ANTRE`
          return item
        })
        if (extraCount > 0) {
          const moreEl = document.createElement('div')
          moreEl.className = 'pp-q-more'
          moreEl.textContent = `+${extraCount} lainnya menunggu giliran`
          els.push(moreEl)
        }
        queueRows.replaceChildren(...els)
      }
    }

    // Timer Mundur Giliran Pemanjat (Anti-Stall 60d + Warning 15d + Sudden Death 10d)
    if (live && st.runState === 'CLIMBING' && st.climber && typeof st.turnRemainingSec === 'number') {
      turnTimerEl.hidden = false
      turnTimerEl.textContent = `⏱ ${st.turnRemainingSec}d`
      turnTimerEl.className = st.turnUrgency === 'sudden-death'
        ? 'pp-turn-timer is-danger'
        : st.turnUrgency === 'warning'
          ? 'pp-turn-timer is-warning'
          : 'pp-turn-timer'
    } else {
      turnTimerEl.hidden = true
    }

    // Kartu Juara & Sultan #1 khusus di kiri-tengah
    const topSultan = st.sultanBoard?.[0]
    if (isV2 && topSultan) {
      hofLine.textContent = `👑 Sultan #1: @${topSultan.username} · ${topSultan.score}🏆`
    } else if (st.hallOfFame.length > 0) {
      hofLine.textContent = `👑 Juara #1: @${st.hallOfFame[0].username} · ${st.hallOfFame[0].wins}×`
    } else {
      hofLine.textContent = isV2 ? '👑 Sultan #1: Menunggu skor' : '👑 Juara #1: Belum ada'
    }

    const medals = ['🥇', '🥈', '🥉']
    const topHof = st.hallOfFame.slice(0, 3)
    const hofKey = topHof.map(h => `${h.username}:${h.wins}`).join('|')
    if (hofKey !== lastHofRowsKey) {
      lastHofRowsKey = hofKey
      if (topHof.length === 0) {
        const emptyEl = document.createElement('div')
        emptyEl.className = 'pp-hof-empty'
        emptyEl.textContent = 'Belum ada juara puncak'
        hofRows.replaceChildren(emptyEl)
      } else {
        const els = topHof.map((h, i) => {
          const row = document.createElement('div')
          row.className = i === 0 ? 'pp-hof-item is-first' : 'pp-hof-item'
          row.textContent = `${medals[i] ?? '🏅'} @${h.username} · ${h.wins}×`
          return row
        })
        hofRows.replaceChildren(...els)
      }
    }
  }

  function dispose() {
    hypeHud.dispose()
    menuBook.dispose()
    phaseBar.remove()
    giftBoard.remove()
    oilBar.remove()
    banner.remove()
    boostFeedEl.remove()
    followInvite.remove()
    meter.remove()
    hofCard.remove()
    callEl.remove()
    queueCard.remove()
  }

  return {update, dispose}
}
