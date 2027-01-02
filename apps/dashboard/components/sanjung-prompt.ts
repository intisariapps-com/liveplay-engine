export type CategoryMeta = {
  description: string
  placeholders: readonly string[]
}

const CATEGORY_META: Record<string, CategoryMeta> = {
  BAKSO_FOLLOW_REQUIRED: {
    description: 'Diputar saat order ke-3+ ditolak karena penonton belum follow.',
    placeholders: ['{name}']
  },
  FOLLOW: {
    description: 'Diputar saat penonton baru menekan tombol Follow.',
    placeholders: ['{name}']
  },
  VIP_ACCESS: {
    description: 'Diputar saat akses meja VIP 30 detik dibuka atau diperpanjang.',
    placeholders: ['{name}', '{seconds}']
  },
  VIP_ACCESS_EXPLAIN: {
    description: 'Penjelasan opsional tentang cara membuka akses meja VIP.',
    placeholders: ['{name}', '{orders}']
  },
  VIP_ORDER: {
    description: 'Diputar saat pesanan dari meja VIP diterima atau disajikan.',
    placeholders: ['{name}', '{menu}']
  },
  VIP_EXIT: {
    description: 'Diputar saat waktu akses meja VIP habis atau keluar manual.',
    placeholders: ['{name}']
  },
  JOIN: {
    description: 'Sapaan saat penonton pertama kali masuk sesi LIVE.',
    placeholders: ['{name}']
  },
  JOIN_RETURN: {
    description: 'Sapaan hangat saat penonton lama kembali mampir.',
    placeholders: ['{name}']
  },
  LIKE: {
    description: 'Apresiasi saat penonton mengirim tap/like.',
    placeholders: ['{name}', '{count}']
  },
  LIKE_STREAK: {
    description: 'Apresiasi saat penonton aktif tap/like beruntun.',
    placeholders: ['{name}', '{count}']
  },
  SHARE: {
    description: 'Terima kasih saat penonton membagikan siaran LIVE.',
    placeholders: ['{name}']
  },
  ORDER_ONE: {
    description: 'Respons saat penonton memesan satu porsi bakso.',
    placeholders: ['{name}']
  },
  ORDER_ACTIVE: {
    description: 'Respons saat penonton memesan lagi padahal masih aktif makan/antre.',
    placeholders: ['{name}']
  },
  SERVE: {
    description: 'Ucapan saat mangkuk bakso disajikan ke meja pelanggan.',
    placeholders: ['{name}', '{menu}']
  },
  SERVE_LOYAL: {
    description: 'Ucapan akrab saat pelanggan setia kembali disajikan bakso.',
    placeholders: ['{name}', '{menu}']
  },
  PAY_HONEST: {
    description: 'Respons sopan koki saat pelanggan membayar di konter.',
    placeholders: ['{name}']
  },
  DINE_AND_DASH: {
    description: 'Reaksi komedi saat pelanggan kabur tanpa membayar.',
    placeholders: ['{name}']
  },
  DASH_RESCUE: {
    description: 'Apresiasi saat penonton lain menolong pelanggan yang kabur.',
    placeholders: ['{name}', '{rescuer}']
  },
  BURONAN_RETURN: {
    description: 'Sambutan saat pelanggan berstatus buronan kembali ke warung.',
    placeholders: ['{name}']
  },
  BURONAN_REDEEM: {
    description: 'Apresiasi saat pelanggan menebus status buronan.',
    placeholders: ['{name}']
  },
  GIFT_SMALL: {
    description: 'Ucapan terima kasih untuk gift kecil.',
    placeholders: ['{name}', '{gift}']
  },
  GIFT_MID: {
    description: 'Ucapan meriah untuk gift menengah.',
    placeholders: ['{name}', '{gift}']
  },
  GIFT_SULTAN: {
    description: 'Ucapan heboh untuk gift besar / Sultan.',
    placeholders: ['{name}', '{gift}']
  },
  CROWN_COUP: {
    description: 'Pengumuman saat pemimpin papan skor #1 berganti.',
    placeholders: ['{name}']
  },
  INTERACTION_RESULT: {
    description: 'Konfirmasi hasil bersih meja atau perubahan cuaca.',
    placeholders: ['{name}', '{weatherNow}']
  },
  ROUTINE_SUMMARY: {
    description: 'Rekap singkat aktivitas like & pesanan.',
    placeholders: ['{count}', '{orders}', '{namesBatch}']
  },
  SOFT_CTA: {
    description: 'Ajakan interaksi ringan (gratis/follow/gift).',
    placeholders: ['{name}']
  },
  DRAMA_EVENT: {
    description: 'Narasi drama acak yang terjadi di warung.',
    placeholders: ['{name}']
  },
  RANDOM_EVENT: {
    description: 'Kejadian spontan pengisi suasana warung.',
    placeholders: ['{name}']
  },
  MICRO_CHALLENGE: {
    description: 'Tantangan singkat untuk mengajak penonton berkomentar/tap.',
    placeholders: ['{name}']
  },
  IDLE_FUN: {
    description: 'Candaan ringan saat suasana warung sedang santai.',
    placeholders: ['{name}']
  },
  PANTUN: {
    description: 'Pantun singkat khas warung bakso.',
    placeholders: ['{name}']
  },
  CHAT_GIMMICK: {
    description: 'Reaksi lucu untuk komentar gimmick (mis. ngutang).',
    placeholders: ['{name}']
  }
}

