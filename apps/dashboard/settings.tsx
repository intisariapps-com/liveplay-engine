import { useCallback, useEffect, useState } from 'react'
import { TunnelSettings } from './tunnel-settings.tsx'
import { readCoreConfig, readLive, type CoreConfiguration, type Operator } from './config.ts'

import { resolveIssue } from './access.ts'

type AccessIssue = ReturnType<typeof resolveIssue>
export function AccessPanel({state}:{state:AccessIssue|'missing'|'checking'}) {
  const checking = state==='checking'
  return <section className="settings panel access">
    <div className="row"><h2>Sumber &amp; pengaturan</h2>
      <em>{checking?'Memeriksa akses':'Terkunci'}</em>
    </div>
    {state==='network' ? <p role="status">Server lokal belum merespons. Pastikan LivePlay berjalan. Dashboard akan mencoba lagi otomatis.</p>
      : !checking && <div role="alert">
        <p>{state==='missing'?'Tautan dashboard pribadi diperlukan untuk membuka kontrol.':
          state==='expired'?'Tautan operator kedaluwarsa atau tidak valid.':'Akses ditolak. Gunakan alamat lokal dari terminal LivePlay.'}</p>
        <p>Di terminal LivePlay, ketik <kbd>link</kbd> lalu tekan <kbd>Enter</kbd>. Salin dan buka URL lengkap Dashboard pribadi di tab ini. Jangan bagikan tautan tersebut.</p>
      </div>}
  </section>
}

type Request = (path:string,body:unknown)=>Promise<Response>
export function useOperator(
  request:Request,
  enabled:boolean,
  onAuthExpired?:()=>Promise<boolean>
){
  const [operator,set] = useState<Operator>()
  const [issue,error] = useState<AccessIssue|''>('')
  const [saving,save] = useState(false)
  useEffect(()=>{
    if (!enabled || saving) return
    let active = true
    async function poll() {
      try {
        let response = await request('operator',{})
        if (response.status === 401 && onAuthExpired) {
          const synced = await onAuthExpired()
          if (synced && active) {
            response = await request('operator',{})
          }
        }
        if (!response.ok) {
          if (active) {
            const reason = resolveIssue(response.status)
            error(reason)
            if (reason!=='network') {
              set(undefined)
              clearInterval(timer)
            }
          }
          return
        }
        const state = await response.json()
        if (active) {set(state);error('')}
      } catch {
        if (active) error('network')
      }
    }
    void poll()
    const timer = setInterval(poll,3000)
    return ()=>{active=false;clearInterval(timer)}
  },[request,enabled,saving,onAuthExpired])
  async function apply(config:CoreConfiguration) {
    save(true)
    try {
      const activeGameId = operator?.gameId ?? 'warung-bakso'
      const merged:CoreConfiguration = operator
        ? activeGameId === 'warung-bakso'
          ? {
              mode: config.mode,
              ...(config.tikPort !== undefined ? {tikPort: config.tikPort} : {}),
              preset: {
                ...operator.preset,
                ...config.preset,
                npc: Boolean(config.preset.npc),
                tts: Boolean(config.preset.tts),
                queueS08: Boolean(config.preset.queueS08)
              }
            }
          : {
              mode: config.mode,
              ...(config.tikPort !== undefined ? {tikPort: config.tikPort} : {}),
              preset: {
                ...operator.preset,
                ...config.preset
              }
            }
        : config
      const response = await request('config',merged)
      const body = await response.json() as {result?:string; tikPort?:number;message?:string}
      if (response.status === 409) return body.message ?? 'Simpan sumber ditolak. Pastikan sesi sudah Siap lalu coba lagi.'
      if (!response.ok || body.result !== 'accepted') return 'Pengaturan ditolak.'
      set({
        ...(operator ?? {} as Operator),
        mode:merged.mode,
        tikPort:body.tikPort ?? merged.tikPort ?? operator?.tikPort ?? 21213,
        preset:merged.preset as Operator['preset'],
        connection:merged.mode==='tikfinity'?'connecting':'stopped'
      })
      return 'Tersimpan'
    } catch {
      return 'Pengaturan gagal disimpan.'
    } finally {
      save(false)
    }
  }
  async function applyLive(rules: Record<string, unknown>) {
    save(true)
    try {
      const response = await request('live',rules)
      if (!response.ok || (await response.json()).result !== 'accepted') return 'Pengaturan ditolak.'
      set({...operator!,preset:{...operator!.preset,...rules}})
      return 'Tersimpan'
    } catch {
      return 'Pengaturan gagal disimpan.'
    } finally {
      save(false)
    }
  }
  async function controlTunnel(action:'start'|'stop') {
    try {
      const response = await request('tunnel',{action})
      const body = await response.json() as {result?:string; tunnel?:Operator['tunnel']}
      if (!response.ok || body.result !== 'accepted') {
        return body.result === 'unavailable' ? 'Jalankan server melalui CLI untuk kontrol tunnel.' : 'Gagal mengubah status tunnel.'
      }
      if (body.tunnel) set(prev => prev ? {...prev, tunnel: body.tunnel} : prev)
      return action === 'start' ? 'Menyambungkan Cloudflare Tunnel…' : 'Tunnel dihentikan.'
    } catch {
      return 'Gagal menghubungi server lokal.'
    }
  }
  async function switchGame(gameId: string, force = false): Promise<'accepted' | 'busy' | 'failed'> {
    save(true)
    try {
      const response = await request('game/switch', {gameId, force})
      if (response.status === 409) return 'busy'
      if (!response.ok) return 'failed'
      const opRes = await request('operator', {})
      if (opRes.ok) {
        const nextOp = await opRes.json()
        set(nextOp)
        error('')
      }
      return 'accepted'
    } catch {
      return 'failed'
    } finally {
      save(false)
    }
  }
  function setLinkModeLocal(mode: 'local-https' | 'quick' | 'named') {
    set(prev => prev ? {...prev, linkMode: mode} : prev)
  }
  async function refreshOperator() {
    try {
      const response = await request('operator', {})
      if (response.ok) {set(await response.json());error('')}
    } catch { /* The regular poll can retry if the local server is reconnecting. */ }
  }
  return {operator,issue,saving,apply,applyLive,controlTunnel,switchGame,setLinkModeLocal,refreshOperator} as const
}

