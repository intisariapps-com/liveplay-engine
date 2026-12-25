import {createRequire} from 'node:module'
import {spawnSync} from 'node:child_process'
import {existsSync,readFileSync} from 'node:fs'
import {fileURLToPath} from 'node:url'
import {join,resolve} from 'node:path'
import {arch,platform} from 'node:process'

const root=fileURLToPath(new URL('../',import.meta.url))
const windows=platform==='win32'
const manifest=JSON.parse(readFileSync(join(root,'package.json'),'utf8'))
const pinned=manifest.packageManager.split('@')[1]
export const skills=['coding-standards','token-efficiency','test-driven-development','multi-agent-workflow','git-workflow','code-review']

export function checkVersions(node:string,pnpm:string){
  return [/^v24\./.test(node),pnpm===pinned]
}
export function expectedOrigin(remote:string){
  return /^(?:https:\/\/github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)intisariapps-com\/liveplay-engine(?:\.git)?$/i.test(remote)
}
export function windowsStatus(tasks:string){
  return [/^"obs(?:32|64)\.exe",/im.test(tasks),/^"tikfinity\.exe",/im.test(tasks)]
}

// Only fixed commands and arguments. Never echo raw stdout, paths, remotes or errors.
function read(program:string,args:string[]){
  const child=spawnSync(program,args,{cwd:root,windowsHide:true,timeout:6000,encoding:'utf8',
    env:{...process.env,GIT_OPTIONAL_LOCKS:'0',GIT_TERMINAL_PROMPT:'0',COREPACK_ENABLE_NETWORK:'0',
      COREPACK_ENABLE_AUTO_PIN:'0',npm_config_offline:'true',npm_config_manage_package_manager_versions:'false'}})
  return child.status===0?child.stdout.trim():''
}

function main(){
  let missing=0
  function check(label:string,ok:boolean,hint:string,required=true){
    if(!ok && required) missing++
    console.log(ok?'[OK] '+label:(required?'[CEK] ':'[INFO] ')+label+' - '+hint)
  }
  console.log('LivePlay '+manifest.version+' | Pemeriksaan lokal ('+platform+' '+arch+')')
  const git=(...args:string[])=>read('git',args)
  const pnpm=windows?read('cmd.exe',['/d','/c','pnpm --version']):read('pnpm',['--version'])
  const [nodeOK,pnpmOK]=checkVersions(process.version,pnpm)
  check('Node.js 24',nodeOK,'Gunakan Node.js 24')
  check('pnpm '+pinned,pnpmOK,'Periksa PATH atau versi pnpm')
  check('Git',!!git('--version'),'Pasang Git')
  check('Clone LivePlay',git('rev-parse','--is-inside-work-tree')==='true','Buka clone Git, bukan ZIP game')
  check('Origin GitHub LivePlay',expectedOrigin(git('remote','get-url','origin')),'Periksa remote secara privat')
  check('Branch main',git('branch','--show-current')==='main','Pastikan branch kerja sesuai. Jangan ganti otomatis.',false)
  check('GitHub CLI',!!read('gh',['--version']),'Opsional untuk melihat CI dari terminal',false)
  check('Codex CLI',!!read(windows?'where.exe':'which',['codex']),'Aplikasi desktop dapat digunakan tanpa CLI',false)
  for(const name of skills){
    const file=join(root,'.agents','skills',name,'SKILL.md')
    check('SKILL '+name,existsSync(file) && readFileSync(file,'utf8').replaceAll('\r','').startsWith('---\nname: '+name+'\ndescription: '),'Periksa isi clone')
  }
  const dependencies=[...Object.keys(manifest.dependencies),...Object.keys(manifest.devDependencies)]
  check('Dependensi proyek',dependencies.every(name=>existsSync(join(root,'node_modules',name,'package.json'))),'Jalankan pnpm install --frozen-lockfile')
  let browser=false
  try{
    const {chromium}=createRequire(import.meta.url)('playwright')
    browser=existsSync(chromium.executablePath()) || (!windows && existsSync('/usr/bin/chromium'))
  }catch{ /* optional until browser testing */ }
  check('Chromium untuk E2E',browser,'Jalankan pnpm exec playwright install chromium sebelum E2E',false)
  if(windows){
    check('Windows x64',arch==='x64','Pembuatan paket membutuhkan Node x64',false)
    const [obs,tik]=windowsStatus(read('tasklist.exe',['/FO','CSV','/NH']))
    check('Proses OBS',obs,'Tidak terdeteksi, opsional untuk simulator',false)
    check('Proses TikFinity',tik,'Tidak terdeteksi, periksa Desktop sebelum uji LIVE',false)
  }
  console.log(missing?'Perlu dicek untuk pengembangan: '+missing:'Pemeriksaan dasar pengembangan lulus')
  console.log('Akses push, pemuatan skill, LIVE dan keluaran OBS belum diuji. Lihat docs/LOCAL.md.')
  process.exitCode=missing?1:0
}
if(process.argv[1] && resolve(process.argv[1])===fileURLToPath(import.meta.url)) main()
