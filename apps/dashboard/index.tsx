import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { subscribe, type Snapshot } from '../../packages/client/index.ts'
import { burst, pickRandomOrder, pickRandomViewer, simulate, simulateGift, voteBurst } from './simulator.ts'
import {V3_GIFTS} from '../../games/warung-bakso/gifts.ts'
import { startPreviewRecording, type RecordingHandle } from './recorder.ts'
import {operatorToken} from './access.ts'
import {AccessPanel,CoreSettingsPanel,LiveRulesPanel,TunnelPanel,useOperator} from './settings.tsx'
import {Ambience} from './ambience.tsx'
import './theme.css'

let token = operatorToken(window)
const previewName='liveplay-'+crypto.randomUUID()
const url = location.origin + '/game'
const controls = {
  ready:['start','Mulai'], paused:['resume','Lanjutkan'], running:['pause','Jeda'], destroyed:['','Selesai']
} as const
const quick = [
  ['LIKE','Suka ×100','M12 21 3 12C-2 5 7 0 12 7C17 0 26 5 21 12Z'],
  ['FOLLOW','Ikuti','M15 20c0-8-13-8-13 0 M12 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0M19 7v6M16 10h6'],
  ['GIFT','Hadiah','M2 7h20v4H2zM4 11v10h16V11M12 21V7C3 7 4-3 12 7C20-3 21 7 12 7'],
  ['SHARE','Bagikan','M4 20Q3 8 14 8V3l8 8-8 6v-4Q7 13 4 20Z'],
  ['JOIN','Gabung','M4 12h11M10 7l5 5-5 5M14 3h6v18h-6'],
  ['BERSIH','Bersih','M4 19h16M7 16l2-9h6l2 9M9 7V4h6v3'],
  ['BURST','10 pesanan','M14 2 4 14h7l-1 8 10-12h-7z']
] as const
const messages:Record<string,string> = {
  busy:'Koki masih bekerja', accepted:'Diterima', ignored:'Diabaikan', full:'Antrean penuh', invalid:'Data tidak valid',
  active:'Sudah antre', duplicate:'Duplikat', stale:'Sesi berganti', paused:'Sesi dijeda',
  ready:'Mulai sesi dahulu', rate:'Terlalu cepat', denied:'Periksa tautan operator', failed:'Gagal dikirim'
}

function Icon({path}:{path:string}) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={path}/></svg>
}

function request(path:string,body:unknown) {
  return fetch('/api/'+path, {
    method:'POST', headers:{'Content-Type':'application/json', Authorization:'Bearer '+token},
    body:JSON.stringify(body), signal:AbortSignal.timeout(path==='operator'?2800:5000)
  })
}

async function post(path:string, body:unknown) {
  try {
    const response = await request(path,body)
    if (response.status === 429) return 'rate'
    if ([401,403].includes(response.status)) return 'denied'
    const {result} = await response.json()
    return response.ok ? (messages[result] ? result : 'accepted') : messages[result] ? result : 'failed'
  } catch {
    return 'failed'
  }
}

const LIVE_DURATIONS = [
  [0, 'Tanpa batas waktu'],
  [45, 'Uji tutup (45 detik)'],
  [1800, '30 menit'],
  [3600, '1 jam'],
  [7200, '2 jam'],
  [10800, '3 jam']
] as const

