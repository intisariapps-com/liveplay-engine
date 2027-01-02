import {createHash, randomUUID, X509Certificate} from 'node:crypto'
import {execFile} from 'node:child_process'
import {copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {join} from 'node:path'
import {createSecureContext} from 'node:tls'

export type LocalHttpsSetupResult = {
  ok: boolean
  state: 'needs-restart' | 'unavailable' | 'failed'
  message: string
  stage?: LocalHttpsSetupStage
  code?: string
}

export type LocalHttpsSetupStage = 'directory' | 'acl-protect' | 'mkcert-install' | 'certificate-issue' | 'certificate-validate' | 'certificate-write'
type Runner = (executable: string, args: string[], env: NodeJS.ProcessEnv) => Promise<void>
type PairValidator = (cert: Buffer, key: Buffer) => boolean
type DirectoryProtector = (directory: string) => Promise<void>
type SetupReporter = (line: string) => void

class SetupFailure extends Error {
  readonly stage: LocalHttpsSetupStage
  readonly code: string
  constructor(stage: LocalHttpsSetupStage, code: string) {
    super(code)
    this.stage = stage
    this.code = code
  }
}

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
      if (error) reject(new Error(`Windows helper failed (${typeof error.code === 'number' ? error.code : 'spawn'}).`))
      else resolve(stdout)
    })
  })
}

export async function protectPrivateDirectory(directory: string) {
  const systemRoot = process.env.SystemRoot || 'C:\\Windows'
  const system32 = join(systemRoot, 'System32')
  const identity = await runWindowsTool(join(system32, 'whoami.exe'), ['/user', '/fo', 'csv', '/nh'])
  const account = parseWindowsIdentity(identity)
  if (!account) throw new Error('Windows account identity is unavailable.')
  await runWindowsTool(join(system32, 'icacls.exe'), [
    directory,
    '/inheritance:r',
    '/grant:r',
    `*${account.sid}:(OI)(CI)F`,
    '*S-1-5-18:(OI)(CI)F',
    '/T',
    '/C'
  ])
  const listing = await runWindowsTool(join(system32, 'icacls.exe'), [directory])
  if (!isPrivateDirectoryAcl(directory, listing, account.accountName)) throw new Error('Windows ACL verification failed.')
}

export function parseWindowsIdentity(output: string): {accountName: string; sid: string} | undefined {
  const match = output.match(/^\s*"([^"\r\n]+)"\s*,\s*"(S-1-\d+(?:-\d+)+)"\s*$/im)
  return match?.[1] && match[2] ? {accountName: match[1], sid: match[2]} : undefined
}

