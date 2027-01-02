import {spawn, type ChildProcess} from 'node:child_process'
import {existsSync} from 'node:fs'
import {dirname, join} from 'node:path'

export type SidecarLifecycleOptions = {
  scriptPath: string
  cookieDir: string
  sidecarUrl: string
  spawnFn?: typeof spawn
  checkHealth?: () => Promise<boolean>
  report?: (line: string) => void
}

function resolvePythonExecutable(scriptPath: string): string {
  const venvPy = join(dirname(scriptPath), '.venv', 'Scripts', 'python.exe')
  if (existsSync(venvPy)) return venvPy
  return 'python'
}

export function createGeminiSidecarLifecycle(options: SidecarLifecycleOptions) {
  const spawnFn = options.spawnFn ?? spawn
  const checkHealth = options.checkHealth ?? (async () => {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 2000)
    if (typeof timer === 'object' && 'unref' in timer) timer.unref()
    try {
      const res = await fetch(`${options.sidecarUrl}/v1/health`, {signal: ctrl.signal})
      return res.ok
    } catch {
      return false
    } finally {
      clearTimeout(timer)
    }
  })

  let child: ChildProcess | null = null
  let starting: Promise<boolean> | null = null

  function isManagedRunning(): boolean {
    return Boolean(child && child.exitCode === null)
  }

  async function start(): Promise<boolean> {
    if (starting) return starting
    starting = (async () => {
      if (await checkHealth()) return true
      if (!existsSync(options.scriptPath)) {
        throw new Error('Skrip Local Gemini Sidecar tidak ditemukan pada instalasi ini.')
      }
      if (!isManagedRunning()) {
        const py = resolvePythonExecutable(options.scriptPath)
        const port = new URL(options.sidecarUrl).port || '4981'
        const proc = spawnFn(py, [options.scriptPath], {
          cwd: dirname(options.scriptPath),
          env: {
            ...process.env,
            LIVEPLAY_GEMINI_COOKIE_DIR: options.cookieDir,
            LIVEPLAY_GEMINI_SIDECAR_PORT: port
          },
          stdio: 'ignore',
          windowsHide: true
        })
        child = proc
        proc.once('exit', () => {
          if (child === proc) child = null
        })
        options.report?.('[GeminiSetup] Menyalakan Local Gemini Sidecar (127.0.0.1:' + port + ')…')
      }
      for (let i = 0; i < 40; i++) {
        if (!isManagedRunning()) return false
        if (await checkHealth()) {
          options.report?.('[GeminiSetup] Local Gemini Sidecar aktif.')
          return true
        }
        await new Promise(r => setTimeout(r, 350))
      }
      return false
    })()
    try {
      return await starting
    } finally {
      starting = null
    }
  }

  function stop() {
    if (!child) return
    const proc = child
    child = null
    try {
      if (proc.exitCode === null) proc.kill()
      options.report?.('[GeminiSetup] Local Gemini Sidecar dihentikan.')
    } catch {}
  }

  return {
    start,
    stop,
    isManagedRunning
  }
}
