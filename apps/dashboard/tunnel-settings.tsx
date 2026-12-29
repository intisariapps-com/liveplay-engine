import {useEffect, useRef, useState} from 'react'

type TunnelPublicConfig = {
  mode: 'local-https' | 'quick' | 'named'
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
  const [cfg, setCfg] = useState<TunnelPublicConfig>({mode: 'named', url: '', hasToken: false, maskedToken: '', source: 'none'})
  const [url, setUrl] = useState('')
  const [token, setToken] = useState('')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const requestRef = useRef(request)
  requestRef.current = request

  useEffect(() => {
    let mounted = true
    void requestRef.current('tunnel/config', {action: 'status'}).then(res => {
      if (!mounted) return
      if (res.ok && res.data.tunnelConfig) {
        const next = res.data.tunnelConfig
        setCfg(next)
        setUrl(next.url)
      }
    }).catch(() => {})
    return () => { mounted = false }
  }, [])

  async function save() {
    setBusy(true)
    setNote('')
    try {
      const res = await requestRef.current('tunnel/config', {action: 'save', mode: 'named', url, token})
      if (res.ok && res.data.tunnelConfig) {
        setCfg(res.data.tunnelConfig)
        setUrl(res.data.tunnelConfig.url)
        setToken('')
        setNote('Subdomain tetap tersimpan terenkripsi & sinkron ke Jadwal Siklus LIVE. Nyalakan ulang tunnel agar aktif.')
      } else {
        setNote(res.data.error || 'Gagal menyimpan pengaturan subdomain.')
      }
    } catch {
      setNote('Gagal menghubungi server saat menyimpan pengaturan tunnel.')
    } finally {
      setBusy(false)
    }
  }

  async function clear() {
    setBusy(true)
    setNote('')
    try {
      const res = await requestRef.current('tunnel/config', {action: 'clear'})
      if (res.ok && res.data.tunnelConfig) {
        setCfg(res.data.tunnelConfig)
        setUrl(res.data.tunnelConfig.url)
        setToken('')
        setNote('Token dihapus. Mode kembali ke bawaan.')
      } else {
        setNote(res.data.error || 'Gagal menghapus konfigurasi tunnel.')
      }
    } catch {
      setNote('Gagal menghubungi server saat menghapus konfigurasi tunnel.')
    } finally {
      setBusy(false)
    }
  }

  return <div className="tunnel-config-details">
    <div className="tunnel-list">
      {disabled && <p className="tunnel-meta">Matikan tunnel terlebih dahulu untuk mengubah pengaturan subdomain.</p>}
      <div className="tunnel-row">
        <span>URL Subdomain Publik</span>
        <input value={url} disabled={busy || disabled} onChange={e => setUrl(e.target.value)} placeholder="https://bakso.domainkamu.com" aria-label="URL Subdomain Publik"/>
      </div>
      <div className="tunnel-row">
        <span>Token Cloudflare Tunnel {cfg.hasToken ? `(tersimpan: ${cfg.maskedToken})` : ''}</span>
        <input type="password" value={token} disabled={busy || disabled} onChange={e => setToken(e.target.value)} placeholder={cfg.hasToken ? 'Kosongkan untuk pakai token tersimpan' : 'Tempel CLOUDFLARED_TOKEN'} aria-label="Token Cloudflare Tunnel"/>
      </div>
      <div className="tunnel-actions">
        <button type="button" className="send" disabled={busy || disabled} onClick={() => void save()}>
          {busy ? 'Menyimpan…' : 'Simpan Subdomain Tetap'}
        </button>
        {(cfg.hasToken || cfg.source === 'dashboard') && <button type="button" disabled={busy || disabled} onClick={() => void clear()}>
          Hapus Token
        </button>}
        {note && <span role="status">{note}</span>}
      </div>
    </div>
  </div>
}
