import {useEffect, useMemo, useRef, useState} from 'react'
import {createGiftSfx} from '../../../renderer/gift-sfx.ts'
import type {Snapshot} from '../../../../packages/client/index.ts'
import {giftMenu} from '../../../../games/warung-bakso/gifts.ts'
import {simulatorCatalogGift} from '../../../../packages/game-sdk/gift-catalog.ts'
import type {Operator, TtsAudioStatusDto, TtsEngineChoice} from '../../config.ts'
import {burst, simulate, simulateCustomGift, voteBurst} from '../../simulator.ts'
import {LiveRulesPanel} from '../../settings.tsx'
import {Ambience} from '../../ambience.tsx'
import {TtsVoicePicker} from '../../tts-voice-picker.tsx'
import type {AudioApiCall} from '../../tts-setup-modal.tsx'
import {GiftSequencePanel} from '../../components/gift-sequence-panel.tsx'
import {SanjungPanel} from './sanjung-panel.tsx'
import {
  advanceGiftCursor,
  markGiftTested,
  resolveUnifiedCommand,
  type GiftCatalogItem
} from '../../components/gift-sequence.ts'

export type WarungWorkspaceTab = 'main' | 'live' | 'sanjung' | 'sound' | 'broadcast' | 'core' | 'database'

const quick = [
  ['LIKE', 'Suka ×100'],
  ['FOLLOW', 'Ikuti'],
  ['SHARE', 'Bagikan'],
  ['JOIN', 'Gabung'],
  ['BERSIH', 'Bersih'],
  ['BURST', '10 pesanan']
] as const

