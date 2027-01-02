import {SessionBreakPanel} from './session-break-panel.tsx'
import type {SessionControlConfig} from '../../../../games/panjat-pinang/session-control.ts'
import {useEffect, useMemo, useRef, useState} from 'react'
import type {PanjatSnapshot} from '../../../../packages/client/panjat-pinang.ts'
import {panjatGiftSequenceCatalog} from '../../../../games/panjat-pinang/gifts.ts'
import {simulatorCatalogGift} from '../../../../packages/game-sdk/gift-catalog.ts'
import {createPanjatSfx, type PanjatSfxKind} from '../../../renderer-panjat-pinang/sfx.ts'
import type {Operator, TtsAudioStatusDto, TtsEngineChoice} from '../../config.ts'
import {simulate, simulateCustomGift, simulateLike} from '../../simulator.ts'
import {TtsVoicePicker} from '../../tts-voice-picker.tsx'
import type {AudioApiCall} from '../../tts-setup-modal.tsx'
import {GiftSequencePanel} from '../../components/gift-sequence-panel.tsx'
import {PanjatSanjungPanel} from '../../components/panjat-sanjung-panel.tsx'
import type {PanjatGiftBoardStyle, PanjatMcStyle} from '../../../../games/panjat-pinang/preset.ts'
import {
  advanceGiftCursor,
  markGiftTested,
  resolveUnifiedCommand,
  type GiftCatalogItem
} from '../../components/gift-sequence.ts'

