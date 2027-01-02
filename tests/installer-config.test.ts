import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {join, resolve} from 'node:path'
import {
  findInnoSetupCompiler,
  installerOutputName,
  toWindowsFileVersion
} from '../packaging/installer-config.ts'

test('maps LivePlay beta and stable versions to valid Windows file versions', () => {
  assert.equal(toWindowsFileVersion('0.9.0-beta.7.38'), '0.9.0.738')
  assert.equal(toWindowsFileVersion('1.2.3'), '1.2.3.0')
  assert.equal(installerOutputName('0.9.0-beta.7.38'), 'LivePlay-Setup-v0.9.0-beta.7.38.exe')
  assert.equal(installerOutputName('0.9.0-beta.7.38', {dev: true}), 'LivePlay-Setup-Dev-v0.9.0-beta.7.38.exe')
  assert.throws(() => toWindowsFileVersion('0.9.0-rc.1'), /format versi Windows/)
  assert.throws(() => toWindowsFileVersion('70000.2.3'), /rentang Windows/)
  assert.throws(() => toWindowsFileVersion('1.2.3-beta.700.1'), /rentang Windows/)
})

test('uses explicit Inno Setup compiler path and supports known install candidates', t => {
  if (process.platform !== 'win32') return t.skip('Windows-specific resolve() expectations')
  const files = new Set(['C:/Tools/Inno/ISCC.exe', 'C:/Program Files (x86)/Inno Setup 6/ISCC.exe'])
  const exists = (path: string) => files.has(path.replaceAll('\\', '/'))
  assert.equal(
    findInnoSetupCompiler({
      env: {INNO_SETUP_COMPILER: 'C:/Tools/Inno/ISCC.exe'},
      candidates: ['C:/Program Files (x86)/Inno Setup 6/ISCC.exe'],
      exists
    }),
    resolve('C:/Tools/Inno/ISCC.exe')
  )
  assert.equal(
    findInnoSetupCompiler({candidates: ['C:/Program Files (x86)/Inno Setup 6/ISCC.exe'], exists}),
    resolve('C:/Program Files (x86)/Inno Setup 6/ISCC.exe')
  )
  assert.equal(
    findInnoSetupCompiler({
      env: {INNO_SETUP_COMPILER: 'C:/Missing/ISCC.exe'},
      candidates: ['C:/Program Files (x86)/Inno Setup 6/ISCC.exe'],
      exists
    }),
    null
  )
  assert.equal(findInnoSetupCompiler({candidates: [], exists}), null)
})

