import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {extractGeminiCookiesForProfile} from './extract-gemini-cookies.mjs'

function resolveBaseDir() {
  const localAppData = process.env.LOCALAPPDATA || path.join(os.homedir(), 'AppData', 'Local')
  return path.join(localAppData, '.liveplay', 'gemini-sidecar')
}

function parseArgs(argv) {
  const baseDir = resolveBaseDir()
  const args = {
    baseDir,
    cookieDir: path.join(baseDir, 'cookies'),
    profilesDir: path.join(baseDir, 'chrome-profiles'),
    registryPath: path.join(baseDir, 'profiles.json'),
    profile: null,
    headless: true,
    reloadSidecar: false,
    sidecarUrl: 'http://127.0.0.1:4981'
  }
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i]
    if ((a === '--profile' || a === '--single') && argv[i + 1]) args.profile = argv[++i].trim()
    else if (a === '--cookie-dir' && argv[i + 1]) args.cookieDir = path.resolve(argv[++i])
    else if (a === '--profiles-dir' && argv[i + 1]) args.profilesDir = path.resolve(argv[++i])
    else if (a === '--headed') args.headless = false
    else if (a === '--reload-sidecar') args.reloadSidecar = true
    else if (a === '--sidecar-url' && argv[i + 1]) args.sidecarUrl = argv[++i].replace(/\/$/, '')
  }
  return args
}

function loadProfileIds(args) {
  if (args.profile) return [args.profile]
  if (fs.existsSync(args.registryPath)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(args.registryPath, 'utf-8'))
      if (Array.isArray(parsed.profiles) && parsed.profiles.length > 0) {
        return parsed.profiles.map(p => String(p.profileId || '').trim()).filter(Boolean)
      }
    } catch {}
  }
  if (fs.existsSync(args.profilesDir)) {
    const dirs = fs.readdirSync(args.profilesDir, {withFileTypes: true}).filter(d => d.isDirectory()).map(d => d.name)
    if (dirs.length > 0) return dirs
  }
  return ['prof_01']
}

const args = parseArgs(process.argv.slice(2))
const profileIds = loadProfileIds(args)
const results = []

// Sequential execution (concurrency = 1) to protect CPU/RAM during LIVE broadcasts
for (const profileId of profileIds) {
  if (!/^[a-zA-Z0-9_-]{2,24}$/.test(profileId)) {
    results.push({profileId, status: 'failed', code: 'INVALID_PROFILE_ID'})
    continue
  }
  const profileDir = path.join(args.profilesDir, profileId)
  try {
    const res = await extractGeminiCookiesForProfile({
      profileId,
      profileDir,
      cookieDir: args.cookieDir,
      headless: args.headless
    })
    results.push(res)
  } catch (err) {
    results.push({profileId, status: 'failed', code: 'HARVEST_ERROR', error: err instanceof Error ? err.message : String(err)})
  }
}

let sidecarReload = null
if (args.reloadSidecar && results.some(r => r.status === 'synced')) {
  try {
    const resp = await fetch(`${args.sidecarUrl}/v1/cookies/reload`, {method: 'POST'})
    sidecarReload = {httpStatus: resp.status, body: await resp.json().catch(() => null)}
  } catch (err) {
    sidecarReload = {httpStatus: 0, error: err instanceof Error ? err.message : String(err)}
  }
}

console.log(JSON.stringify({results, sidecarReload}))
if (!results.some(r => r.status === 'synced')) process.exitCode = 1
