export type ReleaseGameMeta = {
  gameId: string
  title: string
  version?: string
}

export type ReleaseFolderNameInput = {
  engineVersion: string
  games: readonly ReleaseGameMeta[]
  date?: Date
  includeSeconds?: boolean
  label?: string
}

export type ReleaseManifestInput = {
  folderName: string
  engineVersion: string
  games: readonly ReleaseGameMeta[]
  gitCommit: string
  branch: string
  builtAt: string
  nodeVersion: string
  platform: string
  arch: string
  label?: string
}

export type ReleaseManifest = {
  format: 'liveplay-release-folder/v1'
  folderName: string
  builtAt: string
  dashboardVersion: string
  engineVersion: string
  git: {
    branch: string
    commit: string
  }
  runtime: {
    node: string
    platform: string
    arch: string
  }
  label?: string
  games: {
    gameId: string
    code: string
    title: string
    version: string
  }[]
}

const KNOWN_CODES: Record<string, string> = {
  'warung-bakso': 'wb',
  'panjat-pinang': 'pp'
}

function pad2(n: number): string {
  return String(n).padStart(2, '0')
}

export function sanitizeSegment(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9._-]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

export function sanitizeVersion(raw: string): string {
  const cleaned = raw.trim().replace(/^v/i, '').replace(/[^a-zA-Z0-9._-]+/g, '-')
  return cleaned.replace(/^-+|-+$/g, '') || '0.0.0'
}

export function shortGameCode(gameId: string): string {
  if (KNOWN_CODES[gameId]) return KNOWN_CODES[gameId]
  const parts = gameId.split('-').filter(Boolean)
  if (parts.length >= 2) {
    return parts.map(p => p[0]).join('').slice(0, 6).toLowerCase()
  }
  return sanitizeSegment(gameId).slice(0, 8) || 'game'
}

export function formatReleaseTimestamp(date: Date = new Date(), includeSeconds = false): string {
  const yyyy = date.getFullYear()
  const mm = pad2(date.getMonth() + 1)
  const dd = pad2(date.getDate())
  const hh = pad2(date.getHours())
  const mi = pad2(date.getMinutes())
  const ss = pad2(date.getSeconds())
  return `${yyyy}${mm}${dd}-${hh}${mi}${includeSeconds ? ss : ''}`
}

export function formatReleaseFolderName({
  engineVersion,
  games,
  date = new Date(),
  includeSeconds = false,
  label
}: ReleaseFolderNameInput): string {
  const dashVer = sanitizeVersion(engineVersion)
  const gameTags = games.map(g => `${shortGameCode(g.gameId)}-v${sanitizeVersion(g.version ?? '1.0.0')}`)
  const stamp = formatReleaseTimestamp(date, includeSeconds)
  const parts = [`LivePlay-v${dashVer}`]
  if (gameTags.length > 0) parts.push(gameTags.join('_'))
  parts.push(stamp)
  if (label && sanitizeSegment(label)) parts.push(sanitizeSegment(label))
  return parts.join('__')
}

export function formatSetupFolderName({
  engineVersion,
  date = new Date(),
  includeSeconds = false,
  label,
  dev = false
}: Omit<ReleaseFolderNameInput, 'games'> & {dev?: boolean}): string {
  const dashVer = sanitizeVersion(engineVersion)
  const stamp = formatReleaseTimestamp(date, includeSeconds)
  const parts = [`${dev ? 'SetupDev' : 'Setup'}-v${dashVer}`, stamp]
  if (label && sanitizeSegment(label)) parts.push(sanitizeSegment(label))
  return parts.join('_')
}

export function buildReleaseManifest(input: ReleaseManifestInput): ReleaseManifest {
  const engineVersion = sanitizeVersion(input.engineVersion)
  return {
    format: 'liveplay-release-folder/v1',
    folderName: input.folderName,
    builtAt: input.builtAt,
    dashboardVersion: engineVersion,
    engineVersion,
    git: {
      branch: input.branch,
      commit: input.gitCommit
    },
    runtime: {
      node: input.nodeVersion,
      platform: input.platform,
      arch: input.arch
    },
    ...(input.label && sanitizeSegment(input.label) ? {label: sanitizeSegment(input.label)} : {}),
    games: input.games.map(g => ({
      gameId: g.gameId,
      code: shortGameCode(g.gameId),
      title: g.title,
      version: sanitizeVersion(g.version ?? '1.0.0')
    }))
  }
}

export function formatVersionReadme(manifest: ReleaseManifest): string {
  const lines = [
    'LivePlay Release Folder (Non-ZIP)',
    '=================================',
    `Folder           : ${manifest.folderName}`,
    `Waktu Build      : ${manifest.builtAt}`,
    `Dashboard/Engine : v${manifest.dashboardVersion}`,
    `Git              : ${manifest.git.branch} @ ${manifest.git.commit}`,
    `Runtime          : Node ${manifest.runtime.node} (${manifest.runtime.platform}/${manifest.runtime.arch})`,
    '',
    'Versi Game Terdaftar:',
    ...manifest.games.map(g => `- ${g.title} (${g.gameId} / ${g.code}): v${g.version}`),
    '',
    'Cara Menjalankan:',
    '1. Klik ganda "Start LivePlay.cmd" untuk mode standar (server lokal & dashboard http://127.0.0.1:3210/dashboard).',
    '2. Klik ganda "Start LivePlay (Admin).cmd" jika ingin mengaktifkan Auto-Kill TikTok LIVE Studio (otomatis minta izin Administrator).',
    '3. Atau jalankan dari terminal di folder ini: .\\node.exe apps\\server\\cli.ts --tunnel startGame open copy'
  ]
  return lines.join('\r\n') + '\r\n'
}

const TIMESTAMP_PATTERN = /__(\d{8}-\d{4,6})(?:__|$)/

export function planOldReleasesCleanup(folderNames: readonly string[], keep: number): string[] {
  if (!Number.isInteger(keep) || keep < 1) return []
  const managed = folderNames
    .filter(name => name.startsWith('LivePlay-v') && TIMESTAMP_PATTERN.test(name))
    .map(name => {
      const m = TIMESTAMP_PATTERN.exec(name)
      const raw = m ? m[1] : ''
      const normalized = raw.length === 13 ? raw + '00' : raw
      return {name, sortKey: normalized}
    })
    .sort((a, b) => b.sortKey.localeCompare(a.sortKey) || b.name.localeCompare(a.name))

  return managed.slice(keep).map(item => item.name)
}
