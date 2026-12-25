import {HostPanel} from './host-panel.tsx'
import {DisplayPanel} from './display-panel.tsx'
import { useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { subscribe, type Snapshot } from '../../packages/client/index.ts'
import { simulate, simulateGift, voteBurst, burst } from './simulator.ts'
import {operatorToken} from './access.ts'
import {AccessPanel,CoreSettingsPanel,LiveRulesPanel,useOperator} from './settings.tsx'
import {Ambience} from './ambience.tsx'
import './theme.css'

let token = operatorToken(window)
const previewName='liveplay-'+crypto.randomUUID()
const url = location.origin + '/game'
const controls = {
  ready:['start','Mulai'], paused:['resume','Lanjutkan'], running:['pause','Jeda'], destroyed:['','Selesai']
} as const
const quick = [
  ['LIKE','Suka ×100','M12 21 3 12C-2 5 7 0 12 7C17 0 26 5 21 12Z'],
  ['FOLLOW','Ikuti','M15 20c0-8-13-8-13 0 M12 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0M19 7v6M16 10h6'],
  ['GIFT','Hadiah','M2 7h20v4H2zM4 11v10h16V11M12 21V7C3 7 4-3 12 7C20-3 21 7 12 7'],
  ['SHARE','Bagikan','M4 20Q3 8 14 8V3l8 8-8 6v-4Q7 13 4 20Z'],
  ['JOIN','Gabung','M4 12h11M10 7l5 5-5 5M14 3h6v18h-6'],
  ['BERSIH','Bersih','M4 19h16M7 16l2-9h6l2 9M9 7V4h6v3'],
  ['BURST','10 pesanan','M14 2 4 14h7l-1 8 10-12h-7z']
] as const
const messages:Record<string,string> = {
  busy:'Koki masih bekerja', accepted:'Diterima', ignored:'Diabaikan', full:'Antrean penuh', invalid:'Data tidak valid',
  active:'Sudah antre', duplicate:'Duplikat', stale:'Sesi berganti', paused:'Sesi dijeda',
  ready:'Mulai sesi dahulu', rate:'Terlalu cepat', denied:'Periksa tautan operator', failed:'Gagal dikirim'
}

function Icon({path}:{path:string}) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={path}/></svg>
}

function request(path:string,body:unknown) {
  return fetch('/api/'+path, {
    method:'POST', headers:{'Content-Type':'application/json', Authorization:'Bearer '+token},
    body:JSON.stringify(body), signal:AbortSignal.timeout(path==='operator'?2800:5000)
  })
}

async function post(path:string, body:unknown) {
  try {
    const response = await request(path,body)
    if (response.status === 429) return 'rate'
    if ([401,403].includes(response.status)) return 'denied'
    const {result} = await response.json()
    return response.ok ? (messages[result] ? result : 'accepted') : messages[result] ? result : 'failed'
  } catch {
    return 'failed'
  }
}

