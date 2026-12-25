import {useState} from 'react'
import {currentSound, modes, readSound, type Sound} from './sound.ts'

type Props = {
  sound?:Sound
  disabled:boolean
  post:(path:string,body:unknown)=>Promise<string>
}

export function Ambience({sound,disabled,post}:Props) {
  const [draft,edit] = useState<{mode:string,volume:number}>()
  const [busy,save] = useState(false)
  const [notice,tell] = useState('')
  const {mode,volume} = draft ?? sound ?? {mode:'auto', volume:30}

  async function apply() {
    const payload = readSound(mode,volume)
    if (busy || disabled || !payload) return
    save(true)
    const result = await post('ambience',payload)
    if (result==='accepted') edit(undefined)
    tell(result==='accepted'?'Suara tersimpan.':'Gagal menyimpan suara. Periksa koneksi dan coba lagi.')
    save(false)
  }

  async function quickApply(nextMode: string, nextVol = volume) {
    const payload = readSound(nextMode, nextVol)
    if (busy || disabled || !payload) return
    save(true)
    const result = await post('ambience', payload)
    if (result === 'accepted') edit(undefined)
    tell(result === 'accepted' ? 'Suara tersimpan.' : 'Gagal menyimpan suara. Periksa koneksi dan coba lagi.')
    save(false)
  }

  return <details className="settings panel sound">
    <summary>Suasana warung <em>{currentSound(sound)}</em></summary>
    <form onSubmit={e=>{e.preventDefault();void apply()}} onChange={()=>tell('')}>
      <fieldset disabled={disabled || busy}>
        <label>Suara cepat
          <select aria-label="Suara cepat" value={mode==='off'?'off':'calm'} onChange={e=>{
            const val=e.target.value
            if(val==='off') void quickApply('off', volume)
            else void quickApply('auto', volume > 0 ? volume : 30)
          }}>
            <option value="calm">Tenang (Otomatis)</option>
            <option value="off">Mati (Senyap)</option>
          </select>
        </label>
        <details>
          <summary>Pengaturan suara lanjutan</summary>
          <label>Mode suara
            <select name="soundMode" value={mode} onChange={e=>edit({mode:e.target.value,volume})}>
              {Object.entries(modes).map(([key,label])=><option key={key} value={key}>{label}</option>)}
            </select>
          </label>
          <label>Volume · {volume}%
            <input name="volume" type="range" min="0" max="100" step="1" disabled={mode==='off'}
              value={volume} onChange={e=>edit({mode,volume:e.target.valueAsNumber})}/>
          </label>
          <button className="send">{busy?'Menyimpan…':'Simpan suara'}</button>
        </details>
        {mode==='auto' && <p>Otomatis memutar siklus suasana warung dengan level suara tenang.</p>}
        <p>Untuk mendengar suara, pilih <strong>Buka game</strong> atau gunakan URL game di OBS. Pratinjau di sini selalu senyap.</p>
      </fieldset>
      <span role="status">{notice}</span>
    </form>
  </details>
}
