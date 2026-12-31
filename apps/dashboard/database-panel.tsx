import {useCallback, useEffect, useRef, useState} from 'react'
import {DashboardConfirmDialog} from './components/dashboard-confirm-dialog.tsx'

type UserRow={username:string;lastSeen:number;visits:number;comments:number;orders:number;follows?:number;gifts:number;totalLikes:number;totalCoins:number;followStatus?:'following'|'not_following'|'unknown';followObservedAt?:number}
type LeaderRow={username:string;points:number;servedOrders:number}
type DatabaseView={users:UserRow[];totalUsers:number;offset:number;pageSize:number;leaderboard:LeaderRow[]}
type Request=(path:string,body:unknown)=>Promise<Response>

function formatFollowStatus(status?:UserRow['followStatus']){
  if(status==='following') return 'Follower'
  if(status==='not_following') return 'Non-follower'
  return 'Belum diketahui'
}

export function DatabaseTab({active,onSelect}:{active:boolean;onSelect:()=>void}){
  return <div className="sb-section" role="tablist" aria-label="Data lokal"><div className="sb-title">Data</div><div className="sb-list">
    <button type="button" role="tab" aria-selected={active} className={active?'sb-item active':'sb-item'} onClick={onSelect}><span className="sb-ico">🗄️</span><span className="sb-text">Database Penonton</span></button>
  </div></div>
}

function formatTime(value:number){return value?new Date(value).toLocaleString('id-ID'):'—'}

