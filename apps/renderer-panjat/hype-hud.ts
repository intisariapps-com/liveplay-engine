import type {PanjatSnapshot} from '../../packages/client/panjat-pinang.ts'
import {curatedGiftMenu} from '../../packages/game-sdk/gift-catalog.ts'

const PANJAT_MILESTONES = [
  [1, 'Lv.1 🫰'],
  [2, 'Lv.2 🫧'],
  [3, 'Lv.3 🛢️'],
  [4, 'Lv.4 🐶'],
  [5, 'Lv.5 🌌']
] as const

const CURATED_PANJAT = curatedGiftMenu({
  T1: 'Dorong +⚡',
  T2: 'VIP #1 Antre',
  T3: 'Oli +30%!',
  T4: 'Corgi Tabrak',
  T5: 'Roket Puncak',
  T6: 'Juara Legenda'
})

const PANJAT_V2_OPTIONS: ReadonlyArray<readonly {kind: 'free' | 'helper' | 'troll'; name: string; fx: string}[]> = [
  [
    {kind: 'free', name: '❤️ Like 50×', fx: '+25⚡ Kapur'},
    {kind: 'free', name: '💬 PINANG', fx: 'Daftar Antre'},
    {kind: 'free', name: '➕/↗️ Fol·Shr', fx: 'Fast-Track'}
  ],
  CURATED_PANJAT.slice(0, 3).map(g => ({
    kind: g.tier === 'T3' ? 'troll' as const : 'helper' as const,
    name: `${g.icon} ${g.gift}`,
    fx: g.action
  })),
  CURATED_PANJAT.slice(3, 6).map(g => ({
    kind: g.tier === 'T4' ? 'troll' as const : 'helper' as const,
    name: `${g.icon} ${g.gift}`,
    fx: g.action
  }))
]

/**
 * HUD 9:16 Panjat Pinang V2 (Akumulasi Energi Kolektif + Daftar Opsi Gift 3 Baris Rapi):
 * - Baris 1: Tangki Eskalasi 5 Level + Wave + Cadangan Overflow + Zona Sniping 85%-99%
 * - Baris 2: Strip Kontribusi (Like X/Y +25⚡ · PINANG/Fast-Track · Gift 1k=+15⚡ / 2× Golden)
 * - Baris 3: Daftar Opsi Gift & Aksi 3 baris × 3 kolom rapi (Gratis/Antre, Helper/VIP, Troll/Chaos)
 */
