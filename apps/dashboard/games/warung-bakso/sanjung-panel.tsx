import {useState} from 'react'
import type {Operator} from '../../config.ts'
import type {Snapshot} from '../../../../packages/client/index.ts'
import {SanjungBankIo} from '../../components/sanjung-bank-io.tsx'
import {OtherChatKeywordsPanel} from './other-chat-keywords-panel.tsx'

const styles=[['heboh-sultan','Heboh-Sultan'],['hangat-ramah','Hangat-Ramah'],['lucu-tongkrongan','Lucu-Tongkrongan'],['tenang','Tenang']] as const

export function SanjungPanel({operator,disabled,applyLive,request,session}:{
  operator:Operator;disabled:boolean
  applyLive:(rules:{cooldown:number;v5Dialogue?:boolean;otherChatReplyEnabled?:boolean;dialogueStyle?:'heboh-sultan'|'hangat-ramah'|'lucu-tongkrongan'|'tenang';dramaEnabled?:boolean;joinEnabled?:boolean;duetEnabled?:boolean;dramaIntervalSec?:number;joinCooldownSec?:number})=>Promise<string>
  request:(path:string,body:unknown)=>Promise<Response>
  session?:Snapshot
}){
  const [bankCount,setBankCount]=useState(0)
  const [notice,setNotice]=useState('')
  const [busy,setBusy]=useState(false)
  const preset=operator.preset

  async function live(patch:Record<string,unknown>){
    setBusy(true)
    try {setNotice(await applyLive({cooldown:preset.cooldown,...patch}))}
    finally {setBusy(false)}
  }

  return <section className="settings panel sanjung-panel" aria-label="Interaksi SANJUNG V5">
    <div className="row">
      <h2>Interaksi S.A.N.J.U.N.G. V5</h2>
      <em>Bank {bankCount} kalimat · {session?.state?.director?.roomBand??'belum aktif'} · kejenuhan {Math.round((session?.state?.director?.overload??0)*100)}%</em>
    </div>
    <fieldset className="sanjung-group" disabled={disabled||busy}>
      <div className="sanjung-toggles">
        <label className="sim-toggle"><input type="checkbox" checked={Boolean(preset.v5Dialogue)} onChange={e=>void live({v5Dialogue:e.target.checked})}/><span>Aktifkan dialog V5</span></label>
        <label className="sim-toggle"><input type="checkbox" checked={Boolean(preset.otherChatReplyEnabled)} onChange={e=>void live({otherChatReplyEnabled:e.target.checked})}/><span>Jawab chat di luar perintah</span></label>
        <label className="sim-toggle"><input type="checkbox" checked={preset.dramaEnabled??true} onChange={e=>void live({dramaEnabled:e.target.checked})}/><span>Drama warung acak</span></label>
        <label className="sim-toggle"><input type="checkbox" checked={Boolean(preset.joinEnabled)} onChange={e=>void live({joinEnabled:e.target.checked})}/><span>Sambut penonton masuk</span></label>
        <label className="sim-toggle"><input type="checkbox" checked={preset.duetEnabled??true} onChange={e=>void live({duetEnabled:e.target.checked})}/><span>Duet Gadis</span></label>
      </div>
      <div className="sanjung-fields">
        <label>Gaya koki
          <select value={preset.dialogueStyle??'heboh-sultan'} onChange={e=>void live({dialogueStyle:e.target.value})}>{styles.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select>
        </label>
        <label>Jeda drama (detik)
          <input type="number" min="60" max="600" defaultValue={preset.dramaIntervalSec??120} onBlur={e=>{const n=Number(e.target.value);if(Number.isInteger(n)&&n>=60&&n<=600) void live({dramaIntervalSec:n})}}/>
        </label>
        <label>Cooldown JOIN (detik)
          <input type="number" min="5" max="120" defaultValue={preset.joinCooldownSec??20} onBlur={e=>{const n=Number(e.target.value);if(Number.isInteger(n)&&n>=5&&n<=120) void live({joinCooldownSec:n})}}/>
        </label>
      </div>
    </fieldset>
    <SanjungBankIo gameId="warung-bakso" disabled={disabled||busy} request={request} onCountChange={setBankCount} dialogueStyle={preset.dialogueStyle??'heboh-sultan'}/>
    <OtherChatKeywordsPanel disabled={disabled||busy} request={request}/>
    {notice && <output role="status">{notice}</output>}
  </section>
}
