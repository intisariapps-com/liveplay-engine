import {useState} from 'react'
import {
  getFeatureGuideForGame,
  LOG_DICTIONARY,
  type GuideTargetTab
} from './feature-guide-data.ts'

type GuideSubTab = 'chat' | 'auto' | 'gifts' | 'logs'

export function FeatureGuideTab({active, onSelect}: {active: boolean; onSelect: () => void}) {
  return (
    <div className="sb-section" role="tablist" aria-label="Panduan fitur game">
      <div className="sb-list">
        <button
          type="button"
          role="tab"
          aria-selected={active}
          className={active ? 'sb-item active' : 'sb-item'}
          onClick={onSelect}
        >
          <span className="sb-ico">📖</span>
          <span className="sb-text">Panduan Fitur</span>
        </button>
      </div>
    </div>
  )
}

export function FeatureGuidePanel({
  gameId,
  gameTitle,
  preset,
  onNavigateTab
}: {
  gameId: string
  gameTitle: string
  preset?: Record<string, unknown>
  onNavigateTab: (tab: GuideTargetTab) => void
}) {
  const [subTab, setSubTab] = useState<GuideSubTab>('chat')
  const guide = getFeatureGuideForGame(gameId)

  return (
    <section className="card feature-guide-card">
      <div className="feature-guide-head">
        <div>
          <h2>📖 Panduan Fitur · {gameTitle}</h2>
          <p className="feature-guide-summary">{guide.summary}</p>
        </div>
      </div>

      <div className="panel-subtabs" role="tablist" aria-label="Sub-bagian Panduan Fitur">
        <button type="button" role="tab" aria-selected={subTab === 'chat'} onClick={() => setSubTab('chat')}>
          💬 Perintah Chat
        </button>
        <button type="button" role="tab" aria-selected={subTab === 'auto'} onClick={() => setSubTab('auto')}>
          ⚙️ Fitur Otomatis
        </button>
        <button type="button" role="tab" aria-selected={subTab === 'gifts'} onClick={() => setSubTab('gifts')}>
          🎁 Daftar Gift
        </button>
        <button type="button" role="tab" aria-selected={subTab === 'logs'} onClick={() => setSubTab('logs')}>
          🖥️ Kamus Log
        </button>
      </div>

      {subTab === 'chat' && (
        <div className="feature-guide-list">
          {guide.commands.map(item => (
            <div key={item.trigger} className="feature-guide-row">
              <div className="feature-guide-row-head">
                <code className="feature-guide-code">{item.trigger}</code>
                <span className="feature-guide-note">{item.note}</span>
              </div>
              <p className="feature-guide-desc">{item.effect}</p>
            </div>
          ))}
        </div>
      )}

      {subTab === 'auto' && (
        <div className="feature-guide-list">
          {guide.autoFeatures.map(item => {
            const state = item.statusOf ? item.statusOf(preset) : 'always'
            const badgeClass = state === 'off' ? 'fg-badge is-off' : 'fg-badge is-on'
            const badgeLabel = state === 'off' ? 'MATI' : state === 'always' ? 'OTOMATIS' : 'AKTIF'
            return (
              <div key={item.name} className="feature-guide-row">
                <div className="feature-guide-row-head">
                  <strong>{item.name}</strong>
                  <div className="feature-guide-actions">
                    <span className={badgeClass}>{badgeLabel}</span>
                    <button
                      type="button"
                      className="feature-guide-jump"
                      onClick={() => onNavigateTab(item.targetTab)}
                    >
                      Atur di {item.tabLabel} →
                    </button>
                  </div>
                </div>
                <p className="feature-guide-desc">{item.effect}</p>
                <p className="feature-guide-when">Kapan muncul: {item.when}</p>
              </div>
            )
          })}
        </div>
      )}

      {subTab === 'gifts' && (
        <div className="feature-guide-list">
          {guide.gifts.map(item => (
            <div key={item.order} className="feature-guide-row">
              <div className="feature-guide-row-head">
                <strong>{item.order}. {item.gift}</strong>
                <span className="fg-badge is-coin">{item.coins}</span>
              </div>
              <p className="feature-guide-desc">{item.effect}</p>
            </div>
          ))}
        </div>
      )}

      {subTab === 'logs' && (
        <div className="feature-guide-list">
          {LOG_DICTIONARY.map(item => (
            <div key={item.code} className="feature-guide-row">
              <div className="feature-guide-row-head">
                <code className="feature-guide-code">{item.code}</code>
              </div>
              <p className="feature-guide-desc">{item.meaning}</p>
            </div>
          ))}
        </div>
      )}
    </section>
  )
}
