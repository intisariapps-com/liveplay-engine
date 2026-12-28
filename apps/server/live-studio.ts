import {execFile} from 'node:child_process'
import {
  createStreamDeckClient,
  discoverStreamDeckPorts,
  type StreamDeckClient,
  type StreamDeckEndResult,
  type StreamDeckStatusResult,
  type StreamDeckStartResult,
  type StreamStatusCode
} from './live-studio-streamdeck.ts'

export const LIVE_STUDIO_PROCESS = 'TikTok LIVE Studio.exe'

export type LiveStudioStopResult = {
  ok: boolean
  status: 'stopped' | 'not_running' | 'unsupported' | 'error'
  method?: 'streamdeck+close' | 'streamdeck-only' | 'taskkill-fallback' | 'taskkill'
  streamStatus?: StreamStatusCode
  detail: string
}

export type LiveStudioController = {
  status?(): Promise<StreamDeckStatusResult>
  endStream?(): Promise<StreamDeckEndResult>
  stop(): Promise<LiveStudioStopResult>
  start?(): Promise<StreamDeckStartResult>
}

export type CommandRunner = (
  cmd: string,
  args: string[]
) => Promise<{code: number; stdout: string; stderr: string}>

function defaultRunner(cmd: string, args: string[]): Promise<{code: number; stdout: string; stderr: string}> {
  return new Promise(resolve => {
    execFile(cmd, args, {windowsHide: true, timeout: 8000}, (err, stdout, stderr) => {
      const code = err && typeof (err as {code?: unknown}).code === 'number'
        ? (err as {code: number}).code
        : err
          ? 1
          : 0
      resolve({code, stdout: String(stdout ?? ''), stderr: String(stderr ?? '')})
    })
  })
}

function isNotFoundOutput(res: {code: number; stdout: string; stderr: string}): boolean {
  const combined = `${res.stdout} ${res.stderr}`.toLowerCase()
  return res.code === 128 || combined.includes('not found') || combined.includes('tidak ditemukan')
}

const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms))

/**
 * Pengendali penutupan siaran & aplikasi TikTok LIVE Studio di Windows lokal (S19.5):
 * - Tahap 1: kirim End LIVE resmi via Stream Deck Socket.IO (streamdeck_ttls_v1) + verifikasi offline (`stream_status === 0`).
 * - Tahap 2: tutup proses TikTok LIVE Studio.exe secara sopan (tanpa `/F`), fallback `/T /F` hanya jika masih berjalan.
 * Target proses dikunci konstan (whitelist keras) tanpa input bebas pengguna.
 */
