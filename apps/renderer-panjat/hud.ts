import type {PanjatGiftMenuItem, PanjatSnapshot} from '../../packages/client/panjat-pinang.ts'
import {createPanjatHypeHud} from './hype-hud.ts'

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec))
  const m = Math.floor(s / 60)
  const r = s % 60
  return `${String(m).padStart(2, '0')}:${String(r).padStart(2, '0')}`
}

export function pickPanjatCallHint(timeSec: number, cliffhanger: boolean, isV2 = false): string {
  if (cliffhanger) return '⚠️ SELAMATKAN! Ketik <b>NAIK</b> (3×) atau kirim Helper!'
  const hints = isV2
    ? [
        'Ketik <b>PINANG</b> daftar antre · <b>NAIK</b> / <b>LICIN</b> duel tiang!',
        'Tap <b>❤️ Like</b> (Lap Kapur +25⚡) · <b>➕ Follow</b> / <b>↗️ Share</b> Fast-Track!',
        'Kirim <b>🎁 Gift apa saja</b> (1k=+15⚡) · <b>≥10k VIP #1</b>!'
      ]
    : [
        'Ketik <b>NAIK</b> bantu dorong · <b>LICIN</b> bikin licin!',
        'Kirim <b>🌹 Rose</b> (1 koin) untuk antre manjat!',
        'Kirim <b>🧴 Parfum</b> (20 koin) salip VIP #1!'
      ]
  return hints[Math.floor(Math.max(0, timeSec) / 6) % hints.length]
}

/**
 * HUD Mobile-First 9:16 Panjat Pinang 3D (Fase 5 · v0.7.0-beta):
 * - Daftar 14 Gift berbaris statis rapi 2 kubu (6 Helper hijau/emas + 8 Troll merah/ungu) + sorotan `.is-active`
 * - Bar Fase Makro + timer, Meteran Oli 0-100%, Meteran Vertikal 0-15m kanan
 * - Peringatan Cliffhanger, Banner Penutup (NYEBUR! / JUARA PUNCAK! / HANDOVER)
 * - CTA `#call` rotasi + Widget Giliran, Antrian, Buffer & Hall of Fame di kanan bawah.
 */