export type PanjatWorkspaceTab = 'main' | 'live' | 'sanjung' | 'sound' | 'broadcast' | 'core' | 'database' | 'guide'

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
  applyLive,
  request,
  ttsAudio,
  onOpenAzureModal,
  onAudioApi,
  onChangeTtsEngine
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
  request: (path: string, body: unknown) => Promise<Response>
  ttsAudio?: TtsAudioStatusDto
  onOpenAzureModal: () => void
  onAudioApi: AudioApiCall
  onChangeTtsEngine: (next: TtsEngineChoice) => Promise<void>
}) {
  const [command, setCommand] = useState('PINANG')
  const [nextGiftIdx, setNextGiftIdx] = useState(0)
  const [testedGifts, setTestedGifts] = useState<Set<string>>(() => new Set())
  const [liveNote, setLiveNote] = useState('')
  const [audioNote, setAudioNote] = useState('')
  const [gameplayTab, setGameplayTab] = useState<'rules' | 'break' | 'mc-qa'>('rules')
  const [soundTab, setSoundTab] = useState<'tts' | 'sfx'>('tts')
  const testSfxRef = useRef<ReturnType<typeof createPanjatSfx> | null>(null)

  useEffect(() => () => { testSfxRef.current?.dispose(); testSfxRef.current = null }, [])

  function playTestCue(kinds: readonly PanjatSfxKind[]) {
    if (!testSfxRef.current) testSfxRef.current = createPanjatSfx({preview: false})
    const player = testSfxRef.current
    player.setVolume(presetSfxVol)
    kinds.forEach((k, idx) => {
      if (idx === 0) player.play(k, true)
      else window.setTimeout(() => player.play(k, true), idx * 480)
    })
  }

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
    () => panjatGiftSequenceCatalog().map(g => {
      const sim = simulatorCatalogGift(g.simulatorKey)
      return {
        key: g.key,
        simulatorKey: g.simulatorKey,
        icon: g.icon,
        label: `${g.gift} (${sim.tier})`,
        triggerName: g.gift,
        fxShort: g.animation,
        estimateCoins: g.coins ?? sim.coins,
        ids: [sim.giftId, g.key]
      }
    }),
    []
  )

  async function sendGiftAt(index: number) {
    const entry = giftCatalog[index]
    if (!entry || empty) return
    const {giftId} = simulatorCatalogGift(entry.simulatorKey ?? entry.key)
    const ev = simulateCustomGift(name.trim(), giftId, entry.triggerName, 1)
    await send([ev], autoRandom)
    setTestedGifts(prev => markGiftTested(prev, entry.key))
    setNextGiftIdx(advanceGiftCursor(index, giftCatalog.length))
  }

  async function submitUnified(e: React.FormEvent) {
    e.preventDefault()
    if (!canSimulate || empty) return
    const resolved = resolveUnifiedCommand(command, giftCatalog)
    if (resolved.kind === 'gift') {
      const idx = giftCatalog.findIndex(g => g.key === resolved.giftKey)
      if (idx >= 0) await sendGiftAt(idx)
      return
    }
    if (resolved.kind === 'comment') {
      await send([simulate('COMMENT', name.trim(), resolved.text)], autoRandom)
    }
  }

  const presetObj = operator?.preset as {
    durationMinutes?: number
    autoDemo?: boolean
    giftMode?: string
    tts?: boolean
    ttsEngine?: TtsEngineChoice
    sfxVolume?: number
    ambienceMode?: 'auto' | 'calm' | 'storm' | 'off'
    ambienceVolume?: number
  } | undefined
  const presetDur = Number(presetObj?.durationMinutes ?? 60)
  const presetDemo = Boolean(presetObj?.autoDemo ?? false)
  const presetGiftMode = String(presetObj?.giftMode ?? 'v2-hype')
  const presetTts = presetObj?.tts ?? true
  const presetTtsEngine = presetObj?.ttsEngine ?? 'neural-edge'
  const presetSfxVol = Number(presetObj?.sfxVolume ?? 80)
  const presetAmbMode = presetObj?.ambienceMode ?? 'auto'
  const presetAmbVol = Number(presetObj?.ambienceVolume ?? 45)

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
                Perintah (PINANG / NAIK / LICIN / KAPUR atau Gift #1–#6)
                <input value={command} onChange={e => setCommand(e.target.value)} maxLength={120} placeholder="PINANG, NAIK, LICIN, KAPUR, #1..#6, corgi, galaxy" required/>
              </label>
              <button className="send" disabled={empty || !command.trim()}>Kirim</button>
            </div>

            <div className="chip-strip">
              <button type="button" className="mini-chip" disabled={empty} onClick={() => void send([simulate('COMMENT', name.trim(), 'HADIR')], false)}>HADIR</button>
              <button type="button" className="mini-chip" disabled={empty} onClick={() => void send([simulate('COMMENT', name.trim(), 'PINANG')], autoRandom)}>💬 PINANG</button>
              <button type="button" className="mini-chip" disabled={empty} onClick={() => void send([simulate('COMMENT', name.trim(), 'NAIK')], autoRandom)}>⬆️ NAIK</button>
              <button type="button" className="mini-chip" disabled={empty} onClick={() => void send([simulate('COMMENT', name.trim(), 'LICIN')], autoRandom)}>🛢️ LICIN</button>
              <button type="button" className="mini-chip" disabled={empty} onClick={() => void send([simulate('COMMENT', name.trim(), 'KAPUR')], autoRandom)}>🧽 KAPUR</button>
              <button type="button" className="mini-chip" disabled={empty} onClick={() => void send([simulateLike(name.trim(), 1)], autoRandom)}>❤️ Like +1</button>
              <button type="button" className="mini-chip" disabled={empty} onClick={() => void send([simulate('LIKE', name.trim())], autoRandom)}>❤️ Like +100</button>
              <button type="button" className="mini-chip" disabled={empty} onClick={() => void send([simulate('FOLLOW', name.trim())], autoRandom)}>➕ Follow</button>
              <button type="button" className="mini-chip" disabled={empty} onClick={() => void send([simulate('SHARE', name.trim())], autoRandom)}>↗️ Share</button>
              <button type="button" className="mini-chip" disabled={empty} onClick={() => void send([simulate('JOIN', name.trim())], autoRandom)}>👋 Gabung</button>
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
          {st?.hype && st?.giftMode !== 'v1-legacy' && (
            <div className="lf-group">
              <strong>⚡ W{st.hype.wave}:</strong>
              <div className="lf-chips">
                <span className="lf-score">{st.hype.energy}/{st.hype.nextThreshold}⚡</span>
                {st.hype.overflowBank > 0 && <span className="lf-score">+{st.hype.overflowBank}⚡</span>}
                <span className="lf-score">❤️ {st.hype.likeCount}/{st.hype.likeTarget}</span>
              </div>
            </div>
          )}
          <div className="lf-group">
            <strong>Arena:</strong>
            <div className="lf-chips">
              <span className="lf-score">{st ? `${st.heightM.toFixed(1)}m / ${st.maxHeightM}m` : '0.0m / 15m'}</span>
              <span className="lf-score">Oli <b>{st?.oilLevel ?? 0}%</b></span>
              <span className="lf-score">{st?.runState ?? 'CLIMBING'}</span>
            </div>
          </div>
          <div className="lf-group lf-scores">
            <strong>Pemanjat:</strong>
            <div className="lf-chips">
              <span className="lf-score">
                {st?.climber ? `${st.climber.vip ? '👑 ' : ''}@${st.climber.username}` : 'Kosong'} · Antre {st?.queueMeta ? `${st.queueMeta.activeCount}/${st.queueMeta.maxSlots}${st.queueMeta.poolCount ? `+${st.queueMeta.poolCount}P` : ''}` : (st?.queue.length ?? 0)}
              </span>
              {st?.sultanBoard?.[0] && (
                <span className="lf-score">👑 {st.sultanBoard[0].username} <b>{st.sultanBoard[0].score}🏆</b></span>
              )}
            </div>
          </div>
        </div>
      </section>
    </div>

    <div className="tab-scroll-pane" hidden={tab !== 'live'}>
      <div className="panel-subtabs" role="tablist" aria-label="Sub-bagian Gameplay Panjat Pinang">
        <button type="button" role="tab" aria-selected={gameplayTab === 'rules'} onClick={() => setGameplayTab('rules')}>Aturan Gameplay</button>
        <button type="button" role="tab" aria-selected={gameplayTab === 'break'} onClick={() => setGameplayTab('break')}>Sesi Istirahat</button>
        <button type="button" role="tab" aria-selected={gameplayTab === 'mc-qa'} onClick={() => setGameplayTab('mc-qa')}>Tanya Jawab MC (AI)</button>
      </div>
      {gameplayTab === 'rules' && <section className="settings panel">
        <div className="row">
          <h2>Aturan Gameplay (tanpa reset)</h2>
          <div className="chip-strip">
            <button type="button" className="mini-chip" disabled={unavailable || isMismatch} onClick={async () => setLiveNote(await applyLive({chatUpHeightM: 0.65, chatDownHeightM: 0.45, chatDownOilPct: 5, likeBatchSize: 5, likeSupporterBoostM: 0.08, likeSelfBoostM: 0.15}))}>⚖️ Standar</button>
            <button type="button" className="mini-chip" disabled={unavailable || isMismatch} onClick={async () => setLiveNote(await applyLive({chatUpHeightM: 1.2, chatDownHeightM: 0.3, chatDownOilPct: 3, likeBatchSize: 3, likeSupporterBoostM: 0.15, likeSelfBoostM: 0.3}))}>🚀 Cepat Naik</button>
            <button type="button" className="mini-chip" disabled={unavailable || isMismatch} onClick={async () => setLiveNote(await applyLive({chatUpHeightM: 0.45, chatDownHeightM: 0.75, chatDownOilPct: 8, likeBatchSize: 8, likeSupporterBoostM: 0.06, likeSelfBoostM: 0.12}))}>🔥 Ekstrem Oli</button>
          </div>
        </div>
        <form onSubmit={async e => {
          e.preventDefault()
          const fd = new FormData(e.currentTarget)
          const durationMinutes = Number(fd.get('durationMinutes') ?? 60)
          const autoDemo = fd.get('autoDemo') === 'on'
          const autoCam = fd.get('autoCam') === 'on'
          const turnLimitSec = Math.max(30, Math.min(120, Number(fd.get('turnLimitSec') ?? 60)))
          const oilScale = Number(fd.get('oilScale') ?? 1)
          const chatUpHeightM = Math.max(0.1, Math.min(3, Number(fd.get('chatUpHeightM') ?? 0.65)))
          const chatDownHeightM = Math.max(0.05, Math.min(2.5, Number(fd.get('chatDownHeightM') ?? 0.45)))
          const chatDownOilPct = Math.max(0, Math.min(20, Math.round(Number(fd.get('chatDownOilPct') ?? 5))))
          const likeBatchSize = Math.max(1, Math.min(25, Math.round(Number(fd.get('likeBatchSize') ?? 5))))
          const likeSupporterBoostM = Math.max(0.02, Math.min(1.5, Number(fd.get('likeSupporterBoostM') ?? 0.08)))
          const likeSelfBoostM = Math.max(0.02, Math.min(2, Number(fd.get('likeSelfBoostM') ?? 0.15)))
          const vipShieldSec = Math.max(0, Math.min(10, Number(fd.get('vipShieldSec') ?? 4)))
          const vipBubblesEnabled = fd.get('vipBubblesEnabled') === 'on'
          const giftBoardStyle = String(fd.get('giftBoardStyle') ?? 'book-17an') as PanjatGiftBoardStyle
          const hypeOverflowCap = String(fd.get('hypeOverflowCap') ?? 'cap-1-wave')
          setLiveNote(await applyLive({
            durationMinutes, autoDemo, autoCam, turnLimitSec, oilScale,
            chatUpHeightM, chatDownHeightM, chatDownOilPct, likeBatchSize, likeSupporterBoostM, likeSelfBoostM,
            vipShieldSec, vipBubblesEnabled, giftBoardStyle, hypeOverflowCap,
            giftMode: 'v2-hype', giftPoints: true
          }))
        }}>
          <fieldset disabled={unavailable || isMismatch}>
            <label>👑 Poin Gift
              <select name="giftPoints" value="on" onChange={() => {}}>
                <option value="on">Aktif (+2 s/d +500 poin · 6-Tier T1–T6)</option>
              </select>
            </label>
            <label>🎬 Auto-Cam (Auto-Director)
              <select key={'pp-cam-' + String(st?.autoCam ?? true)} name="autoCam" defaultValue={(st?.autoCam ?? true) ? 'on' : 'off'}>
                <option value="on">Aktif (otomatis)</option>
                <option value="off">Manual (ikuti tombol kamera)</option>
              </select>
            </label>
            <label>⏱️ Batas Waktu Giliran (detik, 30–120)
              <input key={'pp-tl-' + (st?.turnMaxSec ?? 60)} type="number" name="turnLimitSec" min={30} max={120} defaultValue={st?.turnMaxSec ?? 60}/>
            </label>
            <label>🛢️ Tingkat Licin Oli Tiang
              <select key={'pp-oil-' + String((operator?.preset as {oilScale?: number} | undefined)?.oilScale ?? 1)} name="oilScale" defaultValue={String((operator?.preset as {oilScale?: number} | undefined)?.oilScale ?? 1)}>
                <option value="0.7">Santai (0.7×)</option>
                <option value="1">Normal (1.0×)</option>
                <option value="1.4">Chaos Ekstrem (1.4×)</option>
              </select>
            </label>
            <label>⬆️ Naik per Komentar NAIK (meter, 0.10–3.00)
              <input key={'pp-up-' + String((operator?.preset as {chatUpHeightM?: number} | undefined)?.chatUpHeightM ?? 0.65)} type="number" name="chatUpHeightM" min={0.1} max={3} step={0.05} defaultValue={(operator?.preset as {chatUpHeightM?: number} | undefined)?.chatUpHeightM ?? 0.65}/>
            </label>
            <label>🛢️ Turun per Komentar LICIN (meter, 0.05–2.50)
              <input key={'pp-dn-' + String((operator?.preset as {chatDownHeightM?: number} | undefined)?.chatDownHeightM ?? 0.45)} type="number" name="chatDownHeightM" min={0.05} max={2.5} step={0.05} defaultValue={(operator?.preset as {chatDownHeightM?: number} | undefined)?.chatDownHeightM ?? 0.45}/>
            </label>
            <label>💧 Tambah Oli per LICIN (%, 0–20)
              <input key={'pp-doil-' + String((operator?.preset as {chatDownOilPct?: number} | undefined)?.chatDownOilPct ?? 5)} type="number" name="chatDownOilPct" min={0} max={20} step={1} defaultValue={(operator?.preset as {chatDownOilPct?: number} | undefined)?.chatDownOilPct ?? 5}/>
            </label>
            <label>❤️ Jumlah Tap per Dorongan Like (1–25)
              <input key={'pp-lb-' + String((operator?.preset as {likeBatchSize?: number} | undefined)?.likeBatchSize ?? 5)} type="number" name="likeBatchSize" min={1} max={25} step={1} defaultValue={(operator?.preset as {likeBatchSize?: number} | undefined)?.likeBatchSize ?? 5}/>
            </label>
            <label>🤝 Naik per Batch Tap Penonton (meter, 0.02–1.50)
              <input key={'pp-lsup-' + String((operator?.preset as {likeSupporterBoostM?: number} | undefined)?.likeSupporterBoostM ?? 0.08)} type="number" name="likeSupporterBoostM" min={0.02} max={1.5} step={0.02} defaultValue={(operator?.preset as {likeSupporterBoostM?: number} | undefined)?.likeSupporterBoostM ?? 0.08}/>
            </label>
            <label>💪 Naik per Batch Tap Pemilik Avatar (meter, 0.02–2.00)
              <input key={'pp-lself-' + String((operator?.preset as {likeSelfBoostM?: number} | undefined)?.likeSelfBoostM ?? 0.15)} type="number" name="likeSelfBoostM" min={0.02} max={2} step={0.02} defaultValue={(operator?.preset as {likeSelfBoostM?: number} | undefined)?.likeSelfBoostM ?? 0.15}/>
            </label>
            <label>🛡️ Perisai VIP Awal (detik, 0–10)
              <input key={'pp-vs-' + ((operator?.preset as {vipShieldSec?: number} | undefined)?.vipShieldSec ?? 4)} type="number" name="vipShieldSec" min={0} max={10} defaultValue={(operator?.preset as {vipShieldSec?: number} | undefined)?.vipShieldSec ?? 4}/>
            </label>
            <label>🎨 Gaya Daftar Menu
              <select key={'pp-bs-' + (st?.giftBoardStyle ?? 'book-17an')} name="giftBoardStyle" defaultValue={st?.giftBoardStyle ?? 'book-17an'}>
                <option value="book-17an">Buku Menu 2-Kolom 17-an (Gaya A)</option>
                <option value="ticker-compact">Pita Kartu Ringkas (Gaya B)</option>
                <option value="minimal-fyp">Minimal FYP / Hype Saja (Gaya C)</option>
              </select>
            </label>
            <label>📅 Preset Durasi &amp; 4 Fase Makro
              <select key={'pp-dur-' + presetDur} name="durationMinutes" defaultValue={String(presetDur)}>
                {DURATION_OPTIONS.map(([m, label]) => <option key={m} value={m}>{label}</option>)}
              </select>
            </label>
            <label>🤖 Peserta Demo Lokal (Anti-Tiang Kosong)
              <select key={'pp-demo-' + String(presetDemo)} name="autoDemo" defaultValue={presetDemo ? 'on' : 'off'}>
                <option value="off">Mati (tunggu PINANG / Gift)</option>
                <option value="on">Aktif (isi otomatis saat kosong)</option>
              </select>
            </label>
            <label>👑 VIP Bundaran &amp; Gelembung Chat
              <select key={'pp-vb-' + String(st?.vipBubblesEnabled ?? true)} name="vipBubblesEnabled" defaultValue={(st?.vipBubblesEnabled ?? true) ? 'on' : 'off'}>
                <option value="on">Aktif (Mahkota 3D + Gelembung Chat)</option>
                <option value="off">Label VIP Saja (Tanpa Gelembung)</option>
              </select>
            </label>
            <label>⚡ Batas Overflow Hype (Anti-Spam Sultan)
              <select key={'pp-ov-' + String((operator?.preset as {hypeOverflowCap?: string} | undefined)?.hypeOverflowCap ?? 'cap-1-wave')} name="hypeOverflowCap" defaultValue={String((operator?.preset as {hypeOverflowCap?: string} | undefined)?.hypeOverflowCap ?? 'cap-1-wave')}>
                <option value="cap-1-wave">Aman LIVE · Maks 1 Wave Cadangan</option>
                <option value="no-overflow">1 Ledakan per Aksi · Tanpa Overflow</option>
                <option value="unlimited">Tanpa Batas · Mode Pesta/Demo</option>
              </select>
            </label>
            <button className="send">Simpan aturan gameplay</button>
          </fieldset>
          {liveNote && <span role="status">{liveNote}</span>}
        </form>
        <div className="row" style={{marginTop: '10px'}}>
          <button
            type="button"
            disabled={unavailable || isMismatch}
            onClick={async () => {
              const res = await request('viewer/quota/reset', {})
              setLiveNote(res.ok ? 'Kuota sesi penonton berhasil direset.' : 'Gagal reset kuota sesi.')
            }}
          >
            🔄 Reset Kuota Sesi Penonton
          </button>
        </div>
      </section>}
      {gameplayTab !== 'rules' && <SessionBreakPanel
        session={session}
        settings={(operator?.preset as {sessionBreak?: SessionControlConfig})?.sessionBreak}
        showSettings
        section={gameplayTab === 'mc-qa' ? 'mc-qa' : 'rules'}
        disabled={unavailable || isMismatch || busy}
        applyLive={applyLive}
        request={request}
      />}
    </div>

    <div className="tab-scroll-pane" hidden={tab !== 'sanjung'}>
      <PanjatSanjungPanel
        interaction={st?.interaction ?? (operator?.preset as {interaction?: {mcEnabled?: boolean; turnWarningTts?: boolean; mcStyle?: PanjatMcStyle; idleCallSec?: number; queueCueCooldownSec?: number}} | undefined)?.interaction}
        disabled={unavailable || isMismatch}
        applyLive={applyLive}
        request={request}
      />
    </div>

    <div className="tab-scroll-pane" hidden={tab !== 'sound'}>
      <div className="panel-subtabs" role="tablist" aria-label="Sub-bagian Audio dan Cuaca">
        <button type="button" role="tab" aria-selected={soundTab === 'tts'} onClick={() => setSoundTab('tts')}>Suara Ucapan (TTS)</button>
        <button type="button" role="tab" aria-selected={soundTab === 'sfx'} onClick={() => setSoundTab('sfx')}>Suasana Latar &amp; SFX</button>
      </div>
      {soundTab === 'tts' && <>
      <section className="settings panel">
        <div className="row"><h2>Suara Ucapan (TTS)</h2></div>
        <label className="sim-toggle">
          <input
            type="checkbox"
            disabled={unavailable || isMismatch}
            checked={presetTts}
            onChange={e => void applyLive({tts: e.target.checked})}
          />
          <span>Aktifkan suara komentator MC &amp; Warga 17-an (TTS)</span>
        </label>
      </section>
      <TtsVoicePicker
        gameId="panjat-pinang"
        ttsAudio={ttsAudio}
        ttsEnabled={presetTts}
        ttsEngine={presetTtsEngine}
        disabled={unavailable || isMismatch}
        onChangeEngine={onChangeTtsEngine}
        onOpenAzureModal={onOpenAzureModal}
        onApi={onAudioApi}
      />
      </>}
      {soundTab === 'sfx' && <section className="settings panel">
        <div className="row"><h2>Suasana Latar, Cuaca &amp; SFX 17-an (tanpa reset)</h2></div>
        <form onSubmit={async e => {
          e.preventDefault()
          const fd = new FormData(e.currentTarget)
          const sfxVolume = Math.max(0, Math.min(100, Math.round(Number(fd.get('sfxVolume') ?? 80))))
          const ambienceMode = String(fd.get('ambienceMode') ?? 'auto')
          const ambienceVolume = Math.max(0, Math.min(100, Math.round(Number(fd.get('ambienceVolume') ?? 45))))
          setAudioNote(await applyLive({sfxVolume, ambienceMode, ambienceVolume}))
        }}>
          <fieldset disabled={unavailable || isMismatch}>
            <label>Volume Efek Suara SFX ({presetSfxVol}%)
              <input key={'pp-sfxv-' + presetSfxVol} name="sfxVolume" type="range" min="0" max="100" step="5" defaultValue={presetSfxVol}/>
            </label>
            <label>Suasana Latar &amp; Cuaca (/angin.mp3 &amp; /hujan.mp3)
              <select key={'pp-ambm-' + presetAmbMode} name="ambienceMode" defaultValue={presetAmbMode}>
                <option value="auto">Otomatis ikuti cuaca &amp; fase</option>
                <option value="calm">Tenang (angin sepoi)</option>
                <option value="storm">Badai 17-an penuh</option>
                <option value="off">Mati</option>
              </select>
            </label>
            <label>Volume Suasana Cuaca ({presetAmbVol}%)
              <input key={'pp-ambv-' + presetAmbVol} name="ambienceVolume" type="range" min="0" max="100" step="5" defaultValue={presetAmbVol}/>
            </label>
            <button className="send">Simpan suasana &amp; SFX</button>
          </fieldset>
          {audioNote && <span role="status">{audioNote}</span>}
        </form>
        <div className="chip-strip" style={{marginTop: '10px'}}>
          <button type="button" className="mini-chip" onClick={() => playTestCue(['fall_whistle', 'splash', 'duck_squeak', 'crowd_laugh'])}>🌊 Jatuh + Ketawa</button>
          <button type="button" className="mini-chip" onClick={() => playTestCue(['win', 'crowd_cheer', 'fireworks'])}>🎉 Sorak Juara</button>
          <button type="button" className="mini-chip" onClick={() => playTestCue(['wind_gust'])}>🌪️ Angin Topan</button>
          <button type="button" className="mini-chip" onClick={() => playTestCue(['thunder'])}>⚡ Petir</button>
          <button type="button" className="mini-chip" onClick={() => playTestCue(['spicy_sizzle'])}>🌶️ Cabai</button>
          <button type="button" className="mini-chip" onClick={() => playTestCue(['corgi_bonk'])}>🐶 Corgi</button>
        </div>
      </section>}
    </div>
  </>
}
