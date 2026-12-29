/**
 * Single Source of Truth Katalog Gift TikTok Live (1 – 44.999 koin)
 * Berbasis daftar-gift-tiktok-koin.md & 6-Tier Psikologi Hiburan + Saweran (S25).
 * Digunakan bersama oleh seluruh gameId (warung-bakso, panjat-pinang, dan game mendatang).
 */

export type GiftTierId = 'T1' | 'T2' | 'T3' | 'T4' | 'T5' | 'T6'

export type GiftPsychologyTier = {
  id: GiftTierId
  name: string
  psychology: string
  minCoins: number
  maxCoins: number
  featuredKey: string
  defaultDurationMs: number
  defaultPoints: number
  defaultFeverGain: number
}

export type TikTokGiftDef = {
  key: string
  icon: string
  name: string
  coins: number
  tier: GiftTierId
  simulatorId: string
  ids?: readonly string[]
  aliases?: readonly string[]
  featured?: boolean
  defaultFx?: string
}

export type ResolvedTikTokGift = {
  key: string
  icon: string
  name: string
  coins: number
  tier: GiftTierId
  known: boolean
  durationMs: number
  points: number
  feverGain: number
}

export type UnifiedGiftMenuItem = {
  key: string
  tier: GiftTierId
  icon: string
  gift: string
  action: string
  coins: number
  row: 1 | 2
}

/** 6 Tier Psikologi Hiburan & Saweran (Foot-in-the-Door -> Mythic Climax). */
export const GIFT_PSYCHOLOGY_TIERS: readonly GiftPsychologyTier[] = [
  {id: 'T1', name: 'Impuls Mikro', psychology: 'Foot-in-the-Door & Social Proof', minCoins: 1, maxCoins: 1, featuredKey: 'rose', defaultDurationMs: 3500, defaultPoints: 2, defaultFeverGain: 8},
  {id: 'T2', name: 'Pemecah Suasana', psychology: 'Playful Differentiation & VIP Nudge', minCoins: 2, maxCoins: 29, featuredKey: 'parfum', defaultDurationMs: 4500, defaultPoints: 10, defaultFeverGain: 15},
  {id: 'T3', name: 'Raja Chaos', psychology: 'Comedy Escalator (Sweet Spot Saweran RI)', minCoins: 30, maxCoins: 99, featuredKey: 'donat', defaultDurationMs: 5500, defaultPoints: 25, defaultFeverGain: 24},
  {id: 'T4', name: 'Panggung Ego', psychology: 'Status Signaling & Director Control', minCoins: 100, maxCoins: 499, featuredKey: 'corgi', defaultDurationMs: 7000, defaultPoints: 45, defaultFeverGain: 36},
  {id: 'T5', name: 'Ledakan Besar', psychology: 'Showstopper & Crown Coup', minCoins: 500, maxCoins: 9999, featuredKey: 'galaxy', defaultDurationMs: 9000, defaultPoints: 150, defaultFeverGain: 100},
  {id: 'T6', name: 'Legenda Sultan', psychology: 'Peak-End Rule & Mythic Prestige', minCoins: 10000, maxCoins: 44999, featuredKey: 'universe', defaultDurationMs: 12000, defaultPoints: 500, defaultFeverGain: 100}
] as const

const TIER_MAP = new Map<GiftTierId, GiftPsychologyTier>(GIFT_PSYCHOLOGY_TIERS.map(t => [t.id, t]))

export function classifyGiftTier(coins: number): GiftTierId {
  const c = Number.isFinite(coins) ? Math.max(1, Math.floor(coins)) : 1
  if (c >= 10000) return 'T6'
  if (c >= 500) return 'T5'
  if (c >= 100) return 'T4'
  if (c >= 30) return 'T3'
  if (c >= 2) return 'T2'
  return 'T1'
}

export function getGiftTierSpec(tier: GiftTierId): GiftPsychologyTier {
  return TIER_MAP.get(tier) ?? GIFT_PSYCHOLOGY_TIERS[0]
}

