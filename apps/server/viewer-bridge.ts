import type {LiveEvent} from '../../packages/game-sdk/index.ts'
import {classifyViewerSegment, type ViewerSegment, type ViewerStore} from '../../games/warung-bakso/viewer-store.ts'

/**
 * Jembatan Universal Multi-Game (`S27`) antara Server Inti dan `viewer_profiles` SQLite:
 * - Mencatat event penonton untuk SEMUA `gameId` (`warung-bakso`, `panjat-pinang`, dan game baru).
 * - Menyediakan lookup segmen cepat (`new | returning | regular | sultan`) & metrik audiens sesi.
 */
export function createViewerBridge(store: ViewerStore, report?: (line: string) => void) {
  function recordEvent(
    gameId: string,
    event: unknown,
    sessionId: string,
    outcome: string,
    orderAccepted = false,
    coins = 0
  ): boolean {
    if (!event || typeof event !== 'object') return false
    try {
      return store.record(gameId, event as LiveEvent, sessionId, outcome, orderAccepted, coins)
    } catch {
      report?.('[Viewer] Penyimpanan riwayat gagal; periksa database lokal.')
      return false
    }
  }

  function getSegment(gameId: string, source: LiveEvent['source'], userId: string): ViewerSegment {
    const profile = store.find(gameId, source, userId)
    if (!profile) return 'new'
    return classifyViewerSegment(profile)
  }

  function audienceBreakdown(gameId: string, source: LiveEvent['source'], sessionId?: string) {
    return store.audienceBreakdown(gameId, source, sessionId)
  }

  return {
    recordEvent,
    getSegment,
    audienceBreakdown,
    find: store.find
  }
}

export type ViewerBridge = ReturnType<typeof createViewerBridge>
