import {normalizeViewerText, parseMenuSlotNumber} from '../../packages/game-sdk/index.ts'
import type {PanjatCrowdEmoteKind, PanjatQueueVoiceCueKind, PanjatWeatherKind} from '../../packages/client/panjat-pinang.ts'

/**
 * Bank Kalimat Komentator MC 17-an (Ardi) & Sahutan Warga Desa (Gadis) untuk Panjat Pinang 3D (v3.1.1).
 * Seluruh teks dinormalisasi agar singkatan/kata kapital (NAIK, LICIN, PINANG, VIP) tidak dieja per huruf.
 */

export function sanitizePanjatSpeakerName(raw: string): string {
  const cleaned = raw
    .replace(/^@+/, '')
    .replace(/[^A-Za-z0-9 _.-]/g, '')
    .replace(/([_.-])\1+/g, '$1')
    .replace(/\s+/g, ' ')
    .trim()
  return (cleaned || 'Penonton').slice(0, 14).trim()
}

export function normalizePanjatSpeech(text: string): string {
  return text.replace(/\b[A-Z]{2,}\b/g, w => w.toLowerCase())
}

const FAIL_LINES = [
  (c: string, by: string) => by ? `Waduh! ${c} nyebur ke lumpur dikerjain ${by}! Hahaha!` : `Aduh! ${c} melorot langsung nyebur ke lumpur!`,
  (c: string, by: string) => by ? `Byur! ${c} jatuh mandi lumpur gara-gara ${by}! Kocak banget!` : `Byur! Tiang licin banget, ${c} nyemplung ke kolam!`,
  (c: string, by: string) => by ? `Yah! ${c} terpeleset parah, ${by} ketawa puas tuh!` : `Waduh ${c}, licin sekali tiangnya sampai bebek karet kaget!`
] as const

const WIN_LINES = [
  (c: string, p: string) => `Gokil! ${c} juara puncak lima belas meter! Bawa pulang ${p}!`,
  (c: string, p: string) => `Luar biasa! ${c} berhasil menaklukkan tiang pinang, hadiahnya ${p}!`,
  (c: string, p: string) => `Sorak meriah untuk ${c}! Juara puncak tujuh belasan dapat ${p}!`
] as const

const CLIFF_LINES = [
  (c: string) => `Awas! ${c} pegangan satu tangan! Ketik naik sekarang buat menyelamatkan!`,
  (c: string) => `Deg-degan! ${c} hampir jatuh! Ayo ketik naik rame-rame!`
] as const

const COUP_LINES = [
  (u: string, prev?: string) => prev
    ? `Takhta baru! ${u} resmi menggeser ${prev} jadi Sultan Pinang nomor satu!`
    : `Takhta baru! ${u} resmi jadi Sultan Pinang nomor satu!`,
  (u: string) => `Kudeta meriah! ${u} mengambil alih mahkota Sultan Pinang!`
] as const

const IDLE_LINES = [
  'Ayo ketik pinang buat ikut antre manjat puncak lima belas meter!',
  'Siapa berani taklukkan tiang tujuh belasan? Ketik pinang atau angka satu di komentar!',
  'Ketik naik buat bantu dorong, atau ketik licin buat bikin tiang makin seru!',
  'Tiang mulai licin nih, ketik kapur buat bantu lap oli pemanjat aktif!',
  'Umbul-umbul sudah terpasang. Lapangan kampung siap untuk lomba!',
  'Hadiah puncak masih menggantung di atas tiang pinang.',
  'Warga menunggu giliran di pinggir lapangan. Suasananya ramai!',
  'Dari gapura sampai pos ronda, kampung sudah dihias merah putih.',
  'Tiangnya tinggi. Pemanjat perlu jaga ritme sampai puncak.',
  'Kolam lumpur menanti di bawah, sementara hadiah ada di puncak.',
  'Di lapangan kampung, setiap giliran membawa cerita baru.',
  'Lomba tujuh belasan berlanjut. Hadiah masih menunggu di puncak.'
] as const

const CROWD_FAIL = [
  'Hahaha, mandi lumpur lagi nih!',
  'Waduh licin banget tiangnya, haha!',
  'Bebek karetnya sampai kaget tuh!'
] as const

const CROWD_WIN = [
  'Hore! Keren banget juara puncak!',
  'Mantap jiwa, hadiah tujuh belasan dibawa pulang!',
  'Sorak meriah warga desa, hebat banget!'
] as const

export function formatPanjatFailSplash(climber: string, by: string | undefined, idx: number): string {
  const c = sanitizePanjatSpeakerName(climber)
  const b = by ? sanitizePanjatSpeakerName(by) : ''
  return normalizePanjatSpeech(FAIL_LINES[Math.abs(idx) % FAIL_LINES.length](c, b))
}

