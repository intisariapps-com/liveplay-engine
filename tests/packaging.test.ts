import { strict as assert } from 'node:assert'
import test from 'node:test'
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync, symlinkSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { stage, files, assertPortable } from '../packaging/stage.ts'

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
