import {normalizeViewerText, parseMenuSlotNumber} from '../../packages/game-sdk/index.ts'

/** Kumpulan ucapan dan label teks di layar game Warung Bakso Nusantara. */
export const npcLabels = [
  'Raka_07',
  'Sinta',
  'Dika.id',
  'Nadia',
  'Fajar',
  'Tika',
  'Galih',
  'Rina',
  'Bayu',
  'Maya',
  'Yoga_88',
  'Lia',
  'Reza',
  'Ayu',
  'Dimas',
  'Putri',
  'Bima',
  'Sari',
  'Ilham',
  'Wulan',
  'Hendra',
  'Dewi',
  'Bagas',
  'Citra',
  'Rendy',
  'Novi',
  'Arif',
  'Intan',
  'Taufik',
  'Mega',
  'Wahyu',
  'Laras',
  'Eko',
  'Vina',
  'Doni',
  'Tiara'
] as const

export const inspectGrumbles = [
  'Waduh, bersih semua kok! Siapa nih yang jail?!',
  'Mejanya kinclong semua! Jangan iseng ketik BERSIH!',
  'Capek-capek dicek, nggak ada mangkuk sama sekali!'
] as const

export const spilledAlert = 'Meja penuh mangkuk! Ketik BERSIH!'
export const callToAction = 'Ketik <b>BAKSO</b> untuk main!'
/** Variasi ajakan perintah game untuk rotasi banner (#call) di layar. */
export const callToActionLines = [
  'Ketik <b>BAKSO</b> untuk main!',
  'Mau pedas? Ketik <b>PEDAS</b>!',
  'Porsi besar? Ketik <b>JUMBO</b>!',
  'Ayo ramai! Ketik <b>JOGET</b>!',
  'Bikin heboh, ketik <b>LOMPAT</b>!',
  'Suka kuahnya? Ketik <b>MANTAP</b>!',
  'Meja kotor? Ketik <b>BERSIH</b>!',
  'Selesai makan? Ketik <b>BAYAR</b> (Teladan) atau <b>KELUAR</b> (Kabur)!'
] as const

/** Naskah sajian yang sama dipakai TTS Neural, suara browser dan balon koki. */
export function formatServeSpeech(username: string, variant?: string, servedOrders = 0): string {
  const clean = username.trim() || 'Kak'
  const who = clean.length > 14 ? `${clean.slice(0, 13)}…` : clean
  if (servedOrders >= 3) return `Siap ${who}, langganan balik lagi!`
  const menu = variant === 'spicy' ? 'Bakso pedas' : variant === 'jumbo' ? 'Bakso jumbo' : 'Bakso hangat'
  return `${menu} buat ${who}, monggo!`
}

export type ThanksBanner = {
  kind: 'FOLLOW' | 'GIFT' | 'LIKE' | 'SHARE'
  username: string
  eventId?: string
  giftName?: string
  count?: number
}

export const followPhrases = [
  'Terima kasih {name} sudah follow!',
  'Makasih {name} udah follow warung kami!',
  'Selamat datang {name}, terima kasih sudah follow!',
  'Wah, makasih {name} sudah follow, mampir makan bakso yuk!',
  'Asyik! {name} baru saja follow, sehat selalu ya!',
  'Terima kasih banyak {name} atas follow-nya!',
  'Hore, {name} sudah follow! Ketik bakso untuk pesan ya!',
  'Salam hangat untuk {name}, terima kasih sudah follow!',
  'Makasih {name} sudah ikut meramaikan warung bakso!',
  'Mantap {name}, terima kasih sudah follow live kami!'
] as const

export const giftPhrases = [
  'Terima kasih {name} atas {count}x {gift}!',
  'Mantap {name}! Makasih banyak {count}x {gift}-nya!',
  'Wih, {name} kirim {count}x {gift}, berkah selalu!',
  'Luar biasa {name}! Terima kasih {count}x {gift}-nya!',
  'Alhamdulillah, makasih {name} buat {count}x {gift}!',
  'Keren banget {name}, makasih sudah kirim {count}x {gift}!',
  'Dukungan {count}x {gift} dari {name}, terima kasih banyak!',
  'Warung makin laris berkat {count}x {gift} dari {name}!',
  'Makasih {name} atas saweran {count}x {gift}-nya!',
  'Jempol buat {name}! Terima kasih {count}x {gift}!'
] as const

