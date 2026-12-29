import type {Snapshot} from '../../packages/client/index.ts'

const MILESTONE_BADGES = [
  [1, 'Lv.1 ⚡'],
  [2, 'Lv.2 ❄️'],
  [3, 'Lv.3 🌪️'],
  [4, 'Lv.4 🛸'],
  [5, 'Lv.5 🌌']
] as const

/**
 * HUD 9:16 2-Baris Ramping Warung Bakso Nusantara V4.1:
 * - Baris 1: Tangki Eskalasi 5 Level + Wave + Cadangan Overflow + Zona Sniping 85%-99%
 * - Baris 2: Strip Kontribusi (Like X/Y +25⚡ · Follow +40⚡ · Gift 1k=+15⚡)
 */
export function createHypeHud(stage: HTMLElement) {
  const root = document.createElement('div')
  root.className = 'hype-hud'
  root.hidden = true

  // Baris 1: Tangki Eskalasi 5 Level
  const tank = document.createElement('div')
  tank.className = 'hype-tank'

  const head = document.createElement('div')
  head.className = 'hype-head'
  const left = document.createElement('div')
  left.className = 'hype-left'
  const waveBadge = document.createElement('span')
  waveBadge.className = 'hype-wave'
  const targetLabel = document.createElement('span')
  targetLabel.className = 'hype-target'
  left.append(waveBadge, targetLabel)

  const right = document.createElement('div')
  right.className = 'hype-right'
  const overflowPill = document.createElement('span')
  overflowPill.className = 'hype-overflow'
  overflowPill.hidden = true
  const energyText = document.createElement('span')
  energyText.className = 'hype-energy'
  right.append(overflowPill, energyText)
  head.append(left, right)

  const track = document.createElement('div')
  track.className = 'hype-track'
  const fill = document.createElement('div')
  fill.className = 'hype-fill'
  track.append(fill)

  const milestones = document.createElement('div')
  milestones.className = 'hype-milestones'
  const pillEls = MILESTONE_BADGES.map(([, text]) => {
    const el = document.createElement('span')
    el.className = 'hype-ms'
    el.textContent = text
    milestones.append(el)
    return el
  })

  tank.append(head, track, milestones)

  // Baris 2: Strip Kontribusi Universal + Status FEVER 2x
  const strip = document.createElement('div')
  strip.className = 'hype-strip'
  const likeSpan = document.createElement('span')
  likeSpan.className = 'hs-like'
  const followSpan = document.createElement('span')
  followSpan.className = 'hs-follow'
  followSpan.textContent = '➕ Follow +40⚡'
  const giftSpan = document.createElement('span')
  giftSpan.className = 'hs-gift'
  giftSpan.textContent = '🎁 Gift 1k=+15⚡'
  const feverSpan = document.createElement('span')
  feverSpan.className = 'hs-fever'
  feverSpan.hidden = true
  strip.append(likeSpan, followSpan, giftSpan, feverSpan)

  root.append(tank, strip)
  stage.append(root)

  let lastKey = ''

  function update(snapshot: Snapshot, online: boolean) {
    const isV4 = snapshot.state?.giftMode === 'v4-hype' && Boolean(snapshot.state?.hype)
    if (!isV4 || !snapshot.state?.hype) {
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
    const key = JSON.stringify({
      compact,
      paused,
      w: h.wave,
      e: h.energy,
      nl: h.nextLevel,
      nt: h.nextThreshold,
      ul: h.unlockedLevels.length,
      ov: h.overflowBank,
      fl: h.finaleLockSec,
      sn: h.sniping,
      lc: h.likeCount,
      lt: h.likeTarget,
      fa: fv?.active ?? false,
      fr: fv?.remainingSec ?? 0
    })
    if (key === lastKey) return
    lastKey = key

    root.hidden = false
    root.className = paused ? 'hype-hud is-paused' : 'hype-hud'
    const isFinale = h.finaleLockSec > 0
    tank.className = isFinale
      ? 'hype-tank is-finale'
      : h.sniping
        ? 'hype-tank is-sniping'
        : 'hype-tank'

    waveBadge.textContent = compact ? `W${h.wave}` : `WAVE ${h.wave}`
    targetLabel.textContent = isFinale
      ? compact ? `🌌 Finale · W${h.wave + 1} ${h.finaleLockSec}d` : `🌌 GRAND FINALE! Wave ${h.wave + 1} dalam ${h.finaleLockSec}d`
      : h.sniping
        ? compact ? `🔥 Lv.${h.nextLevel} dekat!` : `🔥 TINGGAL DIKIT! Lv.${h.nextLevel} ${h.nextLevelLabel}`
        : compact ? `${h.nextLevelIcon} Lv.${h.nextLevel}` : `${h.nextLevelIcon} Menuju Lv.${h.nextLevel} · ${h.nextLevelLabel}`

    if (h.overflowBank > 0) {
      overflowPill.hidden = false
      overflowPill.textContent = `+${h.overflowBank.toLocaleString('id-ID')}⚡${compact ? '' : ' Cadangan'}`
    } else {
      overflowPill.hidden = true
    }

    energyText.textContent = `${h.energy.toLocaleString('id-ID')}${compact ? '/' : ' / '}${h.nextThreshold.toLocaleString('id-ID')}⚡`

    const prevThresh = h.nextLevel > 1 ? h.levelThresholds[h.nextLevel - 2] : 0
    const span = Math.max(1, h.nextThreshold - prevThresh)
    const pct = isFinale ? 100 : Math.max(0, Math.min(100, ((h.energy - prevThresh) / span) * 100))
    fill.style.width = `${pct.toFixed(1)}%`

    const doneSet = new Set(h.unlockedLevels)
    for (let i = 0; i < pillEls.length; i++) {
      const lv = (i + 1) as 1 | 2 | 3 | 4 | 5
      pillEls[i].className = doneSet.has(lv)
        ? 'hype-ms is-done'
        : h.nextLevel === lv
          ? 'hype-ms is-next'
          : 'hype-ms'
    }

    likeSpan.textContent = compact ? `❤️ ${h.likeCount}/${h.likeTarget}` : `❤️ Like ${h.likeCount}/${h.likeTarget} (+25⚡)`
    followSpan.textContent = compact ? '➕40⚡' : '➕ Follow +40⚡'
    giftSpan.textContent = compact ? '🎁1k=15⚡' : '🎁 Gift 1k=+15⚡'
    if (fv?.active) {
      feverSpan.hidden = false
      feverSpan.textContent = `🔥 2× ${fv.remainingSec}d`
      followSpan.hidden = true
    } else {
      feverSpan.hidden = true
      followSpan.hidden = false
    }
  }

  function dispose() {
    root.remove()
  }

  return {update, dispose}
}
