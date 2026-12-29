/**
 * Standar permanen kanvas & Zona Aman TikTok LIVE Studio untuk seluruh game LivePlay.
 * Dikalibrasi berdasarkan layar HP modern (9:19.5 / 9:20) di dalam kanvas 9:16 (1080×1920).
 * - LIVE Studio cukup memakai Browser Source 1080×1920 (X: 0, Y: 0) tanpa crop/zoom manual.
 * - Berjalan optimal tanpa akses Administrator (user normal sama dengan terminal LivePlay).
 */
export const TIKTOK_STUDIO_STANDARD = {
  canvasWidth: 1080,
  canvasHeight: 1920,
  aspectRatio: '9:16',
  fpsRecommended: 30,
  browserSourceX: 0,
  browserSourceY: 0,
  requiresAdmin: false,
  safeZoneQueryParam: 'safezone=1',
  phoneSafeZone: {
    /** Area profil host + bar Peringkat Harian / Galeri di layar HP (0% - 13.5%). */
    topReservedPct: 13.5,
    /** Margin aman crop kiri & kanan pada layar HP panjang 9:19.5 / 9:20. */
    sideMarginPct: 6,
    /** Area bar "Ketik..." + tombol Gift/Share di bawah HP (88% - 100%). */
    bottomReservedPct: 12,
    /** Area kolom komentar penonton kiri-bawah yang WAJIB 100% kosong dari HUD. */
    chatOverlay: {leftPct: 0, widthPct: 55, topPct: 68, heightPct: 22},
    /** Posisi patok permanen kartu Peringkat (Sultan) di kanan-bawah — tidak ikut kamera Orbit. */
    leaderboardAnchor: {rightPct: 6, bottomPct: 13, widthPct: 40}
  }
} as const

/** Memasang overlay garis bantu zona aman TikTok saat URL mengandung `?safezone=1`. */
export function mountSafeZoneGuideIfRequested(stage: HTMLElement, search = typeof location !== 'undefined' ? location.search : ''): () => void {
  const params = new URLSearchParams(search.startsWith('?') ? search.slice(1) : search)
  if (params.get('safezone') !== '1') return () => {}
  const wrap = document.createElement('div')
  wrap.className = 'tt-safezone-guide'
  wrap.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:9998;font:700 10px/1.2 system-ui,sans-serif;color:#fff'
  const box = (css: string, label: string) => {
    const el = document.createElement('div')
    el.style.cssText = `position:absolute;box-sizing:border-box;display:grid;place-items:center;text-align:center;${css}`
    el.textContent = label
    return el
  }
  const z = TIKTOK_STUDIO_STANDARD.phoneSafeZone
  wrap.append(
    box(`top:0;left:0;right:0;height:${z.topReservedPct}%;background:rgba(220,38,38,.28);border-bottom:2px dashed #fca5a5`, 'UI TikTok Atas (0–13.5%)'),
    box(`top:${z.topReservedPct}%;bottom:${z.bottomReservedPct}%;left:0;width:${z.sideMarginPct}%;background:rgba(245,158,11,.22);border-right:1px dashed #fcd34d`, ''),
    box(`top:${z.topReservedPct}%;bottom:${z.bottomReservedPct}%;right:0;width:${z.sideMarginPct}%;background:rgba(245,158,11,.22);border-left:1px dashed #fcd34d`, ''),
    box(`left:${z.chatOverlay.leftPct}%;width:${z.chatOverlay.widthPct}%;top:${z.chatOverlay.topPct}%;height:${z.chatOverlay.heightPct}%;background:rgba(239,68,68,.26);border:2px dashed #f87171`, 'Area Chat TikTok (Kosong)'),
    box(`bottom:0;left:0;right:0;height:${z.bottomReservedPct}%;background:rgba(220,38,38,.28);border-top:2px dashed #fca5a5`, 'Bar Ketik & Gift Bawah (88–100%)')
  )
  stage.append(wrap)
  return () => wrap.remove()
}
