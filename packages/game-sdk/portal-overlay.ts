import type {PortalSnapshot} from './index.ts'

const FINAL_CURTAIN_WINDOW_MS = 3_000
const HANDOFF_STORAGE_KEY = 'liveplay-portal-handoff'
const HANDOFF_MAX_AGE_MS = 12_000

export type PortalCurtainVisualState = {
  curtainRatio: number
  showFinalRing: boolean
  countdownSec: number
}

/**
 * Menghitung progres penutupan tirai 2-belah secara deterministik:
 * - Countdown awal (> 3 dtk): tirai terbuka (0), hanya banner atas FYP-Safe.
 * - Final countdown (3..1 dtk): tirai menutup progresif 0 -> 1 disertai cincin angka 3-2-1.
 * - Transitioning: tirai tertutup rapat 100% (1) menutupi dispose() WebGL & reload.
 * - Locked / idle: tirai terbuka penuh (0).
 */
export function computePortalCurtainState(
  phase: PortalSnapshot['phase'] | undefined,
  remainingMs: number
): PortalCurtainVisualState {
  const safeMs = Math.max(0, Number.isFinite(remainingMs) ? remainingMs : 0)
  if (phase === 'transitioning') {
    return {curtainRatio: 1, showFinalRing: false, countdownSec: 0}
  }
  if (phase === 'countdown') {
    const countdownSec = Math.max(1, Math.ceil(safeMs / 1000))
    if (safeMs <= FINAL_CURTAIN_WINDOW_MS) {
      const curtainRatio = Math.max(0, Math.min(1, 1 - safeMs / FINAL_CURTAIN_WINDOW_MS))
      return {curtainRatio, showFinalRing: true, countdownSec}
    }
    return {curtainRatio: 0, showFinalRing: false, countdownSec}
  }
  return {curtainRatio: 0, showFinalRing: false, countdownSec: 0}
}

export type PortalCurtainHookMeta = {
  phase: 'idle' | 'countdown' | 'transitioning' | 'opening'
  targetTitle: string
  by: string
  sec: number
}

export type PortalOverlayHooks = {
  setCurtain?: (ratio: number, meta: PortalCurtainHookMeta) => void
}

/**
 * Overlay Portal 9:16 FYP-Safe bersama untuk seluruh renderer `/game` (Warung Bakso, Panjat Pinang, dan game baru).
 * - Jika game menyediakan `hooks.setCurtain`, portal langsung menggerakkan tirai ikonik bawaan game
 *   (Rolling Shutter di Warung Bakso, Tirai Merah-Putih + Opening Curtain di Panjat Pinang).
 * - Jika tidak, memakai tirai 2-belah fallback otomatis.
 */
