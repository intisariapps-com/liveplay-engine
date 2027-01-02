import {existsSync} from 'node:fs'
import {join, resolve} from 'node:path'

type CompilerLookup = {
  env?: NodeJS.ProcessEnv
  candidates?: readonly string[]
  exists?: (path: string) => boolean
}

export function toWindowsFileVersion(version: string): string {
  const stable = /^(\d+)\.(\d+)\.(\d+)$/.exec(version)
  if (stable) {
    const parts = [...stable.slice(1).map(Number), 0]
    if (parts.some(part => !Number.isSafeInteger(part) || part < 0 || part > 65535)) {
      throw new Error(`Versi ${version} berada di luar rentang Windows (0–65535 per komponen).`)
    }
    return parts.join('.')
  }

  const beta = /^(\d+)\.(\d+)\.(\d+)-beta\.(\d+)\.(\d+)$/.exec(version)
  if (!beta) throw new Error(`Versi ${version} tidak sesuai format versi Windows yang didukung.`)
  const parts = beta.slice(1).map(Number)
  const build = parts[3] * 100 + parts[4]
  const binaryParts = [parts[0], parts[1], parts[2], build]
  if (binaryParts.some(part => !Number.isSafeInteger(part) || part < 0 || part > 65535)) {
    throw new Error(`Versi ${version} berada di luar rentang Windows (0–65535 per komponen).`)
  }
  return binaryParts.join('.')
}

export function installerOutputName(version: string, options: {dev?: boolean} = {}): string {
  return options.dev ? `LivePlay-Setup-Dev-v${version}.exe` : `LivePlay-Setup-v${version}.exe`
}

export function findInnoSetupCompiler({
  env = process.env,
  candidates = [
    join(env.ProgramFiles ?? 'C:\\Program Files', 'Inno Setup 7', 'ISCC.exe'),
    join(env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)', 'Inno Setup 7', 'ISCC.exe'),
    join(env.ProgramFiles ?? 'C:\\Program Files', 'Inno Setup 6', 'ISCC.exe'),
    join(env['ProgramFiles(x86)'] ?? 'C:\\Program Files (x86)', 'Inno Setup 6', 'ISCC.exe')
  ],
  exists = existsSync
}: CompilerLookup = {}): string | null {
  const explicit = env.INNO_SETUP_COMPILER?.trim()
  if (explicit) {
    const path = resolve(explicit)
    return exists(path) ? path : null
  }
  return candidates.map(path => resolve(path)).find(exists) ?? null
}
