import { useState } from 'react'
import { ALL_STICKERS, WORLDS } from '../game/data'
import { TopBar } from '../components/TopBar'
import { speak } from '../lib/speech'
import { sfx } from '../lib/sound'

export function StickerBook({ owned, stars, onBack }: { owned: string[]; stars: number; onBack: () => void }) {
  const [bouncing, setBouncing] = useState<string | null>(null)
  const have = new Set(owned)

  return (
    <div className="screen stickers">
      <TopBar onBack={onBack} stars={stars}>
        <h2 className="screen-title">
          📒 스티커북 {have.size}/{ALL_STICKERS.length}
        </h2>
      </TopBar>
      <div className="sticker-sections">
        {WORLDS.map((w) => (
          <section key={w.id} className={`sticker-section world-${w.id}`}>
            <h3>
              {w.emoji} {w.name}
            </h3>
            <div className="sticker-grid">
              {w.stickers.map((s) =>
                have.has(s.id) ? (
                  <button
                    key={s.id}
                    className={`sticker${bouncing === s.id ? ' bounce' : ''}`}
                    onClick={() => {
                      sfx.pop()
                      speak(s.name)
                      setBouncing(s.id)
                      setTimeout(() => setBouncing(null), 600)
                    }}
                  >
                    {s.emoji}
                  </button>
                ) : (
                  <div key={s.id} className="sticker empty">
                    ?
                  </div>
                ),
              )}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
