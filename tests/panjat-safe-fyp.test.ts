import assert from 'node:assert/strict'
import test from 'node:test'
import {createPanjatHud, pickPanjatCallHint} from '../apps/renderer-panjat-pinang/hud.ts'
import {createPanjatHypeHud} from '../apps/renderer-panjat-pinang/hype-hud.ts'
import {panjatGiftMenu} from '../games/panjat-pinang/gifts.ts'

const HARD_SELL_PATTERN = /(kirim\s+[^<]*rose|kirim\s+[^<]*parfum|\b1\s*koin|\b20\s*koin|1k=\+15|\b20k\b)/i

test('PP-SAFE-FYP: pickPanjatCallHint bebas teks hard-sell nominal koin di V1, V2, dan cliffhanger', () => {
  for (const isV2 of [false, true]) {
    for (const t of [0, 6, 12, 18, 24]) {
      const hint = pickPanjatCallHint(t, false, isV2)
      assert.doesNotMatch(hint, HARD_SELL_PATTERN, `Hint tidak boleh hard-sell koin: ${hint}`)
    }
    const cliff = pickPanjatCallHint(0, true, isV2)
    assert.match(cliff, /NAIK/i)
    assert.doesNotMatch(cliff, HARD_SELL_PATTERN)
  }
})

test('PP-SAFE-FYP: HUD antrean kosong dan hype-hud bebas tarif koin eksplisit', () => {
  const prevDoc = (globalThis as {document?: unknown}).document
  type MockEl = {
    className: string
    textContent: string
    innerHTML: string
    hidden: boolean
    style: Record<string, string>
    children: MockEl[]
    classList: {toggle: (cls: string, force?: boolean) => void}
    append: (...els: MockEl[]) => void
    replaceChildren: (...els: MockEl[]) => void
    remove: () => void
  }
  const toggled: Array<[string, boolean | undefined]> = []
  const makeEl = (): MockEl => {
    const el: MockEl = {
      className: '', textContent: '', innerHTML: '', hidden: false, style: {}, children: [],
      classList: {toggle(cls, force) { toggled.push([cls, force]) }},
      append(...els) { el.children.push(...els) },
      replaceChildren(...els) { el.children = [...els] },
      remove() {}
    }
    return el
  }
  const stage = makeEl()
  ;(globalThis as {document?: unknown}).document = {createElement: () => makeEl()}
  try {
    const hud = createPanjatHud(stage as unknown as HTMLElement)
    assert.ok(toggled.some(([cls, force]) => cls === 'pp-safe-fyp' && force === true))

    hud.update({
      version: 1, gameId: 'panjat-pinang', sessionId: 's-safe', seq: 1, status: 'running',
      state: {
        versionTag: 'v3.2.0', quality: 'medium', runState: 'CLIMBING', stateRemainingSec: 0,
        heightM: 1, maxHeightM: 15, oilLevel: 20,
        cliffhanger: {active: false, remainingSec: 0, rescuesNeeded: 0},
        climber: null, queue: [], giftBufferCount: 0,
        phase: {id: 'warmup', label: 'Fase 1', timeOfDay: 'day', scoreMultiplier: 1, wave: 1, elapsedSec: 10, totalSec: 900},
        hallOfFame: [], totalWins: 0, giftMode: 'v1-legacy',
        giftMenu: panjatGiftMenu(),
        liveSession: {durationSec: 0, elapsedSec: 10, remainingSec: 0, phase: 'open'},
        coinStats: {totalCoins: 0, verifiedCoins: 0, giftCount: 0, giftEvents: 0}
      }
    }, true, 0)

    const texts: string[] = []
    const walk = (n: MockEl) => {
      if (n.textContent) texts.push(n.textContent)
      if (n.innerHTML) texts.push(n.innerHTML)
      n.children.forEach(walk)
    }
    walk(stage)
    for (const txt of texts) {
      assert.doesNotMatch(txt, HARD_SELL_PATTERN, `Teks HUD tidak boleh hard-sell koin: ${txt}`)
    }

    const hypeStage = makeEl()
    const hypeHud = createPanjatHypeHud(hypeStage as unknown as HTMLElement)
    const hypeTexts: string[] = []
    const walkHype = (n: MockEl) => {
      if (n.textContent) hypeTexts.push(n.textContent)
      n.children.forEach(walkHype)
    }
    walkHype(hypeStage)
    for (const txt of hypeTexts) {
      assert.doesNotMatch(txt, HARD_SELL_PATTERN, `Teks Hype HUD tidak boleh mencantumkan tarif koin: ${txt}`)
    }
    hypeHud.dispose()
    hud.dispose()
  } finally {
    if (prevDoc === undefined) delete (globalThis as {document?: unknown}).document
    else (globalThis as {document?: unknown}).document = prevDoc
  }
})