export function DatabasePanel({request,gameId,gameTitle,source}:{request:Request;gameId:string;gameTitle:string;source:'simulator'|'tikfinity'}){
  const [selectedSource,setSelectedSource]=useState(source)
  const [search,setSearch]=useState('')
  const [view,setView]=useState<DatabaseView>()
  const [offset,setOffset]=useState(0)
  const [busy,setBusy]=useState(false)
  const [note,setNote]=useState('')
  const [pendingConfirm,setPendingConfirm]=useState<
    | {kind:'clear-source'}
    | {kind:'import-source';archive:unknown;fileName:string}
    | {kind:'reset-quota'}
    | undefined
  >(undefined)
  const [activeView,setActiveView]=useState<'profiles'|'leaderboard'>('profiles')
  const fileInput=useRef<HTMLInputElement>(null)
  const load=useCallback(async(nextOffset=0,nextSearch=search,nextSource=selectedSource)=>{
    setBusy(true)
    try{
      const response=await request('database/inspect',{gameId,source:nextSource,search:nextSearch,offset:nextOffset})
      const body=await response.json() as DatabaseView & {result?:string}
      if(!response.ok||body.result!=='accepted') throw new Error('Data database tidak dapat dibaca.')
      setView(body);setOffset(nextOffset);setNote('')
    }catch(error){setNote(error instanceof Error?error.message:'Gagal membaca database lokal.')}finally{setBusy(false)}
  },[gameId,request,search,selectedSource])
  useEffect(()=>{setSelectedSource(source);setOffset(0);setView(undefined);setActiveView('profiles')},[source,gameId])
  useEffect(()=>{void load(0,search,selectedSource)},[gameId,selectedSource])
  async function exportDatabase(){
    setBusy(true)
    try{
      const response=await request('database/export',{})
      if(!response.ok) throw new Error('Backup database gagal diunduh.')
      const blob=await response.blob()
      const url=URL.createObjectURL(blob)
      const anchor=document.createElement('a')
      anchor.href=url;anchor.download=`liveplay-database-${new Date().toISOString().slice(0,10)}.sqlite`
      document.body.appendChild(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
      setNote('Backup SQLite berhasil diunduh.')
    }catch(error){setNote(error instanceof Error?error.message:'Backup database gagal diunduh.')}finally{setBusy(false)}
  }
  function download(blob:Blob,name:string){
    const url=URL.createObjectURL(blob)
    const anchor=document.createElement('a')
    anchor.href=url;anchor.download=name
    document.body.appendChild(anchor);anchor.click();anchor.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)
  }
  async function exportSource(){
    setBusy(true)
    try{
      const response=await request('database/export-scope',{gameId,source:selectedSource})
      if(!response.ok) throw new Error('Ekspor sumber gagal.')
      download(await response.blob(),`liveplay-${gameId}-${selectedSource}-${new Date().toISOString().slice(0,10)}.json`)
      setNote(`Data ${selectedSource} untuk ${gameTitle} berhasil diekspor.`)
    }catch(error){setNote(error instanceof Error?error.message:'Ekspor sumber gagal.')}finally{setBusy(false)}
  }
  async function clearSource(){
    setPendingConfirm({kind:'clear-source'})
  }
  async function performClearSource(){
    setBusy(true)
    try{
      const response=await request('database/clear-scope',{gameId,source:selectedSource})
      if(!response.ok) throw new Error(response.status===409?'Hentikan sesi berjalan sebelum menghapus data.':'Penghapusan sumber gagal.')
      const body=await response.json() as {backupPath:string}
      await load(0,search,selectedSource)
      setNote(`Data ${selectedSource} untuk ${gameTitle} dihapus. Backup sebelum perubahan: ${body.backupPath}`)
    }catch(error){setNote(error instanceof Error?error.message:'Penghapusan sumber gagal.')}finally{setBusy(false)}
  }
  async function importSource(file:File){
    if(file.size>10*1024*1024){setNote('File impor maksimal 10 MB.');return}
    let archive:unknown
    try{archive=JSON.parse(await file.text())}catch{setNote('File JSON tidak valid.');return}
    if(!archive||typeof archive!=='object'||(archive as {format?:string}).format!=='liveplay-source-v1'||(archive as {gameId?:string}).gameId!==gameId||(archive as {source?:string}).source!==selectedSource){
      setNote('File impor harus berasal dari game dan sumber yang sedang dipilih.');return
    }
    setPendingConfirm({kind:'import-source',archive,fileName:file.name})
  }
  async function performImportSource(archive:unknown){
    setBusy(true)
    try{
      const response=await request('database/import-scope',{gameId,source:selectedSource,archive})
      if(!response.ok) throw new Error(response.status===409?'Hentikan sesi berjalan sebelum mengimpor data.':'Impor gagal; periksa format dan isi file.')
      const body=await response.json() as {backupPath:string}
      await load(0,search,selectedSource)
      setNote(`Data ${selectedSource} untuk ${gameTitle} berhasil diimpor. Backup sebelum perubahan: ${body.backupPath}`)
    }catch(error){setNote(error instanceof Error?error.message:'Impor sumber gagal.')}finally{setBusy(false)}
  }
  async function resetSessionQuota(){
    setPendingConfirm({kind:'reset-quota'})
  }
  async function performResetSessionQuota(){
    setBusy(true)
    try{
      const response=await request('viewer/quota/reset',{})
      if(!response.ok) throw new Error('Gagal mereset kuota sesi penonton.')
      setNote('Kuota sesi penonton berhasil direset.')
    }catch(error){setNote(error instanceof Error?error.message:'Gagal mereset kuota sesi penonton.')}finally{setBusy(false)}
  }
  async function confirmPendingAction(){
    const pending=pendingConfirm
    setPendingConfirm(undefined)
    if(!pending) return
    if(pending.kind==='clear-source') await performClearSource()
    else if(pending.kind==='reset-quota') await performResetSessionQuota()
    else await performImportSource(pending.archive)
  }
  return <section className="database-panel panel" aria-label="Database penonton">
    <header className="database-heading"><div><h2>Database Penonton</h2><p>{gameTitle}</p></div>
      <button type="button" className="primary" disabled={busy} onClick={()=>void exportDatabase()}>Unduh Backup SQLite</button>
    </header>
    <div className="database-view-tabs" role="tablist" aria-label="Tampilan database penonton">
      <button type="button" role="tab" aria-selected={activeView==='profiles'} onClick={()=>setActiveView('profiles')}>Profil penonton</button>
      {gameId==='warung-bakso'&&<button type="button" role="tab" aria-selected={activeView==='leaderboard'} onClick={()=>setActiveView('leaderboard')}>Leaderboard Poin Bakso · {selectedSource==='tikfinity'?'TikFinity':'Simulator'}</button>}
    </div>
    <div className="database-toolbar">
      <label>Sumber
        <select value={selectedSource} onChange={event=>{setSelectedSource(event.target.value as typeof selectedSource);setOffset(0);setView(undefined)}}>
          <option value="simulator">Simulator</option><option value="tikfinity">TikFinity</option>
        </select>
      </label>
      {activeView==='profiles'&&<label className="database-search">Cari nama penonton
        <input value={search} maxLength={64} placeholder="Ketik nama" onChange={event=>setSearch(event.target.value)} onKeyDown={event=>{if(event.key==='Enter')void load(0,event.currentTarget.value,selectedSource)}}/>
      </label>}
      <button type="button" disabled={busy} onClick={()=>void load(0,activeView==='profiles'?search:'',selectedSource)}>{activeView==='profiles'?'Cari / Muat Ulang':'Muat Ulang'}</button>
    </div>
    <div className="database-actions" aria-label="Kelola data sumber terpilih">
      <button type="button" disabled={busy} onClick={()=>void exportSource()}>Ekspor sumber JSON</button>
      <button type="button" disabled={busy} onClick={()=>fileInput.current?.click()}>Impor sumber JSON</button>
      <input ref={fileInput} type="file" accept=".json,application/json" hidden aria-label="Pilih file impor sumber" onChange={event=>{const file=event.currentTarget.files?.[0];if(file)void importSource(file);event.currentTarget.value=''}}/>
      <button type="button" className="database-danger" disabled={busy} onClick={()=>void clearSource()}>Hapus data sumber</button>
    </div>
    <p className="database-scope-note">File ekspor berisi data privat. Impor dan hapus hanya untuk sumber terpilih saat sesi Siap; backup lokal dibuat otomatis.</p>
    <div className="row">
      <button type="button" disabled={busy} onClick={()=>void resetSessionQuota()}>🔄 Reset Kuota Sesi Penonton</button>
    </div>
    {note&&<p role="status" className="database-note">{note}</p>}
    {activeView==='profiles'&&<section className="database-section" role="tabpanel" aria-label="Profil penonton"><div className="database-table-wrap"><table className="database-table">
      <thead><tr><th>Nama</th><th>Status Follow</th><th>Terakhir terlihat</th><th>Kunjungan</th><th>Komentar</th><th>Pesanan</th><th>Gift</th><th>Koin</th></tr></thead>
      <tbody>{view?.users.length?view.users.map((user,index)=><tr key={`${user.username}-${user.lastSeen}-${index}`}><td>{user.username}</td><td><span className={`follow-badge follow-${user.followStatus??'unknown'}`}>{formatFollowStatus(user.followStatus)}</span></td><td>{formatTime(user.lastSeen)}</td><td>{user.visits}</td><td>{user.comments}</td><td>{user.orders}</td><td>{user.gifts}</td><td>{user.totalCoins.toLocaleString('id-ID')}</td></tr>):<tr><td colSpan={8}>{busy?'Memuat…':'Tidak ada profil untuk filter ini.'}</td></tr>}</tbody>
    </table></div><div className="database-pagination"><span>{view?`${view.totalUsers===0?0:offset+1}–${Math.min(offset+(view.users.length),view.totalUsers)} dari ${view.totalUsers}`:'Belum dimuat'}</span>
      <button type="button" disabled={busy||offset===0} onClick={()=>void load(Math.max(0,offset-50))}>Sebelumnya</button><button type="button" disabled={busy||!view||offset+view.pageSize>=view.totalUsers} onClick={()=>void load(offset+50)}>Berikutnya</button>
    </div></section>}
    {gameId==='warung-bakso'&&activeView==='leaderboard'&&<section className="database-section" role="tabpanel" aria-label={`Leaderboard Poin Bakso · ${selectedSource==='tikfinity'?'TikFinity':'Simulator'}`}><div className="database-table-wrap"><table className="database-table"><thead><tr><th>#</th><th>Nama</th><th>Poin</th><th>Pesanan tersaji</th></tr></thead><tbody>{view?.leaderboard.length?view.leaderboard.map((row,index)=><tr key={`${row.username}-${index}`}><td>{index+1}</td><td>{row.username}</td><td>{row.points.toLocaleString('id-ID')}</td><td>{row.servedOrders}</td></tr>):<tr><td colSpan={4}>Belum ada skor untuk sumber ini.</td></tr>}</tbody></table></div></section>}
    {pendingConfirm&&<DashboardConfirmDialog
      title={pendingConfirm.kind==='clear-source'?'Hapus data sumber?':pendingConfirm.kind==='import-source'?'Ganti data dari file?':'Reset kuota sesi penonton?'}
      description={pendingConfirm.kind==='clear-source'
        ? `Seluruh data ${gameTitle} dari sumber ${selectedSource} akan dihapus. Server membuat backup SQLite lokal terlebih dahulu. Hentikan sesi berjalan sebelum melanjutkan.`
        : pendingConfirm.kind==='import-source'
          ? `Seluruh data ${gameTitle} dari sumber ${selectedSource} akan diganti dengan isi ${pendingConfirm.fileName}. Server membuat backup SQLite lokal terlebih dahulu. Hentikan sesi berjalan sebelum melanjutkan.`
          : `Kuota aksi/order sesi penonton untuk ${gameTitle} akan direset. Riwayat profil dan log tidak dihapus.`}
      confirmLabel={pendingConfirm.kind==='clear-source'?'Hapus data':pendingConfirm.kind==='import-source'?'Ganti data':'Reset kuota'}
      destructive
      onConfirm={()=>void confirmPendingAction()}
      onCancel={()=>setPendingConfirm(undefined)}
    />}
  </section>
}
