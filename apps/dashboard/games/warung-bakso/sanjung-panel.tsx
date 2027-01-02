import {useState} from 'react'
import type {Operator} from '../../config.ts'
import type {Snapshot} from '../../../../packages/client/index.ts'
import {SanjungBankIo} from '../../components/sanjung-bank-io.tsx'
import {OtherChatKeywordsPanel} from './other-chat-keywords-panel.tsx'

const builtInStyles:[string,string][]=[['heboh-sultan','Heboh-Sultan'],['hangat-ramah','Hangat-Ramah'],['lucu-tongkrongan','Lucu-Tongkrongan'],['tenang','Tenang']]
const builtInTones=new Set(['warm','flattery','comedy','hype','any'])
const toStyleSlug=(raw:string)=>raw.trim().toLowerCase().replace(/[^a-z0-9_\s-]+/g,'').replace(/\s+/g,'-').replace(/-+/g,'-').replace(/^-|-$/g,'').slice(0,32)
const formatStyleLabel=(slug:string)=>slug.split(/[-_]+/).filter(Boolean).map(w=>w[0].toUpperCase()+w.slice(1)).join(' ')

export function SanjungPanel({operator,disabled,applyLive,request,session}:{
  operator:Operator;disabled:boolean
  applyLive:(rules:{cooldown:number;v5Dialogue?:boolean;otherChatReplyEnabled?:boolean;dialogueStyle?:string;dramaEnabled?:boolean;joinEnabled?:boolean;duetEnabled?:boolean;dramaIntervalSec?:number;joinCooldownSec?:number})=>Promise<string>
  request:(path:string,body:unknown)=>Promise<Response>
  session?:Snapshot
}){
  const [bankCount,setBankCount]=useState(0)
  const [dbTones,setDbTones]=useState<string[]>([])
  const [newStyle,setNewStyle]=useState('')
  const [notice,setNotice]=useState('')
  const [busy,setBusy]=useState(false)
  const [subTab,setSubTab]=useState<'controls'|'bank'|'keywords'>('controls')
  const preset=operator.preset
  const activeStyle=preset.dialogueStyle??'heboh-sultan'
  const builtInIds=new Set(builtInStyles.map(([id])=>id))
  const customSlugs=[...new Set([
    ...dbTones.filter(t=>!builtInTones.has(t)&&!builtInIds.has(t)),
    ...(!builtInIds.has(activeStyle)?[activeStyle]:[])
  ])].sort()
  const styleOptions:[string,string][]=[...builtInStyles,...customSlugs.map(slug=>[slug,`${formatStyleLabel(slug)} (Custom)`] as [string,string])]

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
    <div className="panel-subtabs" role="tablist" aria-label="Sub-bagian Dialog SANJUNG">
      <button type="button" role="tab" aria-selected={subTab==='controls'} onClick={()=>setSubTab('controls')}>Kontrol &amp; Gaya</button>
      <button type="button" role="tab" aria-selected={subTab==='bank'} onClick={()=>setSubTab('bank')}>Bank SQLite ({bankCount})</button>
      <button type="button" role="tab" aria-selected={subTab==='keywords'} onClick={()=>setSubTab('keywords')}>Keyword Chat Luar</button>
    </div>
    <div hidden={subTab!=='controls'}>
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
          <select value={activeStyle} onChange={e=>void live({dialogueStyle:e.target.value})}>{styleOptions.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select>
        </label>
        <label>Tambah gaya custom
          <div style={{display:'flex',gap:'6px'}}>
            <input type="text" value={newStyle} placeholder="mis. gen-z-gaul" maxLength={32} onChange={e=>setNewStyle(e.target.value)}/>
            <button type="button" onClick={()=>{const slug=toStyleSlug(newStyle);if(slug.length>=2&&/^[a-z0-9]/.test(slug)){setNewStyle('');void live({dialogueStyle:slug})}else setNotice('Nama gaya minimal 2 huruf/angka (contoh: gen-z-gaul).')}}>Pakai</button>
          </div>
        </label>
        <label>Jeda drama (detik)
          <input type="number" min="60" max="600" defaultValue={preset.dramaIntervalSec??120} onBlur={e=>{const n=Number(e.target.value);if(Number.isInteger(n)&&n>=60&&n<=600) void live({dramaIntervalSec:n})}}/>
        </label>
        <label>Cooldown JOIN (detik, 3–60)
          <input type="number" min="3" max="60" defaultValue={preset.joinCooldownSec??10} onBlur={e=>{const n=Number(e.target.value);if(Number.isInteger(n)&&n>=3&&n<=60) void live({joinCooldownSec:n})}}/>
        </label>
      </div>
    </fieldset>
    </div>
    <div hidden={subTab!=='bank'}>
      <SanjungBankIo gameId="warung-bakso" disabled={disabled||busy} request={request} onCountChange={setBankCount} onTonesChange={setDbTones} dialogueStyle={activeStyle} hideImporter/>
    </div>
    <div hidden={subTab!=='keywords'}>
      <OtherChatKeywordsPanel disabled={disabled||busy} request={request}/>
    </div>
    {notice && <output role="status">{notice}</output>}
  </section>
}
