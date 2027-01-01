import {createHash, randomUUID, X509Certificate} from 'node:crypto'
import {execFile} from 'node:child_process'
import {copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createSecureContext} from 'node:tls'

export type LocalHttpsSetupResult = {
  ok: boolean
  state: 'needs-restart' | 'unavailable' | 'failed'
  message: string
}

type Runner = (executable: string, args: string[], env: NodeJS.ProcessEnv) => Promise<void>
type PairValidator = (cert: Buffer, key: Buffer) => boolean
type DirectoryProtector = (directory: string) => Promise<void>

function runMkcert(executable: string, args: string[], env: NodeJS.ProcessEnv): Promise<void> {
  return new Promise((resolve, reject) => {
    execFile(executable, args, {env, windowsHide: true, timeout: 30_000, maxBuffer: 64 * 1024}, error => {
      if (error) reject(new Error('mkcert gagal menyelesaikan operasi sertifikat.'))
      else resolve()
    })
  })
}

function runWindowsTool(executable: string, args: string[]): Promise<string> {
  return new Promise((resolve, reject) => {
    execFile(executable, args, {windowsHide: true, timeout: 15_000, maxBuffer: 64 * 1024, encoding: 'utf8'}, (error, stdout) => {
      if (error) reject(new Error('Windows tidak dapat membatasi akses data sertifikat.'))
      else resolve(stdout)
    })
  })
}

async function protectPrivateDirectory(directory: string) {
  const systemRoot = process.env.SystemRoot || 'C:\\Windows'
  const system32 = join(systemRoot, 'System32')
  const identity = await runWindowsTool(join(system32, 'whoami.exe'), ['/user', '/fo', 'csv', '/nh'])
  const sid = identity.match(/S-1-\d+(?:-\d+)+/i)?.[0]
  if (!sid) throw new Error('SID akun Windows tidak tersedia.')
  await runWindowsTool(join(system32, 'icacls.exe'), [
    directory,
    '/inheritance:r',
    '/grant:r',
    `${sid}:(OI)(CI)F`,
    'SYSTEM:(OI)(CI)F',
    '/T',
    '/C'
  ])
}

export function validateLocalHttpsPair(cert: Buffer, key: Buffer, now = Date.now()): boolean {
  try {
    const parsed = new X509Certificate(cert)
    const start = Date.parse(parsed.validFrom)
    const end = Date.parse(parsed.validTo)
    if (!Number.isFinite(start) || !Number.isFinite(end) || start > now + 60_000 || end <= now) return false
    if (!parsed.checkHost('localhost') || !parsed.checkIP('127.0.0.1') || !parsed.checkIP('::1')) return false
    createSecureContext({cert, key})
    return true
  } catch {
    return false
  }
}

export async function prepareLocalHttps({
  mkcertPath,
  userDataDir,
  run = runMkcert,
  verifyPair = validateLocalHttpsPair,
  protectDirectory = protectPrivateDirectory
}: {
  mkcertPath: string
  userDataDir: string
  run?: Runner
  verifyPair?: PairValidator
  protectDirectory?: DirectoryProtector
}): Promise<LocalHttpsSetupResult> {
  if (!existsSync(mkcertPath)) {
    return {ok: false, state: 'unavailable', message: 'Helper HTTPS lokal tidak tersedia pada paket ini.'}
  }

  const caRoot = join(userDataDir, 'mkcert-ca')
  const certDir = join(userDataDir, 'certs')
  const certPath = join(certDir, 'localhost.pem')
  const keyPath = join(certDir, 'localhost-key.pem')
  const caFingerprintPath = join(certDir, '.ca-fingerprint')
  const tempDir = join(certDir, `.setup-${randomUUID()}`)

  try {
    mkdirSync(caRoot, {recursive: true})
    mkdirSync(certDir, {recursive: true})
    await protectDirectory(caRoot)
    await protectDirectory(certDir)
    const env = {...process.env, CAROOT: caRoot}
    await run(mkcertPath, ['-install'], env)

    const rootCertPath = join(caRoot, 'rootCA.pem')
    if (!existsSync(rootCertPath)) throw new Error('Root CA lokal tidak tersedia setelah pemasangan.')
    const fingerprint = createHash('sha256').update(readFileSync(rootCertPath)).digest('hex')
    const storedFingerprint = existsSync(caFingerprintPath) ? readFileSync(caFingerprintPath, 'utf8').trim() : ''
    if (fingerprint === storedFingerprint && existsSync(certPath) && existsSync(keyPath) &&
      verifyPair(readFileSync(certPath), readFileSync(keyPath))) {
      return {ok: true, state: 'needs-restart', message: 'HTTPS sudah disiapkan; mulai ulang LivePlay untuk mengaktifkannya.'}
    }

    mkdirSync(tempDir, {recursive: true})
    const nextCert = join(tempDir, 'localhost.pem')
    const nextKey = join(tempDir, 'localhost-key.pem')
    await run(mkcertPath, [
      '-cert-file', nextCert,
      '-key-file', nextKey,
      '127.0.0.1', 'localhost', '::1'
    ], env)
    if (!existsSync(nextCert) || !existsSync(nextKey) || !verifyPair(readFileSync(nextCert), readFileSync(nextKey))) {
      throw new Error('mkcert tidak menghasilkan pasangan sertifikat HTTPS lokal yang valid.')
    }

    copyFileSync(nextCert, certPath)
    copyFileSync(nextKey, keyPath)
    writeFileSync(caFingerprintPath, `${fingerprint}\n`, {encoding: 'utf8', mode: 0o600})
    return {ok: true, state: 'needs-restart', message: 'Sertifikat siap; mulai ulang LivePlay untuk mengaktifkan HTTPS.'}
  } catch (error) {
    const message = error instanceof Error && /pasangan sertifikat|Root CA lokal|mkcert/i.test(error.message)
      ? error.message
      : 'Windows tidak dapat menyiapkan sertifikat HTTPS untuk akun ini. Periksa izin akun lalu coba lagi.'
    return {ok: false, state: 'failed', message}
  } finally {
    rmSync(tempDir, {recursive: true, force: true})
  }
}
