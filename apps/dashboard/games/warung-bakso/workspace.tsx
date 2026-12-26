import {useMemo} from 'react'
import type {Snapshot} from '../../../../packages/client/index.ts'
import {V3_GIFTS} from '../../../../games/warung-bakso/gifts.ts'
import type {Operator} from '../../config.ts'
import {burst, simulate, simulateGift, voteBurst, type GiftPreset} from '../../simulator.ts'
import {LiveRulesPanel} from '../../settings.tsx'
import {Ambience} from '../../ambience.tsx'
import {GiftSequencePanel} from '../../components/gift-sequence-panel.tsx'
import type {GiftCatalogItem} from '../../components/gift-sequence.ts'

export type WarungWorkspaceTab = 'main' | 'live' | 'sound' | 'core'

const quick = [
  ['LIKE', 'Suka ×100', 'M12 21 3 12C-2 5 7 0 12 7C17 0 26 5 21 12Z'],
  ['FOLLOW', 'Ikuti', 'M15 20c0-8-13-8-13 0 M12 7a4 4 0 1 1-8 0a4 4 0 1 1 8 0M19 7v6M16 10h6'],
  ['GIFT', 'Hadiah', 'M2 7h20v4H2zM4 11v10h16V11M12 21V7C3 7 4-3 12 7C20-3 21 7 12 7'],
  ['SHARE', 'Bagikan', 'M4 20Q3 8 14 8V3l8 8-8 6v-4Q7 13 4 20Z'],
  ['JOIN', 'Gabung', 'M4 12h11M10 7l5 5-5 5M14 3h6v18h-6'],
  ['BERSIH', 'Bersih', 'M4 19h16M7 16l2-9h6l2 9M9 7V4h6v3'],
  ['BURST', '10 pesanan', 'M14 2 4 14h7l-1 8 10-12h-7z']
] as const

