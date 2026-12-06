import { TopBar } from '../components/TopBar'
import { sfx } from '../lib/sound'
import { speak } from '../lib/speech'
import { HANGUL_KINDS, type HangulKind } from './questions'

export function HangulMenu({ stars, onBack, onPick }: { stars: number; onBack: () => void; onPick: (k: HangulKind) => void }) {
  return (
    <div className="screen hangul-menu">
      <TopBar onBack={onBack} backIcon="🏠" stars={stars}>
        <h2 className="screen-title">가나다 한글 놀이</h2>
      </TopBar>
      <div className="hangul-sections">
        {[
          { label: '🌱 처음 해요', list: HANGUL_KINDS.filter((k) => k.easy) },
          { label: '🌳 더 해 봐요', list: HANGUL_KINDS.filter((k) => !k.easy) },
        ].map((sec) => (
          <section key={sec.label}>
            <h3 className="hangul-sec-title">{sec.label}</h3>
            <div className="little-cards">
              {sec.list.map((k) => (
              <button
                key={k.kind}
                className={`little-card hk-${k.kind}`}
                onClick={() => {
                  sfx.tap()
                  speak(k.say)
                  onPick(k.kind)
                }}
              >
                <span className="lc-emoji">{k.emoji}</span>
                <span className="lc-name">{k.title}</span>
                <span className="hk-desc">{k.desc}</span>
              </button>
              ))}
            </div>
          </section>
        ))}
      </div>
    </div>
  )
}
