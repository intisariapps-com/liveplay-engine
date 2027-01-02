import type {Snapshot} from '../../packages/client/index.ts'

export type LiveSessionInfo = {
  durationSec: number
  elapsedSec: number
  remainingSec: number
  phase: 'open' | 'closing' | 'closed'
  ordersClosed?: boolean
  farewell?: boolean
}

export function formatSessionTimer(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = s % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(sec)}` : `${pad(m)}:${pad(sec)}`
}

/**
 * Mengembalikan progres turunnya Rolling Shutter penutupan warung (0..1):
 * - 0 saat warung buka atau sisa waktu >= 5 detik (memberi panggung bagi koki menyapa);
 * - meningkat halus 0 -> 1 pada 5 detik terakhir (5 -> 0);
 * - 1 penuh saat phase === 'closed'.
 */
export function closingShutterProgress(live: LiveSessionInfo | undefined): number {
  if (!live || live.durationSec <= 0) return 0
  if (live.phase === 'closed') return 1
  if (live.phase !== 'closing' || live.remainingSec >= 5) return 0
  return Math.max(0, Math.min(1, (5 - live.remainingSec) / 5))
}

function setCssVar(el: HTMLElement, name: string, value: string) {
  if (typeof el.style.setProperty === 'function') el.style.setProperty(name, value)
  else (el.style as unknown as Record<string, string>)[name] = value
}

/**
 * Mengelola HUD Timer Sesi Live, Banner Hitung Mundur 30 Detik Terakhir,
 * serta Animasi Tirai Rolling Shutter Menutup + Rekap Sesi Akhir.
 */
export function createClosingOverlay(stage: HTMLElement) {
  const timerPill = document.createElement('div')
  timerPill.className = 'live-timer'
  timerPill.hidden = true

  const closingBanner = document.createElement('div')
  closingBanner.className = 'closing-banner'
  closingBanner.hidden = true
  const closingTitle = document.createElement('b')
  const closingSub = document.createElement('span')
  const closingTrack = document.createElement('div')
  closingTrack.className = 'closing-bar-track'
  const closingFill = document.createElement('div')
  closingFill.className = 'closing-bar-fill'
  closingTrack.append(closingFill)
  closingBanner.append(closingTitle, closingSub, closingTrack)

  const shutter = document.createElement('div')
  shutter.className = 'closing-shutter'
  shutter.hidden = true
  setCssVar(shutter, '--shutter', '0')

  const slats = document.createElement('div')
  slats.className = 'shutter-slats'

  const plaque = document.createElement('div')
  plaque.className = 'closed-plaque'
  const plaqueBadge = document.createElement('div')
  plaqueBadge.className = 'closed-badge'
  plaqueBadge.textContent = '🌙 TUTUP · CLOSED'
  const plaqueHeading = document.createElement('h2')
  plaqueHeading.textContent = 'WARUNG BAKSO NUSANTARA'
  const plaqueSub = document.createElement('p')
  plaqueSub.className = 'closed-sub'
  plaqueSub.textContent = 'Terima kasih sudah mampir! Sampai jumpa di LIVE berikutnya 🙏'
  const plaqueStats = document.createElement('div')
  plaqueStats.className = 'closed-stats'
  const plaqueTop = document.createElement('div')
  plaqueTop.className = 'closed-top'
  plaque.append(plaqueBadge, plaqueHeading, plaqueSub, plaqueStats, plaqueTop)

  const shutterHandle = document.createElement('div')
  shutterHandle.className = 'shutter-rail'
  shutterHandle.textContent = 'WARUNG BAKSO · SAMPAI JUMPA'

  shutter.append(slats, plaque, shutterHandle)
  stage.append(timerPill, closingBanner, shutter)

  let lastKey = ''
  let portalOverride = false
  let portalOpenTimer: ReturnType<typeof setTimeout> | undefined

  function setPortalCurtain(ratio: number, meta: {phase: 'idle' | 'countdown' | 'transitioning' | 'opening'; targetTitle: string}) {
    if (portalOpenTimer) { clearTimeout(portalOpenTimer); portalOpenTimer = undefined }
    if (meta.phase === 'idle' || (meta.phase === 'countdown' && ratio <= 0)) {
      if (portalOverride) {
        portalOverride = false
        shutter.hidden = true
        shutter.className = 'closing-shutter'
        setCssVar(shutter, '--shutter', '0')
        shutterHandle.textContent = 'WARUNG BAKSO · SAMPAI JUMPA'
        lastKey = ''
      }
      return
    }
    portalOverride = true
    plaque.hidden = true
    shutter.hidden = false
    if (meta.phase === 'opening') {
      shutterHandle.textContent = '🍜 WARUNG BAKSO NUSANTARA · BUKA!'
      shutter.className = 'closing-shutter'
      setCssVar(shutter, '--shutter', '0')
      portalOpenTimer = setTimeout(() => {
        portalOpenTimer = undefined
        portalOverride = false
        shutter.hidden = true
        shutterHandle.textContent = 'WARUNG BAKSO · SAMPAI JUMPA'
        lastKey = ''
      }, 750)
      return
    }
    shutterHandle.textContent = meta.targetTitle ? `🌀 PINDAH KE ${meta.targetTitle.toUpperCase()}` : '🌀 MEMBUKA PORTAL…'
    shutter.className = ratio >= 1 ? 'closing-shutter is-closed' : 'closing-shutter'
    setCssVar(shutter, '--shutter', String(Math.max(0, Math.min(1, ratio))))
  }

  function update(snapshot: Snapshot) {
    if (portalOverride) return
    const live = snapshot.state?.liveSession
    const served = snapshot.state?.servedTotal ?? 0
    const top3 = (snapshot.state?.scores ?? []).slice(0, 3)
    const key = JSON.stringify({
      status: snapshot.status,
      live,
      served,
      top3: top3.map(s => `${s.username}:${s.points}`)
    })
    if (key === lastKey) return
    lastKey = key

    if (!live || live.durationSec <= 0) {
      timerPill.hidden = true
      closingBanner.hidden = true
      shutter.hidden = true
      setCssVar(shutter, '--shutter', '0')
      return
    }

    // 1. Lencana sisa waktu Live (di atas marquee saat open/closing)
    const isClosed = live.phase === 'closed'
    const isClosing = live.phase === 'closing'
    timerPill.hidden = isClosed
    timerPill.className = isClosing ? 'live-timer urgent' : 'live-timer'
    timerPill.textContent = isClosing
      ? `🔔 Tutup ${formatSessionTimer(live.remainingSec)}`
      : `⏱ LIVE ${formatSessionTimer(live.remainingSec)}`

    // 2. Banner hitung mundur 30 detik terakhir
    closingBanner.hidden = !isClosing
    if (isClosing) {
      const pct = Math.max(0, Math.min(100, (live.remainingSec / 30) * 100))
      closingTitle.textContent = `🌙 WARUNG TUTUP DALAM ${live.remainingSec} DETIK!`
      closingSub.textContent = live.remainingSec <= 5
        ? 'Tirai rolling shutter sedang turun… Terima kasih penonton!'
        : live.farewell
          ? 'Koki keluar menyapa penonton… Terima kasih sudah mampir!'
          : 'Pesanan baru ditutup! Membiarkan pelanggan di meja terakhir selesai makan…'
      closingFill.style.width = `${pct.toFixed(1)}%`
    }

    // 3. Animasi Tirai Rolling Shutter (turun pada 10 detik terakhir -> 100% saat closed)
    const progress = closingShutterProgress(live)
    const showShutter = progress > 0 || isClosed
    shutter.hidden = !showShutter
    shutter.className = isClosed ? 'closing-shutter is-closed' : 'closing-shutter'
    setCssVar(shutter, '--shutter', String(progress))

    plaque.hidden = !isClosed
    if (isClosed) {
      plaqueStats.textContent = `Total tersaji sesi ini: ${served} mangkok bakso`
      if (top3.length) {
        plaqueTop.replaceChildren(
          ...top3.map((s, idx) => {
            const row = document.createElement('div')
            row.className = 'closed-rank-row'
            const medal = idx === 0 ? '👑' : idx === 1 ? '🥈' : '🥉'
            row.textContent = `${medal} ${s.username} — ${s.points} porsi`
            return row
          })
        )
      } else {
        const empty = document.createElement('div')
        empty.className = 'closed-rank-row'
        empty.textContent = '🍜 Sampai bertemu di sesi selanjutnya!'
        plaqueTop.replaceChildren(empty)
      }
    }
  }

  function dispose() {
    if (portalOpenTimer) { clearTimeout(portalOpenTimer); portalOpenTimer = undefined }
    timerPill.remove()
    closingBanner.remove()
    shutter.remove()
  }

  return {update, setPortalCurtain, dispose}
}
