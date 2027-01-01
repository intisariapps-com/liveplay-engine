import assert from 'node:assert/strict'
import {execFileSync} from 'node:child_process'
import test from 'node:test'
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {isPrivateDirectoryAcl, parseWindowsIdentity, prepareLocalHttps, protectPrivateDirectory, validateLocalHttpsPair} from '../apps/server/local-https-setup.ts'

test('local HTTPS setup installs the CA and creates a fixed loopback certificate in user data', async () => {
  const root = mkdtempSync(join(tmpdir(), 'liveplay-https-setup-'))
  const userDataDir = join(root, '.liveplay')
  const mkcertPath = join(root, 'mkcert.exe')
  writeFileSync(mkcertPath, 'test executable')
  const calls: string[][] = []
  const protectedDirectories: string[] = []
  try {
    const result = await prepareLocalHttps({
      mkcertPath,
      userDataDir,
      run: async (_executable, args, env) => {
        calls.push(args)
        const caRoot = env.CAROOT!
        mkdirSync(caRoot, {recursive: true})
        writeFileSync(join(caRoot, 'rootCA.pem'), 'synthetic public root')
        if (args[0] === '-cert-file') {
          writeFileSync(args[1], 'synthetic certificate')
          writeFileSync(args[3], 'synthetic private key')
        }
      },
      verifyPair: () => true,
      protectDirectory: async directory => { protectedDirectories.push(directory) }
    })
    assert.deepEqual(result, {ok: true, state: 'needs-restart', message: 'Sertifikat siap; mulai ulang LivePlay untuk mengaktifkan HTTPS.'})
    assert.deepEqual(calls[0], ['-install'])
    assert.equal(calls[1][0], '-cert-file')
    assert.deepEqual(calls[1].slice(4), ['127.0.0.1', 'localhost', '::1'])
    assert.equal(readFileSync(join(userDataDir, 'certs', 'localhost.pem'), 'utf8'), 'synthetic certificate')
    assert.equal(readFileSync(join(userDataDir, 'certs', 'localhost-key.pem'), 'utf8'), 'synthetic private key')
    assert.equal(existsSync(join(userDataDir, 'certs', '.ca-fingerprint')), true)
    assert.deepEqual(protectedDirectories, [join(userDataDir, 'mkcert-ca'), join(userDataDir, 'certs')])
  } finally {
    rmSync(root, {recursive: true, force: true})
  }
})

test('local HTTPS setup reuses a valid certificate for the same CA without issuing another', async () => {
  const root = mkdtempSync(join(tmpdir(), 'liveplay-https-repeat-'))
  const userDataDir = join(root, '.liveplay')
  const mkcertPath = join(root, 'mkcert.exe')
  writeFileSync(mkcertPath, 'test executable')
  const calls: string[][] = []
  try {
    const run = async (_executable: string, args: string[], env: NodeJS.ProcessEnv) => {
      calls.push(args)
      mkdirSync(env.CAROOT!, {recursive: true})
      writeFileSync(join(env.CAROOT!, 'rootCA.pem'), 'same synthetic public root')
      if (args[0] === '-cert-file') {
        writeFileSync(args[1], 'synthetic certificate')
        writeFileSync(args[3], 'synthetic private key')
      }
    }
    await prepareLocalHttps({mkcertPath, userDataDir, run, verifyPair: () => true, protectDirectory: async () => {}})
    calls.length = 0
    const result = await prepareLocalHttps({mkcertPath, userDataDir, run, verifyPair: () => true, protectDirectory: async () => {}})
    assert.equal(result.ok, true)
    assert.deepEqual(calls, [['-install']])
  } finally {
    rmSync(root, {recursive: true, force: true})
  }
})

