import {useState} from 'react'
import type {PanjatSnapshot} from '../../../../packages/client/panjat-pinang.ts'
import {sessionControlDefaults, type SessionControlConfig} from '../../../../games/panjat-pinang/session-control.ts'
import {McQaPanel} from './mc-qa-panel.tsx'

export function SessionBreakPanel({session, settings, showSettings, disabled, applyLive, request}: {
  session?: PanjatSnapshot
  settings?: SessionControlConfig
  showSettings: boolean
  disabled: boolean
  applyLive: (rules: Record<string, unknown>) => Promise<string>
  request: (path: string, body: unknown) => Promise<Response>
}) {
  const config = {...sessionControlDefaults, ...settings}
  const state = session?.state?.sessionControl
  const isBreak = Boolean(state?.phase.startsWith('break-'))
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [subTab, setSubTab] = useState<'rules' | 'mc-qa'>('rules')
  const actionDisabled = disabled || busy || session?.status !== 'running' || session?.state?.liveSession?.phase === 'closed'
  async function act(action: string) {
    if (!session || busy) return
    setBusy(true)
    try {
      const response = await request('host', {sessionId: session.sessionId, requestId: crypto.randomUUID(), action})
      setNote(response.ok ? 'Kontrol sesi diterapkan.' : 'Sesi sudah berubah. Periksa progres terbaru.')
    } catch { setNote('Kontrol belum terkirim. Periksa koneksi.') }
    finally { setBusy(false) }
  }
  return <>
  {showSettings && <div className="panel-subtabs" role="tablist" aria-label="Sub-bagian Sesi Istirahat">
    <button type="button" role="tab" aria-selected={subTab === 'rules'} onClick={() => setSubTab('rules')}>Aturan Istirahat</button>
    <button type="button" role="tab" aria-selected={subTab === 'mc-qa'} onClick={() => setSubTab('mc-qa')}>Tanya Jawab MC (AI)</button>
  </div>}
  {(!showSettings || subTab === 'rules') && <section className="settings panel">
    <h2>Sesi Istirahat</h2>
    {state?.phase === 'calling' && <p role="status">@{state.username}, ketik HADIR · {Math.ceil(state.remainingMs / 1000)} detik</p>}
    {state?.phase === 'countdown' && <p role="status">@{state.username} mulai dalam {Math.ceil(state.remainingMs / 1000)}</p>}
    {isBreak && <>
      <p role="status">Istirahat {state?.breakNumber} · {state?.phase === 'break-tap' ? 'Tap layar' : state?.phase === 'break-comments' ? 'Komentar baru' : state?.phase === 'break-reading' ? 'Bacakan komentar' : state?.phase === 'break-qa' ? 'Tanya Jawab MC' : 'Istirahat selesai'} · {state?.progress} / {state?.target} · {Math.ceil((state?.remainingMs ?? 0) / 1000)} detik</p>
      <div className="row">
        <button disabled={actionDisabled} onClick={() => void act(`pp-resume-${state?.id}`)}>Lanjut antrean</button>
        <button disabled={actionDisabled || state?.phase === 'break-result'} onClick={() => void act(`pp-extend-${state?.id}`)}>Perpanjang 15 detik</button>
      </div>
      {state?.phase === 'break-reading' && <ul>{state.comments.map(c => <li key={c.id}>
        <strong>{c.username}</strong> {c.text}{' '}
        <button disabled={actionDisabled || state.reading?.id === c.id} onClick={() => void act(`pp-read-${state.id}-${c.id}`)}>Bacakan</button>
      </li>)}</ul>}
    </>}
    {showSettings && <form key={JSON.stringify(config)} onSubmit={async e => {
      e.preventDefault()
      const data = new FormData(e.currentTarget)
      const sessionBreak = {...config, enabled: data.get('enabled') === 'on', mode: String(data.get('mode'))}
      for (const key of ['every', 'baseTarget', 'increment', 'tapSec', 'commentTarget', 'commentSec'] as const) {
        sessionBreak[key] = Number(data.get(key))
      }
      setBusy(true)
      try {setNote(await applyLive({sessionBreak}))}
      catch {setNote('Pengaturan belum tersimpan. Periksa koneksi.')}
      finally {setBusy(false)}
    }}>
      <fieldset disabled={disabled || busy}>
        <label><input name="enabled" type="checkbox" defaultChecked={config.enabled}/> Aktifkan sesi istirahat</label>
        <label>Istirahat setiap peserta selesai
          <input name="every" type="number" min={1} max={10} defaultValue={config.every} required/>
        </label>
        <label>Mode istirahat<select name="mode" defaultValue={config.mode}>
          <option value="tap">Target tap layar</option>
          <option value="read-comments">Bacakan komentar</option>
          <option value="mc-qa">Tanya Jawab MC (AI Sidecar)</option>
        </select></label>
        {([
          ['baseTarget', 'Target tap pertama', 1000], ['increment', 'Kenaikan target tiap istirahat tap', 1],
          ['tapSec', 'Batas waktu tap (detik)', 1], ['commentTarget', 'Komentar baru dari akun berbeda', 1],
          ['commentSec', 'Batas waktu komentar pengganti (detik)', 1]
        ] as const).map(([key, label, min]) => <label key={key}>{label}
          <input name={key} type="number" min={min} max={1000000000} defaultValue={config[key]} required/>
        </label>)}
        <button type="submit" className="send">Simpan sesi istirahat</button>
      </fieldset>
      <p>Pengaturan berlaku pada pergantian berikutnya. Istirahat aktif mengikuti pengaturan saat dimulai.</p>
    </form>}
    {note && <output role="status">{note}</output>}
  </section>}
  {showSettings && subTab === 'mc-qa' && <McQaPanel
    disabled={disabled}
    request={request}
    ttsEnabled={session?.state?.audio?.tts}
    ttsEngine={session?.state?.audio?.ttsEngine}
    breakEnabled={config.enabled}
    breakMode={config.mode}
  />}
  </>
}
