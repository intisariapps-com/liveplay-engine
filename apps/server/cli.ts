import {createInterface,clearLine,cursorTo} from 'node:readline'
import type {Server} from 'node:net'
import {existsSync,mkdirSync,readFileSync} from 'node:fs'
import {createOperatorShutdownPipe} from './operator-launcher-control.ts'
import {prepareLocalHttps} from './local-https-setup.ts'
import {join} from 'node:path'
import {fileURLToPath} from 'node:url'
import {homedir} from 'node:os'
import {buildServer, type TunnelState} from './index.ts'
import {formatEvalSummary, type createChatEvaluator} from './chat-eval.ts'
import {copyToClipboard, listenWithFallback, openDashboardAppHandle, parseCliArgs, resolveServerPort, resolveTikFinityPort} from './cli-args.ts'
import {loadOrCreateOperatorToken} from './operator-token.ts'
import {terminal} from './terminal.ts'
import {startTunnel, type TunnelHandle} from './tunnel.ts'
import {createTunnelConfigStore} from './tunnel-config.ts'
import {listGames} from '../../games/registry.ts'

const rawArgs = process.argv.slice(2)
const forceHttp = rawArgs.includes('--http')
const cli = parseCliArgs(rawArgs.filter(a => a !== '--http'), listGames().map(g => g.gameId))
if (cli.errors.length > 0) {
  for (const err of cli.errors) console.error('[CLI] ' + err)
  process.exit(1)
}

const dir=join(process.env.LOCALAPPDATA || homedir(),'.liveplay')
mkdirSync(dir,{recursive:true})
const tunnelConfig = createTunnelConfigStore(dir)
// Token persisten 240-bit di %LOCALAPPDATA%\.liveplay\operator.token (rotasi lewat --rotate-token / rotasi-token).
let token = loadOrCreateOperatorToken(dir, {rotate: cli.rotateToken})
const autoLocalAuth = !cli.strictToken
const {version}=JSON.parse(readFileSync(new URL('../../package.json',import.meta.url),'utf8'))
const interactive=!!(process.stdin.isTTY && process.stdout.isTTY)
const pending:string[]=[]
let input:ReturnType<typeof createInterface>|undefined
let operatorPipe:Server|undefined
let closing=false
function report(line:string){
  if(closing) return
  const row='['+new Date().toTimeString().slice(0,8)+'] '+line
  if(!input) return void pending.push(row)
  // Keep a partially typed command intact when a game event arrives.
  if(interactive){
    clearLine(process.stdout,0)
    cursorTo(process.stdout,0)
  }
  console.log(row)
  if(interactive && !closing) input.prompt(true)
}

