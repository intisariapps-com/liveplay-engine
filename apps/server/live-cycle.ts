import {isValidLowViewerPolicy, type LowViewerPolicy, type WatchdogStatus} from './viewer-watchdog.ts'

export type LiveCycleScheduleMode = 'fixed-clock' | 'rest-interval'
export type LiveCycleOperatingWindow = {
  enabled: boolean
  openTime: string
  closeTime: string
  outsideAction: 'stop' | 'wait-open'
}
export type LiveCycleRound = {
  startAt?: string
  liveMinutes: number
  minimumRestMinutes: number
  gameId?: string
  returnToHubGameId?: string
}
export type LiveCyclePlan = readonly LiveCycleRound[]
export type LiveCyclePhase = 'idle'|'waiting_offline'|'scheduled'|'preparing_game'|'live'|'closing'|'ending'|'stopped'|'completed'|'fault'
export type LiveCycleSource = 'tunnel'|'local-https'
export type LiveCycleExecutionMode = 'live-studio' | 'simulator'
export type LiveCycleArmOptions = {
  source?: LiveCycleSource
  scheduleMode?: LiveCycleScheduleMode
  startImmediately?: boolean
  operatingWindow?: LiveCycleOperatingWindow
  lowViewerPolicy?: LowViewerPolicy
  executionMode?: LiveCycleExecutionMode
}
export type SavedLiveCycleConfig = {
  plan: LiveCyclePlan
  source: LiveCycleSource
  scheduleMode: LiveCycleScheduleMode
  startImmediately: boolean
  executionMode: LiveCycleExecutionMode
  operatingWindow?: LiveCycleOperatingWindow
  lowViewerPolicy?: LowViewerPolicy
  savedAt: string
}
export type LiveCycleState = {
  phase: LiveCyclePhase
  round: number
  total: number
  gameId?: string
  source?: LiveCycleSource
  scheduleMode?: LiveCycleScheduleMode
  executionMode?: LiveCycleExecutionMode
  startAt?: string
  liveMinutes?: number
  minimumRestMinutes?: number
  remainingMs?: number
  stopAfterRound: boolean
  operatingWindow?: LiveCycleOperatingWindow
  lowViewerPolicy?: LowViewerPolicy
  watchdog?: WatchdogStatus
  detail: string
}
export type LiveCycleGame = {status:'ready'|'running'|'paused'|'destroyed';sessionId:string;livePhase?:'open'|'closing'|'closed';gameId?:string}
type Timer = ReturnType<typeof setTimeout>
const GAME_ID_RE = /^[a-z0-9-]+$/
const CLOCK_HM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/
const IMMEDIATE_START_DELAY_MS = 5_000
const OFFLINE_POLL_MS = 3_000
const OFFLINE_CONFIRMATIONS = 2
const MAX_WAIT_OFFLINE_MS = 7 * 24 * 60 * 60_000

function parseLocalDateTime(value:string):number|undefined {
  if(!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(value)) return undefined
  const [date,time]=value.split('T')
  const [year,month,day]=date.split('-').map(Number)
  const [hour,minute]=time.split(':').map(Number)
  const parsed=new Date(year,month-1,day,hour,minute,0,0)
  if(parsed.getFullYear()!==year||parsed.getMonth()!==month-1||parsed.getDate()!==day||parsed.getHours()!==hour||parsed.getMinutes()!==minute) return undefined
  return parsed.getTime()
}