export function createPanjatHud(stage: HTMLElement) {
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
  banner.className = 'pp-banner'
  banner.hidden = true

  const meter = document.createElement('div')
  meter.className = 'pp-meter'
  const meterTrack = document.createElement('div')
  meterTrack.className = 'pp-meter-track'
  const meterPin = document.createElement('div')
  meterPin.className = 'pp-meter-pin'
  const meterVal = document.createElement('span')
  meterVal.className = 'pp-meter-val'
  meterTrack.append(meterPin)
  meter.append(meterVal, meterTrack)

  const callEl = document.createElement('div')
  callEl.className = 'pp-call'

  const queueCard = document.createElement('div')
  queueCard.className = 'pp-queue'
  const queueTitle = document.createElement('div')
  queueTitle.className = 'pp-q-head'
  const queueList = document.createElement('div')
  queueList.className = 'pp-q-body'
  const hofLine = document.createElement('div')
  hofLine.className = 'pp-q-hof'
  queueCard.append(queueTitle, queueList, hofLine)

  stage.append(phaseBar, giftBoard, oilBar, banner, meter, callEl, queueCard)
  const hypeHud = createPanjatHypeHud(stage)

  let menuSource = ''
  let lastActiveKey = ''
  let lastCall = ''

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
      if (helpers.length) rows.push(makeRow(helpers, helpers.length === 6 ? 'cols-6' : 'cols-4'))
      if (trolls.length > 4) {
        rows.push(makeRow(trolls.slice(0, 4), 'cols-4'))
        rows.push(makeRow(trolls.slice(4), 'cols-4'))
      } else if (trolls.length) {
        rows.push(makeRow(trolls, 'cols-4'))
      }
      giftBoard.replaceChildren(...rows)
    }
    if (activeKey !== lastActiveKey) {
      if (lastActiveKey) {
        const prev = chipMap.get(lastActiveKey)
        if (prev) prev.el.className = `pp-chip ${prev.side}`
      }
      if (activeKey) {
        const next = chipMap.get(activeKey)
        if (next) next.el.className = `pp-chip ${next.side} is-active`
      }
      lastActiveKey = activeKey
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

    // Meteran Vertikal 0-15m
    const pct = Math.max(0, Math.min(100, (st.heightM / st.maxHeightM) * 100))
    if (meterPin.style) meterPin.style.bottom = `${pct}%`
    meterVal.textContent = `${st.heightM.toFixed(1)}m`

    // Banner Dinamis (Penutup Sesi / Cliffhanger / Gift Aktif)
    if (!live) {
      banner.hidden = false
      banner.className = 'pp-banner warn'
      banner.textContent = !online ? 'Koneksi terputus — menyambung ulang…' : snapshot.status === 'paused' ? '⏸️ Sesi Dijeda' : '🎋 Siap Dimulai — Tekan Mulai di Dashboard'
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
      banner.textContent = `🔄 Pergantian Pemanjat… (${st.stateRemainingSec.toFixed(1)}d)`
    } else if (st.cliffhanger.active) {
      banner.hidden = false
      banner.className = 'pp-banner cliff'
      banner.textContent = `⚠️ PEGANGAN 1 TANGAN! ${st.cliffhanger.remainingSec.toFixed(1)}d · Ketik NAIK (${st.cliffhanger.rescuesNeeded}×)!`
    } else if (st.hype?.crownCoup) {
      banner.hidden = false
      banner.className = 'pp-banner coup'
      banner.textContent = `👑 TAKHTA BARU: @${st.hype.crownCoup.username}! Menggeser @${st.hype.crownCoup.prevLeader}!`
    } else if (st.activeGift) {
      banner.hidden = false
      const isHypeBurst = st.activeGift.eventId.startsWith('pp-hype-')
      banner.className = isHypeBurst ? 'pp-banner hype' : `pp-banner ${st.activeGift.side}`
      banner.textContent = isHypeBurst
        ? `⚡ PENENTU LEDAKAN: @${st.activeGift.username} · ${st.activeGift.giftName}!`
        : `${st.activeGift.side === 'helper' ? '💚' : '🔥'} @${st.activeGift.username} kirim ${st.activeGift.count}× ${st.activeGift.giftName}!`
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

    // Widget Giliran, Antrian Terbatas (X/8 + Pool), Buffer & Sultan/Hall of Fame
    const climberLabel = st.climber ? `${st.climber.vip ? '👑 ' : ''}@${st.climber.username}` : (isV2 ? 'Ketik PINANG / Follow' : 'Menunggu Rose / NAIK')
    const bufTag = st.giftBufferCount > 0 ? ` · ⏳ Buffer ${st.giftBufferCount}` : ''
    queueTitle.textContent = `🧗 ${climberLabel}${bufTag}`
    if (st.queue.length === 0) {
      queueList.textContent = isV2
        ? '📋 Antrian 0/8 — ketik PINANG / Follow / Share!'
        : '📋 Antrian kosong — kirim 🌹 Rose (1k)!'
    } else {
      const topQ = st.queue.slice(0, 3).map((c, i) => `${i + 1}. ${c.vip ? '👑' : ''}@${c.username}`).join(' · ')
      if (isV2 && st.queueMeta) {
        const poolTag = st.queueMeta.poolCount > 0 ? ` (+${st.queueMeta.poolCount} Pool)` : ''
        queueList.textContent = `📋 Antrian ${st.queueMeta.activeCount}/${st.queueMeta.maxSlots} · ⏳ ~${st.queueMeta.estWaitMin} mnt${poolTag}: ${topQ}`
      } else {
        const more = st.queue.length > 3 ? ` +${st.queue.length - 3}` : ''
        queueList.textContent = `📋 Antrian (${st.queue.length}): ${topQ}${more}`
      }
    }
    const topSultan = st.sultanBoard?.[0]
    if (isV2 && topSultan) {
      const hofTag = st.hallOfFame[0] ? ` · 🏆 ${st.hallOfFame[0].username} (${st.hallOfFame[0].wins}×)` : ''
      hofLine.textContent = `👑 Sultan #1: @${topSultan.username} (${topSultan.score}🏆)${hofTag}`
    } else if (st.hallOfFame.length > 0) {
      const top = st.hallOfFame.slice(0, 2).map(h => `🏆 ${h.username} (${h.wins})`).join(' · ')
      hofLine.textContent = top
    } else {
      hofLine.textContent = isV2 ? '👑 Sultan Pinang: Belum ada skor' : '🏆 Hall of Fame: Belum ada juara puncak'
    }
  }

  function dispose() {
    hypeHud.dispose()
    phaseBar.remove()
    giftBoard.remove()
    oilBar.remove()
    banner.remove()
    meter.remove()
    callEl.remove()
    queueCard.remove()
  }

  return {update, dispose}
}
