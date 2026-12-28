import {useEffect,useState} from 'react'
import type {Operator} from '../../config.ts'
import type {Snapshot} from '../../../../packages/client/index.ts'

type Entry={id:string;category:string;subIntent:string;template:string;replyTemplate?:string;weight:number;enabled:boolean;source:string;ctaIntent?:'gift'|'follow'|'free'}
const categories=['JOIN','LIKE','LIKE_STREAK','SERVE','SERVE_LOYAL','FOLLOW','SHARE','GIFT_SMALL','GIFT_MID','GIFT_SULTAN','EGO_SPARK','CROWN_COUP','SNIPING','RANDOM_EVENT','IDLE_FUN','SOFT_CTA','PANTUN']
const styles=[['heboh-sultan','Heboh-Sultan'],['hangat-ramah','Hangat-Ramah'],['lucu-tongkrongan','Lucu-Tongkrongan'],['tenang','Tenang']] as const

export function SanjungPanel({operator,disabled,applyLive,request,session}:{
  operator:Operator;disabled:boolean
  applyLive:(rules:{cooldown:number;v5Dialogue?:boolean;dialogueStyle?:'heboh-sultan'|'hangat-ramah'|'lucu-tongkrongan'|'tenang';dramaEnabled?:boolean;joinEnabled?:boolean;duetEnabled?:boolean;dramaIntervalSec?:number;joinCooldownSec?:number})=>Promise<string>
  request:(path:string,body:unknown)=>Promise<Response>
  session?:Snapshot
}){
  const [entries,setEntries]=useState<Entry[]>([])
  const [category,setCategory]=useState('LIKE')
  const [template,setTemplate]=useState('')
  const [reply,setReply]=useState('')
  const [ctaIntent,setCtaIntent]=useState<'gift'|'follow'|'free'>('free')
  const [notice,setNotice]=useState('')
  const [busy,setBusy]=useState(false)
  const preset=operator.preset
  async function refresh(){
    const res=await request('dialogue',{action:'list'})
    if(!res.ok){setNotice('Bank dialog belum dapat dibaca.');return}
    const body=await res.json() as {entries?:Entry[]}
    setEntries(body.entries??[])
  }
  useEffect(()=>{void refresh()},[])
  async function live(patch:Record<string,unknown>){
    setBusy(true)
    try {setNotice(await applyLive({cooldown:preset.cooldown,...patch}))}
    finally {setBusy(false)}
  }
  async function mutate(body:Record<string,unknown>){
    setBusy(true)
    try {
      const response=await request('dialogue',body)
      setNotice(response.ok?'Bank dialog diperbarui.':'Entri ditolak atau ID sudah ada.')
      if(response.ok) await refresh()
    } catch {setNotice('Gagal menyimpan bank dialog.')}
    finally {setBusy(false)}
  }
  async function importPack(file:File){
    try {
      const parsed=JSON.parse(await file.text()) as {entries?:Entry[]}
      if(!Array.isArray(parsed.entries)) throw Error('invalid')
      const imported=parsed.entries.filter(e=>e.source==='custom').map(e=>({id:e.id,category:e.category,subIntent:e.subIntent,template:e.template,replyTemplate:e.replyTemplate,weight:e.weight,ctaIntent:e.ctaIntent}))
      if(imported.length>30) throw Error('too_many')
      await mutate({action:'import',entries:imported})
    } catch {setNotice('Format pack JSON tidak valid.')}
  }
  function exportPack(){
    const blob=new Blob([JSON.stringify({version:1,entries:entries.filter(e=>e.source==='custom')},null,2)],{type:'application/json'})
    const url=URL.createObjectURL(blob)
    const a=document.createElement('a');a.href=url;a.download='warung-bakso-dialogue-v1.json';a.click()
    setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  const shown=entries.filter(e=>e.category===category)
  return <section className="panel" aria-label="Interaksi SANJUNG V5">
    <h2>Interaksi S.A.N.J.U.N.G. V5</h2>
    <p>Bank {entries.length} kalimat · {session?.state?.director?.roomBand??'belum aktif'} · kejenuhan {Math.round((session?.state?.director?.overload??0)*100)}%</p>
    <fieldset disabled={disabled||busy}>
      <label><input type="checkbox" checked={Boolean(preset.v5Dialogue)} onChange={e=>void live({v5Dialogue:e.target.checked})}/> Aktifkan dialog V5</label>
      <label>Gaya koki <select value={preset.dialogueStyle??'heboh-sultan'} onChange={e=>void live({dialogueStyle:e.target.value})}>{styles.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
      <label><input type="checkbox" checked={preset.dramaEnabled??true} onChange={e=>void live({dramaEnabled:e.target.checked})}/> Drama warung acak</label>
      <label><input type="checkbox" checked={Boolean(preset.joinEnabled)} onChange={e=>void live({joinEnabled:e.target.checked})}/> Sambut penonton masuk</label>
      <label><input type="checkbox" checked={preset.duetEnabled??true} onChange={e=>void live({duetEnabled:e.target.checked})}/> Duet Gadis</label>
      <label>Jeda drama (detik) <input type="number" min="60" max="600" defaultValue={preset.dramaIntervalSec??120} onBlur={e=>{const n=Number(e.target.value);if(Number.isInteger(n)&&n>=60&&n<=600) void live({dramaIntervalSec:n})}}/></label>
      <label>Cooldown JOIN (detik) <input type="number" min="5" max="120" defaultValue={preset.joinCooldownSec??20} onBlur={e=>{const n=Number(e.target.value);if(Number.isInteger(n)&&n>=5&&n<=120) void live({joinCooldownSec:n})}}/></label>
    </fieldset>
    <details><summary>Bank Komentar · tambah, nonaktifkan, impor/ekspor</summary>
      <label>Kategori <select value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(c=><option key={c}>{c}</option>)}</select></label>
      <p>{shown.length} kalimat dalam kategori {category}</p>
      <div style={{maxHeight:200,overflowY:'auto'}}>{shown.map(e=><label key={e.id} style={{display:'block'}}>
        <input type="checkbox" checked={e.enabled} disabled={busy||disabled} onChange={event=>void mutate({action:'toggle',id:e.id,enabled:event.target.checked})}/>
        {e.template} <small>({e.id}{e.ctaIntent ? ` · ${e.ctaIntent}` : ''})</small>
      </label>)}</div>
      <form onSubmit={event=>{event.preventDefault();void mutate({action:'add',entry:{id:`custom_${Date.now().toString(36)}`,category,subIntent:'operator',template,replyTemplate:reply||undefined,weight:10,...(category==='SOFT_CTA'?{ctaIntent}:{})}});setTemplate('');setReply('')}}>
        {category==='SOFT_CTA' && <label>Tujuan ajakan <select value={ctaIntent} onChange={e=>setCtaIntent(e.target.value as typeof ctaIntent)}><option value="free">Interaksi gratis</option><option value="follow">Follow</option><option value="gift">Gift</option></select></label>}
        <label>Ucapan koki <input maxLength={78} value={template} onChange={e=>setTemplate(e.target.value)} placeholder="Halo Kak {name}, senang kamu datang!" required/></label>
        <label>Balasan Gadis (opsional) <input maxLength={68} value={reply} onChange={e=>setReply(e.target.value)}/></label>
        <button type="submit" disabled={busy||disabled}>Tambah kalimat</button>
      </form>
      <button type="button" onClick={exportPack}>Ekspor JSON custom</button>
      <label>Impor JSON custom <input type="file" accept=".json,application/json" onChange={e=>{const file=e.target.files?.[0];if(file)void importPack(file)}}/></label>
    </details>
    {notice && <output role="status">{notice}</output>}
  </section>
}
