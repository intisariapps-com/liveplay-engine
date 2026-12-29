export type LiveCycleRound = {startAt:string;liveMinutes:number;minimumRestMinutes:number;gameId?:string}
export type LiveCyclePlan = readonly LiveCycleRound[]
export type LiveCyclePhase = 'idle'|'scheduled'|'preparing_game'|'live'|'closing'|'ending'|'stopped'|'completed'|'fault'
export type LiveCycleSource = 'tunnel'|'local-https'
export type LiveCycleState = {
  phase:LiveCyclePhase
  round:number
  total:number
  gameId?:string
  source?:LiveCycleSource
  startAt?:string
  liveMinutes?:number
  minimumRestMinutes?:number
  remainingMs?:number
  stopAfterRound:boolean
  detail:string
}
export type LiveCycleGame = {status:'ready'|'running'|'paused'|'destroyed';sessionId:string;livePhase?:'open'|'closing'|'closed';gameId?:string}
type Timer = ReturnType<typeof setTimeout>
const GAME_ID_RE = /^[a-z0-9-]+$/

function parseLocalDateTime(value:string):number|undefined {
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return undefined
  const [date,time]=value.split('T')
  const [year,month,day]=date.split('-').map(Number)
  const [hour,minute]=time.split(':').map(Number)
  const parsed=new Date(year,month-1,day,hour,minute,0,0)
  if(parsed.getFullYear()!==year||parsed.getMonth()!==month-1||parsed.getDate()!==day||parsed.getHours()!==hour||parsed.getMinutes()!==minute) return undefined
  return parsed.getTime()
}

export function isValidLiveCyclePlan(value:unknown):value is LiveCyclePlan {
  if(!Array.isArray(value)||value.length<2||value.length>12) return false
  let totalLiveMinutes=0
  let previousStart=0
  let previousLive=0
  let previousRest=0
  for(const item of value){
    if(!item||typeof item!=='object') return false
    const round=item as LiveCycleRound
    if(round.gameId!==undefined && (typeof round.gameId!=='string' || !GAME_ID_RE.test(round.gameId))) return false
    const startAt=typeof round.startAt==='string'?parseLocalDateTime(round.startAt):undefined
    if(startAt===undefined||!Number.isInteger(round.liveMinutes)||round.liveMinutes<1||round.liveMinutes>720||
      !Number.isInteger(round.minimumRestMinutes)||round.minimumRestMinutes<1||round.minimumRestMinutes>720) return false
    if(previousStart && startAt<previousStart+previousLive*60_000+previousRest*60_000) return false
    previousStart=startAt
    previousLive=round.liveMinutes
    previousRest=round.minimumRestMinutes
    totalLiveMinutes+=round.liveMinutes
  }
  return totalLiveMinutes<=1440
}

