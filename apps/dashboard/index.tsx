import {useCallback, useEffect, useMemo, useRef, useState} from 'react'
import {createRoot} from 'react-dom/client'
import {subscribe, type Snapshot} from '../../packages/client/index.ts'
import {pickRandomOrder, pickRandomViewer, type simulate, type simulateCustomGift} from './simulator.ts'
import {startPreviewRecording, type RecordingHandle} from './recorder.ts'
import {operatorToken, syncOperatorToken} from './access.ts'
import {AccessPanel, CoreSettingsPanel, TunnelPanel, useOperator} from './settings.tsx'
import {DatabasePanel, DatabaseTab} from './database-panel.tsx'
import {FeatureGuidePanel, FeatureGuideTab} from './components/feature-guide-panel.tsx'
import {PortalSwitcherPanel} from './components/portal-switcher-panel.tsx'
import {AppSettingsPanel, AppSettingsTab} from './app-settings.tsx'
import {setupLocalHttps} from './local-https-client.ts'
import {buildGameMenuEntries, EmptyGameWorkspace, GenericGameWorkspace, PanjatPinangWorkspace, resolveGameWorkspaceKind, WarungBaksoWorkspace} from './games/registry.tsx'
import {LiveStudioPanel, type CycleSource, type CycleStatus, type StudioStatus} from './components/live-studio-panel.tsx'
import {
  buildLiveCyclePayload,
  defaultCyclePlan,
  defaultLowViewerPolicyDraft,
  defaultOperatingWindowDraft,
  hydrateSavedCycle,
  LiveCycleModals,
  localDateTimeInput,
  type CycleExecutionMode,
  type CycleLowViewerPolicyDraft,
  type CycleOperatingWindowDraft,
  type CycleRoundDraft,
  type CycleScheduleMode,
  type SavedCycleConfig
} from './components/live-cycle-modal.tsx'
import {CoinBanner} from './components/coin-banner.tsx'
import {PreviewAside} from './components/preview-aside.tsx'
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