export function createPanjatHypeHud(stage: HTMLElement) {
  const root = document.createElement('div')
  root.className = 'pp-hype-hud'
  root.hidden = true

  const tank = document.createElement('div')
  tank.className = 'pp-hype-tank'

  const head = document.createElement('div')
  head.className = 'pp-hype-head'
  const left = document.createElement('div')
  left.className = 'pp-hype-left'
  const waveBadge = document.createElement('span')
  waveBadge.className = 'pp-hype-wave'
  const targetLabel = document.createElement('span')
  targetLabel.className = 'pp-hype-target'
  left.append(waveBadge, targetLabel)

  const right = document.createElement('div')
  right.className = 'pp-hype-right'
  const overflowPill = document.createElement('span')
  overflowPill.className = 'pp-hype-overflow'
  overflowPill.hidden = true
  const energyText = document.createElement('span')
  energyText.className = 'pp-hype-energy'
  right.append(overflowPill, energyText)
  head.append(left, right)

  const track = document.createElement('div')
  track.className = 'pp-hype-track'
  const fill = document.createElement('div')
  fill.className = 'pp-hype-fill'
  track.append(fill)

  const milestones = document.createElement('div')
  milestones.className = 'pp-hype-milestones'
  const pillEls = PANJAT_MILESTONES.map(([, text]) => {
    const el = document.createElement('span')
    el.className = 'pp-hype-ms'
    el.textContent = text
    milestones.append(el)
    return el
  })

  tank.append(head, track, milestones)

  const strip = document.createElement('div')
  strip.className = 'pp-hype-strip'
  const likeSpan = document.createElement('span')
  likeSpan.className = 'pphs-like'
  const queueSpan = document.createElement('span')
  queueSpan.className = 'pphs-queue'
  queueSpan.textContent = '💬 PINANG · ➕/↗️ Fast'
  const giftSpan = document.createElement('span')
  giftSpan.className = 'pphs-gift'
  giftSpan.textContent = '✨ Energi +⚡'
  const goldenSpan = document.createElement('span')
  goldenSpan.className = 'pphs-golden'
  goldenSpan.hidden = true
  strip.append(likeSpan, queueSpan, giftSpan, goldenSpan)

  const opsGrid = document.createElement('div')
  opsGrid.className = 'pp-hype-ops'
  for (const rowItems of PANJAT_V2_OPTIONS) {
    const row = document.createElement('div')
    row.className = 'pp-hype-ops-row'
    for (const opt of rowItems) {
      const cell = document.createElement('div')
      cell.className = `pp-hype-op ${opt.kind}`
      const n = document.createElement('span')
      n.className = 'pp-op-name'
      n.textContent = opt.name
      const f = document.createElement('span')
      f.className = 'pp-op-fx'
      f.textContent = opt.fx
      cell.append(n, f)
      row.append(cell)
    }
    opsGrid.append(row)
  }

  root.append(tank, strip, opsGrid)
  stage.append(root)

  let lastKey = ''

  function update(snapshot: PanjatSnapshot, online: boolean) {
    const isV2 = snapshot.state?.giftMode === 'v2-hype' && Boolean(snapshot.state?.hype)
    if (!isV2 || !snapshot.state?.hype) {
      if (!root.hidden) {
        root.hidden = true
        lastKey = ''
      }
      return
    }

    const h = snapshot.state.hype
    const golden = (snapshot.state.phase?.scoreMultiplier ?? 1) > 1
    const paused = !online || snapshot.status !== 'running'
    const key = JSON.stringify({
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
      g: golden
    })
    if (key === lastKey) return
    lastKey = key

    root.hidden = false
    root.className = paused ? 'pp-hype-hud is-paused' : 'pp-hype-hud'
    const isFinale = h.finaleLockSec > 0
    tank.className = isFinale
      ? 'pp-hype-tank is-finale'
      : h.sniping
        ? 'pp-hype-tank is-sniping'
        : 'pp-hype-tank'

    waveBadge.textContent = `WAVE ${h.wave}`
    targetLabel.textContent = isFinale
      ? `🌌 GRAND FINALE! Wave ${h.wave + 1} dalam ${h.finaleLockSec}d`
      : h.sniping
        ? `🔥 TINGGAL DIKIT! Lv.${h.nextLevel} ${h.nextLevelLabel}`
        : `${h.nextLevelIcon} Menuju Lv.${h.nextLevel} · ${h.nextLevelLabel}`

    if (h.overflowBank > 0) {
      overflowPill.hidden = false
      overflowPill.textContent = `+${h.overflowBank.toLocaleString('id-ID')}⚡ Cadangan`
    } else {
      overflowPill.hidden = true
    }

    energyText.textContent = `${h.energy.toLocaleString('id-ID')} / ${h.nextThreshold.toLocaleString('id-ID')} ⚡`

    const prevThresh = h.nextLevel > 1 ? h.levelThresholds[h.nextLevel - 2] : 0
    const span = Math.max(1, h.nextThreshold - prevThresh)
    const pct = isFinale ? 100 : Math.max(0, Math.min(100, ((h.energy - prevThresh) / span) * 100))
    if (fill.style) fill.style.width = `${pct.toFixed(1)}%`

    const doneSet = new Set(h.unlockedLevels)
    for (let i = 0; i < pillEls.length; i++) {
      const lv = (i + 1) as 1 | 2 | 3 | 4 | 5
      pillEls[i].className = doneSet.has(lv)
        ? 'pp-hype-ms is-done'
        : h.nextLevel === lv
          ? 'pp-hype-ms is-next'
          : 'pp-hype-ms'
    }

    likeSpan.textContent = `❤️ Like ${h.likeCount}/${h.likeTarget} (+25⚡)`
    if (golden) {
      goldenSpan.hidden = false
      goldenSpan.textContent = '🔥 2× FEVER!'
      queueSpan.hidden = true
    } else {
      goldenSpan.hidden = true
      queueSpan.hidden = false
    }
  }

  function dispose() {
    root.remove()
  }

  return {update, dispose}
}
