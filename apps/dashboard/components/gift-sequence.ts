export type GiftCatalogItem = {
  key: string
  icon: string
  label: string
  triggerName: string
  fxShort: string
  estimateCoins: number
}

export type GiftSequenceProgress = {
  running: boolean
  currentIndex: number
  total: number
  currentLabel: string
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