let activeTunnel:TunnelHandle|undefined
let tunnelState:TunnelState={status:'off'}
function controlTunnel(action:'start'|'stop'):boolean{
  if(action==='stop'){
    if(activeTunnel){
      activeTunnel.stop()
      activeTunnel=undefined
    }
    tunnelState={status:'off'}
    report('[Tunnel] Dihentikan')
    return true
  }
  if(activeTunnel && (tunnelState.status==='connecting' || tunnelState.status==='ready')) return true
  tunnelState={status:'connecting'}
  report('[Tunnel] Menyambungkan Cloudflare Tunnel...')
  activeTunnel=startTunnel(port,{
    onStatus(msg,candidateUrl){
      if(candidateUrl && tunnelState.status==='connecting'){
        tunnelState={status:'connecting',url:candidateUrl}
      }
      report('[Tunnel] '+msg)
    },
    onUrl(gameUrl){
      tunnelState={status:'ready',url:gameUrl}
      report('[Tunnel] LIVE Studio (Tambah tautan 1080x1920): '+gameUrl)
      if(cli.copyTunnel){
        void copyToClipboard(gameUrl).then(ok=>{
          if(ok) report('[Tunnel] URL /game disalin ke clipboard Windows')
        })
      }
    },
    onError(msg){
      tunnelState={status:'error',error:msg}
      report('[Tunnel] '+msg)
      activeTunnel=undefined
    }
  },{namedConfig:(()=>{const c=tunnelConfig.load();return c.mode==='named'?{token:c.token,url:c.url}:null})()})
  return true
}
function toggleTunnel(forceStart=false){
  if(activeTunnel){
    if(forceStart) return
    controlTunnel('stop')
    return
  }
  controlTunnel('start')
}
const explicitTikPort = resolveTikFinityPort(cli.tikPort)
const appDir=fileURLToPath(new URL('../../',import.meta.url))
const mkcertPath=join(appDir,'tools','mkcert.exe')
const app=buildServer({
  report,
  token,
  autoLocalAuth,
  database:join(dir,'settings.db'),
  userDataDir:dir,
  ...(existsSync(mkcertPath)?{localHttpsSetup:()=>prepareLocalHttps({mkcertPath,userDataDir:dir,report})}:{}),
  ...(explicitTikPort !== undefined ? {tikPort: explicitTikPort} : {}),
  gameId:cli.gameId,
  initialMode:cli.mode,
  autoStart:cli.autoStart,
  evalChat:cli.evalChat,
  ...(forceHttp ? {localHttps: false} : {}),
  tunnel:{status:()=>tunnelState,control:controlTunnel},
  tunnelConfig
})
const control=app.getDecorator<(action:'start'|'pause'|'resume'|'reset')=>boolean>('controlSession')
const chatEval=app.getDecorator<ReturnType<typeof createChatEvaluator>>('chatEval')
const rotateServerToken=app.getDecorator<(next:string)=>void>('rotateToken')
const serverPort=resolveServerPort()
const explicitPort=Boolean(process.env.PORT?.trim())
const bound=await listenWithFallback(
  candidate=>app.listen({host:'127.0.0.1',port:candidate}),
  serverPort,
  {explicitPort}
)
const origin=bound.origin
const port=bound.port
const dashboardUrl=()=>autoLocalAuth?origin+'/dashboard':origin+'/dashboard#token='+token
const ui=terminal(origin,()=>token,interactive,autoLocalAuth)
console.log(ui.start(version))
if(bound.fallbackFrom!==undefined){
  report(`[Port] Port ${bound.fallbackFrom} sedang dipakai instance lain — otomatis berjalan di port ${port} (${origin}/dashboard)`)
}
if(explicitTikPort!==undefined){
  report(`[TikFinity] Port kustom aktif: ${explicitTikPort} (ws://127.0.0.1:${explicitTikPort}/)`)
}
for(const row of pending) console.log(row)
if(cli.autoStart) report('[Sesi] Otomatis dimulai ('+cli.gameId+')')
if(cli.tunnel) toggleTunnel(true)
const dashboardHandles: {kill:()=>boolean}[] = []
function launchDashboard(){
  const handle = openDashboardAppHandle(dashboardUrl())
  if(handle) dashboardHandles.push(handle)
  return Boolean(handle)
}
if(cli.openDashboard && interactive){
  if(launchDashboard()){
    report('[Operator] Membuka dashboard dalam mode aplikasi')
  }
}
input=createInterface({input:process.stdin,output:process.stdout,terminal:interactive,prompt:'LivePlay > '})
if(interactive) input.prompt()
input.on('line',line=>{
  switch(line.trim().toLowerCase()){
    case 'mulai':
    case 'start':
      report(control('start')?'[Sesi] Dimulai (running)':'[Sesi] Tidak bisa mulai dari status saat ini')
      return
    case 'jeda':
    case 'pause':
      report(control('pause')?'[Sesi] Dijeda (paused)':'[Sesi] Sesi tidak sedang berjalan')
      return
    case 'lanjut':
    case 'resume':
      report(control('resume')?'[Sesi] Dilanjutkan (running)':'[Sesi] Sesi tidak sedang dijeda')
      return
    case 'reset':
      report(control('reset')?'[Sesi] Direset ke awal (ready)':'[Sesi] Gagal mereset sesi')
      return
    case 'status': app.getDecorator<()=>void>('printStatus')(); return
    case 'eval':
    case 'eval on':
    case 'eval off':{
      const cmd=line.trim().toLowerCase()
      if(cmd==='eval on') chatEval.setLogging(true)
      if(cmd==='eval off') chatEval.setLogging(false)
      for(const row of formatEvalSummary(chatEval.insights())) console.log(row)
      break
    }
    case 'link': console.log(ui.link()); break
    case 'buka':
    case 'open':
      report(launchDashboard()
        ? '[Operator] Membuka dashboard dalam mode aplikasi'
        : '[Operator] Gagal membuka browser otomatis; ketik link untuk URL')
      break
    case 'rotasi-token':
    case 'rotate-token':
      token = loadOrCreateOperatorToken(dir, {rotate: true})
      rotateServerToken(token)
      report(autoLocalAuth
        ? '[Operator] Token dirotasi. Tab dashboard lokal akan sinkron otomatis.'
        : '[Operator] Token dirotasi. Ketik link untuk tautan pribadi baru.')
      break
    case 'tunnel': toggleTunnel(); break
    case 'bersih':
      if(interactive){
        process.stdout.write('\x1b[2J\x1b[3J\x1b[H')
        console.log('LivePlay '+version+'  |  Ketik bantuan untuk melihat perintah.')
      }
      break
    case '': break
    default: console.log(ui.help())
  }
  if(interactive && !closing) input?.prompt()
})
function stop(){
  if(closing) return
  closing=true
  activeTunnel?.stop()
  for(const handle of dashboardHandles){
    try { handle.kill() } catch {}
  }
  input?.close()
  if(operatorPipe?.listening) operatorPipe.close()
  void app.close()
}
input.once('SIGINT',stop)
for (const signal of ['SIGTERM','SIGINT']) process.once(signal,stop)
const launcherPipe = process.env.LIVEPLAY_SHUTDOWN_PIPE?.trim()
if(launcherPipe){
  try {
    operatorPipe=createOperatorShutdownPipe(launcherPipe,()=>{
      report('[Launcher] Permintaan shutdown diterima')
      stop()
    })
    operatorPipe.once('error',err=>{
      report('[Launcher] Kanal shutdown gagal: '+(err instanceof Error?err.message:'unknown'))
      stop()
    })
  } catch(err) {
    report('[Launcher] Kanal shutdown gagal disiapkan: '+(err instanceof Error?err.message:'unknown'))
    stop()
  }
}
