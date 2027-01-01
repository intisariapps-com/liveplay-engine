export type DashboardTheme = 'light' | 'dark'

const THEME_KEY = 'liveplay:dashboard-theme'

export function readDashboardTheme(storage: Pick<Storage, 'getItem'>): DashboardTheme {
  try {
    return storage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light'
  } catch {
    return 'light'
  }
}

export function saveDashboardTheme(theme: DashboardTheme, storage: Pick<Storage, 'setItem'>): boolean {
  try {
    storage.setItem(THEME_KEY, theme)
    return true
  } catch {
    return false
  }
}
