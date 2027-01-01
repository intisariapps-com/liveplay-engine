import { strict as assert } from 'node:assert'
import test from 'node:test'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync, symlinkSync, readFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname, resolve, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { stage, files, assertPortable } from '../packaging/stage.ts'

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
