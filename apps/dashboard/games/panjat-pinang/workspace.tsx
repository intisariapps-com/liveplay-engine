import {useEffect, useMemo, useState} from 'react'
import type {PanjatSnapshot} from '../../../../packages/client/panjat-pinang.ts'
import {PANJAT_GIFTS, simulatorPanjatGift} from '../../../../games/panjat-pinang/gifts.ts'
import type {Operator} from '../../config.ts'
import {simulate, simulateCustomGift} from '../../simulator.ts'
import {GiftSequencePanel} from '../../components/gift-sequence-panel.tsx'
import {
  advanceGiftCursor,
  markGiftTested,
  resolveUnifiedCommand,
  type GiftCatalogItem
} from '../../components/gift-sequence.ts'

export type PanjatWorkspaceTab = 'main' | 'live' | 'sound' | 'core'

const DURATION_OPTIONS = [
  [4, '4 menit (Uji Cepat)'],
  [30, '30 menit'],
  [60, '60 menit (Standar)'],
  [120, '120 menit (Wave Loop)']
] as const

export function PanjatPinangWorkspace({
  tab,
  operator,
  issue,
  session,
  activeServerGameId,
  status,
  simulator,
  busy,
  unavailable,
  feedback,
  autoRandom,
  setAutoRandom,
  rollViewer,
  name,
  rename,
  send,
  applyLive
}: {
  tab: PanjatWorkspaceTab
  operator?: Operator
  issue: string
  session?: PanjatSnapshot
  activeServerGameId: string
  status: string
  simulator: boolean
  busy: boolean
  unavailable: boolean
  feedback: string
  autoRandom: boolean
  setAutoRandom: (v: boolean) => void
  rollViewer: () => void
  name: string
  rename: (v: string) => void
  send: (events: (ReturnType<typeof simulate> | ReturnType<typeof simulateCustomGift>)[], rotateViewer?: boolean) => Promise<void>
  applyLive: (rules: Record<string, unknown>) => Promise<string>
}) {
  const [command, setCommand] = useState('NAIK')
  const [nextGiftIdx, setNextGiftIdx] = useState(0)
  const [testedGifts, setTestedGifts] = useState<Set<string>>(() => new Set())
  const [liveNote, setLiveNote] = useState('')

  useEffect(() => {
    setNextGiftIdx(0)
    setTestedGifts(new Set())
  }, [session?.sessionId])

  const st = session?.state
  const isMismatch = activeServerGameId !== 'panjat-pinang'
  const isClosed = st?.liveSession?.phase === 'closed'
  const empty = !name.trim()
  const canSimulate = !isMismatch && simulator && !unavailable && status === 'running' && !isClosed
  const canRunSequence = !isMismatch && simulator && Boolean(operator) && !issue && status === 'running' && !isClosed && !empty

  const giftCatalog = useMemo<GiftCatalogItem[]>(
    () => PANJAT_GIFTS.map(g => ({
      key: g.key,
      icon: g.icon,
      label: g.label,
      triggerName: g.label,
      fxShort: g.fxShort,
      estimateCoins: g.coins,
      ids: [g.simulatorId, ...('ids' in g ? g.ids : [])]
    })),
    []
  )

  async function sendGiftAt(index: number) {
    const entry = PANJAT_GIFTS[index]
    if (!entry || empty) return
    const {giftId, giftName} = simulatorPanjatGift(entry.key)
    const ev = simulateCustomGift(name.trim(), giftId, giftName, 1)
    await send([ev], autoRandom)
    setTestedGifts(prev => markGiftTested(prev, entry.key))
    setNextGiftIdx(advanceGiftCursor(index, PANJAT_GIFTS.length))
  }

  async function submitUnified(e: React.FormEvent) {
    e.preventDefault()
    if (!canSimulate || empty) return
    const resolved = resolveUnifiedCommand(command, giftCatalog)
    if (resolved.kind === 'gift') {
      const idx = PANJAT_GIFTS.findIndex(g => g.key === resolved.giftKey)
      if (idx >= 0) await sendGiftAt(idx)
      return
    }
    if (resolved.kind === 'comment') {
      await send([simulate('COMMENT', name.trim(), resolved.text)], autoRandom)
    }
  }

  const presetDur = Number((operator?.preset as {durationMinutes?: number} | undefined)?.durationMinutes ?? 60)
  const presetDemo = Boolean((operator?.preset as {autoDemo?: boolean} | undefined)?.autoDemo ?? false)

  return <>
    <div className="workspace-main" hidden={tab !== 'main'}>
      {isMismatch && (
        <section className="panel">
          <p role="status">
            Server aktif saat ini menjalankan <strong>{activeServerGameId}</strong>. Jalankan{' '}
            <code>npm start -- panjat-pinang open</code> untuk menjalankan sesi Panjat Pinang 3D.
          </p>
        </section>
      )}

      <section className="panel interact-panel">
        <div className="interact-head">
          <h2>🎋 Panjat Pinang 3D · Interaksi</h2>
          <label className="sim-toggle">
            <input type="checkbox" checked={autoRandom} onChange={e => setAutoRandom(e.target.checked)}/>
            <span>🎲 Auto-ganti penonton</span>
          </label>
          <button type="button" className="sim-roll" disabled={busy || !simulator || unavailable} onClick={() => rollViewer()}>
            Acak nama
          </button>
          <output>{feedback}</output>
        </div>

        <form onSubmit={e => void submitUnified(e)}>
          <fieldset disabled={!canSimulate}>
            <div className="unified-cmd">
              <label className="uc-name">
                Nama penonton
                <input value={name} onChange={e => rename(e.target.value)} maxLength={24} placeholder="Penonton" required/>
              </label>
              <label className="uc-input">
                Perintah (NAIK / LICIN atau Gift #1–#14)
                <input value={command} onChange={e => setCommand(e.target.value)} maxLength={120} placeholder="NAIK, LICIN, #1..#14, corgi, galaxy" required/>
              </label>
              <button className="send" disabled={empty || !command.trim()}>Kirim</button>
            </div>

            <div className="chip-strip">
              <button type="button" className="mini-chip" disabled={empty} onClick={() => void send([simulate('COMMENT', name.trim(), 'NAIK')], autoRandom)}>⬆️ NAIK</button>
              <button type="button" className="mini-chip" disabled={empty} onClick={() => void send([simulate('COMMENT', name.trim(), 'LICIN')], autoRandom)}>🛢️ LICIN</button>
              <button type="button" className="mini-chip" disabled={empty} onClick={() => void sendGiftAt(0)}>🌹 Antre Rose</button>
              <button type="button" className="mini-chip" disabled={empty} onClick={() => void sendGiftAt(3)}>🧴 VIP Salip</button>
              <button type="button" className="mini-chip" disabled={empty} onClick={() => void sendGiftAt(9)}>🍩 Oli +30%</button>
              <button type="button" className="mini-chip" disabled={empty} onClick={() => void sendGiftAt(12)}>🐶 Corgi</button>
              <button type="button" className="mini-chip" disabled={empty} onClick={() => void sendGiftAt(5)}>🌌 Galaxy</button>
            </div>
          </fieldset>
        </form>

        <GiftSequencePanel
          catalog={giftCatalog}
          nextIndex={nextGiftIdx}
          testedKeys={testedGifts}
          disabled={!canSimulate || empty || busy}
          canRunSequence={canRunSequence}
          onSendGiftAt={sendGiftAt}
          onSendNextSequential={() => sendGiftAt(nextGiftIdx)}
          onResetTested={() => {
            setTestedGifts(new Set())
            setNextGiftIdx(0)
          }}
        />

        <div className="live-footer-bar">
          <div className="lf-group">
            <strong>Arena:</strong>
            <div className="lf-chips">
              <span className="lf-score">{st ? `${st.heightM.toFixed(1)}m / ${st.maxHeightM}m` : '0.0m / 15m'}</span>
              <span className="lf-score">Oli <b>{st?.oilLevel ?? 0}%</b></span>
              <span className="lf-score">{st?.runState ?? 'CLIMBING'}</span>
              <span className="lf-score">{st?.phase.label ?? 'Fase 1'}</span>
            </div>
          </div>
          <div className="lf-group lf-scores">
            <strong>Pemanjat:</strong>
            <div className="lf-chips">
              <span className="lf-score">
                {st?.climber ? `${st.climber.vip ? '👑 ' : ''}@${st.climber.username}` : 'Kosong'} · Antre {st?.queue.length ?? 0} · Buf {st?.giftBufferCount ?? 0}
              </span>
              {st?.hallOfFame?.[0] && (
                <span className="lf-score">🏆 {st.hallOfFame[0].username} <b>{st.hallOfFame[0].wins}×</b></span>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>

    <div className="tab-scroll-pane" hidden={tab !== 'live'}>
      <section className="settings panel">
        <div className="row"><h2>Aturan Live Panjat Pinang (tanpa reset)</h2></div>
        <form onSubmit={async e => {
          e.preventDefault()
          const fd = new FormData(e.currentTarget)
          const durationMinutes = Number(fd.get('durationMinutes') ?? 60)
          const autoDemo = fd.get('autoDemo') === 'on'
          setLiveNote(await applyLive({durationMinutes, autoDemo}))
        }}>
          <fieldset disabled={unavailable || isMismatch}>
            <label>Preset Durasi &amp; 4 Fase Makro
              <select key={'pp-dur-' + presetDur} name="durationMinutes" defaultValue={String(presetDur)}>
                {DURATION_OPTIONS.map(([m, label]) => <option key={m} value={m}>{label}</option>)}
              </select>
            </label>
            <label>Peserta Demo Lokal (Anti-Tiang Kosong)
              <select key={'pp-demo-' + String(presetDemo)} name="autoDemo" defaultValue={presetDemo ? 'on' : 'off'}>
                <option value="off">Mati (tunggu Rose / NAIK)</option>
                <option value="on">Aktif (isi otomatis saat kosong)</option>
              </select>
            </label>
            <button className="send">Simpan aturan live</button>
          </fieldset>
          {liveNote && <span role="status">{liveNote}</span>}
        </form>
      </section>
    </div>

    <div className="tab-scroll-pane" hidden={tab !== 'sound'}>
      <section className="settings panel">
        <div className="row"><h2>Audio SFX Prosedural Panjat Pinang</h2></div>
        <p>Panjat Pinang 3D memakai 9 SFX Web Audio prosedural ringan (siulan jatuh, BYUR! lumpur, kapur, petir, kembang api, Corgi bonk). Nyalakan tombol <strong>Suara</strong> di panel Pratinjau 9:16 untuk mendengar suara lokal.</p>
      </section>
    </div>
  </>
}
