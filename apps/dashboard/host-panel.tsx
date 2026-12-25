import {useState} from 'react'
import type {Snapshot} from '../../packages/client/index.ts'
import {chefControl,hostCommand,type HostAction} from './host.ts'

type Props={
  session:Snapshot
  connected:boolean
  blocked:boolean
  execute:(command:ReturnType<typeof hostCommand>)=>Promise<string>
}
export function HostPanel({session,connected,blocked,execute}:Props){
  const [pending,setPending]=useState(false)
  const [error,setError]=useState('')
  const chef=session.state?.chef
  const {disabled,label,progress}=chefControl(chef,session.status,blocked||pending||!connected)

  async function start(action:HostAction){
    if(disabled) return
    setPending(true)
    setError('')
    try{
      setError(await execute(hostCommand(session.sessionId,action)))
    }finally{
      setPending(false)
    }
  }
  if(!chef) return null
  return <section className="panel host" aria-label="Kendali koki"
    data-batches={chef.batches} data-cleanups={chef.cleanups}>
    <div className="row">
      <h2>Kendali koki</h2>
      <span role="status">{!connected?'Menunggu koneksi':pending?'Mengirim…':label}</span>
    </div>
    <div className="host-track">
      {progress!==null && <progress aria-label={label} value={progress} max={100}/>}
    </div>
    <div className="host-actions">
      <div>
        <button type="button" className="send" disabled={disabled} onClick={()=>start('cook')}>Masak bakso</button>
        <span>Masakan selesai <strong>{chef.batches}</strong></span>
      </div>
      <div>
        <button type="button" disabled={disabled} onClick={()=>start('clean')}>Bersihkan meja</button>
        <span>Meja dibersihkan <strong>{chef.cleanups}×</strong></span>
      </div>
    </div>
    {error && <output>{error}</output>}
  </section>
}
