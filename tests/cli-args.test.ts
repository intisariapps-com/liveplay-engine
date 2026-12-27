import assert from 'node:assert/strict'
import test from 'node:test'
import {parseCliArgs} from '../apps/server/cli-args.ts'

const KNOWN = ['warung-bakso', 'kafe-kopi']

test('parseCliArgs mengembalikan bawaan aman (simulator, ready, tanpa tunnel) saat tanpa argumen', () => {
  assert.deepEqual(parseCliArgs([], KNOWN), {
    gameId: 'warung-bakso',
    tunnel: false,
    autoStart: false,
    openDashboard: false,
    copyTunnel: false,
    evalChat: true,
    strictToken: false,
    rotateToken: false,
    mode: 'simulator',
    errors: []
  })
})

test('parseCliArgs mendukung kata kunci praktis npm run (startGame, open, copy, tikfinity, gameId)', () => {
  assert.deepEqual(parseCliArgs(['--tunnel', 'startGame', 'open', 'copy'], KNOWN), {
    gameId: 'warung-bakso',
    tunnel: true,
    autoStart: true,
    openDashboard: true,
    copyTunnel: true,
    evalChat: true,
    strictToken: false,
    rotateToken: false,
    mode: 'simulator',
    errors: []
  })

  assert.deepEqual(parseCliArgs(['kafe-kopi', 'tikfinity', 'startGame'], KNOWN), {
    gameId: 'kafe-kopi',
    tunnel: false,
    autoStart: true,
    openDashboard: false,
    copyTunnel: false,
    evalChat: true,
    strictToken: false,
    rotateToken: false,
    mode: 'tikfinity',
    errors: []
  })
})

test('parseCliArgs mendukung flag eksplisit (--game=, --autostart, --open, --copy, --mode=)', () => {
  assert.deepEqual(
    parseCliArgs(['--tunnel', '--game=kafe-kopi', '--autostart', '--open', '--copy', '--mode=tikfinity'], KNOWN),
    {
      gameId: 'kafe-kopi',
      tunnel: true,
      autoStart: true,
      openDashboard: true,
      copyTunnel: true,
      evalChat: true,
      strictToken: false,
      rotateToken: false,
      mode: 'tikfinity',
      errors: []
    }
  )
})

test('parseCliArgs melaporkan error jelas untuk gameId tidak terdaftar atau argumen asing', () => {
  const badGame = parseCliArgs(['--game=balap-liar'], KNOWN)
  assert.equal(badGame.errors.length, 1)
  assert.match(badGame.errors[0], /balap-liar/)
  assert.match(badGame.errors[0], /warung-bakso, kafe-kopi/)

  const badArg = parseCliArgs(['--flag-aneh'], KNOWN)
  assert.equal(badArg.errors.length, 1)
  assert.match(badArg.errors[0], /flag-aneh/)
})

test('parseCliArgs mendukung --no-open dan openDashboardApp menolak URL non-loopback', async () => {
  const noOpen = parseCliArgs(['--tunnel', 'open', '--no-open'], KNOWN)
  assert.equal(noOpen.tunnel, true)
  assert.equal(noOpen.openDashboard, false)
  assert.equal(noOpen.errors.length, 0)

  const cliArgs = await import('../apps/server/cli-args.ts')
  assert.equal(typeof cliArgs.openDashboardApp, 'function')
  assert.equal(cliArgs.openDashboardApp('https://evil.example.com/dashboard'), false)
  assert.equal(cliArgs.openDashboardApp('javascript:alert(1)'), false)

  const evalFlag = parseCliArgs(['--eval-chat'], KNOWN)
  assert.equal(evalFlag.evalChat, true)

  const noEvalFlag = parseCliArgs(['--no-eval-chat'], KNOWN)
  assert.equal(noEvalFlag.evalChat, false)

  const tokFlags = parseCliArgs(['--strict-token', '--rotate-token'], KNOWN)
  assert.equal(tokFlags.strictToken, true)
  assert.equal(tokFlags.rotateToken, true)
  assert.equal(tokFlags.errors.length, 0)
})