function formatLocalDateTime(ms:number):string {
  const d=new Date(ms)
  const pad=(n:number)=>String(n).padStart(2,'0')
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`
}

function parseClockMinutes(hm:string):number|undefined {
  const m=CLOCK_HM_RE.exec(hm)
  if(!m) return undefined
  return Number(m[1])*60+Number(m[2])
}

export function isValidOperatingWindow(value:unknown):value is LiveCycleOperatingWindow {
  if(!value||typeof value!=='object'||Array.isArray(value)) return false
  const w=value as Record<string,unknown>
  if(typeof w.enabled!=='boolean') return false
  if(typeof w.openTime!=='string'||typeof w.closeTime!=='string') return false
  const open=parseClockMinutes(w.openTime)
  const close=parseClockMinutes(w.closeTime)
  if(open===undefined||close===undefined) return false
  if(w.enabled && open===close) return false
  if(w.outsideAction!=='stop' && w.outsideAction!=='wait-open') return false
  return true
}

export function applyOperatingWindow(targetMs:number,win?:LiveCycleOperatingWindow):{allowed:boolean;adjustedMs:number} {
  if(!win?.enabled) return {allowed:true,adjustedMs:targetMs}
  const openMin=parseClockMinutes(win.openTime)!
  const closeMin=parseClockMinutes(win.closeTime)!
  const d=new Date(targetMs)
  const curMin=d.getHours()*60+d.getMinutes()
  const inside=openMin<closeMin
    ? (curMin>=openMin && curMin<closeMin)
    : (curMin>=openMin || curMin<closeMin)
  if(inside) return {allowed:true,adjustedMs:targetMs}
  if(win.outsideAction==='stop') return {allowed:false,adjustedMs:targetMs}

  const next=new Date(targetMs)
  next.setSeconds(0,0)
  next.setHours(Math.floor(openMin/60),openMin%60,0,0)
  if(next.getTime()<=targetMs) next.setDate(next.getDate()+1)
  return {allowed:true,adjustedMs:next.getTime()}
}

export function isValidLiveCyclePlan(
  value:unknown,
  options?:{scheduleMode?:LiveCycleScheduleMode;startImmediately?:boolean}
):value is LiveCyclePlan {
  const mode:LiveCycleScheduleMode=options?.scheduleMode==='rest-interval'?'rest-interval':'fixed-clock'
  const minRounds=mode==='rest-interval'?1:2
  if(!Array.isArray(value)||value.length<minRounds||value.length>12) return false
  let totalLiveMinutes=0
  let previousStart=0
  let previousLive=0
  let previousRest=0
  for(let i=0;i<value.length;i++){
    const item=value[i]
    if(!item||typeof item!=='object'||Array.isArray(item)) return false
    const round=item as LiveCycleRound
    if(round.gameId!==undefined && (typeof round.gameId!=='string' || !GAME_ID_RE.test(round.gameId))) return false
    if(!Number.isInteger(round.liveMinutes)||round.liveMinutes<1||round.liveMinutes>720||
      !Number.isInteger(round.minimumRestMinutes)||round.minimumRestMinutes<1||round.minimumRestMinutes>1440) return false
    if(mode==='fixed-clock'){
      const startAt=typeof round.startAt==='string'?parseLocalDateTime(round.startAt):undefined
      if(startAt===undefined) return false
      if(previousStart && startAt<previousStart+previousLive*60_000+previousRest*60_000) return false
      previousStart=startAt
      previousLive=round.liveMinutes
      previousRest=round.minimumRestMinutes
    } else if(i===0 && !options?.startImmediately) {
      const startAt=typeof round.startAt==='string'?parseLocalDateTime(round.startAt):undefined
      if(startAt===undefined) return false
    } else if(round.startAt!==undefined && round.startAt!=='') {
      if(typeof round.startAt!=='string' || parseLocalDateTime(round.startAt)===undefined) return false
    }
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
  onLiveStarted?:(sessionId:string,round:LiveCycleRound,policy?:LowViewerPolicy)=>void
  onLiveEnded?:(sessionId:string)=>void
  getWatchdogStatus?:()=>WatchdogStatus|undefined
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
  let waitingOfflineExpiresAt=0
  let offlineConfirmations=0
  let generation=0
  let finishing=false
  let cycleSource:LiveCycleSource='tunnel'
  let cycleMode:LiveCycleScheduleMode='fixed-clock'
  let cycleExecutionMode:LiveCycleExecutionMode='live-studio'
  let cycleStartImmediately=false
  let cycleOperatingWindow:LiveCycleOperatingWindow|undefined
  let cycleLowViewerPolicy:LowViewerPolicy|undefined
  let cycleTunnelUrl=''
  let managedSessionIds=new Set<string>()
  let activeSessionId=''
  let lowViewerEndedSessionId=''
  let liveEndAt=0

  function status():LiveCycleState {
    const watchdog=deps.getWatchdogStatus?.()
    return {
      ...state,
      ...((state.phase==='scheduled'&&deadline)?{remainingMs:Math.max(0,deadline-now())}:{}),
      ...(watchdog?{watchdog}:{})
    }
  }
  const publish=()=>{deps.onChange?.(status());return status()}
  const clear=()=>{if(timer!==undefined) clearTimer(timer);timer=undefined;deadline=0}
  const set=(next:Partial<LiveCycleState>)=>{state={...state,...next};return publish()}
  const isTerminal=()=>state.phase==='idle'||state.phase==='stopped'||state.phase==='completed'||state.phase==='fault'
  const fault=(detail:string)=>{
    clear()
    if(activeSessionId){deps.onLiveEnded?.(activeSessionId);activeSessionId=''}
    state={...state,phase:'fault',detail,remainingMs:undefined,stopAfterRound:false}
    publish()
  }

  function scheduleRound(token:number,index:number,notBefore=0):void {
    if(token!==generation) return
    const round=plan[index]
    let effectiveTarget:number
    if(cycleMode==='rest-interval'){
      if(index===0){
        effectiveTarget=cycleStartImmediately
          ? now()+IMMEDIATE_START_DELAY_MS
          : parseLocalDateTime(round.startAt!)!
      } else {
        effectiveTarget=Math.max(now(),notBefore)
      }
      const winCheck=applyOperatingWindow(effectiveTarget,cycleOperatingWindow)
      if(!winCheck.allowed){
        clear()
        set({phase:'completed',remainingMs:undefined,detail:`Di luar jam operasional (${cycleOperatingWindow!.openTime}–${cycleOperatingWindow!.closeTime}); siklus berhenti aman.`})
        return
      }
      effectiveTarget=winCheck.adjustedMs
      if(effectiveTarget>now()+7*24*60*60_000){
        fault('Jadwal berikutnya melewati batas horizon 7 hari; siklus berhenti aman.')
        return
      }
    } else {
      const target=parseLocalDateTime(round.startAt!)!
      effectiveTarget=Math.max(target,notBefore)
    }
    let waitMs=effectiveTarget-now()
    if(waitMs<0){
      if(-waitMs>60_000){fault(`Slot sesi ${index+1} (${round.startAt ?? formatLocalDateTime(effectiveTarget)}) sudah lewat; LIVE tidak dimulai terlambat.`);return}
      effectiveTarget=now()
      waitMs=0
    }
    deadline=effectiveTarget
    const slotGame=round.gameId??deps.getGame().gameId
    const displayStartAt=cycleMode==='rest-interval' ? formatLocalDateTime(effectiveTarget) : round.startAt!
    set({
      phase:'scheduled',
      round:index+1,
      total:plan.length,
      gameId:slotGame,
      scheduleMode:cycleMode,
      startAt:displayStartAt,
      liveMinutes:round.liveMinutes,
      minimumRestMinutes:round.minimumRestMinutes,
      remainingMs:waitMs,
      detail:cycleMode==='rest-interval'
        ? `Mode jeda: menunggu mulai sesi ${index+1}/${plan.length} (${displayStartAt})${slotGame?` (${slotGame})`:''}.`
        : `Menunggu jam mulai lokal ${displayStartAt} untuk LIVE sesi ${index+1}/${plan.length}${slotGame?` (${slotGame})`:''}.`
    })
    timer=setTimer(()=>{
      timer=undefined;deadline=0
      if(token!==generation) return
      const lateBy=now()-effectiveTarget
      if(lateBy>60_000){fault(`Slot sesi ${index+1} terlewat ${Math.ceil(lateBy/1000)} detik; tidak memulai LIVE.`);return}
      void prepareRound(token,index)
    },waitMs)
  }

  function waitForOffline(token:number):void {
    if(token!==generation||state.phase!=='waiting_offline') return
    if(now()>=waitingOfflineExpiresAt){fault('Waktu tunggu LIVE berakhir setelah 7 hari; jadwal tidak dimulai.');return}
    timer=setTimer(()=>{timer=undefined;void checkQueuedOffline(token)},OFFLINE_POLL_MS)
  }

  async function checkQueuedOffline(token:number):Promise<void> {
    if(token!==generation||state.phase!=='waiting_offline') return
    if(now()>=waitingOfflineExpiresAt){fault('Waktu tunggu LIVE berakhir setelah 7 hari; jadwal tidak dimulai.');return}
    try {
      const stream=await deps.getStreamStatus()
      if(token!==generation||state.phase!=='waiting_offline') return
      if(stream.label==='offline') offlineConfirmations++
      else if(stream.label==='live') offlineConfirmations=0
      else {fault(`Antrean dibatalkan: status LIVE tidak pasti (terbaca: ${stream.label}).`);return}
      if(offlineConfirmations>=OFFLINE_CONFIRMATIONS){
        waitingOfflineExpiresAt=0
        offlineConfirmations=0
        scheduleRound(token,0)
        return
      }
      set({detail:'LIVE terdeteksi selesai; memastikan status offline…'})
      waitForOffline(token)
    } catch {fault('Gagal membaca status LIVE saat menunggu offline; antrean dibatalkan aman.')}
  }

  async function prepareRound(token:number,index:number):Promise<void> {
    if(token!==generation) return
    const round=plan[index]
    const currentBefore=deps.getGame()
    const targetGameId=round.gameId??currentBefore.gameId
    if(cycleExecutionMode!=='simulator'){
      const stream=await deps.getStreamStatus()
      if(token!==generation) return
      if(stream.label!=='offline'){fault(`Status LIVE harus offline sebelum menyiapkan game (terbaca: ${stream.label}); game tidak diubah.`);return}
      if(cycleSource==='local-https'){
        const local=deps.getLocalHttps?.()
        if(!local?.enabled){fault('HTTPS lokal tidak aktif; game tidak diubah dan LIVE tidak dimulai.');return}
      } else {
        const tunnel=deps.getTunnel()
        if(tunnel.status!=='ready'||!tunnel.url||tunnel.url!==cycleTunnelUrl){fault('Tunnel berubah atau tidak siap; game tidak diubah dan LIVE tidak dimulai.');return}
      }
    }
    set({phase:'preparing_game',round:index+1,total:plan.length,gameId:targetGameId,liveMinutes:round.liveMinutes,
      minimumRestMinutes:round.minimumRestMinutes,remainingMs:undefined,detail:`Menyiapkan game${targetGameId?` ${targetGameId}`:''} untuk sesi ${index+1}/${plan.length}…`})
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
    if(cycleExecutionMode==='simulator'){
      activeSessionId=game.sessionId
      lowViewerEndedSessionId=''
      liveEndAt=now()+round.liveMinutes*60_000
      deps.onLiveStarted?.(game.sessionId,round,cycleLowViewerPolicy)
      set({phase:'live',gameId:game.gameId??targetGameId,executionMode:'simulator',detail:`🧪 [Simulator] Sesi ${index+1}/${plan.length}${targetGameId?` (${targetGameId})`:''} aktif; durasi ${round.liveMinutes} menit${cycleLowViewerPolicy?.enabled?' · Auto End sepi ON':''}.`})
      return
    }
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
    activeSessionId=game.sessionId
    lowViewerEndedSessionId=''
    liveEndAt=now()+round.liveMinutes*60_000
    deps.onLiveStarted?.(game.sessionId,round,cycleLowViewerPolicy)
    set({phase:'live',gameId:game.gameId??targetGameId,detail:`LIVE sesi ${index+1}/${plan.length}${targetGameId?` (${targetGameId})`:''} terverifikasi aktif; durasi ${round.liveMinutes} menit${cycleLowViewerPolicy?.enabled?' · Auto End sepi ON':''}.`})
  }

  async function finishRound(token:number):Promise<void> {
    if(token!==generation||finishing||state.phase==='ending') return
    finishing=true
    const endedSessionId=activeSessionId
    const endedByLowViewers=Boolean(endedSessionId && lowViewerEndedSessionId===endedSessionId)
    if(endedSessionId){deps.onLiveEnded?.(endedSessionId);activeSessionId=''}
    set({phase:'ending',detail:cycleExecutionMode==='simulator'
      ? `🧪 [Simulator] Mengakhiri sesi ${state.round}/${state.total}…`
      : `Mengakhiri LIVE sesi ${state.round}/${state.total}; verifikasi status offline…`})
    try {
      if(cycleExecutionMode!=='simulator'){
        const ended=await deps.endLive()
        if(token!==generation) return
        if(!ended.ok||ended.streamStatus!==0){fault(ended.detail||'End LIVE belum terverifikasi; loop tidak melanjutkan.');return}
        const verified=await deps.getStreamStatus()
        if(token!==generation) return
        if(verified.label!=='offline'){fault(`Status offline setelah End LIVE tidak terverifikasi (${verified.label}); loop berhenti.`);return}
      }
      if(state.stopAfterRound){set({phase:'stopped',remainingMs:undefined,detail:cycleExecutionMode==='simulator'?'🧪 [Simulator] Loop dihentikan setelah sesi aktif berakhir.':'Loop dihentikan setelah sesi aktif berakhir; LIVE sudah offline.'});return}
      if(endedByLowViewers && cycleLowViewerPolicy?.onEndAction==='stop-cycle'){
        set({phase:'stopped',remainingMs:undefined,detail:cycleExecutionMode==='simulator'?'🧪 [Simulator] Auto End saat sepi: siklus dihentikan.':'Auto End LIVE saat sepi: siklus dihentikan setelah LIVE offline.'})
        return
      }
      if(state.round>=plan.length){set({phase:'completed',remainingMs:undefined,detail:cycleExecutionMode==='simulator'?`🧪 [Simulator] Semua ${plan.length} sesi selesai.`:`Semua ${plan.length} sesi LIVE selesai; tetap offline.`});return}
      const nextIndex=state.round
      if(cycleMode==='rest-interval'){
        const restMin=(endedByLowViewers && cycleLowViewerPolicy?.lowViewerRestMinutes)
          ? cycleLowViewerPolicy.lowViewerRestMinutes
          : plan[state.round-1].minimumRestMinutes
        const earliest=now()+restMin*60_000
        scheduleRound(token,nextIndex,earliest)
        return
      }
      const nextStart=parseLocalDateTime(plan[nextIndex].startAt!)!
      const earliest=now()+plan[state.round-1].minimumRestMinutes*60_000
      if(earliest>nextStart+60_000){fault(`Slot LIVE sesi ${nextIndex+1} terlewat atau jeda minimum ${plan[state.round-1].minimumRestMinutes} menit belum terpenuhi; tidak memulai ulang.`);return}
      scheduleRound(token,nextIndex,earliest)
    } catch {
      fault('End LIVE gagal; tidak akan ada restart otomatis. Periksa status Studio secara manual.')
    } finally {finishing=false}
  }

  async function arm(nextPlan:LiveCyclePlan,options?:LiveCycleArmOptions):Promise<LiveCycleState> {
    if(!isTerminal()) return set({detail:'Siklus sedang berjalan; hentikan siklus sebelum mengganti jadwal.'})
    const source:LiveCycleSource=options?.source==='local-https'?'local-https':'tunnel'
    const scheduleMode:LiveCycleScheduleMode=options?.scheduleMode==='rest-interval'?'rest-interval':'fixed-clock'
    const executionMode:LiveCycleExecutionMode=options?.executionMode==='simulator'?'simulator':'live-studio'
    const startImmediately=scheduleMode==='rest-interval' && options?.startImmediately===true
    if(options?.operatingWindow!==undefined && !isValidOperatingWindow(options.operatingWindow)){
      return set({phase:'fault',source,scheduleMode,detail:'Jam operasional tidak valid: isi format HH:MM dengan jam buka berbeda dari jam tutup.'})
    }
    if(options?.lowViewerPolicy!==undefined && !isValidLowViewerPolicy(options.lowViewerPolicy)){
      return set({phase:'fault',source,scheduleMode,detail:'Pengaturan Auto End LIVE saat sepi tidak valid: pastikan menit Cek 1 < Cek 2 < Cek 3 dan minimal penonton >= 1.'})
    }
    if(!isValidLiveCyclePlan(nextPlan,{scheduleMode,startImmediately})){
      return set({phase:'fault',source,scheduleMode,detail:scheduleMode==='rest-interval'
        ? 'Plan jeda tidak valid: pilih 1–12 sesi, durasi LIVE 1–720 menit, jeda 1–1440 menit (maks 24 jam), total LIVE maksimal 24 jam.'
        : 'Plan tidak valid: pilih 2–12 slot berurutan, durasi LIVE 1–720 menit, jeda minimum 1–1440 menit, total LIVE maksimal 24 jam.'})
    }
    if(deps.hasGame){
      const invalidRound=nextPlan.find(r=>r.gameId!==undefined && !deps.hasGame!(r.gameId))
      if(invalidRound) return set({phase:'fault',source,scheduleMode,detail:`Arm ditolak: gameId '${invalidRound.gameId}' tidak terdaftar di registry.`})
    }
    clear();generation++;finishing=false;plan=nextPlan.map(round=>({...round}));managedSessionIds=new Set()
    activeSessionId='';lowViewerEndedSessionId=''
    cycleSource=source
    cycleMode=scheduleMode
    cycleExecutionMode=executionMode
    cycleStartImmediately=startImmediately
    cycleOperatingWindow=options?.operatingWindow?.enabled ? {...options.operatingWindow} : undefined
    cycleLowViewerPolicy=options?.lowViewerPolicy?.enabled
      ? {...options.lowViewerPolicy,stages:[{...options.lowViewerPolicy.stages[0]},{...options.lowViewerPolicy.stages[1]},{...options.lowViewerPolicy.stages[2]}]}
      : undefined
    cycleTunnelUrl=''

    if(scheduleMode==='fixed-clock'){
      const firstTarget=parseLocalDateTime(plan[0].startAt!)!
      const latestTarget=parseLocalDateTime(plan.at(-1)!.startAt!)!
      if(firstTarget<=now()) return set({phase:'fault',source,scheduleMode,round:0,total:plan.length,stopAfterRound:false,detail:'Slot pertama harus berada di masa depan menurut jam lokal komputer.'})
      if(latestTarget>now()+7*24*60*60_000) return set({phase:'fault',source,scheduleMode,round:0,total:plan.length,stopAfterRound:false,detail:'Jadwal dibatasi paling jauh 7 hari agar loop tetap finite dan mudah diawasi.'})
    } else if(!startImmediately){
      const firstTarget=parseLocalDateTime(plan[0].startAt!)!
      if(firstTarget<=now()) return set({phase:'fault',source,scheduleMode,round:0,total:plan.length,stopAfterRound:false,detail:'Jam mulai sesi pertama harus berada di masa depan menurut jam lokal komputer.'})
      if(firstTarget>now()+7*24*60*60_000) return set({phase:'fault',source,scheduleMode,round:0,total:plan.length,stopAfterRound:false,detail:'Jadwal dibatasi paling jauh 7 hari agar loop tetap finite dan mudah diawasi.'})
    }

    if(executionMode!=='simulator'){
      if(source==='local-https'){
        const local=deps.getLocalHttps?.()
        if(!local?.enabled) return set({phase:'fault',source,scheduleMode,executionMode,round:0,total:plan.length,stopAfterRound:false,detail:'Arm ditolak: HTTPS lokal belum aktif (jalankan npm run setup:https).'})
      } else {
        const tunnel=deps.getTunnel()
        if(tunnel.status!=='ready'||!tunnel.url) return set({phase:'fault',source,scheduleMode,executionMode,round:0,total:plan.length,stopAfterRound:false,detail:'Arm ditolak: tunnel /game belum ready.'})
        cycleTunnelUrl=tunnel.url
      }
      const stream=await deps.getStreamStatus()
      if(stream.label==='live'){
        waitingOfflineExpiresAt=now()+MAX_WAIT_OFFLINE_MS
        offlineConfirmations=0
        set({phase:'waiting_offline',source,scheduleMode,executionMode,round:0,total:plan.length,stopAfterRound:false,
          detail:'Jadwal diantrekan; menunggu siaran LIVE saat ini berakhir. LivePlay tidak mengubah siaran atau game.'})
        waitForOffline(generation)
        return status()
      }
      if(stream.label!=='offline') return set({phase:'fault',source,scheduleMode,executionMode,round:0,total:plan.length,stopAfterRound:false,detail:`Arm ditolak: status LIVE harus offline atau LIVE aktif (terbaca: ${stream.label}).`})
    }
    state={...state,source,scheduleMode,executionMode,operatingWindow:cycleOperatingWindow,lowViewerPolicy:cycleLowViewerPolicy}
    scheduleRound(generation,0)
    return status()
  }

  function markLowViewerEnd(sessionId:string):boolean {
    if(state.phase!=='live'||!activeSessionId||activeSessionId!==sessionId) return false
    lowViewerEndedSessionId=sessionId
    return true
  }

  function notifyHotSwap(newGameId:string,newSessionId:string):{ok:boolean;remainingMs?:number} {
    if(state.phase!=='live') return {ok:false}
    managedSessionIds.add(newSessionId)
    activeSessionId=newSessionId
    const remainingMs=liveEndAt>0?Math.max(10_000,liveEndAt-now()):undefined
    set({gameId:newGameId,detail:`Portal hot-swap ke ${newGameId} aktif pada sesi ${state.round}/${state.total}.`})
    return {ok:true,remainingMs}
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
    if(state.phase==='waiting_offline'||state.phase==='scheduled'||state.phase==='preparing_game'){
      generation++;clear();waitingOfflineExpiresAt=0;offlineConfirmations=0
      state={...state,phase:'stopped',remainingMs:undefined,stopAfterRound:false,
        detail:state.phase==='waiting_offline'?'Antrean dibatalkan; LIVE yang sedang berjalan tidak diubah.':'Jadwal dihentikan; LIVE tetap offline dan tidak ada start berikutnya.'};return publish()
    }
    if(state.phase==='live'||state.phase==='closing'||state.phase==='ending') return set({stopAfterRound:true,detail:'Loop akan berhenti setelah LIVE aktif ditutup dengan aman; tidak ada sesi berikutnya.'})
    if(state.phase==='idle'||state.phase==='completed'||state.phase==='fault') return set({phase:'stopped',remainingMs:undefined,stopAfterRound:false,detail:'Loop dihentikan.'})
    return status()
  }

  return {
    arm,
    observe,
    stop,
    status,
    markLowViewerEnd,
    notifyHotSwap,
    isActive:()=>!isTerminal(),
    ownsSession:(id:string)=>managedSessionIds.has(id)
  }
}
