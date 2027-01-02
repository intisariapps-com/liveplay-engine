import {useEffect,useState} from 'react'
import type {OtherChatBucket} from '../../../../packages/game-sdk/other-chat-router.ts'
import {DashboardConfirmDialog} from '../../components/dashboard-confirm-dialog.tsx'

type Rule={id:number;keyword:string;bucket:OtherChatBucket;matchMode:'word'|'exact';enabled:boolean}
const buckets:readonly OtherChatBucket[]=['DROP_SILENT','OTHER_OFF_MENU','OTHER_HOW_TO','OTHER_GREET_BYE','OTHER_PRAISE','OTHER_RANDOM_SAFE']

export function OtherChatKeywordsPanel({disabled,request}:{disabled:boolean;request:(path:string,body:unknown)=>Promise<Response>}){
  const [rules,setRules]=useState<Rule[]>([])
  const [keyword,setKeyword]=useState('')
  const [bucket,setBucket]=useState<OtherChatBucket>('OTHER_OFF_MENU')
  const [matchMode,setMatchMode]=useState<'word'|'exact'>('word')
  const [busy,setBusy]=useState(false)
  const [notice,setNotice]=useState('')
  const [deleteId,setDeleteId]=useState<number|undefined>()

  async function refresh(){
    const response=await request('dialogue',{action:'keyword-list',gameId:'warung-bakso'})
    if(!response.ok) throw new Error('Aturan keyword belum dapat dibaca')
    const body=await response.json() as {rules?:Rule[]}
    setRules(body.rules??[])
  }
  useEffect(()=>{void refresh().catch(err=>setNotice(err instanceof Error?err.message:'Gagal membaca keyword'))},[])

  async function mutate(body:Record<string,unknown>,success:string){
    setBusy(true)
    try{
      const response=await request('dialogue',{...body,gameId:'warung-bakso'})
      const result=await response.json().catch(()=>({})) as {detail?:string}
      if(!response.ok) throw new Error(result.detail??'Perubahan keyword ditolak')
      await refresh()
      setNotice(success)
      return true
    }catch(err){setNotice(err instanceof Error?err.message:'Gagal mengubah keyword');return false}
    finally{setBusy(false)}
  }
  const pending=rules.find(rule=>rule.id===deleteId)
  return <details className="sanjung-bank" style={{marginTop:'10px'}}>
    <summary>Aturan keyword chat luar perintah ({rules.length})</summary>
    <div className="sanjung-bank-body" style={{display:'grid',gap:'10px',marginTop:'8px'}}>
      <p className="hint">Berlaku hanya untuk chat yang tidak dikenali parser Warung. Kata utuh tidak cocok di tengah kata lain. Aturan diam selalu didahulukan.</p>
      <form className="sanjung-form" onSubmit={event=>{
        event.preventDefault()
        void mutate({action:'keyword-add',rule:{keyword,bucket,matchMode}},'Keyword ditambahkan.').then(ok=>{if(ok)setKeyword('')})
      }}>
        <label>Keyword (2–40 karakter, maks 5 kata)
          <input value={keyword} onChange={event=>setKeyword(event.target.value)} maxLength={40} disabled={disabled||busy} required placeholder="misalnya: teh tarik"/>
        </label>
        <label>Respons
          <select value={bucket} onChange={event=>setBucket(event.target.value as OtherChatBucket)} disabled={disabled||busy}>
            {buckets.map(value=><option key={value} value={value}>{value}</option>)}
          </select>
        </label>
        <label>Cocokkan
          <select value={matchMode} onChange={event=>setMatchMode(event.target.value as 'word'|'exact')} disabled={disabled||busy}>
            <option value="word">Kata utuh</option><option value="exact">Seluruh kalimat persis</option>
          </select>
        </label>
        <button className="send" type="submit" disabled={disabled||busy||!keyword.trim()}>Tambah keyword</button>
      </form>
      <div className="sanjung-list">
        {rules.map(rule=><div key={rule.id} style={{display:'flex',alignItems:'center',gap:'8px',justifyContent:'space-between'}}>
          <label className="sim-toggle"><input type="checkbox" checked={rule.enabled} disabled={disabled||busy}
            onChange={event=>void mutate({action:'keyword-toggle',id:rule.id,enabled:event.target.checked},'Keyword diperbarui.')}/>
            <span><strong>{rule.keyword}</strong> · {rule.matchMode==='word'?'kata utuh':'persis'} → {rule.bucket}</span>
          </label>
          <button type="button" disabled={disabled||busy} onClick={()=>setDeleteId(rule.id)} aria-label={`Hapus keyword ${rule.keyword}`}>Hapus</button>
        </div>)}
      </div>
      {notice && <output role="status">{notice}</output>}
    </div>
    {pending && <DashboardConfirmDialog title="Hapus aturan keyword?"
      description={`Keyword “${pending.keyword}” tidak lagi mengubah respons chat Warung setelah dihapus.`}
      confirmLabel="Hapus keyword" destructive
      onConfirm={()=>{setDeleteId(undefined);void mutate({action:'keyword-delete',id:pending.id},'Keyword dihapus.')}}
      onCancel={()=>setDeleteId(undefined)}/>}
  </details>
}
