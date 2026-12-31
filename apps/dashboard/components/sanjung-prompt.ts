/** Helper murni untuk membuat Prompt AI (Gemini / ChatGPT) & mem-parse JSON impor S.A.N.J.U.N.G. per gameId. */
export function buildAiDialoguePrompt(
  gameId: string,
  categories: readonly string[],
  placeholders: readonly string[],
  count = 15,
  speakerMap?: Record<string, string>
): string {
  const catList = categories.length ? categories.join(', ') : 'SOFT_CTA'
  const phList = placeholders.length ? placeholders.join(', ') : '{name}'
  const sampleCat = categories[0] ?? 'SOFT_CTA'
  const maxLen = gameId === 'warung-bakso' ? 68 : 110
  const speakerInfo = speakerMap
    ? Object.entries(speakerMap).map(([k, v]) => `"${k}" (${v})`).join(', ')
    : '"chef" (Suara 1), "customer" (Suara 2)'
  return [
    `Buatkan ${count} kalimat dialog komentator/host TikTok LIVE Bahasa Indonesia yang natural, lucu, dan tidak repetitif untuk game LivePlay "${gameId}".`,
    ``,
    `ATURAN WAJIB:`,
    `1. Keluarkan HANYA JSON murni valid (tanpa penjelasan di luar JSON).`,
    `2. "gameId" WAJIB tepat "${gameId}" dan "schemaVersion" WAJIB 1.`,
    `3. "category" WAJIB salah satu dari: ${catList}.`,
    `4. Placeholder aktual yang tersedia: ${phList}.`,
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
    `      "tone": "heboh",`,
    `      "template": "Contoh kalimat seru untuk ${placeholders[0] ?? '{name}'} di sini!",`,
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