export function createLiveStudioController(opts?: {
  platform?: NodeJS.Platform
  runner?: CommandRunner
  streamDeck?: StreamDeckClient | null
  closeApp?: boolean
  graceCloseWaitMs?: number
}): LiveStudioController {
  const platform = opts?.platform ?? process.platform
  const runner = opts?.runner ?? defaultRunner
  const closeApp = opts?.closeApp ?? true
  const graceCloseWaitMs = opts?.graceCloseWaitMs ?? 2000

  // Gunakan Stream Deck otomatis pada runtime Windows nyata (saat tidak ada custom runner mock tanpa streamDeck).
  const streamDeck: StreamDeckClient | null =
    opts?.streamDeck !== undefined
      ? opts.streamDeck
      : platform === 'win32' && !opts?.runner
        ? createStreamDeckClient({discoverPorts: () => discoverStreamDeckPorts(runner)})
        : null

  async function closeProcessGracefully(): Promise<{closed: boolean; notRunning: boolean}> {
    const gentle = await runner('taskkill.exe', ['/IM', LIVE_STUDIO_PROCESS])
    if (gentle.code === 0) return {closed: true, notRunning: false}
    if (isNotFoundOutput(gentle)) return {closed: true, notRunning: true}
    if (graceCloseWaitMs > 0) await wait(graceCloseWaitMs)
    const forced = await runner('taskkill.exe', ['/IM', LIVE_STUDIO_PROCESS, '/T', '/F'])
    if (forced.code === 0) return {closed: true, notRunning: false}
    if (isNotFoundOutput(forced)) return {closed: true, notRunning: true}
    return {closed: false, notRunning: false}
  }

  return {
    async status(): Promise<StreamDeckStatusResult> {
      if (platform !== 'win32') {
        return {available: false, label: 'unknown', detail: 'Pemeriksaan TikTok LIVE Studio hanya tersedia di Windows.'}
      }
      if (!streamDeck) {
        return {available: false, label: 'unknown', detail: 'Kanal Stream Deck tidak diaktifkan pada mode ini.'}
      }
      return streamDeck.checkStatus()
    },

    async start(): Promise<StreamDeckStartResult> {
      if (platform !== 'win32') {
        return {ok:false,available:false,alreadyLive:false,
          detail:'Start otomatis TikTok LIVE hanya tersedia di Windows.'}
      }
      if (!streamDeck) {
        return {ok:false,available:false,alreadyLive:false,
          detail:'Kanal Stream Deck tidak tersedia; start LIVE tidak dikirim.'}
      }
      try {
        if (!streamDeck.startLive) {
          return {ok:false,available:false,alreadyLive:false,
            detail:'Perintah start tidak tersedia pada kanal Stream Deck ini.'}
        }
        return await streamDeck.startLive()
      } catch {
        return {ok:false,available:false,alreadyLive:false,
          detail:'Terjadi kesalahan saat memulai atau memverifikasi TikTok LIVE.'}
      }
    },

    async endStream(): Promise<StreamDeckEndResult> {
      const unavailable = (detail: string): StreamDeckEndResult => ({
        ok: false, available: false, alreadyOffline: false, detail
      })
      if (platform !== 'win32') return unavailable('End LIVE saja hanya tersedia di Windows.')
      if (!streamDeck) return unavailable('Kanal Stream Deck tidak tersedia; End LIVE tidak dikirim.')
      try {
        return await streamDeck.endLive()
      } catch {
        return unavailable('Gagal mengirim atau memverifikasi End LIVE; aplikasi Studio tidak disentuh.')
      }
    },

    async stop(): Promise<LiveStudioStopResult> {
      if (platform !== 'win32') {
        return {
          ok: false,
          status: 'unsupported',
          detail: 'Penutupan otomatis TikTok LIVE Studio hanya tersedia di Windows.'
        }
      }
      try {
        // Jalur 2-tahap (S19.5): End LIVE resmi via Stream Deck -> Verifikasi offline -> Tutup aplikasi
        if (streamDeck) {
          const sd = await streamDeck.endLive()
          if (sd.ok) {
            if (!closeApp) {
              return {
                ok: true,
                status: 'stopped',
                method: 'streamdeck-only',
                streamStatus: sd.streamStatus,
                detail: sd.detail
              }
            }
            const closed = await closeProcessGracefully()
            if (closed.closed) {
              return {
                ok: true,
                status: 'stopped',
                method: 'streamdeck+close',
                streamStatus: sd.streamStatus,
                detail: `${sd.detail} Aplikasi TikTok LIVE Studio ditutup bersih.`
              }
            }
            return {
              ok: true,
              status: 'stopped',
              method: 'streamdeck-only',
              streamStatus: sd.streamStatus,
              detail: `${sd.detail} (Jendela aplikasi masih terbuka karena butuh izin Administrator untuk menutup proses.)`
            }
          }
          // Jika Stream Deck tidak tersedia/timeout, fallback aman ke taskkill dengan keterangan jujur.
          const fallback = await runner('taskkill.exe', ['/IM', LIVE_STUDIO_PROCESS, '/T', '/F'])
          if (fallback.code === 0) {
            return {
              ok: true,
              status: 'stopped',
              method: 'taskkill-fallback',
              detail: `TikTok LIVE Studio ditutup lewat fallback taskkill (${sd.detail}).`
            }
          }
          if (isNotFoundOutput(fallback)) {
            return {
              ok: true,
              status: 'not_running',
              method: 'taskkill-fallback',
              detail: 'TikTok LIVE Studio tidak sedang berjalan.'
            }
          }
          return {
            ok: false,
            status: 'error',
            method: 'taskkill-fallback',
            detail: `Gagal menghentikan TikTok LIVE Studio (${sd.detail}; periksa izin aplikasi).`
          }
        }

        // Jalur langsung taskkill (kompatibilitas mock runner unit test lama)
        const res = await runner('taskkill.exe', ['/IM', LIVE_STUDIO_PROCESS, '/T', '/F'])
        if (res.code === 0) {
          return {
            ok: true,
            status: 'stopped',
            method: 'taskkill',
            detail: 'TikTok LIVE Studio berhasil dihentikan.'
          }
        }
        if (isNotFoundOutput(res)) {
          return {
            ok: true,
            status: 'not_running',
            method: 'taskkill',
            detail: 'TikTok LIVE Studio tidak sedang berjalan.'
          }
        }
        return {
          ok: false,
          status: 'error',
          method: 'taskkill',
          detail: 'Gagal menghentikan TikTok LIVE Studio (periksa izin aplikasi).'
        }
      } catch {
        return {
          ok: false,
          status: 'error',
          detail: 'Terjadi kesalahan saat menghentikan TikTok LIVE Studio.'
        }
      }
    }
  }
}
