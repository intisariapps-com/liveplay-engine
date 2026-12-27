type OperatorTab = {
  location: Pick<Location, 'pathname' | 'hash'>
  history: Pick<History, 'replaceState'>
  sessionStorage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
  localStorage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
}

const STORAGE_KEY = 'operator'

export function saveOperatorToken(tab: Pick<OperatorTab, 'sessionStorage' | 'localStorage'>, value: string | null) {
  try {
    if (value) {
      tab.sessionStorage.setItem(STORAGE_KEY, value)
      tab.localStorage?.setItem(STORAGE_KEY, value)
    } else {
      tab.sessionStorage.removeItem(STORAGE_KEY)
      tab.localStorage?.removeItem(STORAGE_KEY)
    }
  } catch {
    // Storage can be disabled. A fresh private URL or auto-sync still works until reload.
  }
}

export function operatorToken(tab: OperatorTab) {
  const incoming = new URLSearchParams(tab.location.hash.slice(1)).get('token')
  if (incoming !== null) tab.history.replaceState(null, '', tab.location.pathname)
  try {
    if (incoming === null) {
      return tab.sessionStorage.getItem(STORAGE_KEY) || tab.localStorage?.getItem(STORAGE_KEY) || null
    }
    saveOperatorToken(tab, incoming || null)
  } catch {
    // Storage can be disabled. A fresh private URL still works until reload.
  }
  return incoming || null
}

/**
 * Meminta sinkronisasi token terbaru dari server loopback same-origin (`POST /api/auth/sync`).
 * Hanya berhasil saat server lokal mengaktifkan `autoLocalAuth` (bawaan CLI, non-tunnel).
 */
export async function syncOperatorToken(
  tab: Pick<OperatorTab, 'sessionStorage' | 'localStorage'>,
  fetcher: typeof fetch = fetch
): Promise<string | null> {
  try {
    const res = await fetcher('/api/auth/sync', {
      method: 'POST',
      credentials: 'same-origin',
      headers: {'Content-Type': 'application/json'},
      body: '{}',
      signal: AbortSignal.timeout(2500)
    })
    if (!res.ok) return null
    const body = await res.json() as {token?: unknown}
    if (typeof body.token !== 'string' || !body.token.trim()) return null
    const next = body.token.trim()
    saveOperatorToken(tab, next)
    return next
  } catch {
    return null
  }
}

export function resolveIssue(status: number) {
  if (status === 401) return 'expired'
  if (status === 403) return 'forbidden'
  return 'network'
}