export function TunnelPanel({
  operator,
  localUrl,
  externalGameActive,
  onControl,
  request,
  onLinkModeSaved
}: {
  operator: Operator
  localUrl: string
  externalGameActive: boolean
  onControl: (action: 'start' | 'stop') => Promise<string>
  request?: (route: string, body?: unknown) => Promise<Response>
  onLinkModeSaved?: (mode: 'local-https' | 'quick' | 'named') => void
}) {
  const [copied, setCopied] = useState<'' | 'tunnel' | 'local'>('')
  const [busy, setBusy] = useState(false)
  const [statusNote, setStatusNote] = useState('')
  const [selectedMode, setSelectedMode] = useState<'local-https' | 'quick' | 'named'>(
    operator.linkMode ?? (operator.localHttpsEnabled ? 'local-https' : 'quick')
  )
  useEffect(() => {
    if (operator.linkMode) setSelectedMode(operator.linkMode)
  }, [operator.linkMode])
  const tunnelRequest = useCallback(async (route: string, body?: unknown) => {
    if (!request) return {ok: false, data: {error: 'Request tidak tersedia'}}
    const res = await request(route, body)
    const data = await res.json().catch(() => ({})) as {tunnelConfig?: {mode:'local-https'|'quick'|'named';url:string;hasToken:boolean;maskedToken:string;source:'dashboard'|'env'|'none'}; error?: string}
    if (res.ok && data.tunnelConfig?.mode) {
      setSelectedMode(data.tunnelConfig.mode)
      onLinkModeSaved?.(data.tunnelConfig.mode)
    }
    return {ok: res.ok, data}
  }, [request, onLinkModeSaved])
  const tunnel = operator.tunnel ?? {status: 'off' as const}
  const active = tunnel.status === 'ready' || tunnel.status === 'connecting'
  const localGameUrl = operator.localHttpsEnabled ? localUrl.replace(/\/game$/, '/game.html') : localUrl
  const badge = selectedMode === 'local-https'
    ? (operator.localHttpsEnabled ? 'HTTPS Lokal Aktif' : 'Siapkan HTTPS di Pengaturan Aplikasi')
    : {
        ready: 'Tunnel Aktif',
        connecting: 'Menyambungkan…',
        off: 'Tunnel Mati',
        error: 'Tunnel Gagal'
      }[tunnel.status]

  async function copy(text: string, kind: 'tunnel' | 'local') {
    try {
      await navigator.clipboard.writeText(text)
      setCopied(kind)
      setTimeout(() => setCopied(''), 3000)
    } catch {
      setStatusNote(text)
    }
  }

  async function switchLinkMode(nextMode: 'local-https' | 'quick' | 'named') {
    setSelectedMode(nextMode)
    if (!request || nextMode === 'named') return
    setBusy(true)
    const res = await tunnelRequest('tunnel/config', {action: 'save', mode: nextMode})
    setStatusNote(res.ok
      ? (nextMode === 'local-https'
          ? 'Mode HTTPS Lokal tersimpan & sinkron ke Jadwal Siklus LIVE (tanpa Tunnel).'
          : 'Mode Quick Tunnel tersimpan & sinkron ke Jadwal Siklus LIVE.')
      : (res.data.error || 'Gagal menyimpan mode tautan.'))
    setBusy(false)
  }

  return <section className="settings panel tunnel-panel">
    <div className="row">
      <h2>Tautan Siaran (LIVE Studio) &amp; Mode Jadwal</h2>
      <span className={'tunnel-badge ' + (selectedMode === 'local-https' ? (operator.localHttpsEnabled ? 'ready' : 'error') : tunnel.status)}>{badge}</span>
    </div>
    <p className="tunnel-meta">
      Layar eksternal LIVE Studio: <strong>{externalGameActive ? 'Terhubung' : 'Belum terdeteksi'}</strong> · Sinkron otomatis ke <strong>Jadwal Siklus LIVE</strong>: <strong>{selectedMode === 'local-https' ? 'HTTPS Lokal' : 'Cloudflare Tunnel'}</strong>
    </p>
    {tunnel.status === 'error' && tunnel.error && selectedMode !== 'local-https' && <p role="alert" className="tunnel-err">{tunnel.error}</p>}
    <div className="tunnel-list">
      <div className="tunnel-row">
        <span>Mode Tautan Siaran (Tersimpan Permanen)</span>
        <select
          aria-label="Mode Tautan Siaran"
          value={selectedMode}
          disabled={busy || (active && selectedMode !== 'local-https')}
          onChange={e => void switchLinkMode(e.target.value as 'local-https' | 'quick' | 'named')}
        >
          <option value="local-https">1. HTTPS Lokal (127.0.0.1/game.html · Tanpa Tunnel)</option>
          <option value="quick">2. Cloudflare Quick Tunnel (URL Acak trycloudflare.com)</option>
          <option value="named">3. Cloudflare Named Tunnel (Subdomain Tetap)</option>
        </select>
      </div>

      {selectedMode === 'local-https' ? (
        <div className="tunnel-row">
          <span>URL Siaran Lokal (Browser Source LIVE Studio)</span>
          <div className="tunnel-url">
            <input readOnly value={localGameUrl} aria-label="URL Game Lokal"/>
            <button type="button" onClick={() => void copy(localGameUrl, 'local')}>
              {copied === 'local' ? 'Tersalin' : 'Salin URL'}
            </button>
          </div>
          {!operator.localHttpsEnabled && <small>Siapkan sertifikat di tab <strong>Pengaturan Aplikasi</strong> agar tautan HTTPS lokal aktif.</small>}
        </div>
      ) : (
        <>
          <div className="tunnel-row">
            <span>URL Publik Tunnel (Browser Source LIVE Studio)</span>
            <div className="tunnel-url">
              <input readOnly value={tunnel.url ?? (tunnel.status === 'connecting' ? 'Menunggu tautan tunnel…' : 'Tunnel belum aktif')} aria-label="URL Publik Tunnel"/>
              <button type="button" disabled={!tunnel.url} onClick={() => tunnel.url && void copy(tunnel.url, 'tunnel')}>
                {copied === 'tunnel' ? 'Tersalin' : 'Salin Tunnel'}
              </button>
            </div>
          </div>
          <div className="tunnel-actions">
            <button type="button" className={active ? '' : 'send'} disabled={busy} onClick={async () => {
              setBusy(true)
              setStatusNote(await onControl(active ? 'stop' : 'start'))
              setBusy(false)
            }}>
              {busy ? 'Memproses…' : active ? 'Matikan Tunnel' : 'Nyalakan Tunnel'}
            </button>
            {statusNote && <span role="status">{statusNote}</span>}
          </div>
          {selectedMode === 'named' && request && <TunnelSettings disabled={active} request={tunnelRequest}/>}
        </>
      )}
      {selectedMode === 'local-https' && statusNote && <span role="status">{statusNote}</span>}
    </div>
  </section>
}

