import assert from 'node:assert/strict'
import test from 'node:test'
import {existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {prepareLocalHttps, validateLocalHttpsPair} from '../apps/server/local-https-setup.ts'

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
    assert.match(failed.message, /sertifikat.*valid/i)
    assert.equal(readFileSync(join(certDir, 'localhost.pem'), 'utf8'), 'old certificate')
    assert.equal(readFileSync(join(certDir, 'localhost-key.pem'), 'utf8'), 'old key')
  } finally {
    rmSync(root, {recursive: true, force: true})
  }
})

test('local HTTPS pair validation rejects malformed or mismatched certificate material', () => {
  assert.equal(validateLocalHttpsPair(Buffer.from('not a certificate'), Buffer.from('not a key')), false)
})
