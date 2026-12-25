import {activityOf, type Snapshot} from '../../packages/client/index.ts'
import {displayRows, type DisplayState} from './health.ts'

export function DisplayPanel({session,operator}:{session?:Snapshot,operator:DisplayState}){
  const rows=displayRows(session?.sessionId,operator)
  const activity=!session?'Menunggu server':session.status==='running'
    ? activityOf(session)==='serving'?'Melayani pelanggan':'Menunggu pesanan'
    : {ready:'Belum mulai',paused:'Sesi dijeda',destroyed:'Sesi selesai'}[session.status]
  return <section className="panel health" aria-label="Monitor tampilan">
    <div className="row"><h2>Monitor tampilan</h2><span>{activity}</span></div>
    <div className="screens" aria-live="polite">
      {rows.map(row=><div key={row.key} data-kind={row.kind} data-status={row.status}>
        <div className="row">{row.title}<strong>{row.label}</strong></div>
        {row.hint && <p>{row.hint}</p>}
      </div>)}
    </div>
    <p>Periksa hasil siaran langsung di OBS atau LIVE Studio.</p>
  </section>
}
