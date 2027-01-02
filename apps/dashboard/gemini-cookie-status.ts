export type CookieAccountState = 'active' | 'invalid' | 'missing' | 'unavailable' | 'checking'

export type ProfileCookieUiMode = 'active' | 'syncing' | 'cookie_expired_sync_only' | 'login_required'

export type ProfileCookieUiStatus = {
  mode: ProfileCookieUiMode
  badgeLabel: string
  needsChromeLogin: boolean
  warningText: string
}

const LOGIN_CODES = new Set(['LOGIN_REQUIRED', 'FLOW_ONLY_GEMINI_LOGIN_REQUIRED', 'BOT_CHALLENGE'])

export function resolveProfileCookieUiStatus(input: {
  cookieState?: CookieAccountState | string | null
  healthCode?: string | null
  isSyncInFlight?: boolean
}): ProfileCookieUiStatus {
  if (input.isSyncInFlight) {
    return {
      mode: 'syncing',
      badgeLabel: 'Cookies: Menyinkronkan…',
      needsChromeLogin: false,
      warningText: 'Auto-sync cookie sedang berjalan…'
    }
  }
  const code = (input.healthCode ?? '').toUpperCase()
  if (LOGIN_CODES.has(code)) {
    return {
      mode: 'login_required',
      badgeLabel: code === 'BOT_CHALLENGE' ? 'Perlu Verifikasi' : 'Perlu Login',
      needsChromeLogin: true,
      warningText: code === 'BOT_CHALLENGE' ? 'Perlu verifikasi manual' : 'Perlu login ulang di Chrome'
    }
  }
  if (input.cookieState === 'active') {
    return {
      mode: 'active',
      badgeLabel: 'Cookies: Aktif',
      needsChromeLogin: false,
      warningText: ''
    }
  }
  if (input.cookieState === 'unavailable') {
    return {
      mode: 'syncing',
      badgeLabel: 'Cookies: Tersimpan',
      needsChromeLogin: false,
      warningText: 'File cookie sudah tersimpan. Nyalakan Local Sidecar (npm run sidecar:start) untuk mengaktifkan.'
    }
  }
  return {
    mode: 'cookie_expired_sync_only',
    badgeLabel: input.cookieState === 'missing' ? 'Cookies: Belum Ada' : 'Cookies: Expired',
    needsChromeLogin: input.cookieState === 'missing',
    warningText: input.cookieState === 'missing'
      ? 'Klik Buka Chrome Login untuk masuk pertama kali.'
      : 'Cookie perlu disegarkan — klik Sync sebelum login ulang.'
  }
}

export function getCookieHealthCooldownMs(state?: CookieAccountState | string | null): number {
  return state === 'active' ? 300_000 : 25_000
}