test('Inno script uses staged payload, per-user installation, and no user-data cleanup', () => {
  const script = readFileSync(join(import.meta.dirname, '../packaging/windows/LivePlay.iss'), 'utf8')
  assert.match(script, /DefaultDirName=\{localappdata\}\\Programs\\LivePlay/)
  assert.match(script, /PrivilegesRequired=lowest/)
  assert.match(script, /VersionInfoProductVersion=\{#FileVersion\}/)
  assert.doesNotMatch(script, /VersionInfoComments|LIVEPLAY_GIT_COMMIT|GitCommit/)
  assert.match(script, /ArchitecturesAllowed=x64compatible/)
  assert.match(script, /PayloadDir.*GetEnv\("LIVEPLAY_PAYLOAD_DIR"\)/)
  assert.match(script, /Source: "\{#PayloadDir\}\\\*"/)
  assert.match(script, /Name: "\{group\}\\LivePlay"; Filename: "\{app\}\\LivePlay\.Operator\.exe"/)
  assert.match(script, /#if DevMode == "1"[\s\S]*LivePlay Dev \(Terminal\)[\s\S]*\{app\}\\dev\\Start LivePlay\.cmd[\s\S]*#endif/)
  assert.match(script, /Name: "\{autodesktop\}\\LivePlay"/)
  assert.match(script, /Filename: "\{app\}\\LivePlay\.Operator\.exe"; Description: "Jalankan LivePlay"/)
  assert.match(script, /SetupIconFile=\{#AssetsDir\}\\liveplay\.ico/)
  assert.match(script, /UninstallDisplayIcon=\{app\}\\LivePlay\.Operator\.exe/)
  assert.match(script, /WizardSmallImageFile=\{#AssetsDir\}\\wizard-small\.png/)
  assert.match(script, /IconFilename: "\{app\}\\LivePlay\.Operator\.exe"/)
  assert.match(script, /NET Framework Setup/)
  assert.doesNotMatch(script, /\[UninstallDelete\]|\.liveplay/)
})

test('package script exposes the explicit setup build path', () => {
  const pkg = JSON.parse(readFileSync(join(import.meta.dirname, '../package.json'), 'utf8')) as {
    scripts: Record<string, string>
  }
  const releasePipeline = readFileSync(join(import.meta.dirname, '../packaging/release-folder.mjs'), 'utf8')
  const launcherProject = readFileSync(join(import.meta.dirname, '../packaging/windows/launcher/LivePlay.Operator.csproj'), 'utf8')
  assert.equal(pkg.scripts['build:setup'], 'node packaging/release-folder.mjs --setup')
  assert.equal(pkg.scripts['build:setupdev'], 'node packaging/release-folder.mjs --setup --dev')
  assert.match(releasePipeline, /findInnoSetupCompiler\(\)/)
  assert.match(releasePipeline, /dotnet.*build/s)
  assert.match(launcherProject, /OutputType>WinExe/)
  assert.match(launcherProject, /ApplicationIcon/)
  assert.match(releasePipeline, /LivePlay\.Operator\.exe/)
  assert.match(releasePipeline, /Operator\.exe.*--smoke/s)
  assert.match(releasePipeline, /LIVEPLAY_PAYLOAD_DIR:/)
  assert.match(releasePipeline, /mkcertSha256/)
  assert.match(releasePipeline, /MKCERT_SOURCE/)
  assert.match(releasePipeline, /tools.*mkcert\.exe/)
  assert.match(releasePipeline, /SETUP-SHA256\.txt/)
})

test('operator embeds the dashboard in its own WebView2 window and owns server shutdown', () => {
  const launcher = readFileSync(join(import.meta.dirname, '../packaging/windows/launcher/Program.cs'), 'utf8')
  const project = readFileSync(join(import.meta.dirname, '../packaging/windows/launcher/LivePlay.Operator.csproj'), 'utf8')
  const releasePipeline = readFileSync(join(import.meta.dirname, '../packaging/release-folder.mjs'), 'utf8')
  assert.match(project, /Microsoft\.Web\.WebView2/)
  assert.match(project, /TargetFramework>net462/)
  assert.match(project, /PlatformTarget>x64/)
  assert.match(launcher, /WebView2/)
  assert.match(launcher, /EnsureCoreWebView2Async/)
  assert.match(launcher, /ExecuteScriptAsync\("document\.title"\)/)
  assert.match(launcher, /IsWebView2RuntimeInstalled/)
  assert.match(launcher, /IsPortOpenAsync/)
  assert.doesNotMatch(launcher, /Process\.Start\(dashboard\.ToString\(\)\)/, 'dashboard must not open in an external browser')
  assert.match(launcher, /StopAndCloseAsync/)
  assert.match(releasePipeline, /LivePlay\.Operator\.csproj/)
  assert.match(releasePipeline, /WebView2Bootstrapper/)
  assert.match(releasePipeline, /runtimes.*win-x64.*WebView2Loader\.dll/)
})

test('setup provisions WebView2 runtime and states the supported .NET Framework floor', () => {
  const script = readFileSync(join(import.meta.dirname, '../packaging/windows/LivePlay.iss'), 'utf8')
  const releasePipeline = readFileSync(join(import.meta.dirname, '../packaging/release-folder.mjs'), 'utf8')
  assert.match(script, /NET Framework 4\.6\.2/)
  assert.match(script, /Release < 394802/)
  assert.match(script, /WebView2Bootstrapper\.exe/)
  assert.match(script, /\/silent \/install/)
  assert.match(script, /WebView2 Runtime/)
  assert.match(releasePipeline, /Get-AuthenticodeSignature/)
})

test('operator startup uses LivePlay branding and an indeterminate loading indicator', () => {
  const launcher = readFileSync(join(import.meta.dirname, '../packaging/windows/launcher/Program.cs'), 'utf8')
  assert.match(launcher, /FromArgb\(14, 18, 35\)/, 'startup background uses Midnight Navy')
  assert.match(launcher, /FromArgb\(5, 224, 252\)/, 'startup uses Electric Cyan accent')
  assert.match(launcher, /ProgressBarStyle\.Marquee/)
  assert.match(launcher, /MarqueeAnimationSpeed/)
  assert.match(launcher, /loading\.Visible = false/, 'loading indicator stops after startup or error')
  assert.match(launcher, /Text = "LivePlay"/)
  assert.match(launcher, /center\.Controls\.Add\(loading, 0, 2\)/)
  assert.match(launcher, /center\.Controls\.Add\(buttons, 0, 4\)/)
})

test('operator smoke mode selects an available port without taking the normal port', () => {
  const launcher = readFileSync(join(import.meta.dirname, '../packaging/windows/launcher/Program.cs'), 'utf8')
  assert.match(launcher, /GetAvailableSmokePort/)
  assert.match(launcher, /EnvironmentVariables\["PORT"\] = serverPort\.ToString\(\)/)
  assert.match(launcher, /CheckHealthAsync\("http", serverPort\)/)
  assert.match(launcher, /IsPortOpenAsync\(serverPort\)/)
  assert.match(launcher, /LivePlayOperatorSmoke-/)
})

test('public setup layout bundles server.mjs, places WebView2 managed DLLs in bin/, and omits dev/docs clutter', () => {
  const releasePipeline = readFileSync(join(import.meta.dirname, '../packaging/release-folder.mjs'), 'utf8')
  const script = readFileSync(join(import.meta.dirname, '../packaging/windows/LivePlay.iss'), 'utf8')
  const launcher = readFileSync(join(import.meta.dirname, '../packaging/windows/launcher/Program.cs'), 'utf8')
  const appConfig = readFileSync(join(import.meta.dirname, '../packaging/windows/launcher/App.config'), 'utf8')
  const startCmd = readFileSync(join(import.meta.dirname, '../packaging/Start LivePlay.cmd'), 'utf8')
  const adminCmd = readFileSync(join(import.meta.dirname, '../packaging/Start LivePlay (Admin).cmd'), 'utf8')
  const checkCmd = readFileSync(join(import.meta.dirname, '../packaging/Cek LivePlay.cmd'), 'utf8')
  assert.match(releasePipeline, /const runtimeDir = join\(cwd, 'runtime'\)/)
  assert.match(releasePipeline, /bundleServerRuntime/)
  assert.match(releasePipeline, /join\(runtimeDir, 'server\.mjs'\)/)
  assert.match(releasePipeline, /join\(runtimeDir, 'tools'\)/)
  assert.match(releasePipeline, /join\(runtimeDir, 'licenses'\)/)
  assert.match(releasePipeline, /join\(cwd, 'bin'\)/)
  assert.match(releasePipeline, /LIVEPLAY_WEBVIEW2_BOOTSTRAPPER/)
  assert.match(releasePipeline, /LIVEPLAY_DEV_MODE/)
  assert.match(releasePipeline, /formatSetupFolderName/)
  assert.match(releasePipeline, /if \(setupRequested\) \{\s*mkdirSync\(targetDir, \{recursive: true\}\)/)
  assert.match(appConfig, /<probing privatePath="bin"\s*\/>/)
  assert.match(script, /DestDir: "\{tmp\}"; Flags: deleteafterinstall/)
  assert.match(script, /Filename: "\{tmp\}\\WebView2Bootstrapper\.exe"/)
  assert.match(launcher, /Path\.Combine\(root, "runtime"\)/)
  assert.match(launcher, /"server\.mjs"/)
  assert.match(startCmd, /runtime\\node\.exe/)
  assert.match(startCmd, /server\.mjs/)
  assert.match(adminCmd, /runtime\\node\.exe/)
  assert.match(adminCmd, /server\.mjs/)
  assert.match(checkCmd, /runtime\\node\.exe/)
})