export const likePhrases = [
  'Terima kasih {name} atas {count} tap-tap layar!',
  'Semangat terus {name}, makasih {count} like-nya!',
  'Wah, {name} kasih {count} tap layar, terima kasih!',
  'Layar makin panas! Makasih {name} atas {count} like!',
  'Terima kasih {name}, {count} tap-tap layarnya sangat membantu!',
  'Mantap {name}! Makasih banyak {count} like untuk warung kami!',
  'Asyik, {name} kirim {count} tap layar! Sehat selalu ya!',
  'Makasih {name} sudah tap-tap {count} kali di siaran ini!',
  'Dukungan {count} like dari {name}, terima kasih!',
  'Gas terus {name}, makasih atas {count} tap-tap layarnya!'
] as const

export const sharePhrases = [
  'Terima kasih {name} sudah bagikan siaran!',
  'Makasih {name} sudah share, makin ramai warungnya!',
  'Keren {name}, terima kasih sudah bantu share live ini!',
  'Salam hangat {name}, makasih banyak sudah bagikan siaran!',
  'Warung makin ramai berkat share dari {name}, terima kasih!',
  'Terima kasih {name} sudah mengajak teman nonton bareng!',
  'Mantap {name}! Makasih sudah share siaran warung bakso!',
  'Bantuan share dari {name} sangat berarti, terima kasih!',
  'Makasih {name} sudah bagikan keseruan warung Nusantara!',
  'Hore! {name} baru saja share siaran, berkah selalu ya!'
] as const

export const reminderPhrases = [
  '{name}, yuk selesaikan baksonya. Teman-teman sudah antre!',
  'Eh {name}, baksonya sudah habis belum? Yang lain nunggu nih!',
  'Kak {name}, kalau sudah kenyang boleh ketik keluar ya!',
  'Permisi {name}, antrean di belakang sudah panjang nih!',
  'Yuk {name}, kuahnya keburu dingin, teman-teman siap duduk!',
  'Halo {name}, jangan lupa ketik keluar kalau sudah selesai makan!',
  'Kak {name}, kursinya ditunggu pelanggan berikutnya ya!',
  'Semangat habisin baksonya {name}, antrean masih ramai!',
  'Eh {name}, enak banget ya baksonya sampai betah duduk?',
  'Kak {name}, yuk gantian meja dengan teman-teman di antrean!'
] as const

export const spilledPhrases = [
  'Meja penuh mangkuk! Ketik BERSIH buat bantu koki!',
  'Waduh, mangkuknya numpuk sampai tumpah! Ketik BERSIH!',
  'Tolong! Ada meja penuh mangkuk kotor, ketik BERSIH ya!',
  'Meja berantakan nih, yuk bantu ketik BERSIH di chat!',
  'Mangkuk sudah meluber! Ketik BERSIH biar meja kinclong lagi!',
  'Koki kewalahan! Ketik BERSIH untuk membersihkan meja!',
  'Awas tumpah! Segera ketik BERSIH supaya pelanggan bisa duduk!',
  'Ada meja penuh mangkuk bekas makan, ketik BERSIH yuk!',
  'Meja kotor menumpuk, siapa mau bantu ketik BERSIH?',
  'Pelanggan butuh meja bersih! Ketik BERSIH di kolom komentar!'
] as const

function fill(template: string, vars: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (_, k) => String(vars[k] ?? ''))
}

export function formatThanks(t: ThanksBanner, variant = 0): string {
  const idx = Math.abs(variant) % 10
  switch (t.kind) {
    case 'FOLLOW':
      return fill(followPhrases[idx], {name: t.username})
    case 'SHARE':
      return fill(sharePhrases[idx], {name: t.username})
    case 'LIKE':
      return fill(likePhrases[idx], {name: t.username, count: t.count ?? 1})
    case 'GIFT': {
      const rawGift = (t.giftName || 'Hadiah').replace(/\blv\.?\s*\d+\s*[·•-]?\s*/gi, '').replace(/[·•]+/g, ' ').trim() || 'Hadiah'
      if (t.eventId?.startsWith('hype-')) {
        const hypeLines = [
          'Boom! {name} meledakkan efek {gift}, warung langsung heboh!',
          'Gokil {name}! Warung meledak {gift}, semua bersorak!',
          'Mantap {name} jadi penentu ledakan {gift} hari ini!'
        ]
        return fill(hypeLines[idx % hypeLines.length], {name: t.username, gift: rawGift})
      }
      return fill(giftPhrases[idx], {name: t.username, count: t.count ?? 1, gift: rawGift})
    }
  }
}

export function formatReminder(username: string, variant = 0): string {
  const idx = Math.abs(variant) % 10
  return fill(reminderPhrases[idx], {name: username})
}