test('resolveServerPort membaca PORT dinamis, mendukung 0, dan fallback ke 3210 jika tidak valid', async () => {
  const {resolveServerPort} = await import('../apps/server/cli-args.ts')
  assert.equal(resolveServerPort(undefined), 3210)
  assert.equal(resolveServerPort(''), 3210)
  assert.equal(resolveServerPort('3211'), 3211)
  assert.equal(resolveServerPort('0'), 0)
  assert.equal(resolveServerPort('70000'), 3210)
  assert.equal(resolveServerPort('bukan-angka'), 3210)
  assert.equal(resolveServerPort('-1'), 3210)
})

test('listenWithFallback otomatis berpindah ke port berikutnya (3211+) saat 3210 terpakai (EADDRINUSE)', async () => {
  const {listenWithFallback} = await import('../apps/server/cli-args.ts')
  const tried: number[] = []
  const res = await listenWithFallback(
    async port => {
      tried.push(port)
      if (port === 3210 || port === 3211) {
        const err = new Error('listen EADDRINUSE') as NodeJS.ErrnoException
        err.code = 'EADDRINUSE'
        throw err
      }
      return `http://127.0.0.1:${port}`
    },
    3210,
    {explicitPort: false}
  )
  assert.deepEqual(tried, [3210, 3211, 3212])
  assert.equal(res.origin, 'http://127.0.0.1:3212')
  assert.equal(res.port, 3212)
  assert.equal(res.fallbackFrom, 3210)

  // Saat PORT diset eksplisit oleh user, EADDRINUSE harus tetap dilaporkan (tidak diam-diam pindah)
  await assert.rejects(
    () =>
      listenWithFallback(
        async () => {
          const err = new Error('listen EADDRINUSE') as NodeJS.ErrnoException
          err.code = 'EADDRINUSE'
          throw err
        },
        3210,
        {explicitPort: true}
      ),
    /EADDRINUSE/
  )

  // Error non-EADDRINUSE tidak boleh dicoba ulang
  await assert.rejects(
    () =>
      listenWithFallback(
        async () => {
          const err = new Error('EACCES') as NodeJS.ErrnoException
          err.code = 'EACCES'
          throw err
        },
        3210,
        {explicitPort: false}
      ),
    /EACCES/
  )
})

test('parseCliArgs & resolveTikFinityPort mendukung --tik-port / TIKFINITY_PORT dan menolak port tidak valid', async () => {
  const {isValidTikFinityPort, resolveTikFinityPort} = await import('../apps/server/cli-args.ts')
  assert.equal(isValidTikFinityPort(21213), true)
  assert.equal(isValidTikFinityPort(1024), true)
  assert.equal(isValidTikFinityPort(65535), true)
  assert.equal(isValidTikFinityPort(80), false)
  assert.equal(isValidTikFinityPort(70000), false)
  assert.equal(isValidTikFinityPort('21213'), false)

  const ok1 = parseCliArgs(['--tik-port=21214', 'tikfinity'], KNOWN)
  assert.equal(ok1.errors.length, 0)
  assert.equal(ok1.tikPort, 21214)

  const ok2 = parseCliArgs(['--tikfinity-port=21215'], KNOWN)
  assert.equal(ok2.errors.length, 0)
  assert.equal(ok2.tikPort, 21215)

  for (const bad of ['--tik-port=80', '--tik-port=70000', '--tik-port=abc']) {
    const res = parseCliArgs([bad], KNOWN)
    assert.equal(res.errors.length, 1, `Harus menolak ${bad}`)
  }

  assert.equal(resolveTikFinityPort(21214, '21215'), 21214)
  assert.equal(resolveTikFinityPort(undefined, '21215'), 21215)
  assert.equal(resolveTikFinityPort(undefined, '80'), undefined)
  assert.equal(resolveTikFinityPort(undefined, undefined), undefined)
})
