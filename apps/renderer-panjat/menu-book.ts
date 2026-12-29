import type {PanjatGiftBoardStyle, PanjatSnapshot} from '../../packages/client/panjat-pinang.ts'
import {panjatGiftMenu} from '../../games/panjat-pinang/gifts.ts'

const FREE_ACTIONS_17AN = [
  {num: '1.', icon: '🎋', name: 'PINANG', fx: 'Antre'},
  {num: '2.', icon: '⬆️', name: 'NAIK', fx: 'Dorong'},
  {num: '3.', icon: '🛢️', name: 'LICIN', fx: 'Oli +5%'},
  {num: '4.', icon: '🤍', name: 'KAPUR', fx: 'Lap Oli'},
  {num: '5.', icon: '💃', name: 'JOGET', fx: 'Sorak'},
  {num: '6.', icon: '🌦️', name: 'HUJAN', fx: 'Cuaca'}
] as const

const GIFT_ITEMS_17AN = panjatGiftMenu()

/**
 * Multi-Gaya Daftar Menu Panjat Pinang 3D (`PP-MULTI-MENU-STYLE`):
 * - `book-17an` (Default — Gaya A): Papan Buku Menu 2-Kolom 17-an (Merah-Putih/Emas)
 * - `ticker-compact` (Gaya B): Pita ringkas 3 kartu gift bergilir setiap 5 detik
 * - `minimal-fyp` (Gaya C): Tersembunyi (hanya bar Hype WAVE 1 yang tampil)
 */
export function createPanjatMenuBook(stage: HTMLElement) {
  // Gaya A: Papan Buku Menu 2-Kolom 17-an
  const book = document.createElement('div')
  book.className = 'pp-book-17an'
  book.hidden = true

  const cols = document.createElement('div')
  cols.className = 'pp-book-cols'

  const leftCol = document.createElement('div')
  leftCol.className = 'pp-book-col'
  const leftHead = document.createElement('div')
  leftHead.className = 'pp-book-head'
  leftHead.textContent = '🎋 AKSI GRATIS (1–6)'
  leftCol.append(leftHead)
  for (const item of FREE_ACTIONS_17AN) {
    const row = document.createElement('div')
    row.className = 'pp-book-row'
    const l = document.createElement('span')
    l.className = 'pp-br-name'
    l.textContent = `${item.num} ${item.icon} ${item.name}`
    const r = document.createElement('span')
    r.className = 'pp-br-fx'
    r.textContent = item.fx
    row.append(l, r)
    leftCol.append(row)
  }

  const rightCol = document.createElement('div')
  rightCol.className = 'pp-book-col is-gifts'
  const rightHead = document.createElement('div')
  rightHead.className = 'pp-book-head'
  rightHead.textContent = '🎁 MENU GIFT 17-AN'
  rightCol.append(rightHead)
  for (const g of GIFT_ITEMS_17AN) {
    const row = document.createElement('div')
    row.className = `pp-book-row is-${g.side}`
    const l = document.createElement('span')
    l.className = 'pp-br-name'
    l.textContent = `${g.icon} ${g.gift}`
    const r = document.createElement('span')
    r.className = 'pp-br-fx'
    r.textContent = g.action
    row.append(l, r)
    rightCol.append(row)
  }

  cols.append(leftCol, rightCol)
  const foot = document.createElement('div')
  foot.className = 'pp-book-foot'
  foot.textContent = '🎋 Lomba 17-an Interaktif · Ketik 1–6 atau nama aksi di kolom komentar!'
  book.append(cols, foot)

  // Gaya B: Pita Ringkas 3 Kartu Gift Bergilir
  const ticker = document.createElement('div')
  ticker.className = 'pp-ticker-compact'
  ticker.hidden = true

  stage.append(book, ticker)

  let lastStyle: PanjatGiftBoardStyle | '' = ''
  let lastTickerPage = -1

  function renderTickerPage(pageIdx: number) {
    const start = (pageIdx % 2) * 3
    const slice = GIFT_ITEMS_17AN.slice(start, start + 3)
    ticker.replaceChildren(
      ...slice.map(g => {
        const pill = document.createElement('div')
        pill.className = `pp-tick-pill is-${g.side}`
        const n = document.createElement('span')
        n.className = 'pp-tick-name'
        n.textContent = `${g.icon} ${g.gift}`
        const f = document.createElement('span')
        f.className = 'pp-tick-fx'
        f.textContent = g.action
        pill.append(n, f)
        return pill
      })
    )
  }

  function update(snapshot: PanjatSnapshot, timeSec: number) {
    const isV2 = snapshot.state?.giftMode !== 'v1-legacy'
    const style: PanjatGiftBoardStyle = snapshot.state?.giftBoardStyle ?? 'book-17an'
    stage.classList?.toggle?.('pp-mode-book', isV2 && style === 'book-17an')
    stage.classList?.toggle?.('pp-mode-ticker', isV2 && style === 'ticker-compact')

    if (!isV2 || style === 'minimal-fyp') {
      book.hidden = true
      ticker.hidden = true
      lastStyle = style
      return
    }

    if (style === 'book-17an') {
      book.hidden = false
      ticker.hidden = true
    } else {
      book.hidden = true
      ticker.hidden = false
      const pageIdx = Math.floor(Math.max(0, timeSec) / 5) % 2
      if (lastStyle !== style || pageIdx !== lastTickerPage) {
        lastTickerPage = pageIdx
        renderTickerPage(pageIdx)
      }
    }
    lastStyle = style
  }

  function dispose() {
    stage.classList?.remove?.('pp-mode-book', 'pp-mode-ticker')
    book.remove()
    ticker.remove()
  }

  return {update, dispose}
}
