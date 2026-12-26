import {execFile} from 'node:child_process'

export const LIVE_STUDIO_PROCESS = 'TikTok LIVE Studio.exe'

export type LiveStudioStopResult = {
  ok: boolean
  status: 'stopped' | 'not_running' | 'unsupported' | 'error'
  detail: string
}

export type LiveStudioController = {
  stop(): Promise<LiveStudioStopResult>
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

/**
 * Pengendali penutupan aplikasi TikTok LIVE Studio di Windows lokal.
 * Target proses dikunci konstan (whitelist keras) tanpa input bebas pengguna.
 */
export function createLiveStudioController(opts?: {
  platform?: NodeJS.Platform
  runner?: CommandRunner
}): LiveStudioController {
  const platform = opts?.platform ?? process.platform
  const runner = opts?.runner ?? defaultRunner

  return {
    async stop(): Promise<LiveStudioStopResult> {
      if (platform !== 'win32') {
        return {
          ok: false,
          status: 'unsupported',
          detail: 'Penutupan otomatis TikTok LIVE Studio hanya tersedia di Windows.'
        }
      }
      try {
        const res = await runner('taskkill.exe', ['/IM', LIVE_STUDIO_PROCESS, '/T', '/F'])
        if (res.code === 0) {
          return {
            ok: true,
            status: 'stopped',
            detail: 'TikTok LIVE Studio berhasil dihentikan.'
          }
        }
        const combined = `${res.stdout} ${res.stderr}`.toLowerCase()
        if (res.code === 128 || combined.includes('not found') || combined.includes('tidak ditemukan')) {
          return {
            ok: true,
            status: 'not_running',
            detail: 'TikTok LIVE Studio tidak sedang berjalan.'
          }
        }
        return {
          ok: false,
          status: 'error',
          detail: 'Gagal menghentikan TikTok LIVE Studio (periksa izin aplikasi).'
        }
      } catch {
        return {
          ok: false,
          status: 'error',
          detail: 'Terjadi kesalahan saat menjalankan taskkill untuk TikTok LIVE Studio.'
        }
      }
    }
  }
}