export function formatSpilled(variant = 0): string {
  const idx = Math.abs(variant) % 10
  return spilledPhrases[idx]
}

export function formatInspect(variantIndex = 0): string {
  const idx = Math.abs(Math.trunc(variantIndex)) % inspectGrumbles.length
  return inspectGrumbles[idx]
}

export const CHEF_CALLS = [
  'Bakso hangat, pedas atau jumbo, monggo dipilih!',
  'Kuah kaldu segar siap diracik, ketik BAKSO!',
  'Mau mangkuk besar? Ketik BAKSO JUMBO di chat!',
  'Suka yang nampol? Ketik BAKSO PEDAS sekarang!',
  'Warung Bakso Nusantara siap melayani, yuk pesan!',
  'Mampir dulu kak, bakso hangat baru matang nih!'
] as const

export const CUSTOMER_PRAISES: readonly string[] = [
  'Enak banget baksonya, Pak!',
  'Makasih Pak, kuah kaldunya mantap!',
  'Baksonya segar banget, makasih ya Pak!',
  'Wah porsinya pas dan hangat, makasih Pak!',
  'Mantap betul baksonya, besok mampir lagi Pak!',
  'Kuahnya gurih banget, terima kasih Pak!'
]

export function formatCustomerPraise(variantIndex = 0): string {
  const idx = Math.abs(Math.trunc(variantIndex)) % CUSTOMER_PRAISES.length
  return CUSTOMER_PRAISES[idx]
}

export type EmoteKind = 'dance' | 'jump' | 'thumb' | 'spicy'
export type OrderVariant = 'spicy' | 'jumbo'
export type WeatherVote = 'pagi' | 'warung' | 'angin' | 'malam' | 'hujan' | 'petir'

/** Menormalkan font bergaya Unicode (mis. `𝙗𝙖𝙠𝙨𝙤`, `𝐁𝐀𝐊𝐒𝐎 𝟏𝟎`) ke ASCII biasa melalui helper global SDK. */
export function normalizeChatText(message: string): string {
  return normalizeViewerText(message)
}

/** v4.2.0: menerima perintah keluar (termasuk font Unicode & frasa singkat alami) tanpa menangkap kalimat acak. */
export function parseLeaveCommand(message: string): boolean {
  const text = normalizeChatText(message).toLowerCase()
  if (!text || text.length > 40) return false
  return /^(?:(?:udah|sudah|mau|izin|aku|saya|kenyang)\s+)*(?:ke?luar+|cabut|selesai\s+makan)(?:\s+(?:bang|pak|mang|kak|min|ya|dong|dulu|nih))*$/.test(text)
}

export function parseEmote(message: string): EmoteKind | null {
  const text = normalizeChatText(message).toLowerCase()
  if (/\b(?:joget|goyang|nari)\b/.test(text)) return 'dance'
  if (/\b(?:lompat|loncat)\b/.test(text)) return 'jump'
  if (/\b(?:mantap|enak|jos+|bintang\s*5)\b/.test(text)) return 'thumb'
  if (/\b(?:pedas|pedes|huhah)\b/.test(text)) return 'spicy'
  return null
}

/** v4.2.0: sorak ringan untuk penonton yang belum aktif di warung (ber-cooldown, tidak spawn pelanggan). */
export function parseCrowdCheer(message: string): boolean {
  const text = normalizeChatText(message).toLowerCase()
  if (!text) return false
  return /\b(?:semangat+|hore+|keren|mantap|enak|joget|goyang|nari|lompat|loncat|jos+)\b/.test(text)
}

export function parseVariant(message: string): OrderVariant | undefined {
  const text = normalizeChatText(message).toLowerCase()
  if (/\b(?:pedas+|pedes+|mercon|sambal|level|lvl)\b/.test(text)) return 'spicy'
  if (/\b(?:jumbo+|besar|komplit|raksasa|beranak)\b/.test(text)) return 'jumbo'
  return undefined
}

export function parseCleanCommand(message: string): boolean {
  const text = normalizeChatText(message).toLowerCase()
  return /\b(?:bersih|berish)\b/.test(text)
}

export type MenuNumberAction =
  | {kind: 'order'; variant: OrderVariant | undefined}
  | {kind: 'clean'}
  | {kind: 'emote'; emote: EmoteKind}

/** Memetakan ketikan angka menu 1..6 (termasuk frasa alami) sesuai Buku Menu 2-Halaman Warung Bakso Nusantara. */
export function parseMenuNumber(message: string): MenuNumberAction | undefined {
  const slot = parseMenuSlotNumber(message, 6)
  if (slot === 1) return {kind: 'order', variant: undefined}
  if (slot === 2) return {kind: 'order', variant: 'spicy'}
  if (slot === 3 || slot === 4) return {kind: 'order', variant: 'jumbo'}
  if (slot === 5) return {kind: 'clean'}
  if (slot === 6) return {kind: 'emote', emote: 'dance'}
  return undefined
}