function formatDuration(sec: number) {
  const s = Math.max(0, Math.floor(sec))
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const r = s % 60
  const pad = (n: number) => String(n).padStart(2, '0')
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(r)}` : `${pad(m)}:${pad(r)}`
}

function Dashboard(){
  const [connected, connect] = useState(false)
  const [session, update] = useState<Snapshot>()
  const [name, rename] = useState('Budi')
  const [message, write] = useState('bakso 1')
  const [busy, lock] = useState(false)
  const [confirming, confirm] = useState(false)
  const [confirmKill, setConfirmKill] = useState(false)
  const [killStatus, setKillStatus] = useState('')
  const [feedback, tell] = useState('')
  const [copiedFlash, setCopiedFlash] = useState(false)
  const [tab, setTab] = useState<'main'|'live'|'sound'|'core'>('main')
  const [autoRandom, setAutoRandom] = useState(true)
  const [previewSound, setPreviewSound] = useState(false)
  const [camMode, setCamMode] = useState<'default'|'iso'|'closeup'|'orbit'>('default')
  const [previewVisible, setPreviewVisible] = useState(() => {
    try { return localStorage.getItem('liveplay:preview-visible') !== '0' } catch { return true }
  })
  const [recRemaining, setRecRemaining] = useState<number|null>(null)
  const [recPreparing, setRecPreparing] = useState(false)
  const [recInfo, setRecInfo] = useState<{text:string; downloadUrl?:string}|null>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const recRef = useRef<RecordingHandle|null>(null)
  const recAllowed = useRef(false)
  useEffect(()=>subscribe(update,connect),[])
  useEffect(()=>()=>{
    recAllowed.current=false
    recRef.current?.cancel()
  },[])
  useEffect(()=>()=>{
    if (recInfo?.downloadUrl) URL.revokeObjectURL(recInfo.downloadUrl)
  },[recInfo?.downloadUrl])
  useEffect(()=>{confirm(false)},[session?.sessionId])
  useEffect(()=>{
    if (!copiedFlash) return
    const timeout = setTimeout(()=>setCopiedFlash(false),3000)
    return ()=> clearTimeout(timeout)
  },[copiedFlash])
  const status = session?.status ?? 'ready'
  const [action,title] = controls[status]
  const {operator,issue,saving,apply,applyLive,controlTunnel} = useOperator(request,!!token)
  const simulator = operator?.mode==='simulator' && !issue
  const unavailable = !operator || !!issue || saving || !connected || !session || !token || busy || status === 'destroyed'
  const empty = !name.trim()
  const customers = session?.state?.customers ?? []
  const scores = session?.state?.scores ?? []
  const realCustomers = customers.filter(c => !(c as {npc?:boolean}).npc)
  const activeViewerIds = new Set(realCustomers.map(c => c.id.toLowerCase()))
  const externalGameActive = Boolean(operator?.displays?.some(d => d.kind === 'game' && d.status === 'healthy'))
  const tunnelUrl = operator?.tunnel?.status === 'ready' ? operator.tunnel.url : undefined
  const shareUrl = tunnelUrl ?? url
  const copyLabel = copiedFlash ? 'Tersalin' : tunnelUrl ? 'Salin Tunnel' : 'Salin Lokal'
  recAllowed.current=simulator
  useEffect(()=>{
    if(!simulator){
      recRef.current?.cancel()
      recRef.current=null
      setRecRemaining(null)
    }
  },[simulator])

  function rollViewer(currentName = name, currentMsg = message) {
    const exclude = new Set(activeViewerIds)
    if (currentName.trim()) exclude.add(currentName.trim().toLowerCase())
    rename(pickRandomViewer(exclude))
    write(pickRandomOrder(currentMsg))
  }

  function selectCamMode(mode:'default'|'iso'|'closeup'|'orbit') {
    setCamMode(mode)
    iframeRef.current?.contentWindow?.postMessage({type:'liveplay:camera-mode', mode}, location.origin)
  }

  function togglePreviewSound() {
    if (!previewVisible) return
    const next = !previewSound
    setPreviewSound(next)
    iframeRef.current?.contentWindow?.postMessage({type:'liveplay:preview-audio', enabled:next}, location.origin)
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
    if(recPreparing) return
    setRecPreparing(true)
    if (recInfo?.downloadUrl) URL.revokeObjectURL(recInfo.downloadUrl)
    setRecInfo({text:'Menyiapkan perekaman 9:16…'})
    const handle = await startPreviewRecording({
      iframe: iframeRef.current,
      maxDurationSec: 20,
      upload: async blob => {
        if(!recAllowed.current) return {ok:false}
        const res = await fetch('/api/recording', {
          method:'POST',
          headers:{'Content-Type':'video/webm', Authorization:'Bearer '+token},
          body: blob
        })
        if (!res.ok) return {ok:false}
        const json = await res.json() as {result?:string; path?:string}
        return {ok: json.result === 'accepted', path: json.path}
      },
      onTick: sec => setRecRemaining(sec),
      onFinish: ({savedPath, downloadUrl, sizeKb}) => {
        recRef.current = null
        setRecRemaining(null)
        if(!recAllowed.current){ URL.revokeObjectURL(downloadUrl); return }
        setRecInfo({
          text: savedPath ? `✓ Tersimpan (${sizeKb} KB): ${savedPath}` : `✓ Rekaman siap (${sizeKb} KB)`,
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
    if(!recAllowed.current){handle?.cancel(); setRecRemaining(null); return}
    recRef.current = handle
    if (!handle) setRecRemaining(null)
  }
  const targetFor = (mode: 'emote' | 'leave') => {
    const typed = name.trim()
    const typedKey = typed.toLowerCase()
    if (mode === 'leave') {
      const eatingTyped = realCustomers.find(c => c.id === typedKey && c.phase === 'EATING')
      if (eatingTyped) return eatingTyped.username
      const eatingAny = realCustomers.find(c => c.phase === 'EATING')
      if (eatingAny) return eatingAny.username
    }
    const activeTyped = realCustomers.find(c => c.id === typedKey)
    if (activeTyped) return activeTyped.username
    return realCustomers[0]?.username ?? typed
  }
  const hasTarget = !empty || realCustomers.length > 0

  const liveSession = session?.state?.liveSession
  const coinStats = session?.state?.coinStats
  const liveDurationSec = operator?.preset?.sessionDurationSec ?? liveSession?.durationSec ?? 0
  const autoKillLiveStudio = Boolean(operator?.preset?.autoKillLiveStudio)
  const sessionStatusLabel = liveSession?.phase === 'closed'
    ? 'Warung tutup'
    : liveSession?.phase === 'closing'
      ? `Menutup (${liveSession.remainingSec}d)`
      : {ready:'Siap',paused:'Dijeda',running:'Berjalan',destroyed:'Selesai'}[status]

  async function updateSessionControl(patch: {sessionDurationSec?: number; autoKillLiveStudio?: boolean}) {
    if (!operator) return
    const p = operator.preset
    const note = await applyLive({
      cooldown: p.cooldown,
      npc: Boolean(p.npc),
      npcCount: p.npcCount ?? (p.npc ? 1 : 0),
      maxBowls: p.maxBowls ?? 3,
      autoCleanSec: p.autoCleanSec ?? 5,
      tts: Boolean(p.tts),
      ttsEngine: p.ttsEngine ?? 'neural-edge',
      queueS08: Boolean(p.queueS08),
      sessionDurationSec: patch.sessionDurationSec ?? (p.sessionDurationSec ?? 0),
      autoKillLiveStudio: patch.autoKillLiveStudio ?? Boolean(p.autoKillLiveStudio)
    })
    tell(note)
  }

  async function stopLiveStudioNow() {
    lock(true)
    try {
      const response = await request('live-studio/stop', {confirm: true})
      const body = await response.json() as {result?: string; liveStudio?: {detail?: string}}
      setConfirmKill(false)
      setKillStatus(body.liveStudio?.detail ?? (response.ok ? 'Perintah dikirim.' : 'Gagal mematikan LIVE Studio.'))
    } catch {
      setKillStatus('Gagal menghubungi server lokal.')
    } finally {
      lock(false)
    }
  }

  async function change(action:string) {
    lock(true)
    const outcome = await post('session/'+action,{})
    confirm(false)
    tell(outcome === 'accepted' ? '' : messages[outcome])
    lock(false)
  }

  async function send(events:ReturnType<typeof simulate>[], rotateViewer = true) {
    if (!simulator || unavailable || status !== 'running') return
    lock(true)
    const replies = await Promise.all(events.map(event=>post('simulate',{sessionId:session.sessionId,event})))
    const count = replies.filter(x=>x==='accepted').length
    const failure = replies.find(x=>x!=='accepted')
    tell(events.length===1 ? messages[replies[0]] : count+' dari '+events.length+' diterima'+(failure ? ' · '+messages[failure] : ''))
    if (autoRandom && rotateViewer) {
      const exclude = new Set(activeViewerIds)
      for (const ev of events) exclude.add(ev.user.id.toLowerCase())
      rename(pickRandomViewer(exclude))
      write(pickRandomOrder(message))
    }
    lock(false)
  }

  return <>
    <header><nav>
      <strong><i><Icon path="M8 6v12l10-6z"/></i>LivePlay<small>Beta 6</small></strong>
      <div className="nav-pills">
        {operator?.tunnel?.status === 'ready' && <span className="status-pill ok">Tunnel aktif</span>}
        {operator?.tunnel?.status === 'connecting' && <span className="status-pill warn">Tunnel…</span>}
        {externalGameActive && <span className="status-pill ok">LIVE Studio aktif</span>}
        <div className={'connection '+(connected?'online':'')}><b/>{connected?'Server lokal terhubung':'Menghubungkan…'}</div>
      </div>
    </nav></header>
    <main>
      <article>
        <div className="kicker">{
          operator?.mode==='tikfinity' ? 'TIKFINITY · '+({
            connecting:'Menghubungkan',connected:'Terhubung',retrying:'Mencoba kembali',stopped:'Terhenti'
          })[operator.connection] : 'SIMULATOR LOKAL'
        }</div>
        <h1>{operator?.gameTitle ?? 'Warung Bakso Nusantara'}</h1>
        <section className="session">
          <span>
            <b className={liveSession?.phase === 'closed' ? 'paused' : status}/>
            {sessionStatusLabel}
            {liveSession && liveSession.durationSec > 0 && liveSession.phase !== 'closed' && (
              <small className="session-clock">⏱ {formatDuration(liveSession.remainingSec)}</small>
            )}
          </span>
          {confirming ? <>
            <button className="primary" onClick={()=>change('reset')} disabled={unavailable}>Ya, reset</button>
            <button onClick={()=>confirm(false)}>Batal</button>
          </> : <>
            <button className="primary" disabled={unavailable || liveSession?.phase === 'closed'} onClick={()=>change(action)}>
              <Icon path={status==='running'?'M8 5v14M16 5v14':'M6 4v16l14-8z'}/>{title}</button>
            {status === 'running' && liveSession?.phase !== 'closed' && (
              <button type="button" className="close-live-btn" disabled={unavailable} title="Picu animasi warung tutup 30 detik terakhir" onClick={()=>change('close')}>
                Tutup 30d
              </button>
            )}
            <button disabled={unavailable} onClick={()=>confirm(true)}><Icon path="M3 4v6h6 M3 10a9 9 0 1 1 1 7"/>Reset</button>
          </>}
        </section>
        <div className="session-schedule">
          <div className="schedule-row">
            <label htmlFor="live-duration-select">⏱ Durasi Sesi Live:</label>
            <select id="live-duration-select" disabled={unavailable || !operator} value={liveDurationSec} onChange={e=>void updateSessionControl({sessionDurationSec: Number(e.target.value)})}>
              {LIVE_DURATIONS.map(([sec, lbl]) => <option key={sec} value={sec}>{lbl}</option>)}
            </select>
          </div>
          <div className="schedule-row kill-row">
            <label className="sim-toggle">
              <input type="checkbox" disabled={unavailable || !operator} checked={autoKillLiveStudio} onChange={e=>void updateSessionControl({autoKillLiveStudio: e.target.checked})}/>
              <span>🛑 Auto-tutup TikTok LIVE Studio saat sesi habis (+5 dtk)</span>
            </label>
            {confirmKill ? (
              <div className="kill-confirm">
                <button type="button" className="close-live-btn" disabled={unavailable} onClick={()=>void stopLiveStudioNow()}>Ya, matikan</button>
                <button type="button" onClick={()=>setConfirmKill(false)}>Batal</button>
              </div>
            ) : (
              <button type="button" className="kill-manual-btn" disabled={unavailable} onClick={()=>setConfirmKill(true)}>
                Matikan LIVE Studio
              </button>
            )}
          </div>
          {(killStatus || operator?.liveStudio?.detail) && (
            <div className="kill-note">{killStatus || operator?.liveStudio?.detail}</div>
          )}
        </div>
        <section className="coin-strip" aria-label="Ringkasan koin sesi live">
          <div className="coin-box">
            <span>🪙 Koin Sesi {operator?.mode === 'tikfinity' ? '(TikFinity)' : '(Simulasi)'}</span>
            <strong>{(coinStats?.totalCoins ?? 0).toLocaleString('id-ID')} koin</strong>
          </div>
          <div className="coin-box">
            <span>🎁 Gift Masuk</span>
            <strong>{coinStats?.giftCount ?? 0} item ({coinStats?.giftEvents ?? 0}×)</strong>
          </div>
          <div className="coin-box">
            <span>🏆 Gift Terbesar</span>
            <strong>{coinStats?.topGift ? `${coinStats.topGift.name} (${coinStats.topGift.coins.toLocaleString('id-ID')})` : 'Belum ada'}</strong>
          </div>
        </section>
        {confirming && <p role="alert">Reset menghapus antrean dan skor sesi ini.</p>}
        {(!operator || issue) && <AccessPanel state={!token?'missing':issue ? issue : 'checking'}/>}
        <div className="tabs" role="tablist" aria-label="Menu dashboard">
          <button type="button" role="tab" aria-selected={tab==='main'} className={tab==='main'?'active':''} onClick={()=>setTab('main')}>Utama</button>
          <button type="button" role="tab" aria-selected={tab==='live'} className={tab==='live'?'active':''} onClick={()=>setTab('live')}>Aturan Live</button>
          <button type="button" role="tab" aria-selected={tab==='sound'} className={tab==='sound'?'active':''} onClick={()=>setTab('sound')}>Suasana</button>
          <button type="button" role="tab" aria-selected={tab==='core'} className={tab==='core'?'active':''} onClick={()=>setTab('core')}>Sumber &amp; pengaturan</button>
        </div>
        <div hidden={tab!=='main'}>
          {operator?.mode==='tikfinity' && <section className="panel">
            <div className="row"><h2>Siaran TikTok LIVE Studio</h2><em>{externalGameActive ? 'Layar terhubung' : 'Menunggu layar'}</em></div>
            <p className="aside-note" style={{color:'#526c62',marginTop:'6px'}}>
              {tunnelUrl ? <>URL Tunnel aktif: <code>{tunnelUrl}</code></> : 'Atur atau salin tautan Tunnel di tab Sumber & pengaturan.'}
            </p>
          </section>}
          <section className="panel">
            <div className="row"><h2>Interaksi penonton</h2><output>{feedback}</output></div>
            <div className="sim-bar">
              <label className="sim-toggle">
                <input type="checkbox" checked={autoRandom} onChange={e=>setAutoRandom(e.target.checked)}/>
                <span>🎲 Auto-ganti penonton &amp; variasi pesanan</span>
              </label>
              <button type="button" className="sim-roll" disabled={!simulator || unavailable} onClick={()=>rollViewer()}>
                Acak sekarang
              </button>
            </div>
            <form onSubmit={e=>{e.preventDefault(); void send([simulate('COMMENT',name,message)])}}>
              <fieldset disabled={!simulator || unavailable || status!=='running'}>
                <div className="fields">
                  <label>Nama penonton<input maxLength={64} value={name} onChange={e=>rename(e.target.value)} required/></label>
                  <label>Komentar<input maxLength={280} value={message} onChange={e=>write(e.target.value)} required/></label>
                  <button className="send" disabled={empty || !message.trim()}>Kirim<Icon path="M3 3l18 9-18 9 3-9zM6 12h15"/></button>
                </div>
                <div className="quick">
                  {quick.map(([kind,text,path])=><button key={kind} type="button" disabled={kind!=='BURST' && empty}
                    onClick={()=>send(kind==='BURST'?burst(activeViewerIds):kind==='BERSIH'?[simulate('COMMENT',name,'bersih')]:[simulate(kind,name)])}><Icon path={path}/>{text}</button>)}
                </div>
                <div className="quick">
                  <button type="button" disabled={empty} onClick={()=>send([simulate('COMMENT',name,'bakso pedas')])}>Bakso Pedas 🌶️</button>
                  <button type="button" disabled={empty} onClick={()=>send([simulate('COMMENT',name,'bakso jumbo')])}>Bakso Jumbo</button>
                  <button type="button" disabled={!hasTarget} onClick={()=>send([simulate('COMMENT',targetFor('emote'),'joget')], false)}>Joget 💃</button>
                  <button type="button" disabled={!hasTarget} onClick={()=>send([simulate('COMMENT',targetFor('emote'),'lompat')], false)}>Lompat 🦘</button>
                  <button type="button" disabled={!hasTarget} onClick={()=>send([simulate('COMMENT',targetFor('emote'),'mantap')], false)}>Mantap 👍</button>
                  <button type="button" disabled={!hasTarget} onClick={()=>send([simulate('COMMENT',targetFor('leave'),'keluar')], false)}>Keluar</button>
                </div>
                <div className="quick">
                  <button type="button" onClick={()=>send(voteBurst('hujan'))}>Vote Hujan (3×)</button>
                  <button type="button" onClick={()=>send(voteBurst('malam'))}>Vote Malam (3×)</button>
                  <button type="button" onClick={()=>send(voteBurst('pagi'))}>Vote Pagi (3×)</button>
                  <button type="button" disabled={empty} onClick={()=>send([simulateGift(name,'doughnut',1)])}>Gift Donat 🍩</button>
                </div>
                <div className="gift-catalog">
                  <p>Uji 13 konsep gift V3. Aksi khususnya belum semua tersedia; nama dan harga LIVE belum diverifikasi.</p>
                  <div className="gift-grid">
                    {V3_GIFTS.map(g=><button key={g.key} type="button" disabled={empty} onClick={()=>send([simulateGift(name,g.key,1)])}>{g.label}</button>)}
                  </div>
                </div>
              </fieldset>
            </form>
          </section>
          <section className="panel">
            <div className="row"><h2>Pelanggan aktif</h2><em>{customers.length}</em></div>
            {customers.length ? <div className="people">{customers.map(c=><span key={c.id} style={{cursor:'pointer'}} title="Klik untuk jadikan target nama penonton" onClick={()=>rename(c.username)}>{c.username}</span>)}</div> :
              <p>{simulator && status==='ready'?'Mulai sesi, lalu kirim komentar “bakso 1”.':'Belum ada pesanan aktif.'}</p>}
            {scores.length>0 && <div className="ranking"><h3>Skor tertinggi</h3>{scores.slice(0,3).map((s,i)=>
              <div className="row" key={s.id}><span>{i+1}. {s.username}</span><strong>{s.points} poin</strong></div>)}</div>}
          </section>
        </div>
        <div hidden={tab!=='live'}>
          {operator && !issue && <LiveRulesPanel operator={operator} liveDisabled={unavailable} applyLive={applyLive}/>}
        </div>
        <div hidden={tab!=='sound'}>
          <Ambience key={session?.sessionId} sound={session?.state?.ambience} disabled={unavailable} post={post}/>
        </div>
        <div hidden={tab!=='core'}>
          {operator && !issue && <>
            <TunnelPanel operator={operator} localUrl={url} externalGameActive={externalGameActive} onControl={controlTunnel}/>
            <CoreSettingsPanel operator={operator} disabled={unavailable || status!=='ready'} apply={apply}/>
          </>}
        </div>
      </article>
      <aside>
        <div className="row">
          <h2>Pratinjau game</h2>
          <div className="preview-head">
            <small>9 : 16</small>
            <button type="button" className="preview-toggle" aria-pressed={!previewVisible} onClick={togglePreviewVisible}>
              {previewVisible ? 'Sembunyikan' : 'Tampilkan'}
            </button>
          </div>
        </div>
        {previewVisible ? <iframe ref={iframeRef} name={previewName} title={operator?.gameTitle ?? 'Warung Bakso Nusantara'} src="/game"
          onLoad={()=>{
            if (previewSound) {
              iframeRef.current?.contentWindow?.postMessage({type:'liveplay:preview-audio', enabled:true}, location.origin)
            }
            if (camMode !== 'default') {
              iframeRef.current?.contentWindow?.postMessage({type:'liveplay:camera-mode', mode:camMode}, location.origin)
            }
          }}/> : <div className="preview-off">
            <p>Pratinjau 3D disembunyikan (hemat CPU/GPU).</p>
            <button type="button" onClick={togglePreviewVisible}>Tampilkan pratinjau</button>
          </div>}
        <div className="tools">
          <button type="button" onClick={async()=>{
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
            onClick={()=>void toggleRecording()}>
            <Icon path={recRemaining !== null ? 'M6 6h12v12H6z' : 'M12 18a6 6 0 1 0 0-12 6 6 0 0 0 0 12z'}/>
            {recPreparing ? 'Menyiapkan…' : recRemaining !== null ? `Stop (${recRemaining}d)` : 'Rekam (AI)'}
          </button>
        </div>
        {previewVisible && (
          <div className="cam-bar" aria-label="Sudut kamera pratinjau">
            {([['default','Kamera: Auto'],['iso','Kamera: Iso 3D'],['closeup','Kamera: Koki'],['orbit','Kamera: Orbit']] as const).map(([m,lbl])=>(
              <button key={m} type="button" className={camMode===m?'tool-on':''} aria-pressed={camMode===m} onClick={()=>selectCamMode(m)}>{lbl}</button>
            ))}
          </div>
        )}
        {previewSound && externalGameActive && (
          <p className="aside-note">Tab/layar game lain terdeteksi; tab Chrome yang sama otomatis dibisukan agar tidak gema.</p>
        )}
        {recInfo && (
          <p className="aside-note">
            {recInfo.text}
            {recInfo.downloadUrl && <> · <a href={recInfo.downloadUrl} download={`eval-${operator?.gameId ?? 'warung-bakso'}.webm`}>Unduh .webm</a></>}
          </p>
        )}
      </aside>
    </main>
  </>
}
const root = createRoot(document.getElementById('root')!)
let generation = 0
root.render(<Dashboard key={generation}/>)
window.addEventListener('hashchange',()=>{
  if (!new URLSearchParams(location.hash.slice(1)).has('token')) return
  token = operatorToken(window)
  // Discard operator state and pending poll handlers from the previous session.
  root.render(<Dashboard key={++generation}/>)
})
