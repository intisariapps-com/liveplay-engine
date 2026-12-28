export type DisplayRejectReason = 'origin' | 'proto' | 'host' | 'content-type' | 'invalid' | 'stale' | 'limited'

export interface DisplayReportDiagnostics {
  accepted: number
  rejected403: number
  rejected409: number
  rejected415: number
  rejected429: number
  rejected400: number
  droppedPreview: number
  droppedHidden: number
  droppedDisconnected: number
  droppedStale: number
  lastAcceptedAt: number | null
  lastRejected: {at: number; code: number; reason: DisplayRejectReason} | null
}

export function createDisplayDiagnostics() {
  let state: DisplayReportDiagnostics = {
    accepted: 0,
    rejected403: 0,
    rejected409: 0,
    rejected415: 0,
    rejected429: 0,
    rejected400: 0,
    droppedPreview: 0,
    droppedHidden: 0,
    droppedDisconnected: 0,
    droppedStale: 0,
    lastAcceptedAt: null,
    lastRejected: null
  }
  return {
    accepted(at = Date.now()) {
      state = {...state, accepted: state.accepted + 1, lastAcceptedAt: at}
    },
    rejected(code: 400 | 403 | 409 | 415 | 429, reason: DisplayRejectReason, at = Date.now()) {
      const key = `rejected${code}` as const
      state = {...state, [key]: state[key] + 1, lastRejected: {at, code, reason}}
    },
    dropped(kind: 'preview' | 'hidden' | 'disconnected' | 'stale') {
      const key = kind === 'preview' ? 'droppedPreview'
        : kind === 'hidden' ? 'droppedHidden'
        : kind === 'disconnected' ? 'droppedDisconnected'
        : 'droppedStale'
      state = {...state, [key]: state[key] + 1}
    },
    read(): DisplayReportDiagnostics {
      return {...state}
    }
  }
}
