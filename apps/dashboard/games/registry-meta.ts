export type WorkspaceKind = 'warung-bakso' | 'panjat-pinang' | 'generic' | 'empty'

export type GameMenuEntry = {
  gameId: string
  title: string
  shortTitle: string
  version?: string
  icon: string
  kind: WorkspaceKind
  placeholder?: boolean
}

const KNOWN_ICONS: Record<string, string> = {
  'warung-bakso': '🍜',
  'panjat-pinang': '🎋'
}

const SHORT_TITLES: Record<string, string> = {
  'warung-bakso': 'Warung Bakso',
  'panjat-pinang': 'Panjat Pinang'
}

export function resolveGameWorkspaceKind(gameId: string | undefined): WorkspaceKind {
  if (!gameId || gameId === '__slot-game-baru__') return 'empty'
  if (gameId === 'warung-bakso') return 'warung-bakso'
  if (gameId === 'panjat-pinang') return 'panjat-pinang'
  return 'generic'
}

/**
 * Membangun daftar menu katalog game di Dashboard Shell dari backend (`operator.games`)
 * tanpa slot kosong placeholder agar sidebar bersih dan nama game tampil utuh.
 */
export function buildGameMenuEntries(
  registered: readonly {gameId: string; title: string; version?: string}[] = []
): GameMenuEntry[] {
  const base = registered.length
    ? registered
    : [{gameId: 'warung-bakso', title: 'Warung Bakso Nusantara', version: '5.0.0-beta.2'}]

  return base.map(g => ({
    gameId: g.gameId,
    title: g.title,
    shortTitle: SHORT_TITLES[g.gameId] ?? g.title,
    ...(g.version ? {version: g.version} : {}),
    icon: KNOWN_ICONS[g.gameId] ?? '🎮',
    kind: resolveGameWorkspaceKind(g.gameId)
  }))
}