export function getCategoryMeta(category: string, fallbackPlaceholders: readonly string[] = ['{name}']): CategoryMeta {
  return CATEGORY_META[category] ?? {
    description: `Dialog khusus kategori ${category || 'umum'}.`,
    placeholders: fallbackPlaceholders.length ? fallbackPlaceholders : ['{name}']
  }
}

/** Helper murni untuk membuat Prompt AI (Gemini / ChatGPT) & mem-parse JSON impor S.A.N.J.U.N.G. per gameId. */
export function buildAiDialoguePrompt(
  gameId: string,
  categories: readonly string[],
  placeholders: readonly string[],
  count = 15,
  speakerMap?: Record<string, string>,
  options?: {category?: string; dialogueStyle?: string}
): string {
  const lockedCat = options?.category && categories.includes(options.category) ? options.category : undefined
  const meta = lockedCat ? getCategoryMeta(lockedCat, placeholders) : undefined
  const effectivePlaceholders = meta ? meta.placeholders : (placeholders.length ? placeholders : ['{name}'])
  const catRule = lockedCat
    ? `3. "category" WAJIB tepat "${lockedCat}" (${meta?.description}).`
    : `3. "category" WAJIB salah satu dari: ${categories.length ? categories.join(', ') : 'SOFT_CTA'}.`
  const phList = effectivePlaceholders.join(', ')
  const sampleCat = lockedCat ?? categories[0] ?? 'SOFT_CTA'
  const maxLen = gameId === 'warung-bakso' ? 68 : 110
  const speakerInfo = speakerMap
    ? Object.entries(speakerMap).map(([k, v]) => `"${k}" (${v})`).join(', ')
    : '"chef" (Suara 1), "customer" (Suara 2)'
  const toneSample = options?.dialogueStyle || 'heboh'
  const styleRule = options?.dialogueStyle ? ` (utamakan gaya "${options.dialogueStyle}")` : ''
  return [
    `Buatkan ${count} kalimat dialog komentator/host TikTok LIVE Bahasa Indonesia yang natural, lucu, dan tidak repetitif untuk game LivePlay "${gameId}"${styleRule}.`,
    ``,
    `ATURAN WAJIB:`,
    `1. Keluarkan HANYA JSON murni valid (tanpa penjelasan di luar JSON).`,
    `2. "gameId" WAJIB tepat "${gameId}" dan "schemaVersion" WAJIB 1.`,
    catRule,
    `4. Placeholder aktual yang tersedia untuk kategori ini: ${phList}.`,
    `5. Slot "speaker" (opsional): ${speakerInfo}.`,
    `6. Panjang "template" maksimal ${maxLen} karakter mentah (termasuk placeholder; bila memuat {name}, sistem menguji batas 78 karakter setelah {name} diperluas menjadi 14 karakter), "id" unik huruf/angka/underscore (contoh: "${gameId.replace(/-/g, '_')}_ai_001").`,
    `7. 100% FYP-Safe (Kebijakan Integritas TikTok LIVE): DILARANG keras memakai kata hard-sell/memaksa seperti "wajib gift", "harus koin", "harus sawer", atau engagement-bait berulang.`,
    ``,
    `FORMAT JSON WAJIB:`,
    `{`,
    `  "schemaVersion": 1,`,
    `  "gameId": "${gameId}",`,
    `  "entries": [`,
    `    {`,
    `      "id": "${gameId.replace(/-/g, '_')}_ai_001",`,
    `      "category": "${sampleCat}",`,
    `      "subIntent": "ai_pack",`,
    `      "speaker": "chef",`,
    `      "tone": "${toneSample}",`,
    `      "template": "Contoh kalimat seru untuk ${effectivePlaceholders[0] ?? '{name}'} di sini!",`,
    `      "weight": 12`,
    `    }`,
    `  ]`,
    `}`
  ].join('\n')
}

export type ParsedDialogueImport = {
  packGameId?: string
  entries: Record<string, unknown>[]
}

/** Mem-parse teks JSON impor (mendukung tempelan langsung dari Gemini/ChatGPT termasuk blok ```json). */
export function parseDialogueImportText(rawText: string): ParsedDialogueImport {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim()
  const parsed = JSON.parse(cleaned) as unknown
  if (Array.isArray(parsed)) {
    return {entries: parsed.filter(e => e && typeof e === 'object') as Record<string, unknown>[]}
  }
  if (parsed && typeof parsed === 'object') {
    const obj = parsed as {gameId?: unknown; entries?: unknown}
    if (!Array.isArray(obj.entries)) throw new Error('missing_entries')
    return {
      packGameId: typeof obj.gameId === 'string' ? obj.gameId.trim() : undefined,
      entries: obj.entries.filter(e => e && typeof e === 'object') as Record<string, unknown>[]
    }
  }
  throw new Error('invalid_json')
}
