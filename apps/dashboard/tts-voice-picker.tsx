import {useEffect, useRef, useState} from 'react'
import type {RoleVoiceSettingDto, TtsAudioStatusDto, TtsEngineChoice} from './config.ts'
import type {AudioApiCall} from './tts-setup-modal.tsx'

export function TtsVoicePicker({
  gameId,
  ttsAudio,
  ttsEnabled,
  ttsEngine,
  disabled,
  onChangeEngine,
  onOpenAzureModal,
  onApi
}: {
  gameId: string
  ttsAudio?: TtsAudioStatusDto
  ttsEnabled: boolean
  ttsEngine: TtsEngineChoice
  disabled: boolean
  onChangeEngine: (next: TtsEngineChoice) => Promise<void>
  onOpenAzureModal: () => void
  onApi: AudioApiCall
}) {
  const [rolesDraft, setRolesDraft] = useState<Record<string, RoleVoiceSettingDto>>({})
  const [selectionMode, setSelectionMode] = useState<'manual' | 'random-per-session'>('manual')
  const [presetId, setPresetId] = useState('heboh-sultan')
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState('')
  const audioRef = useRef<HTMLAudioElement | null>(null)

  useEffect(() => {
    if (!ttsAudio) return
    setRolesDraft(ttsAudio.voiceConfig.roles)
    setSelectionMode(ttsAudio.voiceConfig.selectionMode)
    setPresetId(ttsAudio.voiceConfig.presetId)
  }, [gameId, ttsAudio?.voiceConfig])

  useEffect(() => () => {
    audioRef.current?.pause()
    audioRef.current = null
  }, [])

  if (!ttsAudio) return null

  const {azure, azureHealth, usage, voices, presets, roles} = ttsAudio
  const nativeVoices = voices.filter(v => v.group === 'native-id')
  const multiVoices = voices.filter(v => v.group === 'multilingual-id')
  const colCount = Math.max(1, Math.min(3, roles.length))
  const effectiveServerEngine: 'azure-tts' | 'neural-edge' = ttsEngine === 'azure-tts' ? 'azure-tts' : 'neural-edge'

  function updateRole(roleId: string, patch: Partial<RoleVoiceSettingDto>) {
    const spec = roles.find(r => r.id === roleId)
    const cur = rolesDraft[roleId] ?? {voice: spec?.defaultVoice ?? 'id-ID-ArdiNeural', ratePct: 0, pitchPct: 0}
    setRolesDraft(prev => ({...prev, [roleId]: {...cur, ...patch}}))
    setPresetId('custom')
    setNote('')
  }

  async function saveManual() {
    setBusy(true)
    setNote('Menyimpan konfigurasi suara…')
    try {
      const res = await onApi('audio/voice-config', {
        gameId,
        selectionMode,
        presetId,
        roles: rolesDraft
      })
      setNote(res.ok ? '✓ Konfigurasi suara tersimpan untuk game ini.' : (res.message || 'Gagal menyimpan suara.'))
    } finally {
      setBusy(false)
    }
  }

  async function selectPreset(nextPresetId: string) {
    setPresetId(nextPresetId)
    if (nextPresetId === 'custom' || nextPresetId === 'random') return
    setBusy(true)
    setNote('Menerapkan profil cepat…')
    try {
      const res = await onApi('audio/voice-config', {
        gameId,
        selectionMode,
        presetId: nextPresetId,
        applyPreset: true
      })
      setNote(res.ok ? '✓ Profil suara diterapkan.' : 'Gagal menerapkan profil.')
    } finally {
      setBusy(false)
    }
  }

  async function changeMode(nextMode: 'manual' | 'random-per-session') {
    setSelectionMode(nextMode)
    const res = await onApi('audio/voice-config', {gameId, selectionMode: nextMode})
    setNote(
      res.ok
        ? nextMode === 'random-per-session'
          ? '✓ Mode Acak aktif: suara otomatis berbeda tiap sesi LIVE baru.'
          : '✓ Mode Manual aktif.'
        : 'Gagal mengubah mode suara.'
    )
  }

  async function randomizeNow() {
    setBusy(true)
    setNote('Mengacak pasangan suara…')
    try {
      const res = await onApi('audio/voice-randomize', {gameId, engine: effectiveServerEngine})
      setNote(res.ok ? '🎲 Pasangan suara baru siap! Klik Tes Duet untuk mendengar.' : 'Gagal mengacak suara.')
    } finally {
      setBusy(false)
    }
  }

  async function playClipsSequentially(clips: {url: string; label: string}[]) {
    audioRef.current?.pause()
    for (const clip of clips) {
      await new Promise<void>(resolve => {
        const el = new Audio(clip.url)
        audioRef.current = el
        el.onended = () => setTimeout(resolve, 280)
        el.onerror = () => resolve()
        el.play().catch(() => resolve())
      })
    }
  }

  async function previewSound(roleId?: string) {
    setBusy(true)
    setNote(roleId ? 'Membuat contoh suara…' : 'Membuat pratinjau duet 2 arah…')
    try {
      // Pastikan draft manual terbaru tersimpan dulu sebelum pratinjau
      await onApi('audio/voice-config', {gameId, selectionMode, presetId, roles: rolesDraft})
      const res = await onApi('audio/tts/preview', {
        gameId,
        ...(roleId ? {role: roleId} : {duet: true}),
        engine: effectiveServerEngine
      })
      if (!res.ok || !res.clips?.length) {
        setNote(res.message || 'Gagal memutar pratinjau audio.')
        return
      }
      setNote(`🔊 Memutar: ${res.clips.map(c => c.label).join(' ↔ ')}`)
      await playClipsSequentially(res.clips)
    } finally {
      setBusy(false)
    }
  }

  const badgeClass = azureHealth.state === 'ready' ? 'ready' : azureHealth.state === 'unconfigured' ? '' : 'error'

  return (
    <section className="settings panel tts-picker" aria-label="Pengaturan suara multi-provider TTS">
      <div className="row">
        <div>
          <h2>🎙️ Studio Suara Multi-Provider ({roles.length} Peran Audio)</h2>
          <p className="tts-picker-sub">
            {ttsEnabled ? 'TTS aktif' : 'TTS sedang mati (nyalakan di Aturan langsung / Audio)'} · Pilih Manual tiap kolom atau Acak biar tiap LIVE beda.
          </p>
        </div>
        <div className="tts-header-actions">
          <span className={`tunnel-badge ${badgeClass}`}>
            {azure.configured
              ? `Azure ${azure.region} · ${Math.round(usage.charsUsedMonth / 1000)}k/${Math.round(usage.monthlySoftCap / 1000)}k`
              : 'Edge Gratis'}
          </span>
          <button type="button" className="mini-chip" onClick={onOpenAzureModal}>🔑 Setup API Key Azure</button>
        </div>
      </div>

      <div className="tts-toolbar">
        <label>
          Mesin Suara
          <select
            value={ttsEngine}
            disabled={disabled || busy}
            onChange={e => void onChangeEngine(e.target.value as TtsEngineChoice)}
          >
            <option value="azure-tts" disabled={!azure.configured}>
              {azure.configured ? `Azure AI Speech (${azure.region} · Multi-Suara)` : 'Azure AI Speech (Pasang API Key dulu)'}
            </option>
            <option value="neural-edge">Neural Edge (Gratis · Ardi &amp; Gadis)</option>
            <option value="browser">Browser SpeechSynthesis (Offline)</option>
          </select>
        </label>

        <label>
          Mode Variasi LIVE
          <select
            value={selectionMode}
            disabled={disabled || busy}
            onChange={e => void changeMode(e.target.value === 'random-per-session' ? 'random-per-session' : 'manual')}
          >
            <option value="manual">Manual (Ikuti pilihan kolom)</option>
            <option value="random-per-session">Acak Otomatis Tiap Sesi LIVE Baru</option>
          </select>
        </label>

        <label>
          Profil Cepat
          <select
            value={presetId}
            disabled={disabled || busy}
            onChange={e => void selectPreset(e.target.value)}
          >
            {presets.map(p => (
              <option key={p.id} value={p.id}>{p.label}</option>
            ))}
            <option value="random">🎲 Hasil Acak</option>
            <option value="custom">🎛️ Kustom Manual</option>
          </select>
        </label>

        <div className="tts-quick-btns">
          <button type="button" className="mini-chip" disabled={disabled || busy} onClick={() => void randomizeNow()}>🎲 Acak</button>
          {roles.length >= 2 && (
            <button type="button" className="mini-chip" disabled={disabled || busy} onClick={() => void previewSound()}>🔊 Tes Duet</button>
          )}
        </div>
      </div>

      <div className="tts-role-grid" style={{gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))`}} data-role-columns={colCount}>
        {roles.map(spec => {
          const val = rolesDraft[spec.id] ?? {voice: spec.defaultVoice, ratePct: 0, pitchPct: 0}
          return (
            <div key={spec.id} className="tts-role-card" data-tts-role={spec.id}>
              <div className="row">
                <strong>{spec.label}</strong>
                <button type="button" className="mini-chip" disabled={disabled || busy} onClick={() => void previewSound(spec.id)}>🔊 Tes</button>
              </div>
              <p className="tts-role-desc">{spec.description}</p>
              <label>
                Suara Karakter
                <select
                  value={val.voice}
                  disabled={disabled || busy}
                  onChange={e => updateRole(spec.id, {voice: e.target.value})}
                >
                  <optgroup label="🇮🇩 Native Indonesia (id-ID)">
                    {nativeVoices.map(v => (
                      <option key={v.shortName} value={v.shortName}>
                        {v.displayName} ({v.gender === 'Male' ? 'Pria' : v.gender === 'Female' ? 'Wanita' : 'Netral'})
                      </option>
                    ))}
                  </optgroup>
                  {multiVoices.length > 0 && (
                    <optgroup label="🌍 Azure Multilingual (Fasih id-ID)">
                      {multiVoices.map(v => (
                        <option key={v.shortName} value={v.shortName}>
                          {v.displayName} ({v.gender === 'Male' ? 'Pria' : v.gender === 'Female' ? 'Wanita' : 'Netral'})
                        </option>
                      ))}
                    </optgroup>
                  )}
                </select>
              </label>
              <div className="tts-prosody-row">
                <label>
                  Kecepatan ({val.ratePct >= 0 ? `+${val.ratePct}%` : `${val.ratePct}%`})
                  <input
                    type="range"
                    min={-20}
                    max={44}
                    step={2}
                    value={val.ratePct}
                    disabled={disabled || busy}
                    onChange={e => updateRole(spec.id, {ratePct: Number(e.target.value)})}
                  />
                </label>
                <label>
                  Nada ({val.pitchPct >= 0 ? `+${val.pitchPct}%` : `${val.pitchPct}%`})
                  <input
                    type="range"
                    min={-14}
                    max={14}
                    step={2}
                    value={val.pitchPct}
                    disabled={disabled || busy}
                    onChange={e => updateRole(spec.id, {pitchPct: Number(e.target.value)})}
                  />
                </label>
              </div>
            </div>
          )
        })}
      </div>

      <div className="tts-picker-footer">
        <button type="button" className="send" disabled={disabled || busy} onClick={() => void saveManual()}>
          Simpan Pilihan {roles.length} Kolom Suara
        </button>
        {note && <span role="status">{note}</span>}
      </div>
    </section>
  )
}
