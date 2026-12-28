import {useEffect, useState} from 'react'

type TunnelPublicConfig = {
  mode: 'quick' | 'named'
  url: string
  hasToken: boolean
  maskedToken: string
  source: 'dashboard' | 'env' | 'none'
}

export function TunnelSettings({
  request,
  disabled
}: {
  request: (route: string, body?: unknown) => Promise<{ok: boolean; data: {tunnelConfig?: TunnelPublicConfig; error?: string}}>
  disabled?: boolean
}) {
  const [cfg, setCfg] = useState<TunnelPublicConfig>({mode: 'quick', url: '', hasToken: false, maskedToken: '', source: 'none'})
  const [mode, setMode] = useState<'quick' | 'named'>('quick')
  const [url, setUrl] = useState('')
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')

  useEffect(() => {
    void request('tunnel/config', {action: 'status'}).then(res => {
      if (res.ok && res.data.tunnelConfig) {
        const next = res.data.tunnelConfig
        setCfg(next)
        setMode(next.mode)
        setUrl(next.url)
      }
    })
  }, [request])

  async function save() {
    setBusy(true)
    setNote('')
    const res = await request('tunnel/config', {action: 'save', mode, url, token})
    if (res.ok && res.data.tunnelConfig) {
      setCfg(res.data.tunnelConfig)
      setUrl(res.data.tunnelConfig.url)
      setToken('')
      setNote(mode === 'named' ? 'Subdomain tetap tersimpan terenkripsi. Nyalakan ulang tunnel agar aktif.' : 'Mode Quick Tunnel disimpan.')
    } else {
      setNote(res.data.error || 'Gagal menyimpan pengaturan tunnel.')
    }
    setBusy(false)
  }

  async function clear() {
    setBusy(true)
    setNote('')
    const res = await request('tunnel/config', {action: 'clear'})
    if (res.ok && res.data.tunnelConfig) {
      setCfg(res.data.tunnelConfig)
      setMode('quick')
      setUrl('')
      setToken('')
      setNote('Token dihapus. Kembali ke Quick Tunnel.')
    } else {
      setNote('Gagal menghapus konfigurasi tunnel.')
    }
    setBusy(false)
  }

  return <details className="tunnel-config-details">
    <summary>Pengaturan Subdomain Tetap (Named Tunnel)</summary>
    <div className="tunnel-list">
      <div className="tunnel-row">
        <span>Mode Tunnel</span>
        <select value={mode} disabled={busy || disabled} onChange={e => setMode(e.target.value === 'named' ? 'named' : 'quick')}>
          <option value="quick">Quick Tunnel (URL Acak trycloudflare.com)</option>
          <option value="named">Subdomain Tetap (Cloudflare Named Tunnel)</option>
        </select>
      </div>
      {mode === 'named' && <>
        <div className="tunnel-row">
          <span>URL Subdomain Publik</span>
          <input value={url} disabled={busy || disabled} onChange={e => setUrl(e.target.value)} placeholder="https://bakso.domainkamu.com" aria-label="URL Subdomain Publik"/>
        </div>
        <div className="tunnel-row">
          <span>Token Cloudflare Tunnel {cfg.hasToken ? `(tersimpan: ${cfg.maskedToken})` : ''}</span>
          <input type="password" value={token} disabled={busy || disabled} onChange={e => setToken(e.target.value)} placeholder={cfg.hasToken ? 'Kosongkan untuk pakai token tersimpan' : 'Tempel CLOUDFLARED_TOKEN'} aria-label="Token Cloudflare Tunnel"/>
        </div>
      </>}
      <div className="tunnel-actions">
        <button type="button" className="send" disabled={busy || disabled} onClick={() => void save()}>
          {busy ? 'Menyimpan…' : 'Simpan Mode Tunnel'}
        </button>
        {(cfg.hasToken || cfg.source === 'dashboard') && <button type="button" disabled={busy || disabled} onClick={() => void clear()}>
          Hapus Token
        </button>}
        {note && <span role="status">{note}</span>}
      </div>
    </div>
  </details>
}