export type ChatGimmickKind = 'ngutang' | 'mie_ayam' | 'tanya_menu'

/** Mendeteksi gimmick chat (ngutang, mie ayam, tanya menu) untuk memicu kategori S.A.N.J.U.N.G. CHAT_GIMMICK. */
export function parseChatGimmick(message: string): ChatGimmickKind | undefined {
  const text = normalizeChatText(message).toLowerCase()
  if (!text) return undefined
  if (/\b(?:ngutang|hutang|utang|kasbon|bon\s+dulu|bayar\s+besok)\b/.test(text)) return 'ngutang'
  if (/\b(?:mie|mi)\s*ayam\b/.test(text)) return 'mie_ayam'
  if (/\b(?:menu(?:nya)?\s+(?:ada\s+)?apa|ada\s+(?:apa\s+)?menu(?:\s*nya)?)\b/.test(text)) return 'tanya_menu'
  return undefined
}

/** Mendeteksi gimmick chat hutang/ngutang/kasbon untuk memicu kategori S.A.N.J.U.N.G. CHAT_GIMMICK. */
export function parseDebtCommand(message: string): boolean {
  return parseChatGimmick(message) === 'ngutang'
}

const WEATHER_PREFIX = '(?:(?:bikin|ubah|ganti|vote|kasih|mau)\\s+)?'
const WEATHER_SUFFIX = '(?:\\s+(?:bang|pak|mang|kak|min|dong|ya|yuk|pls))*'

export function parseWeatherVote(message: string): WeatherVote | null {
  const text = normalizeChatText(message).toLowerCase()
  if (!text) return null
  if (new RegExp(`^${WEATHER_PREFIX}(?:huja+n|hujab)(?:\\s+(?:huja+n|hujab))*${WEATHER_SUFFIX}$`).test(text)) return 'hujan'
  if (new RegExp(`^${WEATHER_PREFIX}mala+m(?:\\s+mala+m)*${WEATHER_SUFFIX}$`).test(text)) return 'malam'
  if (new RegExp(`^${WEATHER_PREFIX}pagi+(?:\\s+pagi+)*${WEATHER_SUFFIX}$`).test(text)) return 'pagi'
  if (new RegExp(`^${WEATHER_PREFIX}siang+(?:\\s+siang+)*${WEATHER_SUFFIX}$`).test(text)) return 'warung'
  if (new RegExp(`^${WEATHER_PREFIX}(?:sore+|senja|angi+n)(?:\\s+(?:sore+|senja|angi+n))*${WEATHER_SUFFIX}$`).test(text)) return 'angin'
  if (new RegExp(`^${WEATHER_PREFIX}(?:peti+r|badai|guntur)(?:\\s+(?:peti+r|badai|guntur))*${WEATHER_SUFFIX}$`).test(text)) return 'petir'
  return null
}

const orderWord = /(?:bak+s+o+|bas+o+|\bbakdo\b)/i
const shortVariantOrder = /^\s*(?:mau\s+|beli\s+|pesan\s+|pesen\s+|bang\s+|pak\s+|mang\s+)*(?:jumbo+|mercon|pedas+|pedes+)(?:\s+(?:\d+|bang|pak|mang|porsi|bungkus|dong|ya))*\s*$/i
const intentOrder = /^\s*(?:(?:bang|pak|mang|kak|mas)\s+)?(?:(?:aku|saya)\s+mau(?:\s+(?:beli|pesan|pesen))?|beli\s+\d+|mau\s+(?:pesan|pesen|beli))(?:\s+(?:dong|ya|bang|pak|kak|mas|1|satu))*\s*$/i

export function mentionsBakso(message: string): boolean {
  return orderWord.test(normalizeChatText(message))
}

export function hasOrderQuantity(message: string): boolean {
  return /\b(?:bak+s+o+|bas+o+|bakdo)(?:\s+(?:jumbo|mercon|pedas|pedes|urat))?\s+\d+\b/i.test(normalizeChatText(message))
}

/** S19: menerima variasi bakso/baso/bakdo (termasuk angka berapa pun), varian singkat, & niat pesan alami. */
export function isBaksoOrder(message: string): boolean {
  const text = normalizeChatText(message)
  return orderWord.test(text) || shortVariantOrder.test(text) || intentOrder.test(text)
}