export function createPortalOverlay(root: HTMLElement = document.body, hooks?: PortalOverlayHooks) {
  const style = document.createElement('style')
  style.textContent = [
    '.lp-portal-banner{position:fixed;left:50%;top:10.5%;transform:translateX(-50%);z-index:9990;pointer-events:none;width:min(88%,420px);padding:10px 16px 12px;border-radius:16px;background:rgba(12,18,34,.92);border:2px solid rgba(56,189,248,.85);color:#f8fafc;font:700 14px/1.35 system-ui,-apple-system,sans-serif;text-align:center;box-shadow:0 12px 30px rgba(0,0,0,.48);display:none}',
    '.lp-portal-banner.show{display:block}',
    '.lp-portal-banner-sub{margin-top:2px;font:600 12px/1.3 system-ui,-apple-system,sans-serif;color:#bae6fd}',
    '.lp-portal-banner-track{margin-top:8px;height:5px;border-radius:999px;background:rgba(255,255,255,.16);overflow:hidden}',
    '.lp-portal-banner-fill{height:100%;background:linear-gradient(90deg,#38bdf8,#fbbf24);transition:width .1s linear}',
    '.lp-portal-curtain{position:fixed;inset:0;z-index:9994;pointer-events:none;overflow:hidden}',
    '.lp-portal-leaf{position:absolute;top:0;bottom:0;width:51%;background:radial-gradient(circle at 50% 42%,#1a2c4a 0%,#0b1122 76%);will-change:transform;transition:transform .12s linear}',
    '.lp-portal-curtain.opening .lp-portal-leaf{transition:transform .68s cubic-bezier(.22,1,.36,1)}',
    '.lp-portal-leaf-l{left:0;border-right:3px solid rgba(56,189,248,.92);box-shadow:8px 0 28px rgba(56,189,248,.35);transform:translateX(-102%)}',
    '.lp-portal-leaf-r{right:0;border-left:3px solid rgba(56,189,248,.92);box-shadow:-8px 0 28px rgba(56,189,248,.35);transform:translateX(102%)}',
    '.lp-portal-center{position:fixed;inset:0;z-index:9996;pointer-events:none;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;opacity:0;transition:opacity .22s ease;padding:0 24px;text-align:center}',
    '.lp-portal-center.show{opacity:1}',
    '.lp-portal-ring{width:118px;height:118px;border-radius:999px;display:flex;align-items:center;justify-content:center;background:radial-gradient(circle,#15355a 0%,#0a1326 75%);border:4px solid #38bdf8;box-shadow:0 0 36px rgba(56,189,248,.65),inset 0 0 20px rgba(251,191,36,.3);color:#f8fafc;font:900 58px/1 system-ui,-apple-system,sans-serif;text-shadow:0 4px 18px rgba(56,189,248,.7)}',
    '.lp-portal-title{font:800 20px/1.25 system-ui,-apple-system,sans-serif;letter-spacing:.02em;color:#f8fafc;padding:8px 18px;border-radius:14px;background:rgba(10,17,34,.82);border:1px solid rgba(56,189,248,.45);box-shadow:0 8px 24px rgba(0,0,0,.45)}',
    '.lp-portal-sub{font:600 13px/1.35 system-ui,-apple-system,sans-serif;color:#e0f2fe;padding:4px 14px;border-radius:999px;background:rgba(10,17,34,.78);border:1px solid rgba(186,230,253,.3)}'
  ].join('')

  const banner = document.createElement('div')
  banner.className = 'lp-portal-banner'
  banner.setAttribute('aria-live', 'polite')
  const bannerMain = document.createElement('div')
  const bannerSub = document.createElement('div')
  bannerSub.className = 'lp-portal-banner-sub'
  const bannerTrack = document.createElement('div')
  bannerTrack.className = 'lp-portal-banner-track'
  const bannerFill = document.createElement('div')
  bannerFill.className = 'lp-portal-banner-fill'
  bannerTrack.appendChild(bannerFill)
  banner.append(bannerMain, bannerSub, bannerTrack)

  const curtain = document.createElement('div')
  curtain.className = 'lp-portal-curtain'
  const leafL = document.createElement('div')
  leafL.className = 'lp-portal-leaf lp-portal-leaf-l'
  const leafR = document.createElement('div')
  leafR.className = 'lp-portal-leaf lp-portal-leaf-r'
  curtain.append(leafL, leafR)

  const center = document.createElement('div')
  center.className = 'lp-portal-center'
  const ring = document.createElement('div')
  ring.className = 'lp-portal-ring'
  const title = document.createElement('div')
  title.className = 'lp-portal-title'
  const sub = document.createElement('div')
  sub.className = 'lp-portal-sub'
  center.append(ring, title, sub)

  if (typeof document !== 'undefined' && root) {
    document.head?.appendChild(style)
    root.append(banner, curtain, center)
  }

  let activePortal: PortalSnapshot | undefined
  let countdownEndAt = 0
  let countdownTotalMs = 8_000
  let ticker: number | undefined
  let openingTimer: number | undefined
  let isOpeningReveal = false

  function setLeaves(ratio: number, opening = false, meta?: PortalCurtainHookMeta) {
    if (hooks?.setCurtain) {
      curtain.style.display = 'none'
      hooks.setCurtain(ratio, meta ?? {phase: opening ? 'opening' : ratio > 0 ? 'countdown' : 'idle', targetTitle: '', by: '', sec: 0})
      return
    }
    curtain.style.display = ''
    curtain.classList.toggle('opening', opening)
    const offset = Math.max(0, Math.min(102, (1 - ratio) * 102))
    leafL.style.transform = `translateX(-${offset.toFixed(2)}%)`
    leafR.style.transform = `translateX(${offset.toFixed(2)}%)`
  }

  function stopTicker() {
    if (ticker !== undefined) { window.clearInterval(ticker); ticker = undefined }
  }

  function renderFrame() {
    if (!activePortal || activePortal.phase === 'locked') {
      if (!isOpeningReveal) {
        banner.classList.remove('show')
        center.classList.remove('show')
        setLeaves(0, false, {phase: 'idle', targetTitle: '', by: '', sec: 0})
      }
      stopTicker()
      return
    }
    const target = activePortal.targetTitle || activePortal.targetGameId || 'Arena Baru'
    const by = activePortal.summonedBy ? `Dibuka oleh ${activePortal.summonedBy}` : 'Menyiapkan panggung 3D baru'
    const remMs = activePortal.phase === 'countdown'
      ? Math.max(0, countdownEndAt - performance.now())
      : activePortal.remainingMs
    const vis = computePortalCurtainState(activePortal.phase, remMs)
    setLeaves(vis.curtainRatio, false, {
      phase: activePortal.phase === 'transitioning' ? 'transitioning' : 'countdown',
      targetTitle: target,
      by,
      sec: vis.countdownSec
    })

    if (activePortal.phase === 'countdown') {
      const pct = countdownTotalMs > 0 ? Math.max(0, Math.min(100, (remMs / countdownTotalMs) * 100)) : 0
      bannerMain.textContent = `🌀 Portal ke ${target} · ${vis.countdownSec}d`
      bannerSub.textContent = by
      bannerFill.style.width = `${pct.toFixed(1)}%`
      banner.classList.toggle('show', !vis.showFinalRing)
      if (vis.showFinalRing) {
        ring.style.display = 'flex'
        ring.textContent = String(vis.countdownSec)
        title.textContent = `Pindah ke ${target}`
        sub.textContent = by
        center.classList.add('show')
      } else {
        center.classList.remove('show')
      }
      return
    }

    if (activePortal.phase === 'transitioning') {
      banner.classList.remove('show')
      ring.style.display = 'none'
      title.textContent = `Membuka Portal ke ${target}…`
      sub.textContent = by
      center.classList.add('show')
      try {
        sessionStorage.setItem(HANDOFF_STORAGE_KEY, JSON.stringify({title: target, by, at: Date.now()}))
      } catch { /* abaikan storage private mode */ }
    }
  }

  // Jika halaman Game B baru saja termuat sesudah transisi portal, mulai tertutup lalu buka tirai halus
  try {
    const raw = typeof sessionStorage !== 'undefined' ? sessionStorage.getItem(HANDOFF_STORAGE_KEY) : null
    if (raw) {
      sessionStorage.removeItem(HANDOFF_STORAGE_KEY)
      const parsed = JSON.parse(raw) as {title?: string; by?: string; at?: number}
      if (parsed.at && Date.now() - parsed.at <= HANDOFF_MAX_AGE_MS) {
        isOpeningReveal = true
        const openMeta: PortalCurtainHookMeta = {phase: 'opening', targetTitle: parsed.title || 'Arena Baru', by: parsed.by || 'Panggung siap dimulai', sec: 0}
        if (hooks?.setCurtain) {
          setLeaves(1, false, {...openMeta, phase: 'transitioning'})
          openingTimer = window.setTimeout(() => {
            setLeaves(0, true, openMeta)
            openingTimer = window.setTimeout(() => {
              isOpeningReveal = false
              openingTimer = undefined
            }, 900)
          }, 260)
        } else {
          setLeaves(1, false, {...openMeta, phase: 'transitioning'})
          ring.style.display = 'none'
          title.textContent = `Selamat Datang di ${openMeta.targetTitle}!`
          sub.textContent = openMeta.by
          center.classList.add('show')
          openingTimer = window.setTimeout(() => {
            center.classList.remove('show')
            setLeaves(0, true, openMeta)
            openingTimer = window.setTimeout(() => {
              isOpeningReveal = false
              openingTimer = undefined
            }, 720)
          }, 320)
        }
      }
    }
  } catch { /* abaikan */ }

  function update(portal?: PortalSnapshot) {
    if (portal && portal.phase === 'countdown') {
      isOpeningReveal = false
      const isNewCountdown = activePortal?.phase !== 'countdown' || activePortal?.targetGameId !== portal.targetGameId
      if (isNewCountdown || portal.remainingMs > countdownTotalMs) {
        countdownTotalMs = Math.max(3000, portal.remainingMs)
      }
      countdownEndAt = performance.now() + Math.max(0, portal.remainingMs)
      activePortal = portal
      renderFrame()
      if (ticker === undefined && typeof window !== 'undefined') {
        ticker = window.setInterval(renderFrame, 100)
      }
      return
    }
    if (portal && portal.phase === 'transitioning') {
      isOpeningReveal = false
    }
    activePortal = portal
    stopTicker()
    renderFrame()
  }

  function dispose() {
    stopTicker()
    if (openingTimer !== undefined) { window.clearTimeout(openingTimer); openingTimer = undefined }
    banner.remove()
    curtain.remove()
    center.remove()
    style.remove()
  }

  return {update, dispose}
}
