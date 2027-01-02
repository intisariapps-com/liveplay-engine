import { strict as assert } from 'node:assert'
import test from 'node:test'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync, symlinkSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname, resolve, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { stage, files, assertPortable } from '../packaging/stage.ts'
import { resolveAppRoot, resolveEngineVersion } from '../apps/server/runtime-paths.ts'

test('resolveAppRoot mendukung mode source (apps/server) dan mode bundle (runtime/server.mjs)', t => {
  const root = mkdtempSync(join(tmpdir(), 'liveplay-paths-'))
  t.after(() => rmSync(root, { recursive: true, force: true }))
  const bundleDir = join(root, 'runtime')
  mkdirSync(join(bundleDir, 'dist'), { recursive: true })
  const bundleUrl = new URL('file:///' + join(bundleDir, 'server.mjs').replaceAll('\\', '/')).href
  assert.equal(resolveAppRoot(bundleUrl).replace(/[\\/]$/, ''), bundleDir)

  const repoRoot = fileURLToPath(new URL('../', import.meta.url)).replace(/[\\/]$/, '')
  const cliUrl = new URL('../apps/server/cli.ts', import.meta.url).href
  assert.equal(resolveAppRoot(cliUrl).replace(/[\\/]$/, ''), repoRoot)
  assert.match(resolveEngineVersion(cliUrl), /^\d+\.\d+\.\d+/)
})

test('paket mencakup seluruh impor relatif runtime CLI', () => {
  const root=fileURLToPath(new URL('../',import.meta.url))
  const visited=new Set<string>()
  function visit(path:string) {
    if(visited.has(path)) return
    visited.add(path)
    assert.ok(files.includes(path),'Missing runtime dependency: '+path)
    const source=readFileSync(join(root,path),'utf8')
    for(const match of source.matchAll(/from\s+['"](\.[^'"]+)['"]/g)) {
      visit(relative(root,resolve(root,dirname(path),match[1])).replaceAll('\\','/'))
    }
  }
  visit('apps/server/cli.ts')
})

test('runtime Setup mencakup handler HTTPS lokal tanpa menyertakan sertifikat host', () => {
  assert.ok(files.includes('apps/server/local-https-setup.ts'))
  const root = fileURLToPath(new URL('../', import.meta.url))
  const source = readFileSync(join(root, 'packaging/release-folder.mjs'), 'utf8')
  assert.match(source, /join\(toolsDir, 'mkcert\.exe'\)/)
  assert.match(source, /MKCERT-LICENSE\.txt/)
  assert.equal(files.some(path => /certs[\\/]+localhost(?:-key)?\.pem/.test(path)), false)
})

test('dependensi produksi runtime tidak membawa paket frontend yang sudah dibundel di dist', () => {
  const root = fileURLToPath(new URL('../', import.meta.url))
  const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8')) as {
    dependencies?: Record<string, string>
    devDependencies?: Record<string, string>
  }
  const prodDeps = Object.keys(pkg.dependencies ?? {})
  for (const buildOnly of ['three', 'react', 'react-dom']) {
    assert.equal(prodDeps.includes(buildOnly), false, `${buildOnly} adalah paket build-only dan tidak boleh masuk dependencies runtime`)
    assert.ok(pkg.devDependencies?.[buildOnly], `${buildOnly} harus tetap tersedia di devDependencies untuk build`)
  }
})

test('staging hanya memuat berkas runtime, tanpa sumber dashboard atau .env', t => {
  const root = mkdtempSync(join(tmpdir(), 'liveplay-stage-'))
  t.after(()=>rmSync(root,{recursive:true,force:true}))
  const source = join(root,'src')
  const target = join(root,'portable')
  for (const path of [...files, '.env','dist/private.data','apps/server/.env','apps/dashboard/index.tsx']) {
    mkdirSync(join(source,path,'..'),{recursive:true})
    writeFileSync(join(source,path),'placeholder')
  }
  stage(source,target)
  for (const path of files) assert.ok(existsSync(join(target,path)))
  for (const path of ['.env','dist/private.data','apps/server/.env','apps/dashboard/index.tsx']) {
    assert.equal(existsSync(join(target,path)),false)
  }
  assert.doesNotThrow(()=>assertPortable(target))
  symlinkSync(source,join(target,'bad'),'junction')
  assert.throws(()=>assertPortable(target),/link/)
})
