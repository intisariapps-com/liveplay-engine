import type {CommandRunner} from './live-studio.ts'

export const FALLBACK_STREAMDECK_PORTS = [28189, 39728, 34246, 42205, 38534, 40825, 40622] as const
export const STREAMDECK_SUBPROTOCOL = 'streamdeck_ttls_v1'
export const LIVE_START_END_ACTION = 'com.tiktok.livestudio.livestartend'

export type StreamStatusCode = 0 | 1 | 2
export type StreamStatusLabel = 'offline' | 'paused' | 'live' | 'unknown'

export type StreamDeckStatusResult = {
  available: boolean
  port?: number
  streamStatus?: StreamStatusCode
  label: StreamStatusLabel
  detail?: string
}

export type StreamDeckEndResult = {
  ok: boolean
  available: boolean
  port?: number
  alreadyOffline: boolean
  streamStatus?: StreamStatusCode
  actionCode?: number
  detail: string
}

export type StreamDeckStartResult = {
  ok: boolean
  available: boolean
  port?: number
  alreadyLive: boolean
  streamStatus?: StreamStatusCode
  actionCode?: number
  detail: string
}

export type StreamDeckClient = {
  checkStatus(): Promise<StreamDeckStatusResult>
  endLive(): Promise<StreamDeckEndResult>
  startLive?(): Promise<StreamDeckStartResult>
}

export type MinimalSocket = {
  readyState: number
  onopen: (() => void) | null
  onmessage: ((ev: {data: unknown}) => void) | null
  onerror: ((ev: unknown) => void) | null
  onclose: (() => void) | null
  send(data: string): void
  close(): void
}

export type SocketIoPacket =
  | {type: 'eio_open'}
  | {type: 'ping'}
  | {type: 'pong'}
  | {type: 'sio_connect'}
  | {type: 'event'; event: string; payload: unknown}
  | {type: 'other'; raw: string}

export function statusLabelFor(code: unknown): StreamStatusLabel {
  if (code === 0) return 'offline'
  if (code === 1) return 'paused'
  if (code === 2) return 'live'
  return 'unknown'
}

export function parseSocketIoPacket(raw: string): SocketIoPacket {
  if (raw === '2') return {type: 'ping'}
  if (raw === '3') return {type: 'pong'}
  if (raw.startsWith('0')) return {type: 'eio_open'}
  if (raw === '40' || raw.startsWith('40{')) return {type: 'sio_connect'}
  if (raw.startsWith('42')) {
    try {
      const arr = JSON.parse(raw.slice(2))
      if (Array.isArray(arr) && typeof arr[0] === 'string') {
        return {type: 'event', event: arr[0], payload: arr[1]}
      }
    } catch {
      // Abaikan frame rusak
    }
  }
  return {type: 'other', raw}
}

export function encodeSocketIoEvent(event: string, payload?: unknown): string {
  return payload === undefined ? `42${JSON.stringify([event])}` : `42${JSON.stringify([event, payload])}`
}

function parseJsonMaybe(value: unknown): Record<string, unknown> | null {
  if (value && typeof value === 'object' && !Array.isArray(value)) {
    return value as Record<string, unknown>
  }
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value)
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed as Record<string, unknown>
      }
    } catch {
      return null
    }
  }
  return null
}

/** Mendeteksi port Listen milik proses TikTok LIVE Studio* lalu menggabungkannya dengan fallback ports. */
export async function discoverStreamDeckPorts(runner?: CommandRunner): Promise<number[]> {
  const discovered: number[] = []
  if (runner) {
    try {
      const psScript =
        "$p=(Get-Process -Name 'TikTok LIVE Studio*' -ErrorAction SilentlyContinue).Id;" +
        "if($p){(Get-NetTCPConnection -State Listen -OwningProcess $p -ErrorAction SilentlyContinue | Where-Object {$_.LocalAddress -in @('127.0.0.1','0.0.0.0','::','::1')}).LocalPort}"
      const res = await runner('powershell.exe', ['-NoProfile', '-NonInteractive', '-Command', psScript])
      if (res.code === 0 && res.stdout) {
        for (const token of res.stdout.split(/\s+/)) {
          const port = Number(token.trim())
          if (Number.isInteger(port) && port >= 1024 && port <= 65535 && !discovered.includes(port)) {
            discovered.push(port)
          }
        }
      }
    } catch {
      // Fail-soft ke daftar fallback
    }
  }
  for (const fallback of FALLBACK_STREAMDECK_PORTS) {
    if (!discovered.includes(fallback)) discovered.push(fallback)
  }
  return discovered
}

