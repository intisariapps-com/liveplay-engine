export type GiftCatalogItem = {
  key: string
  icon: string
  label: string
  triggerName: string
  fxShort: string
  estimateCoins: number
  simulatorKey?: string
  ids?: readonly string[]
}

export type GiftSequenceProgress = {
  running: boolean
  currentIndex: number
  total: number
  currentLabel: string
}

export type UnifiedCommand =
  | {kind: 'gift'; giftKey: string}
  | {kind: 'social'; action: 'LIKE' | 'FOLLOW' | 'SHARE' | 'JOIN'}
  | {kind: 'burst'}
  | {kind: 'comment'; text: string}

/** Memajukan cursor urutan gift secara deterministik 0 -> 1 -> ... -> total-1 -> 0 (bukan acak). */
export function advanceGiftCursor(currentIndex: number, total: number): number {
  if (total <= 0) return 0
  return (Math.max(0, Math.floor(currentIndex)) + 1) % total
}

/** Mencatat animasi gift yang sudah dikirim/dicoba pada sesi aktif (immutable). */
export function markGiftTested(tested: ReadonlySet<string>, key: string): Set<string> {
  const next = new Set(tested)
  next.add(key)
  return next
}

/**
 * Memetakan 1 kolom perintah terpadu menjadi aksi Gift atau Komentar teks:
 * - `#1`..`#13` -> gift berdasarkan nomor urut katalog;
 * - `/gift <nama/key/nomor>` -> gift yang cocok;
 * - kecocokan persis key/label/triggerName gift (mis. `galaxy`, `corgi`, `petir`) -> gift;
 * - selain itu -> komentar teks biasa (`bakso pedas`, `bakso 1`, `joget`, dll.).
 */
export function resolveUnifiedCommand(
  rawInput: string,
  catalog: readonly GiftCatalogItem[]
): UnifiedCommand {
  const text = rawInput.trim()
  if (!text) return {kind: 'comment', text: ''}

  const lower = text.toLowerCase()
  if (lower === '/like') return {kind: 'social', action: 'LIKE'}
  if (lower === '/follow') return {kind: 'social', action: 'FOLLOW'}
  if (lower === '/share') return {kind: 'social', action: 'SHARE'}
  if (lower === '/join') return {kind: 'social', action: 'JOIN'}
  if (lower === '/burst') return {kind: 'burst'}

  const hashMatch = /^#(\d+)$/.exec(text)
  if (hashMatch) {
    const idx = Number(hashMatch[1]) - 1
    if (idx >= 0 && idx < catalog.length) {
      return {kind: 'gift', giftKey: catalog[idx].key}
    }
  }

  const slashMatch = /^\/gift\s+(.+)$/i.exec(text)
  const probe = (slashMatch ? slashMatch[1] : text).trim().toLowerCase()
  if (slashMatch) {
    const num = Number(probe)
    if (Number.isInteger(num) && num >= 1 && num <= catalog.length) {
      return {kind: 'gift', giftKey: catalog[num - 1].key}
    }
  }

  const matched = catalog.find(g => {
    const k = g.key.toLowerCase()
    const lbl = g.label.toLowerCase()
    const trig = g.triggerName.toLowerCase()
    const idMatch = g.ids?.some(id => id.toLowerCase() === probe) ?? false
    return probe === k || probe === lbl || probe === trig || idMatch
  })
  if (matched) return {kind: 'gift', giftKey: matched.key}

  return {kind: 'comment', text}
}

/**
 * Pengirim berurutan (1 -> N) yang murni & terisolasi untuk uji/showcase daftar gift
 * di Dashboard. Otomatis berhenti saat stop() dipanggil tanpa duplikasi pengiriman.
 */
export function createGiftSequenceRunner<T extends {key: string; label: string}>({
  items,
  intervalMs,
  onSend,
  onProgress
}: {
  items: readonly T[]
  intervalMs: number
  onSend: (item: T, index: number) => Promise<void> | void
  onProgress: (state: GiftSequenceProgress) => void
}) {
  let active = false
  let timer: ReturnType<typeof setTimeout> | undefined
  let resolveWait: (() => void) | undefined

  function wait(ms: number): Promise<void> {
    return new Promise(resolve => {
      resolveWait = resolve
      timer = setTimeout(() => {
        timer = undefined
        resolveWait = undefined
        resolve()
      }, ms)
    })
  }

  function stop() {
    if (!active) return
    active = false
    if (timer) {
      clearTimeout(timer)
      timer = undefined
    }
    if (resolveWait) {
      const done = resolveWait
      resolveWait = undefined
      done()
    }
  }

  async function start() {
    if (active || !items.length) return
    active = true
    const total = items.length
    try {
      for (let i = 0; i < total; i++) {
        if (!active) break
        const item = items[i]
        onProgress({running: true, currentIndex: i + 1, total, currentLabel: item.label})
        await onSend(item, i)
        if (!active || i === total - 1) break
        await wait(intervalMs)
      }
    } finally {
      active = false
      onProgress({running: false, currentIndex: 0, total, currentLabel: ''})
    }
  }

  return {
    start,
    stop,
    isRunning: () => active
  }
}
