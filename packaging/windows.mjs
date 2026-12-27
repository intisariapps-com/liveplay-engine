import { cpSync, existsSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { stage, assertPortable } from './stage.ts'

const windows = process.platform === 'win32'
if ((!windows && !process.argv.includes('--smoke')) || process.arch !== 'x64' || process.versions.node.split('.')[0] !== '24') {
  throw Error('Use Node 24 x64 on Windows to package LivePlay')
}
const root = fileURLToPath(new URL('../',import.meta.url))
const out = join(root,'dist','LivePlay-Windows-x64')
const cwd = mkdtempSync(join(tmpdir(),'LivePlay-test-'))
try {
  stage(root,cwd)
  // Hoist to avoid junctions to pnpm stores outside the packaged directory.
  execFileSync('pnpm',['install','--prod','--ignore-scripts','--frozen-lockfile','--config.node-linker=hoisted'],
    {cwd,shell:windows,stdio:'inherit'})
  rmSync(join(cwd,'node_modules','.bin'),{recursive:true,force:true})
  rmSync(join(cwd,'pnpm-lock.yaml'))
  cpSync(join(root,'docs','WINDOWS.md'),join(cwd,'README.txt'))
  cpSync(join(root,'docs','MANUAL_TESTING.md'),join(cwd,'MANUAL_TESTING.md'))
  cpSync(join(root,'packaging','Start LivePlay.cmd'),join(cwd,'Start LivePlay.cmd'))
  cpSync(join(root,'packaging','Start LivePlay (Admin).cmd'),join(cwd,'Start LivePlay (Admin).cmd'))
  cpSync(join(root,'packaging','Cek LivePlay.cmd'),join(cwd,'Cek LivePlay.cmd'))
  cpSync(join(root,'scripts','diagnostic.ts'),join(cwd,'scripts','diagnostic.ts'))
  const node = join(cwd,windows?'node.exe':'node')
  cpSync(process.execPath,node)
  if (windows) {
    const license = join(dirname(process.execPath),'LICENSE')
    if (existsSync(license)) cpSync(license,join(cwd,'NODE-LICENSE.txt'))
    else {
      const response = await fetch('https://raw.githubusercontent.com/nodejs/node/'+process.version+'/LICENSE')
      if (!response.ok) throw Error('Node license unavailable')
      writeFileSync(join(cwd,'NODE-LICENSE.txt'),await response.text())
    }
  }
  assertPortable(cwd)
  execFileSync(node,['--input-type=module','-e',`
    import {buildServer} from './apps/server/index.ts'
    const app = buildServer({token:'test-only'})
    const base = await app.listen({host:'127.0.0.1',port:0})
    try {
      for(const scene of ['warung','angin','hujan']){
        const response=await fetch(base+'/'+scene+'.mp3')
        if(!response.ok || (await response.arrayBuffer()).byteLength<100000) throw Error('Missing audio: '+scene)
      }
      for (const page of ['dashboard','game']) {
        for (const ext of ['','.js','.css']) {
          const response = await fetch(base+'/'+page+ext)
          if (!response.ok || !(await response.text()).trim()) throw Error(page+ext)
        }
      }
    } finally { await app.close() }
  `],{cwd,stdio:'inherit',timeout:30000})
  if (windows && !process.argv.includes('--smoke')) {
    cpSync(cwd,out,{recursive:true,force:false,errorOnExist:true})
    console.log(out)
  }
  console.log('Portable smoke test passed')
} finally {
  rmSync(cwd,{recursive:true,force:true,maxRetries:5})
}
