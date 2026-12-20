import { useEffect, useState } from 'react'
import { ChoiceGame } from '../components/ChoiceGame'
import { TopBar } from '../components/TopBar'
import type { ChoiceQuestion } from '../game/choice'
import { shuffle } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak, speakEn, stopSpeaking } from '../lib/speech'
import { wordQuestion } from './abc'
import { EN_THEMES, type EnTheme } from './enwords'

/** 영어 그림 카드: 묶음을 고르고, 카드 다섯 장을 듣고 따라 말한 뒤 바로 맞혀 봐요 */

const CARDS = 5

interface Props {
  voicePraise: boolean
  onBack: () => void
  onFinish: (results: boolean[], questions: ChoiceQuestion[]) => void
}

export function EnCards({ voicePraise, onBack, onFinish }: Props) {
  const [theme, setTheme] = useState<EnTheme | null>(null)
  const [words, setWords] = useState<EnTheme['words']>([])
  const [at, setAt] = useState(0)
  const word = words[at]

  useEffect(() => {
    if (!word) return
    const id = window.setTimeout(() => speakEn(`${word[0]}. ${word[0]}.`, at === 0 ? `${word[2]}! 큰 소리로 따라 말해 봐요.` : `${word[2]}!`), 300)
    return () => clearTimeout(id)
  }, [word, at])
  useEffect(() => stopSpeaking, [])

  const leave = () => {
    stopSpeaking()
    onBack()
  }

  if (!theme)
    return (
      <div className="screen hangul-menu">
        <TopBar onBack={leave}>
          <h2 className="screen-title">영어 그림 카드</h2>
        </TopBar>
        <div className="hangul-sections">
          <div className="little-cards">
            {EN_THEMES.map((t) => (
              <button
                key={t.id}
                className="little-card"
                onClick={() => {
                  sfx.tap()
                  speak(t.title)
                  setWords(shuffle(t.words).slice(0, CARDS))
                  setTheme(t)
                }}
              >
                <span className="lc-emoji">{t.emoji}</span>
                <span className="lc-name">{t.title}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    )

  if (!word)
    return <ChoiceGame make={() => shuffle(words).map((w) => wordQuestion(theme, w))} icon="🃏" className="hangul-game" voicePraise={voicePraise} onBack={onBack} onFinish={onFinish} />

  const [en, mark, ko] = word
  const go = (d: number) => {
    sfx.tap()
    stopSpeaking()
    setAt(at + d)
  }
  return (
    <div className="screen game hangul-game">
      <TopBar onBack={leave}>
        <div className="progress">
          {words.map((w, i) => (
            <span key={w[0]} className={`dot${i === at ? ' now' : ''}`}>
              {i < at ? '🃏' : i === at ? i + 1 : ''}
            </span>
          ))}
        </div>
      </TopBar>
      <div className="bk-page">
        <button key={en} className="en-card" aria-label={`${en}, ${ko}. 다시 듣기`} onClick={() => speakEn(en, ko)}>
          <span className="en-pic">{mark}</span>
          <b>{en}</b>
          <small>{ko}</small>
          <span className="en-hear" aria-hidden>
            🔊
          </span>
        </button>
        <div className="bk-tools">
          {at > 0 && (
            <button className="big-btn secondary" onClick={() => go(-1)}>
              ◀ 앞 카드
            </button>
          )}
          <button className="next-btn" onClick={() => go(1)}>
            {at + 1 < words.length ? '다음 카드 ▶' : '맞혀 보기 ⭐'}
          </button>
        </div>
      </div>
    </div>
  )
}