function defaultWsFactory(url: string, protocols: string[]): MinimalSocket {
  return new WebSocket(url, protocols) as unknown as MinimalSocket
}

type SessionAttemptResult<T> = {matched: true; value: T} | {matched: false}

function runOnPort<T>(
  port: number,
  eioVersion: 4 | 3,
  wsFactory: (url: string, protocols: string[]) => MinimalSocket,
  timeoutMs: number,
  onReady: (sock: MinimalSocket, finish: (val: T) => void, fail: () => void) => (pkt: SocketIoPacket) => void
): Promise<SessionAttemptResult<T>> {
  return new Promise(resolve => {
    let settled = false
    let sock: MinimalSocket | null = null
    let handler: ((pkt: SocketIoPacket) => void) | null = null
    let sioConnected = false

    const timer = setTimeout(() => done({matched: false}), timeoutMs)
    if (typeof timer === 'object' && 'unref' in timer) timer.unref()

    function done(result: SessionAttemptResult<T>) {
      if (settled) return
      settled = true
      clearTimeout(timer)
      try { sock?.close() } catch {}
      resolve(result)
    }

    const url = `ws://127.0.0.1:${port}/socket.io/?EIO=${eioVersion}&transport=websocket`
    try {
      sock = wsFactory(url, [STREAMDECK_SUBPROTOCOL])
    } catch {
      done({matched: false})
      return
    }

    sock.onerror = () => done({matched: false})
    sock.onclose = () => done({matched: false})
    sock.onmessage = ev => {
      if (settled || !sock) return
      const text = typeof ev.data === 'string' ? ev.data : String(ev.data ?? '')
      const pkt = parseSocketIoPacket(text)
      if (pkt.type === 'ping') {
        try { sock.send('3') } catch {}
        return
      }
      if (pkt.type === 'eio_open') {
        if (eioVersion === 4) {
          try { sock.send('40') } catch {}
        }
        return
      }
      if (pkt.type === 'sio_connect' && !sioConnected) {
        sioConnected = true
        handler = onReady(
          sock,
          value => done({matched: true, value}),
          () => done({matched: false})
        )
        return
      }
      handler?.(pkt)
    }
  })
}

