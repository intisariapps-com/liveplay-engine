export function bannedEntriesForRetry<T extends {id: unknown}>(
  entries: T[],
  rejected: Array<{id: string; reason: string}>
): T[] {
  const bannedIds = new Set(rejected.filter(item => /kata terlarang/i.test(item.reason)).map(item => item.id))
  return entries.filter(entry => typeof entry.id === 'string' && bannedIds.has(entry.id))
}