test('local HTTPS setup rejects a missing helper and preserves the existing pair on generation failure', async () => {
  const root = mkdtempSync(join(tmpdir(), 'liveplay-https-failure-'))
  const userDataDir = join(root, '.liveplay')
  const certDir = join(userDataDir, 'certs')
  const mkcertPath = join(root, 'mkcert.exe')
  try {
    const missing = await prepareLocalHttps({mkcertPath, userDataDir})
    assert.equal(missing.ok, false)
    assert.equal(missing.state, 'unavailable')

    writeFileSync(mkcertPath, 'test executable')
    mkdirSync(certDir, {recursive: true})
    writeFileSync(join(certDir, 'localhost.pem'), 'old certificate')
    writeFileSync(join(certDir, 'localhost-key.pem'), 'old key')
    const failed = await prepareLocalHttps({
      mkcertPath,
      userDataDir,
      run: async (_executable, args, env) => {
        mkdirSync(env.CAROOT!, {recursive: true})
        writeFileSync(join(env.CAROOT!, 'rootCA.pem'), 'new synthetic public root')
        if (args[0] === '-cert-file') writeFileSync(args[1], 'partial certificate')
      },
      verifyPair: () => false,
      protectDirectory: async () => {}
    })
    assert.equal(failed.state, 'failed')
    assert.equal(failed.stage, 'certificate-validate')
    assert.equal(failed.code, 'CERTIFICATE_INVALID')
    assert.match(failed.message, /sertifikat.*valid/i)
    assert.equal(readFileSync(join(certDir, 'localhost.pem'), 'utf8'), 'old certificate')
    assert.equal(readFileSync(join(certDir, 'localhost-key.pem'), 'utf8'), 'old key')
  } finally {
    rmSync(root, {recursive: true, force: true})
  }
})

test('local HTTPS setup reports a failed ACL stage and never starts mkcert', async () => {
  const root = mkdtempSync(join(tmpdir(), 'liveplay-https-acl-'))
  const mkcertPath = join(root, 'mkcert.exe')
  writeFileSync(mkcertPath, 'test executable')
  let mkcertCalls = 0
  const reports: string[] = []
  try {
    const result = await prepareLocalHttps({
      mkcertPath,
      userDataDir: join(root, '.liveplay'),
      run: async () => { mkcertCalls++ },
      protectDirectory: async () => { throw new Error('path and account details must not leak') },
      report: line => reports.push(line)
    })
    assert.equal(result.stage, 'acl-protect')
    assert.equal(result.code, 'ACL_PROTECT_FAILED')
    assert.match(result.message, /izin folder sertifikat/i)
    assert.equal(mkcertCalls, 0)
    assert.equal(reports.length, 1)
    assert.match(reports[0]!, /tahap=acl-protect kode=ACL_PROTECT_FAILED/)
    assert.doesNotMatch(reports[0]!, /path and account details|\.liveplay/)
  } finally {
    rmSync(root, {recursive: true, force: true})
  }
})

