import {useEffect, useState} from 'react'
import {buildAiDialoguePrompt, getCategoryMeta, parseDialogueImportText} from './sanjung-prompt.ts'
import {bannedEntriesForRetry} from './sanjung-import.ts'
import {DashboardConfirmDialog} from './dashboard-confirm-dialog.tsx'

export type BankEntry = {
  id: string
  category: string
  subIntent: string
  speaker?: string
  tone?: string
  template: string
  replyTemplate?: string
  weight: number
  enabled: boolean
  source: string
  ctaIntent?: 'gift' | 'follow' | 'free'
}

export function SanjungBankIo({
  gameId,
  disabled,
  request,
  onCountChange,
  onTonesChange,
  dialogueStyle
}: {
  gameId: string
  disabled: boolean
  request: (path: string, body: unknown) => Promise<Response>
  onCountChange?: (count: number) => void
  onTonesChange?: (tones: string[]) => void
  dialogueStyle?: string
}) {
  const [entries, setEntries] = useState<BankEntry[]>([])
  const [categories, setCategories] = useState<string[]>([])
  const [placeholders, setPlaceholders] = useState<string[]>(['{name}'])
  const [speakerMap, setSpeakerMap] = useState<Record<string, string>>({})
  const [category, setCategory] = useState('')
  const [template, setTemplate] = useState('')
  const [reply, setReply] = useState('')
  const [ctaIntent, setCtaIntent] = useState<'gift' | 'follow' | 'free'>('free')
  const [pasteJson, setPasteJson] = useState('')
  const [promptCount, setPromptCount] = useState(15)
  const [allowBanned, setAllowBanned] = useState(false)
  const [replaceSeed, setReplaceSeed] = useState(false)
  const [rejectedList, setRejectedList] = useState<Array<{id: string; reason: string}>>([])
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState(false)
  const [pendingDialog, setPendingDialog] = useState<
    | {kind: 'allow-banned'; entries: Array<Record<string, unknown>>; packGameId?: string; replaceSeed: boolean; clearPasteOnSuccess: boolean}
    | {kind: 'clear'}
    | undefined
  >(undefined)

  async function refresh() {
    const res = await request('dialogue', {action: 'list', gameId})
    if (!res.ok) {
      setNotice('Bank dialog belum dapat dibaca.')
      return
    }
    const body = await res.json() as {
      entries?: BankEntry[]
      categories?: string[]
      placeholders?: string[]
      tones?: string[]
      speakerMap?: Record<string, string>
      count?: number
    }
    const list = body.entries ?? []
    const cats = body.categories ?? []
    setEntries(list)
    setCategories(cats)
    if (body.placeholders?.length) setPlaceholders(body.placeholders)
    if (body.speakerMap) setSpeakerMap(body.speakerMap)
    setCategory(prev => (prev && cats.includes(prev) ? prev : (cats[0] ?? '')))
    if (Array.isArray(body.tones)) onTonesChange?.(body.tones)
    onCountChange?.(body.count ?? list.length)
  }

  useEffect(() => { void refresh() }, [gameId])

  async function mutate(body: Record<string, unknown>, okMsg = 'Bank dialog diperbarui.') {
    setBusy(true)
    setRejectedList([])
    try {
      const response = await request('dialogue', {...body, gameId})
      const payload = await response.json().catch(() => ({})) as {
        result?: string
        detail?: string
        added?: number
        disabledSeeds?: number
        rejected?: Array<{id: string; reason: string}>
      }
      if (response.ok) {
        const rej = Array.isArray(payload.rejected) ? payload.rejected : []
        setRejectedList(rej)
        const seedNote = typeof payload.disabledSeeds === 'number' && payload.disabledSeeds > 0
          ? ` (${payload.disabledSeeds} seed bawaan dinonaktifkan)`
          : ''
        if (rej.length > 0 && typeof payload.added === 'number') {
          setNotice(`Berhasil impor ${payload.added} kalimat ke ${gameId}${seedNote}. ${rej.length} kalimat ditolak (lihat rincian di bawah).`)
        } else {
          setNotice(`${okMsg}${seedNote}`)
        }
        await refresh()
        return {ok: rej.length === 0, rejected: rej, added: payload.added ?? 0}
      }
      const rej = Array.isArray(payload.rejected) ? payload.rejected : []
      setRejectedList(rej)
      setNotice(
        response.status === 413
          ? 'Ditolak: ukuran JSON melebihi batas impor 512 KB. Bagi file menjadi beberapa batch.'
          : payload.result === 'wrong_game_pack'
          ? `Ditolak: file JSON milik game lain (wajib gameId "${gameId}").`
          : payload.detail
            ? `Ditolak: ${payload.detail}`
            : 'Entri ditolak (cek ID duplikat, kategori, batas karakter, atau aturan FYP-Safe).'
      )
      return {ok: false, rejected: rej, added: payload.added ?? 0}
    } catch {
      setNotice('Gagal menyimpan bank dialog.')
      return {ok: false, rejected: [] as Array<{id: string; reason: string}>, added: 0}
    } finally {
      setBusy(false)
    }
  }

  async function importRaw(rawText: string) {
    try {
      const parsed = parseDialogueImportText(rawText)
      const list = parsed.entries
        .filter(e => !e.source || e.source === 'custom' || e.source === 'ai')
        .map(e => ({
          id: e.id,
          category: e.category,
          subIntent: e.subIntent ?? 'ai_pack',
          ...(typeof e.speaker === 'string' ? {speaker: e.speaker} : {}),
          ...(typeof e.tone === 'string' ? {tone: e.tone} : {}),
          template: e.template,
          replyTemplate: e.replyTemplate,
          weight: e.weight ?? 10,
          ...(e.ctaIntent !== undefined ? {ctaIntent: e.ctaIntent} : {})
        }))
      if (!list.length || list.length > 500) throw new Error('range')
      const first = await mutate(
        {action: 'import', packGameId: parsed.packGameId, entries: list, allowBanned, replaceSeed},
        `Berhasil impor ${list.length} kalimat ke ${gameId}.`
      )
      const banned = allowBanned ? [] : bannedEntriesForRetry(list, first.rejected)
      if (banned.length) {
        setPendingDialog({
          kind: 'allow-banned',
          entries: banned,
          packGameId: parsed.packGameId,
          replaceSeed,
          clearPasteOnSuccess: first.rejected.length === banned.length
        })
      } else if (first.ok) setPasteJson('')
    } catch {
      setNotice('Format JSON tidak valid (maks 500 entri per impor).')
    } finally {
      setAllowBanned(false)
    }
  }

  function exportPack(onlyCustom: boolean) {
    const picked = onlyCustom ? entries.filter(e => e.source === 'custom') : entries
    const payload = {
      schemaVersion: 1,
      gameId,
      speakerMap,
      categories,
      placeholders,
      entries: picked
    }
    const blob = new Blob([JSON.stringify(payload, null, 2)], {type: 'application/json'})
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${gameId}-sanjung-${onlyCustom ? 'custom' : 'all'}-v1.json`
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
    setNotice(`Diekspor ${picked.length} kalimat (${gameId}).`)
  }

  async function confirmPendingDialog() {
    const pending = pendingDialog
    setPendingDialog(undefined)
    if (!pending) return
    if (pending.kind === 'clear') {
      await mutate({action: 'clear'}, `Bank dialog "${gameId}" dikosongkan.`)
      return
    }
    const retry = await mutate(
      {action: 'import', packGameId: pending.packGameId, entries: pending.entries, allowBanned: true, replaceSeed: pending.replaceSeed},
      `Berhasil impor kalimat yang disetujui ke ${gameId}.`
    )
    if (retry.ok && pending.clearPasteOnSuccess) setPasteJson('')
  }

  function clearBank() {
    setPendingDialog({kind: 'clear'})
  }

  async function copyAiPrompt() {
    const prompt = buildAiDialoguePrompt(gameId, categories, placeholders, promptCount, speakerMap, {
      category: category || undefined,
      dialogueStyle
    })
    try {
      await navigator.clipboard.writeText(prompt)
      setNotice(`Prompt AI (${promptCount} kalimat · kategori ${category || 'umum'}) tersalin! Tempel ke Gemini / ChatGPT lalu impor JSON-nya.`)
    } catch {
      setPasteJson(prompt)
      setNotice('Clipboard diblokir — prompt ditampilkan di kotak teks di bawah untuk disalin manual.')
    }
  }

  const shown = entries.filter(e => e.category === category)
  const catMeta = getCategoryMeta(category, placeholders)
  const maxTemplateLen = gameId === 'warung-bakso' ? 78 : 115

  return (
    <details open className="sanjung-bank" style={{marginTop: '10px'}}>
      <summary>Bank Komentar SQLite ({entries.length}) · kelola per kategori, Prompt AI &amp; Impor JSON</summary>
      <div className="sanjung-bank-body" style={{display: 'grid', gap: '10px', marginTop: '8px'}}>
        <div style={{display: 'grid', gap: '6px', padding: '10px', border: '1px solid #d5e2db', borderRadius: '10px', background: '#f7fbf9'}}>
          <label style={{display: 'grid', gap: '4px', fontWeight: 700}}>
            1. Pilih Kategori Dialog ({gameId})
            <select value={category} onChange={e => setCategory(e.target.value)}>
              {categories.map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </label>
          <p className="hint" style={{margin: 0, fontSize: '12px'}}>
            <strong>Kapan diputar:</strong> {catMeta.description}<br/>
            <strong>Placeholder didukung:</strong> <code>{catMeta.placeholders.join(' ')}</code>
          </p>
        </div>

        <div style={{display: 'grid', gap: '8px', padding: '10px', border: '1px solid #d5e2db', borderRadius: '10px', background: '#fff'}}>
          <div style={{display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center'}}>
            <label style={{display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: '12px', fontWeight: 700}}>
              Jumlah
              <select value={promptCount} onChange={e => setPromptCount(Number(e.target.value))}>
                <option value={15}>15 kalimat</option>
                <option value={30}>30 kalimat</option>
                <option value={50}>50 kalimat</option>
              </select>
            </label>
            <button type="button" onClick={() => void copyAiPrompt()} disabled={busy || !categories.length}>
              🤖 Salin Prompt AI ({category || 'Kategori'})
            </button>
            <label style={{cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: '6px', padding: '0 11px', height: '34px', border: '1px solid var(--line)', borderRadius: '9px', background: '#fff', fontWeight: 650, fontSize: '13px'}}>
              📥 Pilih File JSON
              <input
                type="file"
                accept=".json,application/json"
                hidden
                disabled={busy || disabled}
                onChange={e => {
                  const file = e.target.files?.[0]
                  if (file) void file.text().then(importRaw)
                  e.target.value = ''
                }}
              />
            </label>
          </div>

          <textarea
            rows={3}
            value={pasteJson}
            disabled={busy || disabled}
            onChange={e => setPasteJson(e.target.value)}
            placeholder={`Tempel langsung hasil JSON dari Gemini / ChatGPT untuk kategori ${category || gameId} di sini…`}
          />
          <div style={{display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', justifyContent: 'space-between'}}>
            <div style={{display: 'flex', flexWrap: 'wrap', gap: '10px', alignItems: 'center'}}>
              <button
                type="button"
                className="send"
                disabled={busy || disabled || !pasteJson.trim()}
                onClick={() => void importRaw(pasteJson)}
              >
                📥 Impor JSON dari Teks
              </button>
              <label className="sim-toggle" style={{fontSize: '12px'}}>
                <input
                  type="checkbox"
                  checked={replaceSeed}
                  disabled={busy || disabled}
                  onChange={e => setReplaceSeed(e.target.checked)}
                />
                <span>🔄 Nonaktifkan seed bawaan kategori yang diimpor</span>
              </label>
              <label className="sim-toggle" style={{fontSize: '12px'}}>
                <input
                  type="checkbox"
                  checked={allowBanned}
                  disabled={busy || disabled}
                  onChange={e => setAllowBanned(e.target.checked)}
                />
                <span>⚠️ Izinkan kata terlarang untuk impor ini</span>
              </label>
            </div>
            <details style={{fontSize: '11.5px', color: '#526c62'}}>
              <summary style={{cursor: 'pointer'}}>Lihat contoh format JSON</summary>
              <code>{'{"schemaVersion":1,"gameId":"' + gameId + '","entries":[{"id":"...","category":"' + (category || 'FOLLOW') + '","speaker":"chef","tone":"' + (dialogueStyle || 'heboh') + '","template":"...","weight":12}]}'}</code>
            </details>
          </div>
          {rejectedList.length > 0 && (
            <div style={{padding: '8px 10px', borderRadius: '8px', background: '#fff4ec', border: '1px solid #f0c9a8', fontSize: '12px', color: '#7c2d12'}}>
              <strong>{rejectedList.length} kalimat ditolak:</strong>
              <ul style={{margin: '4px 0 0', paddingLeft: '18px'}}>
                {rejectedList.map((r, i) => (
                  <li key={`${r.id}-${i}`}><code>{r.id}</code>: {r.reason}</li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <p style={{margin: 0, fontWeight: 700}}>{shown.length} kalimat dalam kategori {category || '-'}</p>
        <div className="sanjung-list">
          {shown.map(e => (
            <label key={e.id} className="sim-toggle">
              <input
                type="checkbox"
                checked={e.enabled}
                disabled={busy || disabled}
                onChange={event => void mutate({action: 'toggle', id: e.id, enabled: event.target.checked})}
              />
              <span>
                {e.template}{' '}
                <small>
                  ({e.speaker ? `${e.speaker === 'customer' ? 'Tamu' : 'Koki'}${e.tone ? ` · ${e.tone}` : ''} · ` : ''}{e.id}{e.ctaIntent ? ` · ${e.ctaIntent}` : ''})
                </small>
              </span>
            </label>
          ))}
        </div>

        <form
          className="sanjung-form"
          onSubmit={event => {
            event.preventDefault()
            void mutate({
              action: 'add',
              entry: {
                id: `custom_${Date.now().toString(36)}`,
                category,
                subIntent: 'operator',
                ...(dialogueStyle ? {tone: dialogueStyle} : {}),
                template,
                replyTemplate: reply || undefined,
                weight: 10,
                ...(category === 'SOFT_CTA' ? {ctaIntent} : {})
              }
            }).then(ok => { if (ok) { setTemplate(''); setReply('') } })
          }}
        >
          {category === 'SOFT_CTA' && (
            <label>
              Tujuan ajakan
              <select value={ctaIntent} onChange={e => setCtaIntent(e.target.value as typeof ctaIntent)}>
                <option value="free">Interaksi gratis</option>
                <option value="follow">Follow</option>
                <option value="gift">Gift</option>
              </select>
            </label>
          )}
          <label>
            Ucapan Host / MC (maks {maxTemplateLen} karakter)
            <input maxLength={maxTemplateLen} value={template} onChange={e => setTemplate(e.target.value)} placeholder="Halo Kak {name}, seru banget nih!" required/>
          </label>
          <label>
            Balasan Duet (opsional)
            <input maxLength={68} value={reply} onChange={e => setReply(e.target.value)}/>
          </label>
          <button type="submit" className="send" disabled={busy || disabled || !category}>Tambah kalimat</button>
        </form>
        <div style={{display: 'flex', flexWrap: 'wrap', gap: '8px', alignItems: 'center', paddingTop: '6px', borderTop: '1px solid #e1ece6'}}>
          <button type="button" onClick={() => exportPack(true)} disabled={busy}>
            📤 Ekspor JSON Custom
          </button>
          <button type="button" onClick={() => exportPack(false)} disabled={busy}>
            📦 Ekspor Semua ({entries.length})
          </button>
          <button type="button" onClick={clearBank} disabled={disabled || busy || entries.length === 0}>
            🗑️ Kosongkan Bank
          </button>
        </div>
        {notice && <output role="status">{notice}</output>}
      </div>
      {pendingDialog && (
        <DashboardConfirmDialog
          title={pendingDialog.kind === 'clear' ? 'Kosongkan bank dialog?' : 'Izinkan kalimat yang diblokir?'}
          description={pendingDialog.kind === 'clear'
            ? `Seluruh bank dialog ${gameId} akan dikosongkan. Anda dapat mengisinya kembali lewat Salin Prompt AI lalu Impor JSON.`
            : `${pendingDialog.entries.length} kalimat mengandung kata yang diblokir. Jika disetujui, hanya kalimat tersebut yang dikirim ulang dan disimpan dengan izin Anda di bank ${gameId}.`}
          confirmLabel={pendingDialog.kind === 'clear' ? 'Kosongkan bank' : 'Izinkan dan impor'}
          destructive={pendingDialog.kind === 'clear'}
          onConfirm={() => void confirmPendingDialog()}
          onCancel={() => setPendingDialog(undefined)}
        />
      )}
    </details>
  )
}
