import {test} from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
import {checkVersions,expectedOrigin,skills,windowsStatus} from '../scripts/local-check.ts'

test('enam skill proyek mempunyai metadata Codex dan petunjuk penggunaan',()=>{
  const guide=readFileSync('AGENTS.md','utf8')
  assert.equal(new Set(skills).size,6)
  for(const name of skills){
    const file=readFileSync('.agents/skills/'+name+'/SKILL.md','utf8').replaceAll('\r','')
    assert.equal(file.match(/^---\nname: ([a-z-]+)\ndescription: (.+)\n---\n/)?.[1],name)
    assert.ok(file.includes('## ') && guide.includes(name))
  }
})
test('pemeriksa membedakan versi salah, aplikasi opsional dan remote asing',()=>{
  assert.deepEqual(checkVersions('v24.1.0','11.25.0'),[true,true])
  assert.deepEqual(checkVersions('v22.1.0',''),[false,false])
  assert.equal(expectedOrigin('git@github.com:intisariapps-com/liveplay-engine.git'),true)
  assert.equal(expectedOrigin('https://github.com/intisariapps-com/liveplay-engine'),true)
  assert.equal(expectedOrigin('https://example.org/intisariapps-com/liveplay-engine.git'),false)
  assert.equal(expectedOrigin('https://github.com/intisariapps-com/liveplay-engine-fork'),false)
  assert.deepEqual(windowsStatus('"obs64.exe","40"\r\n"TikFinity.exe","42"'),[true,true])
  assert.deepEqual(windowsStatus('"fake-obs64.exe","5"'),[false,false])
})
test('pemeriksaan dapat dipanggil dari folder lain tanpa membocorkan nilai privat',()=>{
  const result=spawnSync(process.execPath,[process.cwd()+'/scripts/local-check.ts'],{
    cwd:'..',encoding:'utf8',timeout:45000,
    env:{...process.env,GITHUB_TOKEN:'FAKE_SECRET_LOCAL',GIT_DIR:'FAKE_SECRET_LOCAL-missing-git-directory'}
  })
  assert.equal(result.status,1)
  assert.match(result.stdout,/\[CEK\] Origin/)
  assert.match(result.stdout,/LivePlay/)
  assert.match(result.stdout,/SKILL/)
  assert.doesNotMatch(result.stdout+result.stderr,/FAKE_SECRET_LOCAL|#token=|Bearer /)
  assert.doesNotMatch(result.stdout,/GitHub CLI|melihat CI/)
})
