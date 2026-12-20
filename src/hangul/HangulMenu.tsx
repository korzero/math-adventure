import { useRef } from 'react'
import { TopBar } from '../components/TopBar'
import { sfx } from '../lib/sound'
import { speak } from '../lib/speech'
import { HANGUL_KINDS, type HangulKind } from './questions'

interface Props {
  stars: number
  newWord: boolean // 오늘의 낱말을 아직 안 받았는지
  onBack: () => void
  onPick: (k: HangulKind) => void
  onWord: () => void
  reviewCount: number
  onReview: () => void
}

export function HangulMenu({ stars, newWord, onBack, onPick, onWord, reviewCount, onReview }: Props) {
  const english = useRef<HTMLElement>(null)
  return (
    <div className="screen hangul-menu">
      <TopBar onBack={onBack} backIcon="🏠" stars={stars}>
        <h2 className="screen-title">가나다 한글 놀이</h2>
      </TopBar>
      <div className="hangul-sections">
        <button
          className={`word-banner${newWord ? ' new' : ''}`}
          onClick={() => {
            sfx.tap()
            speak('오늘의 낱말')
            onWord()
          }}
        >
          📅 오늘의 낱말 {newWord ? <b>새 낱말!</b> : <span>📦 낱말 상자</span>}
        </button>
        <button
          className="word-banner"
          onClick={() => {
            sfx.tap()
            speak('에이 비 씨 영어 놀이')
            english.current?.scrollIntoView({ behavior: 'smooth' })
          }}
        >
          🔤 ABC 영어 놀이 <span>바로 가기 ⬇️</span>
        </button>
        {reviewCount > 0 && (
          <button
            className="review-banner"
            onClick={() => {
              sfx.tap()
              speak('틀렸던 문제를 다시 해 볼까?')
              onReview()
            }}
          >
            🔁 틀린 문제 다시 하기 <b>{reviewCount}</b>
          </button>
        )}
        {[
          { label: '🏰 한글 탑과 공룡 한글', list: HANGUL_KINDS.filter((k) => k.dino) },
          { label: '🌱 처음 해요', list: HANGUL_KINDS.filter((k) => k.easy) },
          { label: '🌳 더 해 봐요', list: HANGUL_KINDS.filter((k) => !k.easy && !k.abc && !k.english && !k.dino) },
          { label: '🔤 알파벳 ABC', list: HANGUL_KINDS.filter((k) => k.abc), english: true },
          { label: '🗣️ 영어 낱말과 문장', list: HANGUL_KINDS.filter((k) => k.english) },
        ].map((sec) => (
          <section key={sec.label} ref={sec.english ? english : undefined}>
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