/**
 * Katalog Gift TikTok Live (5 Kategori Koin dari daftar-gift-tiktok-koin.md).
 * Mencakup gift global populer, lokal Indonesia/SEA, hingga Sultan & Mega (44.999 koin).
 */
export const TIKTOK_GIFT_CATALOG: readonly TikTokGiftDef[] = [
  // --- T1: 1 Koin (Mikro / Entry-Level) ---
  {key: 'rose', icon: '🌹', name: 'Mawar', coins: 1, tier: 'T1', simulatorId: '5655', aliases: ['rose', 'mawar', 'flower', 'heart', 'love'], featured: true, defaultFx: 'Sapaan Mawar'},
  {key: 'tiktok', icon: '🎵', name: 'TikTok', coins: 1, tier: 'T1', simulatorId: 'tiktok', aliases: ['tiktok']},
  {key: 'gg', icon: '🎮', name: 'GG', coins: 1, tier: 'T1', simulatorId: 'gg', aliases: ['gg']},
  {key: 'eskrim', icon: '🍦', name: 'Es Krim', coins: 1, tier: 'T1', simulatorId: '5827', ids: ['snow', 'eskrim'], aliases: ['ice cream cone', 'ice cream', 'kerucut es krim', 'es krim', 'salju', 'snowflake'], defaultFx: 'Salju Dingin'},
  {key: 'heartme', icon: '💗', name: 'Sayangi Aku', coins: 1, tier: 'T1', simulatorId: 'heartme', aliases: ['heart me', 'sayangi aku']},
  {key: 'kopi', icon: '☕', name: 'Kopi', coins: 1, tier: 'T1', simulatorId: 'coffee', ids: ['kopi'], aliases: ['coffee', 'kopi', 'jamu', 'tea', 'teh'], defaultFx: 'Turbo Kopi'},
  {key: 'cabai', icon: '🌶️', name: 'Cabai', coins: 1, tier: 'T1', simulatorId: 'chili', ids: ['cabai'], aliases: ['chili', 'chilli', 'cabai', 'cabai mercon'], defaultFx: 'Pedas Mercon'},
  {key: 'petir', icon: '⚡', name: 'Petir', coins: 1, tier: 'T1', simulatorId: 'lightning', ids: ['petir'], aliases: ['yellow lightning', 'sambaran petir', 'lightning', 'thunder', 'petir'], defaultFx: 'Kejutan Petir'},
  {key: 'nasi-uduk', icon: '🍚', name: 'Nasi Uduk', coins: 1, tier: 'T1', simulatorId: 'nasi-uduk', aliases: ['nasi uduk', 'nasi lemak']},
  {key: 'es-teh', icon: '🧋', name: 'Es Teh', coins: 1, tier: 'T1', simulatorId: 'es-teh', aliases: ['es teh', 'ice tea']},
  {key: 'es-jeruk', icon: '🍊', name: 'Es Jeruk', coins: 1, tier: 'T1', simulatorId: 'es-jeruk', aliases: ['es jeruk', 'orange juice']},
  {key: 'nusantara-coin', icon: '🪙', name: 'Nusantara Coin', coins: 1, tier: 'T1', simulatorId: 'nusantara-coin', aliases: ['nusantara coin', 'aku sih yes', 'ih gemes', 'cantik deh', 'keren', 'hadir']},
  {key: 'cat-paw', icon: '🐾', name: 'Kaki Kucing', coins: 1, tier: 'T1', simulatorId: 'cat-paw', aliases: ['cat paw', 'kaki kucing', 'football', 'sepak bola', 'tennis', 'weights', 'barbel', 'mini speaker', 'love letter', 'jagung', 'corn']},

  // --- T2: 2 – 29 Koin (Pemecah Suasana) ---
  {key: 'thumbs-up', icon: '👍', name: 'Thumbs Up', coins: 2, tier: 'T2', simulatorId: 'thumbs-up', aliases: ['thumbs up', 'baklava', 'team bracelet', 'goool']},
  {key: 'jarihati', icon: '🫰', name: 'Jari Hati', coins: 5, tier: 'T2', simulatorId: '5487', ids: ['nightparty', 'jarihati'], aliases: ['finger heart', 'jari hati', 'mic', 'hi', 'kolak'], defaultFx: 'Suasana Hangat'},
  {key: 'panda', icon: '🐼', name: 'Panda', coins: 5, tier: 'T2', simulatorId: 'panda', aliases: ['panda']},
  {key: 'tangan-melambai', icon: '👋', name: 'Tangan Melambai', coins: 7, tier: 'T2', simulatorId: 'tangan-melambai', aliases: ['tangan melambai', 'surat ajaib']},
  {key: 'botol-harapan', icon: '🍾', name: 'Botol Harapan', coins: 9, tier: 'T2', simulatorId: 'botol-harapan', aliases: ['botol harapan', 'snowboard']},
  {key: 'lollipop', icon: '🍭', name: 'Lollipop', coins: 10, tier: 'T2', simulatorId: 'lollipop', aliases: ['lollipop', 'rosa', 'friendship necklace', 'gamepad', 'gold boxing gloves']},
  {key: 'parfum', icon: '🧴', name: 'Parfum', coins: 20, tier: 'T2', simulatorId: 'parfum', ids: ['giantbakso'], aliases: ['perfume', 'parfum', 'bedug', 'bakso jumbo', 'little crown'], featured: true, defaultFx: 'Boost VIP'},

  // --- T3: 30 – 99 Koin (Raja Chaos) ---
  {key: 'donat', icon: '🍩', name: 'Donat', coins: 30, tier: 'T3', simulatorId: 'doughnut', ids: ['tornado', 'donat'], aliases: ['doughnut', 'donut', 'donat', 'donat topan', 'cermin', 'mirror'], featured: true, defaultFx: 'Chaos Topan'},
  {key: 'topi', icon: '🧢', name: 'Topi', coins: 99, tier: 'T3', simulatorId: 'topi', ids: ['antigrav'], aliases: ['cap', 'topi', 'hat and mustache', 'origami', 'paper crane', 'mahkota', 'anti-gravitasi', 'ufo'], defaultFx: 'Anti-Gravitasi'},

  // --- T4: 100 – 499 Koin (Panggung Ego) ---
  {key: 'confetti', icon: '🎉', name: 'Konfeti', coins: 100, tier: 'T4', simulatorId: 'confetti', aliases: ['confetti', 'konfeti', 'hand heart', 'mishka bear', 'party', 'pesta']},
  {key: 'kiss', icon: '💋', name: 'Ciuman', coins: 150, tier: 'T4', simulatorId: 'kiss', aliases: ['kiss', 'ciuman', 'kupu-kupu', 'not musik', 'topi penyihir']},
  {key: 'kacamata', icon: '🕶️', name: 'Kacamata', coins: 199, tier: 'T4', simulatorId: 'drone', ids: ['kacamata'], aliases: ['sunglasses', 'kacamata', 'sutradara 360°', 'camera', 'love you', 'ski goggles'], defaultFx: 'Kamera 360°'},
  {key: 'corgi', icon: '🐶', name: 'Corgi', coins: 299, tier: 'T4', simulatorId: '6267', ids: ['corgi'], aliases: ['corgi', 'corgi pencuri', 'corgi tabrak', 'dog', 'sarung tinju', 'rocknroll'], featured: true, defaultFx: 'Maskot Corgi'},
  {key: 'tumpeng', icon: '🍛', name: 'Nasi Tumpeng', coins: 300, tier: 'T4', simulatorId: 'tumpeng', aliases: ['nasi tumpeng', 'tumpeng', 'balon joget', 'mimpi indah', 'ayunan', 'stay warm', 'coral', 'cool cat', 'gold microphone']},
  {key: 'api-unggun', icon: '🔥', name: 'Api Unggun', coins: 388, tier: 'T4', simulatorId: 'api-unggun', aliases: ['api unggun', 'campfire']},

  // --- T5: 500 – 9.999 Koin (Ledakan Besar) ---
  {key: 'moneygun', icon: '💵', name: 'Senjata Uang', coins: 500, tier: 'T5', simulatorId: 'moneygun', aliases: ['money gun', 'senjata uang', 'money', 'spaghetti kiss']},
  {key: 'angsa', icon: '🦢', name: 'Angsa', coins: 699, tier: 'T5', simulatorId: 'angsa', aliases: ['swan', 'angsa', 'balon cinta']},
  {key: 'sunset-bali', icon: '🌅', name: 'Sunset in Bali', coins: 799, tier: 'T5', simulatorId: 'sunset-bali', aliases: ['sunset in bali', 'kucing lucu', 'kereta', 'train']},
  {key: 'airdrop-box', icon: '📦', name: 'Airdrop Box', coins: 999, tier: 'T5', simulatorId: 'airdrop-box', aliases: ['airdrop box']},
  {key: 'galaxy', icon: '🌌', name: 'Galaxy', coins: 1000, tier: 'T5', simulatorId: '5269', ids: ['11046', 'galaxy'], aliases: ['galaxy', 'tambang emas', 'mirror bloom', 'shiny air balloon'], featured: true, defaultFx: 'Nebula & Fever'},
  {key: 'fireworks', icon: '🎆', name: 'Kembang Api', coins: 1088, tier: 'T5', simulatorId: 'fireworks', aliases: ['fireworks', 'kembang api', 'diamond tree', 'diamond', 'kursi gaming', 'gaming chair']},
  {key: 'champion', icon: '🏆', name: 'Juara', coins: 1500, tier: 'T5', simulatorId: 'champion', aliases: ['champion', 'juara', 'shooting stars', 'kembang api misteri']},
  {key: 'whale', icon: '🐋', name: 'Paus Menyelam', coins: 2150, tier: 'T5', simulatorId: 'whale', aliases: ['whale diving', 'paus menyelam', 'gajah', 'space dog', 'magic stage']},
  {key: 'motorcycle', icon: '🏍️', name: 'Sepeda Motor', coins: 2988, tier: 'T5', simulatorId: 'motorcycle', aliases: ['motorcycle', 'sepeda motor', 'superstar', 'bianglala', 'ferris wheel', 'sakura train', 'bunga tumpa']},
  {key: 'jet', icon: '✈️', name: 'Jet Pribadi', coins: 4888, tier: 'T5', simulatorId: 'jet', aliases: ['private jet', 'jet pribadi', 'kapal bajak laut', 'fiery dragon', 'pesta kolam', 'unicorn fantasy', 'unicorn', 'wolf', 'pesawat']},
  {key: 'sportscar', icon: '🏎️', name: 'Mobil Balap', coins: 7000, tier: 'T5', simulatorId: 'sportscar', aliases: ['sports car', 'mobil balap', 'car', 'rally car', 'star throne', 'leon and lili', 'aquarius', 'akuarius']},

  // --- T6: 10.000 – 44.999 Koin (Legenda Sultan) ---
  {key: 'interstellar', icon: '🚀', name: 'Antarbintang', coins: 10000, tier: 'T6', simulatorId: 'interstellar', aliases: ['interstellar', 'antarbintang', 'sunset speedway', 'eagle', 'elang', 'falcon']},
  {key: 'rosa-nebula', icon: '🌠', name: 'Rosa Nebula', coins: 15000, tier: 'T6', simulatorId: 'rosa-nebula', aliases: ['rosa nebula', 'planet']},
  {key: 'bundaran-hi', icon: '🏛️', name: 'Bundaran HI', coins: 16999, tier: 'T6', simulatorId: 'bundaran-hi', aliases: ['bundaran hi', 'jakarta roundabout', 'taman hiburan', 'amusement park', 'tiktok shuttle', 'pesawat ulang alik', 'kastil fantasi', 'yacht']},
  {key: 'dragon-flame', icon: '🐉', name: 'Api Naga', coins: 26999, tier: 'T6', simulatorId: 'dragon-flame', aliases: ['dragon flame', 'api naga', 'impian adam', 'phoenix', 't-rex']},
  {key: 'singa', icon: '🦁', name: 'Singa', coins: 29999, tier: 'T6', simulatorId: 'singa', ids: ['5879', '6064'], aliases: ['lion', 'singa', 'berkeliling dunia', 'sam si paus', 'sam the whale', 'leon dan lion', 'zeus']},
  {key: 'pegasus', icon: '🦄', name: 'Pegasus', coins: 42999, tier: 'T6', simulatorId: 'pegasus', aliases: ['pegasus', 'scion of the sea', 'fire phoenix']},
  {key: 'universe', icon: '🪐', name: 'TikTok Universe', coins: 44999, tier: 'T6', simulatorId: 'universe', aliases: ['tiktok universe', 'tiktok wonderland', 'universe', 'tiktok stars'], featured: true, defaultFx: 'Mythic Sultan'}
] as const

