import {existsSync, readFileSync} from 'node:fs'
import {join} from 'node:path'

export type LocalHttpsConfig = {
  enabled: boolean
  certPath: string
  keyPath: string
  cert?: Buffer
  key?: Buffer
  reason?: string
}

export function resolveLocalHttps(
  baseDir: string,
  env: Record<string, string | undefined> = process.env,
  userDataDir?: string
): LocalHttpsConfig {
  const userCertsDir = userDataDir ? join(userDataDir, 'certs') : ''
  const legacyCertsDir = join(baseDir, 'certs')
  const certsDir = userCertsDir && (existsSync(join(userCertsDir, 'localhost.pem')) || existsSync(join(userCertsDir, 'localhost-key.pem')))
    ? userCertsDir
    : legacyCertsDir
  const certPath = join(certsDir, 'localhost.pem')
  const keyPath = join(certsDir, 'localhost-key.pem')
  const flag = (env.LIVEPLAY_LOCAL_HTTPS ?? 'auto').trim().toLowerCase()
  if (flag === '0' || flag === 'false' || flag === 'off' || flag === 'no') {
    return {enabled: false, certPath, keyPath, reason: 'Dinonaktifkan oleh LIVEPLAY_LOCAL_HTTPS'}
  }
  const hasCert = existsSync(certPath)
  const hasKey = existsSync(keyPath)
  if (!hasCert && !hasKey) {
    return {enabled: false, certPath, keyPath}
  }
  if (!hasCert || !hasKey) {
    return {enabled: false, certPath, keyPath, reason: 'Pasangan sertifikat HTTPS lokal tidak lengkap di certs/'}
  }
  try {
    const cert = readFileSync(certPath)
    const key = readFileSync(keyPath)
    if (cert.length === 0 || key.length === 0) {
      return {enabled: false, certPath, keyPath, reason: 'Berkas sertifikat atau kunci privat kosong di certs/'}
    }
    return {enabled: true, certPath, keyPath, cert, key}
  } catch (err) {
    return {enabled: false, certPath, keyPath, reason: `Gagal membaca sertifikat lokal: ${String(err)}`}
  }
}

export function isAllowedLocalOrigin(
  origin: string | undefined,
  host: string | undefined,
  isHttps: boolean
): boolean {
  if (origin === undefined) return true
  if (!host) return false
  return origin === (isHttps ? 'https://' : 'http://') + host
}
