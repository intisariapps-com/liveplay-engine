import type {PortalSnapshot} from './index.ts'

/**
 * Overlay Portal 9:16 FYP-Safe bersama untuk seluruh renderer `/game`.
 * - `countdown`: banner hitung mundur di area aman atas tanpa menutupi karakter utama.
 * - `transitioning`: tirai penuh gelap-elegan saat hot-swap + WebGL dispose().
 * - `locked`: tirai terbuka kembali sehingga panggung Game B langsung terlihat bersih.
 */
export function createPortalOverlay(root: HTMLElement = document.body) {
  const style = document.createElement('style')
  style.textContent = [
    '.lp-portal-banner{position:fixed;left:50%;top:11%;transform:translateX(-50%);z-index:9990;pointer-events:none;max-width:86%;padding:10px 16px;border-radius:999px;background:rgba(14,18,35,.9);border:2px solid rgba(56,189,248,.85);color:#f8fafc;font:700 14px/1.35 system-ui,-apple-system,sans-serif;text-align:center;box-shadow:0 10px 28px rgba(0,0,0,.45);display:none}',
    '.lp-portal-banner.show{display:block}',
    '.lp-portal-curtain{position:fixed;inset:0;z-index:9995;pointer-events:none;background:radial-gradient(circle at 50% 42%,#1a2942 0%,#0b1020 72%);color:#f8fafc;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;opacity:0;transition:opacity .28s ease}',
    '.lp-portal-curtain.show{opacity:1}',
    '.lp-portal-title{font:800 22px/1.25 system-ui,-apple-system,sans-serif;letter-spacing:.02em;text-align:center;padding:0 24px}',
    '.lp-portal-sub{font:600 14px/1.4 system-ui,-apple-system,sans-serif;color:#bae6fd;text-align:center;padding:0 24px}'
  ].join('')

  const banner = document.createElement('div')
  banner.className = 'lp-portal-banner'
  banner.setAttribute('aria-live', 'polite')

  const curtain = document.createElement('div')
  curtain.className = 'lp-portal-curtain'
  const title = document.createElement('div')
  title.className = 'lp-portal-title'
  const sub = document.createElement('div')
  sub.className = 'lp-portal-sub'
  curtain.append(title, sub)

  if (typeof document !== 'undefined' && root) {
    document.head?.appendChild(style)
    root.append(banner, curtain)
  }

  function update(portal?: PortalSnapshot) {
    if (!portal || portal.phase === 'locked') {
      banner.classList.remove('show')
      curtain.classList.remove('show')
      return
    }
    const target = portal.targetTitle || portal.targetGameId || 'Arena Baru'
    const sec = Math.max(1, Math.ceil(portal.remainingMs / 1000))
    const by = portal.summonedBy ? ` oleh ${portal.summonedBy}` : ''
    if (portal.phase === 'countdown') {
      curtain.classList.remove('show')
      banner.textContent = `Portal ke ${target}${by} · ${sec}d`
      banner.classList.add('show')
      return
    }
    if (portal.phase === 'transitioning') {
      banner.classList.remove('show')
      title.textContent = `Membuka Portal ke ${target}...`
      sub.textContent = portal.summonedBy ? `Dibuka oleh ${portal.summonedBy}` : 'Menyiapkan panggung 3D baru'
      curtain.classList.add('show')
    }
  }

  function dispose() {
    banner.remove()
    curtain.remove()
    style.remove()
  }

  return {update, dispose}
}