export function formatPanjatWinSummit(climber: string, prize: string | undefined, idx: number): string {
  const c = sanitizePanjatSpeakerName(climber)
  const p = (prize || 'Hadiah tujuh belasan').replace(/17-an/gi, 'tujuh belasan')
  return normalizePanjatSpeech(WIN_LINES[Math.abs(idx) % WIN_LINES.length](c, p))
}

export function formatPanjatCliffhanger(climber: string, idx: number): string {
  const c = sanitizePanjatSpeakerName(climber)
  return normalizePanjatSpeech(CLIFF_LINES[Math.abs(idx) % CLIFF_LINES.length](c))
}

export function formatPanjatSultanCoup(username: string, prevLeader: string | undefined, idx: number): string {
  const u = sanitizePanjatSpeakerName(username)
  const p = prevLeader ? sanitizePanjatSpeakerName(prevLeader) : undefined
  return normalizePanjatSpeech(COUP_LINES[Math.abs(idx) % COUP_LINES.length](u, p))
}

export function formatPanjatGiftCallout(username: string, giftName: string, giftKey: string, idx: number): string {
  const u = sanitizePanjatSpeakerName(username)
  const g = giftName.replace(/Lv\.\d+\s*·\s*/i, '').trim() || giftKey
  if (giftKey === 'corgi') return normalizePanjatSpeech(`Awas! ${u} melepaskan Corgi gemoy tabrak tiang!`)
  if (giftKey === 'donat') return normalizePanjatSpeech(`Waduh! ${u} menyiram ember oli donat raksasa!`)
  if (giftKey === 'cabai') return normalizePanjatSpeech(`Haaah pedas! ${u} melempar cabai mercon sampai telinga berasap!`)
  if (giftKey === 'topi') return normalizePanjatSpeech(`Angin topan tujuh belasan dari ${u}! Pegangan yang kuat!`)
  if (giftKey === 'petir') return normalizePanjatSpeech(`Duar! Petir menyambar tiang dari ${u}!`)
  if (giftKey === 'galaxy') return normalizePanjatSpeech(`Grand finale galaksi dua kali poin dari ${u}! Meriah banget!`)
  return idx % 2 === 0
    ? normalizePanjatSpeech(`Penentu ledakan ${u}! ${g} bikin panggung heboh!`)
    : normalizePanjatSpeech(`Mantap ${u}! Kiriman ${g} langsung mengguncang arena!`)
}

export function panjatIdleDelayMs(configuredSeconds: number, hasRealClimber: boolean): number {
  const seconds = Math.max(6, Math.min(60, configuredSeconds))
  return (hasRealClimber ? seconds : Math.max(36, seconds)) * 1000
}

export function formatPanjatIdleCall(idx: number): string {
  return normalizePanjatSpeech(IDLE_LINES[Math.abs(idx) % IDLE_LINES.length])
}

export function formatPanjatCrowdReaction(kind: 'fail' | 'win', idx: number): string {
  const list = kind === 'win' ? CROWD_WIN : CROWD_FAIL
  return normalizePanjatSpeech(list[Math.abs(idx) % list.length])
}

export type PanjatChatCommand = 'pinang' | 'naik' | 'licin' | 'kapur' | 'keluar'

/** Menormalkan font bergaya Unicode (mis. `𝙣𝙖𝙞𝙠`, `𝙥𝙞𝙣𝙖𝙣𝙜`) dan memetakan perintah chat alami + typo cepat Panjat Pinang (v3.2.0). */
export function parsePanjatChatCommand(message: string): PanjatChatCommand | null {
  const text = normalizeViewerText(message).toLowerCase()
  if (!text) return null
  if (/\b(?:pina+ng+|pina+g+|pinnag+|pijang+|panjat+|antre|antri|daftar|mau\s+ikut|ikut)\b/.test(text)) return 'pinang'
  if (/^baik+$/.test(text) || /\b(?:nai+k+|naek+|nayk+|nail|nalk|alnaik|aik|dorong+|gas+)\b/.test(text)) return 'naik'
  if (/\b(?:kapur+|kapu|bersih|berish|lap)\b/.test(text)) return 'kapur'
  if (/\b(?:lici+n+|licn+|kicin|oli+|siram|pleset+)\b/.test(text)) return 'licin'
  if (/\b(?:keluar+|turun+|mundur|nyerah)\b/.test(text)) return 'keluar'
  return null
}