export function createStreamDeckClient(opts?: {
  ports?: readonly number[]
  discoverPorts?: () => Promise<number[]>
  wsFactory?: (url: string, protocols: string[]) => MinimalSocket
  connectTimeoutMs?: number
  verifyTimeoutMs?: number
  pollIntervalMs?: number
}): StreamDeckClient {
  const wsFactory = opts?.wsFactory ?? defaultWsFactory
  const connectTimeoutMs = opts?.connectTimeoutMs ?? 1500
  const verifyTimeoutMs = opts?.verifyTimeoutMs ?? 12000
  const pollIntervalMs = opts?.pollIntervalMs ?? 2000

  async function resolvePorts(): Promise<number[]> {
    if (opts?.ports && opts.ports.length > 0) return [...opts.ports]
    if (opts?.discoverPorts) return opts.discoverPorts()
    return [...FALLBACK_STREAMDECK_PORTS]
  }

  async function probeStatusOnPort(port: number, eioVersion: 4 | 3): Promise<SessionAttemptResult<StreamDeckStatusResult>> {
    return runOnPort<StreamDeckStatusResult>(port, eioVersion, wsFactory, connectTimeoutMs, (sock, finish) => {
      sock.send(encodeSocketIoEvent('stream_deck/join_room'))
      sock.send(encodeSocketIoEvent('stream_deck/sync_settings'))
      return pkt => {
        if (pkt.type !== 'event' || pkt.event !== 'stream_deck/sync_settings') return
        const state = parseJsonMaybe(pkt.payload)
        const rawCode = state?.stream_status
        const streamStatus = rawCode === 0 || rawCode === 1 || rawCode === 2 ? rawCode : undefined
        finish({
          available: true,
          port,
          streamStatus,
          label: statusLabelFor(streamStatus),
          detail: `Kanal Stream Deck aktif di port ${port} (status: ${statusLabelFor(streamStatus)}).`
        })
      }
    })
  }

  async function checkStatus(): Promise<StreamDeckStatusResult> {
    const ports = await resolvePorts()
    for (const port of ports) {
      const r4 = await probeStatusOnPort(port, 4)
      if (r4.matched) return r4.value
      const r3 = await probeStatusOnPort(port, 3)
      if (r3.matched) return r3.value
    }
    return {
      available: false,
      label: 'unknown',
      detail: 'Kanal lokal Stream Deck TikTok LIVE Studio tidak ditemukan (pastikan LIVE Studio aktif).'
    }
  }

  async function endLiveOnPort(port: number, eioVersion: 4 | 3): Promise<SessionAttemptResult<StreamDeckEndResult>> {
    const ctx = `liveplay_${Date.now()}`
    let actionSent = false
    let actionCode: number | undefined
    let pollTimer: ReturnType<typeof setInterval> | undefined

    const result = await runOnPort<StreamDeckEndResult>(
      port,
      eioVersion,
      wsFactory,
      verifyTimeoutMs + connectTimeoutMs,
      (sock, finish) => {
        sock.send(encodeSocketIoEvent('stream_deck/join_room'))
        sock.send(encodeSocketIoEvent('stream_deck/sync_settings'))

        return pkt => {
          if (pkt.type !== 'event') return
          if (pkt.event === `stream_deck/${ctx}`) {
            const resObj = parseJsonMaybe(pkt.payload)
            if (typeof resObj?.code === 'number') actionCode = resObj.code
            return
          }
          if (pkt.event !== 'stream_deck/sync_settings') return
          const state = parseJsonMaybe(pkt.payload)
          const rawCode = state?.stream_status
          if (rawCode !== 0 && rawCode !== 1 && rawCode !== 2) return

          if (rawCode === 0) {
            if (pollTimer) { clearInterval(pollTimer); pollTimer = undefined }
            finish({
              ok: true,
              available: true,
              port,
              alreadyOffline: !actionSent,
              streamStatus: 0,
              actionCode,
              detail: actionSent
                ? `Siaran resmi dihentikan via Stream Deck (port ${port}) dan terverifikasi offline.`
                : `Siaran TikTok LIVE Studio sudah dalam kondisi offline (port ${port}).`
            })
            return
          }

          if (rawCode === 1 && !actionSent) {
            finish({
              ok: false,
              available: true,
              port,
              alreadyOffline: false,
              streamStatus: 1,
              detail: `LIVE Studio berstatus paused pada port ${port}; End LIVE tidak dikirim agar toggle tidak mengubah status secara tak terduga.`
            })
            return
          }

          // Strict Anti-Toggle: kirim livestartend maksimal sekali, hanya dari status live.
          if (!actionSent) {
            actionSent = true
            sock.send(
              encodeSocketIoEvent(
                'stream_deck/action_emit',
                JSON.stringify({
                  action: LIVE_START_END_ACTION,
                  context: ctx,
                  payload: {settings: {}}
                })
              )
            )
            pollTimer = setInterval(() => {
              try { sock.send(encodeSocketIoEvent('stream_deck/sync_settings')) } catch {}
            }, pollIntervalMs)
            if (typeof pollTimer === 'object' && 'unref' in pollTimer) pollTimer.unref()
          }
        }
      }
    )

    if (pollTimer) { clearInterval(pollTimer); pollTimer = undefined }
    if (result.matched) return result
    if (actionSent) {
      return {
        matched: true,
        value: {
          ok: false,
          available: true,
          port,
          alreadyOffline: false,
          actionCode,
          detail: `Perintah End LIVE sudah dikirim ke port ${port}, namun status belum terverifikasi offline dalam batas waktu.`
        }
      }
    }
    return {matched: false}
  }

  async function endLive(): Promise<StreamDeckEndResult> {
    const ports = await resolvePorts()
    for (const port of ports) {
      const r4 = await endLiveOnPort(port, 4)
      if (r4.matched) return r4.value
      const r3 = await endLiveOnPort(port, 3)
      if (r3.matched) return r3.value
    }
    return {
      ok: false,
      available: false,
      alreadyOffline: false,
      detail: 'Kanal Stream Deck TikTok LIVE Studio tidak tersedia.'
    }
  }

  async function startLiveOnPort(port: number, eioVersion: 4 | 3): Promise<SessionAttemptResult<StreamDeckStartResult>> {
    const ctx = `liveplay_start_${Date.now()}`
    let actionSent = false
    let actionCode: number | undefined
    let pollTimer: ReturnType<typeof setInterval> | undefined
    const result = await runOnPort<StreamDeckStartResult>(
      port, eioVersion, wsFactory, verifyTimeoutMs + connectTimeoutMs,
      (sock, finish) => {
        sock.send(encodeSocketIoEvent('stream_deck/join_room'))
        sock.send(encodeSocketIoEvent('stream_deck/sync_settings'))
        return pkt => {
          if (pkt.type !== 'event') return
          if (pkt.event === `stream_deck/${ctx}`) {
            const resObj = parseJsonMaybe(pkt.payload)
            if (typeof resObj?.code === 'number') actionCode = resObj.code
            return
          }
          if (pkt.event !== 'stream_deck/sync_settings') return
          const state = parseJsonMaybe(pkt.payload)
          const rawCode = state?.stream_status
          if (rawCode !== 0 && rawCode !== 1 && rawCode !== 2) return
          if (rawCode === 2) {
            if (pollTimer) { clearInterval(pollTimer); pollTimer = undefined }
            finish({ok:true,available:true,port,alreadyLive:!actionSent,streamStatus:2,actionCode,
              detail:actionSent
                ? `LIVE mulai via Stream Deck (port ${port}) dan status live terverifikasi.`
                : `TikTok LIVE sudah aktif (port ${port}); tidak mengirim toggle.`})
            return
          }
          // Start hanya diizinkan dari offline. Paused/unknown tidak aman untuk toggle.
          if (rawCode === 1) {
            if (!actionSent) finish({ok:false,available:true,port,alreadyLive:false,streamStatus:1,
              detail:`Stream berstatus paused di port ${port}; tidak mengirim toggle start.`})
            return
          }
          if (!actionSent) {
            actionSent = true
            sock.send(encodeSocketIoEvent('stream_deck/action_emit', JSON.stringify({
              action:LIVE_START_END_ACTION, context:ctx, payload:{settings:{}}
            })))
            pollTimer = setInterval(() => {
              try { sock.send(encodeSocketIoEvent('stream_deck/sync_settings')) } catch {}
            }, pollIntervalMs)
            if (typeof pollTimer === 'object' && 'unref' in pollTimer) pollTimer.unref()
          }
        }
      }
    )
    if (pollTimer) { clearInterval(pollTimer); pollTimer = undefined }
    if (result.matched) return result
    if (actionSent) {
      return {matched:true,value:{ok:false,available:true,port,alreadyLive:false,actionCode,
        detail:`Perintah Start LIVE sudah dikirim ke port ${port}, namun status live belum terverifikasi.`}}
    }
    return {matched:false}
  }

  async function startLive(): Promise<StreamDeckStartResult> {
    const ports = await resolvePorts()
    for (const port of ports) {
      const r4 = await startLiveOnPort(port, 4)
      if (r4.matched) return r4.value
      const r3 = await startLiveOnPort(port, 3)
      if (r3.matched) return r3.value
    }
    return {ok:false,available:false,alreadyLive:false,
      detail:'Kanal lokal Stream Deck TikTok LIVE Studio tidak tersedia; start tidak dikirim.'}
  }

  return {checkStatus, endLive, startLive}
}
