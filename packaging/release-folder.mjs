import {cpSync, createReadStream, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {tmpdir} from 'node:os'
import {dirname, join, resolve} from 'node:path'
import {execFileSync} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {listGames} from '../games/registry.ts'
import {stage, assertPortable} from './stage.ts'
import {
  buildReleaseManifest,
  formatReleaseFolderName,
  formatVersionReadme,
  planOldReleasesCleanup
} from './release-meta.ts'
import {findInnoSetupCompiler, installerOutputName, toWindowsFileVersion} from './installer-config.ts'

const root = fileURLToPath(new URL('../', import.meta.url))
const windows = process.platform === 'win32'
const argv = process.argv.slice(2)

const skipTests = argv.includes('--skip-tests')
const cleanDist = argv.includes('--clean-dist')
const smokeOnly = argv.includes('--smoke')
const setupRequested = argv.includes('--setup')

function readArgValue(prefix) {
  const hit = argv.find(a => a.startsWith(prefix + '='))
  return hit ? hit.slice(prefix.length + 1).trim() : ''
}

const label = readArgValue('--label')
const outDirArg = readArgValue('--out-dir')
const keepRaw = readArgValue('--keep')
const keepCount = keepRaw ? Number(keepRaw) : 0
if (keepRaw && (!Number.isInteger(keepCount) || keepCount < 1)) {
  console.error('[Release] Nilai --keep harus bilangan bulat >= 1.')
  process.exit(1)
}

if ((!windows && !smokeOnly) || process.arch !== 'x64' || process.versions.node.split('.')[0] !== '24') {
  console.error('[Release] Gunakan Node 24 x64 pada Windows untuk membangun folder rilis LivePlay.')
  process.exit(1)
}

if (setupRequested && smokeOnly) {
  console.error('[Setup] Mode --setup tidak dapat digunakan bersama --smoke karena payload rilis tidak disimpan.')
  process.exit(1)
}

const innoCompiler = setupRequested ? findInnoSetupCompiler() : null
if (setupRequested && !innoCompiler) {
  console.error('[Setup] Inno Setup Compiler (ISCC.exe) tidak ditemukan. Pasang Inno Setup 6/7 atau atur INNO_SETUP_COMPILER ke path ISCC.exe. Tidak ada build yang dijalankan.')
  process.exit(1)
}
const operatorCompiler = join(process.env.WINDIR || 'C:\\Windows', 'Microsoft.NET', 'Framework64', 'v4.0.30319', 'csc.exe')
if (setupRequested && !existsSync(operatorCompiler)) {
  console.error(`[Setup] Compiler .NET Framework tidak ditemukan: ${operatorCompiler}`)
  process.exit(1)
}
const mkcertSha256 = 'D2660B50A9ED59EADA480750561C96ABC2ED4C9A38C6A24D93E30E0977631398'
function resolveMkcertSource() {
  const chocolateyRoot = process.env.ChocolateyInstall || join(process.env.ProgramData || 'C:\\ProgramData', 'chocolatey')
  const candidates = [process.env.MKCERT_SOURCE, join(chocolateyRoot, 'lib', 'mkcert', 'tools', 'mkcert.exe')].filter(Boolean)
  for (const candidate of candidates) {
    if (!existsSync(candidate)) continue
    const hash = createHash('sha256').update(readFileSync(candidate)).digest('hex').toUpperCase()
    if (hash !== mkcertSha256) continue
    const version = execFileSync(candidate, ['-version'], {cwd: root, encoding: 'utf8', windowsHide: true}).trim()
    if (version === 'v1.4.4') return candidate
  }
  console.error('[Setup] mkcert v1.4.4 tervalidasi tidak ditemukan. Pasang versi Chocolatey v1.4.4 atau atur MKCERT_SOURCE ke mkcert.exe resmi yang SHA-256-nya cocok. Tidak ada unduhan otomatis.')
  process.exit(1)
}
const mkcertSource = setupRequested ? resolveMkcertSource() : undefined

function runCommand(cmd, args, opts = {}) {
  try {
    execFileSync(cmd, args, {cwd: root, shell: windows, stdio: 'inherit', ...opts})
  } catch (err) {
    console.error(`[Release] Gagal menjalankan: ${cmd} ${args.join(' ')}`)
    process.exit(1)
  }
}

function readGitInfo() {
  try {
    const commit = execFileSync('git', ['rev-parse', '--short', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim()
    const branch = execFileSync('git', ['rev-parse', '--abbrev-ref', 'HEAD'], {cwd: root, encoding: 'utf8'}).trim()
    return {commit: commit || 'unknown', branch: branch || 'unknown'}
  } catch {
    return {commit: 'unknown', branch: 'unknown'}
  }
}

// 1. Periksa tipe sebelum membuat bundle lokal.
if (!skipTests) {
  console.log('\n[Release 1/6] Memeriksa TypeScript (npm run check)...')
  runCommand('npm', ['run', 'check'])
} else {
  console.log('\n[Release 1/6] Melewati pemeriksaan dan tes (--skip-tests aktif).')
}

// 2. Bersihkan artefak ZIP/folder nyasar di dist/ bila diminta, lalu build bundle terbaru
if (cleanDist) {
  console.log('\n[Release 2/6] Membersihkan ZIP/folder lama di dist/ (menjaga 9 bundle inti)...')
  runCommand('node', ['scripts/clean-dist.mjs'])
}
console.log('\n[Release 2/6] Membangun bundle web terbaru (npm run build)...')
runCommand('npm', ['run', 'build'])
// Tes rute /game membaca dist; checkout baru harus dibangun sebelum suite dijalankan.
if (!skipTests) {
  console.log('\n[Release 2/6] Menjalankan suite lokal (npm test)...')
  runCommand('npm', ['test'])
}

// 3. Baca versi sinkron dari package.json (Dasbor/Engine) + games/registry.ts (per-game)
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const engineVersion = String(pkg.version || '0.0.0')
const games = listGames()
const git = readGitInfo()
const now = new Date()

const releasesRoot = outDirArg ? resolve(root, outDirArg) : join(root, 'releases')
mkdirSync(releasesRoot, {recursive: true})

let folderName = formatReleaseFolderName({engineVersion, games, date: now, label: label || undefined})
let targetDir = join(releasesRoot, folderName)
if (existsSync(targetDir)) {
  folderName = formatReleaseFolderName({
    engineVersion,
    games,
    date: now,
    includeSeconds: true,
    label: label || undefined
  })
  targetDir = join(releasesRoot, folderName)
}

const manifest = buildReleaseManifest({
  folderName,
  engineVersion,
  games,
  gitCommit: git.commit,
  branch: git.branch,
  builtAt: now.toISOString(),
  nodeVersion: process.version,
  platform: process.platform,
  arch: process.arch,
  label: label || undefined
})

console.log(`\n[Release 3/6] Menyiapkan staging portabel untuk: ${folderName}`)
const cwd = mkdtempSync(join(tmpdir(), 'LivePlay-release-'))
let setupOutputDir = ''

function hasCommand(cmd) {
  try {
    execFileSync(cmd, ['--version'], {cwd: root, shell: windows, stdio: 'ignore'})
    return true
  } catch {
    return false
  }
}

function installProdDependencies(targetCwd) {
  if (hasCommand('pnpm')) {
    console.log('  [Deps] Menggunakan pnpm (hoisted, --frozen-lockfile)...')
    execFileSync(
      'pnpm',
      ['install', '--prod', '--ignore-scripts', '--frozen-lockfile', '--config.node-linker=hoisted'],
      {cwd: targetCwd, shell: windows, stdio: 'inherit'}
    )
    return
  }
  console.log('  [Deps] pnpm tidak ditemukan di PATH; menggunakan npm (--omit=dev)...')
  execFileSync(
    'npm',
    ['install', '--omit=dev', '--ignore-scripts', '--no-audit', '--no-fund', '--no-package-lock'],
    {cwd: targetCwd, shell: windows, stdio: 'inherit'}
  )
}

try {
  stage(root, cwd)
  if (mkcertSource) {
    const toolsDir = join(cwd, 'tools')
    mkdirSync(toolsDir, {recursive: true})
    cpSync(mkcertSource, join(toolsDir, 'mkcert.exe'))
    cpSync(join(root, 'packaging', 'windows', 'tools', 'MKCERT-LICENSE.txt'), join(toolsDir, 'MKCERT-LICENSE.txt'))
  }
  installProdDependencies(cwd)
  rmSync(join(cwd, 'node_modules', '.bin'), {recursive: true, force: true})
  rmSync(join(cwd, 'pnpm-lock.yaml'), {force: true})
  rmSync(join(cwd, 'package-lock.json'), {force: true})

  cpSync(join(root, 'docs', 'WINDOWS.md'), join(cwd, 'README.txt'))
  cpSync(join(root, 'docs', 'MANUAL_TESTING.md'), join(cwd, 'MANUAL_TESTING.md'))
  cpSync(join(root, 'packaging', 'Start LivePlay.cmd'), join(cwd, 'Start LivePlay.cmd'))
  cpSync(join(root, 'packaging', 'Start LivePlay (Admin).cmd'), join(cwd, 'Start LivePlay (Admin).cmd'))
  cpSync(join(root, 'packaging', 'Cek LivePlay.cmd'), join(cwd, 'Cek LivePlay.cmd'))
  cpSync(join(root, 'scripts', 'diagnostic.ts'), join(cwd, 'scripts', 'diagnostic.ts'))

  writeFileSync(join(cwd, 'RELEASE-MANIFEST.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8')
  writeFileSync(join(cwd, 'VERSI.txt'), formatVersionReadme(manifest), 'utf8')

  const nodeBin = join(cwd, windows ? 'node.exe' : 'node')
  cpSync(process.execPath, nodeBin)
  if (windows) {
    const license = join(dirname(process.execPath), 'LICENSE')
    if (existsSync(license)) {
      cpSync(license, join(cwd, 'NODE-LICENSE.txt'))
    } else {
      const response = await fetch('https://raw.githubusercontent.com/nodejs/node/' + process.version + '/LICENSE')
      if (!response.ok) throw Error('Node license unavailable')
      writeFileSync(join(cwd, 'NODE-LICENSE.txt'), await response.text())
    }
  }

  if (setupRequested) {
    console.log('\n[Setup] Membangun launcher Windows Operator tanpa console...')
    runCommand(operatorCompiler, [
      '/nologo', '/target:winexe', `/out:${join(cwd, 'LivePlay.Operator.exe')}`,
      `/win32icon:${join(root, 'packaging', 'windows', 'assets', 'liveplay.ico')}`,
      '/reference:System.Windows.Forms.dll', '/reference:System.Drawing.dll',
      join(root, 'packaging', 'windows', 'launcher', 'Program.cs')
    ])
    console.log('[Setup] Smoke test launcher Operator: start, health/readiness, dan shutdown...')
    runCommand(join(cwd, 'LivePlay.Operator.exe'), ['--smoke'], {cwd, timeout: 30000})
  }

  assertPortable(cwd)

  // 4. Portable Smoke Test lengkap (Dashboard + semua game + versi operator + audio)
  console.log('\n[Release 4/6] Menjalankan portable smoke test...')
  execFileSync(
    nodeBin,
    [
      '--input-type=module',
      '-e',
      `
      import {buildServer} from './apps/server/index.ts'
      const app = buildServer({token: 'release-smoke-only'})
      const base = await app.listen({host: '127.0.0.1', port: 0})
      try {
        const health = await fetch(base + '/health')
        if (!health.ok) throw Error('Health check gagal')
        const opRes = await fetch(base + '/api/operator', {
          method: 'POST',
          headers: {authorization: 'Bearer release-smoke-only', 'content-type': 'application/json'},
          body: '{}'
        })
        if (!opRes.ok) throw Error('POST /api/operator gagal')
        const op = await opRes.json()
        if (!op.engineVersion) throw Error('engineVersion hilang dari /api/operator')
        if (!Array.isArray(op.games) || op.games.length < 2) throw Error('Daftar games tidak lengkap')
        for (const g of op.games) {
          if (!g.version) throw Error('Versi game hilang: ' + g.gameId)
        }
        for (const scene of ['warung', 'angin', 'hujan']) {
          const response = await fetch(base + '/' + scene + '.mp3')
          if (!response.ok || (await response.arrayBuffer()).byteLength < 100000) {
            throw Error('Audio hilang: ' + scene)
          }
        }
        for (const page of ['dashboard', 'game']) {
          for (const ext of ['', '.js', '.css']) {
            const response = await fetch(base + '/' + page + ext)
            if (!response.ok || !(await response.text()).trim()) throw Error('Bundle hilang: ' + page + ext)
          }
        }
        for (const extra of ['game-panjat-pinang.js', 'game-panjat-pinang.css']) {
          const response = await fetch(base + '/' + extra)
          if (!response.ok || !(await response.text()).trim()) throw Error('Bundle hilang: ' + extra)
        }
        const favicon = await fetch(base + '/favicon.ico')
        if (!favicon.ok || (await favicon.arrayBuffer()).byteLength < 1000) throw Error('Favicon Dashboard hilang')
      } finally {
        await app.close()
      }
      `
    ],
    {cwd, stdio: 'inherit', timeout: 30000}
  )

  if (!smokeOnly) {
    console.log(`\n[Release 5/6] Menyalin folder rilis siap pakai (tanpa ZIP) ke:\n  ${targetDir}`)
    cpSync(cwd, targetDir, {recursive: true, force: false, errorOnExist: true})

    if (keepCount > 0) {
      const existing = readdirSync(releasesRoot, {withFileTypes: true})
        .filter(d => d.isDirectory())
        .map(d => d.name)
      const toRemove = planOldReleasesCleanup(existing, keepCount)
      for (const oldName of toRemove) {
        rmSync(join(releasesRoot, oldName), {recursive: true, force: true, maxRetries: 5})
        console.log(`  [Prune] Menghapus rilis lama: ${oldName}`)
      }
    }
  }

  if (setupRequested) {
    console.log('\n[Setup] Mengompilasi installer Inno Setup dari payload hasil staging...')
    setupOutputDir = mkdtempSync(join(tmpdir(), 'LivePlay-installer-'))
    const setupName = installerOutputName(manifest.engineVersion)
    const fileVersion = toWindowsFileVersion(manifest.engineVersion)
    execFileSync(innoCompiler, [join(root, 'packaging', 'windows', 'LivePlay.iss')], {
      cwd: root,
      env: {
        ...process.env,
        LIVEPLAY_APP_VERSION: manifest.engineVersion,
        LIVEPLAY_FILE_VERSION: fileVersion,
        LIVEPLAY_PAYLOAD_DIR: targetDir,
        LIVEPLAY_OUTPUT_DIR: setupOutputDir,
        LIVEPLAY_ASSETS_DIR: join(root, 'packaging', 'windows', 'assets'),
      },
      stdio: 'inherit'
    })
    const compiledSetup = join(setupOutputDir, setupName)
    if (!existsSync(compiledSetup)) throw Error(`[Setup] ISCC selesai tanpa menghasilkan ${setupName}`)
    cpSync(compiledSetup, join(targetDir, setupName), {force: true})
    const hash = createHash('sha256')
    for await (const chunk of createReadStream(compiledSetup)) hash.update(chunk)
    const setupHash = hash.digest('hex')
    writeFileSync(join(targetDir, 'SETUP-SHA256.txt'), `${setupHash}  ${setupName}\n`, 'utf8')
    console.log(`  Installer  : ${join(targetDir, setupName)}`)
    console.log(`  SHA-256    : ${setupHash}`)
  }

  console.log(setupRequested
    ? '\n[Release 6/6] Installer Setup Inno dan folder rilis BERHASIL!'
    : '\n[Release 6/6] Build folder rilis BERHASIL!')
  console.log(`  Folder     : ${smokeOnly ? '(mode --smoke, tidak disimpan)' : targetDir}`)
  console.log(`  Dashboard  : v${manifest.dashboardVersion}`)
  for (const g of manifest.games) {
    console.log(`  Game       : ${g.title} (${g.gameId}) -> v${g.version}`)
  }
  console.log(`  Git Commit : ${manifest.git.branch} @ ${manifest.git.commit}`)
} finally {
  rmSync(cwd, {recursive: true, force: true, maxRetries: 5})
  if (setupOutputDir) rmSync(setupOutputDir, {recursive: true, force: true, maxRetries: 5})
}