function Dashboard(){
  const [connected, connect] = useState(false)
  const [session, update] = useState<Snapshot>()
  const [name, rename] = useState('Budi')
  const [message, write] = useState('bakso 1')
  const [busy, lock] = useState(false)
  const [confirming, confirm] = useState(false)
  const [feedback, tell] = useState('')
  const [copyLabel, label] = useState('Salin URL')
  const [tab, setTab] = useState<'main'|'live'|'sound'|'core'>('main')
  useEffect(()=>subscribe(update,connect),[])
  useEffect(()=>{confirm(false)},[session?.sessionId])
  useEffect(()=>{
    if (copyLabel === 'Salin URL') return
    const timeout = setTimeout(()=>label('Salin URL'),4000)
    return ()=> clearTimeout(timeout)
  },[copyLabel])
  const status = session?.status ?? 'ready'
  const [action,title] = controls[status]
  const {operator,issue,saving,apply,applyLive} = useOperator(request,!!token)
  const simulator = operator?.mode==='simulator' && !issue
  const unavailable = !operator || !!issue || saving || !connected || !session || !token || busy || status === 'destroyed'
  const empty = !name.trim()
  const customers = session?.state?.customers ?? []
  const scores = session?.state?.scores ?? []
  const realCustomers = customers.filter(c => !(c as {npc?:boolean}).npc)
  const targetFor = (mode: 'emote' | 'leave') => {
    const typed = name.trim()
    const typedKey = typed.toLowerCase()
    if (mode === 'leave') {
      const eatingTyped = realCustomers.find(c => c.id === typedKey && c.phase === 'EATING')
      if (eatingTyped) return eatingTyped.username
      const eatingAny = realCustomers.find(c => c.phase === 'EATING')
      if (eatingAny) return eatingAny.username
    }
    const activeTyped = realCustomers.find(c => c.id === typedKey)
    if (activeTyped) return activeTyped.username
    return realCustomers[0]?.username ?? typed
  }
  const hasTarget = !empty || realCustomers.length > 0

  async function change(action:string) {
    lock(true)
    const outcome = await post('session/'+action,{})
    confirm(false)
    tell(outcome === 'accepted' ? '' : messages[outcome])
    lock(false)
  }

  async function send(events:ReturnType<typeof simulate>[]) {
    if (!simulator || unavailable || status !== 'running') return
    lock(true)
    const replies = await Promise.all(events.map(event=>post('simulate',{sessionId:session.sessionId,event})))
    const count = replies.filter(x=>x==='accepted').length
    const failure = replies.find(x=>x!=='accepted')
    tell(events.length===1 ? messages[replies[0]] : count+' dari '+events.length+' diterima'+(failure ? ' · '+messages[failure] : ''))
    lock(false)
  }

  return <>
    <header><nav>
      <strong><i><Icon path="M8 6v12l10-6z"/></i>LivePlay<small>Beta 6</small></strong>
      <div className={'connection '+(connected?'online':'')}><b/>{connected?'Server lokal terhubung':'Menghubungkan…'}</div>
    </nav></header>
    <main>
      <article>
        <div className="kicker">{
          operator?.mode==='tikfinity' ? 'TIKFINITY · '+({
            connecting:'Menghubungkan',connected:'Terhubung',retrying:'Mencoba kembali',stopped:'Terhenti'
          })[operator.connection] : 'SIMULATOR LOKAL'
        }</div>
        <h1>Warung Bakso Nusantara</h1>
        <section className="session">
          <span><b className={status}/>{{ready:'Siap',paused:'Dijeda',running:'Berjalan',destroyed:'Selesai'}[status]}</span>
          {confirming ? <>
            <button className="primary" onClick={()=>change('reset')} disabled={unavailable}>Ya, reset</button>
            <button onClick={()=>confirm(false)}>Batal</button>
          </> : <>
            <button className="primary" disabled={unavailable} onClick={()=>change(action)}>
              <Icon path={status==='running'?'M8 5v14M16 5v14':'M6 4v16l14-8z'}/>{title}</button>
            <button disabled={unavailable} onClick={()=>confirm(true)}><Icon path="M3 4v6h6 M3 10a9 9 0 1 1 1 7"/>Reset</button>
          </>}
        </section>
        {confirming && <p role="alert">Reset menghapus antrean dan skor sesi ini.</p>}
        {(!operator || issue) && <AccessPanel state={!token?'missing':issue ? issue : 'checking'}/>}
        <div className="tabs" role="tablist" aria-label="Menu dashboard">
          <button type="button" role="tab" aria-selected={tab==='main'} className={tab==='main'?'active':''} onClick={()=>setTab('main')}>Utama</button>
          <button type="button" role="tab" aria-selected={tab==='live'} className={tab==='live'?'active':''} onClick={()=>setTab('live')}>Aturan Live</button>
          <button type="button" role="tab" aria-selected={tab==='sound'} className={tab==='sound'?'active':''} onClick={()=>setTab('sound')}>Suasana</button>
          <button type="button" role="tab" aria-selected={tab==='core'} className={tab==='core'?'active':''} onClick={()=>setTab('core')}>Sumber &amp; pengaturan</button>
        </div>
        <div hidden={tab!=='main'}>
          {operator && !issue && session && <HostPanel key={'chef-'+session.sessionId}
            session={session} connected={connected} blocked={unavailable || confirming}
            execute={async command=>{
              const result=await post('host',command)
              return result==='accepted'?'':messages[result]
            }}/>}
          {operator && !issue && <DisplayPanel operator={operator} session={connected?session:undefined}/>}
          <section className="panel">
            <div className="row"><h2>Interaksi penonton</h2><output>{feedback}</output></div>
            <form onSubmit={e=>{e.preventDefault(); void send([simulate('COMMENT',name,message)])}}>
              <fieldset disabled={!simulator || unavailable || status!=='running'}>
                <div className="fields">
                  <label>Nama penonton<input maxLength={64} value={name} onChange={e=>rename(e.target.value)} required/></label>
                  <label>Komentar<input maxLength={280} value={message} onChange={e=>write(e.target.value)} required/></label>
                  <button className="send" disabled={empty || !message.trim()}>Kirim<Icon path="M3 3l18 9-18 9 3-9zM6 12h15"/></button>
                </div>
                <div className="quick">
                  {quick.map(([kind,text,path])=><button key={kind} type="button" disabled={kind!=='BURST' && empty}
                    onClick={()=>send(kind==='BURST'?burst():kind==='BERSIH'?[simulate('COMMENT',name,'bersih')]:[simulate(kind,name)])}><Icon path={path}/>{text}</button>)}
                </div>
                <div className="quick">
                  <button type="button" disabled={empty} onClick={()=>send([simulate('COMMENT',name,'bakso pedas')])}>Bakso Pedas 🌶️</button>
                  <button type="button" disabled={empty} onClick={()=>send([simulate('COMMENT',name,'bakso jumbo')])}>Bakso Jumbo</button>
                  <button type="button" disabled={!hasTarget} onClick={()=>send([simulate('COMMENT',targetFor('emote'),'joget')])}>Joget 💃</button>
                  <button type="button" disabled={!hasTarget} onClick={()=>send([simulate('COMMENT',targetFor('emote'),'lompat')])}>Lompat 🦘</button>
                  <button type="button" disabled={!hasTarget} onClick={()=>send([simulate('COMMENT',targetFor('emote'),'mantap')])}>Mantap 👍</button>
                  <button type="button" disabled={!hasTarget} onClick={()=>send([simulate('COMMENT',targetFor('leave'),'keluar')])}>Keluar</button>
                </div>
                <div className="quick">
                  <button type="button" onClick={()=>send(voteBurst('hujan'))}>Vote Hujan (3×)</button>
                  <button type="button" onClick={()=>send(voteBurst('malam'))}>Vote Malam (3×)</button>
                  <button type="button" onClick={()=>send(voteBurst('pagi'))}>Vote Pagi (3×)</button>
                  <button type="button" disabled={empty} onClick={()=>send([simulateGift(name,'coffee',1)])}>Gift Kopi ☕</button>
                  <button type="button" disabled={empty} onClick={()=>send([simulateGift(name,'galaxy',1)])}>Gift Galaxy 🌌</button>
                  <button type="button" disabled={empty} onClick={()=>send([simulateGift(name,'doughnut',1)])}>Gift Donat 🍩</button>
                </div>
              </fieldset>
            </form>
          </section>
          <section className="panel">
            <div className="row"><h2>Pelanggan aktif</h2><em>{customers.length}</em></div>
            {customers.length ? <div className="people">{customers.map(c=><span key={c.id} style={{cursor:'pointer'}} title="Klik untuk jadikan target nama penonton" onClick={()=>rename(c.username)}>{c.username}</span>)}</div> :
              <p>{simulator && status==='ready'?'Mulai sesi, lalu kirim komentar “bakso 1”.':'Belum ada pesanan aktif.'}</p>}
            {scores.length>0 && <div className="ranking"><h3>Skor tertinggi</h3>{scores.slice(0,3).map((s,i)=>
              <div className="row" key={s.id}><span>{i+1}. {s.username}</span><strong>{s.points} poin</strong></div>)}</div>}
          </section>
        </div>
        <div hidden={tab!=='live'}>
          {operator && !issue && <LiveRulesPanel operator={operator} liveDisabled={unavailable} applyLive={applyLive}/>}
        </div>
        <div hidden={tab!=='sound'}>
          <Ambience key={session?.sessionId} sound={session?.state?.ambience} disabled={unavailable} post={post}/>
        </div>
        <div hidden={tab!=='core'}>
          {operator && !issue && <CoreSettingsPanel operator={operator} disabled={unavailable || status!=='ready'} apply={apply}/>}
        </div>
      </article>
      <aside>
        <div className="row"><h2>Pratinjau game</h2><small>9 : 16</small></div>
        <iframe name={previewName} title="Warung Bakso Nusantara" src="/game"/>
        <div className="tools">
          <button onClick={async()=>{
            try { await navigator.clipboard.writeText(url); label('Tersalin') }
            catch { label(url) }
          }}><Icon path="M9 9h12v12H9z M15 6V3H3v12h3"/>{copyLabel}</button>
          <a href="/game" target="_blank" rel="noopener">Buka game<Icon path="M6 18 19 5M8 5h11v11"/></a>
        </div>
      </aside>
    </main>
  </>
}
const root = createRoot(document.getElementById('root')!)
let generation = 0
root.render(<Dashboard key={generation}/>)
window.addEventListener('hashchange',()=>{
  if (!new URLSearchParams(location.hash.slice(1)).has('token')) return
  token = operatorToken(window)
  // Discard operator state and pending poll handlers from the previous session.
  root.render(<Dashboard key={++generation}/>)
})
