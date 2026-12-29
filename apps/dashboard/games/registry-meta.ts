export type WorkspaceKind = 'warung-bakso' | 'panjat-pinang' | 'generic' | 'empty'

export type GameMenuEntry = {
  gameId: string
  title: string
  version?: string
  icon: string
  kind: WorkspaceKind
  placeholder?: boolean
}

const KNOWN_ICONS: Record<string, string> = {
  'warung-bakso': '🍜',
  'panjat-pinang': '🎋'
}

export function resolveGameWorkspaceKind(gameId: string | undefined): WorkspaceKind {
  if (!gameId || gameId === '__slot-game-baru__') return 'empty'
  if (gameId === 'warung-bakso') return 'warung-bakso'
  if (gameId === 'panjat-pinang') return 'panjat-pinang'
  return 'generic'
}

/**
 * Membangun daftar menu katalog game di Dashboard Shell:
 * - seluruh game terdaftar dari backend (`operator.games`);
 * - plus 1 slot kosong `+ Game Baru` agar operator/pengembang melihat pemisahan layout antar game.
 */
export function buildGameMenuEntries(
  registered: readonly {gameId: string; title: string; version?: string}[] = []
): GameMenuEntry[] {
  const base = registered.length
    ? registered
    : [{gameId: 'warung-bakso', title: 'Warung Bakso Nusantara', version: '4.1.0'}]

  const entries: GameMenuEntry[] = base.map(g => ({
    gameId: g.gameId,
    title: g.title,
    ...(g.version ? {version: g.version} : {}),
    icon: KNOWN_ICONS[g.gameId] ?? '🎮',
    kind: resolveGameWorkspaceKind(g.gameId)
  }))

  entries.push({
    gameId: '__slot-game-baru__',
    title: 'Slot Game Lain',
    icon: '➕',
    kind: 'empty',
    placeholder: true
  })

  return entries
}