export function CoreSettingsPanel({operator,disabled,apply}:{
  operator:Operator, disabled:boolean,
  apply:(data:CoreConfiguration)=>Promise<string>
}) {
  const [info,notify] = useState('')
  const [subTab, setSubTab] = useState<'source' | 'diag'>('source')
  const [draft,select] = useState(operator.mode)
  const activePort = operator.tikPort ?? 21213
  const [portDraft, setPortDraft] = useState(String(activePort))
  const activeGameId = operator.gameId ?? 'warung-bakso'
  const activeGameMeta = operator.games?.find(g => g.gameId === activeGameId)
  const isWarung = activeGameMeta?.capabilities?.coreLimitField ?? (activeGameId === 'warung-bakso')
  const {preset} = operator
  const diagnostics=operator.tikfinityDiagnostics
  useEffect(() => {
    select(operator.mode)
    setPortDraft(String(operator.tikPort ?? 21213))
  }, [operator.mode, operator.tikPort, activeGameId])
  const connLabel = {
    connected: `TikFinity :${activePort} Terhubung`,
    connecting: `Menyambungkan :${activePort}…`,
    retrying: `Mencoba ulang :${activePort}…`,
    stopped: 'Simulator Lokal'
  }[operator.connection]
  return <section className="settings panel">
    <div className="row">
      <h2>Sumber &amp; pengaturan dasar</h2>
      <span className={'tunnel-badge ' + (operator.connection === 'connected' ? 'ready' : operator.mode === 'tikfinity' ? 'connecting' : 'off')}>
        {connLabel}
      </span>
    </div>
    <div className="panel-subtabs" role="tablist" aria-label="Sub-bagian Koneksi dan Sumber">
      <button type="button" role="tab" aria-selected={subTab === 'source'} onClick={() => setSubTab('source')}>Sumber &amp; Pengaturan</button>
      <button type="button" role="tab" aria-selected={subTab === 'diag'} onClick={() => setSubTab('diag')}>Diagnostik TikFinity</button>
    </div>
    {subTab === 'diag' ? <div className="tikfinity-health" role="status">
      <p><strong>Status koneksi:</strong> {connLabel}</p>
      <p><strong>Mode aktif:</strong> {operator.mode === 'tikfinity' ? `TikFinity WebSocket (port ${activePort})` : 'Simulator Lokal'}</p>
      <p><strong>Frame WebSocket:</strong> {diagnostics?.framesReceived ?? 0} masuk · {diagnostics?.eventsMapped ?? 0} event terpetakan</p>
      {diagnostics?.lastInvalidFrame && <p><strong>Frame tidak valid terakhir:</strong> {diagnostics.lastInvalidFrame.detail}</p>}
      <small>Jika status belum terhubung saat mode TikFinity aktif, pastikan aplikasi TikFinity Desktop berjalan dan WebSocket server aktif pada port {activePort}.</small>
    </div> : <>
    {disabled && <p>Pengaturan utama dapat diubah saat sesi siap (tekan Reset dahulu).</p>}
    <form onChange={()=>notify('')} onSubmit={async e=>{
      e.preventDefault()
      if (disabled) return
      const data = readCoreConfig(new FormData(e.currentTarget), activeGameId, preset as Record<string, unknown>)
      notify(data ? await apply(data) : 'Periksa data pengaturan.')
    }}>
      <fieldset disabled={disabled}>
        {isWarung && <>
          <input type="hidden" name="cooldown" value={preset.cooldown ?? 0}/>
          <input type="hidden" name="npc" value={preset.npc?'on':'off'}/>
          <input type="hidden" name="tts" value={preset.tts?'on':'off'}/>
          <input type="hidden" name="ttsEngine" value={preset.ttsEngine??'neural-edge'}/>
          <input type="hidden" name="queueS08" value={preset.queueS08?'on':'off'}/>
        </>}
        <label>Sumber interaksi
          <select name="mode" value={draft} onChange={e=>select(e.target.value as Operator['mode'])}>
            <option value="simulator">Simulator lokal</option>
            <option value="tikfinity">TikFinity (eksperimental)</option>
          </select>
        </label>
        {draft === 'tikfinity' ? (
          <label>Port WebSocket TikFinity (1024–65535)
            <input name="tikPort" type="number" required min="1024" max="65535" value={portDraft} onChange={e => setPortDraft(e.target.value)}/>
          </label>
        ) : (
          <input type="hidden" name="tikPort" value={portDraft}/>
        )}
        <label>Kualitas tampilan
          <select name="quality" defaultValue={preset.quality ?? 'medium'}>
            <option value="low">Rendah</option>
            <option value="medium">Sedang</option>
            <option value="high">Tinggi</option>
          </select>
        </label>
        {isWarung && (
          <label>Batas pelanggan
            <input name="limit" type="number" required min="1" max="30" defaultValue={preset.limit ?? 30}/>
          </label>
        )}
        <label>Kata diblokir
          <input name="blocked" placeholder="Pisahkan dengan koma" maxLength={500} defaultValue={preset.blocked ?? ''}/>
        </label>
        <label>ID hadiah
          <input name="giftId" placeholder="Kosong untuk semua" maxLength={64} defaultValue={preset.giftId ?? ''}/>
        </label>
        {draft==='tikfinity' && <p>TikFinity aktif untuk {operator.gameTitle ?? activeGameId}. Menyimpan pilihan ini akan menyambungkan WebSocket lokal <code>ws://127.0.0.1:{portDraft || 21213}/</code> dan menonaktifkan simulasi.</p>}
        {operator.mode==='tikfinity' && <div className="tikfinity-health" aria-live="polite">
          <strong>Diagnostik TikFinity · port {activePort}</strong>
          {!diagnostics ? <p>Diagnostik frame belum tersedia. Pastikan LivePlay sudah memakai build terbaru.</p> : <>
            <p>Frame masuk: {diagnostics.framesReceived} · event valid: {diagnostics.eventsMapped}</p>
            {operator.connection==='retrying' && <p role="alert">WebSocket belum tersambung. Pastikan TikFinity Desktop membuka WebSocket pada port {activePort}; LivePlay mencoba ulang otomatis.</p>}
            {operator.connection==='connecting' && <p>Handshake ke TikFinity Desktop sedang dicoba pada port {activePort}.</p>}
            {operator.connection==='connected' && diagnostics.framesReceived===0 && <p>Socket tersambung, tetapi belum ada frame masuk. Pastikan TikFinity sedang meneruskan event; kirim event uji hanya saat aman.</p>}
            {operator.connection==='connected' && diagnostics.framesReceived>0 && diagnostics.eventsMapped===0 && <p>Frame diterima tetapi belum ada event valid. Periksa format/versi payload TikFinity.</p>}
            {diagnostics.eventsMapped>0 && <p>Event valid terakhir: {diagnostics.lastEventAt ? new Date(diagnostics.lastEventAt).toLocaleTimeString() : '—'}.</p>}
            {diagnostics.lastInvalidFrame && <small>Frame terakhir yang ditolak ({new Date(diagnostics.lastInvalidFrame.at).toLocaleTimeString()}): {diagnostics.lastInvalidFrame.detail}</small>}
          </>}
        </div>}
        <button className="send">Simpan pengaturan</button>
      </fieldset>
      <span role="status">{info}</span>
    </form>
    </>}
  </section>
}

export function LiveRulesPanel({operator,liveDisabled,applyLive}:{
  operator:Operator, liveDisabled:boolean,
  applyLive:(rules:{cooldown:number,serveIntervalSec:number,npc:boolean,npcCount:number,maxBowls:number,autoCleanSec:number,tts:boolean,ttsEngine:'browser'|'neural-edge'|'azure-tts',queueS08:boolean,autoCam:boolean,giftPoints:boolean,giftMode:'v4-hype'|'v3-legacy',eatDurationSec:number,dashAnimationMode:string,nonFollowerOrderLimit:0|2|'unlimited',microChallengesEnabled:boolean,microChallengeIntervalSec:number})=>Promise<string>
}) {
  const [liveInfo,notifyLive] = useState('')
  const {preset} = operator
  const azureReady = Boolean(operator.ttsAudio?.azure.configured)
  return <section className="settings panel">
    <div className="row"><h2>Aturan Gameplay (tanpa reset)</h2></div>
    <p>Pengaturan di bawah ini dapat diubah kapan saja saat sesi sedang berjalan atau dijeda.</p>
    <form onChange={()=>notifyLive('')} onSubmit={async e=>{
      e.preventDefault()
      if (liveDisabled) return
      const data = new FormData(e.currentTarget)
      const challengeToggle = e.currentTarget.elements.namedItem('microChallengesEnabled') as HTMLInputElement|null
      data.set('microChallengesEnabled', challengeToggle?.checked ? 'on' : 'off')
      const rules = readLive(data)
      notifyLive(rules ? await applyLive(rules) : 'Periksa nilai aturan langsung.')
    }}>
      <fieldset disabled={liveDisabled}>
        <label>Bersih otomatis
          <select name="autoCleanMode" defaultValue={(preset.maxBowls??3)>0&&(preset.autoCleanSec??5)>0?'on':'off'} onChange={e=>{
            const form=e.currentTarget.form
            if(!form) return
            const on=e.currentTarget.value==='on'
            const bowls=form.elements.namedItem('maxBowls') as HTMLInputElement|null
            const sec=form.elements.namedItem('autoCleanSec') as HTMLInputElement|null
            if(bowls) bowls.value=on?'3':'0'
            if(sec) sec.value=on?'5':'0'
          }}>
            <option value="on">Aktif</option>
            <option value="off">Mati</option>
          </select>
        </label>
        <input type="hidden" name="tts" value={preset.tts ? 'on' : 'off'}/>
        <input type="hidden" name="ttsEngine" value={preset.ttsEngine ?? 'neural-edge'}/>
        <label>🎬 Auto-Cam (Auto-Director 13 dtk)
          <select key={'autocam-'+String(preset.autoCam??true)} name="autoCam" defaultValue={(preset.autoCam??true)?'on':'off'}>
            <option value="on">Aktif (otomatis)</option>
            <option value="off">Mati (kunci Front Hero)</option>
          </select>
        </label>
        <input type="hidden" name="giftMode" value="v4-hype"/>
        <label>👑 Poin Gift
          <select name="giftPoints" value="on" onChange={() => {}}>
            <option value="on">Aktif (+2 s/d +500 poin · 6-Tier T1–T6)</option>
          </select>
        </label>
        <label>Teguran &amp; jam makan S08 (8d/15d)
          <select name="queueS08" defaultValue={preset.queueS08?'on':'off'}>
            <option value="off">Mati (bawaan)</option>
            <option value="on">Aktif</option>
          </select>
        </label>
        <label>Tamu NPC (0 = mati, maks 15)
          <input name="npcCount" type="number" required min="0" max="15" defaultValue={preset.npcCount??(preset.npc?1:0)}/>
        </label>
        <label>Jeda pesanan (detik)
          <input name="cooldown" type="number" required min="0" max="120" defaultValue={preset.cooldown}/>
        </label>
        <label>Jeda antar penyajian reguler (detik)
          <input key={'serve-interval-'+String(preset.serveIntervalSec??0)} name="serveIntervalSec" type="number" required min="0" max="120" step="1" defaultValue={preset.serveIntervalSec??0}/>
          <small>Jarak minimum antar sajian reguler dan NPC. VIP tidak ikut jeda ini; 0 = tanpa jeda tambahan.</small>
        </label>
        <label>Tinggi mangkuk (0 = mati)
          <input name="maxBowls" type="number" required min="0" max="15" defaultValue={preset.maxBowls??3}/>
        </label>
        <label>Auto-bersih (detik)
          <input name="autoCleanSec" type="number" required min="0" max="60" defaultValue={preset.autoCleanSec??5}/>
        </label>
        <label>Mode saat durasi makan habis
          <select name="autoTimeoutMode" defaultValue={(preset as {autoTimeoutMode?: string}).autoTimeoutMode ?? 'NEUTRAL_LEAVE'}>
            <option value="NEUTRAL_LEAVE">NEUTRAL_LEAVE — Keluar Normal (Aman)</option>
            <option value="GRACE_DASH">GRACE_DASH — 65% Normal / 35% Kabur Lucu</option>
            <option value="STRICT_PAY">STRICT_PAY — Belum BAYAR = DINE_AND_DASH</option>
          </select>
        </label>
        <label>Durasi makan (5–60 detik)
          <input name="eatDurationSec" type="number" required min="5" max="60" step="1" defaultValue={(preset as {eatDurationSec?: number}).eatDurationSec ?? (preset.queueS08 ? 15 : 5)}/>
        </label>
        <label>Gaya Papan Menu 9:16 (Anti-Static)
          <select name="menuStyle" defaultValue={(preset as {menuStyle?: string}).menuStyle ?? 'book'}>
            <option value="book">Buku Menu 2-Halaman (Default)</option>
            <option value="ticker-compact">Pita 3 Gift Bergilir (6 detik)</option>
            <option value="minimal-fyp">Satu Perintah Warung Bergilir (6 detik)</option>
          </select>
        </label>
        <label>Gaya pose kabur (DINE_AND_DASH)
          <select name="dashAnimationMode" defaultValue={(preset as {dashAnimationMode?: string;dashAnimsEnabled?: boolean}).dashAnimationMode ?? ((preset as {dashAnimsEnabled?: boolean}).dashAnimsEnabled === false ? 'off' : 'random')}>
            <option value="random">Acak anti-repeat (default)</option>
            <option value="CHEF_LADLE_CHASE">Zig-zag panik</option>
            <option value="SLIP_FALL">Miring terpeleset</option>
            <option value="DISHWASH_PENALTY">Gerak gosok cepat</option>
            <option value="SNEAK_SPOTLIGHT">Jalan jinjit</option>
            <option value="LEFT_SHOE_DASH">Lari terpincang</option>
            <option value="PET_CHASE">Lompat panik</option>
            <option value="off">Mati — keluar normal</option>
          </select>
        </label>
        <label>Jatah order tanpa follow
          <select name="nonFollowerOrderLimit" defaultValue={String((preset as {nonFollowerOrderLimit?: number|'unlimited'}).nonFollowerOrderLimit ?? 2)}>
            <option value="0">0 order bebas — wajib follow dari awal</option>
            <option value="2">2 order bebas — order ke-3 wajib follow</option>
            <option value="unlimited">Tanpa batas — follow tidak diwajibkan</option>
          </select>
          <small>Prioritas layanan tetap terpisah: VIP → follower → lainnya.</small>
        </label>
        <label className="sim-toggle" style={{gridColumn: '1 / -1'}}>
          <input key={'micro-challenges-'+String((preset as {microChallengesEnabled?: boolean}).microChallengesEnabled !== false)} type="checkbox" name="microChallengesEnabled" defaultChecked={(preset as {microChallengesEnabled?: boolean}).microChallengesEnabled !== false}/>
          <span>Aktifkan micro-challenge (mandiri dari dialog V5 dan drama)</span>
        </label>
        <label>Jarak minimum antar pembukaan tantangan (detik)
          <input key={'micro-challenge-interval-'+String((preset as {microChallengeIntervalSec?: number}).microChallengeIntervalSec ?? 120)} name="microChallengeIntervalSec" type="number" required min="60" max="600" step="1" defaultValue={(preset as {microChallengeIntervalSec?: number}).microChallengeIntervalSec ?? 120}/>
        </label>
        <button className="send">Simpan aturan gameplay</button>
      </fieldset>
      <span role="status">{liveInfo}</span>
    </form>
  </section>
}
