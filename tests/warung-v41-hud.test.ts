import assert from 'node:assert/strict'
import test from 'node:test'
import {createHud, resolveSpotlight} from '../apps/renderer/hud.ts'
import {createClosingOverlay} from '../apps/renderer/closing.ts'
import type {Snapshot} from '../packages/client/index.ts'

class MockEl {
  tagName: string
  className = ''
  hidden = false
  textContent = ''
  children: MockEl[] = []
  parent: MockEl | null = null
  classList = {
    toggle: (_cls: string, _force?: boolean) => {}
  }
  style: Record<string, string> & {setProperty: (k: string, v: string) => void}

  constructor(tag: string) {
    this.tagName = tag
    const self = this
    this.style = Object.assign({} as Record<string, string>, {
      setProperty(k: string, v: string) { self.style[k] = v }
    })
  }
  append(...nodes: MockEl[]) {
    for (const n of nodes) { n.parent = this; this.children.push(n) }
  }
  replaceChildren(...nodes: MockEl[]) {
    this.children = []
    this.append(...nodes)
  }
  remove() {
    if (!this.parent) return
    this.parent.children = this.parent.children.filter(c => c !== this)
    this.parent = null
  }
  querySelector() { return null }
}

function walkText(el: MockEl): string {
  return [el.textContent, ...el.children.map(walkText)].filter(Boolean).join(' ')
}

function findByClass(el: MockEl, cls: string): MockEl | undefined {
  if (el.className.split(/\s+/).includes(cls)) return el
  for (const c of el.children) {
    const found = findByClass(c, cls)
    if (found) return found
  }
  return undefined
}

test('V4.1 Bagian 3: HUD 2-Baris Ramping merender Tangki 5 Level, Zona Sniping, Overflow Bank & menyembunyikan papan 13 gift lama', () => {
  const prevDoc = (globalThis as {document?: unknown}).document
  ;(globalThis as {document?: unknown}).document = {createElement: (tag: string) => new MockEl(tag)}
  try {
    const stage = new MockEl('div')
    const hud = createHud(stage as unknown as HTMLElement)
    const snapV4: Snapshot = {
      version: 1, gameId: 'warung-bakso', sessionId: 's41', seq: 1, status: 'running',
      state: {
        customers: [], scores: [{id: 'u1', username: 'SultanRaka', points: 100}],
        effects: {steam: 0, lamp: 0, rain: 0},
        giftMode: 'v4-hype',
        fever: {pct: 100, active: true, remainingSec: 12},
        hype: {
          wave: 2, energy: 300, maxEnergy: 3360,
          nextLevel: 2, nextLevelLabel: 'Suasana & Komedi', nextLevelIcon: '❄️',
          nextThreshold: 336, levelThresholds: [112, 336, 784, 1680, 3360],
          unlockedLevels: [1], overflowBank: 450, finaleLockSec: 0, sniping: true,
          likeCount: 18, likeTarget: 73
        }
      }
    }

    hud.update(snapV4, true, false, 1)
    const hypeHud = findByClass(stage, 'hype-hud')!
    const giftBoard = findByClass(stage, 'gift-board')!
    const feverBar = findByClass(stage, 'fever-bar')!
    const ladderCard = findByClass(stage, 'ladder-card')!
    const queueCard = findByClass(stage, 'queue')!
    const rankCard = findByClass(stage, 'rank')!

    assert.equal(hypeHud.hidden, false, 'Poster Tangga Koin wajib tampil pada giftMode=v4-hype')
    assert.equal(giftBoard.hidden, true, 'Papan 13 gift lama wajib disembunyikan pada giftMode=v4-hype')
    assert.equal(feverBar.hidden, true, 'Bar FEVER V3 lama wajib disembunyikan pada giftMode=v4-hype')
    assert.ok(ladderCard, 'Kartu Tangga Koin 7-tier wajib dirender')
    const fullText = walkText(hypeHud)
    assert.match(fullText, /KIRIM GIFT UNTUK UBAH SUASANA/)
    assert.match(fullText, /LIKE 18\/73/)
    assert.match(fullText, /1\+.*Salju/)
    assert.match(fullText, /1k\+.*Galaxy/)
    assert.match(walkText(queueCard), /ANTREAN BAKSO/)
    assert.match(walkText(rankCard), /PARA SULTAN/)

    // Beralih ke v3-legacy -> papan 13 gift tampil kembali, hype-hud tersembunyi
    hud.update({...snapV4, seq: 2, state: {...snapV4.state!, giftMode: 'v3-legacy'}}, true, false, 2)
    assert.equal(hypeHud.hidden, true)
    assert.equal(giftBoard.hidden, false)

    // Spotlight: Penentu Ledakan & Kudeta Takhta
    const finisherSpot = resolveSpotlight({
      ...snapV4,
      state: {...snapV4.state!, thanks: {kind: 'GIFT', eventId: 'hype-2-2-1', username: 'Budi', giftName: 'Lv.2 · Suasana & Komedi', count: 1}}
    })
    assert.ok(finisherSpot && /PENENTU LEDAKAN: Budi/i.test(finisherSpot.title))

    const coupSpot = resolveSpotlight({
      ...snapV4,
      state: {...snapV4.state!, hype: {...snapV4.state!.hype!, crownCoup: {username: 'Dina', prevLeader: 'SultanRaka', eventId: 'coup-1'}}}
    })
    assert.ok(coupSpot && /TAKHTA BARU: Dina/i.test(coupSpot.title))

    // Plakat tutup SESSION_SUMMARY menyertakan Wave
    const closeStage = new MockEl('div')
    const closing = createClosingOverlay(closeStage as unknown as HTMLElement)
    closing.update({
      ...snapV4,
      state: {...snapV4.state!, servedTotal: 42, liveSession: {durationSec: 60, elapsedSec: 60, remainingSec: 0, phase: 'closed'}}
    })
    assert.match(walkText(closeStage), /42 mangkok · Wave 2/)
    closing.dispose()
    assert.equal(closeStage.children.length, 0)

    hud.dispose()
    assert.equal(stage.children.length, 0)
  } finally {
    if (prevDoc === undefined) delete (globalThis as {document?: unknown}).document
    else (globalThis as {document?: unknown}).document = prevDoc
  }
})
