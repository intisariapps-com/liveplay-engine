import {useState} from 'react'
import {GIFT_PSYCHOLOGY_TIERS, curatedGiftMenu, simulatorCatalogGift} from '../../../packages/game-sdk/gift-catalog.ts'
import type {Operator, TtsAudioStatusDto, TtsEngineChoice} from '../config.ts'
import {simulate, simulateCustomGift} from '../simulator.ts'
import {TtsVoicePicker} from '../tts-voice-picker.tsx'
import type {AudioApiCall} from '../tts-setup-modal.tsx'

export type GenericWorkspaceTab = 'main' | 'live' | 'sound' | 'broadcast' | 'core'

/**
 * Workspace permanen otomatis untuk setiap gameId baru yang didaftarkan di games/registry.ts
 * tanpa perlu menulis ulang komponen Dashboard dari nol.
 */
export function GenericGameWorkspace({
  tab,
  gameId,
  gameTitle,
  operator,
  status,
  simulator,
  unavailable,
  feedback,
  autoRandom,
  setAutoRandom,
  rollViewer,
  name,
  rename,
  send,
  ttsAudio,
  onOpenAzureModal,
  onAudioApi,
  onChangeTtsEngine
}: {
  tab: GenericWorkspaceTab
  gameId: string
  gameTitle: string
  operator?: Operator
  status: string
  simulator: boolean
  unavailable: boolean
  feedback: string
  autoRandom: boolean
  setAutoRandom: (v: boolean) => void
  rollViewer: () => void
  name: string
  rename: (v: string) => void
  send: (events: (ReturnType<typeof simulate> | ReturnType<typeof simulateCustomGift>)[], rotateViewer?: boolean) => Promise<void>
  ttsAudio?: TtsAudioStatusDto
  onOpenAzureModal: () => void
  onAudioApi: AudioApiCall
  onChangeTtsEngine: (next: TtsEngineChoice) => Promise<void>
}) {
  const [command, setCommand] = useState('halo')
  const empty = !name.trim()
  const canSimulate = simulator && !unavailable && status === 'running'
  const menu = curatedGiftMenu()

  return (
    <>
      <div className="tab-scroll-pane" hidden={tab !== 'main'}>
        <section className="panel">
          <div className="row">
            <h2>Simulator Interaksi · {gameTitle}</h2>
            <small>{gameId}</small>
          </div>
          <div className="sim-row">
            <input value={name} onChange={e => rename(e.target.value)} placeholder="Username penonton" aria-label="Username penonton"/>
            <input value={command} onChange={e => setCommand(e.target.value)} placeholder="Komentar / perintah chat" aria-label="Komentar"/>
            <button
              type="button"
              className="send"
              disabled={!canSimulate || empty || !command.trim()}
              onClick={() => void send([simulate('COMMENT', name, command)], autoRandom)}
            >
              Kirim Chat
            </button>
            <button type="button" onClick={rollViewer}>🎲 Acak</button>
          </div>
          <label className="sim-toggle">
            <input type="checkbox" checked={autoRandom} onChange={e => setAutoRandom(e.target.checked)}/>
            <span>Acak nama penonton otomatis setelah kirim</span>
          </label>
          <div className="quick-grid">
            <button type="button" disabled={!canSimulate || empty} onClick={() => void send([simulate('LIKE', name)], autoRandom)}>❤️ Suka ×100</button>
            <button type="button" disabled={!canSimulate || empty} onClick={() => void send([simulate('FOLLOW', name)], autoRandom)}>➕ Ikuti</button>
            <button type="button" disabled={!canSimulate || empty} onClick={() => void send([simulate('SHARE', name)], autoRandom)}>↗️ Bagikan</button>
            <button type="button" disabled={!canSimulate || empty} onClick={() => void send([simulate('JOIN', name)], autoRandom)}>👋 Gabung</button>
          </div>
          {feedback && <p role="status">{feedback}</p>}
        </section>

        <section className="panel">
          <div className="row">
            <h2>Katalog Gift 6-Tier Psikologi Saweran</h2>
            <small>1 – 44.999 koin</small>
          </div>
          <div className="quick-grid">
            {menu.map(item => {
              const tierSpec = GIFT_PSYCHOLOGY_TIERS.find(t => t.id === item.tier)
              return (
                <button
                  key={item.key}
                  type="button"
                  disabled={!canSimulate || empty}
                  title={`${tierSpec?.name ?? item.tier} · ${item.coins.toLocaleString('id-ID')} koin`}
                  onClick={() => {
                    const g = simulatorCatalogGift(item.key)
                    void send([simulateCustomGift(name, g.giftId, g.giftName, 1)], autoRandom)
                  }}
                >
                  {item.icon} {item.gift} ({item.tier})
                </button>
              )
            })}
          </div>
        </section>
      </div>

      <div className="tab-scroll-pane" hidden={tab !== 'live'}>
        <section className="panel settings">
          <h2>Aturan Live · {gameTitle}</h2>
          <p>Kontrol sesi, durasi, TikTok LIVE Studio, dan Siklus LIVE sudah aktif otomatis di panel atas.</p>
          <fieldset>
            <label>👑 Poin Gift
              <select name="giftPoints" value="on" onChange={() => {}}>
                <option value="on">Aktif (+2 s/d +500 poin · 6-Tier T1–T6)</option>
              </select>
            </label>
          </fieldset>
        </section>
      </div>

      <div className="tab-scroll-pane" hidden={tab !== 'sound'}>
        {operator && (
          <TtsVoicePicker
            gameId={gameId}
            ttsAudio={ttsAudio}
            ttsEnabled={Boolean(operator.preset?.tts)}
            ttsEngine={(operator.preset?.ttsEngine ?? 'neural-edge') as TtsEngineChoice}
            disabled={unavailable}
            onOpenAzureModal={onOpenAzureModal}
            onApi={onAudioApi}
            onChangeEngine={onChangeTtsEngine}
          />
        )}
      </div>
    </>
  )
}