export function isPrivateDirectoryAcl(directory: string, output: string, accountName: string): boolean {
  const lines = output.split(/\r?\n/).filter(Boolean)
  if (lines.length === 0 || !lines[0]!.startsWith(directory)) return false
  const entries = [lines[0]!.slice(directory.length).trim(), ...lines.slice(1).map(line => line.trim())].filter(line => line.includes(':('))
  const rules = entries.map(line => {
    const separator = line.indexOf(':(')
    return separator < 1 ? null : {principal: line.slice(0, separator).trim().toLocaleLowerCase(), permissions: line.slice(separator + 1)}
  })
  if (rules.length !== 2 || rules.some(rule => !rule || /\(I\)/i.test(rule.permissions) || !rule.permissions.includes('(OI)(CI)(F)'))) return false
  const principals = rules.map(rule => rule!.principal).sort()
  const expected = [accountName.toLocaleLowerCase(), 'nt authority\\system'].sort()
  return principals[0] === expected[0] && principals[1] === expected[1]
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
  protectDirectory = protectPrivateDirectory,
  report
}: {
  mkcertPath: string
  userDataDir: string
  run?: Runner
  verifyPair?: PairValidator
  protectDirectory?: DirectoryProtector
  report?: SetupReporter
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
  let stage: LocalHttpsSetupStage = 'directory'

  try {
    mkdirSync(caRoot, {recursive: true})
    mkdirSync(certDir, {recursive: true})
    stage = 'acl-protect'
    await protectDirectory(caRoot)
    await protectDirectory(certDir)
    const env = {...process.env, CAROOT: caRoot}
    stage = 'mkcert-install'
    await run(mkcertPath, ['-install'], env)

    const rootCertPath = join(caRoot, 'rootCA.pem')
    if (!existsSync(rootCertPath)) throw new SetupFailure('mkcert-install', 'ROOT_CA_MISSING')
    const fingerprint = createHash('sha256').update(readFileSync(rootCertPath)).digest('hex')
    const storedFingerprint = existsSync(caFingerprintPath) ? readFileSync(caFingerprintPath, 'utf8').trim() : ''
    if (fingerprint === storedFingerprint && existsSync(certPath) && existsSync(keyPath) &&
      verifyPair(readFileSync(certPath), readFileSync(keyPath))) {
      return {ok: true, state: 'needs-restart', message: 'HTTPS sudah disiapkan; mulai ulang LivePlay untuk mengaktifkannya.'}
    }

    stage = 'certificate-issue'
    mkdirSync(tempDir, {recursive: true})
    const nextCert = join(tempDir, 'localhost.pem')
    const nextKey = join(tempDir, 'localhost-key.pem')
    await run(mkcertPath, [
      '-cert-file', nextCert,
      '-key-file', nextKey,
      '127.0.0.1', 'localhost', '::1'
    ], env)
    stage = 'certificate-validate'
    if (!existsSync(nextCert) || !existsSync(nextKey) || !verifyPair(readFileSync(nextCert), readFileSync(nextKey))) {
      throw new SetupFailure('certificate-validate', 'CERTIFICATE_INVALID')
    }

    stage = 'certificate-write'
    copyFileSync(nextCert, certPath)
    copyFileSync(nextKey, keyPath)
    writeFileSync(caFingerprintPath, `${fingerprint}\n`, {encoding: 'utf8', mode: 0o600})
    return {ok: true, state: 'needs-restart', message: 'Sertifikat siap; mulai ulang LivePlay untuk mengaktifkan HTTPS.'}
  } catch (error) {
    const details = error instanceof SetupFailure ? error : failureForStage(stage)
    const message = setupFailureMessage(details.stage)
    try { report?.(`[HTTPS Setup] gagal tahap=${details.stage} kode=${details.code}`) } catch { /* Logging must not hide the setup result. */ }
    return {ok: false, state: 'failed', stage: details.stage, code: details.code, message}
  } finally {
    rmSync(tempDir, {recursive: true, force: true})
  }
}

function failureForStage(stage: LocalHttpsSetupStage): SetupFailure {
  const codes: Record<LocalHttpsSetupStage, string> = {
    directory: 'DATA_DIRECTORY_FAILED',
    'acl-protect': 'ACL_PROTECT_FAILED',
    'mkcert-install': 'MKCERT_INSTALL_FAILED',
    'certificate-issue': 'CERTIFICATE_ISSUE_FAILED',
    'certificate-validate': 'CERTIFICATE_INVALID',
    'certificate-write': 'CERTIFICATE_WRITE_FAILED'
  }
  return new SetupFailure(stage, codes[stage])
}

function setupFailureMessage(stage: LocalHttpsSetupStage): string {
  const messages: Record<LocalHttpsSetupStage, string> = {
    directory: 'Windows tidak dapat membuat folder data HTTPS. Periksa ruang disk dan izin data LivePlay.',
    'acl-protect': 'Windows gagal membatasi izin folder sertifikat. Periksa izin folder data LivePlay, lalu coba lagi.',
    'mkcert-install': 'mkcert gagal memasang CA lokal ke root store Windows akun ini. Pastikan LivePlay berjalan pada akun yang sama dan periksa kebijakan keamanan Windows.',
    'certificate-issue': 'mkcert gagal menerbitkan sertifikat localhost. Periksa log lokal lalu coba lagi.',
    'certificate-validate': 'mkcert menghasilkan pasangan sertifikat HTTPS lokal yang tidak valid. Coba siapkan lagi.',
    'certificate-write': 'Sertifikat dibuat tetapi gagal disimpan ke data LivePlay. Periksa ruang disk dan izin folder.'
  }
  return messages[stage]
}
