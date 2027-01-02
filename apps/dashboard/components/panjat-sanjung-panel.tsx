import {useState} from 'react'
import type {PanjatMcStyle} from '../../../games/panjat-pinang/preset.ts'
import {SanjungBankIo} from './sanjung-bank-io.tsx'

export function PanjatSanjungPanel({
  interaction,
  disabled,
  applyLive,
  request
}: {
  interaction?: {
    mcEnabled?: boolean
    turnWarningTts?: boolean
    mcStyle?: PanjatMcStyle
    idleCallSec?: number
    queueCueCooldownSec?: number
    joinEnabled?: boolean
    joinCooldownSec?: number
  }
  disabled: boolean
  applyLive: (rules: Record<string, unknown>) => Promise<string>
  request: (path: string, body: unknown) => Promise<Response>
}) {
  const [note, setNote] = useState('')
  const mcEnabled = interaction?.mcEnabled ?? true
  const turnWarningTts = interaction?.turnWarningTts ?? true
  const mcStyle: PanjatMcStyle = interaction?.mcStyle ?? 'heboh'
  const idleCallSec = interaction?.idleCallSec ?? 12
  const queueCueCooldownSec = interaction?.queueCueCooldownSec ?? 8
  const joinEnabled = interaction?.joinEnabled ?? true
  const joinCooldownSec = interaction?.joinCooldownSec ?? 20

  return (
    <section className="settings panel">
      <div className="row">
        <h2>Interaksi S.A.N.J.U.N.G. · MC 17-an</h2>
        <small>Kontrol ucapan reaktif tanpa reset</small>
      </div>
      <form onSubmit={async e => {
        e.preventDefault()
        const fd = new FormData(e.currentTarget)
        const next = {
          mcEnabled: fd.get('mcEnabled') === 'on',
          turnWarningTts: fd.get('turnWarningTts') === 'on',
          mcStyle: String(fd.get('mcStyle') ?? 'heboh') as PanjatMcStyle,
          idleCallSec: Math.max(6, Math.min(60, Number(fd.get('idleCallSec') ?? 12))),
          queueCueCooldownSec: Math.max(5, Math.min(60, Number(fd.get('queueCueCooldownSec') ?? 8))),
          joinEnabled: fd.get('joinEnabled') === 'on',
          joinCooldownSec: Math.max(5, Math.min(120, Number(fd.get('joinCooldownSec') ?? 20)))
        }
        setNote(await applyLive({interaction: next}))
      }}>
        <fieldset disabled={disabled}>
          <label className="sim-toggle">
            <input key={'mc-en-' + String(mcEnabled)} type="checkbox" name="mcEnabled" defaultChecked={mcEnabled}/>
            <span>Aktifkan komentar MC &amp; Warga 17-an</span>
          </label>
          <label className="sim-toggle">
            <input key={'mc-warn-' + String(turnWarningTts)} type="checkbox" name="turnWarningTts" defaultChecked={turnWarningTts}/>
            <span>Peringatan FOMO 15 detik terakhir giliran</span>
          </label>
          <label className="sim-toggle">
            <input key={'mc-join-' + String(joinEnabled)} type="checkbox" name="joinEnabled" defaultChecked={joinEnabled}/>
            <span>Sambut penonton masuk (JOIN)</span>
          </label>
          <label>Jeda sapaan penonton masuk (detik, 5–120)
            <input key={'mc-jcd-' + joinCooldownSec} type="number" name="joinCooldownSec" min={5} max={120} defaultValue={joinCooldownSec}/>
          </label>
          <label>Gaya Komentator MC
            <select key={'mc-style-' + mcStyle} name="mcStyle" defaultValue={mcStyle}>
              <option value="heboh">Heboh 17-an (Semangat)</option>
              <option value="santai">Santai &amp; Ramah</option>
              <option value="kompor">Kompor Duel (NAIK vs LICIN)</option>
            </select>
          </label>
          <label>Jeda ajakan antre &amp; kapur (detik, 6–60)
            <input key={'mc-idle-' + idleCallSec} type="number" name="idleCallSec" min={6} max={60} defaultValue={idleCallSec}/>
          </label>
          <label>Cooldown sambut VIP / antre (detik, 5–60)
            <input key={'mc-qcd-' + queueCueCooldownSec} type="number" name="queueCueCooldownSec" min={5} max={60} defaultValue={queueCueCooldownSec}/>
          </label>
          <button className="send">Simpan pengaturan interaksi</button>
        </fieldset>
        {note && <span role="status">{note}</span>}
      </form>
      <SanjungBankIo gameId="panjat-pinang" disabled={disabled} request={request}/>
    </section>
  )
}