export function createLiveCycle(deps:{
  getGame:()=>LiveCycleGame
  hasGame?:(gameId:string)=>boolean
  switchGame?:(gameId:string)=>boolean
  resetGame:()=>boolean
  configureGame:(liveMinutes:number)=>boolean
  startGame:()=>boolean
  getTunnel:()=>{status:string;url?:string}
  getLocalHttps?:()=>{enabled:boolean;url?:string}
  getStreamStatus:()=>Promise<{label:string}>
  startLive:()=>Promise<{ok:boolean;streamStatus?:number;detail:string}>
  endLive:()=>Promise<{ok:boolean;streamStatus?:number;detail:string}>
  now?:()=>number
  setTimer?:(callback:()=>void,ms:number)=>unknown
  clearTimer?:(timer:unknown)=>void
  onChange?:(state:LiveCycleState)=>void
}) {
  const now=deps.now??Date.now
  const setTimer=deps.setTimer??((callback,ms)=>setTimeout(callback,ms))
  const clearTimer=deps.clearTimer??(timer=>clearTimeout(timer as Timer))
  let state:LiveCycleState={phase:'idle',round:0,total:0,stopAfterRound:false,detail:'Siklus belum dijalankan.'}
  let plan:LiveCyclePlan=[]
  let timer:unknown
  let deadline=0
  let generation=0
  let finishing=false
  let cycleSource:LiveCycleSource='tunnel'
  let cycleTunnelUrl=''
  let managedSessionIds=new Set<string>()

  function status():LiveCycleState {
    return {...state,...((state.phase==='scheduled'&&deadline)?{remainingMs:Math.max(0,deadline-now())}:{})}
  }
  const publish=()=>{deps.onChange?.(status());return status()}
  const clear=()=>{if(timer!==undefined) clearTimer(timer);timer=undefined;deadline=0}
  const set=(next:Partial<LiveCycleState>)=>{state={...state,...next};return publish()}
  const isTerminal=()=>state.phase==='idle'||state.phase==='stopped'||state.phase==='completed'||state.phase==='fault'
  const fault=(detail:string)=>{clear();state={...state,phase:'fault',detail,remainingMs:undefined,stopAfterRound:false};publish()}

  function scheduleRound(token:number,index:number,notBefore=0):void {
    if(token!==generation) return
    const round=plan[index]
    const target=parseLocalDateTime(round.startAt)!
    const effectiveTarget=Math.max(target,notBefore)
    const waitMs=effectiveTarget-now()
    if(waitMs<0){fault(`Slot sesi ${index+1} (${round.startAt}) sudah lewat; LIVE tidak dimulai terlambat.`);return}
    deadline=effectiveTarget
    const slotGame=round.gameId??deps.getGame().gameId
    set({phase:'scheduled',round:index+1,total:plan.length,gameId:slotGame,startAt:round.startAt,liveMinutes:round.liveMinutes,
      minimumRestMinutes:round.minimumRestMinutes,remainingMs:waitMs,detail:`Menunggu jam mulai lokal ${round.startAt} untuk LIVE sesi ${index+1}/${plan.length}${slotGame?` (${slotGame})`:''}.`})
    timer=setTimer(()=>{
      timer=undefined;deadline=0
      if(token!==generation) return
      const lateBy=now()-effectiveTarget
      if(lateBy>60_000){fault(`Slot sesi ${index+1} terlewat ${Math.ceil(lateBy/1000)} detik; tidak memulai LIVE.`);return}
      void prepareRound(token,index)
    },waitMs)
  }

  async function prepareRound(token:number,index:number):Promise<void> {
    if(token!==generation) return
    const round=plan[index]
    const currentBefore=deps.getGame()
    const targetGameId=round.gameId??currentBefore.gameId
    set({phase:'preparing_game',round:index+1,total:plan.length,gameId:targetGameId,liveMinutes:round.liveMinutes,
      minimumRestMinutes:round.minimumRestMinutes,remainingMs:undefined,detail:`Menyiapkan game${targetGameId?` ${targetGameId}`:''} untuk slot ${round.startAt}…`})
    let switched=false
    if(round.gameId && currentBefore.gameId && round.gameId!==currentBefore.gameId){
      if(!deps.switchGame || !deps.switchGame(round.gameId)){
        fault(`Gagal beralih ke game ${round.gameId}; LIVE tidak dimulai.`)
        return
      }
      switched=true
    }
    if(!switched && !deps.resetGame()){fault('Reset game gagal; LIVE tidak dimulai.');return}
    const gameAfterReset=deps.getGame()
    managedSessionIds.add(gameAfterReset.sessionId)
    if(!deps.configureGame(round.liveMinutes)){fault('Durasi sesi game gagal diterapkan; LIVE tidak dimulai.');return}
    if(!deps.startGame()){fault('Game gagal dijalankan; LIVE tidak dimulai.');return}
    const game=deps.getGame()
    if(game.status!=='running'||game.livePhase!=='open'){fault('Game belum terverifikasi running/open; LIVE tidak dimulai.');return}
    if(cycleSource==='local-https'){
      const local=deps.getLocalHttps?.()
      if(!local?.enabled){fault('HTTPS lokal tidak aktif; LIVE tidak dimulai.');return}
    } else {
      const tunnel=deps.getTunnel()
      if(tunnel.status!=='ready'||!tunnel.url||tunnel.url!==cycleTunnelUrl){fault('Tunnel berubah atau tidak siap; LIVE tidak dimulai.');return}
    }
    const stream=await deps.getStreamStatus()
    if(token!==generation) return
    if(stream.label!=='offline'){fault(`Status LIVE harus offline sebelum start (terbaca: ${stream.label}).`);return}
    const started=await deps.startLive()
    if(token!==generation){
      if(started.ok){try{await deps.endLive()}catch{}}
      return
    }
    if(!started.ok||started.streamStatus!==2){fault(started.detail||'Start LIVE tidak terverifikasi; loop berhenti.');return}
    const verified=await deps.getStreamStatus()
    if(token!==generation) return
    if(verified.label!=='live'){fault(`LIVE setelah start tidak terverifikasi (terbaca: ${verified.label}); tidak akan mencoba toggle lagi.`);return}
    set({phase:'live',gameId:game.gameId??targetGameId,detail:`LIVE sesi ${index+1}/${plan.length}${targetGameId?` (${targetGameId})`:''} terverifikasi aktif; game mengatur ${round.liveMinutes} menit dan animasi closing.`})
  }

  async function finishRound(token:number):Promise<void> {
    if(token!==generation||finishing||state.phase==='ending') return
    finishing=true
    set({phase:'ending',detail:`Mengakhiri LIVE sesi ${state.round}/${state.total}; verifikasi status offline…`})
    try {
      const ended=await deps.endLive()
      if(token!==generation) return
      if(!ended.ok||ended.streamStatus!==0){fault(ended.detail||'End LIVE belum terverifikasi; loop tidak melanjutkan.');return}
      const verified=await deps.getStreamStatus()
      if(token!==generation) return
      if(verified.label!=='offline'){fault(`Status offline setelah End LIVE tidak terverifikasi (${verified.label}); loop berhenti.`);return}
      if(state.stopAfterRound){set({phase:'stopped',remainingMs:undefined,detail:'Loop dihentikan setelah sesi aktif berakhir; LIVE sudah offline.'});return}
      if(state.round>=plan.length){set({phase:'completed',remainingMs:undefined,detail:`Semua ${plan.length} sesi LIVE selesai; tetap offline.`});return}
      const nextIndex=state.round
      const nextStart=parseLocalDateTime(plan[nextIndex].startAt)!
      const earliest=now()+plan[state.round-1].minimumRestMinutes*60_000
      if(earliest>nextStart+60_000){fault(`Slot LIVE sesi ${nextIndex+1} terlewat atau jeda minimum ${plan[state.round-1].minimumRestMinutes} menit belum terpenuhi; tidak memulai ulang.`);return}
      scheduleRound(token,nextIndex,earliest)
    } catch {
      fault('End LIVE gagal; tidak akan ada restart otomatis. Periksa status Studio secara manual.')
    } finally {finishing=false}
  }

  async function arm(nextPlan:LiveCyclePlan,options?:{source?:LiveCycleSource}):Promise<LiveCycleState> {
    if(!isTerminal()) return set({detail:'Siklus sedang berjalan; hentikan siklus sebelum mengganti jadwal.'})
    const source:LiveCycleSource=options?.source==='local-https'?'local-https':'tunnel'
    if(!isValidLiveCyclePlan(nextPlan)) return set({phase:'fault',source,detail:'Plan tidak valid: pilih 2–12 slot berurutan, durasi LIVE 1–720 menit, jeda minimum 1–720 menit, total LIVE maksimal 24 jam.'})
    if(deps.hasGame){
      const invalidRound=nextPlan.find(r=>r.gameId!==undefined && !deps.hasGame!(r.gameId))
      if(invalidRound) return set({phase:'fault',source,detail:`Arm ditolak: gameId '${invalidRound.gameId}' tidak terdaftar di registry.`})
    }
    clear();generation++;finishing=false;plan=nextPlan.map(round=>({...round}));managedSessionIds=new Set()
    cycleSource=source
    cycleTunnelUrl=''
    const firstTarget=parseLocalDateTime(plan[0].startAt)!
    const latestTarget=parseLocalDateTime(plan.at(-1)!.startAt)!
    if(firstTarget<=now()) return set({phase:'fault',source,round:0,total:plan.length,stopAfterRound:false,detail:'Slot pertama harus berada di masa depan menurut jam lokal komputer.'})
    if(latestTarget>now()+7*24*60*60_000) return set({phase:'fault',source,round:0,total:plan.length,stopAfterRound:false,detail:'Jadwal dibatasi paling jauh 7 hari agar loop tetap finite dan mudah diawasi.'})
    const stream=await deps.getStreamStatus()
    if(stream.label!=='offline') return set({phase:'fault',source,round:0,total:plan.length,stopAfterRound:false,detail:`Arm ditolak: status LIVE harus offline (terbaca: ${stream.label}).`})
    if(source==='local-https'){
      const local=deps.getLocalHttps?.()
      if(!local?.enabled) return set({phase:'fault',source,round:0,total:plan.length,stopAfterRound:false,detail:'Arm ditolak: HTTPS lokal belum aktif (jalankan npm run setup:https).'})
    } else {
      const tunnel=deps.getTunnel()
      if(tunnel.status!=='ready'||!tunnel.url) return set({phase:'fault',source,round:0,total:plan.length,stopAfterRound:false,detail:'Arm ditolak: tunnel /game belum ready.'})
      cycleTunnelUrl=tunnel.url
    }
    state={...state,source}
    scheduleRound(generation,0)
    return status()
  }

  function observe(game:LiveCycleGame):void {
    if(state.phase==='live'){
      if(!managedSessionIds.has(game.sessionId)){fault('Sesi game berubah saat LIVE; loop fail-closed dan tidak melanjutkan.');return}
      if(game.status!=='running'){fault(`Game tidak running selama LIVE (${game.status}); loop fail-closed.`);return}
      if(game.livePhase==='closing') set({phase:'closing',detail:`Game menampilkan animasi closing sesi ${state.round}/${state.total}; LIVE diakhiri setelah game closed.`})
      else if(game.livePhase==='closed') void finishRound(generation)
    } else if(state.phase==='closing') {
      if(game.status!=='running'&&game.livePhase!=='closed'){fault('Game berhenti sebelum fase closing selesai; loop dibatalkan.');return}
      if(game.livePhase==='closed') void finishRound(generation)
    }
  }

  function stop():LiveCycleState {
    if(state.phase==='scheduled'||state.phase==='preparing_game'){
      generation++;clear();state={...state,phase:'stopped',remainingMs:undefined,stopAfterRound:false,detail:'Jadwal dihentikan; LIVE tetap offline dan tidak ada start berikutnya.'};return publish()
    }
    if(state.phase==='live'||state.phase==='closing'||state.phase==='ending') return set({stopAfterRound:true,detail:'Loop akan berhenti setelah LIVE aktif ditutup dengan aman; tidak ada sesi berikutnya.'})
    if(state.phase==='idle'||state.phase==='completed'||state.phase==='fault') return set({phase:'stopped',remainingMs:undefined,stopAfterRound:false,detail:'Loop dihentikan.'})
    return status()
  }

  return {arm,observe,stop,status,isActive:()=>!isTerminal(),ownsSession:(id:string)=>managedSessionIds.has(id)}
}
