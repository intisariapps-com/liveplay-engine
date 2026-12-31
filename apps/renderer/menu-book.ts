import type {Snapshot} from '../../packages/client/index.ts'

export const WARUNG_MENU_ITEMS = [
  {num: '1.', icon: '🍜', label: 'Bakso Urat'},
  {num: '2.', icon: '🌶️', label: 'Bakso Mercon'},
  {num: '3.', icon: '🥣', label: 'Bakso Jumbo'},
  {num: '4.', icon: '🍲', label: 'Bakso Komplit'},
  {num: '5.', icon: '🧹', label: 'Bersih Meja'},
  {num: '6.', icon: '💃', label: 'Joget Warung'}
] as const

/**
 * Template Buku Menu 2-Halaman Warung Bakso Nusantara (9:16):
 * - Header Pill merah marun: status memasak real-time / FEVER / judul warung
 * - Halaman Kiri: Daftar Menu Bernomor 1-6 + Easter Egg NGUTANG
 * - Halaman Kanan: Daftar 6-Tier Gift Sinkron (Efek — Nama Gift) + Tap/Follow
 * - Footer 1 Baris: Petunjuk singkat ketik angka 1-6 / nama bakso
 */
export function createMenuBook(stage: HTMLElement) {
  const brand = document.createElement('div')
  brand.className = 'mb-brand'
  brand.textContent = '🍲 WARUNG BAKSO NUSANTARA'
  brand.hidden = true

  const root = document.createElement('div')
  root.className = 'menu-book-wrap'
  root.hidden = true

  const header = document.createElement('div')
  header.className = 'mb-header'
  const headerIcon = document.createElement('span')
  headerIcon.className = 'mb-h-icon'
  headerIcon.textContent = '🍲'
  const headerText = document.createElement('span')
  headerText.className = 'mb-h-text'
  headerText.textContent = 'Warung Bakso Nusantara'
  header.append(headerIcon, headerText)

  const book = document.createElement('div')
  book.className = 'mb-book'

  // Halaman Kiri: BUKU MENU (1-6 + NGUTANG)
  const leftPage = document.createElement('div')
  leftPage.className = 'mb-page mb-page-left'
  const leftTitle = document.createElement('div')
  leftTitle.className = 'mb-title'
  leftTitle.textContent = '📖 BUKU MENU'
  const leftList = document.createElement('div')
  leftList.className = 'mb-list'
  for (const item of WARUNG_MENU_ITEMS) {
    const row = document.createElement('div')
    row.className = 'mb-row'
    const num = document.createElement('span')
    num.className = 'mb-num'
    num.textContent = item.num
    const ico = document.createElement('span')
    ico.className = 'mb-ico'
    ico.textContent = item.icon
    const lbl = document.createElement('span')
    lbl.className = 'mb-lbl'
    lbl.textContent = item.label
    row.append(num, ico, lbl)
    leftList.append(row)
  }
  const debtNote = document.createElement('div')
  debtNote.className = 'mb-debt'
  debtNote.textContent = '💳 BAYAR = Sopan · 🏃 KELUAR = Kabur!'
  leftPage.append(leftTitle, leftList, debtNote)

  // Halaman Kanan: MENU GIFT (6-Tier sinkron)
  const rightPage = document.createElement('div')
  rightPage.className = 'mb-page mb-page-right'
  const rightTitle = document.createElement('div')
  rightTitle.className = 'mb-title'
  rightTitle.textContent = '🎁 MENU GIFT'
  const rightList = document.createElement('div')
  rightList.className = 'mb-list'
  const freeRow = document.createElement('div')
  freeRow.className = 'mb-free'
  freeRow.textContent = '❤️ Like → VIP · ➕ Follow → Antrean'
  rightPage.append(rightTitle, rightList, freeRow)

  book.append(leftPage, rightPage)

  const footer = document.createElement('div')
  footer.className = 'mb-footer'
  footer.textContent = 'Ketik 1–4 / BAKSO (Pesan) · BAYAR / KELUAR (Selesai)'

  const ticker = document.createElement('div')
  ticker.className = 'mb-ticker'
  ticker.hidden = true
  const tickerTitle = document.createElement('div')
  tickerTitle.className = 'mb-ticker-title'
  const tickerList = document.createElement('div')
  tickerList.className = 'mb-ticker-list'
  ticker.append(tickerTitle, tickerList)

  const minimal = document.createElement('div')
  minimal.className = 'mb-minimal'
  minimal.hidden = true

  root.append(header, book, footer, ticker, minimal)
  stage.append(brand, root)

  let lastMenuKey = ''
  let lastHeaderKey = ''
  let lastFooterKey = ''
  let lastTickerKey = ''
  let lastMinimalIndex = -1

  function update(snapshot: Snapshot, online: boolean, footerText?: string, footerWarn = false) {
    const isV4 = snapshot.state?.giftMode === 'v4-hype'
    if (!isV4) {
      if (!root.hidden) root.hidden = true
      if (!brand.hidden) brand.hidden = true
      return
    }
    root.hidden = false
    brand.hidden = false
    const style = snapshot.state?.menuStyle ?? 'book'
    book.hidden = style !== 'book'
    footer.hidden = style !== 'book'
    ticker.hidden = style !== 'ticker-compact'
    minimal.hidden = style !== 'minimal-fyp'
    const paused = !online || snapshot.status !== 'running'
    root.classList.toggle('is-paused', paused)

    if (footerText !== undefined) {
      const fKey = `${footerWarn ? 'w' : 'n'}|${footerText}`
      if (fKey !== lastFooterKey) {
        lastFooterKey = fKey
        footer.classList.toggle('is-warn', footerWarn)
        if (footerWarn && !footerText.includes('<b>')) footer.textContent = footerText
        else footer.innerHTML = footerText
      }
    }

    // Header Pill real-time: sembunyikan saat idle agar tidak dobel dengan .mb-brand di atas menu
    const ordering = snapshot.state?.customers?.find(c => c.phase === 'ORDERING' || c.phase === 'RECEIVING')
    const fv = snapshot.state?.fever
    let hIcon = ''
    let hText = ''
    if (!online) {
      hIcon = '⚠️'
      hText = 'Koneksi terputus'
    } else if (snapshot.status === 'ready') {
      hIcon = '🍜'
      hText = 'Siap Buka · Ketik 1–6'
    } else if (snapshot.status === 'paused') {
      hIcon = '⏸️'
      hText = 'Warung Dijeda Sementara'
    } else if (fv?.active) {
      hIcon = '🔥'
      hText = `FEVER 2× AKTIF · ${fv.remainingSec}d`
    } else if (ordering) {
      const v = ordering.variant === 'spicy' ? 'Bakso Mercon' : ordering.variant === 'jumbo' ? 'Bakso Jumbo' : 'Bakso Urat'
      hIcon = ordering.variant === 'spicy' ? '🌶️' : '🍲'
      hText = `Masak ${v} · @${ordering.username.slice(0, 14)}`
    }
    header.hidden = !hText
    const hKey = `${hIcon}|${hText}`
    if (hText && hKey !== lastHeaderKey) {
      lastHeaderKey = hKey
      headerIcon.textContent = hIcon
      headerText.textContent = hText
    }

    // Halaman Kanan: Sinkron dengan giftMenu (6-Tier)
    const menu = snapshot.state?.giftMenu ?? []
    const mKey = JSON.stringify(menu)
    if (mKey !== lastMenuKey) {
      lastMenuKey = mKey
      const rows = (menu.length ? menu.slice(0, 6) : [{icon: '🎁', gift: 'Gift LIVE', action: 'Reaksi warung'}]).map(item => {
        const row = document.createElement('div')
        row.className = 'mb-gift-row'
        const left = document.createElement('span')
        left.className = 'mb-g-fx'
        left.textContent = `${item.icon ?? '🎁'} ${item.action}`
        const right = document.createElement('span')
        right.className = 'mb-g-name'
        right.textContent = item.gift
        row.append(left, right)
        return row
      })
      rightList.replaceChildren(...rows)
    }

    const elapsedSec = Math.max(0, snapshot.state?.liveSession?.elapsedSec ?? 0)
    const pageCount = Math.max(1, Math.ceil(menu.length / 3))
    const tickerPage = Math.floor(elapsedSec / 6) % pageCount
    const tickerKey = `${tickerPage}|${mKey}`
    if (tickerKey !== lastTickerKey) {
      lastTickerKey = tickerKey
      const start = tickerPage * 3
      const items = (menu.length ? menu.slice(start, start + 3) : [{icon:'🎁',gift:'Gift LIVE',action:'Reaksi warung'}])
      tickerTitle.textContent = menu.length
        ? `GIFT PILIHAN · ${start + 1}–${Math.min(start + items.length, menu.length)} / ${menu.length}`
        : 'GIFT PILIHAN'
      const page = document.createElement('div')
      page.className = 'mb-ticker-page'
      const cards = items.map(item => {
        const card = document.createElement('div')
        card.className = 'mb-ticker-card'
        const name = document.createElement('strong')
        name.className = 'mb-ticker-gift'
        name.textContent = `${item.icon ?? '🎁'} ${item.gift}`
        const action = document.createElement('span')
        action.className = 'mb-ticker-action'
        action.textContent = item.action
        card.append(name, action)
        return card
      })
      page.append(...cards)
      tickerList.replaceChildren(page)
    }

    const minimalIndex = Math.floor(elapsedSec / 6) % WARUNG_MENU_ITEMS.length
    if (minimalIndex !== lastMinimalIndex) {
      lastMinimalIndex = minimalIndex
      const item = WARUNG_MENU_ITEMS[minimalIndex]
      const card = document.createElement('div')
      card.className = 'mb-minimal-card'
      const order = document.createElement('span')
      order.className = 'mb-minimal-order'
      order.textContent = item.num
      const icon = document.createElement('span')
      icon.className = 'mb-minimal-icon'
      icon.textContent = item.icon
      const label = document.createElement('strong')
      label.className = 'mb-minimal-label'
      label.textContent = item.label
      const action = document.createElement('span')
      action.className = 'mb-minimal-action'
      action.textContent = `Ketik ${item.num.slice(0, -1)}`
      card.append(order, icon, label, action)
      minimal.replaceChildren(card)
    }
  }

  function dispose() {
    brand.remove()
    root.remove()
  }

  return {update, dispose}
}