export function WarungBaksoWorkspace({
  tab,
  operator,
  issue,
  session,
  status,
  simulator,
  busy,
  unavailable,
  externalGameActive,
  tunnelUrl,
  feedback,
  autoRandom,
  setAutoRandom,
  rollViewer,
  name,
  rename,
  message,
  write,
  send,
  post,
  request,
  applyLive,
  ttsAudio,
  onOpenAzureModal,
  onAudioApi,
  onChangeTtsEngine
}: {
  tab: WarungWorkspaceTab
  operator?: Operator
  issue: string
  session?: Snapshot
  status: string
  simulator: boolean
  busy: boolean
  unavailable: boolean
  externalGameActive: boolean
  tunnelUrl: string
  feedback: string
  autoRandom: boolean
  setAutoRandom: (v: boolean) => void
  rollViewer: () => void
  name: string
  rename: (v: string) => void
  message: string
  write: (v: string) => void
  send: (events: ReturnType<typeof simulate>[], rotateViewer?: boolean) => Promise<void>
  post: (path: string, body: unknown) => Promise<string>
  request: (path: string, body: unknown) => Promise<Response>
  applyLive: (rules: {
    cooldown?: number; npc?: boolean; npcCount?: number; maxBowls?: number; autoCleanSec?: number;
    tts?: boolean; ttsEngine?: TtsEngineChoice; queueS08?: boolean;
    sessionDurationSec?: number; autoKillLiveStudio?: boolean; autoCam?: boolean; giftPoints?: boolean;
    giftMode?: 'v4-hype' | 'v3-legacy',v5Dialogue?:boolean,dialogueStyle?:'heboh-sultan'|'hangat-ramah'|'lucu-tongkrongan'|'tenang',dramaEnabled?:boolean,joinEnabled?:boolean,duetEnabled?:boolean,dramaIntervalSec?:number,joinCooldownSec?:number
  }) => Promise<string>
  ttsAudio?: TtsAudioStatusDto
  onOpenAzureModal: () => void
  onAudioApi: AudioApiCall
  onChangeTtsEngine: (next: TtsEngineChoice) => Promise<void>
}) {
  const [nextGiftIdx, setNextGiftIdx] = useState(0)
  const [testedGifts, setTestedGifts] = useState<Set<string>>(() => new Set())
  const [followStatus, setFollowStatus] = useState<'following'|'not_following'|'unknown'>('unknown')
  const warungSfxRef = useRef<ReturnType<typeof createGiftSfx> | null>(null)

  const sendViewerEvents=(events:ReturnType<typeof simulate>[],rotateViewer=true)=>
    send(events.map(event=>event.type==='COMMENT'
      ? {...event,user:{...event.user,followStatus}} : event),rotateViewer)

  function playWarungSfxTest(key: string) {
    if (!warungSfxRef.current) warungSfxRef.current = createGiftSfx()
    warungSfxRef.current.play(key, `test-${key}-${Date.now()}`, true)
  }

  // Reset cursor & checklist saat sesi baru
  useEffect(() => {
    setNextGiftIdx(0)
    setTestedGifts(new Set())
  }, [session?.sessionId])

  const customers = session?.state?.customers ?? []
  const scores = session?.state?.scores ?? []
  const realCustomers = customers.filter(c => !(c as {npc?: boolean}).npc && c.source !== 'npc')
  const activeViewerIds = realCustomers.map(c => c.id.toLowerCase())
  const empty = !name.trim()
  const hasTarget = !empty || realCustomers.length > 0
  const isClosed = session?.state?.liveSession?.phase === 'closed'
  const canSimulate = simulator && !unavailable && status === 'running' && !isClosed
  const canRunSequence = simulator && Boolean(operator) && !issue && status === 'running' && !isClosed && !empty

  const giftCatalog = useMemo<GiftCatalogItem[]>(
    () => giftMenu().map(g => {
      const sim = simulatorCatalogGift(g.key ?? 'rose')
      return {
        key: g.key ?? sim.giftId,
        icon: g.icon ?? '🎁',
        label: `${g.gift} (${g.tier ?? 'T1'})`,
        triggerName: g.gift,
        fxShort: g.action,
        estimateCoins: g.coins ?? sim.coins,
        ids: [sim.giftId, g.key ?? '']
      }
    }),
    []
  )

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

  async function sendGiftAtIndex(idx: number) {
    const entry = giftCatalog[idx]
    if (!entry) return
    setTestedGifts(prev => markGiftTested(prev, entry.key))
    setNextGiftIdx(advanceGiftCursor(idx, giftCatalog.length))
    const g = simulatorCatalogGift(entry.key)
    await sendViewerEvents([simulateCustomGift(name, g.giftId, g.giftName, 1)])
  }

  async function handleUnifiedSubmit() {
    const parsed = resolveUnifiedCommand(message, giftCatalog)
    if (parsed.kind === 'gift') {
      const idx = giftCatalog.findIndex(g => g.key === parsed.giftKey)
      if (idx >= 0) {
        await sendGiftAtIndex(idx)
        return
      }
    }
    if (parsed.kind === 'social') {
      await sendViewerEvents([simulate(parsed.action, name)])
      return
    }
    if (parsed.kind === 'burst') {
      await sendViewerEvents(burst(new Set(activeViewerIds)))
      return
    }
    await sendViewerEvents([simulate('COMMENT', name, parsed.kind === 'comment' ? parsed.text : message)])
  }

  return (
    <>
      <div className="workspace-main" hidden={tab !== 'main'}>
        {operator?.mode === 'tikfinity' && (
          <div className="live-mode-bar">
            <strong>Siaran TikTok LIVE Studio</strong>
            <em>{externalGameActive ? 'Layar terhubung' : 'Menunggu layar'}</em>
            {tunnelUrl && <code>{tunnelUrl}</code>}
          </div>
        )}

        <section className="panel interact-panel">
          <div className="interact-head">
            <h2>Interaksi penonton</h2>
            <label className="sim-toggle">
              <input type="checkbox" checked={autoRandom} onChange={e => setAutoRandom(e.target.checked)}/>
              <span>🎲 Auto-ganti penonton</span>
            </label>
            <button type="button" className="sim-roll" disabled={!simulator || unavailable} onClick={() => rollViewer()}>
              Acak nama
            </button>
            <output>{feedback}</output>
          </div>

          <form onSubmit={e => { e.preventDefault(); void handleUnifiedSubmit() }}>
            <fieldset disabled={!canSimulate}>
              <label className="sim-follow-choice">
                Status follow (simulator)
                <select value={followStatus} onChange={e=>setFollowStatus(e.target.value as typeof followStatus)}>
                  <option value="unknown">Tidak diketahui</option>
                  <option value="not_following">Belum follow</option>
                  <option value="following">Sudah follow</option>
                </select>
              </label>
              <div className="unified-cmd">
                <label className="uc-name">
                  Nama penonton
                  <input maxLength={64} value={name} onChange={e => rename(e.target.value)} required/>
                </label>
                <label className="uc-input">
                  Perintah (Komentar atau Gift #1–#6)
                  <input
                    maxLength={280}
                    value={message}
                    placeholder="bakso pedas, joget, atau #1..#6 / galaxy"
                    onChange={e => write(e.target.value)}
                    required
                  />
                </label>
                <button className="send" disabled={empty || !message.trim()}>Kirim</button>
              </div>

              <div className="chip-strip">
                {quick.map(([kind, text]) => (
                  <button
                    key={kind}
                    type="button"
                    className="mini-chip"
                    disabled={kind !== 'BURST' && empty}
                    onClick={() => void sendViewerEvents(kind === 'BURST' ? burst(new Set(activeViewerIds)) : kind === 'BERSIH' ? [simulate('COMMENT', name, 'bersih')] : [simulate(kind, name)])}
                  >
                    {text}
                  </button>
                ))}
                <button type="button" className="mini-chip" disabled={empty} onClick={() => void sendViewerEvents([simulate('COMMENT', name, 'bakso')])}>Bakso 🍜</button>
                <button type="button" className="mini-chip" disabled={empty} onClick={() => void sendViewerEvents([simulate('COMMENT', name, 'bakso pedas')])}>Pedas 🌶️</button>
                <button type="button" className="mini-chip" disabled={empty} onClick={() => void sendViewerEvents([simulate('COMMENT', name, 'bakso jumbo')])}>Jumbo</button>
                <button type="button" className="mini-chip" disabled={empty} onClick={() => void sendViewerEvents([simulate('COMMENT', name, 'ngutang bang')])}>Ngutang 🗯️</button>
                <button type="button" className="mini-chip" disabled={!hasTarget} onClick={() => void sendViewerEvents([simulate('COMMENT', targetFor('emote'), 'joget')], false)}>Joget 💃</button>
                <button type="button" className="mini-chip" disabled={!hasTarget} onClick={() => void sendViewerEvents([simulate('COMMENT', targetFor('emote'), 'lompat')], false)}>Lompat 🦘</button>
                <button type="button" className="mini-chip" disabled={!hasTarget} onClick={() => void sendViewerEvents([simulate('COMMENT', targetFor('emote'), 'mantap')], false)}>Mantap 👍</button>
                <button type="button" className="mini-chip" disabled={!hasTarget} onClick={() => void sendViewerEvents([simulate('COMMENT', targetFor('leave'), 'bayar')], false)}>Bayar 💳</button>
                <button type="button" className="mini-chip" disabled={!hasTarget} onClick={() => void sendViewerEvents([simulate('COMMENT', targetFor('leave'), 'keluar')], false)}>Keluar</button>
                <button type="button" className="mini-chip" onClick={() => void sendViewerEvents(voteBurst('hujan'))}>Hujan 3×</button>
                <button type="button" className="mini-chip" onClick={() => void sendViewerEvents(voteBurst('malam'))}>Malam 3×</button>
                <button type="button" className="mini-chip" onClick={() => void sendViewerEvents(voteBurst('pagi'))}>Pagi 3×</button>
              </div>
            </fieldset>
          </form>

          <GiftSequencePanel
            catalog={giftCatalog}
            nextIndex={nextGiftIdx}
            testedKeys={testedGifts}
            disabled={empty || !canSimulate || busy}
            canRunSequence={canRunSequence}
            pendingQueueCount={simulator && status === 'running' ? (session?.state?.giftQueue?.pending ?? 0) + (session?.state?.giftScene ? 1 : 0) : 0}
            onSendGiftAt={sendGiftAtIndex}
            onSendNextSequential={() => sendGiftAtIndex(nextGiftIdx)}
            onStopSequence={async () => {
              if (!session?.sessionId || unavailable) return
              await post('host', {
                sessionId: session.sessionId,
                requestId: `clear-gifts-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                action: 'clear-gifts'
              })
            }}
            onResetTested={() => { setNextGiftIdx(0); setTestedGifts(new Set()) }}
          />

          <div className="live-footer-bar">
            {session?.state?.hype && session?.state?.giftMode !== 'v3-legacy' && (
              <div className="lf-group">
                <strong>⚡ W{session.state.hype.wave}:</strong>
                <div className="lf-chips">
                  <span className="lf-score">{session.state.hype.energy}/{session.state.hype.nextThreshold}⚡</span>
                  {session.state.hype.overflowBank > 0 && (
                    <span className="lf-score">+{session.state.hype.overflowBank}⚡</span>
                  )}
                  <span className="lf-score">❤️ {session.state.hype.likeCount}/{session.state.hype.likeTarget}</span>
                </div>
              </div>
            )}
            <div className="lf-group">
              <strong>Pelanggan ({customers.length}):</strong>
              {customers.length ? (
                <div className="lf-chips">
                  {customers.slice(0, 6).map(c => (
                    <button key={c.id} type="button" className="lf-user" onClick={() => rename(c.username)}>{c.username}</button>
                  ))}
                  {customers.length > 6 && <span className="lf-more">+{customers.length - 6}</span>}
                </div>
              ) : (
                <span className="lf-empty">{simulator && status === 'ready' ? 'Mulai sesi lalu kirim bakso.' : 'Kosong'}</span>
              )}
            </div>
            <div className="lf-group lf-scores">
              <strong>Skor:</strong>
              {scores.length > 0 ? (
                <div className="lf-chips">
                  {scores.slice(0, 3).map((s, i) => (
                    <span className="lf-score" key={s.id}>
                      {i + 1}. {s.username} <b>{s.points} poin</b>
                    </span>
                  ))}
                </div>
              ) : (
                <span className="lf-empty">Belum ada</span>
              )}
            </div>
          </div>
        </section>
      </div>

      <div className="tab-scroll-pane" hidden={tab !== 'live'}>
        {operator && !issue && <LiveRulesPanel operator={operator} liveDisabled={unavailable} applyLive={applyLive}/>}
        {operator && !issue && (
          <section className="settings panel">
            <div className="row"><h2>Modul 8 · BAYAR / KELUAR &amp; 6 Animasi Kabur</h2></div>
            <label>
              Mode Waktu Makan Habis (15d)
              <select
                disabled={unavailable}
                value={String((operator.preset as {autoTimeoutMode?: string} | undefined)?.autoTimeoutMode ?? 'NEUTRAL_LEAVE')}
                onChange={e => void applyLive({autoTimeoutMode: e.target.value as 'NEUTRAL_LEAVE' | 'GRACE_DASH' | 'STRICT_PAY'} as never)}
              >
                <option value="NEUTRAL_LEAVE">NEUTRAL_LEAVE — Keluar Normal (Aman)</option>
                <option value="GRACE_DASH">GRACE_DASH — 65% Normal / 35% Kabur Lucu</option>
                <option value="STRICT_PAY">STRICT_PAY — Belum BAYAR = DINE_AND_DASH</option>
              </select>
            </label>
            <label>
              Gaya Papan Menu 9:16 (Anti-Static)
              <select
                disabled={unavailable}
                value={String((operator.preset as {menuStyle?: string} | undefined)?.menuStyle ?? 'book')}
                onChange={e => void applyLive({menuStyle: e.target.value as 'book' | 'ticker-compact' | 'minimal-fyp'} as never)}
              >
                <option value="book">Buku Menu 2-Halaman (Default)</option>
                <option value="ticker-compact">Ringkas (Header + Footer 1 Baris)</option>
                <option value="minimal-fyp">Minimal FYP (Header Status Saja)</option>
              </select>
            </label>
            <label className="sim-toggle">
              <input
                type="checkbox"
                disabled={unavailable}
                checked={(operator.preset as {dashAnimsEnabled?: boolean} | undefined)?.dashAnimsEnabled !== false}
                onChange={e => void applyLive({dashAnimsEnabled: e.target.checked} as never)}
              />
              <span>Aktifkan 6 Animasi 3D Komedi DINE_AND_DASH (Centong, Terpeleset, Cuci Mangkuk, Sorot, Sandal, Kucing)</span>
            </label>
            <div className="row">
              <button
                type="button"
                disabled={unavailable}
                onClick={() => void post('viewer/quota/reset', {})}
              >
                🔄 Reset Kuota Sesi Penonton
              </button>
            </div>
          </section>
        )}
      </div>

      <div className="tab-scroll-pane" hidden={tab !== 'sanjung'}>
        {operator && !issue && <SanjungPanel operator={operator} disabled={unavailable} applyLive={applyLive} request={request} session={session}/>}
      </div>

      <div className="tab-scroll-pane" hidden={tab !== 'sound'}>
        {operator && !issue && (
          <section className="settings panel">
            <div className="row"><h2>Suara Ucapan (TTS)</h2></div>
            <label className="sim-toggle">
              <input
                type="checkbox"
                disabled={unavailable}
                checked={Boolean(operator.preset?.tts)}
                onChange={e => void applyLive({tts: e.target.checked})}
              />
              <span>Aktifkan suara ucapan Koki &amp; Pelanggan (TTS)</span>
            </label>
          </section>
        )}
        <TtsVoicePicker
          gameId="warung-bakso"
          ttsAudio={ttsAudio}
          ttsEnabled={Boolean(operator?.preset?.tts)}
          ttsEngine={operator?.preset?.ttsEngine ?? 'neural-edge'}
          disabled={unavailable}
          onChangeEngine={onChangeTtsEngine}
          onOpenAzureModal={onOpenAzureModal}
          onApi={onAudioApi}
        />
        <Ambience key={session?.sessionId} sound={session?.state?.ambience} disabled={unavailable} post={post}/>
        <section className="settings panel">
          <div className="row"><h2>🔊 Tes Cepat SFX Warung Bakso</h2></div>
          <div className="chip-strip">
            <button type="button" className="mini-chip" onClick={() => playWarungSfxTest('rose')}>🌹 Gift Mawar</button>
            <button type="button" className="mini-chip" onClick={() => playWarungSfxTest('coffee')}>⚡ Turbo Kopi</button>
            <button type="button" className="mini-chip" onClick={() => playWarungSfxTest('chili')}>🌶️ Cabai Pedas</button>
            <button type="button" className="mini-chip" onClick={() => playWarungSfxTest('corgi')}>🐶 Corgi Parade SFX</button>
            <button type="button" className="mini-chip" onClick={() => playWarungSfxTest('lightning')}>⚡ Petir Hujan</button>
            <button type="button" className="mini-chip" onClick={() => playWarungSfxTest('galaxy')}>🌌 Galaxy Sultan</button>
          </div>
        </section>
      </div>
    </>
  )
}
