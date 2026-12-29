import {useCallback, useEffect, useMemo, useRef, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {subscribe, type Snapshot} from '../../packages/client/index.ts'
import {pickRandomOrder, pickRandomViewer, type simulate, type simulateCustomGift} from './simulator.ts'
import {startPreviewRecording, type RecordingHandle} from './recorder.ts'
import {operatorToken, syncOperatorToken} from './access.ts'
import {AccessPanel, CoreSettingsPanel, TunnelPanel, useOperator} from './settings.tsx'
import {
  buildGameMenuEntries,
  EmptyGameWorkspace,
  PanjatPinangWorkspace,
  resolveGameWorkspaceKind,
  WarungBaksoWorkspace
} from './games/registry.tsx'
import type {PanjatSnapshot} from '../../packages/client/panjat-pinang.ts'
import type {TtsAudioStatusDto, TtsEngineChoice} from './config.ts'
import {TtsSetupModal, type AudioApiCall} from './tts-setup-modal.tsx'
import './theme.css'

let token = operatorToken(window)
const previewName = 'liveplay-' + crypto.randomUUID()
const url = location.origin + '/game'
const controls = {
  ready: ['start', 'Mulai'], paused: ['resume', 'Lanjutkan'], running: ['pause', 'Jeda'], destroyed: ['', 'Selesai']
} as const
const messages: Record<string, string> = {
  busy: 'Koki masih bekerja', accepted: 'Diterima', ignored: 'Diabaikan', full: 'Antrean penuh', invalid: 'Data tidak valid',
  active: 'Sudah antre', duplicate: 'Duplikat', stale: 'Sesi berganti', paused: 'Sesi dijeda',
  ready: 'Mulai sesi dahulu', rate: 'Terlalu cepat', denied: 'Periksa tautan operator', failed: 'Gagal dikirim'
}

const LIVE_DURATIONS = [
  [0, 'Tanpa batas'],
  [45, 'Uji 45 detik'],
  [1800, '30 menit'],
  [3600, '1 jam'],
  [7200, '2 jam'],
  [10800, '3 jam']
] as const

type CycleRoundDraft = {startAt:string;liveMinutes:number;minimumRestMinutes:number}
type CycleSource = 'tunnel' | 'local-https'
type CycleStatus = {phase:string;round:number;total:number;source?:CycleSource;startAt?:string;liveMinutes?:number;minimumRestMinutes?:number;remainingMs?:number;stopAfterRound:boolean;detail:string}

function localDateTimeInput(date:Date) {
  const pad=(n:number)=>String(n).padStart(2,'0')
  return `${date.getFullYear()}-${pad(date.getMonth()+1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`
}

function defaultCyclePlan():CycleRoundDraft[] {
  const first=new Date()
  first.setSeconds(0,0)
  first.setHours(first.getHours()+1)
  const second=new Date(first.getTime()+90*60_000)
  return [
    {startAt:localDateTimeInput(first),liveMinutes:60,minimumRestMinutes:30},
    {startAt:localDateTimeInput(second),liveMinutes:60,minimumRestMinutes:60}
  ]
}

function formatDuration(sec: number) {
  const s = Math.max(0, Math.floor(sec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(r)}` : `${pad(m)}:${pad(r)}`
}

function Icon({path}: {path: string}) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={path}/></svg>
}

function request(path: string, body: unknown) {
  return fetch('/api/' + path, {
    method: 'POST', headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + token},
    body: JSON.stringify(body), signal: AbortSignal.timeout(path === 'operator' ? 2800 : path === 'live-studio/status' ? 25000 : path.startsWith('live-studio/') || path === 'live-cycle/arm' || path === 'live-cycle/stop' ? 30000 : 5000)
  })
}

async function refreshToken(): Promise<boolean> {
  const next = await syncOperatorToken(window)
  if (!next) return false
  token = next
  return true
}

async function post(path: string, body: unknown) {
  try {
    let response = await request(path, body)
    if (response.status === 401 && await refreshToken()) {
      response = await request(path, body)
    }
    if (response.status === 429) return 'rate'
    if ([401, 403].includes(response.status)) return 'denied'
    const {result} = await response.json()
    return response.ok ? (messages[result] ? result : 'accepted') : messages[result] ? result : 'failed'
  } catch {
    return 'failed'
  }
}

function Dashboard() {
  const [hasToken, setHasToken] = useState(() => Boolean(token))
  const [syncingToken, setSyncingToken] = useState(() => !token)
  const [connected, connect] = useState(false)
  const [session, update] = useState<Snapshot>()
  const [name, rename] = useState('Budi')
  const [message, write] = useState('bakso 1')
  const [busy, lock] = useState(false)
  const [confirming, confirm] = useState(false)
  const [confirmKill, setConfirmKill] = useState(false)
  const [killStatus, setKillStatus] = useState('')
  const [studioStatus, setStudioStatus] = useState<{available: boolean; label: 'offline' | 'paused' | 'live' | 'unknown'; detail?: string}>()
  const [studioConfirm, setStudioConfirm] = useState<'start' | 'end' | null>(null)
  const [studioBusy, setStudioBusy] = useState(false)
  const [cycleStatus, setCycleStatus] = useState<CycleStatus>()
  const [cycleDraft, setCycleDraft] = useState<CycleRoundDraft[]>([])
  const [cycleSource, setCycleSource] = useState<CycleSource>('tunnel')
  const [cycleModalOpen, setCycleModalOpen] = useState(false)
  const [cycleBusy, setCycleBusy] = useState(false)
  const [cycleStopConfirm, setCycleStopConfirm] = useState(false)
  const [feedback, tell] = useState('')
  const [copiedFlash, setCopiedFlash] = useState(false)
  const [selectedGameId, setSelectedGameId] = useState<string>('')
  const [pendingSwitchGame, setPendingSwitchGame] = useState<{gameId: string; title: string} | null>(null)
  const [tab, setTab] = useState<'main' | 'live' | 'sound' | 'core'>('main')
  const [autoRandom, setAutoRandom] = useState(true)
  const [previewSound, setPreviewSound] = useState(false)
  const [camMode, setCamMode] = useState<'default' | 'iso' | 'closeup' | 'orbit'>('default')
  const [previewVisible, setPreviewVisible] = useState(() => {
    try { return localStorage.getItem('liveplay:preview-visible') !== '0' } catch { return true }
  })
  const [recRemaining, setRecRemaining] = useState<number | null>(null)
  const [recPreparing, setRecPreparing] = useState(false)
  const [recInfo, setRecInfo] = useState<{text: string; downloadUrl?: string} | null>(null)
  const [azureModalOpen, setAzureModalOpen] = useState(false)
  const [liveTtsAudio, setLiveTtsAudio] = useState<TtsAudioStatusDto | undefined>(undefined)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const recRef = useRef<RecordingHandle | null>(null)
  const recAllowed = useRef(false)

  useEffect(() => subscribe(update, connect), [])
  useEffect(() => () => {
    recAllowed.current = false
    recRef.current?.cancel()
  }, [])
  useEffect(() => () => {
    if (recInfo?.downloadUrl) URL.revokeObjectURL(recInfo.downloadUrl)
  }, [recInfo?.downloadUrl])
  useEffect(() => { confirm(false) }, [session?.sessionId])
  useEffect(() => {
    if (!copiedFlash) return
    const timeout = setTimeout(() => setCopiedFlash(false), 3000)
    return () => clearTimeout(timeout)
  }, [copiedFlash])
  useEffect(() => {
    try { localStorage.setItem('liveplay:preview-visible', previewVisible ? '1' : '0') } catch {}
  }, [previewVisible])
  useEffect(() => {
    if (token) { setSyncingToken(false); return }
    let active = true
    void refreshToken().then(ok => {
      if (!active) return
      if (ok) setHasToken(true)
      setSyncingToken(false)
    })
    return () => { active = false }
  }, [])

  const onAuthExpired = useCallback(async () => {
    const ok = await refreshToken()
    if (ok) setHasToken(true)
    return ok
  }, [])

  const {operator, issue, saving, apply, applyLive, controlTunnel, switchGame} = useOperator(request, hasToken, onAuthExpired)
  const refreshStudioStatus = useCallback(async () => {
    try {
      let response = await request('live-studio/status', {})
      if (response.status === 401 && await onAuthExpired()) response = await request('live-studio/status', {})
      const body = await response.json() as {result?: string; liveStudioStatus?: {available?: boolean; label?: string; detail?: string}}
      if (!response.ok || body.result !== 'accepted' || !body.liveStudioStatus) throw new Error('status unavailable')
      const value = body.liveStudioStatus
      const label = value.label === 'offline' || value.label === 'paused' || value.label === 'live' ? value.label : 'unknown'
      setStudioStatus({available: value.available === true, label, detail: value.detail})
    } catch {
      setStudioStatus({available: false, label: 'unknown', detail: 'Status LIVE Studio belum bisa dibaca.'})
    }
  }, [onAuthExpired])
  const refreshCycleStatus = useCallback(async () => {
    try {
      let response=await request('live-cycle/status',{})
      if(response.status===401&&await onAuthExpired()) response=await request('live-cycle/status',{})
      const body=await response.json() as {result?:string;liveCycle?:CycleStatus}
      if(!response.ok||body.result!=='accepted'||!body.liveCycle) throw new Error('cycle status unavailable')
      setCycleStatus(body.liveCycle)
    } catch { setCycleStatus({phase:'fault',round:0,total:0,stopAfterRound:false,detail:'Status loop belum bisa dibaca.'}) }
  },[onAuthExpired])
  const activeServerGameId = operator?.gameId ?? session?.gameId ?? 'warung-bakso'
  const gameMenu = useMemo(() => buildGameMenuEntries(operator?.games), [operator?.games])
  const currentMenuGameId = selectedGameId || activeServerGameId
  const currentMenuEntry = gameMenu.find(g => g.gameId === currentMenuGameId) ?? gameMenu[0]
  const workspaceKind = resolveGameWorkspaceKind(currentMenuEntry.gameId)
  const isEmptySlot = workspaceKind === 'empty'
  const cycleActive=['scheduled','preparing_game','live','closing','ending'].includes(cycleStatus?.phase ?? '')
  useEffect(() => {
    if (!operator || workspaceKind !== 'warung-bakso') return
    void refreshStudioStatus()
    void refreshCycleStatus()
    const timer = setInterval(() => {void refreshStudioStatus();void refreshCycleStatus()}, 3000)
    return () => clearInterval(timer)
  }, [operator?.gameId, workspaceKind, refreshStudioStatus, refreshCycleStatus])

  async function selectGameFromSidebar(entry: (typeof gameMenu)[number]) {
    setPendingSwitchGame(null)
    if (entry.kind === 'empty') {
      setSelectedGameId(entry.gameId)
      return
    }
    if (entry.gameId === activeServerGameId) {
      setSelectedGameId('')
      return
    }
    if (status === 'running') {
      setPendingSwitchGame({gameId: entry.gameId, title: entry.title})
      return
    }
    lock(true)
    const res = await switchGame(entry.gameId, false)
    lock(false)
    if (res === 'busy') {
      setPendingSwitchGame({gameId: entry.gameId, title: entry.title})
      return
    }
    if (res === 'accepted') {
      setSelectedGameId('')
      setTab('main')
      tell(`Beralih ke ${entry.title}`)
    } else {
      tell('Gagal mengganti game aktif.')
    }
  }

  async function confirmSwitchGame() {
    if (!pendingSwitchGame) return
    const target = pendingSwitchGame
    setPendingSwitchGame(null)
    lock(true)
    const res = await switchGame(target.gameId, true)
    lock(false)
    if (res === 'accepted') {
      setSelectedGameId('')
      setTab('main')
      tell(`Beralih ke ${target.title}`)
    } else {
      tell('Gagal mengganti game aktif.')
    }
  }

  const status = session?.status ?? 'ready'
  const [action, title] = controls[status]
  const unavailable = !connected || !session || busy || saving || !operator || Boolean(issue)
  const simulator = operator?.mode === 'simulator'
  const tunnelUrl = operator?.tunnel?.status === 'ready' && operator.tunnel.url ? operator.tunnel.url : ''
  const shareUrl = tunnelUrl || url
  const copyLabel = copiedFlash ? 'URL tersalin' : tunnelUrl ? 'Salin Tunnel' : 'Salin Lokal'
  const externalGameActive = Boolean(
    operator?.displays?.some(d => d.kind === 'game' && (d.status === 'healthy' || d.status === 'waiting'))
  )
  recAllowed.current = simulator && !unavailable

  const customers = session?.state?.customers ?? []
  const realCustomers = customers.filter(c => !(c as {npc?: boolean}).npc && c.source !== 'npc')
  const activeViewerIds = realCustomers.map(c => c.id.toLowerCase())

  useEffect(() => {
    if (!simulator && recRef.current) {
      recRef.current.cancel()
      recRef.current = null
      setRecRemaining(null)
    }
  }, [simulator])

  function rollViewer(currentName = name, currentMsg = message) {
    const exclude = new Set(activeViewerIds)
    if (currentName.trim()) exclude.add(currentName.trim().toLowerCase())
    rename(pickRandomViewer(exclude))
    write(pickRandomOrder(currentMsg))
  }

  function selectCamMode(mode: 'default' | 'iso' | 'closeup' | 'orbit') {
    setCamMode(mode)
    iframeRef.current?.contentWindow?.postMessage({type: 'liveplay:camera-mode', mode}, location.origin)
  }

  function togglePreviewSound() {
    if (!previewVisible) return
    const next = !previewSound
    setPreviewSound(next)
    iframeRef.current?.contentWindow?.postMessage({type: 'liveplay:preview-audio', enabled: next}, location.origin)
  }

  function togglePreviewVisible() {
    const next = !previewVisible
    if (!next) {
      recRef.current?.cancel()
      recRef.current = null
      setRecRemaining(null)
      setPreviewSound(false)
    }
    setPreviewVisible(next)
    try { localStorage.setItem('liveplay:preview-visible', next ? '1' : '0') } catch {}
  }

  async function toggleRecording() {
    if (recRef.current) {
      recRef.current.stop()
      return
    }
    if (!iframeRef.current || !simulator) return
    if (recPreparing) return
    setRecPreparing(true)
    if (recInfo?.downloadUrl) URL.revokeObjectURL(recInfo.downloadUrl)
    setRecInfo({text: 'Menyiapkan rekaman…'})
    const handle = await startPreviewRecording({
      iframe: iframeRef.current,
      maxDurationSec: 20,
      upload: async blob => {
        if (!recAllowed.current) return {ok: false}
        const res = await fetch('/api/recording', {
          method: 'POST',
          headers: {'Content-Type': 'video/webm', Authorization: 'Bearer ' + token},
          body: blob
        })
        if (!res.ok) return {ok: false}
        const json = await res.json() as {result?: string; path?: string}
        return {ok: json.result === 'accepted', path: json.path}
      },
      onTick: sec => setRecRemaining(sec),
      onFinish: ({savedPath, downloadUrl, sizeKb}) => {
        recRef.current = null
        setRecRemaining(null)
        if (!recAllowed.current) { URL.revokeObjectURL(downloadUrl); return }
        setRecInfo({
          text: savedPath ? `✓ (${sizeKb} KB)` : `✓ Siap (${sizeKb} KB)`,
          downloadUrl
        })
      },
      onError: msg => {
        recRef.current = null
        setRecRemaining(null)
        setRecInfo({text: msg})
      }
    })
    setRecPreparing(false)
    if (!recAllowed.current) { handle?.cancel(); setRecRemaining(null); return }
    recRef.current = handle
    if (!handle) setRecRemaining(null)
  }

  const liveSession = session?.state?.liveSession
  const coinStats = session?.state?.coinStats
  const liveDurationSec = operator?.preset?.sessionDurationSec ?? liveSession?.durationSec ?? 0
  const autoKillLiveStudio = Boolean(operator?.preset?.autoKillLiveStudio)
  const sessionStatusLabel = liveSession?.phase === 'closed'
    ? (workspaceKind === 'panjat-pinang' ? 'Arena tutup' : 'Warung tutup')
    : liveSession?.phase === 'closing'
      ? `Menutup (${liveSession.remainingSec}d)`
      : {ready: 'Siap', paused: 'Dijeda', running: 'Berjalan', destroyed: 'Selesai'}[status]

  async function updateSessionControl(patch: {sessionDurationSec?: number; autoKillLiveStudio?: boolean}) {
    if (!operator) return
    const p = operator.preset
    const nextDur = patch.sessionDurationSec ?? (p.sessionDurationSec ?? 0)
    const nextKill = patch.autoKillLiveStudio ?? Boolean(p.autoKillLiveStudio)
    const note = workspaceKind === 'panjat-pinang'
      ? await applyLive({
          sessionDurationSec: nextDur,
          autoKillLiveStudio: nextKill
        })
      : await applyLive({
          cooldown: p.cooldown,
          npc: Boolean(p.npc),
          npcCount: p.npcCount ?? (p.npc ? 1 : 0),
          maxBowls: p.maxBowls ?? 3,
          autoCleanSec: p.autoCleanSec ?? 5,
          tts: Boolean(p.tts),
          ttsEngine: p.ttsEngine ?? 'neural-edge',
          queueS08: Boolean(p.queueS08),
          sessionDurationSec: nextDur,
          autoKillLiveStudio: nextKill
        })
    tell(note)
  }

  const resolvedTtsAudio = liveTtsAudio ?? operator?.ttsAudio
  useEffect(() => {
    if (operator?.ttsAudio) setLiveTtsAudio(operator.ttsAudio)
  }, [operator?.ttsAudio])

  const callAudioApi: AudioApiCall = useCallback(async (path, body) => {
    const exec = () => fetch('/api/' + path, {
      method: 'POST',
      headers: {'Content-Type': 'application/json', Authorization: 'Bearer ' + token},
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(15000)
    })
    try {
      let response = await exec()
      if (response.status === 401 && await refreshToken()) {
        response = await exec()
      }
      const data = await response.json().catch(() => ({})) as {
        result?: string
        message?: string
        ttsAudio?: TtsAudioStatusDto
        test?: {ok: boolean; voicesCount: number; sampleBytes: number; latencyMs: number; error?: string}
        clips?: {id: string; url: string; role: string; label: string; text: string}[]
      }
      if (data.ttsAudio) setLiveTtsAudio(data.ttsAudio)
      return {
        ok: response.ok && data.result === 'accepted',
        message: data.message,
        ttsAudio: data.ttsAudio,
        test: data.test,
        clips: data.clips
      }
    } catch {
      return {ok: false, message: 'Gagal menghubungi server lokal (timeout/jaringan).'}
    }
  }, [])

  async function switchTtsEngine(nextEngine: TtsEngineChoice) {
    if (!operator) return
    const p = operator.preset
    const note = workspaceKind === 'panjat-pinang'
      ? await applyLive({tts: p.tts ?? true, ttsEngine: nextEngine})
      : await applyLive({
          cooldown: p.cooldown,
          npc: Boolean(p.npc),
          npcCount: p.npcCount ?? (p.npc ? 1 : 0),
          maxBowls: p.maxBowls ?? 3,
          autoCleanSec: p.autoCleanSec ?? 5,
          tts: Boolean(p.tts),
          ttsEngine: nextEngine,
          queueS08: Boolean(p.queueS08)
        })
    tell(note)
  }

  async function controlLiveStudio(action: 'start' | 'end') {
    setStudioBusy(true)
    try {
      const route = action === 'end' ? 'live-studio/end' : 'live-studio/start'
      let response = await request(route, {confirm: true})
      if (response.status === 401 && await onAuthExpired()) response = await request(route, {confirm: true})
      const body = await response.json() as {result?: string; message?: string; liveStudio?: {detail?: string}}
      setStudioConfirm(null)
      setKillStatus(body.liveStudio?.detail ?? body.message ?? (response.ok ? 'Permintaan selesai.' : 'Permintaan LIVE Studio gagal.'))
      await refreshStudioStatus()
    } catch {
      setKillStatus('Gagal menghubungi server lokal; periksa status sebelum mencoba lagi.')
    } finally {
      setStudioBusy(false)
    }
  }

  function openCyclePlanner() {
    setCycleDraft(defaultCyclePlan())
    setCycleSource(operator?.localHttpsEnabled ? 'local-https' : 'tunnel')
    setCycleModalOpen(true)
  }

  function resizeCyclePlan(count:number) {
    setCycleDraft(current=>{
      const next=current.slice(0,count)
      while(next.length<count){
        const previous=next.at(-1)!
        const previousAt=new Date(previous.startAt).getTime()
        const nextAt=new Date(previousAt+(previous.liveMinutes+previous.minimumRestMinutes)*60_000)
        next.push({startAt:localDateTimeInput(nextAt),liveMinutes:60,minimumRestMinutes:60})
      }
      return next
    })
  }

  async function armLiveCycle() {
    if(cycleBusy) return
    setCycleBusy(true)
    try {
      let response=await request('live-cycle/arm',{confirm:true,plan:cycleDraft,source:cycleSource})
      if(response.status===401&&await onAuthExpired()) response=await request('live-cycle/arm',{confirm:true,plan:cycleDraft,source:cycleSource})
      const body=await response.json() as {liveCycle?:CycleStatus;message?:string}
      if(body.liveCycle) setCycleStatus(body.liveCycle)
      if(!response.ok){
        setKillStatus(body.liveCycle?.detail??body.message??'Jadwal loop ditolak.')
        return
      }
      setCycleModalOpen(false)
      setKillStatus('Jadwal disimpan; loop menunggu slot jam lokal yang dipilih.')
    } catch {setKillStatus('Gagal menghubungi server lokal; jadwal tidak dipastikan aktif.')}
    finally {setCycleBusy(false)}
  }

  async function stopLiveCycle() {
    if(cycleBusy) return
    setCycleBusy(true)
    try {
      let response=await request('live-cycle/stop',{confirm:true})
      if(response.status===401&&await onAuthExpired()) response=await request('live-cycle/stop',{confirm:true})
      const body=await response.json() as {liveCycle?:CycleStatus}
      if(body.liveCycle) setCycleStatus(body.liveCycle)
      setKillStatus(body.liveCycle?.detail??(response.ok?'Perintah hentikan loop dikirim.':'Gagal menghentikan loop.'))
      setCycleStopConfirm(false)
    } catch {setKillStatus('Gagal menghubungi server lokal; periksa status loop.')}
    finally {setCycleBusy(false)}
  }

  async function stopLiveStudioNow() {
    lock(true)
    try {
      const response = await request('live-studio/stop', {confirm: true})
      const body = await response.json() as {liveStudio?: {detail?: string}}
      setConfirmKill(false)
      setKillStatus(body.liveStudio?.detail ?? (response.ok ? 'Perintah penutupan aplikasi dikirim.' : 'Gagal menutup LIVE Studio.'))
    } catch {
      setKillStatus('Gagal menghubungi server lokal.')
    } finally {
      lock(false)
    }
  }

  async function change(act: string) {
    lock(true)
    const outcome = await post('session/' + act, {})
    confirm(false)
    tell(outcome === 'accepted' ? '' : messages[outcome])
    lock(false)
  }

  async function send(events: (ReturnType<typeof simulate> | ReturnType<typeof simulateCustomGift>)[], rotateViewer = true) {
    if (!simulator || unavailable || status !== 'running') return
    lock(true)
    const replies = await Promise.all(events.map(event => post('simulate', {sessionId: session.sessionId, event})))
    const count = replies.filter(x => x === 'accepted').length
    const failure = replies.find(x => x !== 'accepted')
    tell(events.length === 1 ? messages[replies[0]] : count + ' dari ' + events.length + ' diterima' + (failure ? ' · ' + messages[failure] : ''))
    if (autoRandom && rotateViewer) {
      const exclude = new Set(activeViewerIds)
      for (const ev of events) exclude.add(ev.user.id.toLowerCase())
      rename(pickRandomViewer(exclude))
      write(pickRandomOrder(message))
    }
    lock(false)
  }

  return <div className="app-shell">
    <header><nav>
      <strong><i><Icon path="M8 6v12l10-6z"/></i>LivePlay<small>{operator?.engineVersion ? 'v' + operator.engineVersion : 'v0.9.0-beta.7.5'}</small></strong>
      <div className="nav-game-badge">
        <span className="kicker-inline">{
          operator?.mode === 'tikfinity' ? 'TIKFINITY · ' + ({
            connecting: 'Menghubungkan', connected: 'Terhubung', retrying: 'Mencoba kembali', stopped: 'Terhenti'
          })[operator.connection] : 'SIMULATOR'
        }</span>
        <b>{currentMenuEntry.title}</b>
        {currentMenuEntry.version && <small className="nav-ver-pill">v{currentMenuEntry.version}</small>}
      </div>
      <div className="nav-pills">
        {operator?.tunnel?.status === 'ready' && <span className="status-pill ok">Tunnel aktif</span>}
        {operator?.tunnel?.status === 'connecting' && <span className="status-pill warn">Tunnel…</span>}
        {externalGameActive && <span className="status-pill ok">LIVE Studio aktif</span>}
        <div className={'connection ' + (connected ? 'online' : '')}><b/>{connected ? 'Server terhubung' : 'Menghubungkan…'}</div>
      </div>
    </nav></header>

    <main>
      <nav className="sidebar-nav" aria-label="Navigasi katalog game & menu">
        <div className="sb-section">
          <div className="sb-title">Katalog Game</div>
          <div className="sb-list">
            {gameMenu.map(entry => (
              <button
                key={entry.gameId}
                type="button"
                className={currentMenuEntry.gameId === entry.gameId ? 'sb-item active' : 'sb-item'}
                aria-current={currentMenuEntry.gameId === entry.gameId ? 'page' : undefined}
                onClick={() => void selectGameFromSidebar(entry)}
              >
                <span className="sb-ico">{entry.icon}</span>
                <span className="sb-text">{entry.title}</span>
                {entry.version && <small className="gs-pill">v{entry.version}</small>}
                {entry.placeholder && <small className="gs-pill">Kosong</small>}
              </button>
            ))}
          </div>
        </div>

        {!isEmptySlot && (
          <div className="sb-section" role="tablist" aria-label="Menu dashboard">
            <div className="sb-title">Menu Game</div>
            <div className="sb-list">
              {([
                ['main', '🎮', 'Utama'],
                ['live', '⚙️', 'Aturan Live'],
                ['sound', '🌦️', 'Suasana'],
                ['core', '🔌', 'Sumber & pengaturan']
              ] as const).map(([key, ico, lbl]) => (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={tab === key}
                  className={tab === key ? 'sb-item active' : 'sb-item'}
                  onClick={() => setTab(key)}
                >
                  <span className="sb-ico">{ico}</span>
                  <span className="sb-text">{lbl}</span>
                </button>
              ))}
            </div>
          </div>
        )}
      </nav>

      <article>
        {isEmptySlot ? (
          <EmptyGameWorkspace title={currentMenuEntry.title} gameId={currentMenuEntry.gameId}/>
        ) : (
          <>
            <section className="session">
              <span>
                <b className={liveSession?.phase === 'closed' ? 'paused' : status}/>
                {sessionStatusLabel}
                {liveSession && liveSession.durationSec > 0 && liveSession.phase !== 'closed' && (
                  <small className="session-clock">⏱ {formatDuration(liveSession.remainingSec)}</small>
                )}
              </span>
              {confirming ? <>
                <button className="primary" onClick={() => change('reset')} disabled={unavailable}>Ya, reset</button>
                <button onClick={() => confirm(false)}>Batal</button>
              </> : <>
                <button className="primary" disabled={unavailable || liveSession?.phase === 'closed'} onClick={() => change(action)}>
                  <Icon path={status === 'running' ? 'M8 5v14M16 5v14' : 'M6 4v16l14-8z'}/>{title}</button>
                {status === 'running' && liveSession?.phase !== 'closed' && (
                  <button type="button" className="close-live-btn" disabled={unavailable} title="Picu animasi tirai tutup 30 detik terakhir" onClick={() => change('close')}>
                    Tutup 30d
                  </button>
                )}
                <button disabled={unavailable} onClick={() => confirm(true)}><Icon path="M3 4v6h6 M3 10a9 9 0 1 1 1 7"/>Reset</button>
              </>}
            </section>

            {pendingSwitchGame && (
              <div role="alert" className="compact-alert" style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px'}}>
                <span>Sesi sedang berjalan. Ganti game aktif ke <strong>{pendingSwitchGame.title}</strong> sekarang?</span>
                <span style={{display: 'flex', gap: '6px'}}>
                  <button type="button" className="primary" disabled={busy} onClick={() => void confirmSwitchGame()}>Ya, Ganti Game</button>
                  <button type="button" onClick={() => setPendingSwitchGame(null)}>Batal</button>
                </span>
              </div>
            )}

            <div className="session-meta-card">
              <div className="schedule-row">
                <label className="dur-inline" htmlFor="live-duration-select">
                  ⏱ Durasi:
                  <select id="live-duration-select" disabled={unavailable || !operator} value={liveDurationSec} onChange={e => void updateSessionControl({sessionDurationSec: Number(e.target.value)})}>
                    {LIVE_DURATIONS.map(([sec, lbl]) => <option key={sec} value={sec}>{lbl}</option>)}
                  </select>
                </label>
                <label className="sim-toggle">
                  <input type="checkbox" disabled={unavailable || !operator} checked={autoKillLiveStudio} onChange={e => void updateSessionControl({autoKillLiveStudio: e.target.checked})}/>
                  <span>{workspaceKind === 'warung-bakso' ? 'Akhiri LIVE saat sesi tutup (Studio tetap terbuka)' : 'Auto-tutup LIVE Studio (+5d)'}</span>
                </label>
                {workspaceKind === 'panjat-pinang' && confirmKill ? (
                  <div className="kill-confirm">
                    <button type="button" className="close-live-btn" disabled={unavailable} onClick={() => void stopLiveStudioNow()}>Ya, matikan</button>
                    <button type="button" onClick={() => setConfirmKill(false)}>Batal</button>
                  </div>
                ) : workspaceKind === 'panjat-pinang' ? (
                  <button type="button" className="kill-manual-btn" disabled={unavailable} onClick={() => setConfirmKill(true)}>
                    Matikan LIVE Studio
                  </button>
                ) : null}
              </div>

              {workspaceKind === 'warung-bakso' && (
                <section className="live-cycle-card" aria-label="Kontrol siaran TikTok LIVE">
                  <div className="live-cycle-heading">
                    <div><strong>Kontrol TikTok LIVE</strong><small>LIVE Studio tetap terbuka saat siaran diakhiri</small></div>
                    <span className={`live-status-pill ${studioStatus?.label ?? 'unknown'}`} role="status">
                      {studioStatus?.label === 'live' ? 'LIVE terdeteksi' : studioStatus?.label === 'offline' ? 'Offline' : studioStatus?.label === 'paused' ? 'Paused' : 'Status tidak diketahui'}
                    </span>
                  </div>
                  <p>{studioStatus?.detail ?? 'Membaca status Stream Deck lokal…'}</p>
                  <div className="live-cycle-actions">
                    {studioStatus?.label === 'offline' && (
                      <button type="button" className="live-start-btn" disabled={unavailable || studioBusy || cycleActive || status !== 'running' || session?.state?.liveSession?.phase === 'closing' || session?.state?.liveSession?.phase === 'closed'} onClick={() => setStudioConfirm('start')}>
                        Mulai LIVE
                      </button>
                    )}
                    {studioStatus?.label === 'live' && (
                      <button type="button" className="live-end-btn" disabled={unavailable || studioBusy || cycleActive} onClick={() => setStudioConfirm('end')}>
                        Akhiri LIVE saja
                      </button>
                    )}
                    <button type="button" className="live-refresh-btn" disabled={studioBusy} onClick={() => void refreshStudioStatus()}>
                      Perbarui status
                    </button>
                    {studioStatus?.label === 'offline' && status !== 'running' && <span role="note">Mulai sesi game terlebih dahulu.</span>}
                    {studioStatus?.label === 'offline' && (session?.state?.liveSession?.phase === 'closing' || session?.state?.liveSession?.phase === 'closed') && <span role="note">Tunggu sesi game yang menutup selesai sebelum memulai LIVE.</span>}
                    {studioStatus?.label === 'paused' && <span role="note">Pulihkan status dari LIVE Studio; tombol toggle otomatis dinonaktifkan.</span>}
                  </div>
                  {studioConfirm && (
                    <div className="live-action-confirm" role="alertdialog" aria-modal="false" aria-label="Konfirmasi tindakan LIVE">
                      <span>{studioConfirm === 'start'
                        ? 'Pastikan Browser Source aktif menampilkan game /game dan audio sudah benar sebelum siaran dimulai.'
                        : 'Siaran akan diakhiri setelah status LIVE terverifikasi. Aplikasi Studio dan tunnel dibiarkan terbuka.'}</span>
                      <div>
                        <button type="button" className={studioConfirm === 'end' ? 'live-end-btn' : 'live-start-btn'} disabled={unavailable || studioBusy} onClick={() => void controlLiveStudio(studioConfirm)}>
                          {studioBusy ? 'Memeriksa…' : studioConfirm === 'start' ? 'Konfirmasi mulai' : 'Konfirmasi akhiri'}
                        </button>
                        <button type="button" disabled={studioBusy} onClick={() => setStudioConfirm(null)}>Batal</button>
                      </div>
                    </div>
                  )}
                  <div className="cycle-control">
                    <div className="cycle-summary">
                      <strong>Siklus LIVE: {!cycleStatus || cycleStatus.phase === 'idle' ? 'OFF' : cycleStatus.phase === 'scheduled' ? 'TERJADWAL' : cycleStatus.phase === 'live' || cycleStatus.phase === 'closing' || cycleStatus.phase === 'ending' ? 'AKTIF' : cycleStatus.phase === 'preparing_game' ? 'MENYIAPKAN' : cycleStatus.phase === 'completed' ? 'SELESAI' : cycleStatus.phase === 'stopped' ? 'DIHENTIKAN' : 'PERLU CEK'}</strong>
                      {cycleActive && <span>Sesi {cycleStatus?.round}/{cycleStatus?.total} · {cycleStatus?.source==='local-https'?'HTTPS lokal':'Tunnel'}{cycleStatus?.startAt ? ` · slot ${cycleStatus.startAt}` : ''}{cycleStatus?.remainingMs!==undefined ? ` · ${formatDuration(Math.ceil(cycleStatus.remainingMs/1000))} menuju slot` : ''}</span>}
                    </div>
                    <p>{cycleStatus?.detail ?? 'Loop tidak aktif. Atur jadwal sesi terbatas dengan jam mulai lokal.'}</p>
                    {cycleActive
                      ? <button type="button" className="cycle-stop-btn" disabled={cycleBusy} onClick={() => setCycleStopConfirm(true)}>Hentikan loop</button>
                      : <button type="button" className="cycle-plan-btn" disabled={cycleBusy || studioStatus?.label==='live' || studioStatus?.label==='paused' || studioStatus?.label==='unknown'} onClick={openCyclePlanner}>Atur jadwal loop…</button>}
                  </div>
                  {cycleStopConfirm && (
                    <div className="cycle-modal-backdrop">
                      <section className="cycle-modal cycle-stop-modal" role="alertdialog" aria-modal="true" aria-label="Konfirmasi hentikan loop">
                        <h3>Hentikan siklus LIVE?</h3>
                        <p>Jika sedang menunggu slot, jadwal dibatalkan dan LIVE tetap offline. Jika LIVE sedang berjalan, game menyelesaikan closing lalu LIVE diakhiri; sesi berikutnya tidak dimulai.</p>
                        <div className="cycle-modal-actions"><button type="button" disabled={cycleBusy} onClick={() => setCycleStopConfirm(false)}>Kembali</button><button type="button" className="cycle-stop-btn" disabled={cycleBusy} onClick={() => void stopLiveCycle()}>{cycleBusy?'Memproses…':'Konfirmasi hentikan'}</button></div>
                      </section>
                    </div>
                  )}
                  {cycleModalOpen && (
                    <div className="cycle-modal-backdrop">
                      <section className="cycle-modal" role="dialog" aria-modal="true" aria-labelledby="cycle-modal-title">
                        <div className="cycle-modal-heading"><div><h3 id="cycle-modal-title">Jadwalkan sesi LIVE</h3><p>Jam komputer lokal: {Intl.DateTimeFormat().resolvedOptions().timeZone}</p></div><button type="button" aria-label="Tutup jadwal loop" onClick={() => setCycleModalOpen(false)}>×</button></div>
                        <label className="cycle-count-label">Sumber tampilan
                          <select aria-label="Sumber tampilan" value={cycleSource} onChange={event => setCycleSource(event.target.value === 'local-https' ? 'local-https' : 'tunnel')}>
                            <option value="local-https" disabled={!operator?.localHttpsEnabled}>HTTPS Lokal (127.0.0.1){operator?.localHttpsEnabled ? '' : ' — jalankan setup:https'}</option>
                            <option value="tunnel">Cloudflare Tunnel</option>
                          </select>
                        </label>
                        <label className="cycle-count-label">Jumlah sesi LIVE
                          <select aria-label="Jumlah sesi LIVE" value={cycleDraft.length} onChange={event => resizeCyclePlan(Number(event.target.value))}>
                            {Array.from({length:11},(_,index)=>index+2).map(count=><option key={count} value={count}>{count} sesi</option>)}
                          </select>
                        </label>
                        <div className="cycle-round-list">
                          {cycleDraft.map((round,index)=>(
                            <fieldset className="cycle-round" key={index}>
                              <legend>LIVE sesi {index+1}</legend>
                              <label>Jam mulai<input aria-label={`Jam mulai sesi ${index+1}`} type="datetime-local" value={round.startAt} onChange={event=>setCycleDraft(current=>current.map((item,i)=>i===index?{...item,startAt:event.target.value}:item))}/></label>
                              <label>Durasi LIVE (menit)<input aria-label={`Durasi LIVE sesi ${index+1}`} type="number" min="1" max="720" step="1" value={round.liveMinutes} onChange={event=>setCycleDraft(current=>current.map((item,i)=>i===index?{...item,liveMinutes:Number(event.target.value)}:item))}/></label>
                              <label>Jeda minimum setelah sesi (menit)<input aria-label={`Jeda minimum sesi ${index+1}`} type="number" min="1" max="720" step="1" value={round.minimumRestMinutes} disabled={index===cycleDraft.length-1} onChange={event=>setCycleDraft(current=>current.map((item,i)=>i===index?{...item,minimumRestMinutes:Number(event.target.value)}:item))}/></label>
                              {index===cycleDraft.length-1&&<small>Sesi terakhir mengakhiri loop; jeda setelahnya tidak dipakai.</small>}
                            </fieldset>
                          ))}
                        </div>
                        <p className="cycle-safety-copy">{cycleSource === 'local-https'
                          ? 'Mode HTTPS lokal tidak membutuhkan tunnel. Pastikan Browser Source TikTok LIVE Studio memakai https://127.0.0.1:3210/game.html.'
                          : 'Loop mulai hanya pada slot waktu yang dipilih. Game menjalankan closing sebelum LIVE diakhiri. Kalau slot terlewat, status LIVE tidak pasti, atau tunnel berubah, loop berhenti dan tidak start ulang.'}</p>
                        <div className="cycle-modal-actions"><button type="button" disabled={cycleBusy} onClick={() => setCycleModalOpen(false)}>Batal</button><button type="button" className="cycle-plan-btn" disabled={cycleBusy} onClick={() => void armLiveCycle()}>{cycleBusy?'Memeriksa…':'Arm jadwal terbatas'}</button></div>
                      </section>
                    </div>
                  )}
                  {(killStatus || operator?.liveStudio?.detail) && <div className="kill-note">{killStatus || operator?.liveStudio?.detail}</div>}
                </section>
              )}

              <div className="coin-strip" aria-label="Ringkasan koin sesi live">
                <div className="coin-pill">
                  <span>🪙 {operator?.mode === 'tikfinity' ? 'Koin LIVE' : 'Koin Simulasi'}:</span>
                  <strong>{(coinStats?.totalCoins ?? 0).toLocaleString('id-ID')} koin</strong>
                </div>
                <div className="coin-pill">
                  <span>🎁 Gift:</span>
                  <strong>{coinStats?.giftCount ?? 0} item ({coinStats?.giftEvents ?? 0}×)</strong>
                </div>
                <div className="coin-pill">
                  <span>🏆 Top Gift:</span>
                  <strong>{coinStats?.topGift ? `${coinStats.topGift.name} (${coinStats.topGift.coins.toLocaleString('id-ID')})` : '—'}</strong>
                </div>
              </div>
              {workspaceKind !== 'warung-bakso' && (killStatus || operator?.liveStudio?.detail) && (
                <div className="kill-note">{killStatus || operator?.liveStudio?.detail}</div>
              )}
            </div>

            {confirming && <p role="alert" className="compact-alert">Reset menghapus antrean dan skor sesi ini.</p>}
            {(!operator || issue) && <AccessPanel state={!hasToken ? (syncingToken ? 'checking' : 'missing') : issue ? issue : 'checking'}/>}

            {workspaceKind === 'panjat-pinang' ? (
              <PanjatPinangWorkspace
                tab={tab}
                operator={operator}
                issue={issue}
                session={session as unknown as PanjatSnapshot | undefined}
                activeServerGameId={activeServerGameId}
                status={status}
                simulator={simulator}
                busy={busy}
                unavailable={unavailable}
                feedback={feedback}
                autoRandom={autoRandom}
                setAutoRandom={setAutoRandom}
                rollViewer={() => rollViewer()}
                name={name}
                rename={rename}
                send={send}
                applyLive={applyLive}
                ttsAudio={resolvedTtsAudio}
                onOpenAzureModal={() => setAzureModalOpen(true)}
                onAudioApi={callAudioApi}
                onChangeTtsEngine={switchTtsEngine}
              />
            ) : (
              <WarungBaksoWorkspace
                tab={tab}
                operator={operator}
                issue={issue}
                session={session}
                status={status}
                simulator={simulator}
                busy={busy}
                unavailable={unavailable}
                externalGameActive={externalGameActive}
                tunnelUrl={tunnelUrl}
                feedback={feedback}
                autoRandom={autoRandom}
                setAutoRandom={setAutoRandom}
                rollViewer={() => rollViewer()}
                name={name}
                rename={rename}
                message={message}
                write={write}
                send={send}
                post={post}
                request={request}
                applyLive={applyLive}
                ttsAudio={resolvedTtsAudio}
                onOpenAzureModal={() => setAzureModalOpen(true)}
                onAudioApi={callAudioApi}
                onChangeTtsEngine={switchTtsEngine}
              />
            )}

            <div className="tab-scroll-pane" hidden={tab !== 'core'}>
              {operator && !issue && <>
                <TunnelPanel operator={operator} localUrl={url} externalGameActive={externalGameActive} onControl={controlTunnel} request={request}/>
                <CoreSettingsPanel key={activeServerGameId} operator={operator} disabled={unavailable || status !== 'ready'} apply={apply}/>
              </>}
            </div>
          </>
        )}
      </article>

      <aside>
        <div className="row preview-top">
          <h2>Pratinjau 9:16</h2>
          <button type="button" className="preview-toggle" aria-pressed={!previewVisible} onClick={togglePreviewVisible}>
            {previewVisible ? 'Sembunyikan' : 'Tampilkan'}
          </button>
        </div>

        <div className="preview-stage">
          {isEmptySlot ? (
            <div className="preview-off">
              <p>Slot game baru belum memiliki layar pratinjau 9:16.</p>
              <button type="button" onClick={() => setSelectedGameId(activeServerGameId)}>Kembali ke game aktif</button>
            </div>
          ) : previewVisible ? (
            <iframe
              key={`preview-${activeServerGameId}`}
              ref={iframeRef}
              name={previewName}
              title={operator?.gameTitle ?? 'LivePlay 3D'}
              src={`/game?g=${encodeURIComponent(activeServerGameId)}`}
              onLoad={() => {
                if (previewSound) {
                  iframeRef.current?.contentWindow?.postMessage({type: 'liveplay:preview-audio', enabled: true}, location.origin)
                }
                if (camMode !== 'default') {
                  iframeRef.current?.contentWindow?.postMessage({type: 'liveplay:camera-mode', mode: camMode}, location.origin)
                }
              }}
            />
          ) : (
            <div className="preview-off">
              <p>Pratinjau 3D disembunyikan (hemat CPU/GPU).</p>
              <button type="button" onClick={togglePreviewVisible}>Tampilkan pratinjau</button>
            </div>
          )}
        </div>

        {!isEmptySlot && (
          <div className="aside-controls">
            <div className="tools">
              <button type="button" onClick={async () => {
                try { await navigator.clipboard.writeText(shareUrl); setCopiedFlash(true) }
                catch { setCopiedFlash(false) }
              }}><Icon path="M9 9h12v12H9z M15 6V3H3v12h3"/>{copyLabel}</button>
              <a href="/game" target="_blank" rel="noopener">Buka game<Icon path="M6 18 19 5M8 5h11v11"/></a>
              <button type="button" className={previewSound ? 'tool-on' : ''} disabled={!previewVisible} aria-pressed={previewSound} onClick={togglePreviewSound}>
                <Icon path={previewSound ? 'M11 5 6 9H2v6h4l5 4V5zM16 9a5 5 0 0 1 0 6M19 6a9 9 0 0 1 0 12' : 'M11 5 6 9H2v6h4l5 4V5zM22 9l-6 6M16 9l6 6'}/>
                {previewSound ? 'Suara: Aktif' : 'Suara: Mati'}
              </button>
              <button type="button" className={recRemaining !== null ? 'tool-rec' : ''} disabled={!previewVisible || recPreparing || (!simulator && recRemaining === null)}
                title={simulator ? 'Rekam kotak 9:16 untuk evaluasi AI' : 'Rekam evaluasi hanya tersedia pada mode Simulator'}
                onClick={() => void toggleRecording()}>
                <Icon path={recRemaining !== null ? 'M6 6h12v12H6z' : 'M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12z'}/>
                {recPreparing ? 'Menyiapkan…' : recRemaining !== null ? `Stop (${recRemaining}d)` : 'Rekam (AI)'}
              </button>
            </div>
            {previewVisible && workspaceKind === 'warung-bakso' && (
              <div className="cam-bar" aria-label="Sudut kamera pratinjau">
                {([['default', 'Auto'], ['iso', 'Iso 3D'], ['closeup', 'Koki'], ['orbit', 'Orbit']] as const).map(([m, lbl]) => (
                  <button key={m} type="button" className={camMode === m ? 'tool-on' : ''} aria-pressed={camMode === m} onClick={() => selectCamMode(m)}>{lbl}</button>
                ))}
              </div>
            )}
            {recInfo && (
              <p className="aside-note">
                {recInfo.text}
                {recInfo.downloadUrl && <> · <a href={recInfo.downloadUrl} download={`eval-${operator?.gameId ?? 'warung-bakso'}.webm`}>Unduh .webm</a></>}
              </p>
            )}
          </div>
        )}
      </aside>
    </main>
    <TtsSetupModal
      open={azureModalOpen}
      ttsAudio={resolvedTtsAudio}
      onClose={() => setAzureModalOpen(false)}
      onApi={callAudioApi}
    />
  </div>
}

const root = createRoot(document.getElementById('root')!)
let generation = 0
root.render(<Dashboard key={generation}/>)
window.addEventListener('hashchange', () => {
  if (!new URLSearchParams(location.hash.slice(1)).has('token')) return
  token = operatorToken(window)
  // Discard operator state and pending poll handlers from the previous session.
  root.render(<Dashboard key={++generation}/>)
})
