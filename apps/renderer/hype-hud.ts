import type {Snapshot} from '../../packages/client/index.ts'
import {COIN_LADDER_TIERS, coinLadderTierForKey} from '../../games/warung-bakso/gifts.ts'

/**
 * HUD 9:16 Poster Tangga Koin 7-Tier Langsung (Zona 1: 13.3% - 22.2%, Anti-Tumpuk S18):
 * - Baris atas: Judul `KIRIM GIFT UNTUK UBAH SUASANA` + pill ringkas `❤️ LIKE X/Y` (dan `🔥 2×` saat FEVER)
 * - 1 baris 7 tier koin: 1+ Salju · 10+ Topan · 100+ Anti-Grav · 200+ 360° · 300+ Corgi · 500+ Emas · 1k+ Galaxy
 */
export function createHypeHud(stage: HTMLElement) {
  const root = document.createElement('div')
  root.className = 'hype-hud'
  root.hidden = true

  const card = document.createElement('div')
  card.className = 'ladder-card'

  const head = document.createElement('div')
  head.className = 'ladder-head'

  const title = document.createElement('span')
  title.className = 'ladder-title'
  title.textContent = 'KIRIM GIFT UNTUK UBAH SUASANA'

  const meta = document.createElement('div')
  meta.className = 'ladder-meta'

  const likePill = document.createElement('span')
  likePill.className = 'ladder-like'

  const feverPill = document.createElement('span')
  feverPill.className = 'ladder-fever'
  feverPill.hidden = true

  meta.append(likePill, feverPill)
  head.append(title, meta)

  const row = document.createElement('div')
  row.className = 'ladder-row'

  const chipEls = new Map<string, HTMLElement>()
  for (const tier of COIN_LADDER_TIERS) {
    const chip = document.createElement('div')
    chip.className = 'ladder-chip'

    const icon = document.createElement('span')
    icon.className = 'lc-icon'
    icon.textContent = tier.icon

    const coins = document.createElement('span')
    coins.className = 'lc-coins'
    coins.textContent = tier.coinLabel

    const label = document.createElement('span')
    label.className = 'lc-label'
    label.textContent = tier.label

    chip.append(icon, coins, label)
    chipEls.set(tier.giftKey, chip)
    row.append(chip)
  }

  card.append(head, row)
  root.append(card)
  stage.append(root)

  let lastKey = ''
  let lastActiveTier = ''

  function update(snapshot: Snapshot, online: boolean) {
    const isLadder = snapshot.state?.giftMode !== 'v3-legacy' && Boolean(snapshot.state?.hype)
    if (!isLadder || !snapshot.state?.hype) {
      if (!root.hidden) {
        root.hidden = true
        lastKey = ''
      }
      return
    }

    const h = snapshot.state.hype
    const fv = snapshot.state.fever
    const paused = !online || snapshot.status !== 'running'
    const compact = stage.clientWidth > 0 && stage.clientWidth <= 320
    const activeTier = online && snapshot.status === 'running'
      ? coinLadderTierForKey(snapshot.state?.giftScene?.key ?? '')
      : ''

    const key = JSON.stringify({
      compact,
      paused,
      lc: h.likeCount,
      lt: h.likeTarget,
      fa: fv?.active ?? false,
      fr: fv?.remainingSec ?? 0,
      at: activeTier
    })
    if (key === lastKey) return
    lastKey = key

    root.hidden = false
    root.className = paused ? 'hype-hud is-paused' : 'hype-hud'
    title.textContent = compact ? 'GIFT = UBAH SUASANA' : 'KIRIM GIFT UNTUK UBAH SUASANA'
    likePill.textContent = compact ? `❤️ ${h.likeCount}/${h.likeTarget}` : `❤️ LIKE ${h.likeCount}/${h.likeTarget}`

    if (fv?.active) {
      feverPill.hidden = false
      feverPill.textContent = `🔥 2× ${fv.remainingSec}d`
    } else {
      feverPill.hidden = true
    }

    if (activeTier !== lastActiveTier) {
      if (lastActiveTier) {
        const prev = chipEls.get(lastActiveTier)
        if (prev) prev.className = 'ladder-chip'
      }
      if (activeTier) {
        const next = chipEls.get(activeTier)
        if (next) next.className = 'ladder-chip is-active'
      }
      lastActiveTier = activeTier
    }
  }

  function dispose() {
    root.remove()
  }

  return {update, dispose}
}