test('local HTTPS setup reports mkcert CA installation failure without leaking process details', async () => {
  const root = mkdtempSync(join(tmpdir(), 'liveplay-https-ca-'))
  const mkcertPath = join(root, 'mkcert.exe')
  writeFileSync(mkcertPath, 'test executable')
  const reports: string[] = []
  try {
    const result = await prepareLocalHttps({
      mkcertPath,
      userDataDir: join(root, '.liveplay'),
      run: async () => { throw new Error(`private path: ${root}`) },
      protectDirectory: async () => {},
      report: line => reports.push(line)
    })
    assert.equal(result.stage, 'mkcert-install')
    assert.equal(result.code, 'MKCERT_INSTALL_FAILED')
    assert.match(result.message, /root store Windows/i)
    assert.equal(reports.length, 1)
    assert.match(reports[0]!, /tahap=mkcert-install kode=MKCERT_INSTALL_FAILED/)
    assert.doesNotMatch(reports[0]!, new RegExp(root.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')))
  } finally {
    rmSync(root, {recursive: true, force: true})
  }
})

test('local HTTPS setup distinguishes directory and certificate issuance failures', async () => {
  const root = mkdtempSync(join(tmpdir(), 'liveplay-https-stages-'))
  const mkcertPath = join(root, 'mkcert.exe')
  const userDataDir = join(root, '.liveplay')
  writeFileSync(mkcertPath, 'test executable')
  const reports: string[] = []
  try {
    writeFileSync(userDataDir, 'not a directory')
    const directoryFailure = await prepareLocalHttps({mkcertPath, userDataDir, report: line => reports.push(line)})
    assert.equal(directoryFailure.stage, 'directory')
    assert.equal(directoryFailure.code, 'DATA_DIRECTORY_FAILED')
    assert.match(directoryFailure.message, /folder data HTTPS/i)
    rmSync(userDataDir)

    const issueFailure = await prepareLocalHttps({
      mkcertPath,
      userDataDir,
      run: async (_executable, args, env) => {
        if (args[0] === '-install') {
          mkdirSync(env.CAROOT!, {recursive: true})
          writeFileSync(join(env.CAROOT!, 'rootCA.pem'), 'synthetic public root')
          return
        }
        throw new Error('private process output')
      },
      verifyPair: () => true,
      protectDirectory: async () => {},
      report: line => reports.push(line)
    })
    assert.equal(issueFailure.stage, 'certificate-issue')
    assert.equal(issueFailure.code, 'CERTIFICATE_ISSUE_FAILED')
    assert.match(issueFailure.message, /menerbitkan sertifikat localhost/i)
    assert.match(reports[1]!, /tahap=certificate-issue kode=CERTIFICATE_ISSUE_FAILED/)
    assert.doesNotMatch(reports.join('\n'), /private process output|not a directory/)
  } finally {
    rmSync(root, {recursive: true, force: true})
  }
})

test('local HTTPS setup labels certificate destination write failures', async () => {
  const root = mkdtempSync(join(tmpdir(), 'liveplay-https-write-'))
  const userDataDir = join(root, '.liveplay')
  const certDir = join(userDataDir, 'certs')
  const mkcertPath = join(root, 'mkcert.exe')
  writeFileSync(mkcertPath, 'test executable')
  try {
    mkdirSync(join(certDir, 'localhost.pem'), {recursive: true})
    const result = await prepareLocalHttps({
      mkcertPath,
      userDataDir,
      run: async (_executable, args, env) => {
        mkdirSync(env.CAROOT!, {recursive: true})
        writeFileSync(join(env.CAROOT!, 'rootCA.pem'), 'synthetic public root')
        if (args[0] === '-cert-file') {
          writeFileSync(args[1], 'synthetic certificate')
          writeFileSync(args[3], 'synthetic private key')
        }
      },
      verifyPair: () => true,
      protectDirectory: async () => {}
    })
    assert.equal(result.stage, 'certificate-write')
    assert.equal(result.code, 'CERTIFICATE_WRITE_FAILED')
    assert.match(result.message, /gagal disimpan/i)
  } finally {
    rmSync(root, {recursive: true, force: true})
  }
})

test('private directory ACL verification rejects inherited or unexpected access rules', () => {
  const directory = 'C:\\Users\\operator\\.liveplay\\certs'
  const account = 'MACHINE\\operator'
  const valid = `${directory} ${account}:(OI)(CI)(F)\n NT AUTHORITY\\SYSTEM:(OI)(CI)(F)`
  assert.equal(isPrivateDirectoryAcl(directory, valid, account), true)
  assert.equal(isPrivateDirectoryAcl(directory, valid.replace('(OI)(CI)(F)', '(I)(OI)(CI)(F)'), account), false)
  assert.equal(isPrivateDirectoryAcl(directory, valid.replace('(OI)(CI)(F)', '(OI)(CI)(RX)'), account), false)
  assert.equal(isPrivateDirectoryAcl(directory, `${valid}\n BUILTIN\\Administrators:(OI)(CI)(F)`, account), false)
})

test('Windows identity parser reads the CSV account and SID format', () => {
  assert.deepEqual(parseWindowsIdentity('"MACHINE\\operator","S-1-5-21-100-200-300-1001"\r\n'), {
    accountName: 'MACHINE\\operator', sid: 'S-1-5-21-100-200-300-1001'
  })
  assert.equal(parseWindowsIdentity('account without SID'), undefined)
})

test('Windows ACL protector applies and verifies restricted access on a temporary directory', {skip: process.platform !== 'win32'}, async () => {
  const root = mkdtempSync(join(tmpdir(), 'liveplay-https-real-acl-'))
  try {
    let failure: unknown
    try { await protectPrivateDirectory(root) } catch (error) { failure = error }
    const system32 = join(process.env.SystemRoot || 'C:\\Windows', 'System32')
    const identity = parseWindowsIdentity(execFileSync(join(system32, 'whoami.exe'), ['/user', '/fo', 'csv', '/nh'], {encoding: 'utf8'}))
    const listing = execFileSync(join(system32, 'icacls.exe'), [root], {encoding: 'utf8'})
    assert.equal(failure, undefined, `${String(failure)}\\n${listing}`)
    assert.equal(isPrivateDirectoryAcl(root, listing, identity!.accountName), true, listing)
  } finally {
    rmSync(root, {recursive: true, force: true})
  }
})

test('local HTTPS pair validation rejects malformed or mismatched certificate material', () => {
  assert.equal(validateLocalHttpsPair(Buffer.from('not a certificate'), Buffer.from('not a key')), false)
})
