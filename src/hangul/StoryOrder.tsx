import { useEffect, useRef, useState } from 'react'
import confetti from 'canvas-confetti'
import { TopBar } from '../components/TopBar'
import { cheer } from '../game/phrases'
import { shuffle } from '../game/questions'
import { sfx } from '../lib/sound'
import { speak, stopSpeaking } from '../lib/speech'
import { maybePraiseClip, playClip, stopClip } from '../lib/voice'
import type { Story } from './more'

interface Props {
  make: () => Story[]
  voicePraise: boolean
  onBack: () => void
  onFinish: (results: boolean[]) => void
}

/** 이야기 순서: 섞인 그림 카드를 일어난 차례대로 눌러 칸에 놓아요 */
export function StoryOrder({ make, voicePraise, onBack, onFinish }: Props) {
  const [stories] = useState(make)
  const [idx, setIdx] = useState(0)
  const [results, setResults] = useState<boolean[]>([])

  const next = (ok: boolean) => {
    const all = [...results, ok]
    setResults(all)
    if (idx + 1 < stories.length) setIdx(idx + 1)
    else onFinish(all)
  }

  return (
    <div className="screen game hangul-game">
      <TopBar
        onBack={() => {
          stopSpeaking()
          stopClip()
          onBack()
        }}
      >
        <div className="progress">
          {stories.map((_, i) => (
            <span key={i} className={`dot${i === idx ? ' now' : ''}`}>
              {i < results.length ? (results[i] ? '⭐' : '✅') : i === idx ? '🎞️' : ''}
            </span>
          ))}
        </div>
      </TopBar>
      <Board key={idx} story={stories[idx]} isLast={idx + 1 === stories.length} voicePraise={voicePraise} onDone={next} />
    </div>
  )
}

function Board({ story, isLast, voicePraise, onDone }: { story: Story; isLast: boolean; voicePraise: boolean; onDone: (ok: boolean) => void }) {
  const n = story.steps.length
  // 섞되, 처음 순서 그대로 나오지는 않게
  const [order] = useState(() => {
    let o = shuffle(story.steps.map((_, i) => i))
    for (let g = 0; g < 10 && o.every((x, i) => x === i); g++) o = shuffle(o)
    return o
  })
  const [placed, setPlaced] = useState(0)
  const [mistakes, setMistakes] = useState(0)
  const [shake, setShake] = useState<number | null>(null)
  const timer = useRef<number | undefined>(undefined)
  const done = placed === n

  const ask = () => speak(`${story.intro ?? `${story.title} 이야기! 그림을 일어난 차례대로 놓아요.`} 무엇이 ${placed === 0 ? '가장 먼저' : '그다음'}일까?`)

  useEffect(() => {
    const id = window.setTimeout(ask, 350)
    return () => {
      clearTimeout(id)
      clearTimeout(timer.current)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const tap = (step: number) => {
    if (done || step < placed) return
    if (step === placed) {
      const p = placed + 1
      setPlaced(p)
      if (p === n) {
        sfx.correct()
        confetti({ particleCount: 100, spread: 80, origin: { y: 0.7 } })
        const all = story.steps.map((s) => s.say).join('. ')
        const clip = voicePraise && mistakes === 0 ? maybePraiseClip() : null
        if (clip) void playClip(clip).then(() => speak(all))
        else speak(`${cheer()} ${all}.`)
      } else {
        sfx.pop()
        speak(story.steps[step].say)
      }
    } else {
      sfx.wrong()
      setMistakes(mistakes + 1)
      setShake(step)
      timer.current = window.setTimeout(() => setShake(null), 500)
      speak(placed === 0 ? '음, 이건 나중 일 같아요. 가장 먼저 일어난 일을 찾아봐요.' : `${story.steps[placed - 1].say}. 그다음은 무엇일까?`)
    }
  }

  return (
    <>
      <div className="story">
        <span className="story-hero">🦉</span>
        <p className="story-text">그림을 일어난 차례대로 눌러요.</p>
        <button
          className="round-btn speaker"
          aria-label="다시 듣기"
          onClick={() => {
            sfx.tap()
            ask()
          }}
        >
          🔊
        </button>
      </div>

      <div className="scene h-scene">
        <div className="story-slots">
          {story.steps.map((s, i) => (
            <div key={i} className={`story-slot${i < placed ? ' filled' : ''}${i === placed && !done ? ' now' : ''}`}>
              <span className="story-num">{i + 1}</span>
              {i < placed && (
                <>
                  <span className="story-pic">{s.emoji}</span>
                  <small>{s.say}</small>
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      <div className="choices h-choices story-cards">
        {done ? (
          <button
            className="next-btn"
            onClick={() => {
              sfx.tap()
              stopSpeaking()
              stopClip()
              onDone(mistakes === 0)
            }}
          >
            {isLast ? '끝! 🎁' : '다음 ▶'}
          </button>
        ) : (
          order.map((step) => (
            <button
              key={step}
              className={`choice h-choice pic${step < placed ? ' used' : ''}${shake === step ? ' shake' : ''}`}
              disabled={step < placed}
              aria-label={story.steps[step].say}
              onClick={() => tap(step)}
            >
              {story.steps[step].emoji}
            </button>
          ))
        )}
      </div>
    </>
  )
}