const norm = (value: string) => value.trim().toLowerCase().replace(/\s+/g, ' ')

function findCatalogEntry(idOrName: string): TikTokGiftDef | undefined {
  const q = norm(idOrName)
  if (!q) return undefined
  return TIKTOK_GIFT_CATALOG.find(g =>
    g.key === q ||
    norm(g.simulatorId) === q ||
    norm(g.name) === q ||
    g.ids?.some(x => norm(x) === q) ||
    g.aliases?.some(a => norm(a) === q)
  )
}

/**
 * Resolve gift masuk dari TikFinity/Simulator menjadi koin & tier psikologi akurat.
 * Prioritas nilai koin: explicitCoins (TikFinity) -> katalog daftar-gift-tiktok-koin.md -> fallback 1 koin.
 */
export function resolveTikTokGift(giftId: string, giftName?: string, explicitCoins?: number): ResolvedTikTokGift {
  const matched = findCatalogEntry(giftId) ?? (giftName ? findCatalogEntry(giftName) : undefined)
  const validExplicit = typeof explicitCoins === 'number' && Number.isFinite(explicitCoins) && explicitCoins >= 1
    ? Math.floor(explicitCoins)
    : undefined
  const coins = validExplicit ?? matched?.coins ?? 1
  const tier = classifyGiftTier(coins)
  const spec = getGiftTierSpec(tier)
  return {
    key: matched?.key ?? (norm(giftId) || 'unknown'),
    icon: matched?.icon ?? '🎁',
    name: matched?.name ?? (giftName?.trim() || `Hadiah ${giftId}`),
    coins,
    tier,
    known: Boolean(matched),
    durationMs: spec.defaultDurationMs,
    points: spec.defaultPoints,
    feverGain: spec.defaultFeverGain
  }
}

/**
 * Menu HUD kurasi ringkas (6 kartu ikonik, 1 per tier psikologi) yang FYP-Safe:
 * tanpa harga Rupiah/USD dan tanpa kalimat memaksa gift.
 */
export function curatedGiftMenu(
  effectByTier?: Partial<Record<GiftTierId, string>>
): UnifiedGiftMenuItem[] {
  return GIFT_PSYCHOLOGY_TIERS.map((tierSpec, idx) => {
    const def = TIKTOK_GIFT_CATALOG.find(g => g.key === tierSpec.featuredKey) ?? TIKTOK_GIFT_CATALOG[0]
    return {
      key: def.key,
      tier: tierSpec.id,
      icon: def.icon,
      gift: def.name,
      action: effectByTier?.[tierSpec.id] ?? def.defaultFx ?? tierSpec.name,
      coins: def.coins,
      row: idx < 3 ? 1 : 2
    }
  })
}

export function simulatorCatalogGift(key: string): {giftId: string; giftName: string; coins: number; tier: GiftTierId} {
  const def = findCatalogEntry(key) ?? TIKTOK_GIFT_CATALOG[0]
  return {giftId: def.simulatorId, giftName: def.name, coins: def.coins, tier: def.tier}
}
