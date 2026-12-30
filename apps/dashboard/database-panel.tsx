import {useCallback, useEffect, useState} from 'react'

type UserRow={username:string;lastSeen:number;visits:number;comments:number;orders:number;gifts:number;totalLikes:number;totalCoins:number}
type LeaderRow={username:string;points:number;servedOrders:number}
type DatabaseView={users:UserRow[];totalUsers:number;offset:number;pageSize:number;leaderboard:LeaderRow[];tableCounts:Record<string,number>}
type Request=(path:string,body:unknown)=>Promise<Response>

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
  const load=useCallback(async(nextOffset=0,nextSearch=search,nextSource=selectedSource)=>{
    setBusy(true)
    try{
      const response=await request('database/inspect',{gameId,source:nextSource,search:nextSearch,offset:nextOffset})
      const body=await response.json() as DatabaseView & {result?:string}
      if(!response.ok||body.result!=='accepted') throw new Error('Data database tidak dapat dibaca.')
      setView(body);setOffset(nextOffset);setNote('')
    }catch(error){setNote(error instanceof Error?error.message:'Gagal membaca database lokal.')}finally{setBusy(false)}
  },[gameId,request,search,selectedSource])
  useEffect(()=>{setSelectedSource(source);setOffset(0)},[source,gameId])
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
  return <section className="database-panel panel" aria-label="Database penonton">
    <header className="database-heading"><div><h2>Database Penonton</h2><p>Data lokal untuk {gameTitle}. Profil dipisah menurut sumber masuk.</p></div>
      <button type="button" className="primary" disabled={busy} onClick={()=>void exportDatabase()}>Unduh Backup SQLite</button>
    </header>
    <p className="database-safety">Backup berisi seluruh isi <code>settings.db</code> termasuk profil, skor, preset, dan log. Simpan sebagai data privat; file tidak dikirim ke layanan luar.</p>
    <div className="database-toolbar">
      <label>Sumber
        <select value={selectedSource} onChange={event=>{setSelectedSource(event.target.value as typeof selectedSource);setOffset(0)}}>
          <option value="simulator">Simulator</option><option value="tikfinity">TikFinity</option>
        </select>
      </label>
      <label className="database-search">Cari nama penonton
        <input value={search} maxLength={64} placeholder="Ketik nama" onChange={event=>setSearch(event.target.value)} onKeyDown={event=>{if(event.key==='Enter')void load(0,event.currentTarget.value,selectedSource)}}/>
      </label>
      <button type="button" disabled={busy} onClick={()=>void load(0,search,selectedSource)}>Cari / Muat Ulang</button>
    </div>
    {note&&<p role="status" className="database-note">{note}</p>}
    <div className="database-stats"><strong>Profil: {view?.totalUsers??'—'}</strong>{view&&Object.entries(view.tableCounts).map(([name,count])=><span key={name}>{name}: {count.toLocaleString('id-ID')}</span>)}</div>
    <section className="database-section"><h3>Profil penonton</h3><div className="database-table-wrap"><table className="database-table">
      <thead><tr><th>Nama</th><th>Terakhir terlihat</th><th>Kunjungan</th><th>Komentar</th><th>Pesanan</th><th>Gift</th><th>Koin</th></tr></thead>
      <tbody>{view?.users.length?view.users.map((user,index)=><tr key={`${user.username}-${user.lastSeen}-${index}`}><td>{user.username}</td><td>{formatTime(user.lastSeen)}</td><td>{user.visits}</td><td>{user.comments}</td><td>{user.orders}</td><td>{user.gifts}</td><td>{user.totalCoins.toLocaleString('id-ID')}</td></tr>):<tr><td colSpan={7}>{busy?'Memuat…':'Tidak ada profil untuk filter ini.'}</td></tr>}</tbody>
    </table></div><div className="database-pagination"><span>{view?`${view.totalUsers===0?0:offset+1}–${Math.min(offset+(view.users.length),view.totalUsers)} dari ${view.totalUsers}`:'Belum dimuat'}</span>
      <button type="button" disabled={busy||offset===0} onClick={()=>void load(Math.max(0,offset-50))}>Sebelumnya</button><button type="button" disabled={busy||!view||offset+view.pageSize>=view.totalUsers} onClick={()=>void load(offset+50)}>Berikutnya</button>
    </div></section>
    {gameId==='warung-bakso'&&<section className="database-section"><h3>Leaderboard Poin Bakso · {selectedSource==='tikfinity'?'TikFinity':'Simulator'}</h3><div className="database-table-wrap"><table className="database-table"><thead><tr><th>#</th><th>Nama</th><th>Poin</th><th>Pesanan tersaji</th></tr></thead><tbody>{view?.leaderboard.length?view.leaderboard.map((row,index)=><tr key={`${row.username}-${index}`}><td>{index+1}</td><td>{row.username}</td><td>{row.points.toLocaleString('id-ID')}</td><td>{row.servedOrders}</td></tr>):<tr><td colSpan={4}>Belum ada skor untuk sumber ini.</td></tr>}</tbody></table></div></section>}
  </section>
}
