import {cpSync, createReadStream, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import {createServer} from 'node:net'
import {tmpdir} from 'node:os'
import {dirname, join, resolve} from 'node:path'
import {execFileSync, spawn} from 'node:child_process'
import {fileURLToPath} from 'node:url'
import {listGames} from '../games/registry.ts'
import {stage, assertPortable} from './stage.ts'
import {bundleServerRuntime} from './bundle-server.mjs'
import {
  buildReleaseManifest,
  formatReleaseFolderName,
  formatSetupFolderName,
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
const devMode = argv.includes('--dev')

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
if (devMode && !setupRequested) {
  console.error('[Setup] Mode --dev hanya digunakan bersama --setup (npm run build:setupdev).')
  process.exit(1)
}

const innoCompiler = setupRequested ? findInnoSetupCompiler() : null
if (setupRequested && !innoCompiler) {
  console.error('[Setup] Inno Setup Compiler (ISCC.exe) tidak ditemukan. Pasang Inno Setup 6/7 atau atur INNO_SETUP_COMPILER ke path ISCC.exe. Tidak ada build yang dijalankan.')
  process.exit(1)
}
if (setupRequested && !hasDotnetSdk()) {
  console.error('[Setup] .NET SDK tidak ditemukan di PATH; diperlukan untuk membangun jendela Dashboard WebView2.')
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

async function stageWebView2Bootstrapper(targetDir) {
  const destination = join(targetDir, 'WebView2Bootstrapper.exe')
  const response = await fetch('https://go.microsoft.com/fwlink/p/?LinkId=2124703')
  if (!response.ok) throw Error(`[Setup] WebView2 bootstrapper Microsoft tidak dapat diunduh (HTTP ${response.status}).`)
  const bytes = Buffer.from(await response.arrayBuffer())
  if (bytes.length < 100000 || bytes[0] !== 0x4d || bytes[1] !== 0x5a) throw Error('[Setup] WebView2 bootstrapper yang diunduh bukan executable Windows yang valid.')
  writeFileSync(destination, bytes)
  try {
    const verifyScript = 'Import-Module Microsoft.PowerShell.Security -ErrorAction Stop; $signature = Get-AuthenticodeSignature -LiteralPath $env:LIVEPLAY_WEBVIEW2_BOOTSTRAPPER; if ($signature.Status -ne "Valid" -or $null -eq $signature.SignerCertificate -or $signature.SignerCertificate.GetNameInfo([System.Security.Cryptography.X509Certificates.X509NameType]::SimpleName, $false) -ne "Microsoft Corporation") { exit 1 }; exit 0'
    execFileSync('powershell.exe', [
      '-NoProfile', '-NonInteractive', '-EncodedCommand', Buffer.from(verifyScript, 'utf16le').toString('base64')
    ], {
      cwd: root,
      windowsHide: true,
      stdio: 'ignore',
      env: {
        ...process.env,
        PSModulePath: join(process.env.WINDIR || 'C:\\Windows', 'System32', 'WindowsPowerShell', 'v1.0', 'Modules'),
        LIVEPLAY_WEBVIEW2_BOOTSTRAPPER: destination
      }
    })
  } catch (error) {
    const detail = error && typeof error === 'object' && 'stderr' in error ? String(error.stderr || '').trim() : ''
    const output = error && typeof error === 'object' && 'stdout' in error ? String(error.stdout || '').trim() : ''
    const message = error instanceof Error ? error.message : ''
    if (detail || output || message) console.error('[Setup] Authenticode verifier: ' + (detail || output || message).slice(0, 500))
    rmSync(destination, {force: true})
    throw Error('[Setup] Tanda tangan digital WebView2 bootstrapper tidak valid atau bukan milik Microsoft Corporation.')
  }
  console.log('[Setup] WebView2 Evergreen Bootstrapper valid bertanda tangan Microsoft; installer akan menggunakannya bila runtime belum terpasang.')
}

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
  runCommand('npm', ['test'], {
    env: {
      ...process.env,
      NODE_OPTIONS: [process.env.NODE_OPTIONS, '--use-system-ca'].filter(Boolean).join(' ')
    }
  })
}

// 3. Baca versi sinkron dari package.json (Dasbor/Engine) + games/registry.ts (per-game)
const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'))
const engineVersion = String(pkg.version || '0.0.0')
const games = listGames()
const git = readGitInfo()
const now = new Date()

const releasesRoot = outDirArg ? resolve(root, outDirArg) : join(root, 'releases')
mkdirSync(releasesRoot, {recursive: true})

let folderName = setupRequested
  ? formatSetupFolderName({engineVersion, date: now, label: label || undefined, dev: devMode})
  : formatReleaseFolderName({engineVersion, games, date: now, label: label || undefined})
let targetDir = join(releasesRoot, folderName)
if (existsSync(targetDir)) {
  folderName = setupRequested
    ? formatSetupFolderName({engineVersion, date: now, includeSeconds: true, label: label || undefined, dev: devMode})
    : formatReleaseFolderName({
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
let bootstrapperDir = ''
let bootstrapperPath = ''

function hasCommand(cmd) {
  try {
    execFileSync(cmd, ['--version'], {cwd: root, shell: windows, stdio: 'ignore'})
    return true
  } catch {
    return false
  }
}

function hasDotnetSdk() {
  try {
    const version = execFileSync('dotnet', ['--version'], {cwd: root, encoding: 'utf8', windowsHide: true}).trim()
    return /^\d+\.\d+/.test(version)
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

async function getFreePort() {
  return await new Promise((resolvePort, rejectPort) => {
    const srv = createServer()
    srv.once('error', rejectPort)
    srv.listen(0, '127.0.0.1', () => {
      const addr = srv.address()
      const port = typeof addr === 'object' && addr ? addr.port : 0
      srv.close(() => resolvePort(port))
    })
  })
}

async function runBundledServerSmoke(nodeBin, runtimeDir) {
  const port = await getFreePort()
  const fakeLocalAppData = mkdtempSync(join(tmpdir(), 'LivePlay-bundle-smoke-'))
  const child = spawn(nodeBin, [join(runtimeDir, 'server.mjs'), '--no-open', '--http'], {
    cwd: runtimeDir,
    env: {...process.env, PORT: String(port), LOCALAPPDATA: fakeLocalAppData, LIVEPLAY_LOCAL_HTTPS: '0'},
    stdio: 'ignore',
    windowsHide: true
  })
  const base = `http://127.0.0.1:${port}`
  try {
    let healthy = false
    for (let i = 0; i < 60; i++) {
      if (child.exitCode !== null) throw Error(`Bundled server berhenti lebih awal (exit ${child.exitCode})`)
      try {
        const res = await fetch(base + '/health')
        if (res.ok) {
          healthy = true
          break
        }
      } catch {}
      await new Promise(r => setTimeout(r, 250))
    }
    if (!healthy) throw Error('Bundled server tidak siap di /health dalam 15 detik')
    const token = readFileSync(join(fakeLocalAppData, '.liveplay', 'operator.token'), 'utf8').trim()
    const opRes = await fetch(base + '/api/operator', {
      method: 'POST',
      headers: {authorization: 'Bearer ' + token, 'content-type': 'application/json'},
      body: '{}'
    })
    if (!opRes.ok) throw Error('POST /api/operator gagal pada bundled server')
    const op = await opRes.json()
    if (!op.engineVersion || !Array.isArray(op.games) || op.games.length < 2) throw Error('Payload /api/operator tidak lengkap')
    for (const scene of ['warung', 'angin', 'hujan']) {
      const response = await fetch(base + '/' + scene + '.mp3')
      if (!response.ok || (await response.arrayBuffer()).byteLength < 100000) throw Error('Audio hilang: ' + scene)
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
    child.kill()
    await new Promise(r => setTimeout(r, 300))
    rmSync(fakeLocalAppData, {recursive: true, force: true, maxRetries: 5})
  }
}

try {
  const runtimeDir = join(cwd, 'runtime')
  mkdirSync(runtimeDir, {recursive: true})
  const nodeBin = join(runtimeDir, windows ? 'node.exe' : 'node')

  if (setupRequested) {
    console.log('  [Bundle] Mem-bundle server runtime dengan esbuild (ESM minified)...')
    await bundleServerRuntime({root, outfile: join(runtimeDir, 'server.mjs'), engineVersion})
    const distOut = join(runtimeDir, 'dist')
    mkdirSync(distOut, {recursive: true})
    for (const name of ['dashboard', 'game', 'game-panjat-pinang']) {
      for (const ext of ['html', 'js', 'css']) {
        cpSync(join(root, 'dist', `${name}.${ext}`), join(distOut, `${name}.${ext}`))
      }
    }
    cpSync(join(root, 'dist', 'favicon.ico'), join(distOut, 'favicon.ico'))
    const ambienceOut = join(runtimeDir, 'assets', 'ambience')
    mkdirSync(ambienceOut, {recursive: true})
    for (const audio of ['warung.mp3', 'angin.mp3', 'hujan.mp3']) {
      cpSync(join(root, 'assets', 'ambience', audio), join(ambienceOut, audio))
    }
    const licensesDir = join(runtimeDir, 'licenses')
    mkdirSync(licensesDir, {recursive: true})
    if (mkcertSource) {
      const toolsDir = join(runtimeDir, 'tools')
      mkdirSync(toolsDir, {recursive: true})
      cpSync(mkcertSource, join(toolsDir, 'mkcert.exe'))
      cpSync(join(root, 'packaging', 'windows', 'tools', 'MKCERT-LICENSE.txt'), join(licensesDir, 'MKCERT-LICENSE.txt'))
    }
    bootstrapperDir = mkdtempSync(join(tmpdir(), 'LivePlay-wv2-'))
    await stageWebView2Bootstrapper(bootstrapperDir)
    bootstrapperPath = join(bootstrapperDir, 'WebView2Bootstrapper.exe')
    cpSync(process.execPath, nodeBin)
    if (windows) {
      const license = join(dirname(process.execPath), 'LICENSE')
      if (existsSync(license)) {
        cpSync(license, join(licensesDir, 'NODE-LICENSE.txt'))
      } else {
        const response = await fetch('https://raw.githubusercontent.com/nodejs/node/' + process.version + '/LICENSE')
        if (!response.ok) throw Error('Node license unavailable')
        writeFileSync(join(licensesDir, 'NODE-LICENSE.txt'), await response.text())
      }
    }
    console.log('\n[Setup] Membangun launcher Dashboard WebView2 tanpa console...')
    const launcherProject = join(root, 'packaging', 'windows', 'launcher', 'LivePlay.Operator.csproj')
    runCommand('dotnet', ['restore', launcherProject, '--locked-mode'], {timeout: 120000})
    const launcherBuild = join(cwd, '.launcher-build')
    runCommand('dotnet', ['build', launcherProject, '--configuration', 'Release', '--no-restore', '--output', launcherBuild], {timeout: 120000})
    for (const file of ['LivePlay.Operator.exe', 'LivePlay.Operator.exe.config']) {
      const source = join(launcherBuild, file)
      if (!existsSync(source)) throw Error(`[Setup] Hasil build WebView2 tidak lengkap: ${file}`)
      cpSync(source, join(cwd, file))
    }
    const binDir = join(cwd, 'bin')
    mkdirSync(binDir, {recursive: true})
    for (const file of ['Microsoft.Web.WebView2.Core.dll', 'Microsoft.Web.WebView2.WinForms.dll']) {
      const source = join(launcherBuild, file)
      if (!existsSync(source)) throw Error(`[Setup] Hasil build WebView2 tidak lengkap: ${file}`)
      cpSync(source, join(binDir, file))
    }
    const loader = join(launcherBuild, 'runtimes', 'win-x64', 'native', 'WebView2Loader.dll')
    if (!existsSync(loader)) throw Error('[Setup] WebView2Loader.dll untuk Windows x64 tidak ditemukan.')
    cpSync(loader, join(cwd, 'WebView2Loader.dll'))
    rmSync(launcherBuild, {recursive: true, force: true})
    if (devMode) {
      const devDir = join(cwd, 'dev')
      mkdirSync(devDir, {recursive: true})
      cpSync(join(root, 'packaging', 'Start LivePlay.cmd'), join(devDir, 'Start LivePlay.cmd'))
      cpSync(join(root, 'packaging', 'Start LivePlay (Admin).cmd'), join(devDir, 'Start LivePlay (Admin).cmd'))
    }
    console.log('[Setup] Smoke test launcher: WebView2 (bin/ probing), server.mjs, Dashboard lokal, dan shutdown tertib...')
    runCommand(join(cwd, 'LivePlay.Operator.exe'), ['--smoke'], {cwd, timeout: 30000})
  } else {
    const docsDir = join(cwd, 'docs')
    mkdirSync(docsDir, {recursive: true})
    stage(root, runtimeDir)
    installProdDependencies(runtimeDir)
    rmSync(join(runtimeDir, 'node_modules', '.bin'), {recursive: true, force: true})
    rmSync(join(runtimeDir, 'pnpm-lock.yaml'), {force: true})
    rmSync(join(runtimeDir, 'package-lock.json'), {force: true})
    cpSync(join(root, 'docs', 'WINDOWS.md'), join(cwd, 'README.txt'))
    cpSync(join(root, 'docs', 'MANUAL_TESTING.md'), join(docsDir, 'MANUAL_TESTING.md'))
    cpSync(join(root, 'packaging', 'Start LivePlay.cmd'), join(cwd, 'Start LivePlay.cmd'))
    cpSync(join(root, 'packaging', 'Start LivePlay (Admin).cmd'), join(cwd, 'Start LivePlay (Admin).cmd'))
    cpSync(join(root, 'packaging', 'Cek LivePlay.cmd'), join(cwd, 'Cek LivePlay.cmd'))
    cpSync(join(root, 'scripts', 'diagnostic.ts'), join(runtimeDir, 'scripts', 'diagnostic.ts'))
    writeFileSync(join(cwd, 'RELEASE-MANIFEST.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8')
    writeFileSync(join(cwd, 'VERSI.txt'), formatVersionReadme(manifest), 'utf8')
    cpSync(process.execPath, nodeBin)
    if (windows) {
      const license = join(dirname(process.execPath), 'LICENSE')
      if (existsSync(license)) {
        cpSync(license, join(docsDir, 'NODE-LICENSE.txt'))
      } else {
        const response = await fetch('https://raw.githubusercontent.com/nodejs/node/' + process.version + '/LICENSE')
        if (!response.ok) throw Error('Node license unavailable')
        writeFileSync(join(docsDir, 'NODE-LICENSE.txt'), await response.text())
      }
    }
  }

  assertPortable(cwd)

  // 4. Smoke Test lengkap (Dashboard + semua game + versi operator + audio)
  console.log('\n[Release 4/6] Menjalankan runtime smoke test...')
  if (setupRequested) {
    await runBundledServerSmoke(nodeBin, runtimeDir)
  } else {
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
      {cwd: runtimeDir, stdio: 'inherit', timeout: 30000}
    )
  }

  if (!smokeOnly) {
    if (setupRequested) {
      mkdirSync(targetDir, {recursive: true})
    } else {
      console.log(`\n[Release 5/6] Menyalin folder rilis siap pakai (tanpa ZIP) ke:\n  ${targetDir}`)
      cpSync(cwd, targetDir, {recursive: true, force: false, errorOnExist: true})
    }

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
    const setupName = installerOutputName(manifest.engineVersion, {dev: devMode})
    const fileVersion = toWindowsFileVersion(manifest.engineVersion)
    execFileSync(innoCompiler, [join(root, 'packaging', 'windows', 'LivePlay.iss')], {
      cwd: root,
      env: {
        ...process.env,
        LIVEPLAY_APP_VERSION: manifest.engineVersion,
        LIVEPLAY_FILE_VERSION: fileVersion,
        LIVEPLAY_PAYLOAD_DIR: cwd,
        LIVEPLAY_OUTPUT_DIR: setupOutputDir,
        LIVEPLAY_ASSETS_DIR: join(root, 'packaging', 'windows', 'assets'),
        LIVEPLAY_WEBVIEW2_BOOTSTRAPPER: bootstrapperPath,
        LIVEPLAY_DEV_MODE: devMode ? '1' : '0',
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
    writeFileSync(join(targetDir, 'RELEASE-MANIFEST.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8')
    writeFileSync(join(targetDir, 'VERSI.txt'), formatVersionReadme(manifest), 'utf8')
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
  if (bootstrapperDir) rmSync(bootstrapperDir, {recursive: true, force: true, maxRetries: 5})
}
