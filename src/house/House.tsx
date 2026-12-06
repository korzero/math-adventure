import { TopBar } from '../components/TopBar'
import { sfx } from '../lib/sound'
import { speak } from '../lib/speech'

/** 우리 집: 생활 타이머, 칭찬판, 씨앗 키우기, 그림일기, 편지, 잠자리 그림책 */

export type HouseSub = 'timer' | 'chores' | 'garden' | 'diary' | 'letter' | 'bedtime'

const ITEMS: { sub: HouseSub; emoji: string; title: string; desc: string; say: string }[] = [
  { sub: 'timer', emoji: '⏱️', title: '생활 타이머', desc: '이 닦기·손 씻기·정리', say: '생활 타이머! 노래가 끝날 때까지 이 닦기, 손 씻기, 정리를 해요.' },
  { sub: 'chores', emoji: '⭐', title: '생활 칭찬판', desc: '집에서 잘한 일', say: '생활 칭찬판! 집에서 잘한 일에 별을 받아요.' },
  { sub: 'garden', emoji: '🌱', title: '씨앗 키우기', desc: '날마다 물과 햇빛', say: '씨앗 키우기! 날마다 물과 햇빛을 주면 씨앗이 쑥쑥 자라요.' },
  { sub: 'diary', emoji: '📔', title: '그림일기', desc: '오늘 있었던 일', say: '그림일기! 오늘 있었던 일을 그리고 써요.' },
  { sub: 'letter', emoji: '💌', title: '편지 쓰기', desc: '마음을 전해요', say: '편지 쓰기! 엄마 아빠에게 마음을 전해요.' },
  { sub: 'bedtime', emoji: '🌙', title: '잠자리 그림책', desc: '저절로 읽어 줘요', say: '잠자리 그림책! 불을 끄고 들어요.' },
]

export function House({ stars, badges, onBack, onPick }: { stars: number; badges: Partial<Record<HouseSub, string>>; onBack: () => void; onPick: (s: HouseSub) => void }) {
  return (
    <div className="screen house">
      <TopBar onBack={onBack} backIcon="🏠" stars={stars}>
        <h2 className="screen-title">🏡 우리 집</h2>
      </TopBar>
      <div className="house-cards">
        {ITEMS.map((it) => (
          <button
            key={it.sub}
            className={`house-card hc-${it.sub}`}
            onClick={() => {
              sfx.tap()
              speak(it.say)
              onPick(it.sub)
            }}
          >
            <span className="lc-emoji">{it.emoji}</span>
            <span className="lc-name">{it.title}</span>
            <span className="hk-desc">{it.desc}</span>
            {badges[it.sub] && <span className="hc-badge">{badges[it.sub]}</span>}
          </button>
        ))}
      </div>
    </div>
  )
}
