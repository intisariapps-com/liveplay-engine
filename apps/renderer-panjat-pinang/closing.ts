import type {PanjatSnapshot} from '../../packages/client/panjat-pinang.ts'

export type PanjatLiveSessionInfo = {
  durationSec: number
  elapsedSec: number
  remainingSec: number
  phase: 'open' | 'closing' | 'closed'
}

export function formatPanjatTimer(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`
}

/**
 * Progres turunnya Tirai Merah-Putih penutupan Panjat Pinang (0..1):
 * - 0 saat open atau sisa > 10 detik;
 * - naik halus 0 -> 1 pada 10 detik terakhir (10 -> 0);
 * - 1 penuh saat phase === 'closed'.
 */
export function panjatShutterProgress(live: PanjatLiveSessionInfo | undefined): number {
  if (!live || live.durationSec <= 0) return 0
  if (live.phase === 'closed') return 1
  if (live.phase !== 'closing' || live.remainingSec >= 10) return 0
  return Math.max(0, Math.min(1, (10 - live.remainingSec) / 10))
}

function setCssVar(el: HTMLElement, name: string, value: string) {
  if (typeof el.style.setProperty === 'function') el.style.setProperty(name, value)
  else (el.style as unknown as Record<string, string>)[name] = value
}

/**
 * Mengelola:
 * 1) Tirai Pembuka Merah-Putih (Opening Curtain 1,2 dtk) saat sesi berpindah ready -> running;
 * 2) Lencana Timer Sesi & Banner Hitung Mundur 30 Detik Terakhir;
 * 3) Tirai Penutup Merah-Putih 17-an (10 detik terakhir -> 100%) + Plakat Rekap Hall of Fame.
 */
export function createPanjatClosingOverlay(stage: HTMLElement) {
  // 1. Opening Curtain (buka tirai kiri-kanan saat ready -> running)
  const opening = document.createElement('div')
  opening.className = 'pp-opening'
  opening.hidden = true
  const openLeft = document.createElement('div')
  openLeft.className = 'pp-open-wing left'
  const openRight = document.createElement('div')
  openRight.className = 'pp-open-wing right'
  const openBadge = document.createElement('div')
  openBadge.className = 'pp-open-badge'
  openBadge.textContent = '🎋 ARENA PANJAT PINANG 3D DIBUKA!'
  opening.append(openLeft, openRight, openBadge)

  // 2. Timer Live Pill
  const timerPill = document.createElement('div')
  timerPill.className = 'pp-live-timer'
  timerPill.hidden = true

  // 3. Banner 30 detik terakhir
  const banner = document.createElement('div')
  banner.className = 'pp-closing-banner'
  banner.hidden = true
  const bannerTitle = document.createElement('b')
  const bannerSub = document.createElement('span')
  const bannerTrack = document.createElement('div')
  bannerTrack.className = 'pp-closing-track'
  const bannerFill = document.createElement('div')
  bannerFill.className = 'pp-closing-fill'
  bannerTrack.append(bannerFill)
  banner.append(bannerTitle, bannerSub, bannerTrack)

  // 4. Closing Curtain (Tirai Merah-Putih 17-an + Plakat Hall of Fame)
  const curtain = document.createElement('div')
  curtain.className = 'pp-curtain'
  curtain.hidden = true
  setCssVar(curtain, '--shutter', '0')

  const drapes = document.createElement('div')
  drapes.className = 'pp-curtain-drapes'

  const plaque = document.createElement('div')
  plaque.className = 'pp-closed-plaque'
  const badge = document.createElement('div')
  badge.className = 'pp-closed-badge'
  badge.textContent = '🌙 ACARA SELESAI · ARENA TUTUP'
  const heading = document.createElement('h2')
  heading.textContent = '🎋 PANJAT PINANG 3D NUSANTARA'
  const sub = document.createElement('p')
  sub.className = 'pp-closed-sub'
  sub.textContent = 'Terima kasih para pejuang & penjegal tiang! Sampai jumpa di LIVE berikutnya 🙏'
  const stats = document.createElement('div')
  stats.className = 'pp-closed-stats'
  const topList = document.createElement('div')
  topList.className = 'pp-closed-top'
  plaque.append(badge, heading, sub, stats, topList)

  const rail = document.createElement('div')
  rail.className = 'pp-curtain-rail'
  rail.textContent = '★ PANJAT PINANG 3D NUSANTARA · SAMPAI JUMPA ★'

  curtain.append(drapes, plaque, rail)
  stage.append(opening, timerPill, banner, curtain)

  let prevStatus = ''
  let prevSession = ''
  let openTimer: ReturnType<typeof setTimeout> | undefined
  let lastKey = ''
  let portalOverride = false

  function setPortalCurtain(ratio: number, meta: {phase: 'idle' | 'countdown' | 'transitioning' | 'opening'; targetTitle: string}) {
    if (meta.phase === 'idle' || (meta.phase === 'countdown' && ratio <= 0)) {
      if (portalOverride) {
        portalOverride = false
        curtain.hidden = true
        curtain.className = 'pp-curtain'
        setCssVar(curtain, '--shutter', '0')
        rail.textContent = '★ PANJAT PINANG 3D NUSANTARA · SAMPAI JUMPA ★'
        lastKey = ''
      }
      return
    }
    if (meta.phase === 'opening') {
      portalOverride = false
      curtain.hidden = true
      setCssVar(curtain, '--shutter', '0')
      rail.textContent = '★ PANJAT PINANG 3D NUSANTARA · SAMPAI JUMPA ★'
      openBadge.textContent = '🎋 ARENA PANJAT PINANG 3D DIBUKA!'
      triggerOpening()
      lastKey = ''
      return
    }
    portalOverride = true
    plaque.hidden = true
    curtain.hidden = false
    rail.textContent = meta.targetTitle ? `🌀 PINDAH KE ${meta.targetTitle.toUpperCase()}` : '🌀 MEMBUKA PORTAL…'
    curtain.className = ratio >= 1 ? 'pp-curtain is-closed' : 'pp-curtain'
    setCssVar(curtain, '--shutter', String(Math.max(0, Math.min(1, ratio))))
  }

  function triggerOpening() {
    if (openTimer) clearTimeout(openTimer)
    opening.hidden = false
    opening.className = 'pp-opening is-opening'
    openTimer = setTimeout(() => {
      openTimer = undefined
      opening.hidden = true
      opening.className = 'pp-opening'
    }, 1300)
  }

  function update(snapshot: PanjatSnapshot) {
    if (snapshot.sessionId !== prevSession) {
      prevSession = snapshot.sessionId
      prevStatus = snapshot.status
      if (openTimer) { clearTimeout(openTimer); openTimer = undefined }
      opening.hidden = true
      opening.className = 'pp-opening'
    } else if (prevStatus === 'ready' && snapshot.status === 'running') {
      triggerOpening()
    }
    prevStatus = snapshot.status

    if (portalOverride) return
    const live = snapshot.state?.liveSession
    const totalWins = snapshot.state?.totalWins ?? 0
    const wave = snapshot.state?.hype?.wave ?? 0
    const giftCount = snapshot.state?.coinStats?.giftCount ?? 0
    const top3 = (snapshot.state?.hallOfFame ?? []).slice(0, 3)
    const key = JSON.stringify({
      status: snapshot.status,
      live,
      totalWins,
      wave,
      giftCount,
      top3: top3.map(h => `${h.username}:${h.wins}`)
    })
    if (key === lastKey) return
    lastKey = key

    if (!live || live.durationSec <= 0) {
      timerPill.hidden = true
      banner.hidden = true
      curtain.hidden = true
      setCssVar(curtain, '--shutter', '0')
      return
    }

    const isClosed = live.phase === 'closed'
    const isClosing = live.phase === 'closing'

    timerPill.hidden = isClosed
    timerPill.className = isClosing ? 'pp-live-timer urgent' : 'pp-live-timer'
    timerPill.textContent = isClosing
      ? `🔔 Tutup ${formatPanjatTimer(live.remainingSec)}`
      : `⏱ LIVE ${formatPanjatTimer(live.remainingSec)}`

    banner.hidden = !isClosing
    if (isClosing) {
      const pct = Math.max(0, Math.min(100, (live.remainingSec / 30) * 100))
      bannerTitle.textContent = `🎪 ARENA TUTUP DALAM ${live.remainingSec} DETIK!`
      bannerSub.textContent = live.remainingSec <= 10
        ? 'Tirai Merah-Putih sedang turun… Terima kasih penonton!'
        : 'Dorongan terakhir! Siapa Juara Puncak penutup malam ini?'
      bannerFill.style.width = `${pct.toFixed(1)}%`
    }

    const progress = panjatShutterProgress(live)
    const showCurtain = progress > 0 || isClosed
    curtain.hidden = !showCurtain
    curtain.className = isClosed ? 'pp-curtain is-closed' : 'pp-curtain'
    setCssVar(curtain, '--shutter', String(progress))

    plaque.hidden = !isClosed
    if (isClosed) {
      const waveTag = wave > 0 ? ` · Wave ${wave}` : ''
      stats.textContent = `Juara Puncak: ${totalWins}×${waveTag} · Total Gift: ${giftCount} item`
      if (top3.length) {
        topList.replaceChildren(
          ...top3.map((h, i) => {
            const row = document.createElement('div')
            row.className = 'pp-closed-rank'
            const medal = i === 0 ? '👑' : i === 1 ? '🥈' : '🥉'
            row.textContent = `${medal} ${h.username} — ${h.wins}× puncak (${h.bestPrize})`
            return row
          })
        )
      } else {
        const empty = document.createElement('div')
        empty.className = 'pp-closed-rank'
        empty.textContent = '🎋 Sampai bertemu di lomba panjat berikutnya!'
        topList.replaceChildren(empty)
      }
    }
  }

  function dispose() {
    if (openTimer) clearTimeout(openTimer)
    opening.remove()
    timerPill.remove()
    banner.remove()
    curtain.remove()
  }

  return {update, setPortalCurtain, dispose}
}