/** v3.2.0: vote waktu hari & cuaca badai arena Panjat Pinang 3D (3 penonton unik -> override 30 dtk). */
export function parsePanjatWeatherVote(message: string): PanjatWeatherKind | null {
  const text = normalizeViewerText(message).toLowerCase()
  if (!text || text.length > 40) return null
  const prefix = '(?:(?:bikin|ubah|ganti|vote|kasih|mau)\\s+)?'
  const suffix = '(?:\\s+(?:bang|pak|mang|kak|min|dong|ya|yuk|pls))*'
  if (new RegExp(`^${prefix}mala+m(?:\\s+mala+m)*${suffix}$`).test(text)) return 'night'
  if (new RegExp(`^${prefix}(?:sore+|senja)(?:\\s+(?:sore+|senja))*${suffix}$`).test(text)) return 'sunset'
  if (new RegExp(`^${prefix}(?:pagi+|siang+)(?:\\s+(?:pagi+|siang+))*${suffix}$`).test(text)) return 'day'
  if (new RegExp(`^${prefix}(?:huja+n|hujab|badai|angi+n|peti+r)(?:\\s+(?:huja+n|hujab|badai|angi+n|peti+r))*${suffix}$`).test(text)) return 'storm'
  return null
}

/** v3.2.0: emote & sorak warga desa Chibi 3D pada Panjat Pinang. */
export type PanjatMenuNumberResult = 'pinang' | 'naik' | 'licin' | 'kapur' | 'joget' | 'hujan'

/** Memetakan pintasan angka menu 1..6 (termasuk frasa alami) sesuai Papan Lomba 17-an Panjat Pinang. */
export function parsePanjatMenuNumber(message: string): PanjatMenuNumberResult | undefined {
  const slot = parseMenuSlotNumber(message, 6)
  if (slot === 1) return 'pinang'
  if (slot === 2) return 'naik'
  if (slot === 3) return 'licin'
  if (slot === 4) return 'kapur'
  if (slot === 5) return 'joget'
  if (slot === 6) return 'hujan'
  return undefined
}

/** Mendeteksi gimmick khas lomba 17-an (protes wasit / tiang curang). */
export function parsePanjatGimmick(message: string): 'protes' | undefined {
  const text = normalizeViewerText(message).toLowerCase()
  if (!text) return undefined
  if (/\b(?:protes|curang|licik|wasit|diskualifikasi)\b/.test(text)) return 'protes'
  return undefined
}

export function parsePanjatCrowdEmote(message: string): PanjatCrowdEmoteKind | null {
  const text = normalizeViewerText(message).toLowerCase()
  if (!text) return null
  if (/\b(?:joget|goyang|nari)\b/.test(text)) return 'dance'
  if (/\b(?:lompat|loncat)\b/.test(text)) return 'jump'
  if (/\b(?:haha+|wkwk+|ngakak|kocak|lucu)\b/.test(text)) return 'laugh'
  if (/\b(?:semangat+|mantap|hore+|keren|jos+|gaspol)\b/.test(text)) return 'cheer'
  return null
}

const SOFT_GIFT_2ND_LINES = [
  (u: string) => `Wah ${u} ketagihan mau balas dendam nih! Sambil antre, lempar satu Mawar dong biar kapurnya makin lengket!`,
  (u: string) => `Asyik ${u} ikut manjat lagi! Kasih satu Mawar satu koin yuk biar makin joss di tiang!`
] as const

const SOFT_GIFT_3RD_LINES = [
  (u: string, n: number) => `Wih ${u} sudah ronde ke ${n}! Lempar satu Mawar biar prioritas naik dan gak kegeser antrean!`,
  (u: string, n: number) => `Mantap semangatnya ${u}, sudah ${n} kali ikut! Kirim satu Mawar yuk biar makin cepat naik tiang!`
] as const

const DUPLICATE_NUDGE_LINES = [
  (u: string) => `${u} sudah masuk antrean ya! Kalau mau salip ke depan, tinggal kirim Mawar atau Parfum!`,
  (u: string) => `Sabar ya ${u}, namamu sudah di antrean! Lempar Mawar biar makin mantap atau Parfum buat salip!`
] as const

const ROSE_THANKS_LINES = [
  (u: string) => `Mantap ${u}! Tiket Mawar masuk, siap meluncur naik tiang!`,
  (u: string) => `Terima kasih ${u}! Kiriman Mawarnya masuk, langsung antre prioritas!`
] as const

export function formatPanjatQueueVoiceCue(
  kind: PanjatQueueVoiceCueKind,
  username: string,
  attempt: number,
  idx: number
): string {
  const u = sanitizePanjatSpeakerName(username)
  const i = Math.abs(idx)
  if (kind === 'soft-gift-2nd') {
    return normalizePanjatSpeech(SOFT_GIFT_2ND_LINES[i % SOFT_GIFT_2ND_LINES.length](u))
  }
  if (kind === 'soft-gift-3rd') {
    return normalizePanjatSpeech(SOFT_GIFT_3RD_LINES[i % SOFT_GIFT_3RD_LINES.length](u, Math.max(3, attempt)))
  }
  if (kind === 'duplicate-nudge') {
    return normalizePanjatSpeech(DUPLICATE_NUDGE_LINES[i % DUPLICATE_NUDGE_LINES.length](u))
  }
  return normalizePanjatSpeech(ROSE_THANKS_LINES[i % ROSE_THANKS_LINES.length](u))
}
