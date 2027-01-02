import {existsSync, readFileSync} from 'node:fs'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'

declare const __LIVEPLAY_VERSION__: string | undefined

/** Resolves the application root for both source execution (apps/server/*.ts) and bundled execution (runtime/server.mjs). */
export function resolveAppRoot(metaUrl: string): string {
  const here = fileURLToPath(new URL('./', metaUrl))
  if (existsSync(join(here, 'dist')) || existsSync(join(here, 'package.json'))) return here
  return fileURLToPath(new URL('../../', metaUrl))
}

/** Resolves the LivePlay engine version from esbuild define (bundle mode) or package.json (source mode). */
export function resolveEngineVersion(metaUrl: string): string {
  if (typeof __LIVEPLAY_VERSION__ === 'string' && __LIVEPLAY_VERSION__.trim()) {
    return __LIVEPLAY_VERSION__.trim()
  }
  try {
    const pkgPath = join(resolveAppRoot(metaUrl), 'package.json')
    const pkg = JSON.parse(readFileSync(pkgPath, 'utf8')) as {version?: unknown}
    return typeof pkg.version === 'string' && pkg.version.trim() ? pkg.version.trim() : '0.0.0'
  } catch {
    return '0.0.0'
  }
}
