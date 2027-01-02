import {execFile} from 'node:child_process'
import {existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {homedir} from 'node:os'
import {join} from 'node:path'
import {promisify} from 'node:util'
import type {FastifyInstance} from 'fastify'
import {createGeminiSidecarLifecycle} from './gemini-sidecar-lifecycle.ts'

const execFileAsync = promisify(execFile)
const PROFILE_ID_RE = /^[a-z0-9_-]{2,24}$/

export type GeminiProfileEntry = {
  profileId: string
  label: string
  lastCode?: string
  lastSyncedAt?: string
}

type RegistryFile = {profiles: GeminiProfileEntry[]}

function resolveSidecarDataDir(userDataDir?: string): string {
  const base = userDataDir || join(process.env.LOCALAPPDATA || homedir(), '.liveplay')
  return join(base, 'gemini-sidecar')
}

function readRegistry(path: string): RegistryFile {
  if (!existsSync(path)) return {profiles: []}
  try {
    const parsed = JSON.parse(readFileSync(path, 'utf8')) as {profiles?: unknown}
    if (!Array.isArray(parsed.profiles)) return {profiles: []}
    const profiles = parsed.profiles
      .filter((p): p is GeminiProfileEntry => Boolean(p && typeof p === 'object' && typeof (p as GeminiProfileEntry).profileId === 'string'))
      .filter(p => PROFILE_ID_RE.test(p.profileId))
      .map(p => ({
        profileId: p.profileId,
        label: String(p.label || p.profileId).trim().slice(0, 48) || p.profileId,
        ...(p.lastCode ? {lastCode: String(p.lastCode)} : {}),
        ...(p.lastSyncedAt ? {lastSyncedAt: String(p.lastSyncedAt)} : {})
      }))
    return {profiles}
  } catch {
    return {profiles: []}
  }
}

function writeRegistry(path: string, data: RegistryFile) {
  mkdirSync(join(path, '..'), {recursive: true})
  writeFileSync(path, JSON.stringify(data, null, 2) + '\n', 'utf8')
}

export function registerGeminiSetupRoutes(options: {
  app: FastifyInstance
  userDataDir?: string
  repoRoot: string
  sidecarUrl?: string
  report?: (line: string) => void
}) {
  const {app, repoRoot, report} = options
  const sidecarUrl = (options.sidecarUrl ?? 'http://127.0.0.1:4981').replace(/\/$/, '')
  const dataDir = resolveSidecarDataDir(options.userDataDir)
  const cookiesDir = join(dataDir, 'cookies')
  const registryPath = join(dataDir, 'profiles.json')
  const syncScript = join(repoRoot, 'services', 'gemini-sidecar', 'cookie-harvester', 'sync-gemini-cookies.mjs')
  const sidecarScript = join(repoRoot, 'services', 'gemini-sidecar', 'local_server.py')
  const lifecycle = createGeminiSidecarLifecycle({
    scriptPath: sidecarScript,
    cookieDir: cookiesDir,
    sidecarUrl,
    report
  })

  let inFlightProfile: string | null = null
  let inFlightAll = false

  async function readSidecarHealth(): Promise<{ok: boolean; active: number; expired: number; accounts: {source?: string; state?: string}[]; error?: string}> {
    const ctrl = new AbortController()
    const timer = setTimeout(() => ctrl.abort(), 3000)
    if (typeof timer === 'object' && 'unref' in timer) timer.unref()
    try {
      const res = await fetch(`${sidecarUrl}/v1/health`, {signal: ctrl.signal})
      if (!res.ok) throw new Error(`HTTP ${res.status}`)
      const body = await res.json() as {active?: number; expired?: number; accounts?: {source?: string; state?: string}[]}
      return {
        ok: true,
        active: Number(body.active ?? 0),
        expired: Number(body.expired ?? 0),
        accounts: Array.isArray(body.accounts) ? body.accounts : []
      }
    } catch (err) {
      return {ok: false, active: 0, expired: 0, accounts: [], error: err instanceof Error ? err.message : 'Sidecar offline'}
    } finally {
      clearTimeout(timer)
    }
  }

  async function buildStatus() {
    const reg = readRegistry(registryPath)
    const sidecar = await readSidecarHealth()
    const bySource = new Map(sidecar.accounts.map(a => [a.source, a.state]))
    const profiles = reg.profiles.map(p => {
      const fileName = `profile_${p.profileId}.txt`
      const hasFile = existsSync(join(cookiesDir, fileName))
      const sidecarState = bySource.get(fileName)
      const cookieState = sidecarState === 'active'
        ? 'active'
        : hasFile
          ? (sidecar.ok ? 'invalid' : 'unavailable')
          : 'missing'
      return {
        ...p,
        hasCookieFile: hasFile,
        cookieState,
        syncing: inFlightAll || inFlightProfile === p.profileId
      }
    })
    return {
      sidecarAvailable: existsSync(syncScript),
      sidecarScriptAvailable: existsSync(sidecarScript),
      sidecarManagedRunning: lifecycle.isManagedRunning(),
      sidecarUrl,
      sidecar,
      inFlight: inFlightAll || Boolean(inFlightProfile),
      profiles
    }
  }

  app.post('/api/gemini-setup/status', async () => buildStatus())

  app.post('/api/gemini-setup/profile/add', async (req, reply) => {
    const body = (req.body ?? {}) as {profileId?: unknown; label?: unknown}
    const profileId = String(body.profileId ?? '').trim().toLowerCase()
    if (!PROFILE_ID_RE.test(profileId)) {
      return reply.code(400).send({result: 'invalid', message: 'ID profil wajib 2–24 karakter huruf kecil, angka, - atau _.'})
    }
    const label = String(body.label ?? profileId).trim().slice(0, 48) || profileId
    const reg = readRegistry(registryPath)
    if (!reg.profiles.some(p => p.profileId === profileId)) {
      reg.profiles.push({profileId, label})
      writeRegistry(registryPath, reg)
    }
    return buildStatus()
  })

  app.post('/api/gemini-setup/profile/delete', async (req, reply) => {
    const body = (req.body ?? {}) as {profileId?: unknown}
    const profileId = String(body.profileId ?? '').trim().toLowerCase()
    if (!PROFILE_ID_RE.test(profileId)) {
      return reply.code(400).send({result: 'invalid', message: 'ID profil tidak valid.'})
    }
    const reg = readRegistry(registryPath)
    reg.profiles = reg.profiles.filter(p => p.profileId !== profileId)
    writeRegistry(registryPath, reg)
    rmSync(join(cookiesDir, `profile_${profileId}.txt`), {force: true})
    return buildStatus()
  })

  async function runHarvester(args: string[], targetProfile: string | null) {
    if (!existsSync(syncScript)) throw new Error('Skrip cookie harvester tidak ditemukan pada instalasi ini.')
    const {stdout} = await execFileAsync(process.execPath, [syncScript, ...args], {
      cwd: repoRoot,
      timeout: targetProfile ? 620_000 : 210_000,
      windowsHide: targetProfile === null
    })
    const lastLine = stdout.trim().split(/\r?\n/).filter(Boolean).pop() ?? '{}'
    const parsed = JSON.parse(lastLine) as {results?: {profileId: string; status: string; code?: string}[]}
    const reg = readRegistry(registryPath)
    const nowIso = new Date().toISOString()
    for (const r of parsed.results ?? []) {
      const hit = reg.profiles.find(p => p.profileId === r.profileId)
      if (!hit) continue
      hit.lastCode = r.status === 'synced' ? 'READY_ALL' : (r.code ?? 'SYNC_FAILED')
      if (r.status === 'synced') hit.lastSyncedAt = nowIso
    }
    writeRegistry(registryPath, reg)
    return parsed
  }

  app.post('/api/gemini-setup/profile/login', async (req, reply) => {
    const body = (req.body ?? {}) as {profileId?: unknown}
    const profileId = String(body.profileId ?? '').trim().toLowerCase()
    if (!PROFILE_ID_RE.test(profileId)) {
      return reply.code(400).send({result: 'invalid', message: 'ID profil tidak valid.'})
    }
    if (inFlightAll || inFlightProfile) {
      return reply.code(409).send({result: 'busy', message: 'Proses login/sync profil lain sedang berjalan.'})
    }
    inFlightProfile = profileId
    try {
      report?.(`[GeminiSetup] Membuka Chrome login untuk profil ${profileId}…`)
      await runHarvester(['--single', profileId, '--headed', '--reload-sidecar', '--sidecar-url', sidecarUrl], profileId)
      return buildStatus()
    } catch (err) {
      return reply.code(500).send({result: 'error', message: err instanceof Error ? err.message : 'Login profil gagal.'})
    } finally {
      inFlightProfile = null
    }
  })

  app.post('/api/gemini-setup/sync', async (_req, reply) => {
    if (inFlightAll || inFlightProfile) {
      return reply.code(409).send({result: 'busy', message: 'Proses sync profil sedang berjalan.'})
    }
    inFlightAll = true
    try {
      report?.('[GeminiSetup] Menyegarkan cookie semua profil secara sekuensial (headless)…')
      await runHarvester(['--reload-sidecar', '--sidecar-url', sidecarUrl], null)
      return buildStatus()
    } catch (err) {
      return reply.code(500).send({result: 'error', message: err instanceof Error ? err.message : 'Sync profil gagal.'})
    } finally {
      inFlightAll = false
    }
  })

  app.post('/api/gemini-setup/sidecar/start', async (_req, reply) => {
    try {
      const ok = await lifecycle.start()
      if (!ok) {
        return reply.code(502).send({result: 'error', message: 'Local Sidecar gagal siap dalam 14 detik. Periksa Python & gemini-webapi.'})
      }
      return buildStatus()
    } catch (err) {
      return reply.code(500).send({result: 'error', message: err instanceof Error ? err.message : 'Gagal menyalakan sidecar.'})
    }
  })

  app.post('/api/gemini-setup/sidecar/stop', async () => {
    lifecycle.stop()
    return buildStatus()
  })

  async function triggerHeadlessSync(): Promise<boolean> {
    if (inFlightAll || inFlightProfile || !existsSync(syncScript)) return false
    const reg = readRegistry(registryPath)
    if (reg.profiles.length === 0) return false
    inFlightAll = true
    try {
      await runHarvester(['--reload-sidecar', '--sidecar-url', sidecarUrl], null)
      return true
    } catch {
      return false
    } finally {
      inFlightAll = false
    }
  }

  // Auto-Rolling Cookie terjadwal setiap 3 jam (sekuensial, hanya jika ada profil & sidecar aktif)
  const autoRollTimer = setInterval(async () => {
    const health = await readSidecarHealth()
    if (health.ok) void triggerHeadlessSync()
  }, 3 * 3_600_000)
  if (typeof autoRollTimer === 'object' && 'unref' in autoRollTimer) autoRollTimer.unref()

  return {
    triggerHeadlessSync,
    stop() {
      clearInterval(autoRollTimer)
      lifecycle.stop()
    }
  }
}
