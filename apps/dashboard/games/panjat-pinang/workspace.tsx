import {useEffect, useMemo, useRef, useState} from 'react'
import type {PanjatSnapshot} from '../../../../packages/client/panjat-pinang.ts'
import {PANJAT_GIFTS, panjatGiftDisplayAction, panjatGiftGroups, simulatorPanjatGift} from '../../../../games/panjat-pinang/gifts.ts'
import {PANJAT_PINANG_V3_CONFIG} from '../../../../games/panjat-pinang/config.ts'
import {createPanjatSfx, type PanjatSfxKind} from '../../../renderer-panjat/sfx.ts'
import type {Operator, TtsAudioStatusDto, TtsEngineChoice} from '../../config.ts'
import {simulate, simulateCustomGift} from '../../simulator.ts'
import {TtsVoicePicker} from '../../tts-voice-picker.tsx'
import type {AudioApiCall} from '../../tts-setup-modal.tsx'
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
  applyLive,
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
  const displayedGiftMode = st?.giftMode === 'v1-legacy' ? 'v1-legacy' : 'v2-hype'
  const giftGroups = panjatGiftGroups()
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
      fxShort: panjatGiftDisplayAction(g, displayedGiftMode),
      estimateCoins: g.coins,
      ids: [g.simulatorId, ...('ids' in g ? g.ids : [])]
    })),
    [displayedGiftMode]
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
                Perintah (PINANG / NAIK / LICIN atau Gift #1–#14)
                <input value={command} onChange={e => setCommand(e.target.value)} maxLength={120} placeholder="PINANG, NAIK, LICIN, #1..#14, corgi, galaxy" required/>
              </label>
              <button className="send" disabled={empty || !command.trim()}>Kirim</button>
            </div>

            <h3 className="pp-section-title">Aksi gratis</h3>
            <p className="pp-menu-note">Semua penonton bisa ikut lomba tanpa gift. PINANG masuk antrean; NAIK membantu; LICIN mengganggu.</p>
            <div className="chip-strip">
              <button type="button" className="mini-chip" disabled={empty} onClick={() => void send([simulate('COMMENT', name.trim(), 'PINANG')], autoRandom)}>💬 PINANG</button>
              <button type="button" className="mini-chip" disabled={empty} onClick={() => void send([simulate('COMMENT', name.trim(), 'NAIK')], autoRandom)}>⬆️ NAIK</button>
              <button type="button" className="mini-chip" disabled={empty} onClick={() => void send([simulate('COMMENT', name.trim(), 'LICIN')], autoRandom)}>🛢️ LICIN</button>
              <button type="button" className="mini-chip" disabled={empty} onClick={() => void send([simulate('LIKE', name.trim())], autoRandom)}>❤️ Like</button>
              <button type="button" className="mini-chip" disabled={empty} onClick={() => void send([simulate('FOLLOW', name.trim())], autoRandom)}>➕ Follow</button>
              <button type="button" className="mini-chip" disabled={empty} onClick={() => void send([simulate('SHARE', name.trim())], autoRandom)}>↗️ Share</button>
            </div>
          </fieldset>
        </form>

        <section className="pp-menu-catalog" aria-label="Konsep gift simulator Panjat Pinang">
          <div className="pp-menu-heading">
            <h3>Gift Panjat Pinang</h3>
            <p>Konsep simulator, bukan daftar atau harga resmi akun TikTok. Gift sukarela; hasil lomba tidak dijamin. Ledakan energi dapat mengganti adegan gift.</p>
          </div>
          {([['helper', 'Bantu pendakian'], ['troll', 'Gimik & ganggu']] as const).map(([side, title]) => (
            <div className={`pp-menu-lane ${side}`} key={side}>
              <h4>{title} <span>{giftGroups[side].length} aksi</span></h4>
              <div className="pp-menu-items">
                {giftGroups[side].map(g => {
                  const idx = PANJAT_GIFTS.findIndex(item => item.key === g.key)
                  return <button key={g.key} type="button" className="pp-menu-gift" disabled={!canSimulate || empty || busy} onClick={() => void sendGiftAt(idx)}>
                    <span className="pp-menu-gift-name">{g.icon} {g.label}</span>
                    <span className="pp-menu-gift-action">{panjatGiftDisplayAction(g, displayedGiftMode)}</span>
                    {displayedGiftMode === 'v2-hype' && g.coins >= PANJAT_PINANG_V3_CONFIG.queue.vipMinCoins && <span className="pp-menu-vip-badge">Prioritas VIP</span>}
                  </button>
                })}
              </div>
            </div>
          ))}
          <aside className="pp-menu-vip-rule">
            <strong>Jalur VIP</strong> · Pada mode bawaan, event gift ≥{PANJAT_PINANG_V3_CONFIG.queue.vipMinCoins} koin masuk prioritas VIP (maks. {PANJAT_PINANG_V3_CONFIG.queue.vipSlots} slot dari {PANJAT_PINANG_V3_CONFIG.queue.maxActiveSlots}). Fast-track gratis tetap di jalur reguler. VIP bukan jaminan menang; koin aktual mengikuti event TikTok, bukan angka contoh simulator.
          </aside>
        </section>

        <details className="pp-test-sequence">
          <summary>Alat tes: kirim semua gift berurutan · {testedGifts.size}/{PANJAT_GIFTS.length} dicoba</summary>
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
        </details>

        <div className="live-footer-bar">
          {st?.hype && st?.giftMode !== 'v1-legacy' && (
            <div className="lf-group">
              <strong>⚡ W{st.hype.wave}:</strong>
              <div className="lf-chips">
                <span className="lf-score">{st.hype.energy}/{st.hype.nextThreshold}⚡</span>
                {st.hype.overflowBank > 0 && <span className="lf-score">+{st.hype.overflowBank}⚡</span>}
                <span className="lf-score">❤️ {st.hype.likeCount}/{st.hype.likeTarget}</span>
                <span className="lf-score">Total ❤️ {st.hype.totalLikes}</span>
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
      <section className="settings panel">
        <div className="row"><h2>Aturan Live Panjat Pinang (tanpa reset)</h2></div>
        <form onSubmit={async e => {
          e.preventDefault()
          const fd = new FormData(e.currentTarget)
          const durationMinutes = Number(fd.get('durationMinutes') ?? 60)
          const autoDemo = fd.get('autoDemo') === 'on'
          const giftMode = fd.get('giftMode') === 'v1-legacy' ? 'v1-legacy' : 'v2-hype'
          setLiveNote(await applyLive({durationMinutes, autoDemo, giftMode}))
        }}>
          <fieldset disabled={unavailable || isMismatch}>
            <label>Aturan gift &amp; energi
              <select key={'pp-gm-' + presetGiftMode} name="giftMode" defaultValue={presetGiftMode}>
                <option value="v2-hype">Lomba bersama · efek + energi (bawaan)</option>
                <option value="v1-legacy">Klasik · efek gift langsung</option>
              </select>
            </label>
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
        <div className="row"><h2>Audio SFX, Cuaca &amp; TTS Komentator 17-an (tanpa reset)</h2></div>
        <form onSubmit={async e => {
          e.preventDefault()
          const fd = new FormData(e.currentTarget)
          const tts = fd.get('tts') === 'on'
          const rawEngine = String(fd.get('ttsEngine') ?? 'neural-edge')
          const ttsEngine: TtsEngineChoice = rawEngine === 'browser' ? 'browser' : rawEngine === 'azure-tts' ? 'azure-tts' : 'neural-edge'
          const sfxVolume = Math.max(0, Math.min(100, Math.round(Number(fd.get('sfxVolume') ?? 80))))
          const ambienceMode = String(fd.get('ambienceMode') ?? 'auto')
          const ambienceVolume = Math.max(0, Math.min(100, Math.round(Number(fd.get('ambienceVolume') ?? 45))))
          setAudioNote(await applyLive({tts, ttsEngine, sfxVolume, ambienceMode, ambienceVolume}))
        }}>
          <fieldset disabled={unavailable || isMismatch}>
            <label>Suara Komentator 17-an (TTS)
              <select key={'pp-tts-' + String(presetTts)} name="tts" defaultValue={presetTts ? 'on' : 'off'}>
                <option value="on">Aktif (MC Ardi + Warga Gadis)</option>
                <option value="off">Mati</option>
              </select>
            </label>
            <label>Mesin Suara TTS
              <select key={'pp-ttse-' + presetTtsEngine} name="ttsEngine" defaultValue={presetTtsEngine}>
                <option value="azure-tts" disabled={!ttsAudio?.azure.configured}>
                  {ttsAudio?.azure.configured ? `Azure AI Speech (${ttsAudio.azure.region})` : 'Azure AI Speech (Pasang API Key dulu)'}
                </option>
                <option value="neural-edge">Neural Edge 48kHz (Natural · Ardi/Gadis)</option>
                <option value="browser">Browser Speech (Offline fallback)</option>
              </select>
            </label>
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
            <button className="send">Simpan audio &amp; TTS</button>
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
    </div>
  </>
}
