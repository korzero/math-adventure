import { useEffect } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { ieyo } from '../game/korean'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'
import { WORDS, type Word } from './hangul'
import { todayWord } from './words'

interface Props {
  words: string[]
  wordDate: string
  stars: number
  onBack: () => void
  onCollect: (word: string) => void
}

export function WordOfDay({ words, wordDate, stars, onBack, onCollect }: Props) {
  const { word, got } = todayWord(words, wordDate)
  const w = word.word
  const box = words.map((x) => WORDS.find((y) => y.word === x)).filter((x): x is Word => !!x)

  useEffect(() => {
    const t = window.setTimeout(
      () => speak(got ? `오늘의 낱말, ${w}! 낱말 상자에 ${box.length}개 모았어요.` : `오늘의 낱말은 ${w}${ieyo(w)}. 글자를 하나씩 눌러 봐요.`),
      300,
    )
    return () => clearTimeout(t)
    // 처음 들어왔을 때만 읽어 줍니다
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="screen word-day">
      <TopBar
        onBack={() => {
          stopSpeaking()
          onBack()
        }}
        stars={stars}
      >
        <h2 className="screen-title">📅 오늘의 낱말</h2>
      </TopBar>

      <div className="wd-card">
        <button className="wd-emoji" aria-label={w} onClick={() => speak(`${w}!`)}>
          {word.emoji}
        </button>
        <div className="wd-letters">
          {[...w].map((ch, i) => (
            <button
              key={i}
              className="wd-letter"
              onClick={() => {
                sfx.tap()
                speak(ch)
              }}
            >
              {ch}
            </button>
          ))}
          <button className="round-btn speaker" aria-label="낱말 듣기" onClick={() => speak(`${w}!`)}>
            🔊
          </button>
        </div>
        {got ? (
          <p className="wd-note">상자에 넣었어요! 내일 또 새 낱말이 와요 🌙</p>
        ) : (
          <button
            className="big-btn primary"
            onClick={() => {
              sfx.correct()
              confetti({ particleCount: 90, spread: 70, origin: { y: 0.6 } })
              speak(`${w}! 낱말 상자에 넣었어요. 별 하나!`)
              onCollect(w)
            }}
          >
            📦 낱말 상자에 넣기 ⭐
          </button>
        )}
      </div>

      <section className="wd-box">
        <h3>
          📦 낱말 상자 <small>{box.length}개</small>
        </h3>
        {box.length ? (
          <div className="wd-grid">
            {box.map((x) => (
              <button
                key={x.word}
                className="wd-item"
                onClick={() => {
                  sfx.tap()
                  speak(x.word)
                }}
              >
                <span>{x.emoji}</span>
                <small>{x.word}</small>
              </button>
            ))}
          </div>
        ) : (
          <p className="wd-note">아직 비어 있어요. 오늘의 낱말을 넣어 볼까?</p>
        )}
      </section>
    </div>
  )
}
