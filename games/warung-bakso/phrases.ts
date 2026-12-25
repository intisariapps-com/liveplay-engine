/** Kumpulan ucapan dan label teks di layar game Warung Bakso Nusantara. */
export const npcLabels = [
  'Tamu Warung',
  'Pelanggan Tetap',
  'Pembeli Lokal'
] as const

export const inspectGrumbles = [
  'Waduh, bersih semua kok! Siapa nih yang jail?!',
  'Mejanya kinclong semua! Jangan iseng ketik BERSIH!',
  'Capek-capek dicek, nggak ada mangkuk sama sekali!'
] as const

export const spilledAlert = 'Meja penuh mangkuk! Ketik BERSIH!'
export const callToAction = 'Ketik <b>BAKSO</b> untuk main!'

export type ThanksBanner = {
  kind: 'FOLLOW' | 'GIFT' | 'LIKE' | 'SHARE'
  username: string
  giftName?: string
  count?: number
}

export function formatThanks(t: ThanksBanner): string {
  switch (t.kind) {
    case 'FOLLOW':
      return `Terima kasih ${t.username} sudah follow!`
    case 'SHARE':
      return `Terima kasih ${t.username} sudah bagikan siaran!`
    case 'LIKE':
      return `Terima kasih ${t.username} atas ${t.count ?? 1} tap-tap layar!`
    case 'GIFT':
      return `Terima kasih ${t.username} atas ${t.count ?? 1}x ${t.giftName || 'Hadiah'}!`
  }
}

const orderWord = /(?:bak+s+o+|bas+o+)/i
const nonSingleQty = /\b(?:bak+s+o+|bas+o+)\s+(?!1\b)\d+/i

/** Matches any comment containing bakso/baso variants unless a quantity != 1 is given. */
export function isBaksoOrder(message: string): boolean {
  const text = message.trim()
  return orderWord.test(text) && !nonSingleQty.test(text)
}