const LIVE_DURATIONS = [[0, 'Tanpa batas'], [45, 'Uji 45 detik'], [1800, '30 menit'], [3600, '1 jam'], [7200, '2 jam'], [10800, '3 jam']] as const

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
    body: JSON.stringify(body), signal: AbortSignal.timeout(path === 'operator' ? 2800 : path === 'local-https/setup' ? 120000 : path === 'live-studio/status' || path.startsWith('database/') ? 60000 : path.startsWith('live-studio/') || path === 'live-cycle/arm' || path === 'live-cycle/stop' ? 30000 : 5000)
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
  const [killStatus, setKillStatus] = useState('')
  const [studioStatus, setStudioStatus] = useState<StudioStatus>()
  const [studioConfirm, setStudioConfirm] = useState<'start' | 'end' | null>(null)
  const [studioBusy, setStudioBusy] = useState(false)
  const [cycleStatus, setCycleStatus] = useState<CycleStatus>()
  const [cycleDraft, setCycleDraft] = useState<CycleRoundDraft[]>([])
  const [cycleSource, setCycleSource] = useState<CycleSource>('tunnel')
  const [cycleMode, setCycleMode] = useState<CycleScheduleMode>('rest-interval')
  const [cycleExecutionMode, setCycleExecutionMode] = useState<CycleExecutionMode>('live-studio')
  const [savedCycleConfig, setSavedCycleConfig] = useState<SavedCycleConfig | null>(null)
  const [cycleStartImmediately, setCycleStartImmediately] = useState(true)
  const [cycleOperatingWindow, setCycleOperatingWindow] = useState<CycleOperatingWindowDraft>(defaultOperatingWindowDraft)
  const [cycleLowViewer, setCycleLowViewer] = useState<CycleLowViewerPolicyDraft>(defaultLowViewerPolicyDraft)
  const [cycleModalOpen, setCycleModalOpen] = useState(false)
  const [cycleBusy, setCycleBusy] = useState(false)
  const [cycleStopConfirm, setCycleStopConfirm] = useState(false)
  const [feedback, tell] = useState('')
  const [copiedFlash, setCopiedFlash] = useState(false)
  const [selectedGameId, setSelectedGameId] = useState<string>('')
  const [pendingSwitchGame, setPendingSwitchGame] = useState<{gameId: string; title: string} | null>(null)
  const [tab, setTab] = useState<'main' | 'live' | 'sanjung' | 'sound' | 'broadcast' | 'core' | 'database' | 'guide' | 'settings'>('main')
  const [broadcastSubTab, setBroadcastSubTab] = useState<'studio' | 'portal'>('studio')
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

  const {operator, issue, saving, apply, applyLive, controlTunnel, switchGame, setLinkModeLocal, refreshOperator} = useOperator(request, hasToken, onAuthExpired)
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
      const body=await response.json() as {result?:string;liveCycle?:CycleStatus;savedConfig?:SavedCycleConfig|null}
      if(!response.ok||body.result!=='accepted'||!body.liveCycle) throw new Error('cycle status unavailable')
      setCycleStatus(body.liveCycle)
      if(body.savedConfig!==undefined) setSavedCycleConfig(body.savedConfig)
    } catch { setCycleStatus({phase:'fault',round:0,total:0,stopAfterRound:false,detail:'Status loop belum bisa dibaca.'}) }
  },[onAuthExpired])
  const activeServerGameId = operator?.gameId ?? session?.gameId ?? 'warung-bakso'
  const gameMenu = useMemo(() => buildGameMenuEntries(operator?.games), [operator?.games])
  const currentMenuGameId = selectedGameId || activeServerGameId
  const currentMenuEntry = gameMenu.find(g => g.gameId === currentMenuGameId) ?? gameMenu[0]
  const workspaceKind = resolveGameWorkspaceKind(currentMenuEntry.gameId)
  const isEmptySlot = workspaceKind === 'empty'
  const cycleActive=['waiting_offline','scheduled','preparing_game','live','closing','ending'].includes(cycleStatus?.phase ?? '')
  useEffect(() => {
    if (!operator || isEmptySlot) return
    void refreshStudioStatus()
    void refreshCycleStatus()
    const timer = setInterval(() => {void refreshStudioStatus();void refreshCycleStatus()}, 3000)
    return () => clearInterval(timer)
  }, [operator?.gameId, isEmptySlot, refreshStudioStatus, refreshCycleStatus])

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
  const preferredLocalUrl = operator?.localHttpsEnabled ? location.origin + '/game.html' : url
  const shareUrl = operator?.linkMode === 'local-https' ? preferredLocalUrl : (tunnelUrl || preferredLocalUrl)
  const copyLabel = copiedFlash ? 'URL tersalin' : (operator?.linkMode === 'local-https' ? 'Salin Lokal' : tunnelUrl ? 'Salin Tunnel' : 'Salin Lokal')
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
    void post('camera', {mode}).catch(() => {})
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
  const dailyCoins = operator?.dailyCoins
  const displayTodayCoins = Math.max(dailyCoins?.totalCoins ?? 0, coinStats?.totalCoins ?? 0)
  const sourceReady = operator?.mode === 'simulator' || operator?.connection === 'connected'
  const linkReady = operator?.linkMode === 'local-https' ? Boolean(operator?.localHttpsEnabled) : operator?.tunnel?.status === 'ready'
  const studioReady = studioStatus?.label === 'offline' || studioStatus?.label === 'live'
  const ttsReady = Boolean(operator?.preset?.tts)
  const liveDurationSec = operator?.preset?.sessionDurationSec ?? liveSession?.durationSec ?? 0
  const autoKillLiveStudio = Boolean(operator?.preset?.autoKillLiveStudio)
  const activeGameMeta = operator?.games?.find(g => g.gameId === currentMenuEntry.gameId)
  const sessionStatusLabel = liveSession?.phase === 'closed'
    ? (activeGameMeta?.capabilities?.closedLabel ?? 'Sesi tutup')
    : liveSession?.phase === 'closing'
      ? `Menutup (${liveSession.remainingSec}d)`
      : {ready: 'Siap', paused: 'Dijeda', running: 'Berjalan', destroyed: 'Selesai'}[status]

  async function updateSessionControl(patch: {sessionDurationSec?: number; autoKillLiveStudio?: boolean}) {
    if (!operator) return
    const p = operator.preset
    const note = await applyLive({
      sessionDurationSec: patch.sessionDurationSec ?? (p.sessionDurationSec ?? 0),
      autoKillLiveStudio: patch.autoKillLiveStudio ?? Boolean(p.autoKillLiveStudio)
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
    const note = await applyLive({tts: p.tts ?? true, ttsEngine: nextEngine})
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
    if (savedCycleConfig) {
      const h = hydrateSavedCycle(savedCycleConfig)
      setCycleDraft(h.draft); setCycleSource(h.source); setCycleMode(h.mode); setCycleExecutionMode(h.executionMode)
      setCycleStartImmediately(h.startImmediately); setCycleOperatingWindow(h.operatingWindow); setCycleLowViewer(h.lowViewer)
    } else {
      setCycleDraft(defaultCyclePlan())
      setCycleSource(operator?.linkMode === 'local-https' || operator?.localHttpsEnabled ? 'local-https' : 'tunnel')
      setCycleExecutionMode(operator?.mode === 'simulator' ? 'simulator' : 'live-studio')
    }
    setCycleModalOpen(true)
  }

  function resizeCyclePlan(count:number) {
    setCycleDraft(current=>{
      const next=current.slice(0,count)
      while(next.length<count){
        const p=next.at(-1)!
        next.push({startAt:localDateTimeInput(new Date(new Date(p.startAt).getTime()+(p.liveMinutes+p.minimumRestMinutes)*60_000)),liveMinutes:60,minimumRestMinutes:60})
      }
      return next
    })
  }

  async function submitCycle(endpoint:'live-cycle/save'|'live-cycle/arm', overridePayload?:Record<string,unknown>) {
    if(cycleBusy) return
    setCycleBusy(true)
    try {
      const payload = overridePayload ?? buildLiveCyclePayload({confirm: endpoint==='live-cycle/arm', cycleDraft, cycleSource, cycleMode, cycleExecutionMode, cycleStartImmediately, cycleOperatingWindow, cycleLowViewer})
      let res = await request(endpoint, payload)
      if(res.status===401&&await onAuthExpired()) res = await request(endpoint, payload)
      const body = await res.json() as {liveCycle?:CycleStatus;savedConfig?:SavedCycleConfig;message?:string}
      if(body.liveCycle) setCycleStatus(body.liveCycle)
      if(body.savedConfig) setSavedCycleConfig(body.savedConfig)
      if(!res.ok){ setKillStatus(body.liveCycle?.detail??body.message??'Jadwal loop ditolak.'); return }
      setCycleModalOpen(false)
      setKillStatus(endpoint==='live-cycle/save' ? 'Jadwal tersimpan permanen ke SQLite.' : (body.liveCycle?.detail ?? 'Jadwal disimpan; siklus aktif.'))
    } catch { setKillStatus('Gagal menghubungi server lokal.') }
    finally { setCycleBusy(false) }
  }

  async function simulateViewerCount(count: number) {
    if (!session?.sessionId || unavailable) return
    await request('simulate/tikfinity-frame', {sessionId: session.sessionId, frame: {event: 'roomUser', data: {viewerCount: count}}})
    await refreshCycleStatus()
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
        <button
          type="button"
          className="nav-coin-pill"
          title={dailyCoins?.date ? `Total koin tersimpan hari ini (${dailyCoins.date} · ${operator?.mode === 'tikfinity' ? 'LIVE' : 'Simulasi'}) — klik untuk rincian` : 'Total koin hari ini'}
          onClick={() => setTab('broadcast')}
        >
          🪙 {operator?.mode === 'tikfinity' ? 'Hari ini' : 'Simulasi hari ini'}: {displayTodayCoins.toLocaleString('id-ID')} koin
        </button>
        {operator?.tunnel?.status === 'ready' && <span className="status-pill ok">Tunnel aktif</span>}
        {operator?.tunnel?.status === 'connecting' && <span className="status-pill warn">Tunnel…</span>}
        {externalGameActive && <span className="status-pill ok">LIVE Studio aktif</span>}
        <div className={'connection ' + (connected ? 'online' : '')}><b/>{connected ? 'Server terhubung' : 'Menghubungkan…'}</div>
      </div>
    </nav></header>

    <main>
      <nav className="sidebar-nav" aria-label="Navigasi katalog game & menu">
        <div className="sb-section">
          <div className="sb-title">Pilih Game</div>
          <div className="sb-list">
            {gameMenu.map(entry => (
              <button
                key={entry.gameId}
                type="button"
                className={currentMenuEntry.gameId === entry.gameId ? 'sb-item active' : 'sb-item'}
                aria-current={currentMenuEntry.gameId === entry.gameId ? 'page' : undefined}
                title={entry.version ? `${entry.title} (v${entry.version})` : entry.title}
                onClick={() => void selectGameFromSidebar(entry)}
              >
                <span className="sb-ico">{entry.icon}</span>
                <span className="sb-text">{entry.shortTitle}</span>
              </button>
            ))}
          </div>
        </div>

        {!isEmptySlot && (
          <>
            <div className="sb-section" role="tablist" aria-label="Persiapan sebelum mulai">
              <div className="sb-title">Persiapan</div>
              <div className="sb-list">
                <button type="button" role="tab" aria-selected={tab === 'core'} className={tab === 'core' ? 'sb-item active' : 'sb-item'} onClick={() => setTab('core')}>
                  <span className="sb-ico">🔌</span>
                  <span className="sb-text">1. Koneksi &amp; Link</span>
                  <span className={'sb-dot ' + (sourceReady && linkReady ? 'ok' : '')} title={sourceReady && linkReady ? 'Koneksi & Tautan siap' : 'Perlu cek koneksi/tautan'}/>
                </button>
                <button type="button" role="tab" aria-selected={tab === 'broadcast'} className={tab === 'broadcast' ? 'sb-item active' : 'sb-item'} onClick={() => setTab('broadcast')}>
                  <span className="sb-ico">📡</span>
                  <span className="sb-text">2. Siaran LIVE</span>
                  <span className={'sb-badge ' + (studioStatus?.label === 'live' ? 'live' : cycleActive ? 'loop' : studioStatus?.label === 'offline' ? '' : 'warn')}>
                    {studioStatus?.label === 'live' ? 'LIVE' : cycleActive ? 'LOOP' : studioStatus?.label === 'offline' ? 'OFF' : 'CEK'}
                  </span>
                </button>
                <button type="button" role="tab" aria-selected={tab === 'live'} className={tab === 'live' ? 'sb-item active' : 'sb-item'} title="Aturan Gameplay (tanpa reset)" onClick={() => setTab('live')}>
                  <span className="sb-ico">⚙️</span><span className="sb-text">3. Gameplay</span>
                </button>
                <button type="button" role="tab" aria-selected={tab === 'sanjung'} className={tab === 'sanjung' ? 'sb-item active' : 'sb-item'} onClick={() => setTab('sanjung')}>
                  <span className="sb-ico">💬</span>
                  <span className="sb-text">4. Dialog &amp; Reaksi</span>
                </button>
                <button type="button" role="tab" aria-selected={tab === 'sound'} className={tab === 'sound' ? 'sb-item active' : 'sb-item'} onClick={() => setTab('sound')}>
                  <span className="sb-ico">🔊</span>
                  <span className="sb-text">5. Audio &amp; Cuaca</span>
                  <span className={'sb-dot ' + (ttsReady ? 'ok' : '')} title={ttsReady ? 'Suara TTS aktif' : 'Suara TTS mati'}/>
                </button>
              </div>
            </div>

            <div className="sb-section" role="tablist" aria-label="Operasional siaran">
              <div className="sb-title">Operasional</div>
              <div className="sb-list">
                <button type="button" role="tab" aria-selected={tab === 'main'} className={tab === 'main' ? 'sb-item active' : 'sb-item'} onClick={() => setTab('main')}>
                  <span className="sb-ico">🎮</span>
                  <span className="sb-text">6. Simulator &amp; Pantau</span>
                </button>
              </div>
            </div>

            <DatabaseTab active={tab==='database'} onSelect={()=>setTab('database')}/>
            <FeatureGuideTab active={tab==='guide'} onSelect={()=>setTab('guide')}/>
          </>
        )}
        <AppSettingsTab active={tab === 'settings'} onSelect={() => setTab('settings')}/>
      </nav>

      <article>
        {tab === 'settings' ? null : isEmptySlot ? (
          <EmptyGameWorkspace title={currentMenuEntry.title} gameId={currentMenuEntry.gameId}/>
        ) : (
          <>
            <CoinBanner operator={operator} coinStats={coinStats} dailyCoins={dailyCoins} displayTodayCoins={displayTodayCoins}/>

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
              <div role="alert" className="compact-alert" style={{display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '8px', flexWrap: 'wrap'}}>
                <span>Sesi sedang berjalan. Pindah ke <strong>{pendingSwitchGame.title}</strong>?</span>
                <span style={{display: 'flex', gap: '6px', flexWrap: 'wrap'}}>
                  <button type="button" className="primary" disabled={busy} onClick={() => { const t = pendingSwitchGame; setPendingSwitchGame(null); void request('portal/trigger', {targetGameId: t.gameId, reason: 'operator', summonedBy: 'Operator'}) }}>🌀 Pindah Mulus (Portal)</button>
                  <button type="button" disabled={busy} onClick={() => void confirmSwitchGame()}>Ganti &amp; Reset (Siap)</button>
                  <button type="button" onClick={() => setPendingSwitchGame(null)}>Batal</button>
                </span>
              </div>
            )}

            <div className="tab-scroll-pane" hidden={tab !== 'broadcast'}>
              <div className="panel-subtabs" role="tablist" aria-label="Sub-bagian Siaran LIVE">
                <button type="button" role="tab" aria-selected={broadcastSubTab === 'studio'} onClick={() => setBroadcastSubTab('studio')}>📡 Siaran &amp; Jadwal LIVE</button>
                <button type="button" role="tab" aria-selected={broadcastSubTab === 'portal'} onClick={() => setBroadcastSubTab('portal')}>🌀 Portal Switcher</button>
              </div>
              {broadcastSubTab === 'portal' ? (
                <PortalSwitcherPanel activeGameId={activeServerGameId} games={gameMenu.filter(g => !g.placeholder).map(g => ({gameId: g.gameId, title: g.title}))} gameUrl={url + '.html'} disabled={unavailable || !operator} getToken={() => token ?? ''} request={request}/>
              ) : <div className="session-meta-card">
                <div className="preflight-bar" aria-label="Checklist kesiapan 3 langkah">
                  <button type="button" className={'preflight-pill ' + (sourceReady ? '' : 'warn')} onClick={() => setTab('core')}>
                    <span>① Sumber: {operator?.mode === 'tikfinity' ? (operator.connection === 'connected' ? 'TikFinity ✓' : 'Menghubungkan…') : 'Simulator ✓'}</span>
                  </button>
                  <button type="button" className={'preflight-pill ' + (linkReady ? '' : 'warn')} onClick={() => setTab('core')}>
                    <span>② Tautan: {operator?.linkMode === 'local-https' ? (operator.localHttpsEnabled ? 'HTTPS Lokal ✓' : 'Perlu setup') : (operator?.tunnel?.status === 'ready' ? 'Tunnel ✓' : 'Tunnel mati')}</span>
                  </button>
                  <button type="button" className={'preflight-pill ' + (studioReady ? '' : 'warn')} onClick={() => void refreshStudioStatus()}>
                    <span>③ Studio: {studioStatus?.label === 'live' ? 'LIVE ✓' : studioStatus?.label === 'offline' ? 'Siap ✓' : 'Belum terdeteksi'}</span>
                  </button>
                </div>

                <div className="schedule-row">
                  <label className="dur-inline" htmlFor="live-duration-select">
                    ⏱ Durasi:
                    <select id="live-duration-select" disabled={unavailable || !operator} value={liveDurationSec} onChange={e => void updateSessionControl({sessionDurationSec: Number(e.target.value)})}>
                      {LIVE_DURATIONS.map(([sec, lbl]) => <option key={sec} value={sec}>{lbl}</option>)}
                    </select>
                  </label>
                  <label className="sim-toggle">
                    <input type="checkbox" disabled={unavailable || !operator} checked={autoKillLiveStudio} onChange={e => void updateSessionControl({autoKillLiveStudio: e.target.checked})}/>
                    <span>Akhiri LIVE saat sesi tutup (Studio tetap terbuka)</span>
                  </label>
                </div>

                <LiveStudioPanel
                  studioStatus={studioStatus}
                  studioConfirm={studioConfirm}
                  setStudioConfirm={setStudioConfirm}
                  studioBusy={studioBusy}
                  unavailable={unavailable}
                  simulator={simulator}
                  status={status}
                  sessionPhase={session?.state?.liveSession?.phase}
                  cycleStatus={cycleStatus}
                  savedCycleConfig={savedCycleConfig}
                  cycleActive={cycleActive}
                  cycleBusy={cycleBusy}
                  onControlLiveStudio={controlLiveStudio}
                  onRefreshStudioStatus={refreshStudioStatus}
                  onOpenCyclePlanner={openCyclePlanner}
                  onArmSavedCycle={savedCycleConfig ? () => submitCycle('live-cycle/arm', {confirm: true, ...savedCycleConfig}) : undefined}
                  onOpenCycleStopConfirm={() => setCycleStopConfirm(true)}
                  onSimulateViewers={simulateViewerCount}
                  killNote={killStatus || operator?.liveStudio?.detail}
                />
              </div>}
            </div>

            <LiveCycleModals
              cycleModalOpen={cycleModalOpen}
              cycleStopConfirm={cycleStopConfirm}
              cycleWaitingOffline={cycleStatus?.phase === 'waiting_offline'}
              cycleBusy={cycleBusy}
              cycleSource={cycleSource}
              setCycleSource={setCycleSource}
              cycleMode={cycleMode}
              setCycleMode={setCycleMode}
              cycleExecutionMode={cycleExecutionMode}
              studioStatusLabel={studioStatus?.label ?? 'unknown'}
              setCycleExecutionMode={setCycleExecutionMode}
              cycleStartImmediately={cycleStartImmediately}
              setCycleStartImmediately={setCycleStartImmediately}
              cycleOperatingWindow={cycleOperatingWindow}
              setCycleOperatingWindow={setCycleOperatingWindow}
              cycleLowViewer={cycleLowViewer}
              setCycleLowViewer={setCycleLowViewer}
              cycleDraft={cycleDraft}
              setCycleDraft={setCycleDraft}
              localHttpsEnabled={Boolean(operator?.localHttpsEnabled)}
              games={operator?.games}
              onResizePlan={resizeCyclePlan}
              onSave={() => submitCycle('live-cycle/save')}
              onArm={() => submitCycle('live-cycle/arm')}
              onStop={stopLiveCycle}
              onCloseModal={() => setCycleModalOpen(false)}
              onCloseStopConfirm={() => setCycleStopConfirm(false)}
            />

            {confirming && <p role="alert" className="compact-alert">Reset menghapus antrean dan skor sesi ini.</p>}
            {(!operator || issue) && <AccessPanel state={!hasToken ? (syncingToken ? 'checking' : 'missing') : issue ? issue : 'checking'}/>}

            {workspaceKind === 'panjat-pinang' ? (
              <PanjatPinangWorkspace
                tab={tab}
                operator={operator}
                issue={issue}
                session={session?.gameId === 'panjat-pinang' ? (session as unknown as PanjatSnapshot) : undefined}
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
                request={request}
                ttsAudio={resolvedTtsAudio}
                onOpenAzureModal={() => setAzureModalOpen(true)}
                onAudioApi={callAudioApi}
                onChangeTtsEngine={switchTtsEngine}
              />
            ) : workspaceKind === 'generic' ? (
              <GenericGameWorkspace
                tab={tab}
                gameId={currentMenuEntry.gameId}
                gameTitle={currentMenuEntry.title}
                operator={operator}
                status={status}
                simulator={simulator}
                unavailable={unavailable}
                feedback={feedback}
                autoRandom={autoRandom}
                setAutoRandom={setAutoRandom}
                rollViewer={() => rollViewer()}
                name={name}
                rename={rename}
                send={send}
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
                session={session?.gameId === 'warung-bakso' ? session : undefined}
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
                <TunnelPanel operator={operator} localUrl={url} externalGameActive={externalGameActive} onControl={controlTunnel} request={request} onLinkModeSaved={setLinkModeLocal}/>
                <CoreSettingsPanel key={activeServerGameId} operator={operator} disabled={unavailable || status !== 'ready'} apply={apply}/>
              </>}
            </div>
            <div className="tab-scroll-pane" hidden={tab !== 'database'}>
              {operator && !issue && <DatabasePanel request={request} gameId={currentMenuEntry.gameId} gameTitle={currentMenuEntry.title} source={operator.mode}/>}
            </div>
            <div className="tab-scroll-pane" hidden={tab !== 'guide'}>
              <FeatureGuidePanel gameId={currentMenuEntry.gameId} gameTitle={currentMenuEntry.title} preset={operator?.preset as Record<string, unknown> | undefined} onNavigateTab={setTab}/>
            </div>
          </>
        )}
        <AppSettingsPanel active={tab === 'settings'} localHttps={operator?.localHttps} onSetupLocalHttps={() => setupLocalHttps(request, refreshToken, refreshOperator)} request={request}/>
      </article>

      <PreviewAside
        isEmptySlot={isEmptySlot}
        activeServerGameId={activeServerGameId}
        operator={operator}
        previewVisible={previewVisible}
        togglePreviewVisible={togglePreviewVisible}
        previewName={previewName}
        iframeRef={iframeRef}
        previewSound={previewSound}
        togglePreviewSound={togglePreviewSound}
        camMode={camMode}
        selectCamMode={selectCamMode}
        shareUrl={shareUrl}
        copyLabel={copyLabel}
        setCopiedFlash={setCopiedFlash}
        recRemaining={recRemaining}
        recPreparing={recPreparing}
        simulator={simulator}
        toggleRecording={toggleRecording}
        recInfo={recInfo}
        onBackToActive={() => setSelectedGameId(activeServerGameId)}
      />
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