function Icon({path}: {path: string}) {
  return <svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round"><path d={path}/></svg>
}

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
  selectedGift,
  setSelectedGift,
  rollGiftOnly,
  name,
  rename,
  message,
  write,
  send,
  post,
  applyLive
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
  selectedGift: GiftPreset
  setSelectedGift: (v: GiftPreset) => void
  rollGiftOnly: () => void
  name: string
  rename: (v: string) => void
  message: string
  write: (v: string) => void
  send: (events: ReturnType<typeof simulate>[], rotateViewer?: boolean) => Promise<void>
  post: (path: string, body: unknown) => Promise<string>
  applyLive: (rules: {
    cooldown: number; npc?: boolean; npcCount?: number; maxBowls?: number; autoCleanSec?: number;
    tts?: boolean; ttsEngine?: 'browser' | 'neural-edge'; queueS08?: boolean;
    sessionDurationSec?: number; autoKillLiveStudio?: boolean
  }) => Promise<string>
}) {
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
    () => V3_GIFTS.map(g => ({
      key: g.key,
      icon: g.icon,
      label: g.label,
      triggerName: g.marqueeGift,
      fxShort: g.fxShort,
      estimateCoins: g.estimateCoins
    })),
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

  return (
    <>
      <div hidden={tab !== 'main'}>
        {operator?.mode === 'tikfinity' && (
          <section className="panel">
            <div className="row"><h2>Siaran TikTok LIVE Studio</h2><em>{externalGameActive ? 'Layar terhubung' : 'Menunggu layar'}</em></div>
            <p className="aside-note" style={{color: '#526c62', marginTop: '6px'}}>
              {tunnelUrl ? <>URL Tunnel aktif: <code>{tunnelUrl}</code></> : 'Atur atau salin tautan Tunnel di tab Sumber & pengaturan.'}
            </p>
          </section>
        )}

        <section className="panel">
          <div className="row"><h2>Interaksi penonton</h2><output>{feedback}</output></div>
          <div className="sim-bar">
            <label className="sim-toggle">
              <input type="checkbox" checked={autoRandom} onChange={e => setAutoRandom(e.target.checked)}/>
              <span>🎲 Auto-ganti penonton &amp; variasi pesanan</span>
            </label>
            <button type="button" className="sim-roll" disabled={!simulator || unavailable} onClick={() => rollViewer()}>
              Acak sekarang
            </button>
          </div>
          <form onSubmit={e => { e.preventDefault(); void send([simulate('COMMENT', name, message)]) }}>
            <fieldset disabled={!canSimulate}>
              <div className="fields">
                <label>Nama penonton<input maxLength={64} value={name} onChange={e => rename(e.target.value)} required/></label>
                <label>Komentar<input maxLength={280} value={message} onChange={e => write(e.target.value)} required/></label>
                <button className="send" disabled={empty || !message.trim()}>Kirim<Icon path="M3 3l18 9-18 9 3-9zM6 12h15"/></button>
              </div>
              <div className="gift-quick-row">
                <label>
                  Pilih Gift Baru (13 Trigger)
                  <select value={selectedGift} onChange={e => setSelectedGift(e.target.value as GiftPreset)}>
                    {giftCatalog.map((g, idx) => (
                      <option key={g.key} value={g.key}>
                        #{String(idx + 1).padStart(2, '0')} {g.icon} {g.label} ({g.triggerName} → {g.fxShort})
                      </option>
                    ))}
                  </select>
                </label>
                <button type="button" className="gift-roll-btn" disabled={!canSimulate} onClick={rollGiftOnly}>
                  🎲 Acak Gift
                </button>
                <button
                  type="button"
                  className="gift-send-btn"
                  disabled={empty || !canSimulate}
                  onClick={() => void send([simulateGift(name, selectedGift, 1)])}
                >
                  🎁 Kirim Gift
                </button>
              </div>
              <div className="quick">
                {quick.map(([kind, text, path]) => (
                  <button
                    key={kind}
                    type="button"
                    disabled={kind !== 'BURST' && empty}
                    onClick={() => void send(kind === 'BURST' ? burst(new Set(activeViewerIds)) : kind === 'BERSIH' ? [simulate('COMMENT', name, 'bersih')] : [simulate(kind, name)])}
                  >
                    <Icon path={path}/>{text}
                  </button>
                ))}
              </div>
              <div className="quick">
                <button type="button" disabled={empty} onClick={() => void send([simulate('COMMENT', name, 'bakso pedas')])}>Bakso Pedas 🌶️</button>
                <button type="button" disabled={empty} onClick={() => void send([simulate('COMMENT', name, 'bakso jumbo')])}>Bakso Jumbo</button>
                <button type="button" disabled={!hasTarget} onClick={() => void send([simulate('COMMENT', targetFor('emote'), 'joget')], false)}>Joget 💃</button>
                <button type="button" disabled={!hasTarget} onClick={() => void send([simulate('COMMENT', targetFor('emote'), 'lompat')], false)}>Lompat 🦘</button>
                <button type="button" disabled={!hasTarget} onClick={() => void send([simulate('COMMENT', targetFor('emote'), 'mantap')], false)}>Mantap 👍</button>
                <button type="button" disabled={!hasTarget} onClick={() => void send([simulate('COMMENT', targetFor('leave'), 'keluar')], false)}>Keluar</button>
              </div>
              <div className="quick">
                <button type="button" onClick={() => void send(voteBurst('hujan'))}>Vote Hujan (3×)</button>
                <button type="button" onClick={() => void send(voteBurst('malam'))}>Vote Malam (3×)</button>
                <button type="button" onClick={() => void send(voteBurst('pagi'))}>Vote Pagi (3×)</button>
              </div>
            </fieldset>
          </form>
          <GiftSequencePanel
            catalog={giftCatalog}
            disabled={empty || !canSimulate || busy}
            canRunSequence={canRunSequence}
            onSendGift={key => send([simulateGift(name, key as Parameters<typeof simulateGift>[1], 1)])}
          />
        </section>

        <section className="panel">
          <div className="row"><h2>Pelanggan aktif</h2><em>{customers.length}</em></div>
          {customers.length ? (
            <div className="people">
              {customers.map(c => (
                <span key={c.id} style={{cursor: 'pointer'}} title="Klik untuk jadikan target nama penonton" onClick={() => rename(c.username)}>
                  {c.username}
                </span>
              ))}
            </div>
          ) : (
            <p>{simulator && status === 'ready' ? 'Mulai sesi, lalu kirim komentar “bakso 1”.' : 'Belum ada pesanan aktif.'}</p>
          )}
          {scores.length > 0 && (
            <div className="ranking">
              <h3>Skor tertinggi</h3>
              {scores.slice(0, 3).map((s, i) => (
                <div className="row" key={s.id}><span>{i + 1}. {s.username}</span><strong>{s.points} poin</strong></div>
              ))}
            </div>
          )}
        </section>
      </div>

      <div hidden={tab !== 'live'}>
        {operator && !issue && <LiveRulesPanel operator={operator} liveDisabled={unavailable} applyLive={applyLive}/>}
      </div>

      <div hidden={tab !== 'sound'}>
        <Ambience key={session?.sessionId} sound={session?.state?.ambience} disabled={unavailable} post={post}/>
      </div>
    </>
  )
}
